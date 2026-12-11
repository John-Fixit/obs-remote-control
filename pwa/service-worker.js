// OBS Remote service worker: keeps the app itself on the phone so it opens without internet.
// OBS traffic (ws://) never passes through here; it goes straight from the page to the laptop.
// __PRECACHE__ and __VERSION__ are filled in at build time by the plugin in vite.config.ts.

const PRECACHE = __PRECACHE__
const CACHE_NAME = `obs-remote-${__VERSION__}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // cache: 'reload' skips the browser's HTTP cache, so a new version never saves an old file.
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

// Keep the previous version's files too: a page that opened on the old version just before this update
// may still ask for its old script and styles, and the server no longer has them.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => {
        const older = names.filter((name) => name.startsWith('obs-remote-') && name !== CACHE_NAME)
        return Promise.all(older.slice(0, -1).map((name) => caches.delete(name)))
      })
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  // Opening the app: use this version's saved copy straight away, so it starts instantly with or without internet.
  // A new version is picked up by the service worker update and used the next time the app opens.
  if (request.mode === 'navigate') {
    event.respondWith(
      caches
        .open(CACHE_NAME)
        .then((cache) => cache.match('/index.html'))
        .then((cached) => cached ?? fetch(request)),
    )
    return
  }

  // This version's copy first; then any saved version (an older page's files); then the network.
  event.respondWith(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.match(request))
      .then((cached) => cached ?? caches.match(request))
      .then((cached) => cached ?? fetch(request)),
  )
})
