import { chromium } from "playwright";
import fs from "fs";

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
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: "ar-EG" });
const page = await ctx.newPage();
const chatBodies = [];
page.on("request", (r) => { if (r.url().includes("/api/ai/chat")) chatBodies.push(r.postData() || ""); });

await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait, #name", { timeout: 30000 });
const pick = async (label) => page.locator(".cc-portrait", { hasText: label }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(250); };

for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") { for (const i of VALUES.interests) await pick(i); }
  else if (step === "name") { await page.fill("#name", VALUES.name); await page.fill("#description", VALUES.description); }
  else if (["about","social","story","opening"].includes(step)) { await page.fill(`#${step}`, VALUES[step]); }
  else if (step === "image") { await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click(); }
  else { await pick(VALUES[step]); }
  if (step !== "image") await next();
}
await page.screenshot({ path: "/downloads/flow-form-ar-filled.png" });
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
const ready = await page.locator(".cc-first").innerText();
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1500);
const profileUrl = await page.evaluate(() => location.pathname);
const charId = decodeURIComponent(profileUrl.split("/characters/")[1] || "");
const profileText = await page.locator("body").innerText();
await page.screenshot({ path: "/downloads/flow-profile-ar.png" });

const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("nova-storage") || "{}"));
const row = (stored.characters ?? []).map((r) => { try { return JSON.parse(r.data); } catch { return null; } }).find((d) => d && d.identity?.id?.value === charId);

await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(charId)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const composer = page.locator("textarea, input[type=text]").last();
await composer.fill("إنت فاكرة إيه عني؟");
await composer.press("Enter");
await page.waitForTimeout(4000);
await page.screenshot({ path: "/downloads/flow-chat-ar.png" });

fs.writeFileSync("/tmp/flow-result-ar.json", JSON.stringify({
  ready, charId, values: VALUES, profile: row?.profile, appearance: row?.appearance, personality: row?.personality,
  voiceProfile: row?.voiceProfile, goals: row?.goals, chatRequestCount: chatBodies.length, chatBody: chatBodies[0] ?? null,
  profileText,
}, null, 1));
console.log(JSON.stringify({ ready, charId, profile: row?.profile, chatRequestCount: chatBodies.length }, null, 1));
await browser.close();
