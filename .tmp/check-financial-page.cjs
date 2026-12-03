const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:4173';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const [theme, width, height, name] of [['light', 1440, 980, 'desktop-light'], ['dark', 1440, 980, 'desktop-dark'], ['light', 390, 844, 'mobile-light'], ['dark', 390, 844, 'mobile-dark']]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript((t) => {
      localStorage.setItem('tb-theme', t);
      localStorage.setItem('tb:tour-dismissed', '1');
    }, theme);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const res = await page.goto(`${BASE}/financial`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const h1 = (await page.locator('h1').first().innerText()).trim();
    const h2s = await page.locator('h2').count();
    const details = await page.locator('details').count();
    const bodyBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.screenshot({ path: `.tmp/financial-${name}.png`, fullPage: false });
    await page.screenshot({ path: `.tmp/financial-${name}-full.png`, fullPage: true });
    console.log(JSON.stringify({ name, status: res.status(), overflow, h1: h1.slice(0, 70), h2s, details, bodyBg, errors: errors.filter(e => !/404|favicon|manifest/i.test(e)) }));
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
