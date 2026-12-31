import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "رد أول من الشخصية." }, finish_reason: "stop" }] }) }));

await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(250); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("Books");
  else if (step === "name") { await page.fill("#name", "Test Persist"); await page.fill("#description", "d"); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, `text for ${step}`);
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click();
  else await pick({style:"Realistic",origin:"Mediterranean",age:"Thirties",hair:"Curly",hairColor:"Black",look:"Warm",trait:"Curious",voice:"Soft",background:"Neon city"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1200);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const box = page.locator("input[placeholder='Type a message...']");
await box.fill("رسالة اختبار أولى");
await box.press("Enter");
await page.waitForTimeout(5000);
const before = await page.evaluate(() => [...document.querySelectorAll(".message-text")].map((e) => e.textContent.trim()).filter(Boolean));
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(3000);
const after = await page.evaluate(() => [...document.querySelectorAll(".message-text")].map((e) => e.textContent.trim()).filter(Boolean));
const store = await page.evaluate(() => {
  const keys = Object.keys(localStorage);
  const conv = keys.filter((k) => /conv|chat|message/i.test(k)).map((k) => [k, (localStorage.getItem(k) || "").length]);
  return { keys, conv };
});
await page.screenshot({ path: "/downloads/persist-after-reload.png" });
console.log(JSON.stringify({ id, before, after, store }, null, 1));
await browser.close();
