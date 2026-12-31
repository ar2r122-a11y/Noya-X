import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const browser = await chromium.launch();
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p1 = await d.newPage();
await p1.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p1.waitForTimeout(1800);
const asset = await p1.evaluate(() => [...document.querySelectorAll("script[src]")].map(s => s.getAttribute("src")).join(","));
const en = await p1.evaluate(() => ({
  hero: !!document.querySelector(".lg-hero"),
  bubble: document.querySelector(".lg-bubble")?.textContent?.trim(),
  cast: [...document.querySelectorAll(".lg-cast *")].map(e=>e.textContent?.trim()).filter(Boolean).slice(0,6),
  headline: document.querySelector(".lg-headline")?.textContent?.trim(),
  legal: document.querySelector(".lg-legal")?.textContent?.trim(),
  btn: document.querySelector(".lg-btn")?.textContent?.trim(),
}));
await p1.screenshot({ path: "/downloads/live2-desktop-en.png" });
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p2 = await m.newPage();
await p2.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p2.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await p2.reload({ waitUntil: "networkidle" });
await p2.waitForTimeout(1800);
const ar = await p2.evaluate(() => ({
  dir: document.querySelector(".lg")?.getAttribute("dir"),
  hero: !!document.querySelector(".lg-hero"),
  bubble: document.querySelector(".lg-bubble")?.textContent?.trim(),
  cast: [...document.querySelectorAll(".lg-cast *")].map(e=>e.textContent?.trim()).filter(Boolean).slice(0,6),
  headline: document.querySelector(".lg-headline")?.textContent?.trim(),
  legal: document.querySelector(".lg-legal")?.textContent?.trim(),
  btn: document.querySelector(".lg-btn")?.textContent?.trim(),
}));
await p2.screenshot({ path: "/downloads/live2-390-ar.png" });
await p2.screenshot({ path: "/downloads/live2-390-ar-full.png", fullPage: true });
console.log(JSON.stringify({ asset, en, ar }, null, 1));
await browser.close();
