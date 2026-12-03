/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@ontoverse/core", "@ontoverse/ui"],
  typescript: { ignoreBuildErrors: true },
  compiler: { emotion: true },
  compress: true,
};

module.exports = nextConfig;
