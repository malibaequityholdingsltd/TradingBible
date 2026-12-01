const fs=require('fs'); const { chromium }=require('playwright');
const webEnv=Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')]}));
const {email,password}=JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
(async()=>{
 const r=await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:webEnv.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 const session=await r.json(); if(!session.expires_at) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
 const ref=new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(({key,session})=>{localStorage.setItem(key,JSON.stringify(session));localStorage.setItem('tb-theme','light');localStorage.removeItem('tb-whitelabel');localStorage.setItem('tb:tour-dismissed','1')},{key:`sb-${ref}-auth-token`,session});
 const page=await ctx.newPage();
 const errors=[]; page.on('console',m=>{if(m.type()==='error') errors.push(m.text())}); page.on('pageerror',e=>errors.push('PAGEERROR '+e.message));
 await page.goto('http://localhost:3000/app/terminal',{waitUntil:'networkidle',timeout:60000}); await page.waitForTimeout(1000);
 console.log('initial', await page.evaluate(()=>({url:location.href, full:!!document.querySelector('.tb-focus-root'), panes:document.querySelectorAll('.tb-focus-pane').length, layoutBtns:document.querySelectorAll('.tb-focus-layouts button').length})));
 const two=page.locator('.tb-focus-layouts button[title="Two charts"]');
 console.log('two count', await two.count());
 if(await two.count()){ await two.click(); await page.waitForTimeout(1600); }
 console.log('after split', await page.evaluate(()=>{const g=document.querySelector('.tb-focus-multi');return {url:location.href, full:!!document.querySelector('.tb-focus-root'), panes:document.querySelectorAll('.tb-focus-pane').length, canvases:document.querySelectorAll('.tb-focus-pane canvas').length, grid:g?getComputedStyle(g).gridTemplateColumns:null, body:document.body.innerText.slice(0,120)}}));
 await page.screenshot({path:'.tmp/split-light-1440.png'});
 const four=page.locator('.tb-focus-layouts button[title="Four charts"]');
 if(await four.count()){ await four.click(); await page.waitForTimeout(1600); }
 console.log('after quad', await page.evaluate(()=>{const g=document.querySelector('.tb-focus-multi');return {url:location.href, full:!!document.querySelector('.tb-focus-root'), panes:document.querySelectorAll('.tb-focus-pane').length, canvases:document.querySelectorAll('.tb-focus-pane canvas').length, grid:g?getComputedStyle(g).gridTemplateColumns:null}}));
 await page.screenshot({path:'.tmp/quad-light-1440.png'});
 await page.setViewportSize({width:1024,height:800}); await page.waitForTimeout(500);
 console.log('1024', await page.evaluate(()=>{const g=document.querySelector('.tb-focus-multi');return {full:!!document.querySelector('.tb-focus-root'), panes:document.querySelectorAll('.tb-focus-pane').length, grid:g?getComputedStyle(g).gridTemplateColumns:null, overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}}));
 await page.screenshot({path:'.tmp/quad-light-1024.png'});
 await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(500);
 console.log('390', await page.evaluate(()=>{const g=document.querySelector('.tb-focus-multi');return {full:!!document.querySelector('.tb-focus-root'), panes:document.querySelectorAll('.tb-focus-pane').length, grid:g?getComputedStyle(g).gridTemplateColumns:null, overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}}));
 await page.screenshot({path:'.tmp/quad-light-390.png'});
 console.log('errors', errors.slice(0,10));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
