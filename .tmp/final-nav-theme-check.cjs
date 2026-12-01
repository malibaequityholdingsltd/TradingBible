const fs = require('fs');
const { chromium } = require('playwright');

const apiEnv = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
const BASE = 'http://localhost:3000';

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

  async function open({ theme, preset, viewport = { width: 1440, height: 900 } }) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(({ storageKey, session, theme, presetData }) => {
      localStorage.setItem(storageKey, JSON.stringify(session));
      localStorage.setItem('tb-theme', theme);
      localStorage.setItem('tb-whitelabel', JSON.stringify(presetData));
      localStorage.setItem('tb:tour-dismissed', '1');
    }, { storageKey, session, theme, presetData: presets[preset] });
    const page = await context.newPage();
    return { context, page };
  }

  async function dashboardMetrics(page) {
    return page.evaluate(() => {
      const shell = document.querySelector('.ex-shell');
      const active = document.querySelector('.ex-sidebar .ex-nav-item.is-active');
      const primary = document.querySelector('.ex-btn--primary');
      const cs = (el, prop) => el ? getComputedStyle(el)[prop] : null;
      return {
        theme: document.documentElement.classList.contains('light') ? 'light' : 'dark',
        tbGold: getComputedStyle(document.documentElement).getPropertyValue('--tb-gold').trim(),
        exAccent: shell ? getComputedStyle(shell).getPropertyValue('--ex-accent').trim() : null,
        shellBg: cs(shell, 'backgroundColor'),
        sidebarBg: cs(document.querySelector('.ex-sidebar'), 'backgroundColor'),
        activeNavBg: cs(active, 'backgroundColor'),
        activeNavColor: cs(active, 'color'),
        primaryBg: cs(primary, 'backgroundColor'),
        primaryColor: cs(primary, 'color'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    });
  }

  const scenarios = [
    ['gold-dark', { theme:'dark', preset:'gold' }],
    ['gold-light', { theme:'light', preset:'gold' }],
    ['emerald-dark', { theme:'dark', preset:'emerald' }],
    ['emerald-light', { theme:'light', preset:'emerald' }],
  ];
  for (const [name, opts] of scenarios) {
    const { context, page } = await open(opts);
    await page.goto(`${BASE}/app`, { waitUntil:'networkidle', timeout:60000 });
    await page.waitForTimeout(700);
    const metrics = await dashboardMetrics(page);
    console.log(`DASH_${name.toUpperCase()}`, JSON.stringify(metrics));
    await page.screenshot({ path: `.tmp/final-${name}-dashboard.png` });
    await context.close();
  }

  // Terminal + drawer at desktop and mobile, with live theme toggle.
  {
    const { context, page } = await open({ theme:'dark', preset:'gold' });
    await page.goto(`${BASE}/app/terminal`, { waitUntil:'networkidle', timeout:60000 });
    await page.waitForSelector('.tb-focus-root', { timeout:30000 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path:'.tmp/final-terminal-gold-dark.png' });

    await page.locator('.tb-focus-nav').click();
    await page.waitForSelector('.ex-nav-drawer__panel');
    await page.waitForTimeout(250);
    const labels = await page.locator('.ex-nav-drawer .ex-nav-item__label').allTextContents();
    const drawerBox = await page.locator('.ex-nav-drawer__panel').boundingBox();
    const z = await page.evaluate(() => ({
      drawer: getComputedStyle(document.querySelector('.ex-nav-drawer')).zIndex,
      terminal: getComputedStyle(document.querySelector('.tb-focus-root')).zIndex,
      panelBg: getComputedStyle(document.querySelector('.ex-nav-drawer__panel')).backgroundColor,
    }));
    console.log('DRAWER_DESKTOP', JSON.stringify({ count: labels.length, labels, drawerBox, z }));
    await page.screenshot({ path:'.tmp/final-nav-gold-dark.png' });

    // Reach the last item and navigate.
    await page.locator('.ex-nav-drawer .ex-nav-item', { hasText:'Profile' }).last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    await page.screenshot({ path:'.tmp/final-nav-gold-dark-bottom.png' });
    await page.locator('.ex-nav-drawer .ex-nav-item', { hasText:'Profile' }).last().click();
    await page.waitForURL('**/app/profile', { timeout:15000 });
    console.log('DRAWER_NAV_URL', page.url());

    // Now test in-place terminal appearance toggle and chart surface.
    await page.goto(`${BASE}/app/terminal`, { waitUntil:'networkidle', timeout:60000 });
    await page.waitForSelector('.tb-focus-root', { timeout:30000 });
    await page.waitForTimeout(900);
    await page.locator('.tb-focus-account button[aria-label^="Switch to"]').click();
    await page.waitForTimeout(1200);
    const lightMetrics = await page.evaluate(() => {
      const root = document.querySelector('.tb-focus-root');
      const chart = document.querySelector('.tb-focus-chart');
      const activeTab = document.querySelector('.tb-focus-workspaces button.is-active');
      return {
        theme: document.documentElement.classList.contains('light') ? 'light' : 'dark',
        tbvGold: getComputedStyle(root).getPropertyValue('--tbv-gold').trim(),
        chartBg: chart ? getComputedStyle(chart).backgroundColor : null,
        activeTabColor: activeTab ? getComputedStyle(activeTab).color : null,
        activeTabBg: activeTab ? getComputedStyle(activeTab).backgroundColor : null,
        navBtnBg: getComputedStyle(document.querySelector('.tb-focus-nav')).backgroundColor,
      };
    });
    console.log('TERMINAL_TOGGLE_LIGHT', JSON.stringify(lightMetrics));
    await page.screenshot({ path:'.tmp/final-terminal-gold-light.png' });

    await page.setViewportSize({ width:390, height:844 });
    await page.waitForTimeout(500);
    await page.screenshot({ path:'.tmp/final-terminal-mobile-gold-light.png' });
    await page.locator('.tb-focus-nav').click();
    await page.waitForSelector('.ex-nav-drawer__panel');
    await page.waitForTimeout(300);
    const mobile = await page.evaluate(() => ({
      drawerBox: (()=>{const r=document.querySelector('.ex-nav-drawer__panel').getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};})(),
      overflow: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth },
      firstLabel: document.querySelector('.ex-nav-drawer .ex-nav-item__label')?.textContent,
    }));
    console.log('DRAWER_MOBILE', JSON.stringify(mobile));
    await page.screenshot({ path:'.tmp/final-nav-mobile-gold-light.png' });
    await context.close();
  }

  // Emerald light consistency in terminal: no gold leftovers or iOS blue.
  {
    const { context, page } = await open({ theme:'light', preset:'emerald' });
    await page.goto(`${BASE}/app/terminal`, { waitUntil:'networkidle', timeout:60000 });
    await page.waitForSelector('.tb-focus-root', { timeout:30000 });
    await page.waitForTimeout(1000);
    const audit = await page.evaluate(() => {
      const root = document.querySelector('.tb-focus-root');
      const activeTab = document.querySelector('.tb-focus-workspaces button.is-active');
      const goldTextEls = [...root.querySelectorAll('[class*="text-[#d4af37]"]')].slice(0,5).map(el=>({cls:String(el.className).slice(0,80),color:getComputedStyle(el).color}));
      const blueEls = [...root.querySelectorAll('[class*="bg-[#0a84ff]"],[class*="bg-[#007aff]"]')].slice(0,5).map(el=>({cls:String(el.className).slice(0,80),bg:getComputedStyle(el).backgroundColor}));
      return {
        exAccent: getComputedStyle(root).getPropertyValue('--tbv-gold').trim(),
        activeTabColor: activeTab ? getComputedStyle(activeTab).color : null,
        activeTabBg: activeTab ? getComputedStyle(activeTab).backgroundColor : null,
        goldTextEls,
        blueEls,
        bodyBg: getComputedStyle(document.body).backgroundColor,
      };
    });
    console.log('TERMINAL_EMERALD_LIGHT_AUDIT', JSON.stringify(audit));
    await page.screenshot({ path:'.tmp/final-terminal-emerald-light.png' });
    await page.locator('.tb-focus-nav').click();
    await page.waitForSelector('.ex-nav-drawer__panel');
    await page.waitForTimeout(250);
    await page.screenshot({ path:'.tmp/final-nav-emerald-light.png' });
    await context.close();
  }

  await browser.close();
})().catch((err) => { console.error(err); process.exit(1); });
