import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب." }, finish_reason: "stop" }] }) }));
await p.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForSelector(".cc-portrait");
const pick = async (l) => p.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await p.locator(".cc-foot-actions button").first().click(); await p.waitForTimeout(180); };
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
await p.goto("http://localhost:5200/settings?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(1200);
await p.screenshot({ path: "/downloads/settings-account-390-ar.png" });
// scroll to the account panel
await p.evaluate(() => { const e = document.querySelector(".section-label"); if (e) e.scrollIntoView({ block: "start" }); });
await p.waitForTimeout(600);
await p.screenshot({ path: "/downloads/settings-account2-390-ar.png" });
await p.evaluate(() => window.scrollBy(0, 700));
await p.waitForTimeout(400);
await p.screenshot({ path: "/downloads/settings-account3-390-ar.png" });
const words = await p.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 600));
console.log(words);
await b.close();
