import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "بصّي، أنا زينب. النوتة معايا، وكل وعد مكتوب فيها.\n\n*تبص لك وتبتسم* إنت متأخر، وأنا طلبت لك خلاص." }, finish_reason: "stop" }] }) }));
// create one character quickly so the chat has someone
await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(240); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("Books");
  else if (step === "name") { await page.fill("#name", "Zeynab Farouk"); await page.fill("#description", "Printer, ink on her cuffs."); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, `The ${step} of Zeynab, in a sentence.`);
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click();
  else await pick({style:"Realistic",origin:"Mediterranean",age:"Thirties",hair:"Curly",hairColor:"Black",look:"Warm",trait:"Curious",voice:"Soft",background:"Neon city"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1400);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");
const profile = await page.evaluate(() => ({ shell: !!document.querySelector(".app-shell"), name: document.querySelector(".profile-name")?.textContent, cards: document.querySelectorAll(".profile-section, .sheet-editor").length }));
await page.screenshot({ path: "/downloads/profile-390-en.png", fullPage: true });
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const box = page.locator("input[placeholder='Type a message...']");
await box.fill("إنت مين؟");
await box.press("Enter");
await page.waitForTimeout(4000);
const chat = await page.evaluate(() => ({ shell: !!document.querySelector(".app-shell"), header: document.querySelector(".chat-character-name")?.textContent, status: document.querySelector(".chat-character-status")?.textContent, bubbles: document.querySelectorAll(".message-bubble").length }));
await page.screenshot({ path: "/downloads/chat-390-ar.png" });
console.log(JSON.stringify({ id, profile, chat }, null, 1));
await browser.close();
