// Ouvre l'app même sans réseau et affiche les notifications. Les données ne sont jamais mises en cache ici.
const CACHE = 'day-reminder-v7';
const SHELL = ['./', 'css/app.css', 'manifest.webmanifest', 'vendor/supabase.js', 'vendor/preact-htm.js', 'icons/icon-192.png', 'icons/icon.svg',
  ...['arabic', 'latin', 'latin-ext'].map((s) => `vendor/fonts/readex-pro-${s}-wght-normal.woff2`),
  ...['arabic', 'latin'].map((s) => `vendor/fonts/playpen-sans-arabic-${s}-wght-normal.woff2`),
  ...['app', 'auth', 'backend', 'charts', 'config', 'demo', 'forms', 'i18n', 'icons', 'logic', 'notify', 'packs', 'reminders', 'store', 'ui', 'voice'].map((n) => `js/${n}.js`),
  ...['birthdays', 'cards', 'home', 'memories', 'money', 'planning', 'projects', 'reports', 'settings'].map((n) => `js/pages/${n}.js`)];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// Le stockage est partagé avec les autres apps du même site : on ne supprime que nos anciennes versions.
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => k.startsWith('day-reminder-') && k !== CACHE).map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Réseau d'abord, en revérifiant chaque fichier : sinon l'app peut mélanger deux versions pendant dix minutes.
  e.respondWith(fetch(e.request, e.request.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then((res) => {
    if (res.ok && !url.search) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
    return res;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await c.match('./'))) || Response.error();
  }));
});

self.addEventListener('push', (e) => {
  const d = e.data.json();
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, tag: d.tag, icon: 'icons/icon-192.png', data: { url: d.url } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL(e.notification.data?.url || '#/', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
    const open = list.find((c) => c.url.startsWith(self.registration.scope));
    if (!open) return self.clients.openWindow(target);
    await open.focus();
    return open.navigate(target).catch(() => {});
  }));
});
