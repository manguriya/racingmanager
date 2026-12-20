/* Racing Manager 서비스 워커
 *
 * 버전은 등록 주소의 ?v= 값(= index.html 의 APP_VER)에서 읽습니다.
 *   - APP_VER 를 올려 GitHub 에 올리면 → 새 서비스 워커 설치 → 새 캐시를 통째로 받아 둠 → 옛 캐시 삭제
 *   - js/css 는 주소에 ?v=APP_VER 가 붙어 있어서, 같은 버전이면 캐시에서 바로 꺼냅니다(오프라인 OK).
 *   - index.html 과 data/tracks/*.json 처럼 버전이 없는 파일은 "네트워크 우선, 실패하면 캐시".
 *
 * ※ APP_VER 를 올리지 않으면 이미 캐시된 옛 js/css 를 계속 씁니다. 올릴 때마다 꼭 바꿔 주세요.
 */
'use strict';

const V = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = 'pwm-' + V;
const SCOPE = self.registration.scope;                       // 예: https://id.github.io/repo/
const INDEX = new URL('index.html', SCOPE).href;
const NAV_TIMEOUT = 3500;                                    // 느린 네트워크면 캐시된 화면을 먼저 보여 줌(ms)

const CSS = ['css/font.css', 'css/style.css', 'css/ui.css', 'css/home.css'];
const SHELL = [
  'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  // 팀·스폰서 로고 (js/brand.js)
  ...['rossa','silver','etoile','alpen','sakura','oranje','star','rojo','green','magma'].map(n => 'img/team/' + n + '.png'),
  ...['auto','energy','telecom','air','bank','mobility','solaris','insurance','global','luxury'].map(n => 'img/sponsor/' + n + '.png')
];

const fresh = u => new Request(u, { cache: 'reload' });      // 브라우저 HTTP 캐시를 거치지 않고 새로 받기

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    // 1) js/files.js 목록에서 스크립트 전체 주소를 읽음 (목록을 한 곳에서만 관리하는 구조 그대로 사용)
    const filesJs = await (await fetch(fresh('js/files.js?v=' + V))).text();
    const scripts = [...filesJs.matchAll(/'([^']+\.js)'/g)].map(m => m[1]);
    if (!scripts.length) throw new Error('js/files.js 에서 스크립트 목록을 읽지 못했습니다');

    // 2) 필수 파일: 하나라도 실패하면 설치 전체가 실패 → 기존 버전이 그대로 유지됨
    const core = [
      INDEX,
      'js/files.js?v=' + V,
      ...scripts.map(f => f + '?v=' + V),
      ...CSS.map(f => f + '?v=' + V),
      ...SHELL
    ];
    await cache.addAll(core.map(fresh));

    // 3) 트랙 json 은 있으면 좋은 정도(실패해도 내장 사본 data/tracks-builtin.js 로 동작)
    try {
      const ixRes = await fetch(fresh('data/tracks/index.json'));
      if (ixRes.ok) {
        await cache.put('data/tracks/index.json', ixRes.clone());
        const ix = await ixRes.json();
        await Promise.allSettled((ix.tracks || []).map(id =>
          fetch(fresh('data/tracks/' + id + '.json')).then(r => r.ok && cache.put('data/tracks/' + id + '.json', r))
        ));
      }
    } catch (e) { /* 무시 */ }

    await self.skipWaiting();                                 // 설치 끝나면 바로 활성화
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('pwm-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;            // 외부 주소는 건드리지 않음
  if (!url.href.startsWith(SCOPE)) return;
  if (url.pathname.endsWith('/sw.js')) return;                // 서비스 워커 파일 자체는 브라우저가 직접 처리

  // 페이지 이동: 게임 본체(루트 또는 index.html)만 가로챔. index-test.html 등은 그대로 통과.
  if (req.mode === 'navigate') {
    const p = url.pathname, root = new URL(SCOPE).pathname;
    if (p === root || p === root + 'index.html') event.respondWith(networkFirst(req, INDEX, NAV_TIMEOUT));
    return;
  }

  // 버전이 붙은 js/css: 같은 버전이면 내용이 안 바뀌므로 캐시 우선
  if (url.searchParams.has('v')) { event.respondWith(cacheFirst(req)); return; }

  // 그 외(트랙 json, 아이콘, 매니페스트…): 네트워크 우선, 실패하면 캐시
  event.respondWith(networkFirst(req, req, 6000));
});

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req, key, timeoutMs) {
  const cache = await caches.open(CACHE);
  const net = fetch(req).then(res => {
    if (res.ok && !res.redirected) cache.put(key, res.clone());   // 응답이 늦게 와도 캐시는 갱신해 둠
    return res;
  });
  net.catch(() => {});                                            // 캐시로 대체됐을 때 미처리 오류 방지
  const cached = await cache.match(key);
  if (!cached) return net;                                        // 캐시가 없으면 네트워크 결과를 기다림
  return Promise.race([net, new Promise(r => setTimeout(() => r(cached), timeoutMs))]).catch(() => cached);
}
