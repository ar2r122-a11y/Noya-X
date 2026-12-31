import { chromium } from "playwright";

const VALUES = {
  style: "Realistic", origin: "Mediterranean", age: "Thirties", hair: "Curly",
  hairColor: "Black", look: "Warm", trait: "Curious", voice: "Soft",
  background: "Neon city", interests: ["Books", "Music"],
  name: "زينب فاروق",
  description: "طابعة، حبر على أكمامها، وظهرها مشدود.",
  about: "بتكتب في نوتة كل وعد اتوعدت بيه، وبتقراه بصوت عالي لما تزعل.",
  social: "بتشتغل بالليل في مطبعة مع صاحبتها رانيا، ومبتردش على مامتها قبل الضهر.",
  story: "سابت الإسكندرية وهي عندها تسعتاشر سنة، شنطة واحدة وراديو مكسور.",
  opening: "إنت متأخر، وأنا طلبت لك خلاص.",
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait, #name");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(260); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") { for (const i of VALUES.interests) await pick(i); }
  else if (step === "name") { await page.fill("#name", VALUES.name); await page.fill("#description", VALUES.description); }
  else if (["about","social","story","opening"].includes(step)) { await page.fill(`#${step}`, VALUES[step]); }
  else if (step === "image") { await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click(); }
  else { await pick(VALUES[step]); }
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1500);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

// profile in Arabic
await page.goto(`http://localhost:5200/characters/${encodeURIComponent(id)}?lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
const profileFacts = await page.evaluate(() => ({
  name: document.querySelector(".profile-name")?.textContent,
  titleCount: document.querySelectorAll(".profile-title").length,
  meta: [...document.querySelectorAll(".meta-chip")].map((m) => m.textContent),
  tags: [...document.querySelectorAll(".profile-tags .tag")].map((m) => m.textContent),
  dir: document.querySelector(".profile-page")?.getAttribute("dir"),
}));
const box = await page.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; };
  return { actions: r(".profile-hero-actions"), avatar: r(".profile-avatar-large"), hero: r(".profile-hero") };
});
await page.screenshot({ path: "/downloads/fix-profile-ar.png", fullPage: false });

// chat: stub the model so the bubble direction is visible with a real Arabic reply
await page.route("**/api/ai/chat", (route) =>
  route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "بصّي، أنا زينب. النوتة معايا، وكل وعد مكتوب فيها.\n\n*تبص لك وتبتسم* إنت متأخر، وأنا طلبت لك خلاص." }, finish_reason: "stop" }] }),
  })
);
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const composer = page.locator("input[placeholder='Type a message...']");
await composer.fill("إنت مين؟");
await composer.press("Enter");
await page.waitForTimeout(4000);
const bubble = await page.evaluate(() => {
  const texts = [...document.querySelectorAll(".message-text")].map((e) => ({ dir: e.getAttribute("dir"), text: e.textContent.slice(0, 40), align: getComputedStyle(e).textAlign }));
  return texts;
});
await page.screenshot({ path: "/downloads/fix-chat-ar.png" });
console.log(JSON.stringify({ id, profileFacts, box, bubble }, null, 1));
await browser.close();
