const { chromium } = require('playwright');

function parseColor(s) {
  const m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
  if (!m) return null;
  return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
}
function lum(c) {
  const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}
function ratio(a, b) {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function blend(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 980 } });
    await ctx.addInitScript((t) => localStorage.setItem('tb-theme', t), theme);
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4173/financial', { waitUntil: 'networkidle' });
    const findings = await page.evaluate(() => {
      const out = [];
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      const lum = (c) => 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
      const els = [...document.querySelectorAll('body *')];
      for (const el of els) {
        if (!el.childNodes.length) continue;
        const direct = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' ');
        if (!direct) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
        if (el.closest('[aria-hidden="true"], .sr-only, .public-page-head__rail')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;
        let node = el, bg = null;
        while (node && node !== document.documentElement) {
          const b = getComputedStyle(node).backgroundColor;
          const c = b.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
          if (c) {
            const col = { r: +c[1], g: +c[2], b: +c[3], a: c[4] === undefined ? 1 : +c[4] };
            if (col.a > 0.8) { bg = col; break; }
          }
          node = node.parentElement;
        }
        if (!bg) bg = { r: 255, g: 255, b: 255, a: 1 };
        const fgRaw = cs.color.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
        if (!fgRaw) continue;
        const fg = { r: +fgRaw[1], g: +fgRaw[2], b: +fgRaw[3], a: fgRaw[4] === undefined ? 1 : +fgRaw[4] };
        const fg2 = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 };
        const cr = ratio(fg2, bg);
        const size = parseFloat(cs.fontSize);
        const bold = Number(cs.fontWeight) >= 600;
        const large = size >= 24 || (size >= 18.66 && bold);
        if (cr < (large ? 3 : 4.5)) {
          out.push({ text: direct.slice(0, 60), cr: Math.round(cr * 100) / 100, size, color: cs.color, bg: `rgb(${bg.r},${bg.g},${bg.b})`, tag: el.tagName, cls: el.className.toString().slice(0, 80) });
        }
      }
      return out;
    });
    console.log(`\n${theme}: ${findings.length} low-contrast text nodes`);
    for (const f of findings.slice(0, 20)) console.log(JSON.stringify(f));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
