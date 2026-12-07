import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "assets", "images", "presentation");
const BASE = process.env.MAMYR_BASE || "http://localhost:8090";

const shots = [
  { name: "v1-desktop", url: `${BASE}/index.html`, width: 1440, height: 900 },
  { name: "v1-mobile", url: `${BASE}/index.html`, width: 390, height: 844 },
  { name: "v2-desktop", url: `${BASE}/variant-2/index.html`, width: 1440, height: 900 },
  { name: "v2-mobile", url: `${BASE}/variant-2/index.html`, width: 390, height: 844 },
  { name: "v3-desktop", url: `${BASE}/variant-3/index.html`, width: 1440, height: 900 },
  { name: "v3-mobile", url: `${BASE}/variant-3/index.html`, width: 390, height: 844 },
];

fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
for (const shot of shots) {
  const page = await browser.newPage({
    viewport: { width: shot.width, height: shot.height },
    deviceScaleFactor: 1,
  });
  await page.goto(shot.url, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(800);
  const file = path.join(OUT, `${shot.name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log("wrote", file);
  await page.close();
}
await browser.close();
