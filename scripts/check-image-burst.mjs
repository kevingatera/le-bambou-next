// Fails when a burst of first-time image requests breaks the server. Production runs on
// one 512MB Fly machine whose image cache starts empty after each deploy, and on
// 2026-12-15 on-demand AVIF encoding for one such burst got it OOM-killed.
// Run it against the production Docker image with Fly's limits, for example:
//   docker run -d --memory=512m --memory-swap=512m --cpus=1 -e SKIP_ENV_VALIDATION=1 -p 3000:3000 <image>
// Usage: node scripts/check-image-burst.mjs [base-url]   (default http://localhost:3000)
import { readdirSync } from "node:fs";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const parallel = 12;

const routes = readdirSync("src/app", { recursive: true })
  .filter((file) => file === "page.tsx" || file.endsWith("/page.tsx"))
  .map((file) => "/" + file.replace(/\/?page\.tsx$/, ""))
  .filter((route) => !route.includes("["));

const imageUrls = new Set();
for (const route of routes) {
  const html = await (await fetch(baseUrl + route)).text();
  for (const match of html.matchAll(/\/_next\/image\?url=[^"'\s,]+/g)) {
    imageUrls.add(match[0].replaceAll("&amp;", "&"));
  }
}

const queue = [...imageUrls];
const failures = [];
const started = Date.now();
await Promise.all(
  Array.from({ length: parallel }, async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try {
        const response = await fetch(baseUrl + url, {
          headers: { accept: "image/avif,image/webp,*/*" },
          signal: AbortSignal.timeout(60_000),
        });
        await response.arrayBuffer();
        if (!response.ok) failures.push(`${url}: status ${response.status}`);
      } catch (error) {
        failures.push(`${url}: ${error.cause?.code ?? error.name}`);
      }
    }
  }),
);
const seconds = Math.round((Date.now() - started) / 1000);

const home = await fetch(baseUrl + "/", { signal: AbortSignal.timeout(20_000) }).catch((error) => error);
if (!(home instanceof Response) || !home.ok) {
  failures.push(`/ after the burst: ${home instanceof Response ? `status ${home.status}` : home.name}`);
}

console.log(`Requested ${imageUrls.size} image variants from ${routes.length} pages, ${parallel} at a time, in ${seconds}s.`);
if (failures.length > 0) {
  console.error(`${failures.length} failed:\n${failures.slice(0, 20).join("\n")}`);
  process.exit(1);
}
