const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  const errors = [];
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const path of ['/hedge-funds/portal', '/hedge-funds/portal/overview', '/hedge-funds/portal/investors', '/hedge-funds/portal/compliance', '/hedge-funds/portal/settings']) {
    const res = await page.goto(`https://tradingbible.app${path}`, { waitUntil: 'networkidle' });
    const h1 = await page.locator('h1').first().innerText();
    console.log(res.status(), path, '->', h1.trim().slice(0, 60));
  }
  const sw = await page.evaluate(async () => (await fetch('/sw.js')).text());
  console.log('sw has portal precache:', /HedgeFundPortal|hedge-funds/.test(sw));
  console.log('errors:', JSON.stringify(errors.filter(e => !/404|favicon|manifest/i.test(e))));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
