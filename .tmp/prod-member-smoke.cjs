const { chromium } = require('playwright');
const crypto = require('crypto');

const BASE = 'https://tradingbible.app';
const SUPABASE = process.env.SUPABASE_URL;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON = process.env.SUPABASE_ANON_KEY;
const headers = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, 'Content-Type': 'application/json' };
const email = `qa.terminal.${Date.now()}@tradingbible.app`;
const password = crypto.randomUUID() + 'Aa1!';
let userId = null;

async function state(page) {
  return page.evaluate(() => {
    const vis = (sel) => { const el = document.querySelector(sel); if (!el) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden'; };
    const rect = (sel) => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    return {
      url: location.pathname + location.search,
      focusRoot: vis('.tb-focus-root'),
      focusSide: vis('.tb-focus-side'),
      focusDrawer: vis('.tb-focus-drawer'),
      deskLeft: vis('.tb-desk-rail--left'),
      deskRight: vis('.tb-desk-rail--right'),
      replayBar: vis('.tb-replay-bar'),
      replayReadonly: document.querySelector('.tb-replay-bar__readonly')?.textContent?.trim() || '',
      replaySim: document.querySelectorAll('.tb-replay-bar__sim-btn').length,
      chartCount: document.querySelectorAll('[data-tb-chart-root]').length,
      chartWidth: rect('[data-tb-chart-root]')?.w || 0,
      tabs: [...document.querySelectorAll('.tb-focus-workspaces button')].map((el) => el.textContent.trim()),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      errors: window.__smokeErrors || [],
    };
  });
}

(async () => {
  let browser;
  try {
    const create = await fetch(`${SUPABASE}/auth/v1/admin/users`, {
      method: 'POST', headers,
      body: JSON.stringify({ email, email_confirm: true, password, user_metadata: { role: 'admin', plan: 'premium' } }),
    });
    const created = await create.json();
    if (!create.ok) throw new Error(`create ${create.status} ${JSON.stringify(created).slice(0, 200)}`);
    userId = created.id;

    const auth = await fetch(`${SUPABASE}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const session = await auth.json();
    if (!auth.ok) throw new Error(`auth ${auth.status} ${JSON.stringify(session).slice(0, 200)}`);

    browser = await chromium.launch({ headless: true, channel: 'chrome' });
    const results = {};
    for (const width of [1440, 1024, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 980 } });
      await context.addInitScript(({ session }) => {
        localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token', JSON.stringify(session));
        localStorage.setItem('tb:admin-preview', '1');
        localStorage.setItem('tb-theme', 'light');
        localStorage.setItem('tb:tour-dismissed', '1');
        window.__smokeErrors = [];
        window.addEventListener('error', (e) => window.__smokeErrors.push(String(e.message).slice(0, 200)));
      }, { session });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 240)));
      await page.goto(`${BASE}/app/terminal`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(6500);
      const entry = await state(page);
      entry.pageErrors = errors;
      const replay = page.locator('.tb-focus-top').getByRole('button', { name: 'Replay candles on this chart' }).first();
      if (await replay.count()) {
        await replay.evaluate((el) => el.click());
        await page.waitForTimeout(900);
        entry.replay = await state(page);
      }
      await page.screenshot({ path: `.tmp/prod-member-${width}.png` });
      results[width] = entry;
      await context.close();
    }
    console.log(JSON.stringify(results, null, 2));
  } finally {
    if (browser) await browser.close();
    if (userId) {
      const del = await fetch(`${SUPABASE}/auth/v1/admin/users/${userId}`, { method: 'DELETE', headers });
      console.error('cleanup', del.status);
    }
  }
})();
