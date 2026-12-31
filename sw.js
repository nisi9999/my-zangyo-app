/* キャッシュから即座に表示し、裏で最新版を取得して次回の起動に反映する */
/* アイコンを差し替えたときは番号（v2）を上げます。古いキャッシュは下のactivateで消えます */
const PREFIX = 'myzangyo-', CACHE = PREFIX + 'v2';
const ASSETS = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

/* 最初に必要なファイルを保存します。cache:'reload' で、ブラウザに残った古い画像を使わないようにします */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
/* 古い番号のキャッシュを片付けます（勤務の記録はlocalStorageにあり、消えません） */
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const path = req.url.split(/[?#]/)[0], scope = self.registration.scope;
  if (req.method !== 'GET' || !path.startsWith(scope) || !ASSETS.includes(path.slice(scope.length) || './')) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const key = req.mode === 'navigate' ? './' : req;
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(req.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) return c.put(key, res.clone()).then(() => res);
      return res;
    });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  }));
});
