import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.goto("http://localhost:5200/favorites?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(1200);
const out = await p.evaluate(() => {
  const el = document.querySelector(".category-filters");
  if (!el) return "no chips";
  const chain = [];
  let n = el;
  for (let i = 0; i < 4 && n; i++) {
    const cs = getComputedStyle(n);
    const r = n.getBoundingClientRect();
    chain.push({ cls: n.className.toString().slice(0, 40), l: Math.round(r.left), w: Math.round(r.width), disp: cs.display, jc: cs.justifyContent, ai: cs.alignItems, mw: cs.maxWidth, m: cs.margin });
    n = n.parentElement;
  }
  return chain;
});
console.log(JSON.stringify(out, null, 1));
await b.close();
