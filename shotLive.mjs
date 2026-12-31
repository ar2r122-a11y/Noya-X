import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const browser = await chromium.launch();

// --- live login, English desktop
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p1 = await d.newPage();
await p1.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p1.waitForTimeout(1200);
const asset = await p1.evaluate(() => [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).join(","));
await p1.screenshot({ path: "/downloads/live-login-desktop-en.png" });

// --- live login, Arabic mobile
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p2 = await m.newPage();
await p2.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p2.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await p2.reload({ waitUntil: "networkidle" });
await p2.waitForTimeout(1000);
const ar = await p2.evaluate(() => ({
  dir: document.querySelector(".lg")?.getAttribute("dir"),
  headline: document.querySelector(".lg-headline")?.textContent?.trim(),
  sheetTitle: document.querySelector(".lg-sheet h2, .lg-sheet-title, .lg-sheet h1")?.textContent?.trim(),
  faces: [...document.querySelectorAll(".lg-faces span, .lg-faces div")].map(e => e.textContent?.trim()).filter(Boolean).slice(0, 6),
  btn: document.querySelector(".lg-btn")?.textContent?.trim(),
  quote: document.querySelector(".lg-quote")?.textContent?.trim(),
}));
await p2.screenshot({ path: "/downloads/live-login-mobile-ar.png" });
await p2.screenshot({ path: "/downloads/live-login-mobile-ar-full.png", fullPage: true });
console.log(JSON.stringify({ asset, ar }, null, 1));
await browser.close();
