import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:5200/home", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
const empty = await page.evaluate(() => ({
  truth: document.querySelector(".hd-truth")?.textContent,
  chip: document.querySelector(".hd-chip")?.textContent ?? null,
  cards: document.querySelectorAll(".hd-card").length,
  empty: document.querySelector(".hd-empty")?.textContent?.trim() ?? null,
  cast: [...document.querySelectorAll(".hd-row-card span")].map((s) => s.textContent),
  castImgs: [...document.querySelectorAll(".hd-row-card img")].map((i) => i.getAttribute("src")),
  heroImg: document.querySelector(".hd-portrait-hero img")?.getAttribute("src") ?? null,
  cta: document.querySelector(".hd-cta")?.textContent?.trim(),
}));
const h = await page.evaluate(() => Math.ceil(document.querySelector(".hd").getBoundingClientRect().height));
await page.setViewportSize({ width: 390, height: h });
await page.waitForTimeout(400);
await page.screenshot({ path: "/downloads/home-390-en.png" });
console.log(JSON.stringify(empty, null, 1));
await browser.close();
