const { chromium } = require('playwright');
const BASE = 'https://tradingbible.app';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const [theme, width, height, name] of [['light', 1440, 980, 'desktop-light'], ['dark', 390, 844, 'mobile-dark']]) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await ctx.addInitScript((t) => { localStorage.setItem('tb-theme', t); localStorage.setItem('tb:tour-dismissed', '1'); }, theme);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const res = await page.goto(`${BASE}/financial`, { waitUntil: 'networkidle' });
    const h1 = (await page.locator('h1').first().innerText()).trim();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const cardText = await page.getByText('No production card is issued').count();
    const issuerText = await page.getByText('No issuer or BIN sponsor is appointed').count();
    const delaware = await page.getByText(/Delaware incorporation is not a financial-services licence/i).count();
    await page.screenshot({ path: `.tmp/prod-financial-${name}.png`, fullPage: false });
    console.log(JSON.stringify({ name, status: res.status(), overflow, h1: h1.slice(0, 80), cardText, issuerText, delaware, errors: errors.filter(e => !/404|favicon|manifest|ads|placement/i.test(e)) }));
    await ctx.close();
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } });
  await page.goto(`${BASE}/financial`, { waitUntil: 'networkidle' });
  const footerLink = await page.locator('a[href="/financial"]').count();
  const walletLink = await page.locator('a[href="/app/wallet"]').count();
  console.log(JSON.stringify({ footerLink, walletLink }));
  for (const path of ['/hedge-funds', '/hedge-funds/portal/overview', '/api/health', '/sw.js']) {
    const r = await page.request.get(`${BASE}${path}`);
    console.log(path, r.status(), (await r.text()).length);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
