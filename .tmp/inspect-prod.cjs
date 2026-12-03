const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('https://tradingbible.app/hedge-funds/portal/overview', { waitUntil: 'networkidle' });
  const classes = await page.evaluate(() => {
    const set = new Set();
    document.querySelectorAll('[class]').forEach((el) => el.className.toString().split(/\s+/).forEach((c) => { if (c) set.add(c); }));
    return [...set].filter((c) => /kpi|dock|bottom|nav|drawer|mobile/i.test(c)).sort();
  });
  console.log(classes.join('\n'));
  const cta = await page.locator('a[href="/hedge-funds/portal"]').first().getAttribute('href');
  console.log('CTA', cta);
  await page.goto('https://tradingbible.app/hedge-funds', { waitUntil: 'networkidle' });
  await page.locator('a[href="/hedge-funds/portal"]').first().click();
  await page.waitForLoadState('networkidle');
  console.log('after click:', page.url());
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
