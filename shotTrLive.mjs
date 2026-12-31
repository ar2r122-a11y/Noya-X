import { chromium } from "playwright";
const BASE = "https://nova-x-ai.ar2r122.workers.dev";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب." }, finish_reason: "stop" }] }) }));
await p.goto(`${BASE}/characters/create?lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await p.waitForSelector(".cc-portrait");
const pick = async (l) => p.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await p.locator(".cc-foot-actions button").first().click(); await p.waitForTimeout(200); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("كتب");
  else if (step === "name") { await p.fill("#name", "Zeynab Farouk"); await p.fill("#description", "She keeps a notebook of every promise anyone made her."); }
  else if (["about","social","story","opening"].includes(step)) await p.fill(`#${step}`, "She keeps a notebook of every promise anyone made her.");
  else if (step === "image") await p.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click();
  else await pick({style:"واقعي",origin:"متوسطي",age:"التلاتينات",hair:"كيرلي",hairColor:"أسود",look:"دافي",trait:"فضولي",voice:"هادي",background:"مدينة نيون"}[step]);
  if (step !== "image") await next();
}
await p.locator(".cc-foot-actions button").first().click();
await p.waitForSelector(".cc-first", { timeout: 60000 });
await p.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await p.waitForTimeout(800);

// a place someone typed in English, to prove the translation path end to end
await p.goto(`${BASE}/world?lang=en`, { waitUntil: "networkidle" });
await p.waitForTimeout(1200);
const addPlace = p.locator(".wd-add-place input").first();
await addPlace.fill("The print shop on the corner");
await p.locator(".wd-add-place button").click();
await p.waitForTimeout(900);

const grab = async (path, tag) => {
  await p.goto(`${BASE}${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `/downloads/live-tr-${tag}.png`, fullPage: true });
  return await p.evaluate(() => document.querySelector(".st, .wd")?.innerText.replace(/\s+/g, " ").slice(0, 800) ?? "");
};
console.log("STORY-EN :: " + await grab("/story?lang=en", "story-en"));
console.log("STORY-AR :: " + await grab("/story?lang=ar", "story-ar"));
console.log("WORLD-AR :: " + await grab("/world?lang=ar", "world-ar"));
console.log("STORY-EN2 :: " + await grab("/story?lang=en", "story-en2"));
console.log("WORLD-EN :: " + await grab("/world?lang=en", "world-en"));
console.log("WORLD-AR2 :: " + await grab("/world?lang=ar", "world-ar2"));
await b.close();
