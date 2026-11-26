const { chromium } = require('playwright');
const fs = require('fs');

const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
const session = JSON.parse(fs.readFileSync(SESSION, 'utf8'));
const BASE = 'http://localhost:3002';

async function contextFor(browser, { width, height, theme, member = true, extra = {} }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.addInitScript(({ session, theme, member, extra }) => {
    if (member) {
      localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
      localStorage.setItem('tb:admin-preview', '1');
    }
    localStorage.setItem('tb:tour-dismissed', '1');
    if (theme) localStorage.setItem('tb-theme', theme);
    for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v);
  }, { session, theme, member, extra });
  return context;
}

async function snap(page) {
  return page.evaluate(() => {
    const cs = (sel, props) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const out = { rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }, display: s.display, visibility: s.visibility };
      for (const p of props) out[p] = s[p];
      return out;
    };
    const txt = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() || '';
    const logo = document.querySelector('.tb-focus-brand img, .ex-sidebar__brand img, .tb-pub-term__header img, .landing-header img[src*="tradingbible-logo"]');
    const bible = document.querySelector('.brand-wordmark__gold');
    return {
      path: location.pathname + location.search,
      root: cs('html', ['backgroundColor']),
      body: cs('body', ['backgroundColor', 'color']),
      shell: cs('.ex-shell, .tb-app-shell', ['backgroundColor']),
      sidebar: cs('.ex-sidebar', ['backgroundColor', 'borderRightColor']),
      topbar: cs('.ex-topbar', ['backgroundColor']),
      focusRoot: cs('.tb-focus-root', ['backgroundColor']),
      focusTop: cs('.tb-focus-top', ['backgroundColor', 'height', 'flexWrap']),
      focusQuote: cs('.tb-focus-top__quote', ['color', 'borderLeftColor']),
      focusRail: cs('.tb-focus-rail', ['backgroundColor', 'borderLeftColor']),
      chart: cs('[data-tb-chart-root]', ['backgroundColor']),
      chartRail: cs('.tb-chart-rail', ['backgroundColor', 'borderRightColor']),
      pubTerm: cs('.tb-pub-term', ['backgroundColor', 'color']),
      pubHeader: cs('.tb-pub-term__header', ['backgroundColor', 'borderBottomColor']),
      pubAside: cs('.tb-pub-term aside', ['backgroundColor']),
      leftDesk: cs('.tb-desk-rail--left', ['backgroundColor', 'display']),
      rightDesk: cs('.tb-desk-rail--right', ['backgroundColor', 'display']),
      focusTabs: [...document.querySelectorAll('.tb-focus-tab')].map((el) => el.textContent.trim()),
      deskTabs: [...document.querySelectorAll('.tb-term-tab')].map((el) => el.textContent.trim()),
      accountTools: {
        wrapper: cs('.tb-focus-account, .tb-desk-account', ['display']),
        buttons: document.querySelectorAll('.tb-term-tools .tb-term-tool, .tb-term-tools .tb-term-avatar').length,
        avatar: cs('.tb-focus-account .tb-term-avatar, .tb-desk-account .tb-term-avatar', ['backgroundColor', 'borderRadius']),
        theme: !!document.querySelector('.tb-term-tools [aria-label*="theme" i]'),
        language: !!document.querySelector('.tb-term-tools .tb-term-tool--lang'),
      },
      logo: logo ? { src: logo.getAttribute('src'), bg: getComputedStyle(logo).backgroundColor, w: Math.round(logo.getBoundingClientRect().width), h: Math.round(logo.getBoundingClientRect().height) } : null,
      bible: bible ? { text: bible.textContent, color: getComputedStyle(bible).color } : null,
      brandText: txt('.brand-wordmark'),
      focusKicker: txt('.tb-focus-kicker'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      login: !!document.querySelector('input[type="password"]'),
    };
  });
}

async function shot(page, name) {
  await page.screenshot({ path: `.tmp/theme-${name}.png`, fullPage: false });
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const out = {};

  for (const theme of ['light', 'dark']) {
    for (const width of [1440, 1280, 1024]) {
      const context = await contextFor(browser, { width, height: 980, theme });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
      await page.goto(`${BASE}/app/terminal`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(5200);
      out[`focus-${theme}-${width}`] = { ...(await snap(page)), errors };
      await shot(page, `focus-${theme}-${width}`);
      await context.close();
    }

    for (const width of [1440, 1024]) {
      const context = await contextFor(browser, { width, height: 980, theme });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
      await page.goto(`${BASE}/app/terminal?desk=1`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(5200);
      out[`desk-${theme}-${width}`] = { ...(await snap(page)), errors };
      await shot(page, `desk-${theme}-${width}`);
      await context.close();
    }
  }

  // Mobile light and dark.
  for (const theme of ['light', 'dark']) {
    const context = await contextFor(browser, { width: 390, height: 844, theme });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${BASE}/app/terminal`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out[`focus-${theme}-390`] = { ...(await snap(page)), errors };
    await shot(page, `focus-${theme}-390`);
    await context.close();
  }

  // Guest public terminal, light and dark.
  for (const theme of ['light', 'dark']) {
    const context = await contextFor(browser, { width: 1440, height: 960, theme, member: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${BASE}/app/terminal`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(4200);
    out[`guest-${theme}-1440`] = { ...(await snap(page)), errors };
    await shot(page, `guest-${theme}-1440`);
    await context.close();
  }

  // Landing page, light.
  {
    const context = await contextFor(browser, { width: 1440, height: 960, theme: 'light', member: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3200);
    out['landing-light-1440'] = { ...(await snap(page)), errors };
    await shot(page, 'landing-light-1440');
    await context.close();
  }

  fs.writeFileSync('.tmp/verify-theme.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
