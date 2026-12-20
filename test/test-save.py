#!/usr/bin/env python3
"""세이브 호환 시험 (개발 계획 S1-3). index-test.html 을 헤드리스 크로미움으로 열어 다섯 시나리오를 확인합니다.

  (a) 옛 세이브(cv6·cv7·cv8) → 현재 버전(cv9) 변환: 백업 키 생성, 트랙 리미트 경고 cutf 2 → 3, 팀·선수·자금·일정 동일
  (b) 현재 버전 저장 → 다시 열기 → 다시 저장 이 같은 내용인지
  (c) 더 높은 cv 세이브 거부: 불러오기·가져오기 모두 안내만 하고 슬롯은 그대로
  (d) 12-15~18 에 '처음 쓸 때 생성'되는 필드(K-15)가 없는 옛 주말에서 FP → 예선 → 전략 → 레이스 진행
  (e) 슬롯 3개 · JSON 내보내기/불러오기 왕복

사용: python3 test/test-save.py [--no-race] [--race-sec 120] [--write-fixtures]
  --no-race         (d) 에서 레이스 완주까지 돌리지 않음(레이스 시작·진행 몇 초만 확인)
  --race-sec N      (d) 레이스 완주를 기다리는 최대 시간(초, 기본 120)
  --write-fixtures  (a) 에서 만든 cv8·cv7·cv6 시험 세이브를 test/fixtures/ 에 저장
종료 코드: 실패가 있으면 1. 저장은 index-test.html 의 메모리 저장소에서만 일어나 실제 세이브를 건드리지 않습니다. """
import json, os, subprocess, sys, time, socket
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ARGS = sys.argv[1:]
NO_RACE = '--no-race' in ARGS
WRITE_FX = '--write-fixtures' in ARGS
RACE_SEC = int(ARGS[ARGS.index('--race-sec') + 1]) if '--race-sec' in ARGS else 120
RESULTS = []

def ok(name, cond, detail=''):
    RESULTS.append((name, bool(cond), detail))
    print(('PASS  ' if cond else 'FAIL  ') + name + (('  — ' + str(detail)) if detail else ''))

def free_port():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p

# 화면 문구를 가로채고 confirm 은 항상 '확인'
PREP_JS = """() => { window.__alerts = []; window.alert = m => { window.__alerts.push(String(m)); };
  window.confirm = () => true; return true; }"""

# 팀·선수·자금·일정 요약 (변환 전후 비교용)
SUMMARY_JS = """g => ({season: g.season, race: g.race, cal: g.cal.slice(), diff: g.diff,
  teams: g.teams.map(t => ({n: t.name, m: Math.round(t.money), car: t.car, d: t.drivers.map(d => d.name)}))})"""

def open_game(page, base, extra=''):
    page.goto(base + '/index-test.html?screen=hub&seed=1' + extra)
    page.wait_for_function('window.TEST_READY===true', timeout=60000)
    page.evaluate(PREP_JS)

def errs(page):
    return page.evaluate('({e: window.__errors.slice(), lf: window.__lf.slice()})')

def main():
    port = free_port()
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', ROOT],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    base = 'http://127.0.0.1:%d' % port
    try:
        with sync_playwright() as p:
            br = p.chromium.launch()
            try:
                run_all(br, base)
            finally:
                br.close()
    finally:
        srv.terminate()
    bad = [r for r in RESULTS if not r[1]]
    print('\n결과: %d개 중 %d개 통과%s' % (len(RESULTS), len(RESULTS) - len(bad), '' if not bad else ' · 실패 %d개' % len(bad)))
    sys.exit(1 if bad else 0)

def run_all(br, base):
    # ---------- (a) 옛 세이브 변환 ----------
    page = br.new_page(); open_game(page, base)
    ok('시작: 오류·로드 실패 없음', errs(page) == {'e': [], 'lf': []}, errs(page))
    r = page.evaluate("""() => {
      const out = {}; const sum = %s;
      const base = JSON.parse(JSON.stringify(G)); out.cvNow = G.cv ?? null; out.SAVE_VERSION = SAVE_VERSION;
      out.hasRules = !!G.rules; out.cutfNow = G.rules ? G.rules.cutf : null;
      out.fixtures = {};
      for (const [cv, slot] of [[8, 1], [7, 3], [6, 2]]) {
        const g = JSON.parse(JSON.stringify(base)); g.cv = cv;
        g.teams.forEach(t => { delete t.rd.fw; delete t.rd.rw; delete t.rd.fl; delete t.rd.cool }); /* cv8 이하에는 없던 필드 */
        if (g.rules) g.rules.cutf = 2; else g.rules = {cutf: 2};
        const raw = JSON.stringify(g); out.fixtures[cv] = raw;
        localStorage.setItem(slotKey(slot), raw);
        const before = sum(g); window.__alerts.length = 0;
        loadSlot(slot);
        const bk = 'pwm_bak' + cv + '_' + slotKey(slot), bkRaw = localStorage.getItem(bk);
        out['c' + cv] = {cv: G.cv, cutf: G.rules && G.rules.cutf, bk: !!bkRaw, bkCv: bkRaw ? JSON.parse(bkRaw).cv : null,
          bkCutf: bkRaw ? (JSON.parse(bkRaw).rules || {}).cutf : null, same: JSON.stringify(sum(G)) === JSON.stringify(before),
          rdOk: G.teams.every(t => t.rd.fw === t.rd.aero && t.rd.rw === t.rd.aero && t.rd.fl === t.rd.aero && t.rd.cool === t.car && Number.isFinite(t.rd.cool)),
          carSame: JSON.stringify(G.teams.map(t => t.car)) === JSON.stringify(base.teams.map(t => t.car)),
          alerts: window.__alerts.slice()};
      }
      return out }""" % SUMMARY_JS)
    ok('(a) SAVE_VERSION 은 9', r['SAVE_VERSION'] == 9, r['SAVE_VERSION'])
    c8 = r['c8']
    ok('(a) cv8 → cv9 변환 + 원본 백업(pwm_bak8_…)', c8['cv'] == 9 and c8['bk'] and c8['bkCv'] == 8, c8)
    ok('(a) cv8 → cv9: 프론트윙·리어윙·플로어 = 기존 공력, 냉각 = 팀 종합, 차량 종합 그대로(랩타임 동치)', c8['rdOk'] and c8['carSame'] and c8['same'], c8)
    c7 = r['c7']
    ok('(a) cv7 → cv9 변환', c7['cv'] == 9, c7)
    ok('(a) cv7 변환 시 경고 횟수 2 → 3', c7['cutf'] == 3, c7['cutf'])
    ok('(a) cv7 변환 전 원본 백업(pwm_bak7_…) 생성', c7['bk'] and c7['bkCv'] == 7 and c7['bkCutf'] == 2, c7)
    ok('(a) cv7 변환 전후 팀·선수·자금·일정 동일', c7['same'] and c7['rdOk'] and c7['carSame'])
    c6 = r['c6']
    ok('(a) cv6 → cv9 연쇄 변환', c6['cv'] == 9 and c6['cutf'] == 3, c6)
    ok('(a) cv6 원본 백업 생성', c6['bk'] and c6['bkCv'] == 6, c6)
    ok('(a) cv6 변환 전후 팀·선수·자금·일정 동일', c6['same'] and c6['rdOk'] and c6['carSame'])
    ok('(a) 변환 중 안내창·오류 없음', not c7['alerts'] and not c6['alerts'] and not c8['alerts'] and errs(page)['e'] == [], errs(page)['e'][:2])
    if WRITE_FX:
        fx = os.path.join(ROOT, 'test', 'fixtures'); os.makedirs(fx, exist_ok=True)
        for cv, raw in r['fixtures'].items():
            open(os.path.join(fx, 'save-cv%s.json' % cv), 'w', encoding='utf-8').write(raw)
        print('      (시험용 세이브 저장: test/fixtures/save-cv6.json, save-cv7.json, save-cv8.json)')
    page.close()

    # ---------- (b) 저장 → 다시 열기 → 다시 저장 ----------
    page = br.new_page(); open_game(page, base)
    r = page.evaluate("""() => {
      prep(); /* 주말까지 만들어서 더 많은 필드가 있는 상태로 */
      hub(); save(); const raw1 = localStorage.getItem(slotKey(1));
      G = null; R = null; loadSlot(1); save(); const raw2 = localStorage.getItem(slotKey(1));
      const a = JSON.parse(raw1), b = JSON.parse(raw2); const diff = [];
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) diff.push(k);
      return {same: raw1 === raw2, diff, kb: Math.round(raw1.length / 1024), cv: b.cv} }""")
    ok('(b) cv9 저장 → 다시 열기 → 다시 저장 이 완전히 같음', r['same'], '달라진 키: %s' % r['diff'] if not r['same'] else '%dKB' % r['kb'])
    ok('(b) 다시 열어도 cv9', r['cv'] == 9, r['cv'])
    ok('(b) 오류 없음', errs(page)['e'] == [], errs(page)['e'][:2])
    page.close()

    # ---------- (c) 더 높은 cv 거부 ----------
    page = br.new_page(); open_game(page, base)
    r = page.evaluate("""() => {
      const g = JSON.parse(JSON.stringify(G)); g.cv = 10; const raw = JSON.stringify(g);
      localStorage.setItem(slotKey(2), raw); const gBefore = JSON.stringify(G), curBefore = CUR;
      window.__alerts.length = 0; loadSlot(2);
      const out = {alert1: window.__alerts.slice(), gSame: JSON.stringify(G) === gBefore, curSame: CUR === curBefore, rawSame: localStorage.getItem(slotKey(2)) === raw,
        infoNew: !!(slotInfo(2) && slotInfo(2).new), noBackup: localStorage.getItem('pwm_bak10_' + slotKey(2)) === null};
      /* 가져오기도 막는지 */
      window.__alerts.length = 0; out.pack = JSON.stringify({app: 'RACING-MANAGER', format: 1, game: g}); return out }""")
    ok('(c) cv10 세이브 불러오기 거부 안내', len(r['alert1']) == 1 and 'cv10' in r['alert1'][0], r['alert1'])
    ok('(c) 거부 후 현재 게임·슬롯 원본 그대로', r['gSame'] and r['curSame'] and r['rawSame'])
    ok('(c) 슬롯 정보가 "더 새 버전"으로 표시, 백업은 만들지 않음', r['infoNew'] and r['noBackup'])
    r2 = page.evaluate("""async (pack) => {
      const before = localStorage.getItem(slotKey(3)); window.__alerts.length = 0;
      importFile(new File([pack], 'x.json'), 3); await new Promise(r => setTimeout(r, 400));
      return {alerts: window.__alerts.slice(), unchanged: localStorage.getItem(slotKey(3)) === before} }""", r['pack'])
    ok('(c) cv10 JSON 가져오기 거부, 슬롯 3 그대로', len(r2['alerts']) == 1 and 'cv10' in r2['alerts'][0] and r2['unchanged'], r2)
    r3 = page.evaluate("""() => { loadView(); const cards = [...document.querySelectorAll('.ld-c')];
      const c2 = cards[1], txt = c2 ? c2.innerText : '', btns = c2 ? [...c2.querySelectorAll('button')] : [];
      const cont = btns.filter(x => x.textContent.includes('이어'));
      /* 시작 화면의 '이어하기'가 열 수 없는 슬롯 2 를 고르지 않는지 */
      home(); const hb = [...document.querySelectorAll('.hm-b')].find(x => x.textContent.includes('이어하기'));
      return {cards: cards.length, warn: txt.includes('열 수 없어요'), contDisabledOrAbsent: cont.length === 0 || cont.every(x => x.disabled),
              homeContinue: hb ? hb.textContent.replace(/\\s+/g, ' ').trim() : null} }""")
    ok('(c) 불러오기 화면의 슬롯 2 에 "열 수 없어요" 표시, 이어하기가 막힘', r3['cards'] == 3 and r3['warn'] and r3['contDisabledOrAbsent'], r3)
    ok('(c) 시작 화면 이어하기가 열 수 없는 슬롯 2 를 가리키지 않음', r3['homeContinue'] is not None and '시험' not in r3['homeContinue'] and '테스트 팀' in r3['homeContinue'], r3['homeContinue'])
    ok('(c) 오류 없음', errs(page)['e'] == [], errs(page)['e'][:2])
    page.close()

    # ---------- (d) 늦게 생기는 필드가 없는 옛 주말 ----------
    LAZY = ['inv', 'tr', 'trq', 'rp', 'wf', 'pls', 'pa', 'tu']
    for stage in ('fp', 'st'):
        page = br.new_page(); open_game(page, base, '&races=8')
        info = page.evaluate("""([stage, LAZY]) => {
          prep(); if (stage === 'st') { wkGo('q'); qAuto(); wkGo('st'); }
          const had = LAZY.filter(k => G.wk && G.wk[k] !== undefined), hadSup = ME().supT !== undefined;
          LAZY.forEach(k => { delete G.wk[k]; }); delete ME().supT; save();
          G = null; R = null; loadSlot(1);
          return {had, hadSup, left: LAZY.filter(k => G.wk && G.wk[k] !== undefined), wkPh: G.wk && G.wk.ph} }""", [stage, LAZY])
        label = '프랙티스 단계' if stage == 'fp' else '전략 단계'
        ok('(d) %s에서 늦게 생기는 필드를 지우고 다시 열기' % label, errs(page)['e'] == [] and info['left'] == [],
           '지우기 전에 있던 필드: %s, 팀 supT %s' % (info['had'], info['hadSup']))
        steps = page.evaluate("""async (stage) => {
          const log = []; try {
            prep(); log.push('prep'); if (stage === 'fp') { wkGo('q'); log.push('q'); qAuto(); log.push('qAuto'); wkGo('st'); log.push('st'); }
            else { wkGo('st'); log.push('st'); }
            startRace(); log.push('startRace'); setSp(8);
          } catch (e) { return {log, err: String(e.stack || e)} }
          return {log, err: null} }""", stage)
        ok('(d) %s에서 이어서 예선·전략·레이스 시작까지 진행' % label, steps['err'] is None and errs(page)['e'] == [], steps['err'] or steps['log'])
        # 레이스 진행/완주 확인
        wait = 6 if NO_RACE else RACE_SEC
        t0 = time.time(); done = False; lap = None
        while time.time() - t0 < wait:
            st = page.evaluate("() => ({loading: !!(R && R.loading), done: !!(R && R.done), lead: R ? R.lead : null, laps: typeof LAPS === 'number' ? LAPS : null, t: R ? Math.round(R.t) : null})")
            lap = st
            if st['done']: done = True; break
            time.sleep(1.0)
        e = errs(page)
        if NO_RACE:
            ok('(d) %s 레이스 진행 몇 초 동안 오류 없음' % label, e['e'] == [] and e['lf'] == [], e['e'][:2])
        else:
            ok('(d) %s 레이스 완주(체커기)까지 오류 없음' % label, done and e['e'] == [] and e['lf'] == [],
               ('완주 못 함(제한 %ds): %s' % (wait, lap)) if not done else (e['e'][:2] if e['e'] else '%.0fs' % (time.time() - t0)))
        after = page.evaluate("""(LAZY) => ({fields: LAZY.filter(k => G.wk && G.wk[k] !== undefined)})""", LAZY)
        print('      (진행 뒤 다시 생긴 주말 필드: %s)' % after['fields'])
        page.close()

    # ---------- (e) 슬롯 3개 · JSON 왕복 ----------
    page = br.new_page(); open_game(page, base)
    r = page.evaluate("""async () => {
      const sum = %s, out = {};
      for (const i of [1, 2, 3]) { CUR = i; newGame('시험팀' + i, '#3366cc', {teams: 8, races: 8, money: 400 + i * 100, diff: 'normal'}); }
      out.slots = [1, 2, 3].map(i => { const v = slotInfo(i); return v && v.n + '/' + v.m });
      /* 내보내기 가로채기 */
      const grabbed = []; const oc = URL.createObjectURL; URL.createObjectURL = b => { grabbed.push(b); return 'blob:x' };
      CUR = 3; exportJSON(2); URL.createObjectURL = oc;
      const text = await grabbed[0].text(), pack = JSON.parse(text);
      out.pack = {app: pack.app, team: pack.meta.team, money: pack.meta.money, same: JSON.stringify(pack.game) === localStorage.getItem(slotKey(2))};
      /* 슬롯 1 로 가져오기 */
      const before = JSON.stringify(sum(pack.game)); window.__alerts.length = 0;
      importFile(new File([text], 'x.json'), 1); await new Promise(r => setTimeout(r, 500));
      const imp = JSON.parse(localStorage.getItem(slotKey(1)));
      out.imp = {same: JSON.stringify(sum(imp)) === before, full: JSON.stringify(imp) === JSON.stringify(pack.game), cur: CUR, alerts: window.__alerts.slice()};
      out.slots2 = [1, 2, 3].map(i => { const v = slotInfo(i); return v && v.n + '/' + v.m });
      return out }""" % SUMMARY_JS)
    ok('(e) 슬롯 3개에 서로 다른 게임 저장', r['slots'] == ['시험팀1/500', '시험팀2/600', '시험팀3/700'], r['slots'])
    ok('(e) JSON 내보내기 내용이 슬롯 원본과 같음', r['pack']['app'] == 'RACING-MANAGER' and r['pack']['same'], r['pack'])
    ok('(e) JSON 가져오기 후 팀·선수·자금·일정 동일', r['imp']['same'] and r['imp']['full'] and r['imp']['cur'] == 1 and not r['imp']['alerts'], r['imp'])
    ok('(e) 가져온 뒤 다른 슬롯은 그대로', r['slots2'] == ['시험팀2/600', '시험팀2/600', '시험팀3/700'], r['slots2'])
    ok('(e) 오류 없음', errs(page)['e'] == [], errs(page)['e'][:2])
    page.close()

if __name__ == '__main__':
    main()
