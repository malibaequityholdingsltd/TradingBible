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
 const page=await ctx.newPage(); await page.goto('http://localhost:3000/app/terminal',{waitUntil:'networkidle',timeout:60000}); await page.waitForTimeout(1000);
 const cdp=await ctx.newCDPSession(page); await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
 const {root}=await cdp.send('DOM.getDocument',{depth:-1});
 for(const selector of ['span.bg-red-400\\/10','span[class*=\"bg-red-400/10\"]','span.grid.h-8']){
  const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector});
  if(!nodeId){console.log('none',selector);continue}
  console.log('\nSELECTOR',selector);
  const st=await cdp.send('CSS.getMatchedStylesForNode',{nodeId});
  for(const m of st.matchedCSSRules||[]){ const txt=(m.rule.style.cssProperties||[]).filter(p=>['color','background','background-color','background-image','opacity'].includes(p.name)).map(p=>`${p.name}:${p.value}${p.important?' !important':''}`).join('; '); if(txt) console.log((m.rule.selectorList?.text||'').slice(0,260),'::',txt); }
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
