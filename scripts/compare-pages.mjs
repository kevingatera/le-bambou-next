// Screenshots every page on two builds and reports the pixels that differ, for upgrades
// that should leave the site looking the same.
// Usage: node scripts/compare-pages.mjs <before-url> <after-url> [out-dir]   (default tmp/compare-pages)
// Each page is shot at desktop and phone size with the seasonal theme off and on Christmas.
// Shots land in <out-dir>/before, <out-dir>/after, and <out-dir>/diff with changed pixels in red.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import sharp from "sharp";

const [beforeUrl, afterUrl, outDir = "tmp/compare-pages"] = process.argv.slice(2);
const routes = [
  "/", "/stay", "/stay#Rooms", "/family-cottage", "/booking", "/explore", "/about", "/contact",
  "/hotel-policies", "/gorilla-visitation-guidelines",
];
const viewports = [
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1 },
  { name: "phone", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];
const seasons = ["off", "christmas"];

for (const folder of ["before", "after", "diff"]) mkdirSync(`${outDir}/${folder}`, { recursive: true });
const browser = await chromium.launch();

async function shoot(baseUrl, route, viewport, season, path) {
  const { width, height, name, ...options } = viewport;
  const page = await browser.newPage({ viewport: { width, height }, ...options });
  // Shooting a long page with every photo loaded can take over a minute on a busy machine.
  page.setDefaultTimeout(120_000);
  const [pathname, hash] = route.split("#");
  await page.goto(`${baseUrl}${pathname}?season=${season}${hash ? `#${hash}` : ""}`, {
    waitUntil: "networkidle",
  });
  // Scroll through so lazy images load, then return to where the page opened.
  const start = await page.evaluate(() => scrollY);
  for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 600) {
    await page.evaluate((top) => scrollTo(0, top), y);
    await page.waitForTimeout(100);
  }
  await page.evaluate((top) => scrollTo(0, top), start);
  // The gallery sizes its rows from loaded photos, so the page settles only once they all have.
  // Hidden carousel slides never come into view, so they are told to load now.
  await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((image) => (image.loading = "eager")));
  await page.waitForFunction(() => [...document.images].every((image) => image.complete));
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  // An anchor is judged by where it lands, a page by its whole length.
  // Frozen CSS animations keep the twinkling Christmas lights from differing shot to shot.
  await page.screenshot({ path, fullPage: !hash, animations: "disabled" });
  await page.close();
}

const results = [];
for (const route of routes) {
  for (const viewport of viewports) {
    for (const season of seasons) {
      const file = `${route.replace(/[/#]+/g, "_").replace(/^_$/, "_home")}-${viewport.name}-${season}.png`;
      await shoot(beforeUrl, route, viewport, season, `${outDir}/before/${file}`);
      await shoot(afterUrl, route, viewport, season, `${outDir}/after/${file}`);
      const before = await sharp(`${outDir}/before/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const after = await sharp(`${outDir}/after/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (before.info.width !== after.info.width || before.info.height !== after.info.height) {
        results.push(`${file}: size ${before.info.width}x${before.info.height} -> ${after.info.width}x${after.info.height}`);
        continue;
      }
      const diff = Buffer.from(before.data);
      let changed = 0;
      for (let i = 0; i < diff.length; i += 4) {
        if (before.data.compare(after.data, i, i + 4, i, i + 4) !== 0) {
          changed++;
          diff.set([255, 0, 0, 255], i);
        }
      }
      if (changed > 0) {
        await sharp(diff, { raw: before.info }).png().toFile(`${outDir}/diff/${file}`);
        results.push(`${file}: ${changed} pixels differ`);
      }
      console.log(`${file}: ${changed} pixels differ`);
    }
  }
}

await browser.close();
console.log(results.length === 0 ? "Every shot matches." : `\nDifferences:\n${results.join("\n")}`);
