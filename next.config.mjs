// siguiente.config.mjs  (Next.js 14 + next-pwa)
// PWA desactivada en desarrollo para evitar ChunkLoadError por SW y caché.

import withPWA from 'next-pwa';

const isDev = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  images: { unoptimized: true },
};

export default withPWA(
  {
    dest: 'public',
    register: true,
    skipWaiting: true,
    disable: isDev, // ⬅️ clave: apaga PWA en dev
    runtimeCaching: [
      {
        // Cache básico para docs, scripts, styles, imágenes y fuentes
        urlPattern: ({ request }) =>
          ['document', 'script', 'style', 'image', 'font'].includes(
            request.destination
          ),
        handler: 'CacheFirst',
        options: {
          cacheName: 'offlineCache',
          expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }, // 30 días
          cacheableResponse: { statuses: [0, 200] },
        },
      },
    ],
  }
)(nextConfig);
