const { chromium } = require('playwright');
const fs = require('fs');

const BASE = 'http://127.0.0.1:3000';
const SECTIONS = ['overview','portfolio','risk','readiness','investors','lp','capital','research','compliance','documents','reports','audit','operations','team','settings'];
const OUT = '.tmp/fund-portal-audit.jsonl';

function pageAudit() {
  const parse = (s) => {
    const m = String(s).match(/rgba?\(([^)]+)\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 0 };
    const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
    return { r: p[0]||0, g: p[1]||0, b: p[2]||0, a: p[3] === undefined ? 1 : p[3] };
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);
  };
  const contrast = (a,b) => { const l1=lum(a), l2=lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); };
  const over = (fg, bg) => ({ r: fg.r*fg.a + bg.r*(1-fg.a), g: fg.g*fg.a + bg.g*(1-fg.a), b: fg.b*fg.a + bg.b*(1-fg.a), a: 1 });
  const bgFor = (el) => {
    let n = el; const layers=[]; let hasImage=false;
    while (n && n.nodeType === 1) {
      const cs = getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') hasImage = true;
      const c = parse(cs.backgroundColor);
      if (c.a > 0.001) { layers.push(c); if (c.a >= 0.995) break; }
      n = n.parentElement;
    }
    let bg = { r:255,g:255,b:255,a:1 };
    for (let i=layers.length-1;i>=0;i--) bg = over(layers[i], bg);
    return { bg, hasImage };
  };
  const sel = (el) => {
    const parts=[];
    let n=el;
    for (let i=0;i<3 && n && n.nodeType===1;i++,n=n.parentElement) {
      let s=n.tagName.toLowerCase();
      if (n.id) s += '#'+n.id;
      const cls=[...n.classList].filter(c=>!c.startsWith('hover:')&&!c.startsWith('group')).slice(0,2);
      if (cls.length) s += '.'+cls.join('.');
      parts.unshift(s);
    }
    return parts.join(' > ');
  };
  const insideScroller = (el) => {
    let n=el.parentElement;
    while(n && n!==document.body){ const cs=getComputedStyle(n); if(/(auto|scroll)/.test(cs.overflowX)) return true; n=n.parentElement; }
    return false;
  };
  const visible = (el) => { const r=el.getBoundingClientRect(); const cs=getComputedStyle(el); return r.width>0 && r.height>0 && cs.visibility!=='hidden' && cs.display!=='none' && Number(cs.opacity)>0.05; };
  const nodes=[]; const walker=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const t=walker.currentNode; const text=t.textContent.trim().replace(/\s+/g,' ');
    if(text.length<2) continue;
    const el=t.parentElement; if(!el || !visible(el)) continue;
    const cs=getComputedStyle(el); if(cs.webkitTextFillColor==='rgba(0, 0, 0, 0)' && cs.backgroundClip==='text') continue;
    const r=el.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth) continue;
    const {bg,hasImage}=bgFor(el);
    const fg=parse(cs.color); if(fg.a<0.05) continue;
    const ratio=contrast(fg,bg);
    const size=parseFloat(cs.fontSize)||12; const weight=parseInt(cs.fontWeight)||400;
    const large=size>=24 || (size>=18.66 && weight>=700);
    const threshold=large?3:4.5;
    if(ratio < threshold && !hasImage) nodes.push({text:text.slice(0,70),sel:sel(el),color:cs.color,bg:`rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,ratio:+ratio.toFixed(2),size,weight});
  }
  nodes.sort((a,b)=>a.ratio-b.ratio);
  const edge=[]; const clipped=[];
  for(const el of document.querySelectorAll('body *')){
    if(!visible(el)||!el.textContent.trim()) continue;
    const r=el.getBoundingClientRect();
    if(!insideScroller(el) && (r.right>innerWidth+1 || r.left<-1) && r.width>0 && r.height>0) edge.push({sel:sel(el),text:el.textContent.trim().replace(/\s+/g,' ').slice(0,60),rect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]});
    const cs=getComputedStyle(el);
    if((cs.overflowX==='hidden'||cs.overflowX==='clip'||cs.whiteSpace==='nowrap') && el.scrollWidth>el.clientWidth+2 && el.clientWidth>0) clipped.push({sel:sel(el),text:el.textContent.trim().replace(/\s+/g,' ').slice(0,60),sw:el.scrollWidth,cw:el.clientWidth,whiteSpace:cs.whiteSpace,overflowX:cs.overflowX});
  }
  const uniq = (arr) => { const seen=new Set(); return arr.filter(x=>{const k=x.sel+'|'+x.text; if(seen.has(k)) return false; seen.add(k); return true;}); };
  return {
    pageOverflow: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth },
    lowContrast: { count: nodes.length, examples: nodes.slice(0,10) },
    edge: uniq(edge).slice(0,10),
    clipped: uniq(clipped).slice(0,10),
    theme: document.documentElement.className,
    title: document.title,
    robots: document.querySelector('meta[name="robots"]')?.content || '',
    bodyBg: getComputedStyle(document.body).backgroundColor,
    portalBg: document.querySelector('.tb-fund-shell') ? getComputedStyle(document.querySelector('.tb-fund-shell')).backgroundColor : '',
  };
}

async function makeContext(browser, { width, height, theme }) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addInitScript(({ theme }) => {
    localStorage.setItem('tb-theme', theme);
    localStorage.setItem('tb:tour-dismissed', '1');
    localStorage.removeItem('tb-whitelabel');
  }, { theme });
  return context;
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const results = [];
  const errors = [];
  const out = fs.createWriteStream(OUT);

  for (const config of [
    { width: 1440, height: 980, theme: 'light', label: 'desktop-light' },
    { width: 1440, height: 980, theme: 'dark', label: 'desktop-dark' },
    { width: 390, height: 844, theme: 'light', label: 'mobile-light' },
    { width: 390, height: 844, theme: 'dark', label: 'mobile-dark' },
  ]) {
    const context = await makeContext(browser, config);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push({ page: config.label, error: String(e).slice(0, 220) }));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push({ page: config.label, console: msg.text().slice(0, 220) }); });

    for (const section of SECTIONS) {
      const path = `/hedge-funds/portal/${section}`;
      try {
        await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(350);
        const audit = await page.evaluate(pageAudit);
        const row = { label: config.label, section, ...audit };
        results.push(row);
        out.write(JSON.stringify(row) + '\n');
        console.log('AUDIT', config.label, section, JSON.stringify({ overflow: audit.pageOverflow, low: audit.lowContrast.count, edge: audit.edge.length, clipped: audit.clipped.length, robots: audit.robots }));
        if (['overview','portfolio','investors','compliance','settings'].includes(section) && (config.label === 'desktop-light' || config.label === 'mobile-light')) {
          await page.screenshot({ path: `.tmp/fund-portal-${config.label}-${section}.png`, fullPage: false });
        }
      } catch (e) {
        errors.push({ page: `${config.label}:${section}`, error: String(e).slice(0, 220) });
        console.log('AUDIT_ERROR', config.label, section, String(e).slice(0, 200));
      }
    }
    await context.close();
  }

  // Interaction pass on desktop light.
  const context = await makeContext(browser, { width: 1440, height: 980, theme: 'light' });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push({ page: 'interactions', error: String(e).slice(0, 220) }));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push({ page: 'interactions', console: msg.text().slice(0, 220) }); });
  const interaction = {};

  await page.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Add investor' }).first().click();
  await page.getByLabel('Investor name').fill('Demo Harbor Partners');
  await page.getByLabel('Commitment ($M)').fill('12.5');
  await page.getByLabel('Email').fill('demo@harbor.example');
  await page.locator('.fp-modal').getByRole('button', { name: 'Add investor' }).click();
  await page.waitForTimeout(500);
  interaction.investorToast = await page.locator('.fp-toast').innerText().catch(() => '');
  await page.goto(`${BASE}/hedge-funds/portal/investors`, { waitUntil: 'networkidle' });
  interaction.investorAdded = await page.getByText('Demo Harbor Partners').count();
  await page.locator('.fp-table button').first().click();
  interaction.investorModal = await page.locator('.fp-modal').isVisible().catch(() => false);
  await page.locator('.fp-modal-foot').getByRole('button', { name: 'Close' }).click();

  await page.goto(`${BASE}/hedge-funds/portal/compliance`, { waitUntil: 'networkidle' });
  const approve = page.getByRole('button', { name: 'Approve' }).first();
  if (await approve.count()) { await approve.click(); await page.waitForTimeout(350); }
  interaction.preclearanceToast = await page.locator('.fp-toast').innerText().catch(() => '');

  await page.goto(`${BASE}/hedge-funds/portal/settings`, { waitUntil: 'networkidle' });
  await page.locator('.fp-switch').first().click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.waitForTimeout(350);
  interaction.settingsToast = await page.locator('.fp-toast').innerText().catch(() => '');

  await page.goto(`${BASE}/hedge-funds`, { waitUntil: 'networkidle' });
  interaction.publicPortalLinks = await page.getByRole('link', { name: /Open the fund portal/i }).count();
  interaction.publicPortalHref = await page.getByRole('link', { name: /Open the fund portal/i }).first().getAttribute('href').catch(() => '');

  // Mobile drawer.
  const mobile = await makeContext(browser, { width: 390, height: 844, theme: 'light' });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push({ page: 'mobile-interactions', error: String(e).slice(0, 220) }));
  await mp.goto(`${BASE}/hedge-funds/portal/overview`, { waitUntil: 'networkidle' });
  await mp.getByRole('button', { name: 'Open fund navigation' }).click();
  interaction.mobileDrawer = await mp.locator('.fp-drawer').isVisible().catch(() => false);
  await mp.locator('.fp-drawer').getByRole('link', { name: 'Portfolio', exact: true }).click();
  await mp.waitForTimeout(300);
  interaction.mobileDrawerClosed = await mp.locator('.fp-drawer').count() === 0;
  interaction.mobilePath = new URL(mp.url()).pathname;

  console.log('INTERACTIONS', JSON.stringify(interaction, null, 2));
  console.log('ERRORS', JSON.stringify(errors.slice(0, 30), null, 2));
  console.log('SUMMARY', JSON.stringify({
    pages: results.length,
    lowContrast: results.reduce((sum, r) => sum + r.lowContrast.count, 0),
    edge: results.reduce((sum, r) => sum + r.edge.length, 0),
    clipped: results.reduce((sum, r) => sum + r.clipped.length, 0),
    overflow: results.filter((r) => r.pageOverflow.sw > r.pageOverflow.cw + 1).length,
  }));
  out.end();
  await context.close();
  await mobile.close();
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
