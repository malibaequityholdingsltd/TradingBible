const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://127.0.0.1:3000';
const OUT = '.tmp/public-v3';
fs.mkdirSync(OUT, { recursive: true });

async function capture(theme, viewport, label) {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await context.addInitScript((nextTheme) => {
    localStorage.setItem('tb-theme', nextTheme);
    localStorage.setItem('tb:tour-dismissed', '1');
  }, theme);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of ['/methodology', '/financial', '/hedge-funds', '/hedge-funds/portal/readiness']) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/${label}-${route.replace(/\//g, '_') || 'root'}.png`, fullPage: true });
    const metrics = await page.evaluate(() => ({
      h1: [...document.querySelectorAll('h1')].map((el) => el.textContent.trim()),
      h2: document.querySelectorAll('h2').length,
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      height: document.documentElement.scrollHeight,
    }));
    console.log(label, route, JSON.stringify(metrics));
  }
  console.log(label, 'errors', errors);
  await context.close();
  await browser.close();
}

(async () => {
  await capture('dark', { width: 1440, height: 980 }, 'desktop-dark');
  await capture('light', { width: 1440, height: 980 }, 'desktop-light');
  await capture('dark', { width: 390, height: 844 }, 'mobile-dark');
})().catch((error) => { console.error(error); process.exit(1); });
