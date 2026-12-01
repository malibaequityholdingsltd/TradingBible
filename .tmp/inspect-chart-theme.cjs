const fs = require('fs');
const { chromium } = require('playwright');
const env = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
(async () => {
  const res = await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`, {method:'POST',headers:{apikey:webEnv.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  const session = await res.json(); if (!session.expires_at) session.expires_at = Math.floor(Date.now()/1000)+session.expires_in;
  const ref = new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
  const browser = await chromium.launch({ headless:true, executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
  const context = await browser.newContext({ viewport:{width:1440,height:900} });
  await context.addInitScript(({key,session})=>{ if(!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify(session)); localStorage.setItem('tb-theme','light'); localStorage.setItem('tb:tour-dismissed','1'); }, {key:`sb-${ref}-auth-token`,session});
  const page = await context.newPage();
  await page.goto('http://localhost:3000/app/terminal',{waitUntil:'networkidle',timeout:60000});
  await page.waitForSelector('.tb-focus-root',{timeout:30000});
  await page.waitForTimeout(1200);
  const info = await page.evaluate(() => {
    const chartRoot = document.querySelector('.tb-focus-chart');
    const chartCanvas = document.querySelector('.tb-focus-chart canvas');
    const chain = [];
    let n = chartCanvas;
    while (n && n !== document.body) {
      const s = getComputedStyle(n);
      chain.push({ tag:n.tagName, cls:String(n.className).slice(0,180), bg:s.backgroundColor, bgImage:s.backgroundImage.slice(0,100), color:s.color });
      n = n.parentElement;
    }
    const stages = [...document.querySelectorAll('.tb-focus-stage')].map(el=>({cls:el.className,bg:getComputedStyle(el).backgroundColor}));
    return {
      htmlClass: document.documentElement.className,
      themeStorage: localStorage.getItem('tb-theme'),
      chartRootBg: chartRoot ? getComputedStyle(chartRoot).backgroundColor : null,
      chartRootImg: chartRoot ? getComputedStyle(chartRoot).backgroundImage : null,
      canvasBg: chartCanvas ? getComputedStyle(chartCanvas).backgroundColor : null,
      chain,
      stages,
      chartBody: (()=>{const c=document.querySelector('.tb-focus-chart > div'); return c?{cls:c.className,bg:getComputedStyle(c).backgroundColor}:null;})(),
      chartRootAttrs: chartRoot ? {cls: chartRoot.className, style: chartRoot.getAttribute('style')} : null,
    };
  });
  await page.screenshot({ path: '.tmp/terminal-gold-light-now.png' });
  console.log(JSON.stringify(info,null,2));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
