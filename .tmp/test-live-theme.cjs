const fs = require('fs');
const { chromium } = require('playwright');
const env = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
const base = 'http://localhost:3000';
(async () => {
  const res = await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method:'POST', headers:{ apikey: webEnv.VITE_SUPABASE_ANON_KEY, 'Content-Type':'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const session = await res.json();
  if (!res.ok) throw new Error(JSON.stringify(session));
  if (!session.expires_at) session.expires_at = Math.floor(Date.now()/1000) + session.expires_in;
  const ref = new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
  const storageKey = `sb-${ref}-auth-token`;
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(({ storageKey, session }) => {
    if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(session));
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { storageKey, session });
  const page = await context.newPage();
  await page.goto(`${base}/app`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(900);

  const read = async (label) => {
    const data = await page.evaluate(() => {
      const shell = document.querySelector('.ex-shell');
      const active = document.querySelector('.ex-sidebar .ex-nav-item.is-active');
      const primary = document.querySelector('.ex-btn--primary');
      return {
        theme: document.documentElement.classList.contains('light') ? 'light' : 'dark',
        tbGold: getComputedStyle(document.documentElement).getPropertyValue('--tb-gold').trim(),
        exAccent: shell ? getComputedStyle(shell).getPropertyValue('--ex-accent').trim() : null,
        shellBg: shell ? getComputedStyle(shell).backgroundColor : null,
        sidebarBg: document.querySelector('.ex-sidebar') ? getComputedStyle(document.querySelector('.ex-sidebar')).backgroundColor : null,
        activeNavColor: active ? getComputedStyle(active).color : null,
        activeNavIcon: active?.querySelector('svg') ? getComputedStyle(active.querySelector('svg')).color : null,
        primaryBtnBg: primary ? getComputedStyle(primary).backgroundColor : null,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    });
    console.log(label, JSON.stringify(data));
    return data;
  };

  await read('INITIAL');
  // Toggle to light without reload
  await page.locator('.ex-topbar__actions button[aria-label^="Switch to"]').click();
  await page.waitForTimeout(450);
  await read('TOGGLE_LIGHT');
  await page.screenshot({ path: '.tmp/live-gold-light-dashboard.png' });

  // Open account menu -> App theme -> Midnight Blue
  await page.locator('.ex-topbar__actions button[aria-label="Account menu"]').click();
  await page.getByText('App theme', { exact: true }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.tmp/theme-picker-light.png' });
  // Dialog preset labels
  const pickerText = await page.locator('[role="dialog"]').last().innerText();
  console.log('PICKER_TEXT', JSON.stringify(pickerText.slice(0, 300)));
  const midnight = page.getByText('Midnight Blue', { exact: true }).last();
  if (await midnight.count()) {
    await midnight.click();
  } else {
    // Fall back to clicking the preset button with matching title
    await page.locator('button', { hasText: 'Midnight' }).last().click();
  }
  await page.waitForTimeout(500);
  await read('MIDNIGHT_LIGHT');
  await page.screenshot({ path: '.tmp/live-midnight-light-dashboard.png' });

  // Switch dark with the new preset
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const lightToggle = page.locator('.ex-topbar__actions button[aria-label^="Switch to"]');
  if (await lightToggle.count()) await lightToggle.click();
  await page.waitForTimeout(450);
  await read('MIDNIGHT_DARK');
  await page.screenshot({ path: '.tmp/live-midnight-dark-dashboard.png' });

  // Terminal with same preset, dark then light, and nav drawer
  await page.goto(`${base}/app/terminal`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('.tb-focus-root', { timeout: 30000 });
  await page.waitForTimeout(900);
  const readTerminal = async (label) => {
    const data = await page.evaluate(() => {
      const root = document.querySelector('.tb-focus-root');
      const activeTab = document.querySelector('.tb-focus-workspaces button.is-active');
      return {
        theme: document.documentElement.classList.contains('light') ? 'light' : 'dark',
        tbvGold: root ? getComputedStyle(root).getPropertyValue('--tbv-gold').trim() : null,
        tbvBg: root ? getComputedStyle(root).getPropertyValue('--tbv-bg').trim() : null,
        activeTabColor: activeTab ? getComputedStyle(activeTab).color : null,
        activeTabBg: activeTab ? getComputedStyle(activeTab).backgroundColor : null,
        topBg: document.querySelector('.tb-focus-top') ? getComputedStyle(document.querySelector('.tb-focus-top')).backgroundColor : null,
        navBtn: document.querySelector('.tb-focus-nav') ? getComputedStyle(document.querySelector('.tb-focus-nav')).color : null,
      };
    });
    console.log(label, JSON.stringify(data));
  };
  await readTerminal('TERMINAL_MIDNIGHT_DARK');
  await page.screenshot({ path: '.tmp/terminal-midnight-dark.png' });
  await page.locator('.tb-focus-nav').click();
  await page.waitForSelector('.ex-nav-drawer__panel');
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.tmp/nav-midnight-dark.png' });
  await page.locator('.ex-nav-drawer__head .ex-icon-btn').click();
  await page.waitForTimeout(200);
  // ThemeSwitcher in terminal header
  await page.locator('.tb-focus-account button[aria-label^="Switch to"]').click();
  await page.waitForTimeout(450);
  await readTerminal('TERMINAL_MIDNIGHT_LIGHT');
  await page.screenshot({ path: '.tmp/terminal-midnight-light.png' });
  await page.locator('.tb-focus-nav').click();
  await page.waitForSelector('.ex-nav-drawer__panel');
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.tmp/nav-midnight-light.png' });

  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
