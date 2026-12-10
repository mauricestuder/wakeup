// Mast moved to https://mauricestuder.github.io/mast/. This replaces the old offline service worker:
// it removes itself, so installed copies stop serving the old game and load the forwarding page.
// (The cache is shared with the new site, so it is left alone.)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url);
})()));
