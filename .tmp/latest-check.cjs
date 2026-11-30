const { chromium } = require('playwright');
const fs = require('fs');

const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  for (const width of [1024, 1280, 390]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await context.addInitScript(({ session }) => {
      if (session) {
        localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
        localStorage.setItem('tb:admin-preview', '1');
      }
      localStorage.setItem('tb-theme', 'light');
      localStorage.setItem('tb:tour-dismissed', '1');
    }, { session });
    const page = await context.newPage();
    await page.goto('http://localhost:3002/app/terminal', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    console.log('\nFOCUS', width, await page.evaluate(() => {
      const rect = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(el).display };
      };
      const buttons = [...document.querySelectorAll('.tb-focus-top button, .tb-focus-top a')].map((el) => {
        const r = el.getBoundingClientRect();
        return { name: el.getAttribute('aria-label') || el.title || el.textContent.trim().slice(0, 24), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(el).display, inView: r.x >= 0 && r.right <= innerWidth };
      });
      return {
        top: rect('.tb-focus-top'),
        lead: rect('.tb-focus-top__lead'),
        workspaces: rect('.tb-focus-workspaces'),
        controls: rect('.tb-focus-top__controls'),
        quote: rect('.tb-focus-quote'),
        side: rect('.tb-focus-side'),
        stage: rect('.tb-focus-stage'),
        buttons,
      };
    }));
    await page.screenshot({ path: `.tmp/latest-focus-${width}.png` });
    await context.close();
  }

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => {
    localStorage.setItem('tb-theme', 'light');
    localStorage.setItem('tb:tour-dismissed', '1');
  });
  const page = await context.newPage();
  await page.goto('http://localhost:3002/app/terminal?view=replay', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  console.log('\nPUBLIC 390', await page.evaluate(() => {
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(el).display };
    };
    return {
      inner: [innerWidth, innerHeight],
      html: rect('html'),
      body: rect('body'),
      term: rect('.tb-pub-term'),
      header: rect('.tb-pub-term__header'),
      main: rect('.tb-pub-term main'),
      root: rect('.tb-pub-term [data-tb-chart-root]'),
      replay: rect('.tb-replay-bar'),
      replayButtons: [...document.querySelectorAll('.tb-replay-bar button')].map((el) => {
        const r = el.getBoundingClientRect();
        return { name: el.getAttribute('aria-label') || el.title, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), inView: r.x >= 0 && r.right <= innerWidth };
      }),
      footer: rect('.tb-pub-term__footer'),
    };
  }));
  await page.screenshot({ path: '.tmp/latest-public-390.png' });
  await context.close();

  await browser.close();
})();
