const { chromium } = require('playwright');
const fs = require('fs');

const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}
const BASE = 'http://localhost:3002';
const out = {};

async function contextFor(browser, { width = 1440, height = 980, theme = 'light', member = true } = {}) {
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

async function snapshot(page) {
  return page.evaluate(() => {
    const vis = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
    };
    const rect = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const controls = [...document.querySelectorAll('.tb-focus-top button, .tb-focus-top a')].map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        name: el.getAttribute('aria-label') || el.title || el.textContent.trim().slice(0, 24),
        display: s.display,
        inView: s.display !== 'none' && r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight,
      };
    });
    const replayButtons = [...document.querySelectorAll('.tb-replay-bar button')].map((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return {
        name: el.getAttribute('aria-label') || el.title || el.textContent.trim(),
        display: s.display,
        inView: s.display !== 'none' && r.x >= 0 && r.right <= innerWidth && r.y >= 0 && r.bottom <= innerHeight,
      };
    });
    return {
      url: location.pathname + location.search,
      theme: document.documentElement.className,
      focus: vis('.tb-focus-root'),
      focusTop: rect('.tb-focus-top'),
      focusControls: controls,
      focusPanel: vis('.tb-focus-panel'),
      focusPanelText: document.querySelector('.tb-focus-panel')?.innerText?.replace(/\s+/g, ' ').trim().slice(0, 120) || '',
      focusSide: vis('.tb-focus-side'),
      focusDrawer: vis('.tb-focus-drawer'),
      replayBar: vis('.tb-replay-bar'),
      replayText: document.querySelector('.tb-replay-bar')?.innerText?.replace(/\s+/g, ' ').trim().slice(0, 140) || '',
      replayButtons,
      simButtons: [...document.querySelectorAll('.tb-replay-bar__sim-btn')].map((el) => el.textContent.trim()),
      chartCount: document.querySelectorAll('[data-tb-chart-root]').length,
      deskLeft: vis('.tb-desk-rail--left'),
      deskRight: vis('.tb-desk-rail--right'),
      deskData: vis('.tb-term-data'),
      publicTabs: [...document.querySelectorAll('.tb-pub-term__desks button')].map((el) => el.getAttribute('aria-label') || el.textContent.trim()),
      publicText: document.querySelector('.tb-pub-term main')?.innerText?.replace(/\s+/g, ' ').trim().slice(0, 160) || '',
      publicWatch: vis('.tb-pub-term aside.fixed'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bodyWidth: document.body.getBoundingClientRect().width,
      viewport: innerWidth,
      errors: window.__errors || [],
    };
  });
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  // A. Member focus at 1440, dark: every tab, replay, account, theme, layout.
  {
    const context = await contextFor(browser, { width: 1440, height: 980, theme: 'dark' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5200);
    out.memberFocusInitial = await snapshot(page);
    out.memberFocusTabs = {};
    const tabs = await page.locator('.tb-focus-workspaces button').allTextContents();
    for (const name of tabs) {
      await page.locator('.tb-focus-workspaces button').filter({ hasText: name }).first().click();
      await page.waitForTimeout(name === 'Chart' ? 500 : 1100);
      const snap = await snapshot(page);
      out.memberFocusTabs[name] = { panel: snap.focusPanel, text: snap.focusPanelText };
    }
    await page.locator('.tb-focus-workspaces button').filter({ hasText: 'Chart' }).first().click();
    await page.waitForTimeout(600);

    // Theme toggle and account menu.
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Switch to light theme' }).click();
    await page.waitForTimeout(500);
    out.themeAfterToggle = (await snapshot(page)).theme;
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Switch to dark theme' }).click();
    await page.waitForTimeout(400);
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Account menu' }).click();
    await page.waitForTimeout(300);
    out.accountMenu = await page.evaluate(() => [...document.querySelectorAll('[role="menuitem"]')].map((el) => el.textContent.trim()));
    await page.mouse.click(700, 90);

    // Replay + sim.
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).click();
    await page.waitForTimeout(900);
    out.memberReplay1440 = await snapshot(page);
    await page.getByRole('button', { name: 'Sim buy' }).click();
    await page.waitForTimeout(300);
    out.memberSimJournal = await page.evaluate(() => JSON.parse(localStorage.getItem('tb:replay-journal:v1') || '[]').length);
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Exit chart replay' }).click();
    await page.waitForTimeout(400);

    // Split layout exits to desk and persists.
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Two charts' }).click();
    await page.waitForTimeout(1400);
    out.splitDesk = await snapshot(page);
    await page.getByRole('button', { name: 'Save this layout' }).click();
    await page.waitForTimeout(300);
    out.savedSplit = await page.evaluate(() => {
      const versions = JSON.parse(localStorage.getItem('tb:terminal-premium:versions:v1') || '[]');
      return versions.slice(0, 2).map((v) => ({ name: v.name, layout: v.snapshot?.chartLayout, panes: Array.isArray(v.snapshot?.panes) ? v.snapshot.panes.length : null }));
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4500);
    out.splitReload = await snapshot(page);
    await page.locator('button[title="single layout"]').click();
    await page.waitForTimeout(800);
    out.singleAfterSplit = await snapshot(page);
    out.memberErrors = errors;
    await page.screenshot({ path: '.tmp/final-member-1440.png' });
    await context.close();
  }

  // B. Member focus 1024 light: controls reachable, replay, exit to desk sidebars.
  {
    const context = await contextFor(browser, { width: 1024, height: 980, theme: 'light' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out.memberFocus1024 = await snapshot(page);
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).click();
    await page.waitForTimeout(900);
    out.memberReplay1024 = await snapshot(page);
    await page.screenshot({ path: '.tmp/final-member-replay-1024.png' });
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Exit fullscreen and show desk panels' }).click();
    await page.waitForTimeout(1200);
    out.memberDesk1024 = await snapshot(page);
    out.memberErrors1024 = errors;
    await page.screenshot({ path: '.tmp/final-member-desk-1024.png' });
    await context.close();
  }

  // C. Member focus 390 light: replay, sim, drawer, tabs.
  {
    const context = await contextFor(browser, { width: 390, height: 844, theme: 'light' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out.memberFocus390 = await snapshot(page);
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).click();
    await page.waitForTimeout(900);
    out.memberReplay390 = await snapshot(page);
    await page.screenshot({ path: '.tmp/final-member-replay-390.png' });
    const sim = page.getByRole('button', { name: 'Sim buy' });
    if (await sim.count()) {
      await sim.click();
      await page.waitForTimeout(300);
      out.memberSim390 = await page.evaluate(() => JSON.parse(localStorage.getItem('tb:replay-journal:v1') || '[]').length);
    }
    await page.locator('.tb-focus-top').getByRole('button', { name: 'Exit chart replay' }).click();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Open market and order panel' }).click();
    await page.waitForTimeout(500);
    out.memberDrawer390 = await snapshot(page);
    await page.locator('.tb-focus-rail__close').first().click();
    await page.waitForTimeout(300);
    await page.locator('.tb-focus-workspaces button').filter({ hasText: 'News' }).first().click();
    await page.waitForTimeout(1000);
    out.memberNews390 = await snapshot(page);
    out.memberErrors390 = errors;
    await page.screenshot({ path: '.tmp/final-member-news-390.png' });
    await context.close();
  }

  // D. Guest public terminal: every tab at 1440 and 390, watchlist, replay.
  for (const width of [1440, 390]) {
    const context = await contextFor(browser, { width, height: width === 390 ? 844 : 980, theme: 'light', member: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(BASE + '/app/terminal', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5000);
    out['public' + width] = await snapshot(page);
    const labels = await page.locator('.tb-pub-term__desks button').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')));
    out['publicTabs' + width] = {};
    for (const label of labels) {
      await page.locator(`.tb-pub-term__desks button[aria-label="${label}"]`).click();
      await page.waitForTimeout(label === 'Chart' ? 500 : 1100);
      const snap = await snapshot(page);
      out['publicTabs' + width][label] = snap.publicText;
    }
    if (width === 390) {
      const watch = page.getByRole('button', { name: 'Open watchlist' });
      if (await watch.count()) {
        await watch.click();
        await page.waitForTimeout(400);
        out.publicWatch390 = (await snapshot(page)).publicWatch;
        await page.mouse.click(20, 300);
        await page.waitForTimeout(400);
      }
    }
    await page.locator('.tb-pub-term__desks button[aria-label="Chart"]').click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Replay candles on this chart' }).first().click();
    await page.waitForTimeout(900);
    out['publicReplay' + width] = await snapshot(page);
    await page.screenshot({ path: `.tmp/final-public-replay-${width}.png` });
    out['publicErrors' + width] = errors;
    await context.close();
  }

  fs.writeFileSync('.tmp/final-audit.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
