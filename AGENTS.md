# AGENTS.md

The website of Le Bambou Gorilla Lodge (https://lebambougorillalodge.com): a Next.js app with a booking form and a contact form. This
repository is public, so keep secrets, personal details and machine names out of it.

## Design

- Keep visual and UX changes aligned with the existing Le Bambou look unless the task asks for a redesign.
- Keep the standalone booking page visually flat and integrated with the site background. No large white card, shadow, rounded outer
  container or excessive bottom padding around the form.
- Seasonal decorations should read as the season at a glance: a real seasonal palette and one well-made motif, not muted touches.
- Seasonal art must look like it belongs on a photo-led site. Hand-drawn SVG, flat cut-paper and three.js renders were all judged too
  cheap or too rendered. Use photographic assets from an image model on transparent backgrounds, iterated against the reference picture
  and shipped as small WebP files.
- Seasonal themes live in their own folder under `src/app/_components/seasonal/` with one switch in its `index.ts`. Keep crisp masters in
  `scripts/seasonal-art/<theme>/` and run `scripts/grade-seasonal-art.mjs`, which matches the hero photo's haze, hue, softness and grain
  per screen size and keeps reds and golds rich. Judge the art on a 3x phone screenshot before shipping.

## Run and check

- Node 26 and pnpm 12. Node 25 and later have no bundled corepack: run `npm install -g corepack && corepack enable` first.
- `pnpm dev` serves on port 3007. Other commands: `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`, `pnpm start`.
- pnpm reads overrides, `allowBuilds` and `skills` from `pnpm-workspace.yaml`, not `package.json`, and refuses packages published less than
  a day ago. TypeScript stays on 6 until typescript-eslint supports 7.
- Pull requests run `.github/workflows/checks.yml`: lint, types, the booking payload check, the build, `scripts/check-page-width.mjs` (no
  page wider than the screen), the sitemap check and `scripts/check-image-burst.mjs` against the Docker image at Fly's memory. Run them
  locally against `next start` before opening a UI pull request.
- Check in a browser with the installed `agent-browser`, on desktop and mobile widths, at the exact page or anchor you changed (for example
  `/stay#Rooms`). Look at the screenshots when spacing, overlap or cropping matter.
- Test anything that loads saved state on mount, such as the booking draft in localStorage, against `next build && next start`. `next dev`
  runs effects twice and can show a bug visitors never get. Make sure the local server is the build you think: a leftover `next dev` on the
  same port keeps serving.
- For upgrades that should not change how the site looks, run `node scripts/compare-pages.mjs <before-url> <after-url>` against two local
  images built with `--build-arg NEXT_PUBLIC_GALLERY_BASE_URL=https://assets.lebambougorillalodge.com` (without it the gallery is empty on
  both). Leave the analytics build arguments out so test clicks don't reach real analytics.

## Hazards

- Don't submit real bookings or messages to test. They write to the database and send email to the lodge. Capture the request in the
  browser instead.
- Don't load-test the live site. Production is one small machine whose image cache is empty after each deploy, and repeated full-site
  checks right after a deploy have crashed it. Run the width and image checks against a local `docker run` with the limits in `fly.toml`,
  and check live with a single pass.

## Code

- Form submissions (contact and booking) use Next.js Server Actions with zod validation on the server. Don't add tRPC, TanStack Query or a
  client data layer back for a form. Reach for TanStack Query only if the site gains real client-side data fetching.

## Commits and deployment

- Do not commit, push, or deploy by default.
- With approval, commit with an intentional scope and a short imperative subject in the `git log` style, then push and follow the deploy.
- `main` ships. A push to `main` runs `.github/workflows/fly-deploy.yml`; watch it with `gh run list -w fly-deploy.yml -L 1` and
  `gh run watch <id> --exit-status`. Vercel is disconnected.
- After a deploy, check the live behaviour and fix regressions.

## Keeping this file useful

When a preference or hazard changes, edit the rule in place and delete what is no longer true. Don't append notes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
