import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:5200/home", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
const facts = await page.evaluate(() => ({
  dir: document.querySelector(".hd")?.getAttribute("dir"),
  lang: document.querySelector(".hd")?.getAttribute("lang"),
  hero: document.querySelector(".hd-hero-text h1")?.textContent,
  heroLine: document.querySelector(".hd-hero-text p")?.textContent,
  truth: document.querySelector(".hd-truth")?.textContent,
  suggested: [...document.querySelectorAll(".hd-row-card span")].map((s) => s.textContent),
  cards: [...document.querySelectorAll(".hd-card-name")].map((s) => s.textContent),
  appShell: !!document.querySelector(".app-shell"),
}));
const h = await page.evaluate(() => Math.ceil(document.querySelector(".hd").getBoundingClientRect().height));
await page.setViewportSize({ width: 390, height: h });
await page.waitForTimeout(400);
await page.screenshot({ path: "/downloads/home-390-en.png" });
// drawer
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
await page.click(".hd-icon");
await page.waitForTimeout(500);
await page.screenshot({ path: "/downloads/home-drawer-390-en.png" });
console.log(JSON.stringify(facts, null, 1));
await browser.close();
