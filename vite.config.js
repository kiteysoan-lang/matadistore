import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo.png', 'apple-touch-icon.png', 'images/ms-banner.jpeg'],
      manifest: {
        name: 'Matadi Store',
        short_name: 'Matadi Store',
        description: 'Les commerces de Matadi, livrés chez vous.',
        theme_color: '#113c72',
        background_color: '#f5f8fc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,png,jpg,jpeg,webp,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.(?:png|jpg|jpeg|webp|svg)(?:\?.*)?$/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'product-images', expiration: { maxEntries: 80, maxAgeSeconds: 604800 } }
          }
        ]
      }
    })
  ],
  server: { host: '0.0.0.0' }
});
