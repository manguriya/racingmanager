#!/usr/bin/env python3
"""레이스 화면 fps·draw 시간 측정 (헤드리스 크로미움).
사용: python3 tools/fps-bench.py [--secs 6] [--json] [--check]
 - playwright(파이썬)과 크로미움이 있어야 한다. 게임 코드는 수정하지 않고 draw()만 감싸 시간을 잰다.
 - 헤드리스는 소프트웨어 렌더링이라 절대 fps 보다 '시나리오 간 비교'와 draw ms 가 의미 있다.
 - --check : 첫 시나리오(전체뷰 x1)가 js/perf.js 의 PERF.spec.budget(draw·step·mon ms)을 넘으면 FAIL, 종료 코드 1.
   fps 는 헤드리스에서 환경 한계(30~40)로 막히므로 판정에 쓰지 않는다.
 - 측정 편차가 크다(±50%). 비교할 때는 같은 조건에서 번갈아 여러 번 돌릴 것.
"""
import sys, json, os, argparse
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--secs', type=float, default=6)
ap.add_argument('--json', action='store_true')
ap.add_argument('--check', action='store_true')
ap.add_argument('--only', default='', help='이름에 이 문자열이 든 시나리오만')
a = ap.parse_args()
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))

SETUP = """() => {
  newGame('벤치 팀', '#2f58b8', {});
  prep(); qAuto(); wkGo('st'); startRace();
  return true }"""
# 시나리오: 이름, 뷰포트, dpr, 속도, 카메라(전체/추적/확대), 비
SC = [
  ('전체뷰 x1 1280x720',       1280, 720, 1, 1, 'all',  0),
  ('전체뷰 x8 1280x720',       1280, 720, 1, 8, 'all',  0),
  ('추적캠 x1 1280x720',       1280, 720, 1, 1, 'cam',  0),
  ('확대 x1 1280x720',         1280, 720, 1, 1, 'zoom', 0),
  ('전체뷰 x1 비 1280x720',    1280, 720, 1, 1, 'all',  .9),
  ('전체뷰 x1 dpr2 1280x720',  1280, 720, 2, 1, 'all',  0),
  ('추적캠 x4 dpr2 비',        1280, 720, 2, 4, 'cam',  .9),
  ('전체뷰 x1 모바일 390x780', 390,  780, 2, 1, 'all',  0),
]
HOOK = """(o) => new Promise(res => {
  introEnd(); R.intro=null; R.cd=0; R.cd0=0; R.t=3;
  R.speed=o.speed; R.rain=R.rt=o.rain; R.plan=R.plan.map(()=>o.rain);
  if (o.cam==='cam') setCam(true); else { setCam(false); if(o.cam==='zoom'){R.zoom=3} else {zoomReset()} }
  fit();
  setTimeout(()=>{ PERF.reset(); setTimeout(()=>res({rep:PERF.report(), bad:PERF.verdict()}), o.ms) }, 600);  // 600ms 워밍업(첫 베이크 제외)
})"""

def stats(v):
    v = sorted(v); n = len(v)
    if not n: return dict(n=0)
    return dict(n=n, avg=sum(v)/n, p50=v[n//2], p95=v[min(n-1,int(n*.95))], p99=v[min(n-1,int(n*.99))], max=v[-1])

out = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-gpu-vsync'])
    for name, w, h, dpr, sp, cam, rain in SC:
        if a.only and a.only not in name: continue
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_function("typeof setup==='function' && typeof CIRC!=='undefined'")
        pg.wait_for_timeout(300)
        pg.evaluate(SETUP)
        pg.wait_for_function("R && !R.loading", timeout=300000)  # 경기 로딩 화면(배경 굽기)이 끝날 때까지
        r = pg.evaluate(HOOK, dict(speed=sp, cam=cam, rain=rain, ms=a.secs*1000))
        out.append(dict(name=name, rep=r['rep'], bad=r['bad'], errors=errs))
        pg.close()
    b.close()

if a.json: print(json.dumps(out, ensure_ascii=False, indent=1))
else:
    g = lambda r, k, m='avg': (r.get(k) or {}).get(m, 0)
    print(f"{'시나리오':<26}{'fps':>5} {'step':>10} {'draw':>10} {'track':>10} {'car':>10} {'ui':>10} {'mon':>10}   (평균/p95 ms)")
    for o in out:
        r = o['rep']; f = lambda k: f"{g(r,k):4.1f}/{g(r,k,'p95'):4.1f}"
        print(f"{o['name']:<26}{r['fps']:>5.0f} {f('step'):>10} {f('draw'):>10} {f('track'):>10} {f('car'):>10} {f('ui'):>10} {f('mon'):>10}" + ('  ERR:'+o['errors'][0][:80] if o['errors'] else ''))
if a.check:
    ref = out[0]; bad = ref['bad'] + (['JS 오류: '+ref['errors'][0]] if ref['errors'] else [])
    print('\n기준 시나리오(%s): %s' % (ref['name'], 'PASS' if not bad else 'FAIL'))
    for m in bad: print('  -', m)
    sys.exit(1 if bad else 0)
