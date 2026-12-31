import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import { collectLicences } from './scripts/licences.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** Lets the app load only its own files, and contact no other site. */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/** Adds the security policy to the built page. Left out while developing, where it would block live reload. */
function securityPolicy(): Plugin {
  return {
    name: 'security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY }, injectTo: 'head-prepend' },
    ],
  };
}

/** Publishes the version number, so a running copy can name a new one, and the licences of what is bundled. */
function releaseFiles(): Plugin {
  return {
    name: 'release-files',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify({ version })}\n` });
      this.emitFile({ type: 'asset', fileName: 'licences.txt', source: collectLicences(root) });
    },
  };
}

let outDir = 'dist';
const rememberOutDir = (): Plugin => ({ name: 'remember-out-dir', configResolved(found) { outDir = found.build.outDir; } });

/**
 * Says what each stored file must add up to, so the browser refuses any other. Just after a release GitHub can still
 * hand out the page of the version before. Stored with the new files, that page asks for a script that is gone, and
 * the app opens blank from then on (an iPhone, 31 December 2026).
 */
const withChecksums = (entries: { url: string; revision: string | null; size: number }[]) => ({
  manifest: entries.map((entry) => {
    const file = resolve(root, outDir, entry.url);
    return existsSync(file) ? { ...entry, integrity: `sha384-${createHash('sha384').update(readFileSync(file)).digest('base64')}` } : entry;
  }),
});

export default defineConfig({
  base: '/muz-pickle/',
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    securityPolicy(),
    releaseFiles(),
    rememberOutDir(),
    VitePWA({
      // src/services/updates.ts registers the worker and decides when to switch versions.
      injectRegister: false,
      registerType: 'prompt',
      manifest: {
        name: 'Pickle',
        short_name: 'Pickle',
        description: 'Can’t decide what to do next? Pickle picks.',
        lang: 'en-AU',
        display: 'standalone',
        background_color: '#1f3a30',
        theme_color: '#1f3a30',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything, sounds and pictures included, so that every picker works in aeroplane mode.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2,mp3,bin}', 'licences.txt', 'photo-credits.txt'],
        globIgnores: ['worker-fetch.js'],
        importScripts: ['worker-fetch.js'],
        manifestTransforms: [withChecksums],
        cleanupOutdatedCaches: true,
        // All of Muz's apps share one address, so keep this app's cache apart.
        cacheId: 'muz-pickle',
      },
    }),
  ],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
  test: { environment: 'node', include: ['{src,scripts}/**/*.test.ts'] },
});
