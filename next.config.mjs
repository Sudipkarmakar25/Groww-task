/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: [], // Add image domains if needed
  },
  eslint: {
    ignoreDuringBuilds: true, // Optional: disable ESLint during build
  },
};

export default nextConfig;