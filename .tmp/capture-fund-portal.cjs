const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:3000';
const sections = ['risk', 'capital', 'research', 'documents', 'reports', 'operations', 'team'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await context.addInitScript(() => {
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const page = await context.newPage();
  for (const section of sections) {
    await page.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `.tmp/fund-portal-desktop-light-${section}.png`, fullPage: false });
  }
  await context.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await mobile.addInitScript(() => {
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const mp = await mobile.newPage();
  for (const section of ['compliance', 'capital', 'risk', 'team']) {
    await mp.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'networkidle' });
    await mp.waitForTimeout(300);
    await mp.screenshot({ path: `.tmp/fund-portal-mobile-light-${section}.png`, fullPage: false });
  }
  await mobile.close();
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
