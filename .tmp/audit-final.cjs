const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:3002';
const ROUTES = ['/', '/hedge-funds', '/about', '/pricing', '/methodology', '/financial', '/terms', '/privacy', '/cookies', '/risk'];
const PORTAL = ['overview', 'readiness', 'operations', 'audit', 'settings', 'portfolio', 'risk', 'investors', 'lp', 'capital', 'research', 'compliance', 'documents', 'reports', 'team'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const bad = [];
  const rows = [];
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      await context.addInitScript((t) => {
        localStorage.setItem('tb-theme', t);
        localStorage.setItem('tb:tour-dismissed', '1');
      }, theme);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
      await page.route('**/hcgi/api/**', (route) => route.fulfill({ status: 204, body: '' }));

      for (const route of ROUTES) {
        await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(1200);
        const data = await page.evaluate(() => ({
          title: document.title,
          h1: document.querySelector('h1')?.innerText || '',
          description: document.querySelector('meta[name="description"]')?.content || '',
          robots: document.querySelector('meta[name="robots"]')?.content || '',
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          body: document.body.innerText,
        }));
        rows.push({ theme, width, route, title: data.title, h1: data.h1, overflow: data.overflow });
        if (pageErrors.length) bad.push({ theme, width, route, pageErrors: [...pageErrors] });
        pageErrors.length = 0;
        if (data.overflow > 1) bad.push({ theme, width, route, overflow: data.overflow });
        if (!route.endsWith('.txt') && !route.endsWith('.xml') && !data.title) bad.push({ theme, width, route, missing: 'title' });
        if (!route.endsWith('.txt') && !route.endsWith('.xml') && !data.h1 && route !== '/') bad.push({ theme, width, route, missing: 'h1' });
        if (route === '/hedge-funds') {
          for (const term of ['Andra', 'Bloomberg-grade', 'Testimonial', 'Illustrative workflow', 'Desk snapshot', '5 / 5', '1 budget']) {
            if (data.body.includes(term)) bad.push({ theme, width, route, banned: term });
          }
          for (const term of ['The market record', 'read-only', 'no fund vehicle', '0 / 9']) {
            if (!data.body.includes(term)) bad.push({ theme, width, route, missing: term });
          }
        }
        if (route === '/about' && data.body.includes('five markets')) bad.push({ theme, width, route, banned: 'five markets' });
        if (route === '/privacy' && !data.h1.toLowerCase().includes('privacy')) bad.push({ theme, width, route, h1: data.h1 });
        if (route === '/cookies' && !data.h1.toLowerCase().includes('cookie')) bad.push({ theme, width, route, h1: data.h1 });
        if (route === '/risk' && !data.h1.toLowerCase().includes('risk')) bad.push({ theme, width, route, h1: data.h1 });
      }

      for (const section of PORTAL) {
        await page.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(900);
        const data = await page.evaluate(() => ({
          title: document.title,
          robots: document.querySelector('meta[name="robots"]')?.content || '',
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          body: document.body.innerText,
        }));
        rows.push({ theme, width, route: `portal/${section}`, title: data.title, overflow: data.overflow });
        if (pageErrors.length) bad.push({ theme, width, route: `portal/${section}`, pageErrors: [...pageErrors] });
        pageErrors.length = 0;
        if (data.overflow > 1) bad.push({ theme, width, route: `portal/${section}`, overflow: data.overflow });
        if (!data.robots.includes('noindex')) bad.push({ theme, width, route: `portal/${section}`, robots: data.robots });
        for (const term of ['Demo', 'demo', 'illustrative NAV', 'Desk snapshot', '5 / 5']) {
          if (data.body.includes(term)) bad.push({ theme, width, route: `portal/${section}`, banned: term });
        }
      }
      await context.close();
    }
  }
  await browser.close();
  console.log(JSON.stringify({ runs: rows.length, bad, titles: rows.filter((r) => r.width === 1440 && r.theme === 'light' && !r.route.startsWith('portal/')).map((r) => ({ route: r.route, title: r.title, h1: r.h1 })) }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
