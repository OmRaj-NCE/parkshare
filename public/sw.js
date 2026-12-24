// ParkShare service worker
// Strategy: cache the offline page and the homepage; do not cache
// API or Supabase responses; never cache authenticated data.

const CACHE_NAME = 'parkshare-static-v1'
const OFFLINE_URL = '/offline'
const PRECACHE_URLS = [OFFLINE_URL, '/']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  // Only handle GET; let everything else go to the network.
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // Do not intercept cross-origin requests (Supabase, OSM tiles, etc.).
  if (url.origin !== self.location.origin) return

  // Do not intercept API routes.
  if (url.pathname.startsWith('/api/')) return

  // Do not intercept Next.js static assets or HMR.
  if (url.pathname.startsWith('/_next/')) return

  // Navigation requests: network-first, fall back to offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error()))
    )
    return
  }

  // Everything else: default browser behaviour.
})