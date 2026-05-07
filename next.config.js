/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // i18n is unused — the app is single-locale (Arabic, RTL).
  // images.remotePatterns intentionally empty: every image must be local (R12 / asset registry).
  images: {
    remotePatterns: [],
  },
};

module.exports = nextConfig;
