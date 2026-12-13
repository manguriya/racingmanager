/* ---------- track ---------- */
let CIRC=[];/* 트랙 데이터는 data/tracks.json (js/tracks.js 가 불러와 채움) */
const newCal=()=>CIRC.map((_,i)=>[Math.random(),i]).sort((a,b)=>a[0]-b[0]).slice(0,RACES).map(v=>CIRC[v[1]].id);
/* 일정(G.cal)은 트랙 id 배열. id→CIRC 인덱스/트랙 변환 도우미 */
let _tm=null,_tc=null;
const TI=id=>{if(_tc!==CIRC){_tc=CIRC;_tm=new Map(CIRC.map((t,i)=>[t.id,i]))}const i=_tm.get(id);return i==null?-1:i};
const trk=id=>CIRC[TI(id)];
const TK=()=>trk(G.cal[G.race%RACES]);
/* ---------- 코스 배율 GS (2026-12-12) ----------
   코스 모양(TR)을 가로·세로 GS 배로 키운다. 도로 폭·차량 크기·피트 건물은 그대로라서 '코스가 GS 배 길어진' 비율이 된다.
   게임 거리(s, TL=3600)와 속도·랩타임·타이어·경제 같은 시뮬레이션 값은 그대로 두었다 → 밸런스 변화 없음.
   화면에서는 s 1이 GS 만큼의 길이로 그려진다. s 를 '월드 길이'로 쓰는 그리기 코드는 s = 월드길이/GS 로 바꿔 쓸 것. */
const GS=2;
const PS=64;let PH=PS*3.5;/* 피트 차고 간격 / 차고 줄 반길이 */
let TNF=1;/* 점 좌표 → 코스 좌표(TR) 배율. 에디터 미리보기가 쓴다 (게임 동작에는 영향 없음) */
let TR=[],TL=0,S0=0,KN=[],CORN=[],BB={},XZONE=[],BR=[];/* BR: 다리(입체교차) 구간 [{a,b}] — 게임 거리(s) 기준. 데이터의 bridges 로 만든다 */
/* ---------- 트랙 마모 계수 (Phase 2 ②) ----------
   W = 형상 계수 × 노면 거칠기(abrasion, tracks.json 필드, 1=보통). 타이어 마모량에 곱한다 (race.js · weekend.js).
   형상 계수 = (1 + hiK×(급코너 비율 − hi0)) × (1 + cnK×(코너 수 − cn0))
     급코너 비율 = 코스 길이 중 곡률 |KN|>th 인 구간 비율 (KN 은 -1~1 로 정규화한 곡률), 코너 수 = 코스에서 찾은 코너(CORN)
   기본 트랙 36개의 평균이 1.0 이 되게 맞춰서 기존 타이어·경제 밸런스는 평균적으로 변하지 않는다. lo~hi 로 자른다. */
const TWR={th:.7,hi0:.083,hiK:1.2,cn0:9,cnK:.012,lo:.65,hi:1.45};
let TW={w:1,geo:1,ab:1,cn:0,hi:0};
function twCalc(ab){const n=KN.length;let k=0;for(const v of KN)if(Math.abs(v)>TWR.th)k++;
 const hi=k/n,cn=CORN.length,geo=(1+TWR.hiK*(hi-TWR.hi0))*(1+TWR.cnK*(cn-TWR.cn0)),a=typeof ab=='number'&&isFinite(ab)?ab:1;
 return{w:Math.max(TWR.lo,Math.min(TWR.hi,geo*a)),geo,ab:a,cn,hi}}
/* 지금 코스 상태(TR, TL …)를 건드리지 않고 트랙 1개의 마모 계수만 계산 (90ms 안팎이라 필요할 때만, 결과는 보관) */
const _tw=new WeakMap();
function trackWear(t){let v=_tw.get(t);if(v)return v;const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR];
 try{CIRC=[t];buildTrack(0);v=TW}catch(e){v={w:1,geo:1,ab:1,cn:0,hi:0}}finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR]=keep}
 _tw.set(t,v);return v}
const seeded=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};
function buildTrack(ti){const P=CIRC[ti].p;let d=[];for(let i=0;i<P.length;i+=2)d.push([P[i],P[i+1]]);
const SH=Math.max(0,Math.min(1,CIRC[ti].sh||0)),n=d.length;/* SH: 코너 선명도(0=기존 동작). 올리면 스무딩을 줄이고 최소 회전 반경을 낮춰 찍은 점의 모양에 가깝게 */for(let k=0;k<(SH>=.75?0:SH>=.4?1:2);k++)d=d.map((p,i)=>[0,1].map(j=>(d[(i+n-1)%n][j]+2*p[j]+d[(i+1)%n][j])/4));
const len=d.reduce((s,p,i)=>s+Math.hypot(p[0]-d[(i+1)%n][0],p[1]-d[(i+1)%n][1]),0),f=3600/len;TNF=f*GS;d=d.map(p=>[p[0]*f,p[1]*f]);
if(SH>0){/* 선명도>0: 구간 길이에 맞춘 접선(Hermite). 기본 Catmull-Rom 은 접선을 양옆 점 간격의 평균으로 잡아서, 코너 옆의 긴 직선이 코너 쪽으로 부풀어 휘었다.
  접선 방향은 이웃 점 방향, 크기는 '이 구간 길이' 기준 → 직선은 직선으로. 꺾임이 큰 점(45° 이상이면 SH 만큼)은 접선을 줄여 모서리를 살림 */
 const LN=(u,v)=>Math.hypot(v[0]-u[0],v[1]-u[1])||1e-9,ft=(a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]],th=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]));return 1-SH*Math.min(1,th/(Math.PI/4))};
 d=d.flatMap((p1,i)=>{const p0=d[(i+n-1)%n],p2=d[(i+1)%n],p3=d[(i+2)%n],sl=LN(p1,p2),ka=sl/LN(p0,p2)*ft(p0,p1,p2),kb=sl/LN(p1,p3)*ft(p1,p2,p3);
  return[0,1,2,3,4,5,6,7].map(k=>{const t=k/8,t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=-2*t3+3*t2,h3=t3-t2;return[0,1].map(j=>h0*p1[j]+h1*ka*(p2[j]-p0[j])+h2*p2[j]+h3*kb*(p3[j]-p1[j]))})})}
else d=d.flatMap((p1,i)=>{const p0=d[(i+n-1)%n],p2=d[(i+1)%n],p3=d[(i+2)%n];return[0,1,2,3,4,5,6,7].map(k=>{const t=k/8;return[0,1].map(j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t*t*t))})});
const M=d.length;
/* 입체교차(다리): 데이터 bridges 의 over/under 구간끼리는 겹침 방지(밀어내기)에서 제외 */
const BRG=CIRC[ti].bridges||[],bx=(i,j)=>BRG.some(b=>{const p=i/M,q=j/M;return(p>=b.over[0]&&p<=b.over[1]&&q>=b.under[0]&&q<=b.under[1])||(q>=b.over[0]&&q<=b.over[1]&&p>=b.under[0]&&p<=b.under[1])});
for(let it=0;it<500;it++){d=d.map((p,i)=>{const a=d[(i+M-10)%M],b=d[(i+10)%M],u=[p[0]-a[0],p[1]-a[1]],v=[b[0]-p[0],b[1]-p[1]],ang=Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]));
if(ang<=Math.hypot(...u)/(60/(1+2.5*SH)))return p;const l=d[(i+M-5)%M],r=d[(i+5)%M];return[(l[0]+2*p[0]+r[0])/4,(l[1]+2*p[1]+r[1])/4]});
if(it%8)continue;const push=[];for(let i=0;i<M;i+=8)for(let j=i+136;j<M;j+=8){if(M-j+i<136)continue;if(BRG.length&&bx(i,j))continue;const dx=d[j][0]-d[i][0],dy=d[j][1]-d[i][1],g=Math.hypot(dx,dy);if(g<96&&g>1)push.push([i,j,dx/g*(96-g)*.12,dy/g*(96-g)*.12])}
for(const[i,j,x,y]of push)for(let k=-24;k<=24;k++){const w=1-Math.abs(k)/25,A=d[(i+k+M)%M],B=d[(j+k+M)%M];d[(i+k+M)%M]=[A[0]-x*w,A[1]-y*w];d[(j+k+M)%M]=[B[0]+x*w,B[1]+y*w]}}
/* 마무리 스무딩: 선명도 0 은 예전 그대로(±3칸 90회). 선명도>0 은 점을 몇 개 찍었든 코너가 퍼지는 폭(σ, 코스 길이 3600 기준)이 같도록 ±1칸 횟수를 계산 — σ = 18 + 110(1−SH)²  (1.0→18, .8→22, .5→46). 너무 작으면 코너 감지가 잡음에 반응함 */
{const W=SH>0?1:3,IT=SH>0?Math.min(300,Math.round((18+110*(1-SH)**2)**2/(W*W*(3600/M)**2/2))):90;
for(let it=0;it<IT;it++)d=d.map((p,i)=>{const l=d[(i+M-W)%M],r=d[(i+W)%M];return[(l[0]+2*p[0]+r[0])/4,(l[1]+2*p[1]+r[1])/4]});}
const cum=[0];for(let i=1;i<=d.length;i++){const a=d[i-1],b=d[i%d.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
TL=cum[d.length];const N=800;TR=[];const FM=[];let j=0;for(let i=0;i<N;i++){const s=i*TL/N;while(cum[j+1]<s)j++;const a=d[j],b=d[(j+1)%d.length],f=(s-cum[j])/(cum[j+1]-cum[j]);FM.push((j+f)/d.length);TR.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
TR=TR.map(p=>[p[0]*GS,p[1]*GS]);/* 코스 배율 — 곡률(KN)·코너 판정은 각도 기준이라 영향 없음 */
const xs=TR.map(p=>p[0]),ys=TR.map(p=>p[1]);BB={x:Math.min(...xs),y:Math.min(...ys)};BB.w=Math.max(...xs)-BB.x;BB.h=Math.max(...ys)-BB.y;
const raw=[],at=i=>TR[(i+N)%N];for(let i=0;i<N;i++){const h1=Math.atan2(at(i)[1]-at(i-4)[1],at(i)[0]-at(i-4)[0]),h2=Math.atan2(at(i+4)[1]-at(i)[1],at(i+4)[0]-at(i)[0]);let dk=h2-h1;while(dk>Math.PI)dk-=6.2832;while(dk<-Math.PI)dk+=6.2832;raw.push(Math.max(-1,Math.min(1,dk/.3)))}
KN=raw.map((_,i)=>{let s=0;for(let k=-6;k<=6;k++)s+=raw[(i+k+N)%N];return s/13});
let i0=0,best=1e9;for(let i=0;i<N;i+=4){let s=0;for(let k=-100;k<=100;k++)s+=Math.abs(KN[(i+k+N)%N]);if(s<best){best=s;i0=i}}S0=i0/N*TL;
/* 시작선 직접 지정(start: 점 순서 비율 0~1, 생략=자동). 피트 레인·그리드는 시작선에 붙어 있어서 함께 옮겨진다 */
{const sf=CIRC[ti].start;if(typeof sf=='number'&&isFinite(sf)){const q=(((sf%1)+1)%1)*M,jj=Math.floor(q);S0=cum[jj]+(cum[jj+1]-cum[jj])*(q-jj);i0=Math.round(S0/TL*N)%N}}
{const runs=[];let st=-1;for(let k=0;k<=N;k++){const lo=k<N&&Math.abs(KN[(i0+k)%N])<.15;if(lo&&st<0)st=k;if(!lo&&st>=0){runs.push([st,k-1]);st=-1}}
if(runs.length>1&&runs[0][0]==0&&runs[runs.length-1][1]==N-1){const l=runs.pop();runs[0]=[l[0],runs[0][1]+N]}
const L=r=>r[1]-r[0];runs.sort((a,b)=>L(b)-L(a));XZONE=runs.filter(r=>L(r)>=38).slice(0,2).map(r=>({a:((r[0]+6)%N)/N*TL,b:((r[1]-6+N)%N)/N*TL}));
if(!XZONE.length){let b=0,bs=1e9;for(let k=0;k<N;k+=4){let q=0;for(let t=0;t<60;t++)q+=Math.abs(KN[(i0+k+t)%N]);if(q<bs){bs=q;b=k}}XZONE=[{a:(b%N)/N*TL,b:((b+60)%N)/N*TL}]}}
/* ---------- 코너 찾기 (2026-12-12 개선) ----------
   예전 방식은 곡률 봉우리마다 코너를 하나씩 세서, 헤어핀처럼 곡률이 꽉 찬(평탄한) 구간에서 같은 코너가 여러 개로 잡히고,
   바로 이어진 코너·시케인은 ±18칸 안에서 약한 쪽이 사라져 하나로 합쳐졌다.
   새 방식: ① 곡률 부호(좌/우)가 같고 |곡률|이 계속 TON 이상인 구간을 하나의 '코너 구간'으로 묶는다 (부호가 바뀌면 반드시 다른 코너)
            ② 구간 안의 봉우리 중 평탄한 꼭대기는 가운데 한 점으로 줄이고, 두 봉우리 사이 골이 낮은 쪽 봉우리의 80% 아래로 내려가야만 별개 코너로 본다 (10칸 이내는 무조건 하나)
            ③ 꼭대기 곡률이 PK 이상인 것만 코너로 인정.
   트랙 데이터에 ca(코너 위치 목록, 점 순서 비율 0~1)가 있으면 자동 감지 대신 그 위치를 그대로 코너로 쓴다 (에디터 '코너 표시' 도구).
   기본 트랙(author 'base')은 타이어 마모 계수(TWR)가 예전 감지 기준으로 맞춰져 있어서 예전 방식을 그대로 쓴다. */
const CA=CIRC[ti].ca,cs=[];
if(Array.isArray(CA)){const seen=new Set();for(const f of CA){if(typeof f!='number'||!isFinite(f))continue;const q=(((f%1)+1)%1)*M,jj=Math.floor(q),i=Math.round((cum[jj]+(cum[jj+1]-cum[jj])*(q-jj))/TL*N)%N;if(!seen.has(i)){seen.add(i);cs.push(i)}}}
else if(CIRC[ti].author==='base'){for(let i=0;i<N;i++){const a=Math.abs(KN[i]);if(a>.45){let mx=true;for(let k=-18;k<=18;k++)if(Math.abs(KN[(i+k+N)%N])>a)mx=false;if(mx)cs.push(i)}}}
else{const KS=raw.map((_,i)=>{let s=0;for(let k=-3;k<=3;k++)s+=raw[(i+k+N)%N];return s/7}),TON=.28,PK=.45,V=(b,q)=>Math.abs(KS[(b+q)%N]);let b0=-1;for(let i=0;i<N;i++)if(Math.abs(KS[i])<TON){b0=i;break}
 if(b0>=0)for(let k=0;k<N;){const i=(b0+k)%N;if(Math.abs(KS[i])<TON){k++;continue}
  const sg=Math.sign(KS[i]);let e=k;while(e<N&&Math.sign(KS[(b0+e)%N])==sg&&V(b0,e)>=TON)e++;
  const pk=[];for(let a=k;a<e;){let q=a;while(q+1<e&&Math.abs(V(b0,q+1)-V(b0,a))<1e-6)q++;const v=V(b0,a),l=a>k?V(b0,a-1):0,r=q<e-1?V(b0,q+1):0;if(v>=l&&v>=r){const c=(a+q)>>1;pk.push({a:c,v})}a=q+1}
  const m=[];for(const p of pk){const L=m[m.length-1];if(L){let vm=1e9;for(let u=L.a;u<=p.a;u++)vm=Math.min(vm,V(b0,u));
    if(p.a-L.a<10||vm>.8*Math.min(L.v,p.v)){if(p.v>L.v+1e-6){L.a=p.a;L.v=p.v}else if(Math.abs(p.v-L.v)<=1e-6)L.a=(L.a+p.a)>>1;continue}}m.push({a:p.a,v:p.v})}
  for(const p of m)if(p.v>=PK)cs.push((b0+p.a)%N);k=e}}
cs.sort((a,b)=>(a-i0+N)%N-(b-i0+N)%N);CORN=cs.map((i,n)=>{const a=Math.atan2(at(i+2)[1]-at(i-2)[1],at(i+2)[0]-at(i-2)[0]),sg=Math.sign(KN[i])||1;return{t:'T'+(n+1),x:TR[i][0]+(-Math.sin(a))*(-sg)*38,y:TR[i][1]+Math.cos(a)*(-sg)*38,f:FM[i]}});/* 다리 데크: over 구간 중 under 도로에 62 이내로 가까운 연속 구간(+여유)을 다리로 지정 */
BR=[];for(const b of BRG){const oa=cum[Math.round(b.over[0]*M)],ob=cum[Math.min(M-1,Math.round(b.over[1]*M))],ua=cum[Math.round(b.under[0]*M)],ub=cum[Math.min(M-1,Math.round(b.under[1]*M))],dm=new Array(N).fill(1e9);
for(let k=0;k<N;k++){const s=k*TL/N;if(s<oa||s>ob)continue;let m0=1e9;for(let m=0;m<N;m++){const u=m*TL/N;if(u<ua||u>ub)continue;const e=(TR[k][0]-TR[m][0])**2+(TR[k][1]-TR[m][1])**2;if(e<m0)m0=e}dm[k]=Math.sqrt(m0)}
let kc=0;for(let k=1;k<N;k++)if(dm[k]<dm[kc])kc=k;
if(dm[kc]<62){let lo=kc,hi=kc;while(lo>0&&dm[lo-1]<62)lo--;while(hi<N-1&&dm[hi+1]<62)hi++;BR.push({a:lo*TL/N-52/GS-S0,b:hi*TL/N+52/GS-S0})}}
TW=twCalc(CIRC[ti].ab);TW.pit=CIRC[ti].pit||null;TW.stands=CIRC[ti].stands||null;/* TW 에 실어 두면 미리보기의 상태 보관·복원을 그대로 탄다 */TW.f=FM/* 코스 점(800개) → 점 순서 비율. 에디터가 쓴다 */}
/* ---------- 피트 레인 위치 ----------
   값은 시작선 기준 게임 거리(s). a=입구(레인 시작, 음수) · z=출구(레인 끝, 양수) · c=차고 줄 중심. 트랙 데이터 pit:{in,out,box} 가 없으면 기존 위치 */
const PITM=50;/* 차고 줄 끝과 입구·출구 사이 최소 여유 */
function pitCalc(raw,tl,ph){const dz=ph+136/GS,max=Math.max(dz,tl/2-90),need=2*(ph+PITM);
 let a=Math.max(-max,Math.min(-60,raw?.in??-dz)),z=Math.min(max,Math.max(60,raw?.out??dz));
 if(z-a<need){const m=(a+z)/2;a=m-need/2;z=m+need/2}
 return{a,z,c:Math.max(a+ph+PITM,Math.min(z-ph-PITM,raw?.box??0)),side:raw?.side===-1?-1:1}}/* side: 진행 방향 1=오른쪽, -1=왼쪽 */
const pitG=()=>pitCalc(TW.pit,TL,PH);
/* 관중석 [{at: 가운데(시작선 기준 거리), len: 길이, side}]. 트랙 데이터에 없으면 출발선의 피트 반대편 1개, 빈 배열이면 없음 */
const standDef=(ph,pitSide)=>[{at:0,len:2*(ph+26/GS),side:-pitSide}];
const standList=()=>TW.stands??standDef(PH,pitG().side);
/* 관중석 종류·두께: q.kind 'g' = 노면 관람(잔디 위에 서서 봄), 생략 = 관중석(계단식 스탠드). q.rows = 두께(줄 수, 생략=관중석 4·노면 3).
   standRows: 줄 수, standOff: [안쪽, 바깥쪽] 도로 중심에서의 거리(옆으로) — 렌더(render.js)와 편집기(tracked.js)가 같이 쓴다 */
const STDM={g:{r0:114,dr:7,rows:3,max:14},s:{r0:64,dr:8,rows:4,max:10}};
const standRows=q=>{const c=STDM[q.kind==='g'?'g':'s'];return Math.max(1,Math.min(c.max,Math.round(q.rows||c.rows)))};
const standOff=q=>{const c=STDM[q.kind==='g'?'g':'s'],n=standRows(q);return[c.r0-4,c.r0-4+n*c.dr]};
const sWrap=(s,tl)=>((s+tl/2)%tl+tl)%tl-tl/2;
const inStand=(s,side,pad=30)=>standList().some(q=>q.side===side&&Math.abs(sWrap(s-q.at,TL))<q.len/2+pad);
function pos(s){s=(((s+S0)%TL)+TL)%TL;const x=s/TL*TR.length,i=Math.floor(x),f=x-i,a=TR[i%TR.length],b=TR[(i+1)%TR.length];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
/* ---------- 레이싱 라인 (서킷마다 한 번 계산) ----------
   중심선 위의 점들을 도로 폭(±RLN.w) 안에서 좌우로 옮겨, 가장 덜 휘는 길(아웃-인-아웃)을 찾는다.
   넓은 간격부터 좁은 간격 순으로 다듬어 긴 코너와 연속 코너를 함께 고려한다. 값은 중심선에서의 거리(+ = 진행 방향 오른쪽) */
const RLN={n:800,w:23,tr:null,off:null,s1:42,s2:120,a:3.2,b:2.6,late:14};/* s1·s2 = 정점/진입탈출 흐림 폭(거리), a·b = 세기, late = 정점을 뒤로 미루는 거리 */
function buildLine(){const n=RLN.n,ds=TL/n,C=[],H=[];
 for(let i=0;i<n;i++){const s=i*ds,a=pos(s-8),b=pos(s+8);H.push(Math.atan2(b[1]-a[1],b[0]-a[0]))}
 /* 부호 있는 곡률(오른쪽 + ): 진행 방향 각도 변화 / 거리. 0.022 가 급헤어핀 수준 */
 const wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
 const kap=new Float64Array(n);for(let i=0;i<n;i++)kap[i]=wr(H[(i+1)%n]-H[(i-1+n)%n])/(2*ds)/.022;
 /* 가우시안으로 흐린 곡률: 좁은 것(코너 한가운데=정점) − 넓은 것(코너 앞뒤=바깥에서 진입·탈출) → 아웃-인-아웃.
    정점은 곡률 최대 지점보다 LATE 만큼 뒤로 미뤄 탈출 가속을 일찍 한다 */
 const blur=(sg,sh)=>{const r=Math.ceil(3*sg/ds),w=[];let t=0;for(let k=-r;k<=r;k++){const v=Math.exp(-.5*(k*ds/sg)**2);w.push(v);t+=v}
  const o=new Float64Array(n),L=Math.round(sh/ds);for(let i=0;i<n;i++){let a=0;for(let k=-r;k<=r;k++)a+=w[k+r]*kap[((i-L+k)%n+n)%n];o[i]=a/t}return o};
 const g1=blur(RLN.s1,RLN.late),g2=blur(RLN.s2,0),o=new Float64Array(n);
 for(let i=0;i<n;i++){const x=RLN.a*g1[i]-RLN.b*g2[i];o[i]=RLN.w*Math.tanh(x)}
 RLN.tr=TR;RLN.off=o}
const RL=(d,q)=>{if(RLN.tr!==TR)buildLine();const f=(((d/TL)%1)+1)%1*RLN.n,i=f|0,a=RLN.off[i%RLN.n];return q*(a+(RLN.off[(i+1)%RLN.n]-a)*(f-i))};
const ks=s=>{const x=(((s+S0)%TL)+TL)%TL/TL*KN.length,i=Math.floor(x),a=KN[i%KN.length];return a+(KN[(i+1)%KN.length]-a)*(x-i)};
