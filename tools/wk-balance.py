#!/usr/bin/env python3
"""프랙티스·예선 밸런스 측정 (개발 계획 S1-6). index-test.html 을 헤드리스 크로미움으로 열어
'주말(프랙티스 → 예선)'만 수백 번 돌립니다. 레이스는 돌리지 않습니다.

 정책(내 팀이 주말을 쓰는 방식)
   min     프랙티스 안 함 · 예선은 '바로 결과'(세션마다 1회 주행)
   qtry    프랙티스 안 함 · 예선은 시도 횟수를 모두 사용(Q1 3 · Q2 3 · Q3 2)
   fpset   프랙티스 3세션 × 20랩을 전부 '세팅 개선' · 예선은 바로 결과
   full    프랙티스 전부(세션당 15랩 세팅 개선 + 5랩 예선 시뮬) + 예선 시도 전부 (보통 공격성)
   fullatt full 과 같되 예선 공격성 '공격'
 필드
   --eq(기본 켬)  모든 팀의 차·스태프·드라이버 능력치를 내 팀과 같게 맞춤 → '같은 전력 AI' 와 비교
   --diff normal|hard   AI 판단력 iq 1 / 2 (hard 는 AI 도 세팅 보너스 aiSet 을 받음)
 보는 값
   폴 확률(차 1대당) · Q3 진출률 · 평균 그리드 · 세팅 진행도 · csEff(예선·경기 세팅 값) · 경기 그립 이득(%) · 점수 환산 이득
 사용: python3 tools/wk-balance.py [--n 200] [--diff normal,hard] [--staff 40,80] [--pol min,full] [--set "FPS.ref=24"] [--json]
 (게임 코드는 바꾸지 않고 읽기만 합니다. 저장은 메모리 저장소.)
"""
import json, os, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = sys.argv[1:]
def arg(k, d):
    return A[A.index('--' + k) + 1] if ('--' + k) in A and A.index('--' + k) + 1 < len(A) else d
N = int(arg('n', 200))
DIFFS = arg('diff', 'normal,hard').split(',')
STAFF = [int(x) for x in arg('staff', '40').split(',')]
POLS = arg('pol', 'min,qtry,fpset,full,fullatt').split(',')
AS_JSON = '--json' in A
SETS = [A[i + 1] for i, v in enumerate(A) if v == '--set' and i + 1 < len(A)]  # 예: --set "FPS.ref=24" (여러 번 가능, 게임 파일은 안 바뀜)

JS = r"""
async ([pol, diff, n, staff, eq]) => {
  hub = fpView = qView = prepView = pre = function(){};
  const TRACKS = ['monza','suzuka','monaco','spa-francorchamps','silverstone','interlagos','bahrain','imola'];
  const rs = s => { let a = s >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const SKEYS = ['pace','tm','brk','cor','ovt','def','wet','st','con','cmp','ene'];
  const P = {
    min:    {fp: null,   qtry: false, push: 'norm'},
    qtry:   {fp: null,   qtry: true,  push: 'norm'},
    fpset:  {fp: 'set',  qtry: false, push: 'norm'},
    full:   {fp: 'mix',  qtry: true,  push: 'norm'},
    fullatt:{fp: 'mix',  qtry: true,  push: 'att'}
  }[pol];
  const out = {pol, diff, staff, n, myPole: 0, aiPole: 0, myQ3: 0, aiQ3: 0, myPos: 0, aiPos: 0, myCars: 0, aiCars: 0,
    set: 0, eff: 0, qb: 0, accSum: 0, sc: 0, gap: 0, errs: [], tops: {}};
  for (let i = 0; i < n; i++) {
    rs(1000 + i);
    try {
      CUR = 1; newGame('T', '#3366cc', {teams: 8, races: 8, money: 800, diff});
      ensure(); G.cal[0] = TRACKS[i % TRACKS.length]; G.race = 0; G.wk = null;
      const me = ME();
      Object.keys(me.st).forEach(k => me.st[k] = staff);
      if (eq) G.teams.forEach((t, ti) => { if (t.me) return; t.car = me.car; t.crew = me.crew; Object.keys(me.st).forEach(k => t.st[k] = staff);
        t.drivers.forEach((d, di) => SKEYS.forEach(k => d[k] = me.drivers[di][k])) });
      newWk(); buildTrack(TI(G.cal[G.race % RACES]));  // 실제 화면(wkGo)처럼 트랙을 만들어야 타이어 마모(TL·WK)가 0이 아님
      const w = G.wk;
      if (P.fp) {
        for (let s = 0; s < 3; s++) {
          let guard = 0;
          while (w.fp === s && guard++ < 40) {
            let any = false;
            for (const di of [0, 1]) {
              if (fpN(di) < FPS.runs[0]) continue;
              const run = Math.floor(fpSS().laps[di] / 5);
              w.fpp[di] = (P.fp === 'set') ? 'set' : (run >= 3 ? 'qs' : 'set');
              const before = fpSS().laps[di]; fpRun(di); any = true;
              if (G.wk.fp !== s) break;
            }
            if (!any) break;
          }
          if (G.wk.fp === s) fpClose();
        }
      }
      const q = G.wk.q;
      if (P.qtry) {
        for (let s = 0; s < 3; s++) {
          qPrep();
          for (const di of [0, 1]) { q.ps[di] = ['S', P.push]; let g = 0; while (q.att[di].length < QTRY[s] && g++ < 6) qAttempt(di) }
          qRun();
        }
      } else { qAuto(); }
      const grid = qGrid(), e = G.wk.q.e;
      grid.forEach((x, k) => { const mine = x.ti === 0; const q3 = x.out == null;
        if (mine) { out.myCars++; out.myPos += k + 1; if (q3) out.myQ3++; if (k === 0) out.myPole++ }
        else { out.aiCars++; out.aiPos += k + 1; if (q3) out.aiQ3++; if (k === 0) out.aiPole++ } });
      [0, 1].forEach(di => { out.set += w.set[di]; out.eff += csEff(di); out.qb += w.qb[di];
        out.sc += csEff(di) * .1 + w.qb[di] * .8 });
    } catch (err) { out.errs.push(String(err && err.stack || err).slice(0, 300)); if (out.errs.length > 3) break }
  }
  return out }
"""

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

def main():
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    rows = []
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(); pg = br.new_page()
            pg.goto('http://127.0.0.1:%d/index-test.html?screen=hub&seed=1' % port)
            pg.wait_for_function('window.TEST_READY===true', timeout=60000)
            for st in SETS: pg.evaluate('() => {' + st + '}')
            for diff in DIFFS:
                for staff in STAFF:
                    for pol in POLS:
                        t0 = time.time()
                        r = pg.evaluate(JS, [pol, diff, N, staff, True])
                        r['sec'] = round(time.time() - t0, 1); rows.append(r)
                        if not AS_JSON:
                            print('  .. %s · %s · 스태프 %d · %s 완료 (%.0fs)%s' % (diff, pol, staff, pol, r['sec'], ' 오류 %s' % r['errs'][:1] if r['errs'] else ''), file=sys.stderr)
            br.close()
    finally:
        srv.terminate()
    if AS_JSON:
        print(json.dumps(rows, ensure_ascii=False)); return
    for diff in DIFFS:
        for staff in STAFF:
            print('\n=== 난이도 %s · 스태프 수준 %d · 주말 %d회 · 모든 팀 같은 전력 ===' % (diff, staff, N))
            print('정책      폴(내 차 1대당)  폴(AI 차 1대당)  배율   Q3 진출(내/AI)    평균 그리드(내/AI)  세팅 진행도  csEff  경기 그립 이득  점수 환산 이득')
            for r in [x for x in rows if x['diff'] == diff and x['staff'] == staff]:
                mc, ac = max(1, r['myCars']), max(1, r['aiCars'])
                mp, ap = r['myPole'] / mc * 100, r['aiPole'] / ac * 100
                nn = max(1, r['n'] - len(r['errs']))
                print('%-8s %8.1f%%      %8.1f%%      %5.2f  %5.0f%% / %3.0f%%   %6.1f / %4.1f   %9.1f  %7.1f   %8.2f%%     %8.2f' % (
                    r['pol'], mp, ap, (mp / ap if ap else float('nan')), r['myQ3'] / mc * 100, r['aiQ3'] / ac * 100,
                    r['myPos'] / mc, r['aiPos'] / ac, r['set'] / (nn * 2), r['eff'] / (nn * 2), r['eff'] / (nn * 2) * .012, r['sc'] / (nn * 2)))
            errs = [e for r in rows if r['diff'] == diff and r['staff'] == staff for e in r['errs']]
            if errs: print('오류:', errs[:2])

if __name__ == '__main__':
    main()
