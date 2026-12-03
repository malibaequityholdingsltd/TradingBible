const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:3000';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 980 } });
    await context.addInitScript(({ theme }) => {
      localStorage.setItem('tb-theme', theme);
      localStorage.setItem('tb:tour-dismissed', '1');
    }, { theme });
    const page = await context.newPage();
    await page.goto(`${BASE}/hedge-funds`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => {
      const heading = [...document.querySelectorAll('h2')].find((el) => el.textContent.includes('This page explains'));
      if (!heading) return { found: false };
      const card = heading.closest('.glass, [class*="rounded"]');
      const cs = card ? getComputedStyle(card) : null;
      return {
        found: true,
        theme: document.documentElement.className,
        headingColor: getComputedStyle(heading).color,
        cardBg: cs?.backgroundColor,
        cardBgImage: cs?.backgroundImage,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    console.log(theme, JSON.stringify(info));
    await page.screenshot({ path: `.tmp/public-hedge-funds-${theme}.png`, fullPage: false });
    await context.close();
  }
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await mobile.addInitScript(() => {
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const mp = await mobile.newPage();
  await mp.goto(`${BASE}/hedge-funds`, { waitUntil: 'networkidle' });
  await mp.waitForTimeout(300);
  await mp.screenshot({ path: '.tmp/public-hedge-funds-mobile-light.png', fullPage: false });
  console.log('mobile overflow', await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
  await mobile.close();
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
