/* 星轨计划·北京官网 Service Worker：离线缓存静态页面与素材 */
const CACHE = 'stb-site-v2'
const CORE = [
  './', './index.html', './features.html', './gallery.html', './lines.html',
  './tools.html', './download.html', './changelog.html', './about.html',
  './styles.css', './app.js', './manifest.webmanifest', './assets/logo.png',
  './assets/screenshots/home.png', './assets/screenshots/line-detail.png',
  './assets/screenshots/lines.png', './assets/screenshots/map.png',
  './assets/screenshots/tools.png', './assets/screenshots/settings.png',
  './assets/screenshots/welcome-theme.png'
]
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone()
        caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {})
        return res
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })
        .then((hit) => hit || caches.match('./index.html')))
  )
})
