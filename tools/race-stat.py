#!/usr/bin/env python3
"""레이스 사건 빈도 계측 (개발 계획 S1-8). index-test.html 을 헤드리스 크로미움으로 열어
레이스를 화면 없이(draw 를 끄고 step 을 직접 돌려) 여러 번 끝까지 돌리고, 레이스당 사건 수를 셉니다.

 세는 것: 사고(incStart) · SC · VSC · 적기 · 리타이어(R.dnf) · 스핀 · 페널티(종류별) · 피트인 · 경기 시간
 방법: 새 게임(8팀, 보통) → 예선 자동 → 전략 → startRace → 배경 로딩 후 R.speed=0 으로 두고 step(1/60) 반복.
       게임 코드는 읽기만 하고 rEv · incStart 를 감싸서 셉니다(저장은 메모리 저장소).
 사용: python3 tools/race-stat.py [--n 20] [--offset 0] [--tracks monza,suzuka,...] [--diff normal|hard] [--out 파일.json] [--report 파일.json ...]
   --n N         이번에 돌릴 레이스 수(트랙을 돌아가며, 난수 시드 = 1000+번호)
   --offset K    번호를 K 부터 시작(나눠서 돌릴 때: --offset 0 / --offset 20 …)
   --out F       레이스별 결과를 F(JSON)에 이어 붙임
   --report F..  레이스를 돌리지 않고 저장된 JSON 들을 합쳐 표만 출력
 레이스 1회에 약 15초(배경 로딩 8초 + 계산 6초)가 걸립니다. 100회 ≈ 25분 → 나눠서 돌리세요.
 판정 기준(제안): SC+VSC 레이스당 0.3~1.2 · 적기 100경기당 5회 이하 · 리타이어 레이스당 0.5~2대 """
import json, os, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = sys.argv[1:]
def arg(k, d):
    return A[A.index('--' + k) + 1] if ('--' + k) in A and A.index('--' + k) + 1 < len(A) else d
N = int(arg('n', 20)); OFF = int(arg('offset', 0))
TRACKS = arg('tracks', 'monza,suzuka,monaco,spa-francorchamps,silverstone').split(',')
DIFF = arg('diff', 'normal'); OUT = arg('out', '')
REPORT = [A[i + 1] for i, v in enumerate(A) if v == '--report' and i + 1 < len(A)]
if '--report' in A:
    REPORT = A[A.index('--report') + 1:]

JS = r"""
async ([tr, seed, diff]) => {
  const rs = s => { let a = s >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  rs(seed); window.alert = () => {}; window.confirm = () => true;
  if (!window.__rstat) {
    window.__rstat = {ev: {}, inc: 0};
    const o = rEv; rEv = function (n, c, e, m, s) {
      const X = window.__rstat.ev; let k = n;
      if (n == 'race:sc') k += e && e.vsc ? ':vsc' : ''; k += (n == 'race:sc' && e && e.on === false) ? ':off' : '';
      if (n == 'race:penalty') k += ':' + String((e && e.why) || '?').slice(0, 14);
      X[k] = (X[k] || 0) + 1; return o.apply(this, arguments) };
    const oi = incStart; incStart = function () { window.__rstat.inc++; return oi.apply(this, arguments) };
  }
  window.__rstat.ev = {}; window.__rstat.inc = 0;
  CUR = 1; newGame('T', '#3366cc', {teams: 8, races: 8, money: 800, diff}); ensure(); G.cal[0] = tr; G.race = 0; G.wk = null;
  prep(); qAuto(); wkGo('st'); startRace();
  let g = 0; while ((!R || R.loading) && g++ < 900) await new Promise(r => setTimeout(r, 100));
  if (R.loading) return {tr, seed, error: 'loading'};
  if (typeof introEnd == 'function') introEnd(); R.intro = null; R.cd = 0; R.cd0 = 0; R.speed = 0; draw = function () {};
  const t1 = performance.now(); let n = 0; while (!R.done && n < 60 * 60 * 40) { step(1 / 60); n++ }
  const X = window.__rstat.ev;
  const sum = f => Object.keys(X).filter(f).reduce((a, k) => a + X[k], 0);
  const pen = {}; Object.keys(X).filter(k => k.startsWith('race:penalty:')).forEach(k => pen[k.slice(13)] = X[k]);
  return {tr, seed, laps: LAPS, done: !!R.done, secs: Math.round(n / 6) / 10, ms: Math.round(performance.now() - t1),
    inc: window.__rstat.inc, sc: X['race:sc'] || 0, vsc: X['race:sc:vsc'] || 0, red: R.redUsed ? 1 : 0, dnf: R.dnf.length,
    spin: X['race:spin'] || 0, pen: sum(k => k.startsWith('race:penalty')), penBy: pen, pit: X['race:pit'] || 0,
    err: window.__errors.slice(0, 3)} }
"""

def report(rows):
    ok = [r for r in rows if 'error' not in r and r.get('done')]
    bad = len(rows) - len(ok)
    n = len(ok)
    if not n:
        print('집계할 레이스가 없습니다'); return
    def st(k):
        v = sorted(r[k] for r in ok); return sum(v) / n, v[0], v[n // 2], v[-1]
    print('레이스 %d회 (미완주·로딩 실패 %d회 제외) · 트랙: %s' % (n, bad, ', '.join(sorted({r['tr'] for r in ok}))))
    print('%-22s %8s %5s %5s %5s' % ('사건(레이스당)', '평균', '최소', '중앙', '최대'))
    for k, nm in [('inc', '사고 시작(incStart)'), ('sc', 'SC'), ('vsc', 'VSC'), ('red', '적기'), ('dnf', '리타이어'), ('spin', '스핀'), ('pen', '페널티 알림'), ('pit', '피트 이벤트')]:
        a, lo, md, hi = st(k); print('%-22s %8.2f %5d %5d %5d' % (nm, a, lo, md, hi))
    scv = sum(r['sc'] + r['vsc'] for r in ok) / n
    red100 = sum(r['red'] for r in ok) / n * 100
    dnf = sum(r['dnf'] for r in ok) / n
    print('\n판정(제안 기준)   SC+VSC %.2f회/레이스 (0.3~1.2) %s · 적기 %.1f회/100경기 (≤5) %s · 리타이어 %.2f대/레이스 (0.5~2) %s' % (
        scv, '✓' if .3 <= scv <= 1.2 else '✗', red100, '✓' if red100 <= 5 else '✗', dnf, '✓' if .5 <= dnf <= 2 else '✗'))
    pb = {}
    for r in ok:
        for k, v in r['penBy'].items(): pb[k] = pb.get(k, 0) + v
    print('페널티 종류(레이스당 평균): ' + ' · '.join('%s %.2f' % (k, v / n) for k, v in sorted(pb.items(), key=lambda x: -x[1])[:8]))
    print('\n트랙별 평균        레이스 사고  SC  VSC 적기 리타이어 스핀 페널티')
    for t in sorted({r['tr'] for r in ok}):
        g = [r for r in ok if r['tr'] == t]; m = len(g); f = lambda k: sum(r[k] for r in g) / m
        print('%-18s %4d %6.2f %5.2f %4.2f %4.2f %6.2f %5.2f %5.2f' % (t, m, f('inc'), f('sc'), f('vsc'), f('red'), f('dnf'), f('spin'), f('pen')))
    print('실행 오류가 있었던 레이스: %d' % sum(1 for r in ok if r['err']))

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

def main():
    if REPORT:
        rows = []
        for f in REPORT: rows += json.load(open(f, encoding='utf-8'))
        report(rows); return
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0); rows = []
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(); pg = br.new_page()
            pg.goto('http://127.0.0.1:%d/index-test.html?screen=hub&seed=1' % port)
            pg.wait_for_function('window.TEST_READY===true', timeout=60000)
            for i in range(OFF, OFF + N):
                r = pg.evaluate(JS, [TRACKS[i % len(TRACKS)], 1000 + i, DIFF]); rows.append(r)
                print('  .. #%d %s %s' % (i, r.get('tr'), 'laps %s inc %s sc %s vsc %s red %s dnf %s %.0fs' % (r.get('laps'), r.get('inc'), r.get('sc'), r.get('vsc'), r.get('red'), r.get('dnf'), r.get('ms', 0) / 1000) if 'error' not in r else r['error']), flush=True)
            br.close()
    finally:
        srv.terminate()
    if OUT:
        old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else []
        json.dump(old + rows, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    report(rows)

if __name__ == '__main__':
    main()
