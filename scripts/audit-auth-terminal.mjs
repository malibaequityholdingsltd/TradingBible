#!/usr/bin/env node

// Authenticated terminal smoke test. This is deliberately opt-in: it needs a
// real member email and a fresh email code (or an operator-supplied code).
// It never creates an account, never reads production secrets and never prints
// the email code. Use it when real-member acceptance is authorised.
//
// Usage:
//   TB_TEST_EMAIL=member@example.com TB_TEST_OTP=123456 \
//     BASE_URL=https://tradingbible.app npm run audit:auth-terminal
//
// Optional:
//   TB_TEST_TOTP=123456          second factor if the account has TOTP enabled
//   AUTH_AUDIT_REQUIRED=true     exit 1 instead of skipping when inputs are absent
//   AUTH_AUDIT_REPORT=path.json  override the report path

import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const EMAIL = String(process.env.TB_TEST_EMAIL || '').trim();
const OTP = String(process.env.TB_TEST_OTP || '').replace(/\D/g, '').slice(0, 6);
const TOTP = String(process.env.TB_TEST_TOTP || '').replace(/\D/g, '').slice(0, 6);
const REQUIRED = process.env.AUTH_AUDIT_REQUIRED === 'true';
const REPORT_PATH = process.env.AUTH_AUDIT_REPORT || path.join(
  process.cwd(),
  '.tmp',
  `auth-terminal-audit-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
);

if (!EMAIL || OTP.length !== 6) {
  const message = 'Authenticated terminal audit skipped: set TB_TEST_EMAIL and a fresh 6-digit TB_TEST_OTP.';
  console.log(message);
  if (REQUIRED) process.exit(1);
  process.exit(0);
}

const failures = [];
const consoleErrors = [];

function fail(message) {
  failures.push(message);
}

async function fillOtp(page, code) {
  const first = page.locator('input[aria-label="Digit 1 of 6"]').first();
  await first.waitFor({ state: 'visible', timeout: 20_000 });
  await first.focus();
  await page.keyboard.type(code, { delay: 70 });
}

await fs.mkdir(path.dirname(REPORT_PATH), { recursive: true });
await fs.mkdir(path.join(process.cwd(), '.tmp'), { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
});
const page = await context.newPage();

page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));

try {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  const emailInput = page.locator('input[type="email"]').first();
  await emailInput.waitFor({ state: 'visible', timeout: 20_000 });
  await emailInput.fill(EMAIL);
  await page.locator('button[type="submit"]').first().click();

  await fillOtp(page, OTP);

  // A TOTP-enabled account shows a second six-box challenge. Its selector is
  // identical, so wait for either the app or a second challenge.
  await page.waitForTimeout(1_500);
  if (TOTP && await page.locator('input[aria-label="Digit 1 of 6"]').first().isVisible().catch(() => false)) {
    await fillOtp(page, TOTP);
  }

  await page.waitForURL(/\/(admin|app)(\/|$)/, { timeout: 45_000 });
  await page.goto(`${BASE_URL}/app/terminal?symbol=AAPL`, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForURL(/\/app\/terminal/, { timeout: 30_000 });
  await page.waitForTimeout(2_500);

  const body = await page.locator('body').innerText();
  const hasChart = /Chart/i.test(body);
  const hasOrderFlow = /Order Flow/i.test(body);
  const hasWatchlist = /Watchlist/i.test(body);
  const hasLoginCta = /Sign in/i.test(body);
  const canvasCount = await page.locator('canvas').count();
  const heading = await page.locator('h1').first().innerText().catch(() => '');

  if (!hasChart) fail('Terminal did not render a Chart tab.');
  if (!hasOrderFlow) fail('Terminal did not render an Order Flow tab.');
  if (!hasWatchlist) fail('Terminal did not render the Watchlist/risk rail.');
  if (hasLoginCta) fail('Terminal still showed a Sign in call to action.');
  if (!canvasCount) fail('Terminal rendered no canvas.');
  if (!heading) fail('Terminal rendered no H1.');

  await page.screenshot({ path: path.join(process.cwd(), '.tmp', 'auth-terminal-audit.png'), fullPage: false });

  const result = {
    baseUrl: BASE_URL,
    email: EMAIL.replace(/(^.).*(@.*$)/, '$1***$2'),
    url: page.url(),
    heading,
    checks: {
      chart: hasChart,
      orderFlow: hasOrderFlow,
      watchlist: hasWatchlist,
      noSignInCta: !hasLoginCta,
      canvasCount,
    },
    consoleErrors: consoleErrors.slice(0, 20),
    failures,
    screenshot: path.join(process.cwd(), '.tmp', 'auth-terminal-audit.png'),
    at: new Date().toISOString(),
  };

  await fs.mkdir(path.dirname(REPORT_PATH), { recursive: true });
  await fs.writeFile(REPORT_PATH, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));

  if (failures.length) process.exitCode = 1;
} catch (error) {
  const result = {
    baseUrl: BASE_URL,
    error: error.message,
    consoleErrors: consoleErrors.slice(0, 20),
    failures: [...failures, error.message],
    at: new Date().toISOString(),
  };
  await fs.mkdir(path.dirname(REPORT_PATH), { recursive: true });
  await fs.writeFile(REPORT_PATH, `${JSON.stringify(result, null, 2)}\n`).catch(() => {});
  console.error(JSON.stringify(result, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
