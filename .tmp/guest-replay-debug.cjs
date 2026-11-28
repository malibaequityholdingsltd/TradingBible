const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await context.addInitScript(() => {
    localStorage.setItem('tb-theme','light'); localStorage.setItem('tb:tour-dismissed','1');
  });
  const page = await context.newPage();
  page.on('console', m => { if (m.type()==='error') console.log('CONSOLE', m.text().slice(0,200)); });
  await page.goto('http://localhost:3002/app/terminal', {waitUntil:'domcontentloaded'});
  await page.waitForTimeout(6000);
  await page.getByRole('button', {name:'Replay candles on this chart'}).first().click();
  await page.waitForTimeout(4000);
  console.log(await page.evaluate(() => {
    const c = document.querySelector('[data-tb-chart-root] canvas');
    const canvases = [...document.querySelectorAll('[data-tb-chart-root] canvas')].map(x=>({w:x.width,h:x.height,cssw:x.getBoundingClientRect().width,cssh:x.getBoundingClientRect().height}));
    const legend = document.querySelector('.tb-chart-legend')?.textContent.replace(/\s+/g,' ').trim();
    const bar = document.querySelector('.tb-replay-bar')?.textContent.replace(/\s+/g,' ').trim();
    const root = document.querySelector('[data-tb-chart-root]');
    const series = root?.querySelector('table');
    return {canvases, legend, bar, rootRect: root?.getBoundingClientRect().toJSON(), table: series?.outerHTML?.slice(0,1000)};
  }));
  await page.screenshot({path:'.tmp/guest-replay-debug.png'});
  await page.waitForTimeout(5000);
  await page.screenshot({path:'.tmp/guest-replay-debug2.png'});
  await context.close(); await browser.close();
})();
