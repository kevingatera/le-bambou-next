FROM node:26-slim AS base

ENV NEXT_TELEMETRY_DISABLED=1
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

# Node 25 stopped bundling corepack; it still reads the pnpm version from package.json.
RUN npm install -g corepack && corepack enable

WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS builder
ARG NEXT_PUBLIC_SITE_URL="https://lebambougorillalodge.com"
ARG NEXT_PUBLIC_GALLERY_BASE_URL=""
ARG NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=""
ARG NEXT_PUBLIC_POSTHOG_HOST=""
ARG NEXT_PUBLIC_POSTHOG_UI_HOST=""
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_GALLERY_BASE_URL=$NEXT_PUBLIC_GALLERY_BASE_URL
ENV NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=$NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
ENV NEXT_PUBLIC_POSTHOG_HOST=$NEXT_PUBLIC_POSTHOG_HOST
ENV NEXT_PUBLIC_POSTHOG_UI_HOST=$NEXT_PUBLIC_POSTHOG_UI_HOST
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN SKIP_ENV_VALIDATION=1 pnpm build

FROM node:26-slim AS runner

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_SITE_URL="https://lebambougorillalodge.com"
ENV NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN="phc_p9Hm2JojFufVvA9c4iDbhukuoxCr5X6UuFxbN6YEdLii"
ENV NEXT_PUBLIC_POSTHOG_HOST="https://e.lebambougorillalodge.com"
ENV NEXT_PUBLIC_POSTHOG_UI_HOST="https://us.posthog.com"
ENV PORT=3000
# glibc gives each thread its own malloc arena, so sharp's image threads held about
# 400MB of the 512MB machine; two arenas keep a burst of resizes near 240MB.
ENV MALLOC_ARENA_MAX=2

WORKDIR /app

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
