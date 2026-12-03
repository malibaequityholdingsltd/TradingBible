const { chromium } = require('playwright');

const BASE = 'http://127.0.0.1:3000';
const ROUTES = [
  '/', '/pricing', '/features', '/about', '/security', '/academy', '/affiliate', '/tv', '/terms',
  '/login', '/hedge-funds', '/methodology', '/financial', '/hedge-funds/portal/readiness', '/hedge-funds/portal/lp', '/hedge-funds/portal/audit', '/fund', '/fundraising', '/blog', '/careers', '/contact', '/faq',
  '/community', '/team', '/launch', '/programs', '/affiliates', '/developers/tbc', '/chain',
  '/stock/TB', '/tbc', '/tbc/whitepaper', '/tbc/tokenomics', '/tbc/documents', '/tbc/purchases',
  '/tbc/eligibility', '/tbc/compliance', '/tbc/separation', '/tbc/faqs',
];
const DARK_ROUTES = ['/', '/pricing', '/features', '/hedge-funds', '/methodology', '/financial', '/hedge-funds/portal/readiness', '/hedge-funds/portal/lp', '/hedge-funds/portal/audit', '/login', '/fund', '/tbc', '/stock/TB'];

function pageAudit() {
  const parse = (s) => {
    const m = String(s).match(/rgba?\(([^)]+)\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 0 };
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgFor = (el) => {
    let n = el; const layers = []; let hasImage = false;
    while (n && n.nodeType === 1) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImage = true;
      const c = parse(cs.backgroundColor);
      if (c.a > 0.001) { layers.push(c); if (c.a >= 0.995) break; }
      n = n.parentElement;
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg);
    return { bg, hasImage };
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };
  const insideScroller = (el) => {
    let n = el.parentElement;
    while (n && n !== document.body) { const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowX)) return true; n = n.parentElement; }
    return false;
  };
  const nodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode; const text = t.textContent.trim().replace(/\s+/g, ' ');
    if (text.length < 2) continue;
    const el = t.parentElement; if (!el || !visible(el)) continue;
    const cs = getComputedStyle(el); if (cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)' && cs.backgroundClip === 'text') continue;
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    const { bg, hasImage } = bgFor(el);
    const fg = parse(cs.color); if (fg.a < 0.05) continue;
    const ratio = contrast(fg, bg);
    const size = parseFloat(cs.fontSize) || 12; const weight = parseInt(cs.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    if (ratio < (large ? 3 : 4.5) && !hasImage) nodes.push({ text: text.slice(0, 60), ratio: +ratio.toFixed(2) });
  }
  const edge = []; const clipped = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || !el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    if (!insideScroller(el) && (r.right > innerWidth + 1 || r.left < -1) && r.width > 0 && r.height > 0) {
      edge.push({ text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 50), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    }
    const cs = getComputedStyle(el);
    if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.whiteSpace === 'nowrap') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      clipped.push({ text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 50), sw: el.scrollWidth, cw: el.clientWidth });
    }
  }
  const uniq = (arr) => { const seen = new Set(); return arr.filter((x) => { const k = JSON.stringify(x); if (seen.has(k)) return false; seen.add(k); return true; }); };
  return {
    pageOverflow: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth },
    lowContrast: { count: nodes.length, examples: nodes.slice(0, 5) },
    edge: uniq(edge).slice(0, 5),
    clipped: uniq(clipped).slice(0, 5),
    theme: document.documentElement.className,
    title: document.title,
  };
}

async function makeContext(browser, { width, height, theme }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(({ theme }) => {
    localStorage.setItem('tb-theme', theme);
    localStorage.setItem('tb:tour-dismissed', '1');
    localStorage.removeItem('tb-whitelabel');
  }, { theme });
  return context;
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const results = [];
  const errors = [];

  for (const config of [
    { width: 1440, height: 980, theme: 'light', label: 'desktop-light', routes: ROUTES },
    { width: 390, height: 844, theme: 'light', label: 'mobile-light', routes: ROUTES },
    { width: 1440, height: 980, theme: 'dark', label: 'desktop-dark', routes: DARK_ROUTES },
  ]) {
    const context = await makeContext(browser, config);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push({ page: config.label, error: String(e).slice(0, 220) }));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push({ page: config.label, console: msg.text().slice(0, 220) }); });
    for (const route of config.routes) {
      try {
        await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(450);
        const audit = await page.evaluate(pageAudit);
        const row = { label: config.label, route, ...audit };
        results.push(row);
        console.log('AUDIT', config.label, route, JSON.stringify({ overflow: audit.pageOverflow.sw - audit.pageOverflow.cw, low: audit.lowContrast.count, edge: audit.edge.length, clipped: audit.clipped.length, theme: audit.theme }));
      } catch (error) {
        errors.push({ page: `${config.label}:${route}`, error: String(error).slice(0, 220) });
        console.log('AUDIT_ERROR', config.label, route, String(error).slice(0, 180));
      }
    }
    await context.close();
  }

  console.log('SUMMARY', JSON.stringify({
    pages: results.length,
    lowContrast: results.reduce((sum, r) => sum + r.lowContrast.count, 0),
    edge: results.reduce((sum, r) => sum + r.edge.length, 0),
    clipped: results.reduce((sum, r) => sum + r.clipped.length, 0),
    overflow: results.filter((r) => r.pageOverflow.sw > r.pageOverflow.cw + 1).length,
    errors: errors.slice(0, 20),
  }, null, 2));
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
