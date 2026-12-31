import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const raw = null;
await page.goto("http://localhost:5200/home?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
const id = await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("nova-storage") || "{}");
  const rows = (raw.characters || []).map((r) => { try { return JSON.parse(r.data); } catch { return null; } }).filter(Boolean);
  return rows[rows.length - 1]?.identity?.id?.value ?? "";
});
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
const geo = await page.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right) }; };
  return { bar: r(".chat-input-bar"), send: r(".chat-input-bar .chat-send, .chat-input-bar button:last-child"), area: r(".chat-input-area"), vw: innerWidth };
});
await page.screenshot({ path: "/downloads/final-composer-ar.png" });
console.log(JSON.stringify(geo));
await browser.close();
