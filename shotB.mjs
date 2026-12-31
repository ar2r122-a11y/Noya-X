import { chromium } from "playwright";
const browser = await chromium.launch();
const c1 = await browser.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
const p1 = await c1.newPage();
await p1.goto("http://localhost:5199/design?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p1.waitForSelector(".hd-card");
const h = await p1.evaluate(() => Math.ceil(document.querySelector(".hd").getBoundingClientRect().height));
await p1.setViewportSize({ width: 390, height: h });
await p1.waitForTimeout(400);
await p1.screenshot({ path: "/downloads/design-home-ar.png" });
const facts = await p1.evaluate(() => ({
  counter: document.querySelector(".hd-truth").textContent,
  story: [...document.querySelectorAll(".hd-story")].map(s => s.textContent),
  huda: [...document.querySelectorAll(".hd-card")].map(c => c.textContent).find(t => t.includes("Huda")),
}));
await c1.close();
const c2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p2 = await c2.newPage();
await p2.goto("http://localhost:5199/design?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p2.waitForSelector(".hd-card");
await p2.click('button[aria-label="القائمة"]');
await p2.waitForSelector(".hd-drawer");
await p2.waitForTimeout(500);
await p2.screenshot({ path: "/downloads/design-drawer-ar.png" });
const drawerText = await p2.evaluate(() => document.querySelector(".hd-drawer").innerText);
console.log(JSON.stringify({ facts, drawerText }, null, 1));
await browser.close();
