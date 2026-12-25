/* Service Worker DRMS.
 * - Data (script.google.com, googleusercontent.com) dan semua request selain GET: langsung ke jaringan, tidak pernah lewat cache.
 * - Aset tampilan: jaringan dulu (selalu versi terbaru dari GitHub Pages), cache hanya bila offline.
 * Ubah VERSI bila daftar PRECACHE berubah, supaya cache lama dibersihkan. */
const VERSI = 'drms-v5';
const PRECACHE = [
  './', './index.html', './app.css', './manifest.json', './Logo-DRMS.png', './Logo-DRMS.webp',
  './config.js', './core.js', './template-engine.js',
  './pages-umum.js', './pages-perencanaan.js', './pages-dokumen.js', './pages-laporan.js', './pages-drive.js',
  './pages-kelengkapan.js', './pages-cetak.js', './pages-template.js', './pages-beranda.js', './pages-akun.js', './pages-fotoedit.js', './pages-sampah.js', './pages-panduan.js', './pages-migrasi.js'
  // Tambahkan file JS lokal baru di sini.
];
const CDN = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const LANGSUNG = ['script.google.com', 'script.googleusercontent.com', 'googleusercontent.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSI);
    // Satu file gagal tidak boleh menggagalkan pemasangan.
    await Promise.all(PRECACHE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n !== VERSI).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

const langsung = (host) => LANGSUNG.some((h) => host === h || host.endsWith(`.${h}`));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;                       // kirim laporan, login, unggah foto: biarkan browser
  const url = new URL(req.url);
  if (langsung(url.hostname)) return;                     // data Google: tanpa cache
  const sama = url.origin === self.location.origin;
  if (!sama && !CDN.includes(url.hostname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSI);
    try {
      const res = await fetch(req, sama ? { cache: 'no-cache' } : undefined);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      // Offline: cocokkan tanpa ?v=… agar versi cache mana pun terpakai.
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const home = await cache.match('./index.html') || await cache.match('./');
        if (home) return home;
      }
      throw err;
    }
  })());
});
