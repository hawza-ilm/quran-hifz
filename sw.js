/* غيّر هذا الرقم عند كل تحديث للتطبيق (index.html أو data.json أو الخطوط) */
const CACHE_VERSION = 'mhf-v23';

const FONTS = [
  'thmanyahsans-Bold', 'thmanyahsans-Medium',
  'thmanyahserifdisplay-Black', 'thmanyahserifdisplay-Bold',
  'thmanyahseriftext-Bold', 'thmanyahseriftext-Regular'
].map(function (f) { return './fonts/' + f + '.woff2'; });

const FILES = [
  './', './index.html', './data.json', './manifest.webmanifest',
  './icon-192.png', './icon-512.png'
].concat(FONTS);

function notify(status, message) {
  return self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then(function (clients) {
    clients.forEach(function (client) {
      client.postMessage({ type: 'SW_STATUS', status: status, message: message });
    });
  });
}

/* ملفات تُجلَب من الشبكة أولًا (حتى لا تبقى قديمة) */
function isFresh(url) {
  var p = url.pathname;
  return p.endsWith('/') || p.endsWith('/index.html') || p.endsWith('/data.json');
}

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    await notify('loading', 'جاري التحميل');
    try {
      const c = await caches.open(CACHE_VERSION);
      /* أي فشل (ومنه data.json) يُسقط التثبيت ويظهر الخطأ */
      await c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
      if (!(await c.match('./data.json'))) throw new Error('data.json missing');
      await notify('ok', 'تم التخزين بنجاح');
      await self.skipWaiting();
    } catch (err) {
      await notify('fail', 'فشل التخزين');
      throw err;
    }
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE_VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate' || isFresh(url)) {
    /* الشبكة أولًا، وعند الفشل (بلا إنترنت) النسخة المخزّنة */
    e.respondWith(
      fetch(req, { cache: 'no-cache' }).then(function (r) {
        if (r && r.ok) {
          var copy = r.clone();
          e.waitUntil(caches.open(CACHE_VERSION).then(function (c) {
            var key = req.mode === 'navigate' ? './index.html' : req;
            return c.put(key, copy).then(function () {
              /* حدّث data.json مع index.html لئلا يختلف إصدارهما */
              if (req.mode === 'navigate') return c.add(new Request('./data.json', { cache: 'reload' })).catch(function () {});
            });
          }));
        }
        return r;
      }).catch(function () {
        return caches.match(req).then(function (m) {
          return m || caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* باقي الملفات (خطوط، أيقونات): الكاش أولًا */
  e.respondWith(
    caches.match(req).then(function (m) {
      return m || fetch(req).then(function (r) {
        if (r && r.ok) {
          var copy = r.clone();
          e.waitUntil(caches.open(CACHE_VERSION).then(function (c) { return c.put(req, copy); }));
        }
        return r;
      });
    })
  );
});
