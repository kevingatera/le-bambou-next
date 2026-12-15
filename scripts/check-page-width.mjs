// Fails when any page is wider than the screen, so phones can't scroll it sideways.
// Usage: node scripts/check-page-width.mjs [base-url]   (default http://localhost:3000)
// Every src/app/**/page.tsx is checked at phone, tablet and desktop widths, once with
// images loaded and once with them blocked: lazy images that haven't loaded yet have
// caused overflow that a loaded page hides.
import { readdirSync } from "node:fs";
import { chromium } from "playwright";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const widths = [360, 390, 768, 820, 1024, 1440];

const routes = readdirSync("src/app", { recursive: true })
  .filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
  .map((file) => "/" + file.replace(/\/?page\.tsx$/, ""))
  .filter((route) => !route.includes("["))
  .sort();

const browser = await chromium.launch();
const failures = [];

for (const blockImages of [false, true]) {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    if (blockImages) {
      await page.route("**/*", (route) =>
        route.request().resourceType() === "image" ? route.abort() : route.continue(),
      );
    }
    for (const route of routes) {
      const response = await page.goto(baseUrl + route, { waitUntil: "load" });
      const result = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        textLength: document.body.innerText.length,
        overflowing: [...document.querySelectorAll("body *")]
          .filter((element) => element.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 3)
          .map((element) => `<${element.tagName.toLowerCase()} class="${element.getAttribute("class") ?? ""}">`),
      }));
      const label = `${route} at ${width}px${blockImages ? " (images blocked)" : ""}`;
      // A page that failed to render is narrow too, so a blank page must not pass.
      if (!response?.ok() || result.textLength < 200) {
        failures.push(`${label}: page did not render (status ${response?.status()})`);
      } else if (result.scrollWidth > width) {
        failures.push(`${label}: ${result.scrollWidth}px wide. Widest: ${result.overflowing.join(" ")}`);
      }
    }
    await page.close();
  }
}

await browser.close();
console.log(`Checked ${routes.length} pages at ${widths.join(", ")}px, with and without images.`);
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
