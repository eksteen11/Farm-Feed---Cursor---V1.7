/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['images.unsplash.com', 'via.placeholder.com'],
  },
  // Type errors are fixed, so the build type-checks for real.
  typescript: { ignoreBuildErrors: false },
  // Skip ESLint during build so Vercel log is clean; run `pnpm run lint` locally
  eslint: { ignoreDuringBuilds: true },
}

module.exports = nextConfig
