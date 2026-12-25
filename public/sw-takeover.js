const PROMPT_UPDATES = 'musico-prompt-updates';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (await caches.has(PROMPT_UPDATES)) return;
    await self.skipWaiting();
    await caches.open(PROMPT_UPDATES);
  })());
});
