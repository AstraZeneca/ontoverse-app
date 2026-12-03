/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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

