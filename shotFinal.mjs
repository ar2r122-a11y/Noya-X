import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const b = await chromium.launch();
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await m.newPage();
await p.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await p.reload({ waitUntil: "networkidle" });
await p.waitForTimeout(2300);
await p.screenshot({ path: "/downloads/login-final-390-ar.png" });
// she speaks once, then stops: sample the clip twice, a second apart
const clip = async () => p.evaluate(() => getComputedStyle(document.querySelector(".lg-bubble p")).clipPath);
const c1 = await clip(); await p.waitForTimeout(1200); const c2 = await clip();
// register sheet
await p.evaluate(() => document.querySelector(".lg-switch").scrollIntoView({ block: "center" }));
await p.waitForTimeout(300);
await p.screenshot({ path: "/downloads/login-final-390-ar-register.png" });
const reg = await p.evaluate(() => ({ sub: document.querySelector(".lg-sub")?.textContent?.trim(), sw: getComputedStyle(document.querySelector(".lg-switch"), "::after").content }));
const d = await b.newContext({ viewport: { width: 1440, height: 900 } });
const q = await d.newPage();
await q.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await q.waitForTimeout(2000);
await q.screenshot({ path: "/downloads/login-final-desktop-en.png" });
const asset = await q.evaluate(() => [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).join(","));
console.log(JSON.stringify({ asset, clip1: c1, clip2: c2, reg }, null, 1));
await b.close();
