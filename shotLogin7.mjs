import { chromium } from "playwright";
const b = await chromium.launch();
// mobile, Arabic
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p1 = await m.newPage();
await p1.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p1.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await p1.reload({ waitUntil: "networkidle" });
await p1.waitForTimeout(2400);
await p1.screenshot({ path: "/downloads/login2-390-ar.png" });
await p1.screenshot({ path: "/downloads/login2-390-ar-full.png", fullPage: true });
const ar = await p1.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(b.top), Math.round(b.height)]; };
  return { hero: r(".lg-hero"), bubble: r(".lg-bubble"), cast: r(".lg-cast"), sheet: r(".lg-sheet"), btn: r(".lg-btn"), trust: document.querySelector(".lg-trust")?.textContent, scroll: document.documentElement.scrollWidth > innerWidth + 1 };
});
// desktop, English
const d = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p2 = await d.newPage();
await p2.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p2.evaluate(() => localStorage.setItem("noya-lang", "en"));
await p2.reload({ waitUntil: "networkidle" });
await p2.waitForTimeout(2400);
await p2.screenshot({ path: "/downloads/login2-desktop-en.png" });
console.log(JSON.stringify(ar));
await b.close();
