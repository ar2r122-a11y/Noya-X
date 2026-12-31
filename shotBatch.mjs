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
await p.waitForTimeout(1000);
const id = decodeURIComponent(p.url().split("/characters/")[1] || "");

const shots = [["/chats?lang=ar","chats2"],["/favorites?lang=ar","favorites2"],["/gallery?lang=ar","gallery-390-ar"],["/story?lang=ar","story-390-ar"],["/world?lang=ar","world-390-ar"]];
const out = {};
for (const [u, n] of shots) {
  await p.goto(`http://localhost:5200${u}`, { waitUntil: "networkidle", timeout: 60000 });
  await p.waitForTimeout(1100);
  await p.screenshot({ path: `/downloads/${n}.png` });
  const m = await p.evaluate(() => {
    const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width)]; };
    return { menu: box(".mobile-menu-btn"), nav: box(".top-navbar"), avatar: box(".top-navbar-avatar"), search: box(".search-container"), grid: box(".character-grid"), empty: box(".empty-state, .gallery-empty, .st-empty, .wd-empty"), hScroll: document.documentElement.scrollWidth > window.innerWidth + 1 };
  });
  out[n] = m;
}
console.log(JSON.stringify(out, null, 1));
await b.close();
