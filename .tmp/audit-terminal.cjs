const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}
const BASE = 'http://localhost:3002';
const out = {};

async function make(browser, { width = 1440, height = 980, theme = 'light', member = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(({ session, theme, member }) => {
    if (member && session) {
      localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
      localStorage.setItem('tb:admin-preview', '1');
    }
    localStorage.setItem('tb-theme', theme);
    localStorage.setItem('tb:tour-dismissed', '1');
    localStorage.removeItem('tb:replay-journal:v1');
  }, { session, theme, member });
  return context;
}

async function state(page) {
  return page.evaluate(() => {
    const txt = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() || '';
    const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
    return {
      url: location.pathname + location.search,
      focusRoot: vis('.tb-focus-root'),
      focusPanel: vis('.tb-focus-panel'),
      focusPanelText: txt('.tb-focus-panel').slice(0, 160),
      focusSide: vis('.tb-focus-side'),
      focusDrawer: vis('.tb-focus-drawer'),
      railPanel: vis('.tb-chart-rail-panel'),
      replayBar: vis('.tb-replay-bar'),
      replayReadonly: txt('.tb-replay-bar__readonly'),
      replaySim: [...document.querySelectorAll('.tb-replay-bar__sim-btn')].map(e => e.textContent.trim()),
      chartCount: document.querySelectorAll('[data-tb-chart-root]').length,
      deskLeft: vis('.tb-desk-rail--left'),
      deskRight: vis('.tb-desk-rail--right'),
      publicTabs: [...document.querySelectorAll('.tb-pub-term__desks button')].map(e => e.getAttribute('aria-label') || e.textContent.trim()),
      workspaceTabs: [...document.querySelectorAll('.tb-focus-workspaces button')].map(e => e.textContent.trim()),
      desktopOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bodyText: document.body.innerText.slice(0, 120),
      errors: window.__auditErrors || [],
    };
  });
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  // Focus workspace tabs at desktop.
  {
    const context = await make(browser, { width: 1440, height: 980, theme: 'dark' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5500);
    out.focusInitial = await state(page);
    const tabs = await page.locator('.tb-focus-workspaces button').allTextContents();
    out.focusTabs = tabs;
    for (const name of tabs) {
      await page.locator('.tb-focus-workspaces button').filter({ hasText: name }).first().click();
      await page.waitForTimeout(name === 'Chart' ? 500 : 1400);
      out['focusTab:' + name] = await state(page);
      await page.screenshot({ path: `.tmp/audit-focus-${name.replace(/[^a-z0-9]+/gi, '-')}.png` });
    }
    // Return to the chart tab before using chart controls.
    await page.locator('.tb-focus-workspaces button').filter({ hasText: 'Chart' }).first().click();
    await page.waitForTimeout(700);
    // Replay from top bar.
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).evaluate((el) => el.click());
    await page.waitForTimeout(900);
    out.focusReplay = await state(page);
    await page.screenshot({ path: '.tmp/audit-focus-replay.png' });
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Exit chart replay' }).evaluate((el) => el.click());
    await page.waitForTimeout(400);
    // Save layout.
    await page.getByRole('button', { name: 'Save this layout' }).click();
    await page.waitForTimeout(300);
    out.savedVersions = await page.evaluate(() => JSON.parse(localStorage.getItem('tb:terminal-premium:versions:v1') || '[]').slice(0, 2).map(v => ({ name: v.name, layout: v.snapshot?.chartLayout })));
    // Split layout exits to desk and renders two charts.
    await page.getByRole('button', { name: 'Two charts' }).click();
    await page.waitForTimeout(1400);
    out.focusSplit = await state(page);
    await page.screenshot({ path: '.tmp/audit-focus-split.png' });
    out.focusErrors = errors;
    await context.close();
  }

  // Desk at 1024 and 1023.
  for (const width of [1024, 1023]) {
    const context = await make(browser, { width, height: 980, theme: 'light' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
    await page.goto(BASE + '/app/terminal?desk=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(4500);
    out['desk-' + width] = { ...(await state(page)), errors };
    await page.screenshot({ path: `.tmp/audit-desk-${width}.png` });
    await context.close();
  }

  // Focus at 1024 and 390: tabs, drawer, replay.
  for (const width of [1024, 390]) {
    const context = await make(browser, { width, height: 900, theme: 'light' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out['focus-' + width] = { ...(await state(page)), errors };
    // Open the market panel button (drawer below 1024).
    const marketBtn = page.getByRole('button', { name: 'Open market and order panel' });
    if (await marketBtn.count()) {
      await marketBtn.click();
      await page.waitForTimeout(500);
      out['focus-' + width].drawerOpen = await state(page);
      const close = page.locator('.tb-focus-rail__close').first();
      if (await close.count()) await close.click();
    }
    // Replay on this viewport.
    const replay = page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).first();
    if (await replay.count()) {
      await replay.evaluate((el) => el.click());
      await page.waitForTimeout(800);
      out['focus-' + width].replay = await state(page);
      await page.screenshot({ path: `.tmp/audit-focus-replay-${width}.png` });
    }
    await context.close();
  }

  // Guest public terminal, desktop and phone.
  for (const width of [1440, 390]) {
    const context = await make(browser, { width, height: width === 390 ? 844 : 980, theme: 'light', member: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out['public-' + width] = { ...(await state(page)), errors };
    await page.screenshot({ path: `.tmp/audit-public-${width}.png` });
    const replay = page.locator('.tb-pub-term').getByRole('button', { name: 'Replay candles on this chart' }).first();
    if (await replay.count()) {
      await replay.evaluate((el) => el.click());
      await page.waitForTimeout(800);
      out['public-' + width].replay = await state(page);
      await page.screenshot({ path: `.tmp/audit-public-replay-${width}.png` });
    }
    await context.close();
  }

  // Deep link replay.
  {
    const context = await make(browser, { width: 1440, height: 980, theme: 'light', member: false });
    const page = await context.newPage();
    await page.goto(BASE + '/app/terminal?view=replay', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out.publicDeepReplay = await state(page);
    await page.screenshot({ path: '.tmp/audit-public-deep-replay.png' });
    await context.close();
  }

  fs.writeFileSync('.tmp/audit-terminal.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
