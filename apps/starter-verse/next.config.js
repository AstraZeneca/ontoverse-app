/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Standalone install: don't pick up lockfiles from parent folders.
  turbopack: { root: __dirname },
  transpilePackages: ["@ontoverse/core", "@ontoverse/ui"],
  typescript: { ignoreBuildErrors: true },
  compiler: { emotion: true },
  compress: true,
};

module.exports = nextConfig;
