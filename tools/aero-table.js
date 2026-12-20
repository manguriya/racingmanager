#!/usr/bin/env node
/* 윙·플로어 효과표 (개발 계획 S2-2). js/rd.js 의 aeroSplit 을 그대로 불러 부품 하나(또는 전체)를 올렸을 때의 효과를 계산합니다(난수·교통 없음).
   사용: node tools/aero-table.js [기준값 60]
   읽는 법: 코너 한계 = lat ∝ 다운포스² … race.js 의 135·pa³ 항(%) / 직선 = 최고속 항력 항(%) / X-모드 = 추가 가속 효과(%p)
            앞 타이어 마모(%) / 더티 에어 손실 계수(상대) / 기본 속도항 = (pE+pA)/2 의 pA 변화(%) */
const fs=require('fs'),src=fs.readFileSync(__dirname+'/../js/rd.js','utf8');
const a=src.indexOf('const AEF='),b=src.indexOf('function sync(');
const {AEF,aeroSplit}=new Function(src.slice(a,b)+';return{AEF,aeroSplit}')();
const base=+process.argv[2]||60,mk=(fw,rw,fl)=>({rd:{fw,rw,fl,aero:Math.round((fw+rw+fl)/3)}});
const B=aeroSplit(mk(base,base,base)),pa=x=>.93+x.ae*.0014;
const rows=[['fw +10',base+10,base,base],['rw +10',base,base+10,base],['fl +10',base,base,base+10],['세 개 +10(기존 aero +10)',base+10,base+10,base+10],
 ['fw +30',base+30,base,base],['rw +30',base,base+30,base],['fl +30',base,base,base+30]];
const pct=(x,y)=>((x/y-1)*100);
const P=(x,w,d,sg)=>((sg&&x>=0?'+':'')+x.toFixed(d)).padStart(w),pad=(t,w)=>{let n=0;for(const ch of t)n+=ch.charCodeAt(0)>255?2:1;return t+' '.repeat(Math.max(0,w-n))};
console.log('기준 fw=rw=fl='+base);
console.log(pad('변경',30)+'코너한계%  직선속%  X-모드%p  앞마모%  더티손실  기본속도%');
const R=[];
for(const [n,f,r,l] of rows){const S=aeroSplit(mk(f,r,l));
 const o={n,cor:pct(S.df**3,B.df**3),top:pct(S.drag,B.drag),x:(S.rw-B.rw)*AEF.xm*100,wr:pct(S.wear,B.wear),di:S.dirty,pa:pct(pa(S),pa(B))};R.push(o);
 console.log(pad(n,30)+P(o.cor,8,2,1)+P(o.top,9,2,1)+P(o.x,9,3,1)+P(o.wr,9,2,1)+P(o.di,9,3)+P(o.pa,10,2,1))}
const s=R[0].cor+R[1].cor+R[2].cor,t=R[3].cor;
console.log('\n코너 한계: 단일 +10 세 개의 합 '+s.toFixed(2)+'% vs 세 개 동시 '+t.toFixed(2)+'%  → '+(s/t*100).toFixed(0)+'%  (기준 80~120%)');
console.log('코너 한계, 총 +30점을 한 곳에 몰면: fw 올인 '+R[4].cor.toFixed(2)+'% · rw 올인 '+R[5].cor.toFixed(2)+'% · fl 올인 '+R[6].cor.toFixed(2)+'%  (고르게 '+t.toFixed(2)+'% 보다 모두 낮음 → 올인이 최선이 아님)');
