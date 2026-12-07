// ===== 1) AYARLAR =====
// Uygulama dosyaları değişince bu sürüm adını artır (v2, v3...) ki eski önbellek silinsin.
const ONBELLEK_ADI = 'altyazi-v2';
const UYGULAMA_DOSYALARI = [
  './',
  './index.html',
  './manifest.webmanifest',
  './ikon-192.png',
  './ikon-512.png'
];

// ===== 2) KURULUM: uygulama dosyalarını önbelleğe al =====
self.addEventListener('install', function (olay) {
  olay.waitUntil(
    caches.open(ONBELLEK_ADI).then(function (onbellek) {
      return onbellek.addAll(UYGULAMA_DOSYALARI);
    })
  );
  self.skipWaiting();
});

// ===== 3) ETKİNLEŞME: eski sürümlerin önbelleğini sil =====
self.addEventListener('activate', function (olay) {
  olay.waitUntil(
    caches.keys().then(function (adlar) {
      return Promise.all(adlar
        .filter(function (ad) { return ad !== ONBELLEK_ADI; })
        .map(function (ad) { return caches.delete(ad); }));
    })
  );
  self.clients.claim();
});

// ===== 4) İSTEKLER =====
// - Çeviri servisi: her zaman internetten (önbelleğe alınmaz).
// - Kendi dosyalarımız: önce internet (güncel sürüm), internet yoksa önbellek.
// - OCR kütüphanesi ve dil dosyası (jsdelivr vb.): önce önbellek, yoksa internet; büyük dosyalar bir kez iner.
self.addEventListener('fetch', function (olay) {
  const istek = olay.request;
  if (istek.method !== 'GET') return;

  const adres = new URL(istek.url);
  if (adres.hostname.indexOf('mymemory') !== -1) return;

  if (adres.origin === self.location.origin) {
    olay.respondWith(
      fetch(istek)
        .then(function (yanit) {
          const kopya = yanit.clone();
          caches.open(ONBELLEK_ADI).then(function (onbellek) { onbellek.put(istek, kopya); });
          return yanit;
        })
        .catch(function () { return caches.match(istek); })
    );
    return;
  }

  olay.respondWith(
    caches.match(istek).then(function (kayitli) {
      if (kayitli) return kayitli;
      return fetch(istek).then(function (yanit) {
        if (yanit.ok) {
          const kopya = yanit.clone();
          caches.open(ONBELLEK_ADI).then(function (onbellek) { onbellek.put(istek, kopya); });
        }
        return yanit;
      });
    })
  );
});
