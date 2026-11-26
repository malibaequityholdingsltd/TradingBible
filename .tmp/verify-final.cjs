const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
const session = JSON.parse(fs.readFileSync(SESSION, 'utf8'));

async function memberContext(browser, w, h) {
  const context = await browser.newContext({ viewport: { width: w, height: h } });
  await context.addInitScript(({ session }) => {
    localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
    localStorage.setItem('tb:admin-preview', '1');
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { session });
  return context;
}

async function snapshot(page) {
  return page.evaluate(() => {
    const box = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { w: Math.round(b.width), h: Math.round(b.height), display: cs.display, visible: !!(b.width && b.height) };
    };
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() || '';
    return {
      path: location.pathname,
      search: location.search,
      title: document.title,
      focus: !!document.querySelector('.tb-focus-root'),
      focusRoot: box('.tb-focus-root'),
      publicTerm: !!document.querySelector('.tb-pub-term'),
      login: !!document.querySelector('input[type="password"]'),
      tabs: [...document.querySelectorAll('.tb-focus-tab')].map((el) => el.textContent.trim()),
      deskTabs: [...document.querySelectorAll('.tb-term-tab')].map((el) => el.textContent.trim()),
      status: text('.tb-focus-status'),
      bars: (text('.tb-focus-status').match(/([\d,]+) bars/) || [])[1] || '',
      rightRail: box('.tb-focus-rail:not(.is-mobile)'),
      toolRail: box('.tb-focus-tools'),
      leftDesk: box('.tb-desk-rail--left'),
      rightDesk: box('.tb-desk-rail--right'),
      overlay: box('.tb-focus-panel-overlay'),
      overlayText: text('.tb-focus-panel').slice(0, 160),
      chartCanvas: document.querySelectorAll('.tb-focus-chart canvas').length,
      docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

async function open(browser, w, h, url, wait = 6500) {
  const context = await memberContext(browser, w, h);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text().slice(0, 200)}`); });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(wait);
  return { context, page, errors };
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const out = {};

  // Member canonical entry: fullscreen by default.
  {
    const { context, page, errors } = await open(browser, 1440, 960, 'http://localhost:3002/app/terminal');
    out.memberEntry = { ...(await snapshot(page)), errors };
    await page.screenshot({ path: '.tmp/final-focus-1440.png' });

    // Fullscreen desk tabs: switch to Order Flow, News, back to Chart.
    const clickTab = async (label) => {
      const tab = page.locator('.tb-focus-tab', { hasText: label }).first();
      await tab.click();
      await page.waitForTimeout(1800);
      return snapshot(page);
    };
    out.orderflow = await clickTab('Order Flow');
    await page.screenshot({ path: '.tmp/final-orderflow-1440.png' });
    out.news = await clickTab('News');
    await page.screenshot({ path: '.tmp/final-news-1440.png' });
    out.backChart = await clickTab('Chart');

    // Exit to the desk, same path.
    await page.getByLabel('Exit fullscreen').first().click();
    await page.waitForTimeout(2200);
    out.deskAfterExit = { ...(await snapshot(page)), errors };
    await page.screenshot({ path: '.tmp/final-desk-1440.png' });

    // Reload in desk mode should stay on the desk.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);
    out.deskReload = { ...(await snapshot(page)), errors };

    // Terminal nav should restore the immersive view.
    const nav = page.locator('a[href="/app/terminal"]').first();
    await nav.click();
    await page.waitForTimeout(4000);
    out.navReenter = { ...(await snapshot(page)), errors };
    await context.close();
  }

  // Legacy URL redirects.
  {
    const { context, page, errors } = await open(browser, 1440, 960, 'http://localhost:3002/app/terminal-pro?fullscreen=1', 5000);
    out.legacy = { ...(await snapshot(page)), errors };
    await context.close();
  }

  // Guest sees the public read-only terminal at the same address.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto('http://localhost:3002/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3500);
    out.guest = { ...(await snapshot(page)), errors };
    await page.screenshot({ path: '.tmp/final-guest-1440.png' });
    await page.goto('http://localhost:3002/terminal?symbol=EURUSD', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(2500);
    out.publicAlias = { ...(await snapshot(page)), errors };
    await context.close();
  }

  // Mobile member: tabs scroll and panel overlay works.
  {
    const { context, page, errors } = await open(browser, 390, 844, 'http://localhost:3002/app/terminal', 6500);
    out.mobileEntry = { ...(await snapshot(page)), errors };
    await page.screenshot({ path: '.tmp/final-focus-390.png' });
    const tabInfo = await page.evaluate(() => {
      const el = document.querySelector('.tb-focus-tabs');
      return el ? { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth } : null;
    });
    out.mobileEntry.tabScroll = tabInfo;
    await page.locator('.tb-focus-tab', { hasText: 'DOM' }).first().click();
    await page.waitForTimeout(1800);
    out.mobileDom = { ...(await snapshot(page)), errors };
    await page.screenshot({ path: '.tmp/final-dom-390.png' });
    await context.close();
  }

  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
