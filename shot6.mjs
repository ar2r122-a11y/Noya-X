import { chromium } from "playwright";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await context.newPage();
await page.goto("http://localhost:5199/design", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".hd-card");
await page.click('button[aria-label="Menu"]');
await page.waitForSelector(".hd-drawer");
await page.waitForTimeout(400);
const geo = await page.evaluate(() => {
  const b = document.querySelector(".hd-new");
  const icon = b.querySelector(".material-symbols-outlined");
  const text = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  const r = (el) => { const x = el.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.right)]; };
  const range = document.createRange();
  if (text) range.selectNodeContents(text);
  const tRect = text ? range.getBoundingClientRect() : null;
  return {
    button: r(b),
    icon: r(icon),
    text: tRect ? [Math.round(tRect.left), Math.round(tRect.right)] : null,
    direction: getComputedStyle(b).direction,
    justify: getComputedStyle(b).justifyContent,
  };
});
await page.screenshot({ path: "/downloads/design-drawer-390.png" });
console.log(JSON.stringify(geo));
await browser.close();
