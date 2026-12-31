import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.goto("http://localhost:5200/favorites?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(900);
const r = await p.evaluate(() => {
  const box = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
  const chips = [...document.querySelectorAll(".category-chip")].map((e) => Math.round(e.getBoundingClientRect().right));
  return { search: box(".search-bar"), chips, panel: box(".empty-state"), lastRowRight: Math.max(...chips) };
});
console.log(JSON.stringify(r));
await b.close();
