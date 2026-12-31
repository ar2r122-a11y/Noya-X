import { chromium } from "playwright";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.goto("http://localhost:5200/settings", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(900);
const en = await page.evaluate(() => ({ label: document.querySelector(".profile-section .section-label")?.textContent, buttons: [...document.querySelectorAll(".theme-options button")].map(b => b.textContent) }));
await page.screenshot({ path: "/downloads/settings-390-en.png" });
// switch to Arabic (reload happens)
await page.click(".theme-options button:nth-child(2)");
await page.waitForTimeout(2000);
const ar = await page.evaluate(() => ({ stored: localStorage.getItem("noya-lang"), dir: document.querySelector(".app-shell")?.getAttribute("dir"), label: document.querySelector(".profile-section .section-label")?.textContent }));
await page.screenshot({ path: "/downloads/settings-390-ar.png" });
// reload keeps it
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(900);
const afterReload = await page.evaluate(() => ({ stored: localStorage.getItem("noya-lang"), dir: document.querySelector(".app-shell")?.getAttribute("dir"), label: document.querySelector(".profile-section .section-label")?.textContent }));
console.log(JSON.stringify({ en, ar, afterReload }, null, 1));
await browser.close();
