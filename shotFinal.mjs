import { chromium } from "playwright";
const V = { style: "واقعي", origin: "متوسطي", age: "التلاتينات", hair: "كيرلي", hairColor: "أسود", look: "دافي", trait: "فضولي", voice: "هادي", background: "مدينة نيون" };
const TEXT = { name: "زينب فاروق", description: "طابعة، حبر على أكمامها.", about: "بتكتب في نوتة كل وعد اتوعدت بيه.", social: "بتشتغل بالليل في مطبعة.", story: "سابت الإسكندرية وهي عندها تسعتاشر سنة.", opening: "إنت متأخر، وأنا طلبت لك خلاص." };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();

// the create flow in Arabic, step 1 and the last step, checking the panel no longer covers a card
await page.goto("http://localhost:5200/characters/create?lang=ar", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForSelector(".cc-portrait");
const step1 = await page.evaluate(() => {
  const panel = document.querySelector(".cc-preview")?.getBoundingClientRect();
  const cards = [...document.querySelectorAll(".cc-portrait")].map((c) => c.getBoundingClientRect());
  const overlap = cards.filter((c) => panel && c.bottom > panel.top && c.top < panel.bottom).length;
  return { panelTop: Math.round(panel?.top ?? 0), cardsOverlappingPanel: overlap, position: getComputedStyle(document.querySelector(".cc-preview")).position };
});
await page.screenshot({ path: "/downloads/final-create-ar.png", fullPage: true });
const pick = async (l) => page.locator(".cc-portrait", { hasText: l }).first().click();
const next = async () => { await page.locator(".cc-foot-actions button").first().click(); await page.waitForTimeout(260); };
for (const step of ["style","origin","age","hair","hairColor","look","trait","voice","background","interests","name","about","social","story","opening","image"]) {
  if (step === "interests") { await pick("كتب"); await pick("مزيكا"); }
  else if (step === "name") { await page.fill("#name", TEXT.name); await page.fill("#description", TEXT.description); }
  else if (["about","social","story","opening"].includes(step)) { await page.fill(`#${step}`, TEXT[step]); }
  else if (step === "image") { await page.locator(".cc-image-mode", { hasText: "ارسمها من وصف" }).click(); }
  else { await pick(V[step]); }
  if (step !== "image") await next();
}
await page.locator(".cc-foot-actions button").first().click();
await page.waitForSelector(".cc-first", { timeout: 60000 });
await page.locator(".cc-first-actions button", { hasText: "شوف البروفايل" }).click();
await page.waitForTimeout(1400);
const id = decodeURIComponent(page.url().split("/characters/")[1] || "");

// profile in Arabic: digits
await page.goto(`http://localhost:5200/characters/${encodeURIComponent(id)}?lang=ar`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1000);
const profile = await page.evaluate(() => ({
  meta: [...document.querySelectorAll(".meta-chip")].map((m) => m.textContent),
  shellSearch: document.querySelector(".top-navbar-search input")?.placeholder,
  sidebar: [...document.querySelectorAll(".sidebar-label")].map((s) => s.textContent),
  dir: document.querySelector(".app-shell")?.getAttribute("dir"),
}));
await page.screenshot({ path: "/downloads/final-profile-ar.png" });

// chat in Arabic
await page.route("**/api/ai/chat", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ model: "stub", choices: [{ message: { role: "assistant", content: "أهلاً بيك. اقعد، أنا عملت الشاي." }, finish_reason: "stop" }] }) }));
await page.goto(`http://localhost:5200/chat?characterId=${encodeURIComponent(id)}`, { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(1500);
const composer = page.locator("input[placeholder]").last();
const chatFacts = await page.evaluate(() => ({
  status: document.querySelector(".chat-character-status")?.textContent,
  placeholder: [...document.querySelectorAll("input")].map((i) => i.placeholder).filter(Boolean),
  nameLines: (() => { const e = document.querySelector(".chat-character-name"); if (!e) return null; const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width) }; })(),
  searchPh: document.querySelector(".top-navbar-search input")?.placeholder,
}));
await page.screenshot({ path: "/downloads/final-chat-ar.png" });
console.log(JSON.stringify({ step1, profile, chatFacts }, null, 1));
await browser.close();
