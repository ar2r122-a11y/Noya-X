import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await page.goto("http://localhost:5199/design", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".hd-card");
await page.click('button[aria-label="Menu"]');
await page.waitForSelector(".hd-drawer");
await page.waitForTimeout(500);
const geo = await page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), Math.round(b.width)]; };
  const drawer = document.querySelector(".hd-drawer");
  const item = document.querySelector(".hd-item");
  const icon = item.querySelector(".material-symbols-outlined");
  const title = document.querySelector(".hd-group-title");
  const sub = document.querySelector(".hd-sub span");
  const label = item.querySelector("span:nth-of-type(2)");
  return {
    drawer: r(drawer),
    item: r(item),
    iconRight: Math.round(icon.getBoundingClientRect().right),
    titleRight: Math.round(title.getBoundingClientRect().right),
    subRight: sub ? Math.round(sub.getBoundingClientRect().right) : null,
    labelRight: label ? Math.round(label.getBoundingClientRect().right) : null,
    dir: getComputedStyle(drawer).direction,
  };
});
await page.screenshot({ path: "/downloads/design-drawer-390.png" });
console.log(JSON.stringify(geo));
await browser.close();
