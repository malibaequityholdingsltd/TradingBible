const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await context.addInitScript(() => { localStorage.setItem('tb-theme','light'); localStorage.setItem('tb:tour-dismissed','1'); });
  const page = await context.newPage();
  await page.goto('http://localhost:3002/app/terminal', {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(5000);
  await page.getByRole('button', {name:'Replay candles on this chart'}).first().click();
  await page.waitForTimeout(2500);
  console.log(JSON.stringify(await page.evaluate(() => ({ chart: window.__tbChartDebug, replay: window.__tbReplayDebug })), null, 2));
  await context.close(); await browser.close();
})();
