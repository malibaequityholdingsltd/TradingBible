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
  await page.goto('http://localhost:3002/app/terminal?desk=1&view=replay', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => {
    const bar = document.querySelector('.tb-replay-bar');
    const r = bar?.getBoundingClientRect();
    return {
      url: location.href,
      focus: !!document.querySelector('.tb-focus-root'),
      deskLeft: !!document.querySelector('.tb-desk-rail--left'),
      deskRight: !!document.querySelector('.tb-desk-rail--right'),
      bar: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
      buttons: [...document.querySelectorAll('.tb-replay-bar button')].map((el) => {
        const br = el.getBoundingClientRect();
        return { name: el.getAttribute('aria-label') || el.title, x: Math.round(br.x), y: Math.round(br.y), w: Math.round(br.width), h: Math.round(br.height), inView: br.x >= 0 && br.right <= innerWidth && br.y >= 0 && br.bottom <= innerHeight };
      }),
      barText: bar?.innerText?.replace(/\s+/g, ' ').trim(),
    };
  }));
  await page.screenshot({ path: '.tmp/final-desk-replay-1024.png' });
  await browser.close();
})();
