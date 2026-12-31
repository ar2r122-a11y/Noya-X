import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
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
await page.waitForTimeout(1300);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");
await page.goto(`http://localhost:5200/characters/${encodeURIComponent(id)}?lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1000);
const info = await page.evaluate(() => {
  const box = document.querySelector(".profile-hero-actions");
  const cs = getComputedStyle(box);
  const kids = [...box.children].map((k) => { const b = k.getBoundingClientRect(); return { cls: k.className.slice(0, 24), l: Math.round(b.left), r: Math.round(b.right) }; });
  return { dir: document.querySelector(".profile-page")?.getAttribute("dir"), computedDir: cs.direction, flex: cs.flexDirection, justify: cs.justifyContent, kids };
});
console.log(JSON.stringify(info, null, 1));
await page.screenshot({ path: "/downloads/profile-390-ar.png" });
await browser.close();
