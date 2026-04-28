import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',          // Static HTML export for Firebase Hosting
  reactStrictMode: true,
  images: { unoptimized: true },  // Required for static export
  trailingSlash: false,
  // Suppress the multiple lockfiles warning
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
