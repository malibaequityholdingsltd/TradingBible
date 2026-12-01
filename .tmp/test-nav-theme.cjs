const fs = require('fs');
const { chromium } = require('playwright');

const env = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
const base = 'http://localhost:3000';

const presets = {
  gold: { companyName:'TradingBible', tagline:'TradingBible', logoUrl:'', primaryColor:'#0a0a0f', accentColor:'#d4af37', headingColor:'#f5f5f7', bodyColor:'#c7c7cc', mutedColor:'#8e8e93' },
  emerald: { companyName:'TradingBible', tagline:'TradingBible', logoUrl:'', primaryColor:'#07110d', accentColor:'#34d399', headingColor:'#ecfdf5', bodyColor:'#b8d4c7', mutedColor:'#759084' },
  midnight: { companyName:'TradingBible', tagline:'TradingBible', logoUrl:'', primaryColor:'#070b14', accentColor:'#38bdf8', headingColor:'#eef4ff', bodyColor:'#b9c6dd', mutedColor:'#7c8aa0' },
};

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
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await context.addInitScript(({ storageKey, session, presets, initial }) => {
    if (!localStorage.getItem(storageKey)) localStorage.setItem(storageKey, JSON.stringify(session));
    if (!localStorage.getItem('tb-theme')) localStorage.setItem('tb-theme', initial.theme);
    if (!localStorage.getItem('tb-whitelabel')) localStorage.setItem('tb-whitelabel', JSON.stringify(presets[initial.preset]));
    localStorage.setItem('tb:tour-dismissed', '1');
  }, { storageKey, session, presets, initial: { theme: 'dark', preset: 'gold' } });
  const page = await context.newPage();
  await page.goto(`${base}/app/terminal`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('.tb-focus-root', { timeout: 30000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: '.tmp/theme-gold-dark.png', fullPage: false });

  // Nav drawer at desktop
  await page.locator('.tb-focus-nav').click();
  await page.waitForSelector('.ex-nav-drawer__panel', { timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.tmp/nav-desktop.png', fullPage: false });
  const labels = await page.locator('.ex-nav-drawer .ex-nav-item__label').allTextContents();
  const groups = await page.locator('.ex-nav-drawer .ex-nav-group__label').allTextContents();
  console.log('DRAWER_GROUPS', JSON.stringify(groups));
  console.log('DRAWER_LABELS', JSON.stringify(labels));
  const accent = await page.evaluate(() => ({
    tbGold: getComputedStyle(document.documentElement).getPropertyValue('--tb-gold').trim(),
    exAccent: getComputedStyle(document.querySelector('.ex-shell')).getPropertyValue('--ex-accent').trim(),
    tbvGold: getComputedStyle(document.querySelector('.tb-focus-root')).getPropertyValue('--tbv-gold').trim(),
    panel: getComputedStyle(document.querySelector('.ex-nav-drawer__panel')).backgroundColor,
    activeColor: getComputedStyle(document.querySelector('.ex-nav-drawer .ex-nav-item.is-active') || document.querySelector('.ex-nav-drawer .ex-nav-item')).color,
  }));
  console.log('ACCENT_DARK', JSON.stringify(accent));

  // Navigate via drawer to dashboard
  await page.locator('.ex-nav-drawer .ex-nav-item', { hasText: 'Dashboard' }).first().click();
  await page.waitForURL('**/app', { timeout: 15000 });
  await page.waitForTimeout(500);
  console.log('DASHBOARD_URL', page.url());
  await page.screenshot({ path: '.tmp/theme-gold-dashboard-dark.png', fullPage: false });

  // Emerald dark
  await page.evaluate((theme) => {
    localStorage.setItem('tb-theme', 'dark');
    localStorage.setItem('tb-whitelabel', JSON.stringify(theme));
  }, presets.emerald);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.tmp/theme-emerald-dashboard-dark.png', fullPage: false });
  const emeraldAccent = await page.evaluate(() => ({
    tbGold: getComputedStyle(document.documentElement).getPropertyValue('--tb-gold').trim(),
    exAccent: getComputedStyle(document.querySelector('.ex-shell')).getPropertyValue('--ex-accent').trim(),
    shellBg: getComputedStyle(document.querySelector('.ex-shell')).backgroundColor,
    panel: getComputedStyle(document.querySelector('.ex-sidebar')).backgroundColor,
  }));
  console.log('EMERALD_DARK', JSON.stringify(emeraldAccent));

  // Emerald light
  await page.evaluate(() => localStorage.setItem('tb-theme', 'light'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  await page.screenshot({ path: '.tmp/theme-emerald-dashboard-light.png', fullPage: false });
  const emeraldLight = await page.evaluate(() => ({
    exAccent: getComputedStyle(document.querySelector('.ex-shell')).getPropertyValue('--ex-accent').trim(),
    shellBg: getComputedStyle(document.querySelector('.ex-shell')).backgroundColor,
    bodyBg: getComputedStyle(document.body).backgroundColor,
    panel: getComputedStyle(document.querySelector('.ex-sidebar')).backgroundColor,
    activeColor: getComputedStyle(document.querySelector('.ex-sidebar .ex-nav-item.is-active') || document.querySelector('.ex-sidebar .ex-nav-item')).color,
  }));
  console.log('EMERALD_LIGHT', JSON.stringify(emeraldLight));

  // Terminal emerald light
  await page.goto(`${base}/app/terminal`, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('.tb-focus-root', { timeout: 30000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: '.tmp/theme-emerald-terminal-light.png', fullPage: false });
  await page.locator('.tb-focus-nav').click();
  await page.waitForSelector('.ex-nav-drawer__panel');
  await page.waitForTimeout(250);
  await page.screenshot({ path: '.tmp/nav-desktop-light.png', fullPage: false });
  await page.locator('.ex-nav-drawer__head .ex-icon-btn').click();

  // Mobile nav
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: '.tmp/terminal-mobile-dark-emerald.png', fullPage: false });
  await page.locator('.tb-focus-nav').click();
  await page.waitForSelector('.ex-nav-drawer__panel');
  await page.waitForTimeout(300);
  await page.screenshot({ path: '.tmp/nav-mobile.png', fullPage: false });
  const mobileBox = await page.locator('.ex-nav-drawer__panel').boundingBox();
  console.log('MOBILE_DRAWER_BOX', JSON.stringify(mobileBox));
  const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  console.log('MOBILE_OVERFLOW', JSON.stringify(overflow));

  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
