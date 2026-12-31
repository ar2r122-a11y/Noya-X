import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.route("**/api/ai/chat", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أنا زينب." }, finish_reason: "stop" }] }) }));
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(220); };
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

// read every Arabic screen and list the Latin words left in them
const pages = [
  ["/home?lang=ar", "home"],
  ["/characters?lang=ar", "characters"],
  ["/discover?lang=ar", "discover"],
  [`/characters/${encodeURIComponent(id)}?lang=ar`, "profile"],
  [`/chat?characterId=${encodeURIComponent(id)}&lang=ar`, "chat"],
  ["/settings?lang=ar", "settings"],
  ["/chats?lang=ar", "chats"],
  ["/favorites?lang=ar", "favorites"],
  ["/gallery?lang=ar", "gallery"],
  ["/world?lang=ar", "world"],
  ["/story?lang=ar", "story"],
];
const report = {};
for (const [url, name] of pages) {
  await page.goto(`http://localhost:5200${url}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(900);
  const words = await page.evaluate(() => {
    const text = document.body.innerText;
    const ICONS = new Set(["explore","chat","bubble","groups","stories","star","photo","library","public","add","circle","right","menu","person","settings","notifications","search","auto","awesome","Noya","NOVA","chevron","left","expand","more","send","mic","palette","volume","up","content","copy","refresh","delete","close","tune","favorite","border","error","check","translate","English","Online","Chats","Characters","Story","Gallery","World","Settings","Account","Favorites","Discover"]);
    const latin = [...new Set((text.match(/[A-Za-z][A-Za-z'’-]{2,}/g) || []))].filter((w) => !ICONS.has(w));
    return { latin, sample: text.replace(/\s+/g, " ").slice(0, 220) };
  });
  report[name] = words;
  await page.screenshot({ path: `/downloads/ar-${name}.png`, fullPage: false });
}
console.log(JSON.stringify(report, null, 1));
await browser.close();
