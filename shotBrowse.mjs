import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
// one character so the grid has something in it
await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(220); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("Books");
  else if (step === "name") { await page.fill("#name", "Zeynab Farouk"); await page.fill("#description", "A printer with ink on her cuffs."); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, "She keeps a notebook of every promise anyone made her.");
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click();
  else await pick({style:"Realistic",origin:"Mediterranean",age:"Thirties",hair:"Curly",hairColor:"Black",look:"Warm",trait:"Curious",voice:"Soft",background:"Neon city"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });

const shot = async (url, file, lang) => {
  await page.evaluate((l) => localStorage.setItem("noya-lang", l), lang);
  await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: file });
  return page.evaluate(() => ({
    title: document.querySelector(".discover-title, .navbar h1")?.textContent,
    sub: document.querySelector(".discover-subtitle")?.textContent ?? null,
    chips: [...document.querySelectorAll(".category-chip")].map((c) => c.textContent).slice(0, 4),
    sort: [...document.querySelectorAll(".sort-select option")].map((o) => o.textContent).slice(0, 3),
    search: document.querySelector(".search-bar input")?.placeholder,
    cards: document.querySelectorAll(".character-card").length,
  }));
};
const charsEn = await shot("http://localhost:5200/characters", "/downloads/characters-390-en.png", "en");
const charsAr = await shot("http://localhost:5200/characters", "/downloads/characters-390-ar.png", "ar");
const discEn = await shot("http://localhost:5200/discover", "/downloads/discover-390-en.png", "en");
const discAr = await shot("http://localhost:5200/discover", "/downloads/discover-390-ar.png", "ar");
console.log(JSON.stringify({ charsEn, charsAr, discEn, discAr }, null, 1));
await browser.close();
