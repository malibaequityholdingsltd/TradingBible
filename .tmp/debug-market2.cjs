const { chromium } = require('playwright');
const fs=require('fs');
const SESSION='/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session=null; try{session=JSON.parse(fs.readFileSync(SESSION,'utf8'));}catch{}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:1440,height:980}});
 await context.addInitScript(({session})=>{if(session){localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token',JSON.stringify(session));localStorage.setItem('tb:admin-preview','1');}localStorage.setItem('tb-theme','dark');localStorage.setItem('tb:tour-dismissed','1');},{session});
 const page=await context.newPage();
 await page.goto('http://localhost:3002/app/terminal',{waitUntil:'domcontentloaded'}); await page.waitForTimeout(5000);
 console.log('initial', await page.evaluate(()=>{const b=document.querySelector('.tb-focus-market-btn'); if(!b)return null; const r=b.getBoundingClientRect(); const s=getComputedStyle(b); return {rect:r.toJSON(),display:s.display,vis:s.visibility,pe:s.pointerEvents,z:s.zIndex,opacity:s.opacity,ariaHidden:b.getAttribute('aria-hidden'),parentAria:b.parentElement?.getAttribute('aria-hidden'),headerAria:b.closest('header')?.getAttribute('aria-hidden')};}));
 await page.locator('.tb-focus-workspaces button').filter({hasText:'News'}).first().click(); await page.waitForTimeout(1200);
 console.log('after news', await page.evaluate(()=>{
   const b=document.querySelector('.tb-focus-market-btn'); if(!b)return null; const r=b.getBoundingClientRect(); const s=getComputedStyle(b);
   const anc=[]; let p=b; for(let i=0;i<8&&p;i++,p=p.parentElement){const ps=getComputedStyle(p); anc.push({tag:p.tagName,cls:String(p.className).slice(0,60),ariaHidden:p.getAttribute('aria-hidden'),inert:p.hasAttribute('inert'),display:ps.display,vis:ps.visibility,pe:ps.pointerEvents,overflow:ps.overflow,z:ps.zIndex,rect:p.getBoundingClientRect().toJSON()});}
   return {rect:r.toJSON(),display:s.display,vis:s.visibility,pe:s.pointerEvents,z:s.zIndex,opacity:s.opacity,ariaHidden:b.getAttribute('aria-hidden'),anc,active:document.activeElement?.outerHTML?.slice(0,120),dialogs:[...document.querySelectorAll('[role=dialog],[aria-modal=true]')].map(e=>({tag:e.tagName,cls:e.className,aria:e.getAttribute('aria-label')}))};
 }));
 await browser.close();
})();
