const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1024, height: 980 } });
  await context.addInitScript(({ session }) => {
    if (session) {
      localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
      localStorage.setItem('tb:admin-preview', '1');
    }
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { session });
  const page = await context.newPage();
  await page.goto('http://localhost:3002/app/terminal', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => ({
    url: location.href,
    focus: !!document.querySelector('.tb-focus-root'),
    tops: [...document.querySelectorAll('.tb-focus-top')].map((el) => {
      const r = el.getBoundingClientRect();
      return { rect: r.toJSON(), display: getComputedStyle(el).display };
    }),
    buttons: [...document.querySelectorAll('.tb-focus-top button')].map((el) => ({
      name: el.getAttribute('aria-label') || el.title || el.textContent.trim(),
      display: getComputedStyle(el).display,
      rect: el.getBoundingClientRect().toJSON(),
    })),
    body: document.body.innerText.slice(0, 200),
  })));
  await page.screenshot({ path: '.tmp/debug-b-1024.png' });
  await browser.close();
})();
