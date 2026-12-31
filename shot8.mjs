import { chromium } from "playwright";
const browser = await chromium.launch();
for (const lang of ["en", "ar"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(`http://localhost:5199/design?lang=${lang}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector(".hd-card");
  const height = await page.evaluate(() => Math.ceil(document.querySelector(".hd").getBoundingClientRect().height));
  await page.setViewportSize({ width: 390, height });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `/downloads/design-home-${lang}.png` });
  console.log(lang, height);
  await context.close();
}
await browser.close();
