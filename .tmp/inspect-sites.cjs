const { chromium } = require('playwright');
const fs = require('fs');

const targets = [
  { name: 'thefreechart', url: 'https://thefreechart.com/chart' },
  { name: 'openmarket', url: 'https://openmarket.xyz/chart/' },
];

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const out = {};
  for (const t of targets) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      deviceScaleFactor: 1,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('requestfailed', (r) => errors.push(`REQ ${r.url().slice(0, 160)} ${r.failure()?.errorText || ''}`));
    page.on('request', (r) => { if (requests.length < 120) requests.push(r.url()); });
    await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch((e) => errors.push(`GOTO ${e}`));
    await page.waitForTimeout(12000);
    await page.screenshot({ path: `.tmp/site-${t.name}-1440.png`, fullPage: false }).catch(() => {});
    const data = await page.evaluate(() => {
      const vis = (el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.01 && r.width > 0 && r.height > 0;
      };
      const text = (document.body.innerText || '').replace(/\s+/g, ' ').trim();
      const buttons = [...document.querySelectorAll('button, [role="button"], a')].filter(vis).slice(0, 160).map((el) => ({
        tag: el.tagName.toLowerCase(),
        text: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 90),
        aria: el.getAttribute('aria-label') || '',
        title: el.getAttribute('title') || '',
        cls: String(el.className || '').slice(0, 140),
        rect: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
      }));
      const regions = [...document.querySelectorAll('header, nav, aside, main, section, [class*="toolbar"], [class*="sidebar"], [class*="panel"], [class*="chart"]')].filter(vis).slice(0, 100).map((el) => ({
        tag: el.tagName.toLowerCase(),
        cls: String(el.className || '').slice(0, 160),
        rect: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })(),
        bg: getComputedStyle(el).backgroundColor,
        color: getComputedStyle(el).color,
      }));
      const cssVars = {};
      for (const sheet of [...document.styleSheets]) {
        try {
          for (const rule of [...sheet.cssRules]) {
            if (rule.selectorText === ':root' || rule.selectorText === 'html' || rule.selectorText === 'body') {
              for (const prop of [...rule.style]) {
                if (prop.startsWith('--')) cssVars[prop] = rule.style.getPropertyValue(prop).trim();
              }
            }
          }
        } catch { /* cross-origin */ }
      }
      return { title: document.title, url: location.href, text: text.slice(0, 12000), buttons, regions, cssVars };
    });
    out[t.name] = { ...data, errors: errors.slice(0, 30), requests: [...new Set(requests)].slice(0, 80) };
    await context.close();
  }
  fs.writeFileSync('.tmp/site-inspect.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify({ thefreechart: { title: out.thefreechart?.title, text: out.thefreechart?.text?.slice(0, 3000), buttons: out.thefreechart?.buttons?.slice(0, 50), errors: out.thefreechart?.errors }, openmarket: { title: out.openmarket?.title, text: out.openmarket?.text?.slice(0, 3000), buttons: out.openmarket?.buttons?.slice(0, 50), errors: out.openmarket?.errors } }, null, 2));
  await browser.close();
})();
