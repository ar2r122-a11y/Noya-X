import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await c.newPage();
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب." }, finish_reason: "stop" }] }) }));
// seed: make one character so the pages have content
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(200); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") await pick("كتب");
  else if (step === "name") { await page.fill("#name", "زينب فاروق"); await page.fill("#description", "طابعة."); }
  else if (["about","social","story","opening"].includes(step)) await page.fill(`#${step}`, "بتكتب في نوتة كل وعد اتوعدت بيه.");
  else if (step === "image") await page.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click();
  else await pick({style:"واقعي",origin:"متوسطي",age:"التلاتينات",hair:"كيرلي",hairColor:"أسود",look:"دافي",trait:"فضولي",voice:"هادي",background:"مدينة نيون"}[step]);
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await page.waitForTimeout(1200);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");
const out = {};
for (const [url, name] of [["/chats?lang=ar","chats"],["/favorites?lang=ar","favorites"]]) {
  await page.goto(`http://localhost:5200${url}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `/downloads/${name}-390-ar.png` });
  out[name] = (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 400);
}
console.log(JSON.stringify(out, null, 1));
await b.close();
