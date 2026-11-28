const { chromium } = require('playwright');
const fs = require('fs');
const SESSION = '/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session = null;
try { session = JSON.parse(fs.readFileSync(SESSION, 'utf8')); } catch {}
const BASE = 'http://localhost:3002';

async function contextFor(browser, { width = 1440, height = 980, theme = 'dark', member = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(({ session, theme, member }) => {
    if (member && session) {
      localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
      localStorage.setItem('tb:admin-preview', '1');
    }
    localStorage.setItem('tb:tour-dismissed', '1');
    localStorage.setItem('tb-theme', theme);
    localStorage.removeItem('tb:replay-journal:v1');
  }, { session, theme, member });
  return context;
}

const snap = (page) => page.evaluate(() => {
  const txt = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() || '';
  const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
  const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}; };
  const range = document.querySelector('.tb-replay-bar__range');
  return {
    path: location.pathname + location.search,
    replayBar: vis('.tb-replay-bar'),
    replayText: txt('.tb-replay-bar'),
    cursor: txt('.tb-replay-bar__count'),
    range: range ? { min: range.min, max: range.max, value: range.value } : null,
    legend: txt('.tb-chart-legend'),
    focusStatus: txt('.tb-focus-status'),
    footer: txt('.tb-focus-status__feed'),
    side: rect('.tb-focus-side'),
    rail: rect('.tb-focus-rail'),
    sideRail: rect('.tb-focus-side-rail'),
    deskLeft: rect('.tb-desk-rail--left'),
    deskRight: rect('.tb-desk-rail--right'),
    workspaceTabs: [...document.querySelectorAll('.tb-focus-workspaces button')].map(el => el.textContent.trim()),
    publicTabs: [...document.querySelectorAll('.tb-pub-term__desks button')].map(el => ({text:el.textContent.trim(), label:el.getAttribute('aria-label')})),
    publicReadonly: txt('.tb-replay-bar__readonly'),
    simButtons: [...document.querySelectorAll('.tb-replay-bar__sim-btn')].map(el => el.textContent.trim()),
    errors: window.__tbErrors || [],
  };
});

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const out = {};

  // Member deep-link replay.
  {
    const context = await contextFor(browser, { width: 1440, height: 980, theme: 'dark' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(`${BASE}/app/terminal?view=replay`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(6500);
    out.memberReplayInitial = { ...(await snap(page)), errors };
    await page.screenshot({ path: '.tmp/replay-member-1440.png' });

    // Step forward and verify the cursor advances.
    const before = await page.locator('.tb-replay-bar__count').textContent();
    await page.getByRole('button', { name: 'Step forward one candle' }).click();
    await page.waitForTimeout(300);
    const after = await page.locator('.tb-replay-bar__count').textContent();
    out.memberReplayStep = { before, after };

    // Seek to a deterministic early point.
    await page.locator('.tb-replay-bar__range').evaluate((el) => { el.value = '120'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForTimeout(700);
    out.memberReplaySeek = await snap(page);
    await page.screenshot({ path: '.tmp/replay-member-seek.png' });

    // Practice fill.
    await page.getByRole('button', { name: 'Sim buy' }).click();
    await page.waitForTimeout(300);
    out.memberReplayJournal = await page.evaluate(() => JSON.parse(localStorage.getItem('tb:replay-journal:v1') || '[]'));
    out.memberReplaySim = await page.locator('.tb-replay-bar__sim-clear').textContent().catch(() => '');

    // Play advances.
    await page.getByRole('button', { name: 'Play replay' }).click();
    await page.waitForTimeout(2200);
    out.memberReplayPlaying = await page.locator('.tb-replay-bar__count').textContent();
    await page.getByRole('button', { name: 'Pause replay' }).click().catch(() => {});

    // Exit.
    await page.getByRole('button', { name: 'Exit replay and return to the live chart' }).click();
    await page.waitForTimeout(500);
    out.memberReplayExit = await snap(page);
    await page.screenshot({ path: '.tmp/replay-member-exit.png' });
    await context.close();
  }

  // Guest public terminal.
  {
    const context = await contextFor(browser, { width: 1440, height: 980, theme: 'light', member: false });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
    await page.goto(`${BASE}/app/terminal`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(5500);
    out.guestInitial = { ...(await snap(page)), errors };
    await page.screenshot({ path: '.tmp/replay-guest-1440.png' });

    const replayBtn = page.getByRole('button', { name: 'Replay candles on this chart' }).first();
    out.guestReplayButton = await replayBtn.count();
    if (await replayBtn.count()) {
      await replayBtn.click();
      await page.waitForTimeout(800);
      out.guestReplay = await snap(page);
      await page.screenshot({ path: '.tmp/replay-guest-active.png' });
      await page.getByRole('button', { name: 'Step forward one candle' }).click().catch(() => {});
      await page.waitForTimeout(300);
      out.guestReplayAfterStep = await snap(page);
      await page.getByRole('button', { name: 'Exit replay and return to the live chart' }).click().catch(() => {});
    }
    await context.close();
  }

  // Sidebar visibility at 1440 / 1024 / 1023 focus and desk.
  for (const width of [1440, 1024, 1023]) {
    for (const desk of [false, true]) {
      const context = await contextFor(browser, { width, height: 980, theme: 'light' });
      const page = await context.newPage();
      await page.goto(`${BASE}/app/terminal${desk ? '?desk=1' : ''}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(4200);
      out[`sidebar-${desk ? 'desk' : 'focus'}-${width}`] = await snap(page);
      await page.screenshot({ path: `.tmp/sidebar-${desk ? 'desk' : 'focus'}-${width}.png` });
      await context.close();
    }
  }

  fs.writeFileSync('.tmp/verify-replay.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
