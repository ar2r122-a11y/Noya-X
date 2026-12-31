import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const bodies = [];
page.on("request", (r) => { if (r.url().includes("/api/ai/chat")) bodies.push(r.postData() || ""); });
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب. النوتة معايا." }, finish_reason: "stop" }] }) }));
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(220); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("كتب");
  else if (step === "name") { await page.fill("#name", "زينب فاروق"); await page.fill("#description", "طابعة، حبر على أكمامها."); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, "بتكتب في نوتة كل وعد اتوعدت بيه.");
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click();
  else await pick({style:"واقعي",origin:"متوسطي",age:"التلاتينات",hair:"كيرلي",hairColor:"أسود",look:"دافي",trait:"فضولي",voice:"هادي",background:"مدينة نيون"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await page.waitForTimeout(1300);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

const chat = await (async () => {
  await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}&lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1800);
  const box = page.locator("input[placeholder='اكتب رسالة...']");
  await box.fill("إنت مين؟");
  await box.press("Enter");
  await page.waitForTimeout(3500);
  await page.screenshot({ path: "/downloads/chat-390-ar.png" });
  return page.evaluate(() => ({
    bubbles: [...document.querySelectorAll(".message-text")].map((b) => b.textContent.slice(0, 40)),
    visibleInstruction: document.body.innerText.includes("The app this person is using"),
  }));
})();

const settings = await (async () => {
  await page.goto("http://localhost:5200/settings?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "/downloads/settings-390-ar.png" });
  return page.evaluate(() => ({
    labels: [...document.querySelectorAll(".section-label")].map((s) => s.textContent).slice(0, 4),
    themes: [...document.querySelectorAll(".theme-option strong")].map((t) => t.textContent),
    titleTop: Math.round(document.querySelector(".profile-name")?.getBoundingClientRect().top ?? 0),
    english: /Appearance|Palette|Aurora|Privacy|Notifications/.test(document.body.innerText),
  }));
})();

const chars = await (async () => {
  await page.goto("http://localhost:5200/characters?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "/downloads/characters-390-ar.png" });
  return page.evaluate(() => {
    const card = document.querySelector(".character-card")?.getBoundingClientRect();
    return {
      cardLeft: Math.round(card?.left ?? 0),
      cardRight: Math.round(card?.right ?? 0),
      vw: innerWidth,
      chatBtn: document.querySelector(".card-chat-btn")?.textContent,
      back: document.querySelector(".navbar .secondary")?.textContent,
      description: document.querySelector(".card-description")?.textContent?.slice(0, 40),
    };
  });
})();

const disc = await (async () => {
  await page.goto("http://localhost:5200/discover?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "/downloads/discover-390-ar.png" });
  return page.evaluate(() => ({ count: document.querySelector(".section-count")?.textContent, title: document.querySelector(".discover-title")?.textContent }));
})();

console.log(JSON.stringify({ chat, settings, chars, disc }, null, 1));
await browser.close();
