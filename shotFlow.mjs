import { chromium } from "playwright";
import fs from "fs";

const VALUES = {
  style: "Realistic", origin: "Mediterranean", age: "Thirties", hair: "Curly",
  hairColor: "Black", look: "Warm", trait: "Curious", voice: "Soft",
  background: "Neon city", interests: ["Books", "Music"],
  name: "Zeynab Farouk",
  description: "A printer with ink on her cuffs and a straight back.",
  about: "She keeps a notebook of every promise anyone made her, and reads it out loud when she is angry.",
  social: "Works nights at a print shop with two friends, Sami and Rania, and never answers her mother's calls before noon.",
  story: "Left Alexandria at nineteen with one suitcase and a broken radio.",
  opening: "You are late, and I already ordered for you.",
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const chatBodies = [];
page.on("request", (r) => { if (r.url().includes("/api/ai/chat")) chatBodies.push(r.postData() || ""); });

await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait, #name", { timeout: 30000 });

async function pick(label) {
  const card = page.locator(".cc-portrait", { hasText: label }).first();
  await card.click();
}
async function next() {
  await page.locator(".cc-foot-actions button").first().click();
  await page.waitForTimeout(250);
}
const stepOrder = ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"];
for (const step of stepOrder) {
  if (step === "interests") { for (const i of VALUES.interests) await pick(i); }
  else if (step === "name") {
    await page.fill("#name", VALUES.name);
    await page.fill("#description", VALUES.description);
  }
  else if (["about","social","story","opening"].includes(step)) { await page.fill(`#${step}`, VALUES[step]); }
  else if (step === "image") { await page.locator(".cc-image-mode", { hasText: "Generate from a description" }).click(); }
  else { await pick(VALUES[step]); }
  if (step !== "image") await next();
}
// create
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
const ready = await page.locator(".cc-first").innerText();
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1200);
const createdUrl = await page.evaluate(() => location.pathname);
const idFromUrl = decodeURIComponent(createdUrl.split("/characters/")[1] || "");

// stored aggregate
const stored = await page.evaluate(() => {
  const raw = localStorage.getItem("nova-storage");
  return raw ? JSON.parse(raw) : null;
});
const chars = (stored?.characters ?? []).map((row) => {
  try { const d = JSON.parse(row.data ?? "{}"); return { id: d.identity?.id ?? row.id, name: d.identity?.name, profile: d.profile, appearance: d.appearance, personality: d.personality, voiceProfile: d.voiceProfile, goals: d.goals }; }
  catch { return { id: row.id, raw: String(row.data).slice(0, 120) }; }
});

// send one message so the turn builds the prompt
const charId = idFromUrl;
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(charId)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const composer = page.locator("textarea, input[type=text]").last();
await composer.fill("What do you remember about me?");
await composer.press("Enter");
await page.waitForTimeout(4000);

const out = { ready, createdUrl, charId, values: VALUES, stored: chars, chatRequestCount: chatBodies.length, chatBody: chatBodies[0] ?? null };
fs.writeFileSync("/tmp/flow-result.json", JSON.stringify(out, null, 1));
await page.screenshot({ path: "/downloads/flow-chat-en.png" });
console.log(JSON.stringify({ ready, charId, chatRequestCount: chatBodies.length, profile: chars[0]?.profile, appearance: chars[0]?.appearance }, null, 1));
await browser.close();
