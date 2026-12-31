import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto("http://localhost:5199/design", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".hd-card");
await page.click('button[aria-label="Menu"]');
await page.waitForSelector(".hd-drawer");
await page.waitForTimeout(600);
await page.screenshot({ path: "/downloads/design-drawer-390.png" });
const geo = await page.evaluate(() => {
  const d = document.querySelector(".hd-drawer").getBoundingClientRect();
  return { w: Math.round(d.width), h: Math.round(d.height), right: Math.round(d.right) };
});
console.log("drawer", JSON.stringify(geo), "errors", errors.slice(0,2));
await browser.close();
