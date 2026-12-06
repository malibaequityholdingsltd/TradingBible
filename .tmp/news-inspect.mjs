import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
const page = await context.newPage();
await page.goto('http://127.0.0.1:3000/app/terminal?symbol=AAPL&view=news', { waitUntil: 'domcontentloaded' });
await page.locator('.tb-focus-panel').waitFor({ state: 'visible', timeout: 30000 });
await page.waitForTimeout(1500);
const info = await page.evaluate(() => {
  const q = (selector) => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const s = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    return { text: (el.textContent || '').trim().slice(0, 40), color: s.color, background: s.backgroundColor, width: rect.width, x: rect.x, height: rect.height, overflowX: s.overflowX };
  };
  return {
    theme: document.documentElement.className,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    overlay: q('.tb-focus-panel-overlay'),
    panel: q('.tb-focus-panel'),
    newsGrid: q('.tb-focus-panel > div'),
    firstCard: q('.tb-focus-panel section a'),
    firstHeadline: q('.tb-focus-panel section span'),
    bodyBg: getComputedStyle(document.body).backgroundColor,
  };
});
console.log(JSON.stringify(info, null, 2));
await page.screenshot({ path: '.tmp/gating-audit/news-phone.png' });
await browser.close();
