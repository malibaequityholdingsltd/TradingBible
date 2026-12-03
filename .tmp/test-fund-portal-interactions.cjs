const { chromium } = require('playwright');
const fs = require('fs');
const BASE = 'http://127.0.0.1:3000';

async function makeContext(browser, { width, height, theme }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(({ theme }) => {
    localStorage.setItem('tb-theme', theme);
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { theme });
  return context;
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const errors = [];
  const result = {};
  const context = await makeContext(browser, { width: 1440, height: 980, theme: 'light' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push({ page: 'desktop', error: String(e).slice(0, 300) }));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push({ page: 'desktop', console: msg.text().slice(0, 300) }); });

  await page.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add investor' }).first().click();
  await page.getByLabel('Investor name').fill('Demo Harbor Partners');
  await page.getByLabel('Commitment ($M)').fill('12.5');
  await page.getByLabel('Email').fill('demo@harbor.example');
  await page.locator('.fp-modal').getByRole('button', { name: 'Add investor' }).click();
  await page.waitForTimeout(500);
  result.investorToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await page.goto(`${BASE}/hedge-funds/portal/investors`, { waitUntil: 'networkidle' });
  result.investorAdded = await page.getByText('Demo Harbor Partners').count();
  await page.locator('.fp-table button').first().click();
  result.investorModal = await page.locator('.fp-modal').isVisible().catch(() => false);
  await page.locator('.fp-modal-foot').getByRole('button', { name: 'Close' }).click();

  await page.goto(`${BASE}/hedge-funds/portal/compliance`, { waitUntil: 'networkidle' });
  const approve = page.getByRole('button', { name: 'Approve' }).first();
  result.approveCount = await approve.count();
  if (result.approveCount) { await approve.click(); await page.waitForTimeout(350); }
  result.preclearanceToast = await page.locator('.fp-toast').innerText().catch(() => '');

  await page.goto(`${BASE}/hedge-funds/portal/settings`, { waitUntil: 'networkidle' });
  await page.locator('.fp-switch').first().click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForTimeout(350);
  result.settingsToast = await page.locator('.fp-toast').innerText().catch(() => '');

  await page.goto(`${BASE}/hedge-funds`, { waitUntil: 'networkidle' });
  result.publicPortalLinks = await page.getByRole('link', { name: /Open the fund portal/i }).count();
  result.publicPortalHref = await page.getByRole('link', { name: /Open the fund portal/i }).first().getAttribute('href').catch(() => '');

  const mobile = await makeContext(browser, { width: 390, height: 844, theme: 'light' });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push({ page: 'mobile', error: String(e).slice(0, 300) }));
  mp.on('console', (msg) => { if (msg.type() === 'error') errors.push({ page: 'mobile', console: msg.text().slice(0, 300) }); });
  await mp.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: 'Open fund navigation' }).click();
  result.mobileDrawer = await mp.locator('.fp-drawer').isVisible().catch(() => false);
  await mp.locator('.fp-drawer').getByRole('link', { name: 'Portfolio', exact: true }).click();
  await mp.waitForTimeout(350);
  result.mobileDrawerClosed = await mp.locator('.fp-drawer').count() === 0;
  result.mobilePath = new URL(mp.url()).pathname;

  result.errors = errors.slice(0, 30);
  fs.writeFileSync('.tmp/fund-portal-interactions.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await context.close();
  await mobile.close();
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
