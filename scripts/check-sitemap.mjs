// Fails when the sitemap would mislead search engines: an address that isn't a full
// https URL on the live domain, an address that doesn't open, or a page left out.
// Usage: node scripts/check-sitemap.mjs [base-url]   (default http://localhost:3000)
// The live domain comes from the Sitemap line in public/robots.txt, and the page list
// from src/app/**/page.tsx, so neither needs updating here when pages change.
import { readdirSync, readFileSync } from "node:fs";

const baseUrl = process.argv[2] ?? "http://localhost:3000";

const sitemapLine = readFileSync("public/robots.txt", "utf8").match(/^Sitemap:\s*(\S+)/m);
if (!sitemapLine) throw new Error("public/robots.txt has no Sitemap line");
const origin = new URL(sitemapLine[1]).origin;

const routes = readdirSync("src/app", { recursive: true })
  .filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
  .map((file) => "/" + file.replace(/\/?page\.tsx$/, ""))
  .filter((route) => !route.includes("["));

const response = await fetch(`${baseUrl}/sitemap.xml`);
if (!response.ok) throw new Error(`/sitemap.xml returned ${response.status}`);
const locations = [...(await response.text()).matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);

const failures = [];
const listedPaths = new Set();

for (const location of locations) {
  if (!location.startsWith(`${origin}/`) && location !== origin) {
    failures.push(`${location}: not a full address on ${origin}`);
    continue;
  }
  const url = new URL(location);
  if (url.hash) failures.push(`${location}: search engines ignore the part after #`);
  const path = url.pathname === "/" ? "/" : url.pathname.replace(/\/$/, "");
  listedPaths.add(path);
  const page = await fetch(baseUrl + path, { redirect: "manual" });
  if (page.status !== 200) failures.push(`${location}: returned ${page.status}`);
}

for (const route of routes) {
  if (!listedPaths.has(route)) failures.push(`${route}: page missing from the sitemap`);
}

if (failures.length) {
  console.error(`Sitemap problems:\n${failures.map((f) => `  ${f}`).join("\n")}`);
  process.exit(1);
}
console.log(`Sitemap OK: ${locations.length} addresses, all ${routes.length} pages listed.`);
