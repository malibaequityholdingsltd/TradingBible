const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:3000';
const sections = ['overview', 'portfolio', 'risk', 'investors', 'capital', 'compliance', 'documents', 'reports', 'operations', 'team', 'settings'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await context.addInitScript(() => {
    localStorage.setItem('tb-theme', 'dark');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const page = await context.newPage();
  for (const section of sections) {
    await page.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `.tmp/fund-portal-desktop-dark-${section}-v2.png`, fullPage: false });
  }
  await context.close();
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
