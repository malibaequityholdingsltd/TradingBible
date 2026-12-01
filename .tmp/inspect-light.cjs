const fs=require('fs'); const { chromium }=require('playwright');
const webEnv=Object.fromEntries(fs.readFileSync('apps/web/.env','utf8').split(/\n/).filter(l=>l.includes('=')&&!l.trim().startsWith('#')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(),l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')]}));
const {email,password}=JSON.parse(fs.readFileSync('.tmp/test-user.json','utf8'));
const targets=[
 ['/app/terminal',['-1.70%','Connect account','NA','Au','Bible','Manage','Gold','Risk engine','Entry (live)','Balance']],
 ['/app/challenges',['Start an evaluation','Two-Step']],
 ['/app/signals',['Neutral']],
 ['/app/economic-calendar',['Medium']],
 ['/app/api-docs',['POST','GET']],
 ['/app/wallet',['Asset','Network']],
 ['/app/tools',['1.0','1.5','2.0']],
];
(async()=>{
 const r=await fetch(`${webEnv.VITE_SUPABASE_URL}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:webEnv.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password})});
 const session=await r.json(); if(!session.expires_at) session.expires_at=Math.floor(Date.now()/1000)+session.expires_in;
 const ref=new URL(webEnv.VITE_SUPABASE_URL).hostname.split('.')[0];
 const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.addInitScript(({key,session})=>{localStorage.setItem(key,JSON.stringify(session));localStorage.setItem('tb-theme','light');localStorage.removeItem('tb-whitelabel');localStorage.setItem('tb:tour-dismissed','1')},{key:`sb-${ref}-auth-token`,session});
 const page=await ctx.newPage();
 for(const [path,texts] of targets){
  await page.goto('http://localhost:3000'+path,{waitUntil:'networkidle',timeout:60000}); await page.waitForTimeout(800);
  console.log('\n###',path);
  for(const text of texts){
   const info=await page.evaluate((text)=>{
    const els=[...document.querySelectorAll('body *')].filter(el=>el.children.length===0 && el.textContent.trim()===text);
    return els.slice(0,3).map(el=>{const cs=getComputedStyle(el);const r=el.getBoundingClientRect();return {tag:el.tagName,cls:el.className?.baseVal||el.className,style:el.getAttribute('style'),color:cs.color,bg:cs.backgroundColor,bgImage:cs.backgroundImage,fontSize:cs.fontSize,fontWeight:cs.fontWeight,rect:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],parent:el.parentElement?.className,html:el.outerHTML.slice(0,260)};});
   },text);
   console.log(JSON.stringify({text,info},null,1));
  }
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
