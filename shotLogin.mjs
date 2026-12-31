import { chromium } from "playwright";
const browser = await chromium.launch();
const shots = [];
// desktop
const d = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const p1 = await d.newPage();
await p1.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p1.waitForTimeout(800);
await p1.screenshot({ path: "/downloads/login-desktop.png" });
// error state
await p1.fill("input[type=email]", "nobody@example.com");
await p1.fill("input[type=password]", "wrongpassword");
await p1.click(".lg-btn");
await p1.waitForTimeout(1800);
await p1.screenshot({ path: "/downloads/login-desktop-error.png" });
const errText = await p1.evaluate(() => document.querySelector(".lg-error")?.textContent?.trim() ?? null);
await d.close();
// mobile
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p2 = await m.newPage();
await p2.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p2.waitForTimeout(800);
await p2.screenshot({ path: "/downloads/login-mobile.png" });
await p2.screenshot({ path: "/downloads/login-mobile-full.png", fullPage: true });
// register mode on mobile
await p2.click(".lg-tabs button:nth-child(2)");
await p2.waitForTimeout(400);
await p2.screenshot({ path: "/downloads/login-mobile-register.png" });
// arabic
await p2.click(".lg-lang");
await p2.waitForTimeout(500);
await p2.screenshot({ path: "/downloads/login-mobile-ar.png" });
const arDir = await p2.evaluate(() => document.querySelector(".lg")?.getAttribute("dir"));
const stored = await p2.evaluate(() => localStorage.getItem("noya-lang"));
// reload: language must survive
await p2.reload({ waitUntil: "networkidle" });
await p2.waitForTimeout(600);
const afterReload = await p2.evaluate(() => ({ dir: document.querySelector(".lg")?.getAttribute("dir"), lang: document.querySelector(".lg-lang")?.textContent?.trim() }));
console.log(JSON.stringify({ errText, arDir, stored, afterReload }, null, 1));
await browser.close();
