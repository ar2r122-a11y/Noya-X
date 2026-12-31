import { chromium } from "playwright";
const browser = await chromium.launch();
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const p = await m.newPage();
await p.goto("http://localhost:5200/login", { waitUntil: "networkidle", timeout: 60000 });
await p.waitForTimeout(700);
const geo = await p.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; };
  const brand = r(".lg-brand");
  const faces = [...document.querySelectorAll(".lg-face")].map((f) => { const b = f.getBoundingClientRect(); return { top: Math.round(b.top), left: Math.round(b.left), right: Math.round(b.right) }; });
  const overlap = faces.some((f) => brand && f.top < brand.bottom && f.right > brand.left && f.left < brand.right);
  return { brand, firstFace: faces[0], overlap, legalBottom: Math.round(document.querySelector(".lg-legal").getBoundingClientRect().bottom), viewport: innerHeight };
});
await p.screenshot({ path: "/downloads/login-mobile.png" });
await p.click(".lg-lang");
await p.waitForTimeout(500);
const geoAr = await p.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }; };
  const brand = r(".lg-brand");
  const faces = [...document.querySelectorAll(".lg-face")].map((f) => { const b = f.getBoundingClientRect(); return { top: Math.round(b.top), left: Math.round(b.left), right: Math.round(b.right) }; });
  return { brand, overlap: faces.some((f) => brand && f.top < brand.bottom && f.right > brand.left && f.left < brand.right), legalBottom: Math.round(document.querySelector(".lg-legal").getBoundingClientRect().bottom), viewport: innerHeight };
});
await p.screenshot({ path: "/downloads/login-mobile-ar.png" });
console.log(JSON.stringify({ geo, geoAr }, null, 1));
await browser.close();
