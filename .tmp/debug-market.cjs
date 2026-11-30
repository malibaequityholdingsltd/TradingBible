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
 for(const name of ['Chart','Order Flow','Footprint','Heatmap','DOM','Indicators','News']){
   await page.locator('.tb-focus-workspaces button').filter({hasText:name}).first().click(); await page.waitForTimeout(800);
 }
 const btn=page.getByRole('button',{name:'Open market and order panel'});
 console.log('count',await btn.count());
 console.log('visible',await btn.isVisible().catch(e=>String(e)));
 console.log('box',await btn.boundingBox().catch(e=>String(e)));
 console.log('covered',await page.evaluate(()=>{const b=document.querySelector('.tb-focus-market-btn');if(!b)return null;const r=b.getBoundingClientRect();const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {tag:el?.tagName,cls:el?.className,aria:el?.getAttribute?.('aria-label'),text:el?.textContent?.slice(0,30)};}));
 try{await btn.click({timeout:5000}); console.log('clicked');}catch(e){console.log('click fail',String(e).slice(0,500));}
 await page.waitForTimeout(500);
 console.log('side',await page.evaluate(()=>{const e=document.querySelector('.tb-focus-side');if(!e)return 'none';const r=e.getBoundingClientRect();return {w:r.width,h:r.height,display:getComputedStyle(e).display};}));
 await browser.close();
})();
