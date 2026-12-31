import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const bodies = [];
page.on("request", (r) => { if (r.url().includes("/api/ai/chat")) bodies.push(r.postData() || ""); });
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب. النوتة معايا." }, finish_reason: "stop" }] }) }));
await page.goto("http://localhost:5200/characters/create", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(230); };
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
await page.locator(".cc-first-actions button", { hasText: "View profile" }).click();
await page.waitForTimeout(1200);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

// chat in Arabic: composer fit + language note in the payload
await page.evaluate(() => localStorage.setItem("noya-lang", "ar"));
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}&lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1800);
const fit = await page.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width) }; };
  return { vw: innerWidth, area: r(".chat-input-area"), bar: r(".chat-input-bar"), send: r(".send-btn") };
});
const box = page.locator("input[placeholder='اكتب رسالة...']");
await box.fill("إنت مين؟");
await box.press("Enter");
await page.waitForTimeout(3500);
await page.screenshot({ path: "/downloads/chat-390-ar.png" });
const payload = bodies[0] ? JSON.parse(bodies[0]) : null;
const systemHasLanguage = payload ? payload.messages.some((m) => m.role === "system" && /Arabic/.test(m.content)) : null;

// profile in Arabic: duplicates gone
await page.goto(`http://localhost:5200/characters/${encodeURIComponent(id)}?lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1200);
const profile = await page.evaluate(() => ({
  tags: [...document.querySelectorAll(".profile-tags .tag")].map((t) => t.textContent),
  traitChips: [...document.querySelectorAll(".trait-chip")].map((t) => t.textContent),
  descriptions: [...document.querySelectorAll(".profile-description, .section-text")].map((t) => t.textContent?.slice(0, 40)),
  backBox: (() => { const b = document.querySelector(".profile-hero-actions .secondary")?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right) } : null; })(),
  heartBox: (() => { const b = document.querySelector(".profile-hero-actions .icon-btn")?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right) } : null; })(),
  startChat: (() => { const b = document.querySelector(".profile-hero-actions .primary")?.getBoundingClientRect(); return b ? { l: Math.round(b.left), r: Math.round(b.right) } : null; })(),
}));
await page.screenshot({ path: "/downloads/profile-390-ar.png" });
console.log(JSON.stringify({ id, fit, systemHasLanguage, profile }, null, 1));
await browser.close();
