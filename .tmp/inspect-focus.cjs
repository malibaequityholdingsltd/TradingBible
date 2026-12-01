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
 const page=await ctx.newPage(); await page.goto('http://localhost:3000/app/terminal',{waitUntil:'networkidle',timeout:60000}); await page.waitForTimeout(1200);
 console.log('has focus', await page.locator('.tb-focus-root').count());
 const data=await page.evaluate(()=>{
  const root=document.querySelector('.tb-focus-root')||document.body;
  const texts=['-1.70%','Connect account','NA','Au','Bible','Manage','Gold','Risk engine','Entry (live)','Balance','PAPER ACCOUNT','QUANTITY','Get a challenge account','Paper/challenge orders only','DESK','WATCHLIST','MARKET DATA','YAHOO FINANCE'];
  const out=[];
  for(const text of texts){
   const els=[...root.querySelectorAll('*')].filter(el=>el.children.length===0 && el.textContent.trim()===text);
   out.push({text, matches:els.slice(0,2).map(el=>{const cs=getComputedStyle(el);const r=el.getBoundingClientRect();let chain=[];let n=el;for(let i=0;i<5&&n;i++,n=n.parentElement){chain.push({tag:n.tagName,cls:n.className?.baseVal||n.className,style:n.getAttribute('style'),color:getComputedStyle(n).color,bg:getComputedStyle(n).backgroundColor})}return {cls:el.className?.baseVal||el.className,style:el.getAttribute('style'),color:cs.color,bg:cs.backgroundColor,fontSize:cs.fontSize,fontWeight:cs.fontWeight,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],chain};})});
  }
  return out;
 });
 console.log(JSON.stringify(data,null,1));
 await page.screenshot({path:'.tmp/focus-light-current.png'});
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
