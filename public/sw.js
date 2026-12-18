// Lightweight Service Worker for BillMint PWA / Phone Web App installability
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Network pass-through; invoice drafts and settings persist locally in localStorage
});
