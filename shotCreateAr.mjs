import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const s1 = await page.evaluate(() => ({
  dir: document.querySelector(".cc")?.getAttribute("dir"),
  eyebrow: document.querySelector(".cc-eyebrow")?.textContent,
  title: document.querySelector(".cc-head h1")?.textContent,
  sub: document.querySelector(".cc-step-sub")?.textContent,
  cards: [...document.querySelectorAll(".cc-portrait")].map((c) => c.innerText.replace(/\n/g, " | ")),
  stepDot: document.querySelector(".cc-step-dot")?.textContent?.trim(),
  next: document.querySelector(".cc-foot-actions button")?.textContent,
  tagline: document.querySelector(".cc-preview-tag")?.textContent,
  meta: document.querySelector(".cc-preview-meta")?.textContent,
  foot: document.querySelector(".cc-preview-foot")?.textContent,
  headLeftBox: (() => { const b = document.querySelector(".cc-head-left")?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right) } : null; })(),
}));
await page.screenshot({ path: "/downloads/create-ar-step1.png" });
console.log(JSON.stringify(s1, null, 1));
await browser.close();
