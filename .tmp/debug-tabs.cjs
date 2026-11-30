const { chromium } = require('playwright');
const fs=require('fs');
const SESSION='/private/var/folders/d8/r_3bqr_d3s38sf940z6fnn6w0000gn/T/opencode/admin-session.json';
let session=null; try{session=JSON.parse(fs.readFileSync(SESSION,'utf8'));}catch{}
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 const context=await browser.newContext({viewport:{width:1440,height:980}});
 await context.addInitScript(({session})=>{if(session){localStorage.setItem('sb-yxuzrishocchfbofqazt-auth-token',JSON.stringify(session));localStorage.setItem('tb:admin-preview','1');}localStorage.setItem('tb-theme','dark');localStorage.setItem('tb:tour-dismissed','1');},{session});
 const page=await context.newPage();
 await page.goto('http://localhost:3002/app/terminal',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(5000);
 const tabs=await page.locator('.tb-focus-workspaces button').allTextContents();
 console.log('tabs',tabs);
 for(const name of tabs){
   await page.locator('.tb-focus-workspaces button').filter({hasText:name}).first().click();
   await page.waitForTimeout(1200);
   console.log(name, await page.evaluate(()=>({
     url:location.href,
     focus:!!document.querySelector('.tb-focus-root'),
     top:!!document.querySelector('.tb-focus-top'),
     panel:document.querySelector('.tb-focus-panel')?.textContent?.slice(0,80),
     buttons:[...document.querySelectorAll('button')].filter(b=>b.getAttribute('aria-label')||b.title).slice(-15).map(b=>({a:b.getAttribute('aria-label'),t:b.title,text:b.textContent.trim().slice(0,20)})),
   })));
 }
 await browser.close();
})();
