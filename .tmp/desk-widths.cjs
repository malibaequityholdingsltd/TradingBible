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
  await page.goto('http://localhost:3002/app/terminal?desk=1', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  console.log(await page.evaluate(() => {
    const info = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return { sel, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: s.display, flex: s.flex, grid: s.gridTemplateColumns, padding: s.padding, gap: s.gap };
    };
    const all = (sel) => [...document.querySelectorAll(sel)].map((el) => {
      const r = el.getBoundingClientRect();
      return { cls: String(el.className).slice(0, 80), x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height) };
    });
    return {
      sidebar: info('.ex-sidebar'),
      shell: info('.tb-app-shell'),
      main: info('.tb-app-shell main'),
      term: info('.tb-term'),
      center: info('.tb-term__center'),
      left: info('.tb-desk-rail--left'),
      right: info('.tb-desk-rail--right'),
      stage: info('.tb-term-stage'),
      chartRoot: info('[data-tb-chart-root]'),
      chartRail: info('[data-tb-chart-root] .tb-chart-rail'),
      chartCanvas: info('[data-tb-chart-root] canvas'),
      grids: all('.tb-term > *, .tb-term__center, .tb-desk-rail'),
    };
  }));
  await browser.close();
})();
