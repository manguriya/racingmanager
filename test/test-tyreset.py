#!/usr/bin/env python3
"""타이어 세트 규칙 시험 (개발 계획 S1-7). index-test.html 을 헤드리스 크로미움으로 열어 확인합니다.

  (1) 프랙티스 주행 → 쓴 세트 마모가 기록됨(v.m)
  (2) 새 세트가 없으면 레이스 시작 마모 = 기록된 가장 덜 닳은 쓴 세트 (예전 8% 고정이 아님)
  (3) 전략 경고에 '새 세트 모자람 · 쓴 세트 시작 마모' 문구
  (4) Q2 에서 '쓴 세트 재사용' → 새 세트 수 그대로, 쓴 세트 마모 증가, 어택 기록에 쓴 세트 표시
  (5) 세션당 새 세트 제한(TSC.sessNew=1): 같은 FP 세션의 두 번째 주행은 쓴 세트
  (6) 옛 주말(v.m·v.sn 없음)에서도 오류 없이 따라잡음
  (7) AI 팀도 같은 규칙(예선 뒤 마모 기록이 생김)
사용: python3 test/test-tyreset.py     종료 코드: 실패가 있으면 1 (저장은 메모리 저장소)"""
import os, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
RESULTS = []

def ok(name, cond, detail=''):
    RESULTS.append(bool(cond))
    print(('PASS  ' if cond else 'FAIL  ') + name + (('  — ' + str(detail)) if detail else ''))

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

JS = r"""
() => {
  const out = {};
  const stub = () => {}; hub = fpView = qView = prepView = pre = stub; window.alert = stub; window.confirm = () => true;
  const rs = s => { let a = s >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } };
  const fresh = () => { for (let sd = 77; sd < 140; sd++) { rs(sd); CUR = 1; newGame('T', '#3366cc', {teams: 8, races: 8, money: 800, diff: 'normal'}); ensure(); G.cal[0] = 'monza'; G.race = 0; G.wk = null; newWk(); buildTrack(TI(G.cal[G.race % RACES])); if (!wetTyre(wx0())) break } ME().car = 95; tsInit(); return tsInv(0, 0) };   // 마른 주말만 사용
  // (1)(2)(3)
  let v = fresh(); const w = G.wk; w.fpp[0] = 'qs'; fpRun(0);
  const run = fpSS().runs[fpSS().runs.length - 1], k = run.tire;
  out.k = k; out.runWear = run.wear; out.carry = TSC.carry; out.maxW = TSC.maxW; out.m1 = tsM(v, k).slice();
  v.h[k] = 1; v.n[k] = 0;                          // 남은 것은 방금 쓴 세트 1개뿐(새 세트 없음)
  const want = Math.min(...tsM(v, k));
  const c = tsRaceInit({team: ME(), di: 0, tire: k});
  out.want = want; out.raceWear = c.wear; out.wearNot8 = Math.abs(c.wear - TSC.usedW) > 0.01;
  v.h[k] = 4; v.n[k] = 1; out.warn = tsWarn(0, k, [{l: 4, t: k}]);   // 보유 4(새 1 · 쓴 3, Q3 예약 1 제외) 중 새 세트가 모자라는 전략
  // (5) 세션당 새 세트 제한
  TSC.sessNew = 1; v = fresh(); G.wk.fpp[0] = 'qs'; const k5 = 'S', n0 = v.n[k5];
  fpRun(0); const n1 = v.n[k5]; G.wk.fpp[0] = 'qs'; fpRun(0);
  out.cap = {n0, n1, n2: v.n[k5], mLen: tsM(v, k5).length}; TSC.sessNew = 0;
  // (4)(7) 쓴 세트 재사용 + AI
  v = fresh(); const q = G.wk.q; fpClose(); qPrep(); [0, 1].forEach(di => { q.ps[di] = ['S', 'norm']; qAttempt(di) }); qRun();
  const di = [0, 1].find(i => { const x = q.e.find(e => e.ti == 0 && e.di == i); return x && qIn(x, q.seg) });
  if (di == null) out.reuse = null; else {
    qPrep(); q.ru = [true, true]; const vv = tsInv(0, di), nb = vv.n.S, mb = tsM(vv, 'S').slice().sort((a, b) => a - b);
    q.ps[di] = ['S', 'norm']; qAttempt(di);
    const ma = tsM(vv, 'S').slice().sort((a, b) => a - b), L = q.att[di];
    out.reuse = {nb, na: vv.n.S, mb, ma, used: !!(L[0] && L[0].used), len: L.length};
  }
  const ai = tsInv(1, 0); out.ai = {m: tsM(ai, 'S').length, used: ai.h.S - ai.n.S};
  // (6) 옛 주말
  v = fresh(); fpClose(); qPrep(); qRun(); delete v.m; delete v.sn;
  try { out.old = {len: tsM(v, 'S').length, used: v.h.S - v.n.S, wear: tsUsedWear(0, 0, 'S')} } catch (e) { out.old = {err: String(e)} }
  out.errs = window.__errors.slice(); out.lf = window.__lf.slice();
  return out }
"""

def main():
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(); page = br.new_page()
            page.goto('http://127.0.0.1:%d/index-test.html?screen=hub&seed=1' % port)
            page.wait_for_function('window.TEST_READY===true', timeout=60000)
            r = page.evaluate(JS); br.close()
    finally:
        srv.terminate()
    ok('(1) 프랙티스 주행 뒤 쓴 세트 마모가 기록됨', len(r['m1']) == 1 and r['k'] in 'SMH' and r['runWear'] > 3 and abs(r['m1'][0] - min(r['maxW'], r['runWear'] * r['carry'])) <= 1, (r['k'], r['m1'], r['runWear']))
    ok('(2) 새 세트가 없으면 가장 덜 닳은 쓴 세트 마모로 시작', abs(r['raceWear'] - r['want']) < 0.01, (r['raceWear'], r['want']))
    ok('(2) 시작 마모가 8% 고정이 아님', r['wearNot8'], r['raceWear'])
    ok('(3) 전략 경고에 쓴 세트 시작 마모가 표시됨', '쓴 세트' in r['warn'] and '시작 마모' in r['warn'], r['warn'])
    c = r['cap']
    ok('(5) 세션당 새 세트 1개 제한: 두 번째 주행은 쓴 세트', c['n1'] == c['n0'] - 1 and c['n2'] == c['n1'] and c['mLen'] == 1, c)
    ru = r['reuse']
    if ru is None:
        ok('(4) Q2 재사용 시험(진출한 드라이버 없음 — 건너뜀)', True)
    else:
        ok('(4) 쓴 세트 재사용: 새 세트 수 그대로', ru['na'] == ru['nb'], ru)
        ok('(4) 쓴 세트 마모가 늘어남', ru['ma'] and ru['mb'] and ru['ma'][0] > ru['mb'][0], ru)
        ok('(4) 어택 기록에 쓴 세트 표시', ru['used'] and ru['len'] == 1, ru)
    ok('(7) AI 팀도 마모 기록이 생김(쓴 세트 수와 일치)', r['ai']['m'] == r['ai']['used'], r['ai'])
    o = r['old']
    ok('(6) 옛 주말(v.m·v.sn 없음)을 오류 없이 따라잡음', 'err' not in o and o['len'] == o['used'], o)
    ok('오류·로드 실패 없음', r['errs'] == [] and r['lf'] == [], (r['errs'], r['lf']))
    bad = RESULTS.count(False)
    print('\n결과: %d개 중 %d개 통과' % (len(RESULTS), len(RESULTS) - bad))
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
