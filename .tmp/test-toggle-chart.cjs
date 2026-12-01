const fs = require('fs');
const { chromium } = require('playwright');
const env = Object.fromEntries(fs.readFileSync('apps/api/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const webEnv = Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')];}));
const { email, password } = JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
(async()=>{
 const res=await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:webEnv.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 const session=await res.json(); if(!session.expires_at) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
 const ref=new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const context=await browser.newContext({viewport:{width:1440,height:900}});
 await context.addInitScript(({key,session})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(session));localStorage.setItem('tb-theme','dark');localStorage.setItem('tb:tour-dismissed','1');},{key:`sb-${ref}-auth-token`,session});
 const page=await context.newPage();
 await page.goto('http://localhost:3000/app/terminal',{waitUntil:'networkidle',timeout:60000});
 await page.waitForSelector('.tb-focus-root',{timeout:30000}); await page.waitForTimeout(1000);
 const read=async(label)=>{
  const d=await page.evaluate(()=>{
   const body=document.querySelector('.tb-focus-chart');
   const inner=body?.firstElementChild;
   const canvas=document.querySelector('.tb-focus-chart canvas');
   return {html:document.documentElement.className,bg:body?getComputedStyle(body).backgroundColor:null,cls:body?.className,innerCls:inner?.className,innerBg:inner?getComputedStyle(inner).backgroundColor:null,canvas:canvas?getComputedStyle(canvas).backgroundColor:null,rootBg:document.querySelector('.tb-focus-root')?getComputedStyle(document.querySelector('.tb-focus-root')).backgroundColor:null};
  });
  console.log(label,JSON.stringify(d));
 };
 await read('DARK');
 await page.screenshot({path:'.tmp/toggle-chart-dark.png'});
 const btn=page.locator('.tb-focus-account button[aria-label^="Switch to"]');
 console.log('BUTTON_LABEL',await btn.getAttribute('aria-label'));
 await btn.click(); await page.waitForTimeout(1200);
 await read('AFTER_TOGGLE');
 await page.screenshot({path:'.tmp/toggle-chart-light.png'});
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
