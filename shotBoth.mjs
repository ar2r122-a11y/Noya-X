import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "I am Zeynab. The notebook is with me, and every promise is written in it.\n\n*looks at you and smiles* You are late, and I already ordered for you." }, finish_reason: "stop" }] }) }));
await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(240); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("Books");
  else if (step === "name") { await page.fill("#name", "Zeynab Farouk"); await page.fill("#description", "A printer with ink on her cuffs and a straight back."); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, { about: "She keeps a notebook of every promise anyone made her.", social: "Works nights at a print shop with Sami and Rania.", story: "Left Alexandria at nineteen with one suitcase.", opening: "You are late, and I already ordered for you." }[step]);
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click();
  else await pick({style:"Realistic",origin:"Mediterranean",age:"Thirties",hair:"Curly",hairColor:"Black",look:"Warm",trait:"Curious",voice:"Soft",background:"Neon city"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1400);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

const shotProfile = async (lang, file) => {
  await page.evaluate((l) => localStorage.setItem("noya-lang", l), lang);
  await page.goto(`http://localhost:5200/characters/${encodeURIComponent(id)}?lang=${lang}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: file, fullPage: false });
  return page.evaluate(() => ({
    name: document.querySelector(".profile-name")?.textContent,
    titleCount: document.querySelectorAll(".profile-title").length,
    meta: [...document.querySelectorAll(".meta-chip")].map((m) => m.textContent),
    tags: [...document.querySelectorAll(".profile-tags .tag")].map((m) => m.textContent),
    actionsTop: Math.round(document.querySelector(".profile-hero-actions")?.getBoundingClientRect().top ?? 0),
    avatarTop: Math.round(document.querySelector(".profile-avatar-large")?.getBoundingClientRect().top ?? 0),
  }));
};
const pEn = await shotProfile("en", "/downloads/profile-390-en.png");
const pAr = await shotProfile("ar", "/downloads/profile-390-ar.png");

const shotChat = async (lang, file, text) => {
  await page.evaluate((l) => localStorage.setItem("noya-lang", l), lang);
  await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}&lang=${lang}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1600);
  const box = page.locator(`input[placeholder="${lang === "ar" ? "اكتب رسالة..." : "Type a message..."}"]`);
  await box.fill(text);
  await box.press("Enter");
  await page.waitForTimeout(4000);
  await page.screenshot({ path: file });
  return page.evaluate(() => ({
    status: document.querySelector(".chat-character-status")?.textContent,
    name: document.querySelector(".chat-character-name")?.textContent,
    meta: [...document.querySelectorAll(".message-meta .message-time")].map((m) => ({ text: m.textContent, color: getComputedStyle(m).color })),
  }));
};
const cEn = await shotChat("en", "/downloads/chat-390-en.png", "Who are you?");
const cAr = await shotChat("ar", "/downloads/chat-390-ar.png", "إنت مين؟");
console.log(JSON.stringify({ pEn, pAr, cEn, cAr }, null, 1));
await browser.close();
