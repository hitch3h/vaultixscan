import fs from 'node:fs';
import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

function serveStaticZipPlugin(): Plugin {
  return {
    name: 'serve-vaultix-static-zip',
    configureServer(server) {
      server.middlewares.use('/vaultixscan-static.zip', (_req, res, next) => {
        const zipPath = path.resolve(import.meta.dirname, 'vaultixscan-static.zip');
        if (!fs.existsSync(zipPath)) {
          next();
          return;
        }
        const stat = fs.statSync(zipPath);
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Content-Disposition', 'attachment; filename="vaultixscan-static.zip"');
        fs.createReadStream(zipPath).pipe(res);
      });

      server.middlewares.use('/vaultixscan-source.zip', (_req, res, next) => {
        const zipPath = path.resolve(import.meta.dirname, 'vaultixscan-source.zip');
        if (!fs.existsSync(zipPath)) {
          next();
          return;
        }
        const stat = fs.statSync(zipPath);
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Content-Disposition', 'attachment; filename="vaultixscan-source.zip"');
        fs.createReadStream(zipPath).pipe(res);
      });

      server.middlewares.use('/.well-known/security.txt', (_req, res, next) => {
        const secPath = path.resolve(import.meta.dirname, 'public/.well-known/security.txt');
        if (!fs.existsSync(secPath)) {
          next();
          return;
        }
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        fs.createReadStream(secPath).pipe(res);
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      serveStaticZipPlugin(),
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-192x192.png',
          'pwa-maskable-512x512.png',
          'robots.txt',
          'sitemap.xml',
          'ads.txt',
          '.well-known/security.txt',
        ],
        manifest: {
          id: '/',
          name: 'VAULTIX — Stay Ahead of Digital Threats.',
          short_name: 'VaultixScan',
          description:
            'Free global browser-based link & dApp URL security scanner with phishing detection and safety guides.',
          theme_color: '#f8fafc',
          background_color: '#f8fafc',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [
            /^\/ads\.txt$/,
            /^\/robots\.txt$/,
            /^\/sitemap\.xml$/,
            /^\/\.well-known\//,
            /^\/vaultixscan-static\.zip$/,
            /^\/vaultixscan-source\.zip$/,
          ],
          globPatterns: [
            'index.html',
            'manifest.webmanifest',
            'assets/*.{js,css,ico,png,svg,jpg,webp,woff,woff2}',
          ],
          globIgnores: ['**/aistudio/**', '**/vaultixscan-static.zip', '**/vaultixscan-source.zip'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      port: 3000,
      host: '0.0.0.0',
    },
  };
});
