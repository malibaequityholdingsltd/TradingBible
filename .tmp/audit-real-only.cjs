const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:3002';
const SECTIONS = ['overview', 'portfolio', 'risk', 'readiness', 'investors', 'lp', 'capital', 'research', 'compliance', 'documents', 'reports', 'audit', 'operations', 'team', 'settings'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const results = [];
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      await context.addInitScript((t) => {
        localStorage.setItem('tb-theme', t);
        localStorage.setItem('tb:tour-dismissed', '1');
      }, theme);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
      page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource|net::ERR/.test(msg.text())) errors.push(`console: ${msg.text().slice(0, 200)}`); });

      for (const section of SECTIONS) {
        await page.goto(`${BASE}/hedge-funds/portal/${section}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(900);
        const data = await page.evaluate(() => ({
          title: document.title,
          robots: document.querySelector('meta[name="robots"]')?.content || '',
          body: document.body.innerText.slice(0, 1200),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          auditV2: localStorage.getItem('tbc-fund-portal-v2:auditEvents'),
          auditV1: localStorage.getItem('tbc-fund-portal:auditEvents'),
          fundText: document.body.innerText.includes('no fund vehicle'),
        }));
        results.push({ theme, width, section, errors: [...errors], ...data });
        errors.length = 0;
      }

      for (const route of ['/hedge-funds', '/privacy', '/cookies', '/risk', '/about']) {
        await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
        await page.waitForTimeout(900);
        const data = await page.evaluate(() => ({
          title: document.title,
          body: document.body.innerText,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          h1: document.querySelector('h1')?.innerText || '',
        }));
        results.push({ theme, width, section: route, errors: [...errors], ...data });
        errors.length = 0;
      }
      await context.close();
    }
  }
  await browser.close();

  const bad = [];
  for (const r of results) {
    if (r.errors.length) bad.push({ kind: 'error', theme: r.theme, width: r.width, section: r.section, errors: r.errors });
    if (r.overflow > 1) bad.push({ kind: 'overflow', theme: r.theme, width: r.width, section: r.section, overflow: r.overflow });
    if (SECTIONS.includes(r.section)) {
      if (!r.robots.includes('noindex')) bad.push({ kind: 'robots', theme: r.theme, width: r.width, section: r.section, robots: r.robots });
      if (r.auditV1) bad.push({ kind: 'v1-storage', theme: r.theme, width: r.width, section: r.section, value: r.auditV1.slice(0, 80) });
      if (r.section === 'overview' && !r.fundText) bad.push({ kind: 'missing-fund-warning', theme: r.theme, width: r.width, section: r.section });
    }
    if (r.section === '/hedge-funds') {
      for (const term of ['Andra', 'Illustrative workflow', 'Desk snapshot', '5 / 5', '1 budget', 'Bloomberg-grade']) {
        if (String(r.body).includes(term)) bad.push({ kind: 'banned-text', theme: r.theme, width: r.width, section: r.section, term });
      }
      for (const term of ['The market record', 'not a fund offering', 'read-only']) {
        if (!String(r.body).includes(term)) bad.push({ kind: 'missing-text', theme: r.theme, width: r.width, section: r.section, term });
      }
    }
    if (r.section === '/about' && /five markets/.test(String(r.body))) {
      bad.push({ kind: 'market-count', theme: r.theme, width: r.width, section: r.section });
    }
    for (const route of ['/privacy', '/cookies', '/risk']) {
      if (r.section === route && !String(r.h1).trim()) bad.push({ kind: 'missing-h1', theme: r.theme, width: r.width, section: r.section });
    }
  }

  console.log(JSON.stringify({ runs: results.length, bad, sample: results.filter(r => r.width === 1440 && r.theme === 'dark').map(r => ({ section: r.section, title: r.title, overflow: r.overflow, body: String(r.body).slice(0, 180).replace(/\n/g, ' | ') })) }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
