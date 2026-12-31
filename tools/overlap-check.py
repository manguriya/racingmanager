#!/usr/bin/env python3
"""방호벽·펜스 겹침 검사: python3 tools/overlap-check.py [시작 끝]  → 트랙별 [펜스가 도로 위, 펜스끼리 교차, 타이어 도로 위] (playwright 필요)"""
import sys,json,pathlib
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parent.parent
JS="""id=>{teOpen(id);teRvBuild(teCheck());const R_=[0,0,0],S=[];
 const old=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR];CIRC=[trackToLegacy(teBtTrack(teCheck()))];buildTrack(0);
 for(const side of BRZ.FL||[])for(const run of side)for(let i=1;i<run.length;i++){const a=run[i-1],b=run[i];if(roHit((a[0]+b[0])/2,(a[1]+b[1])/2,36))R_[0]++;S.push([a,b])}
 const o=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),G=new Map();
 S.forEach((s,i)=>{const k=Math.floor(s[0][0]/80),m=Math.floor(s[0][1]/80);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const j of G.get((k+u)+','+(m+v))||[]){const t=S[j];if(o(s[0],s[1],t[0])*o(s[0],s[1],t[1])<0&&o(t[0],t[1],s[0])*o(t[0],t[1],s[1])<0)R_[1]++}const K=k+','+m;(G.get(K)||G.set(K,[]).get(K)).push(i)});
 for(const t of BRZ.t)if(roHit(t.a,t.b,38))R_[2]++;
 [CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR]=old;return R_}"""
ids=json.load(open(ROOT/'data/tracks/index.json'))['tracks']
if len(sys.argv)>2: ids=ids[int(sys.argv[1]):int(sys.argv[2])]
with sync_playwright() as p:
    g=p.chromium.launch().new_page()
    g.goto((ROOT/'index-test.html').as_uri()+'?screen=editor&track=monza&seed=1');g.wait_for_function('window.TEST_READY===true',timeout=60000)
    for t in ids:
        try: print(t,g.evaluate(JS,t),flush=True)
        except Exception as e: print(t,'ERR',str(e)[:150],flush=True)
