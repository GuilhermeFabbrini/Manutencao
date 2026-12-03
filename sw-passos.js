/* Rota Viva Frango — Passos | guarda o app no celular para abrir sem internet.
   Só cuida do passos.html (e das fontes). Os lançamentos continuam indo pela fila do app. */
var CACHE = 'rvf-passos-v1';
var PAGINA = new URL('passos.html', self.location).href;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(new Request(PAGINA, { cache: 'reload' })); }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('rvf-passos-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function comPrazo(p, ms) {
  return new Promise(function (ok, erro) {
    var t = setTimeout(function () { erro(new Error('demorou')); }, ms);
    p.then(function (r) { clearTimeout(t); ok(r); }, function (x) { clearTimeout(t); erro(x); });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // o próprio app (com ou sem ?v=, #hash)
  if (url.origin === self.location.origin && /\/passos\.html$/.test(url.pathname)) {
    if (url.searchParams.has('atualiza')) return; // checagem de versão nova: sempre na internet
    var rede = fetch(req, { cache: 'no-store' }).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(PAGINA, cp); }); }
      return r;
    });
    e.respondWith(comPrazo(rede, 5000).catch(function () {
      return caches.match(PAGINA).then(function (c) { return c || rede; });
    }));
    e.waitUntil(rede.catch(function () {}));
    return;
  }

  // fontes do Google: guarda e usa o que tiver
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(req).then(function (achou) {
        var busca = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(function () { return achou; });
        return achou || busca;
      });
    }));
  }
});
