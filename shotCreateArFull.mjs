import { chromium } from "playwright";
const V = { style: "واقعي", origin: "متوسطي", age: "التلاتينات", hair: "كيرلي", hairColor: "أسود", look: "دافي", trait: "فضولي", voice: "هادي", background: "مدينة نيون" };
const TEXT = {
  name: "زينب فاروق",
  description: "طابعة، حبر على أكمامها، وظهرها مشدود.",
  about: "بتكتب في نوتة كل وعد اتوعدت بيه، وبتقراه بصوت عالي لما تزعل.",
  social: "بتشتغل بالليل في مطبعة مع صاحبتها رانيا.",
  story: "سابت الإسكندرية وهي عندها تسعتاشر سنة، شنطة واحدة وراديو مكسور.",
  opening: "إنت متأخر، وأنا طلبت لك خلاص.",
};
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(280); };
const seen = [];
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") { await pick("كتب"); await pick("مزيكا"); }
  else if (step === "name") { await page.fill("#name", TEXT.name); await page.fill("#description", TEXT.description); }
  else if (["about","social","story","opening"].includes(step)) { await page.fill(`#${step}`, TEXT[step]); }
  else if (step === "image") { await page.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click(); }
  else { await pick(V[step]); }
  seen.push(await page.evaluate(() => ({ h1: document.querySelector(".cc-head h1")?.textContent, dot: document.querySelector(".cc-step-dot")?.textContent?.trim(), tag: document.querySelector(".cc-preview-tag")?.textContent })));
  if (step === "name") await page.screenshot({ path: "/downloads/create-ar-name.png" });
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
const ready = await page.locator(".cc-first").innerText();
await page.screenshot({ path: "/downloads/create-ar-ready.png" });
await page.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await page.waitForTimeout(1400);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");
const stored = await page.evaluate(() => {
  const raw = JSON.parse(localStorage.getItem("nova-storage") || "{}");
  return (raw.characters || []).map((r) => { try { return JSON.parse(r.data); } catch { return null; } }).filter(Boolean).pop();
});
console.log(JSON.stringify({ seen, ready, id, profile: stored?.profile, goals: stored?.goals, appearance: stored?.appearance, voice: stored?.voiceProfile }, null, 1));
await browser.close();
