import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const b = await chromium.launch();
const out = {};
for (const [w, h, tag] of [[364, 788, "364x788"], [390, 844, "390x844"], [375, 667, "375x667"]]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const p = await c.newPage();
  await p.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
  await p.evaluate(() => localStorage.setItem("noya-lang", "ar"));
  await p.reload({ waitUntil: "networkidle" });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `/downloads/ship-${tag}-ar.png` });
  out[tag] = await p.evaluate(() => {
    const wrap = document.querySelector(".lg").parentElement;
    const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { y: Math.round(b.y), b: Math.round(b.bottom) }; };
    const sw = r(".lg-switch");
    return { hero: r(".lg-hero"), bubble: r(".lg-bubble"), btn: r(".lg-btn"), sw, slack: innerHeight - sw.b, contentH: wrap.scrollHeight, vh: innerHeight, dir: document.querySelector(".lg").getAttribute("dir") };
  });
}
const d = await b.newContext({ viewport: { width: 1440, height: 900 } });
const q = await d.newPage();
await q.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await q.waitForTimeout(1800);
await q.screenshot({ path: "/downloads/ship-desktop-en.png" });
out.asset = await q.evaluate(() => [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).join(","));
console.log(JSON.stringify(out, null, 1));
await b.close();
