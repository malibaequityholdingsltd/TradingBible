const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch (e) { console.error('no session', e.message); }
const BASE = 'http://localhost:3002';
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript(({ session }) => {
    if (session) {
      localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
      localStorage.setItem('tb:admin-preview', '1');
    }
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { session });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  const routes = ['/admin', '/admin/users', '/admin/billing', '/admin/settings', '/admin/company', '/admin/affiliates', '/admin/atelier', '/atelier', '/app'];
  const out = {};
  for (const route of routes) {
    await page.goto(BASE + route, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3500);
    const info = await page.evaluate(() => {
      const bad = [];
      const all = document.querySelectorAll('body *');
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.width * r.height < 900) continue;
        const s = getComputedStyle(el);
        if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.05) continue;
        const bg = s.backgroundColor;
        const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/);
        if (!m) continue;
        const [rr, gg, bb] = [+m[1], +m[2], +m[3]];
        const aa = m[4] === undefined ? 1 : +m[4];
        if (aa < 0.08) continue;
        const warm = rr - bb;
        if (rr >= 150 && warm >= 12 && rr >= gg - 4) {
          bad.push({ tag: el.tagName, cls: String(el.className).slice(0, 90), bg, area: Math.round(r.width * r.height), text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70) });
        }
      }
      const h = document.documentElement;
      return {
        path: location.pathname + location.search,
        title: document.title,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        htmlClass: h.className,
        bad: bad.slice(0, 30),
        badCount: bad.length,
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        adminLayout: !!document.querySelector('.admin-shell, .tb-admin, [class*="admin"]'),
        loginForm: !!document.querySelector('input[type="password"]'),
      };
    });
    out[route] = { ...info, errors: [...errors] };
    await page.screenshot({ path: `.tmp/admin-light-${route.replace(/[^a-z0-9]+/gi, '_') || 'root'}.png`, fullPage: false });
    errors.length = 0;
  }
  fs.writeFileSync('.tmp/verify-admin-light.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
