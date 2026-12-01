const fs = require('fs');
const { chromium } = require('playwright');

const apiEnv = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
const BASE = 'http://localhost:3000';

const memberPages = [
  '/app', '/app/terminal', '/app/journal', '/app/challenges', '/app/paper', '/app/brokers', '/app/wallet',
  '/app/signals', '/app/heatmaps', '/app/orderflow', '/app/economic-calendar', '/leaderboard', '/app/investors',
  '/app/analytics', '/app/reports', '/app/tools', '/app/backtest', '/app/api-docs',
  '/app/academy', '/app/coach', '/app/community', '/app/guide',
  '/app/billing', '/app/affiliate', '/app/security', '/app/branding', '/app/api-keys', '/app/profile',
  '/app/watchlists', '/app/alerts',
];
const publicPages = ['/', '/terminal', '/pricing', '/features', '/about', '/security', '/academy', '/affiliate', '/tv', '/terms'];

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
    lowContrast: { count: nodes.length, examples: nodes.slice(0,12) },
    edge: uniq(edge).slice(0,12),
    clipped: uniq(clipped).slice(0,12),
    theme: document.documentElement.className,
    bodyBg: getComputedStyle(document.body).backgroundColor,
  };
}

(async () => {
  const res = await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`, { method:'POST', headers:{apikey:webEnv.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'}, body:JSON.stringify({email,password}) });
  const session = await res.json(); if(!res.ok) throw new Error(JSON.stringify(session)); if(!session.expires_at) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
  const ref = new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
  const browser = await chromium.launch({ headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport:{width:1440,height:900} });
  await context.addInitScript(({key,session})=>{ localStorage.setItem(key,JSON.stringify(session)); localStorage.setItem('tb-theme','light'); localStorage.removeItem('tb-whitelabel'); localStorage.setItem('tb:tour-dismissed','1'); }, {key:`sb-${ref}-auth-token`,session});
  const page = await context.newPage();
  const errors=[]; page.on('pageerror',e=>errors.push(String(e).slice(0,160)));
  for (const path of [...memberPages, ...publicPages]) {
    try {
      await page.goto(`${BASE}${path}`, { waitUntil:'networkidle', timeout:60000 });
      await page.waitForTimeout(path==='/app/terminal'?1000:650);
      const a = await page.evaluate(pageAudit);
      console.log('AUDIT', path, JSON.stringify(a));
      if (['/app','/app/terminal','/app/wallet','/app/journal','/app/analytics','/app/billing','/app/profile','/app/security','/','/terminal','/pricing','/about','/academy'].includes(path)) {
        const name = path === '/' ? 'home' : path.replace(/^\//,'').replace(/[^a-z0-9]+/gi,'-');
        await page.screenshot({ path:`.tmp/light-audit-${name}.png` });
      }
    } catch(e) { console.log('AUDIT_ERROR', path, String(e).slice(0,200)); }
  }
  console.log('PAGE_ERRORS', JSON.stringify(errors.slice(0,20)));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
