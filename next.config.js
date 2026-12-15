/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
await import("./src/env.js");

/** @type {import("next").NextConfig} */
const config = {
  output: "standalone",
  allowedDevOrigins: [
    'workspace-kg.tail89034.ts.net'
  ],
  images: {
    deviceSizes: [480, 640, 768, 1024, 1280, 1536],
    imageSizes: [16, 32, 48, 64, 96, 160, 240, 360],
    // No AVIF: encoding it on demand needed more than the 512MB Fly machine and got it
    // OOM-killed on 2026-12-15. scripts/check-image-burst.mjs guards this in CI.
    formats: ["image/webp"],
    // Next 16 only allows q=75 by default; the about banner asks for 90.
    qualities: [75, 90],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      { protocol: 'https', hostname: '**.vercel-storage.com' },
      { protocol: 'https', hostname: 'blob.vercel-storage.com' },
      { protocol: 'https', hostname: 'assets.lebambougorillalodge.com' },
      { protocol: 'https', hostname: '**.r2.dev' },
    ],
  },
  async redirects() {
    return [
      {
        source: '/webmail/mail',
        destination: 'https://inbox.purelymail.com',
        permanent: true,
      },
      {
        source: '/webmail/login',
        destination: 'https://purelymail.com/user/login',
        permanent: true,
      },
      {
        source: '/webmail',
        destination: 'https://inbox.purelymail.com',
        permanent: true,
      },
    ];
  },
};

export default config;
