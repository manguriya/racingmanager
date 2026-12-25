#!/usr/bin/env python3
"""부품 고장 빈도 계측 (개발 계획 A-2). 시즌을 이어서 달려 내구도 누적까지 반영합니다.
 내 팀은 경기 전마다 내구도 60 미만 부품을 새것으로 바꿉니다. --nofix 를 붙이면 한 번도 바꾸지 않습니다.
 사용: python3 tools/fail-stat.py [--seasons 1] [--races 8] [--seed 1000]   (8경기 시즌 1개에 약 2~3분)"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
def arg(k, d): return int(sys.argv[sys.argv.index('--' + k) + 1]) if '--' + k in sys.argv else d
JS = r"""async([seed,races,nofix])=>{window.alert=()=>{};window.confirm=()=>true;
 let s=seed>>>0;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const X={fail:{},n:0,cars:0,dnfPart:0,dnf:0,meFail:0},of=partFail,ow=partWearOut;
 partFail=function(c,n){X.fail[n]=(X.fail[n]||0)+1;X.n++;if(c.pl)X.meFail++;return of.apply(this,arguments)};
 partWearOut=function(c,dt){const d=c.dnf,r=ow.apply(this,arguments);if(!d&&c.dnf)X.wear=(X.wear||0)+1;return r};
 const oe=rEv;rEv=function(n,c,e){if(n=='race:dnf'){X.dnf++;const y=String(e&&e.why);(X.why||={})[y]=(X.why[y]||0)+1;if(e&&(e.why=='engine'||e.why=='mech'))X.dnfPart++}return oe.apply(this,arguments)};
 CUR=1;newGame('T','#3366cc',{teams:8,races,money:800,diff:'normal'});ensure();
 for(let i=0;i<races;i++){G.race=i;G.wk=null;
  [0,1].forEach(d=>{const p=parts(d);for(const n in PRT.list)if(!nofix&&p[n]<PRT.slow)partNew(d,n)});
  if(i==races-1)X.minPart=Math.round(Math.min(...[0,1].flatMap(d=>Object.values(parts(d)))));
  prep();qAuto();wkGo('st');startRace();let g=0;while((!R||R.loading)&&g++<900)await new Promise(r=>setTimeout(r,100));
  if(typeof introEnd=='function')introEnd();R.intro=null;R.cd=0;R.cd0=0;R.speed=0;const dr=draw;draw=function(){};
  let n=0;while(!R.done&&n<144000){step(1/60);n++}draw=dr;X.cars+=R.cars.length;R=null}
 X.err=window.__errors.slice(0,3);return X}"""
async def main():
    seasons, races = arg('seasons', 1), arg('races', 8)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--allow-file-access-from-files'])
        async def one(seed):
            pg = await b.new_page()
            await pg.goto(f'file://{ROOT}/index-test.html?screen=hub&seed=1')
            await pg.wait_for_function('window.TEST_READY===true', timeout=90000)
            return await pg.evaluate(JS, [seed, races, '--nofix' in sys.argv])
        L = await asyncio.gather(*[one(arg('seed', 1000) + i) for i in range(seasons)])
        await b.close()
    n = seasons * races
    parts = {}
    for x in L:
        for k, v in x['fail'].items(): parts[k] = parts.get(k, 0) + v
    s = lambda k: sum(x.get(k, 0) for x in L) / n
    print(json.dumps({'races': n, 'fail_per_race': round(s('n'), 2), 'my_fail_per_race': round(s('meFail'), 2), 'part_dnf_per_race': round(s('dnfPart'), 2),
                      'dnf_per_race': round(s('dnf'), 2), 'by_part': parts, 'why': [x.get('why') for x in L], 'my_min_part': [x.get('minPart') for x in L], 'errors': [e for x in L for e in x['err']]}, ensure_ascii=False))
asyncio.run(main())
