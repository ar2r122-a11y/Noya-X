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
await p.goto("http://localhost:5200/chats?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(900);
const out = await p.evaluate(() => {
  const sel = [".top-navbar", ".mobile-menu-btn", ".top-navbar-search", ".top-navbar-actions", ".top-navbar-avatar", ".top-navbar-btn", ".notif-bell", ".top-navbar-avatar-letter"];
  return sel.map((s) => {
    const e = document.querySelector(s);
    if (!e) return { s, missing: true };
    const r = e.getBoundingClientRect();
    const cs = getComputedStyle(e);
    return { s, l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), w: Math.round(r.width), bg: cs.backgroundImage.slice(0, 60), bgc: cs.backgroundColor };
  });
});
console.log(JSON.stringify(out, null, 1));
await b.close();
