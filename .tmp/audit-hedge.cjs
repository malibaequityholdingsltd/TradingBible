const { chromium } = require('playwright');
const BASE = 'http://localhost:3000/hedge-funds';
function audit() {
  const parse = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return { r: 0, g: 0, b: 0, a: 0 }; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: p[3] === undefined ? 1 : p[3] }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const contrast = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const over = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const bgFor = (el) => { let n = el; const layers = []; let hasImage = false; while (n && n.nodeType === 1) { const cs = getComputedStyle(n); if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImage = true; const c = parse(cs.backgroundColor); if (c.a > 0.001) { layers.push(c); if (c.a >= 0.995) break; } n = n.parentElement; } let bg = { r: 255, g: 255, b: 255, a: 1 }; for (let i = layers.length - 1; i >= 0; i--) bg = over(layers[i], bg); return { bg, hasImage }; };
  const sel = (el) => { const parts = []; let n = el; for (let i = 0; i < 3 && n && n.nodeType === 1; i++, n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; const cls = [...n.classList].filter(c => !c.startsWith('hover:') && !c.startsWith('group')).slice(0, 2); if (cls.length) s += '.' + cls.join('.'); parts.unshift(s); } return parts.join(' > '); };
  const insideScroller = (el) => { let n = el.parentElement; while (n && n !== document.body) { const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowX)) return true; n = n.parentElement; } return false; };
  const low = [], edge = [], clipped = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); if (r.width <= 0 || r.height <= 0 || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const txt = (el.childElementCount === 0 ? el.textContent : '').trim().replace(/\s+/g, ' '); if (txt && r.width > 0 && r.height > 0 && !el.closest('[aria-hidden="true"]')) { const fg = parse(cs.color); const { bg, hasImage } = bgFor(el); if (fg.a > 0.1 && !hasImage) { const ratio = contrast(fg, bg); if (ratio < 4.5 && (parseFloat(cs.fontSize) < 18 || parseFloat(cs.fontWeight) < 700)) low.push({ text: txt.slice(0, 70), sel: sel(el), color: cs.color, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})`, ratio: Number(ratio.toFixed(2)), size: parseFloat(cs.fontSize) }); } }
    if (!insideScroller(el) && (r.right > innerWidth + 1 || r.left < -1) && r.width > 0 && r.height > 0 && !el.closest('#tb-ticker,.tb-ticker,.pm-marquee')) edge.push({ sel: sel(el), text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] });
    if ((cs.overflowX === 'hidden' || cs.overflowX === 'clip' || cs.whiteSpace === 'nowrap') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && !el.closest('#tb-ticker,.tb-ticker,.pm-marquee') && !el.classList.contains('sr-only')) clipped.push({ sel: sel(el), text: (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 60), sw: el.scrollWidth, cw: el.clientWidth, whiteSpace: cs.whiteSpace, overflowX: cs.overflowX });
  }
  const uniq = (arr) => { const seen = new Set(); return arr.filter(x => { const k = x.sel + '|' + x.text; if (seen.has(k)) return false; seen.add(k); return true; }); };
  return { pageOverflow: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }, lowContrast: { count: low.length, examples: low.slice(0, 10) }, edge: uniq(edge).slice(0, 8), clipped: uniq(clipped).slice(0, 8), theme: document.documentElement.className, bodyBg: getComputedStyle(document.body).backgroundColor };
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => { localStorage.setItem('tb-theme', t); localStorage.setItem('tb:tour-dismissed', '1'); }, theme);
      const page = await ctx.newPage();
      const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
      await page.goto(BASE, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(1500);
      const result = await page.evaluate(audit);
      console.log('AUDIT', theme, width, JSON.stringify(result));
      console.log('ERRORS', theme, width, JSON.stringify(errs));
      await page.screenshot({ path: `.tmp/hedge-${theme}-${width}.png`, fullPage: width === 1440 });
      if (width === 390) {
        await page.screenshot({ path: `.tmp/hedge-${theme}-${width}-top.png` });
      }
      await ctx.close();
    }
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
