/*
 * Service Worker SGES - module demo CHU Novacare (16/07/2026).
 * - Met en cache la coquille applicative (assets statiques) pour un fonctionnement hors-ligne.
 * - Strategie : cache-first pour les assets, network-first pour la navigation.
 * - Si le reseau (ou SENUM SA) est coupe : renvoie un 503 JSON pour les appels DPU/API, et
 *   une page de repli hors-ligne pour les navigations. Repond ainsi a la contrainte
 *   "mode deconnecte HTTP 503 si SENUM SA coupe".
 * N'altere PAS l'identite visuelle : ne fait que du reseau/cache, aucun style.
 */
const CACHE = 'sges-novacare-v5';
const BASE = new URL('.', self.location.href).pathname.replace(/\/$/, '');
const ASSETS = [
  BASE + '/',
  BASE + '/assets/css/variables.css',
  BASE + '/assets/css/app.css',
  BASE + '/assets/js/app.js',
  BASE + '/assets/images/logo.png',
  BASE + '/assets/images/logo.svg',
  BASE + '/assets/images/icon-192.png',
  BASE + '/assets/images/icon-512.png',
  BASE + '/manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

function reponse503(message) {
  return new Response(
    JSON.stringify({ message: message || 'Service indisponible hors connexion (SENUM SA ou reseau coupe).' }),
    { status: 503, headers: { 'Content-Type': 'application/json' } }
  );
}

self.addEventListener('fetch', (event) => {
  const requete = event.request;
  const url = new URL(requete.url);

  // Ne gerer que le meme domaine ; laisser passer le reste (ex. Google Fonts, CDN Bootstrap).
  if (url.origin !== self.location.origin) {
    return;
  }

  // Appels DPU / API : renvoyer un 503 propre si le reseau est coupe (jamais de cache).
  const estAppelDpu = url.pathname.includes('mock_dpu_api.php') || url.pathname.includes('/api/');
  if (estAppelDpu) {
    event.respondWith(fetch(requete).catch(() => reponse503('SENUM SA / reseau indisponible.')));
    return;
  }

  // Assets statiques : network-first (toujours a jour en ligne), repli sur le cache hors-ligne.
  // (Auparavant cache-first : des fichiers CSS/JS modifies restaient servis depuis le cache.)
  if (/\.(css|js|png|jpg|jpeg|svg|webp|woff2?)$/i.test(url.pathname)) {
    event.respondWith(
      fetch(requete).then((rep) => {
        const copie = rep.clone();
        caches.open(CACHE).then((cache) => cache.put(requete, copie));
        return rep;
      }).catch(() => caches.match(requete))
    );
    return;
  }

  // Navigations : network-first, repli sur le cache puis sur la racine si hors-ligne.
  if (requete.mode === 'navigate') {
    event.respondWith(
      fetch(requete).catch(() => caches.match(requete).then((enCache) => enCache || caches.match(BASE + '/')))
    );
  }
});
