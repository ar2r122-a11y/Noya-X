import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const b = await chromium.launch();

// mobile Arabic, first screen
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await m.newPage();
await p.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(2200);
await p.screenshot({ path: "/downloads/final-390-ar.png" });
const geo = await p.evaluate(() => {
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { y: Math.round(b.y), b: Math.round(b.bottom) }; };
  return { hero: r(".lg-hero"), cast: r(".lg-cast"), headline: r(".lg-headline"), btn: r(".lg-btn"), trust: r(".lg-trust"), vh: innerHeight };
});
// register mode, to prove the sheet switches cleanly
await p.evaluate(() => document.querySelector(".lg-switch").scrollIntoView({ block: "center" }));
await p.click(".lg-switch");
await p.waitForTimeout(600);
const reg = await p.evaluate(() => ({
  title: document.querySelector(".lg-sheet-title")?.textContent?.trim(),
  sub: document.querySelector(".lg-sub")?.textContent?.trim(),
  btn: document.querySelector(".lg-btn")?.textContent?.trim(),
  switch: document.querySelector(".lg-switch")?.textContent?.trim(),
}));
await p.screenshot({ path: "/downloads/final-390-ar-register.png" });

// desktop English
const d = await b.newContext({ viewport: { width: 1440, height: 900 } });
const q = await d.newPage();
await q.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await q.waitForTimeout(2000);
await q.screenshot({ path: "/downloads/final-desktop-en.png" });
const asset = await q.evaluate(() => [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).join(","));
const en = await q.evaluate(() => {
  const r = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { y: Math.round(b.y), b: Math.round(b.bottom) }; };
  return { hero: r(".lg-hero"), promise: r(".lg-promise"), sheet: r(".lg-sheet"), legal: document.querySelector(".lg-trust")?.textContent?.trim(), vh: innerHeight };
});
console.log(JSON.stringify({ asset, mobile: geo, register: reg, desktop: en }, null, 1));
await b.close();
