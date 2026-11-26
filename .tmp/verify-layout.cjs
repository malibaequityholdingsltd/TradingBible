const { chromium } = require('playwright');
const fs = require('fs');
const session = JSON.parse(fs.readFileSync('/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json', 'utf8'));
async function run(browser, w, h, url, wait = 6000) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  await context.addInitScript(({ session }) => {
    localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
    localStorage.setItem('tb:admin-preview', '1');
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { session });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(wait);
  const info = await page.evaluate(() => {
    const b = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height), display: cs.display, sw: el.scrollWidth, cw: el.clientWidth }; };
    const top = document.querySelector('.tb-focus-top');
    return {
      vw: innerWidth, docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      focus: !!document.querySelector('.tb-focus-root'),
      top: b('.tb-focus-top'), topScroll: top ? { sw: top.scrollWidth, cw: top.clientWidth } : null,
      controls: b('.tb-focus-top__controls'), lead: b('.tb-focus-top__lead'), quote: b('.tb-focus-top__quote'),
      rail: b('.tb-focus-rail:not(.is-mobile)'), stage: b('.tb-focus-stage'), tabs: b('.tb-focus-tabs'),
      leftDesk: b('.tb-desk-rail--left'), rightDesk: b('.tb-desk-rail--right'),
      watchBtn: !!document.querySelector('[aria-label="Show watchlist rail"]'), ticketBtn: !!document.querySelector('[aria-label="Show order ticket"]'),
      bars: document.querySelector('.tb-focus-status')?.textContent?.match(/([\d,]+) bars/)?.[1] || '',
    };
  });
  await context.close();
  return { info, errors };
}
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const out = {};
  out.focus1024 = await run(browser, 1024, 768, 'http://localhost:3002/app/terminal');
  out.focus1280 = await run(browser, 1280, 800, 'http://localhost:3002/app/terminal');
  out.desk1280 = await run(browser, 1280, 800, 'http://localhost:3002/app/terminal?desk=1');
  out.desk1024 = await run(browser, 1024, 768, 'http://localhost:3002/app/terminal?desk=1');
  // daily history
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
  await context.addInitScript(({ session }) => {
    localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
    localStorage.setItem('tb:admin-preview', '1');
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { session });
  const page = await context.newPage();
  await page.goto('http://localhost:3002/app/terminal?symbol=AAPL', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(6000);
  await page.getByRole('button', { name: '1d', exact: true }).click();
  await page.waitForTimeout(4000);
  out.daily = await page.evaluate(() => ({
    bars: document.querySelector('.tb-focus-status')?.textContent?.match(/([\d,]+) bars/)?.[1] || '',
    status: document.querySelector('.tb-focus-status')?.textContent?.replace(/\s+/g, ' ').trim() || '',
    canvas: document.querySelectorAll('.tb-focus-chart canvas').length,
  }));
  await page.screenshot({ path: '.tmp/final-daily-1440.png' });
  await context.close();
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
