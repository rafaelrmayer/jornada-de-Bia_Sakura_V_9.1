const CACHE = 'jornada-bia-sakura-v9-6-98-loja-icones';
const CORE = [
  './assets/fonts/nunito-latin.woff2', './assets/fonts/OFL.txt',
  './', './privacy.html', './terms.html', './LICENSE', './NOTICE',
  './index.html', './js/original-pictograms.js',
  './assets/pictogramas/banheiro.svg', './assets/pictogramas/dormir.svg', './assets/pictogramas/brincar.svg', './js/pictogram-board.js', './css/pictogram-board.css', './js/arasaac.js', './css/arasaac.css', './css/theme-contrast.css',
  './js/guided-voice.js', './css/guided-voice.css',
  './js/google-access.js', './js/data-api-client.js', './js/data-account.js', './css/data-account.css', './css/support-settings.css?v=health-backup',
  './js/card-practice-bkt.js', './js/word-practice.js', './js/word-goals.js', './js/word-summary.js?v=identificacao', './js/word-report.js?v=identificacao', './css/word-goals.css?v=identificacao',
  './js/card-suggestions.js',
  './js/navigation-layout.js', './js/communication-usage.js',
  './js/card-model-data.js',
  './js/card-model.js',
  './css/card-suggestions.css',
  './css/sakura-friendly.css', './css/sakura-board.css?v=collapsed-cards',
  './assets/pequenas-girafas/agua-copo.svg', './assets/pequenas-girafas/NOTICE.txt',
  './assets/arasaac/5441.png', './assets/arasaac/37160.png', './assets/arasaac/11476.png',
  './assets/arasaac/2276.png', './assets/arasaac/2746.png', './assets/arasaac/6537.png',
  './assets/arasaac/7171.png', './assets/arasaac/15814.png', './assets/arasaac/36109.png',
  './assets/arasaac/9907.png', './assets/arasaac/35537.png', './assets/arasaac/35545.png',
  './css/app-v9-6-8.css',
  './icons/zen-sakura-logo.svg', './assets/sakura-petalas.svg', './icons/zen-girassol.svg', './css/refinamento-v9-4.css',
  './js/module-data.js',
  './js/emotions.js',
  './js/accessibility-v9-2-8.js',
  './js/security.js',
  './js/accessibility-v9-2-9.js',
  './js/storage.js?v=health-backup',
  './js/phrase-memory.js', './js/phrase-memory-ui.js', './js/learning-worker.js', './js/learning.js', './js/context-records.js',
  './js/rf-evaluation.js',
  './js/rf-evaluation-ui.js',
  './js/backup-crypto.js',
  './js/backup.js?v=sanitization',
  './js/security-advanced.js',
  './js/sakura-ui.js', './js/random-forest.js', './js/neural-assistant.js', './js/release-privacy.js', './js/app.js?v=lgpd-piloto-tema', './js/routine-activities.js?v=safe-save', './js/experience.js', './js/sakura-activities-v9.js', './js/sakura-habits-v9-2.js',
  './manifest.json',
  './icon.svg', './icons/pwa-192.png', './icons/pwa-512.png', './icons/pwa-maskable-512.png', './assets/sakura-ramo-limpo.png', './icons/zen-sakura-logo.svg', './assets/sakura-prototipo.png', './assets/zen-landscape.svg',
  './icons/zen-heart.svg', './icons/zen-hands.svg', './icons/zen-smile.svg', './icons/zen-heart-rays.svg', './icons/chat.svg',
  './icons/routine.svg',
  './icons/activities.svg',
  './icons/brain.svg',
  './icons/butterfly-sakura.svg',
  './icons/want.svg',
  './icons/help.svg',
  './icons/feel.svg',
  './icons/add.svg'
];
// O Render varia imagens por Accept. Só os pictogramas estáticos do catálogo
// podem reutilizar a resposta pré-carregada com outro cabeçalho.
const catalogImages = new Set(CORE.filter(path => path.startsWith('./assets/arasaac/') && path.endsWith('.png'))
  .map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE)
    .then(cache => cache.addAll([...new Set(CORE)].map(url => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k =>
      k !== CACHE && (k.startsWith('jornada-bia-sakura-') || k.startsWith('jornada-bia-v31-'))
    ).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const scope = new URL(self.registration.scope);
  if (e.request.mode === 'navigate' && url.origin === scope.origin &&
      (url.pathname === scope.pathname || url.pathname === scope.pathname + 'index.html')) {
    // O navegador conserva os parâmetros. O HTML de entrada é o mesmo.
    e.respondWith(caches.match(new URL('index.html', scope).href, {cacheName:CACHE})
      .then(page => page || fetch(e.request)));
    return;
  }
  // Somente o instalador grava no cache. Respostas de API e URLs com
  // parâmetros do usuário nunca são adicionadas durante a navegação.
  if (url.origin !== scope.origin) return;
  e.respondWith(caches.match(e.request, {cacheName:CACHE, ignoreVary:catalogImages.has(url.href)})
    .then(cached => cached || fetch(e.request)));
});
