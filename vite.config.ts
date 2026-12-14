/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';
import { VitePWA } from 'vite-plugin-pwa';

// 画面に出す版（GitHub Actions では commit の先頭7文字。手元では local）
const APP_VERSION = (process.env.GITHUB_SHA || 'local').slice(0, 7);

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  // GitHub Pages のリポジトリ名。お話の絵などは相対パスなのでこの配下で解決される。
  base: '/dekitane/',
  plugins: [
    react(),
    // iOS 10 の Safari 向けに ES5 変換 + polyfill の legacy バンドルを出す
    legacy({ targets: ['ios >= 10', 'safari >= 10'], modernPolyfills: true }),
    // iOS 11.3 以上は Service Worker でオフライン化（iOS 10 は gen-appcache.mjs の AppCache）
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script',
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,mp3,json,webmanifest}'],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'できたね',
        short_name: 'できたね',
        lang: 'ja',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        background_color: '#eaf7f1',
        theme_color: '#eaf7f1',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
    exclude: ['tests/build/**', 'node_modules/**'],
  },
});
