/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Standalone install: don't pick up lockfiles from parent folders.
  turbopack: { root: __dirname },
  transpilePackages: ['@ontoverse/core', '@ontoverse/ui'],
  typescript: {
    // Disable TypeScript type checking during builds
    // Run 'yarn type-check' separately during development
    ignoreBuildErrors: true,
  },
  compiler: {
    emotion: true,
  },
  // Enable compression
  compress: true,
};

module.exports = nextConfig;

