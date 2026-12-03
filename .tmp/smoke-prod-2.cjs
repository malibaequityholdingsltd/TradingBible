const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  await page.goto('https://tradingbible.app/hedge-funds/portal/overview', { waitUntil: 'networkidle' });
  console.log('KPI cards:', await page.locator('.at-kpi').count());
  console.log('disclaimer:', await page.getByText(/proposed|illustrative|not an offer/i).count());
  await page.goto('https://tradingbible.app/hedge-funds', { waitUntil: 'networkidle' });
  const hrefs = await page.locator('a[href*="portal"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  console.log('portal links:', JSON.stringify(hrefs));
  await page.locator('a[href*="portal"]').first().click();
  await page.waitForLoadState('networkidle');
  console.log('after click:', page.url());
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto('https://tradingbible.app/hedge-funds/portal/overview', { waitUntil: 'networkidle' });
  console.log('mobile dock visible:', await mobile.locator('.fp-bottom-dock').isVisible());
  console.log('mobile overflow:', await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
