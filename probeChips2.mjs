import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.goto("http://localhost:5200/favorites?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(1000);
const out = await p.evaluate(() => {
  const wrap = document.querySelector(".category-filters");
  const chips = [...document.querySelectorAll(".category-chip")].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), Math.round(r.left), Math.round(r.right)]; });
  const w = wrap.getBoundingClientRect();
  const cs = getComputedStyle(wrap);
  const parent = wrap.parentElement, pcs = getComputedStyle(parent), pr = parent.getBoundingClientRect();
  return {
    wrap: [Math.round(w.left), Math.round(w.right), cs.justifyContent, cs.flexWrap, cs.paddingInlineStart],
    parent: [parent.className, Math.round(pr.left), Math.round(pr.right), pcs.justifyContent, pcs.padding, pcs.display],
    chips,
  };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
