const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  for (const width of [1440, 1280, 1024, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 980 } });
    await context.addInitScript(({session}) => {
      if (session) {
        localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
        localStorage.setItem('tb:admin-preview', '1');
      }
      localStorage.setItem('tb-theme', 'light');
      localStorage.setItem('tb:tour-dismissed', '1');
    }, {session});
    const page = await context.newPage();
    await page.goto('http://localhost:3002/app/terminal', {waitUntil:'domcontentloaded', timeout:60000});
    await page.waitForTimeout(4500);
    const data = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel); if (!el) return null;
        const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
        return {x:r.x,y:r.y,w:r.width,h:r.height,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,overflowX:s.overflowX,display:s.display,flex:s.flex,minWidth:s.minWidth,text:el.textContent.replace(/\s+/g,' ').trim().slice(0,120)};
      };
      const q = box('.tb-focus-quote');
      const controls = box('.tb-focus-quote__controls');
      const stats = box('.tb-focus-quote__stats');
      const price = box('.tb-focus-quote__price');
      const id = box('.tb-focus-quote__identity');
      const tools = [...document.querySelectorAll('.tb-focus-quote__controls > *')].map(el => { const r=el.getBoundingClientRect(); return {tag:el.tagName, cls:el.className, x:Math.round(r.x), w:Math.round(r.width), text:el.textContent.replace(/\s+/g,' ').trim().slice(0,40), display:getComputedStyle(el).display}; });
      const top = box('.tb-focus-top');
      const topControls = box('.tb-focus-top__controls');
      const workspaces = box('.tb-focus-workspaces');
      const wsButtons = [...document.querySelectorAll('.tb-focus-workspaces button')].map(el => { const r=el.getBoundingClientRect(); return {text:el.textContent.trim(), x:Math.round(r.x), w:Math.round(r.width), display:getComputedStyle(el).display}; });
      return { path:location.pathname, innerWidth:innerWidth, q, id, price, controls, stats, tools, top, topControls, workspaces, wsButtons, bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    console.log('\nWIDTH', width, JSON.stringify(data, null, 2));
    await page.screenshot({path:`.tmp/inspect-focus-${width}.png`});
    await context.close();
  }
  await browser.close();
})();
