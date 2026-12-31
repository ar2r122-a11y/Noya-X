import { chromium } from "playwright";
const browser = await chromium.launch();
const d = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const p1 = await d.newPage();
await p1.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p1.waitForTimeout(700);
await p1.screenshot({ path: "/downloads/login-desktop.png" });
const desktopLang = await p1.evaluate(() => { const b = document.querySelector(".lg-lang")?.getBoundingClientRect(); return b ? { x: Math.round(b.x), y: Math.round(b.y) } : null; });
await d.close();

const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p2 = await m.newPage();
await p2.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p2.waitForTimeout(700);
await p2.screenshot({ path: "/downloads/login-mobile.png" });
const fit = await p2.evaluate(() => {
  const legal = document.querySelector(".lg-legal")?.getBoundingClientRect();
  return { legalBottom: Math.round(legal?.bottom ?? 0), viewport: innerHeight, scrollHeight: document.documentElement.scrollHeight, scrollable: document.documentElement.scrollHeight > innerHeight };
});
await p2.screenshot({ path: "/downloads/login-mobile-full.png", fullPage: true });
await p2.click(".lg-lang");
await p2.waitForTimeout(600);
await p2.screenshot({ path: "/downloads/login-mobile-ar.png" });
const ar = await p2.evaluate(() => {
  const span = document.querySelector(".lg-headline span");
  return { dir: document.querySelector(".lg")?.getAttribute("dir"), bg: getComputedStyle(span).backgroundImage, color: getComputedStyle(span).color, fill: getComputedStyle(span).webkitTextFillColor };
});
await p2.reload({ waitUntil: "networkidle" });
await p2.waitForTimeout(500);
const persisted = await p2.evaluate(() => ({ dir: document.querySelector(".lg")?.getAttribute("dir"), stored: localStorage.getItem("noya-lang") }));
console.log(JSON.stringify({ desktopLang, fit, ar, persisted }, null, 1));
await browser.close();
