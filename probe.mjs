import { chromium } from "playwright";
const LIVE = "https://nova-x-ai.ar2r122.workers.dev";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await c.newPage();
await p.goto(`${LIVE}/login`, { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(800);
const r = await p.evaluate(() => {
  const q = document.querySelector(".lg-quote");
  const cs = getComputedStyle(q);
  const before = getComputedStyle(q, "::before");
  const qb = q.getBoundingClientRect();
  const note = document.querySelector(".lg-privacy, .lg-note, .lg-safe");
  return {
    dir: cs.direction,
    docDir: document.documentElement.dir || getComputedStyle(document.documentElement).direction,
    quote: { left: Math.round(qb.left), right: Math.round(qb.right), top: Math.round(qb.top), h: Math.round(qb.height) },
    before: { insetStart: before.insetInlineStart, left: before.left, right: before.right, width: before.width, content: before.content },
    note: note ? { cls: note.className, text: note.textContent.trim().slice(0, 60), dir: getComputedStyle(note).direction, before: getComputedStyle(note, "::before").content } : null,
  };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
