import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب." }, finish_reason: "stop" }] }) }));
await p.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForSelector(".cc-portrait");
const pick = async (l) => p.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await p.locator(".cc-foot-actions button").first().click(); await p.waitForTimeout(200); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("كتب");
  else if (step === "name") { await p.fill("#name", "زينب فاروق"); await p.fill("#description", "طابعة."); }
  else if (["about","social","story","opening"].includes(step)) await p.fill(`#${step}`, "بتكتب في نوتة كل وعد اتوعدت بيه.");
  else if (step === "image") await p.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click();
  else await pick({style:"واقعي",origin:"متوسطي",age:"التلاتينات",hair:"كيرلي",hairColor:"أسود",look:"دافي",trait:"فضولي",voice:"هادي",background:"مدينة نيون"}[step]);
  if (step !== "image") await next();
}
await p.locator(".cc-foot-actions button").first().click();
await p.waitForSelector(".cc-first", { timeout: 60000 });
await p.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await p.waitForTimeout(800);
const grab = async (path, tag) => {
  await p.goto(`http://localhost:5200${path}`, { waitUntil: "networkidle", timeout: 60000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `/downloads/tr-${tag}.png`, fullPage: true });
  return await p.evaluate(() => document.querySelector(".st, .wd")?.innerText.replace(/\s+/g, " ").slice(0, 700) ?? "");
};
console.log("STORY-AR :: " + await grab("/story?lang=ar", "story-ar"));
console.log("WORLD-AR :: " + await grab("/world?lang=ar", "world-ar"));
console.log("STORY-EN :: " + await grab("/story?lang=en", "story-en"));
console.log("WORLD-EN :: " + await grab("/world?lang=en", "world-en"));
console.log("STORY-AR2 :: " + await grab("/story?lang=ar", "story-ar2"));
await b.close();
