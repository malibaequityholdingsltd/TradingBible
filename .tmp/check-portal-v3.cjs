const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://127.0.0.1:3000';
const OUT = '.tmp/portal-v3';
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run(theme, viewport, label) {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript((nextTheme) => {
    localStorage.setItem('tb-theme', nextTheme);
    localStorage.setItem('tb:tour-dismissed', '1');
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });

  const sections = ['overview', 'readiness', 'lp', 'audit', 'investors', 'settings'];
  const results = [];
  for (const section of sections) {
    await page.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      height: document.documentElement.scrollHeight,
      title: document.title,
      h1: document.querySelector('.fp-page-title')?.textContent?.trim() || '',
      navCount: document.querySelectorAll('.fp-nav-link').length,
    }));
    await page.screenshot({ path: `${OUT}/${label}-${section}.png`, fullPage: true });
    results.push({ section, ...metrics, overflow: metrics.scrollWidth > metrics.clientWidth + 1 });
  }

  // Interaction: open the build register edit modal.
  await page.goto(`${BASE}/hedge-funds/portal/readiness`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  await page.locator('.fp-table--build tbody tr').first().locator('button').click();
  await page.waitForTimeout(250);
  const gateModal = await page.locator('.fp-modal').isVisible();
  await page.locator('.fp-modal select').nth(1).selectOption('In progress');
  await page.locator('.fp-modal textarea').first().fill('Demo evidence check: no actual legal evidence exists.');
  await page.screenshot({ path: `${OUT}/${label}-readiness-modal.png`, fullPage: false });
  await page.locator('.fp-modal button[type="submit"]').click();
  await page.waitForTimeout(350);
  const gateToast = await page.locator('.fp-toast').textContent().catch(() => '');
  const persisted = await page.evaluate(() => {
    const raw = localStorage.getItem('tbc-fund-portal-v1:buildGates');
    if (!raw) return null;
    const gates = JSON.parse(raw);
    return gates.find((gate) => gate.id === 'bg01')?.status || null;
  });

  // Interaction: LP request + acknowledgement.
  await page.goto(`${BASE}/hedge-funds/portal/lp`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  await page.getByRole('tab', { name: /Documents/i }).click();
  await page.waitForTimeout(200);
  const ackBefore = await page.locator('.fp-acknowledged').count();
  await page.locator('.fp-table button').first().click();
  await page.waitForTimeout(250);
  const ackAfter = await page.locator('.fp-acknowledged').count();
  await page.getByRole('button', { name: /New request/i }).first().click();
  await page.waitForTimeout(250);
  const requestModal = await page.locator('.fp-modal').isVisible();
  await page.locator('.fp-modal textarea').fill('Demo request from automated audit.');
  await page.locator('.fp-modal button[type="submit"]').click();
  await page.waitForTimeout(350);
  const requestToast = await page.locator('.fp-toast').textContent().catch(() => '');

  // Interaction: audit inspect.
  await page.goto(`${BASE}/hedge-funds/portal/audit`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  await page.locator('.fp-table--audit tbody tr').first().getByRole('button', { name: /Inspect/i }).click();
  await page.waitForTimeout(250);
  const auditModal = await page.locator('.fp-modal').isVisible();
  await page.screenshot({ path: `${OUT}/${label}-audit-modal.png`, fullPage: false });
  await page.locator('.fp-modal button').filter({ hasText: /^Close$/ }).click();
  await page.waitForTimeout(200);

  const final = await page.evaluate(() => ({
    auditCount: JSON.parse(localStorage.getItem('tbc-fund-portal-v1:auditEvents') || '[]').length,
    requestCount: JSON.parse(localStorage.getItem('tbc-fund-portal-v1:lpRequests') || '[]').length,
    acknowledged: JSON.parse(localStorage.getItem('tbc-fund-portal-v1:acknowledgedDocs') || '[]').length,
  }));

  console.log(JSON.stringify({ label, results, gateModal, gateToast, persisted, ackBefore, ackAfter, requestModal, requestToast, auditModal, final, errors }, null, 2));
  await context.close();
  await browser.close();
}

(async () => {
  await run('dark', { width: 1440, height: 980 }, 'desktop-dark');
  await run('light', { width: 1440, height: 980 }, 'desktop-light');
  await run('dark', { width: 390, height: 844 }, 'mobile-dark');
})().catch((error) => { console.error(error); process.exit(1); });
