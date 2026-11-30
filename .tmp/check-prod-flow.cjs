const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
  await context.addInitScript(() => {
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const page = await context.newPage();
  const errors = [];
  const api = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('response', (r) => {
    if (r.url().includes('/orderflow')) api.push({ status: r.status(), url: r.url() });
  });
  await page.goto('https://tradingbible.app/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);

  await page.getByRole('tab', { name: 'Order Flow' }).click();
  await page.waitForTimeout(9000);
  const orderflow = await page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.innerText?.replace(/\s+/g, ' ').trim() || '';
    const canvas = document.querySelector('canvas');
    return {
      text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 900),
      canvas: canvas ? { w: canvas.width, h: canvas.height } : null,
      reconnect: /RECONNECTING/i.test(document.body.innerText),
      zeroPrice: /0\.00000/.test(document.body.innerText),
      zeroVol: /VOL \$0(?!\d)/.test(document.body.innerText),
    };
  });
  await page.screenshot({ path: '.tmp/public-orderflow-check.png' });

  await page.getByRole('tab', { name: 'Footprint' }).click();
  await page.waitForTimeout(9000);
  const footprint = await page.evaluate(() => ({
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 700),
    reconnect: /RECONNECTING/i.test(document.body.innerText),
    prints: (document.body.innerText.match(/([\d,]+) prints/g) || []).slice(0, 3),
  }));
  await page.screenshot({ path: '.tmp/public-footprint-check.png' });

  console.log(JSON.stringify({ api: api.slice(-8), errors, orderflow, footprint }, null, 2));
  await browser.close();
})();
