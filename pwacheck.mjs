import { chromium } from 'playwright';
const base='http://127.0.0.1:8795';
const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844}});
const p=await ctx.newPage();
const errs=[];
p.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
await p.goto(base+'/login',{waitUntil:'load'});
await p.waitForTimeout(1500);
const reg = await p.evaluate(async()=>{
  const r = await navigator.serviceWorker.getRegistration();
  return r ? {scope:r.scope, active: !!r.active, state: r.active?.state} : null;
});
const manifest = await p.evaluate(async()=>{ const l=document.querySelector('link[rel=manifest]'); const res=await fetch(l.href); const j=await res.json(); return {href:l.getAttribute('href'), name:j.name, icons:j.icons.length, display:j.display}; });
// one online reload so the page is controlled, then go offline
await p.waitForTimeout(1500);
await p.reload({waitUntil:'load'});
await p.waitForTimeout(2500);
const controlled = await p.evaluate(()=>!!navigator.serviceWorker.controller);
const cacheNames = await p.evaluate(()=>caches.keys());
await ctx.setOffline(true);
let offlineOk=false, offlineTitle='';
try {
  await p.reload({waitUntil:'load',timeout:15000});
  await p.waitForTimeout(1500);
  offlineTitle = await p.title();
  offlineOk = await p.evaluate(()=>!!document.querySelector('#root')?.children.length);
} catch(e) { offlineTitle='reload failed: '+e.message.slice(0,60); }
await ctx.setOffline(false);
console.log(JSON.stringify({reg, manifest, controlled, cacheNames, offlineOk, offlineTitle, errs},null,1));
await p.screenshot({path:'/workspace/shots-pwa/offline.png'});
await b.close();
