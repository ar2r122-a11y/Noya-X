import { chromium } from "playwright";
const browser = await chromium.launch();
const out = [];
for (const lang of ["en", "ar"]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(`http://localhost:5199/design?lang=${lang}`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForSelector(".hd-card");
  await page.click(`button[aria-label="${lang === "ar" ? "القائمة" : "Menu"}"]`);
  await page.waitForSelector(".hd-drawer");
  await page.waitForTimeout(500);
  const geo = await page.evaluate(() => {
    const r = (sel) => { const el = document.querySelector(sel); if (!el) return null; const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
    const item = document.querySelector(".hd-item");
    const icon = item.querySelector(".material-symbols-outlined");
    const label = item.querySelectorAll("span")[1];
    const b = (el) => { const x = el.getBoundingClientRect(); return [Math.round(x.left), Math.round(x.right)]; };
    const badge = document.querySelector(".hd-badge");
    return {
      dir: document.querySelector(".hd").getAttribute("dir"),
      drawer: r(".hd-drawer"),
      icon: b(icon),
      label: b(label),
      title: r(".hd-group-title"),
      badge: badge ? b(badge) : null,
      cta: document.querySelector(".hd-cta .material-symbols-outlined").textContent,
      newIcon: b(document.querySelector(".hd-new .material-symbols-outlined")),
    };
  });
  await page.screenshot({ path: `/downloads/design-drawer-${lang}.png` });
  out.push({ lang, ...geo });
  await context.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
