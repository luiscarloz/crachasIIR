/** @type {import('next').NextConfig} */
const nextConfig = {
  // Embutido no site da IIR sob /crachas (via rewrite). Configurável por env
  // para não travar o desenvolvimento local.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
}

module.exports = nextConfig
