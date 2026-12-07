import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto("http://localhost:8090/variant-3/index.html", { waitUntil: "networkidle" });
console.log("v3", {
  sidebar: await page.locator("[data-home-sidebar] a").count(),
  finder: await page.locator("[data-quick-finder]").count(),
  mapMarkers: await page.locator("#kz-map .kz-marker").count(),
  products: await page.locator("[data-home-products] > *").count(),
});

await page.goto("http://localhost:8090/variant-2/index.html", { waitUntil: "networkidle" });
console.log("v2", {
  mapMarkers: await page.locator("#kz-map .kz-marker").count(),
  cats: await page.locator("[data-home-categories] > *").count(),
  catalogNav: await page.locator("text=Каталог").count(),
});

await page.goto("http://localhost:8090/variant-3/category.html?id=stone-wool", {
  waitUntil: "networkidle",
});
console.log("v3 category", {
  viewList: await page.locator("[data-view=list]").count(),
  compareBtns: await page.locator("[data-compare-id]").count(),
});

await browser.close();
