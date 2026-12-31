import { chromium } from "playwright";
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await c.newPage();
await p.route("**/api/auth/me", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", email: "nova.review.test@ar2r122.workers.dev", displayName: "أحمد" } }) }));
await p.route("**/api/account/**", (r) => {
  const u = r.request().url();
  if (u.includes("sessions")) return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ sessions: [{ createdAt: Date.now(), current: true }, { createdAt: Date.now() - 86400000, current: false }] }) });
  return r.fulfill({ status: 200, contentType: "application/json", body: "{}" });
});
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
const info = await p.evaluate(() => {
  const labels = [...document.querySelectorAll(".section-label")].map((e) => e.textContent.trim());
  const target = [...document.querySelectorAll(".section-label")].find((e) => /البروفايل|Profile/.test(e.textContent));
  if (!target) return { labels, scrolled: false };
  // find the nearest scrollable ancestor
  let n = target.parentElement;
  let scroller = null;
  while (n) { const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 10) { scroller = n; break; } n = n.parentElement; }
  const box = target.getBoundingClientRect();
  if (scroller) { scroller.scrollTop += box.top - 80; }
  else window.scrollTo(0, window.scrollY + box.top - 80);
  return { labels, scrolled: !!scroller, top: Math.round(box.top) };
});
await p.waitForTimeout(700);
await p.screenshot({ path: "/downloads/account-390-ar.png" });
await p.evaluate(() => { const el = [...document.querySelectorAll(".section-label")].find((e) => /الأجهزة|Devices/.test(e.textContent)); if (el) el.scrollIntoView({ block: "start" }); });
await p.waitForTimeout(600);
await p.screenshot({ path: "/downloads/account2-390-ar.png" });
console.log(JSON.stringify(info));
await b.close();
