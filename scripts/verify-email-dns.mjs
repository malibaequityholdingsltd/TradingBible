#!/usr/bin/env node

// Email-authentication readiness check. No provider credentials are needed:
// it reads the public DNS records that decide whether mail from the domain can
// be authenticated and whether receivers should quarantine or reject spoofs.
//
// Usage:
//   node scripts/verify-email-dns.mjs [domain]
//   EMAIL_DOMAIN=tradingbible.app node scripts/verify-email-dns.mjs --strict
//
// Exit codes: 0 = report written (warnings allowed), 1 = --strict failed,
// 2 = DNS lookup itself failed.

import dns from 'node:dns/promises';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const domain = (args.find((arg) => !arg.startsWith('--')) || process.env.EMAIL_DOMAIN || 'tradingbible.app')
  .replace(/^@/, '')
  .trim()
  .toLowerCase();

const SELECTORS = [
  'default', 'mail', 'email', 'dkim', 's1', 's2', 'k1', 'selector1', 'selector2',
  'google', 'hostinger', 'hostingermail1', 'hostingermail2', 'hostingermail3',
  'hostingermail4', 'resend', 'sendgrid', 'mailgun', 'postmark', 'amazonses',
];

function txt(value) {
  return (Array.isArray(value) ? value.flat() : [value]).join('').replace(/\s+/g, ' ').trim();
}

async function lookupTxt(name) {
  try {
    const records = await dns.resolveTxt(name);
    return records.map(txt).filter(Boolean);
  } catch (err) {
    if (['ENODATA', 'ENOTFOUND', 'ENOTIMP', 'SERVFAIL', 'ETIMEOUT'].includes(err?.code)) return [];
    throw err;
  }
}

function parseTag(record, key) {
  const match = String(record).match(new RegExp(`(?:^|;)\\s*${key}=([^;]*)`, 'i'));
  return match ? match[1].trim() : '';
}

function line(label, value, tone = '') {
  const prefix = tone === 'bad' ? '✗' : tone === 'warn' ? '!' : '✓';
  console.log(`${prefix} ${label}: ${value}`);
}

const rootTxt = await lookupTxt(domain);
const dmarcTxt = await lookupTxt(`_dmarc.${domain}`);
let mx = [];
try {
  mx = await dns.resolveMx(domain);
} catch (err) {
  if (!['ENODATA', 'ENOTFOUND'].includes(err?.code)) throw err;
}

const spf = rootTxt.find((record) => /^v=spf1\b/i.test(record)) || '';
const dmarc = dmarcTxt.find((record) => /^v=DMARC1\b/i.test(record)) || '';
const dmarcPolicy = parseTag(dmarc, 'p').toLowerCase();
const dmarcRua = parseTag(dmarc, 'rua');
const spfAll = (spf.match(/(?:^|\s)([-~+?]all)(?:\s|$)/i) || [])[1] || '';

const dkim = [];
for (const selector of SELECTORS) {
  const records = await lookupTxt(`${selector}._domainkey.${domain}`);
  if (records.some((record) => /v=DKIM1|k=rsa|p=/i.test(record))) {
    dkim.push({ selector, records });
  }
}

console.log(`Email DNS readiness — ${domain}`);
console.log(`Checked ${new Date().toISOString()}`);
console.log('');

console.log('Mail routing');
if (mx.length) {
  for (const entry of mx.sort((a, b) => a.priority - b.priority)) {
    line('MX', `${entry.priority} ${entry.exchange}`);
  }
} else {
  line('MX', 'no MX records found — the domain cannot receive mail', 'bad');
}

console.log('');
console.log('SPF');
if (spf) {
  line('SPF', spf, spfAll === '-all' ? '' : 'warn');
  if (spfAll !== '-all') {
    console.log(`  ${spfAll ? `All other senders are marked ${spfAll}; use -all after every legitimate sender is included.` : 'No terminal all mechanism; add -all after every legitimate sender is included.'}`);
  }
} else {
  line('SPF', 'missing — add a single v=spf1 record', 'bad');
}

console.log('');
console.log('DMARC');
if (dmarc) {
  const policyTone = dmarcPolicy === 'reject' ? '' : 'warn';
  line('DMARC', dmarc, policyTone);
  if (dmarcPolicy !== 'reject') {
    console.log(`  Policy is p=${dmarcPolicy || 'none'}. Move to quarantine, then reject, after aggregate reports show legitimate mail passing.`);
  }
  if (!dmarcRua) console.log('  No rua= reporting address. Add one so policy changes are evidence-based.');
} else {
  line('DMARC', 'missing — add _dmarc TXT with p=none while monitoring, then p=quarantine/reject', 'bad');
}

console.log('');
console.log('DKIM');
if (dkim.length) {
  for (const item of dkim) line('DKIM selector', `${item.selector} (${item.records.length} TXT record${item.records.length === 1 ? '' : 's'})`);
} else {
  line('DKIM', `no public key found under ${SELECTORS.length} common selectors`, 'warn');
  console.log('  Ask the sending provider for its selector and publish the exact TXT value. A selector that is not discoverable here may still exist.');
}

const failures = [];
if (!mx.length) failures.push('no MX');
if (!spf) failures.push('no SPF');
if (!dmarc) failures.push('no DMARC');
if (dmarc && dmarcPolicy === 'none') failures.push('DMARC p=none');
if (!dkim.length) failures.push('no DKIM public key found');

console.log('');
if (failures.length) {
  console.log(`Warnings: ${failures.join(', ')}.`);
  if (strict) {
    console.log('Strict mode: failed. Resolve the warnings above before enabling public signup or commercial email.');
    process.exit(1);
  }
  console.log('Non-strict mode: report complete. Re-run with --strict to fail on these warnings.');
} else {
  console.log('All checked records are present. This is a DNS check, not a live delivery or alignment test.');
}
