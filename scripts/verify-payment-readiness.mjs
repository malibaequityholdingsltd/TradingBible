#!/usr/bin/env node

// Read-only Stripe/payment readiness check. It never creates a charge, session
// or customer. Keys are read from the environment and never printed.
//
// Usage:
//   node --env-file-if-exists=apps/api/.env scripts/verify-payment-readiness.mjs
//   node --env-file-if-exists=apps/api/.env scripts/verify-payment-readiness.mjs --strict
//
// Apple Pay and Mastercard acceptance are controlled by Stripe account
// activation and dashboard/domain verification, not by a code switch. This
// script reports what Stripe says; it cannot grant either.

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const secret = process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SANDBOX_SECRET_KEY || '';
const publishable = process.env.STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_SANDBOX_PUBLISHABLE_KEY || '';
const webhook = process.env.STRIPE_WEBHOOK_SECRET || process.env.STRIPE_SANDBOX_WEBHOOK_SECRET || '';
const paymentDomain = (process.env.PAYMENT_DOMAIN || 'tradingbible.app').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
const mode = secret.startsWith('sk_live') ? 'live' : secret.startsWith('sk_test') ? 'test' : secret ? 'unknown' : 'unconfigured';

const warnings = [];
const errors = [];
const report = {
  mode,
  secretPresent: Boolean(secret),
  publishablePresent: Boolean(publishable),
  publishableMode: publishable.startsWith('pk_live') ? 'live' : publishable.startsWith('pk_test') ? 'test' : publishable ? 'unknown' : 'missing',
  webhookSecretPresent: Boolean(webhook),
  prices: {
    premium: Boolean(process.env.STRIPE_PRICE_PREMIUM || process.env.STRIPE_PRICE_PRO),
    premiumAnnual: Boolean(process.env.STRIPE_PRICE_PREMIUM_ANNUAL),
    academy: Boolean(process.env.STRIPE_PRICE_ACADEMY),
    academyFamily: Boolean(process.env.STRIPE_PRICE_ACADEMY_FAMILY),
    academyPro: Boolean(process.env.STRIPE_PRICE_ACADEMY_PRO),
    academyTeam: Boolean(process.env.STRIPE_PRICE_ACADEMY_TEAM),
    teams: Boolean(process.env.STRIPE_PRICE_TEAMS),
  },
  code: {
    automaticPaymentMethods: 'Checkout Sessions do not hard-code payment_method_types.',
    mastercard: 'Card acceptance follows the Stripe account capability; there is no separate Mastercard flag in the app.',
    applePay: 'Apple Pay requires account activation plus a verified domain in Stripe; the app does not store Apple Pay certificates.',
  },
  account: null,
  paymentDomain,
  applePayDomains: null,
  applePayHosted: false,
  warnings,
  errors,
  at: new Date().toISOString(),
};

function authHeader(key) {
  return `Basic ${Buffer.from(`${key}:`).toString('base64')}`;
}

async function stripeGet(path) {
  const res = await fetch(`https://api.stripe.com${path}`, {
    headers: { Authorization: authHeader(secret) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message || `HTTP ${res.status}`;
    throw new Error(message);
  }
  return json;
}

if (!secret) {
  console.log('Payment readiness skipped: STRIPE_SECRET_KEY / STRIPE_SANDBOX_SECRET_KEY is not set.');
  console.log('Set it in the API environment (not in the repo) or run the API readiness endpoint.');
  if (strict) process.exit(1);
  process.exit(0);
}

if (mode === 'unknown') warnings.push('The secret key prefix is neither sk_live nor sk_test.');
if (!publishable) warnings.push('No publishable key is set; hosted Checkout still works server-side but client-side Stripe.js would not.');
if (!webhook) warnings.push('No webhook secret is set; subscription and payment state cannot be verified from signed events.');
if (mode === 'live' && publishable && !publishable.startsWith('pk_live')) warnings.push('Live secret key with a non-live publishable key.');
if (mode === 'test' && publishable && !publishable.startsWith('pk_test')) warnings.push('Test secret key with a non-test publishable key.');

for (const [name, present] of Object.entries(report.prices)) {
  if (!present) warnings.push(`Price env for ${name} is missing; the route may use an inline fallback or reject that product.`);
}

try {
  const account = await stripeGet('/v1/account');
  report.account = {
    id: account.id ? `${account.id.slice(0, 8)}…` : null,
    country: account.country || null,
    defaultCurrency: account.default_currency || null,
    chargesEnabled: account.charges_enabled === true,
    payoutsEnabled: account.payouts_enabled === true,
    detailsSubmitted: account.details_submitted === true,
    cardPayments: account.capabilities?.card_payments || 'missing',
    transfers: account.capabilities?.transfers || 'missing',
    businessType: account.business_type || null,
  };
  if (!account.charges_enabled) warnings.push('Stripe account charges_enabled is false; live checkout will not complete.');
  if (!account.payouts_enabled) warnings.push('Stripe account payouts_enabled is false; settlement is not fully activated.');
  if (account.capabilities?.card_payments !== 'active') warnings.push(`card_payments capability is ${account.capabilities?.card_payments || 'missing'}, not active.`);
} catch (error) {
  errors.push(`Stripe account lookup failed: ${error.message}`);
}

try {
  const domains = await stripeGet('/v1/payment_method_domains?limit=10');
  report.applePayDomains = (domains.data || []).map((domain) => ({
    domain: domain.domain_name,
    applePay: domain.apple_pay?.status || 'unknown',
    googlePay: domain.google_pay?.status || 'unknown',
    enabled: domain.enabled === true,
  }));
  report.applePayHosted = report.applePayDomains.some((domain) => domain.applePay === 'active' || domain.applePay === 'enabled');
  const target = report.applePayDomains.find((domain) => domain.domain === paymentDomain);
  if (!target) {
    warnings.push(`${paymentDomain} is not a registered Stripe payment-method domain. Hosted Checkout can still show Apple Pay on Stripe-verified domains; register ${paymentDomain} only when using Stripe.js or Payment Element on our own origin.`);
  } else if (target.applePay !== 'active' && target.applePay !== 'enabled') {
    warnings.push(`${paymentDomain} is registered but Apple Pay status is ${target.applePay}. Complete domain verification in Stripe.`);
  }
  if (!report.applePayHosted) warnings.push('No Stripe payment-method domain reports Apple Pay active; the account may not offer Apple Pay yet.');
} catch (error) {
  // Older API versions or accounts without the endpoint. This is a warning,
  // not a false pass.
  warnings.push(`Apple Pay domain lookup unavailable: ${error.message}`);
}

console.log('Payment readiness — Stripe');
console.log(`Mode: ${mode}`);
console.log(`Secret present: ${report.secretPresent ? 'yes' : 'no'} · publishable: ${report.publishablePresent ? 'yes' : 'no'} · webhook secret: ${report.webhookSecretPresent ? 'yes' : 'no'}`);
if (report.account) {
  console.log(`Account: ${report.account.id} · ${report.account.country || '—'} · charges ${report.account.chargesEnabled ? 'enabled' : 'disabled'} · payouts ${report.account.payoutsEnabled ? 'enabled' : 'disabled'}`);
  console.log(`Card payments capability: ${report.account.cardPayments}`);
}
if (report.applePayDomains) {
  console.log(`Payment-method domains: ${report.applePayDomains.length}`);
  for (const domain of report.applePayDomains) {
    console.log(`  ${domain.domain}: apple_pay=${domain.applePay} google_pay=${domain.googlePay}`);
  }
}
console.log('Mastercard: card acceptance is a Stripe account capability, not a separate app flag.');
console.log(`Warnings: ${warnings.length}`);
for (const warning of warnings) console.log(`  ! ${warning}`);
console.log(`Errors: ${errors.length}`);
for (const error of errors) console.log(`  ✗ ${error}`);
console.log('');
console.log(JSON.stringify(report, null, 2));

if (errors.length || (strict && warnings.length)) process.exit(1);
