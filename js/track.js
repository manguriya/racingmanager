/* ---------- track ---------- */
let CIRC=[];/* 트랙 데이터는 data/tracks.json (js/tracks.js 가 불러와 채움) */
const newCal=()=>tourCal('any',G&&G.cal);/* 실제 F1식 일정 (js/season.js). G.cal 이 있으면(다음 시즌) 대부분 유지 */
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
/* ---------- 코너 충실도 (2026-12-17) ----------
   설계한 도로 모양(찍은 점)이 헤어핀·급코너에서 밋밋하게 퍼지던 문제 수정. 원인은 ① 점을 미리 두 번 평균내는 스무딩(선명도<.4), ② 코너 반경을 60(3600 기준)으로 억지로 벌리는 완화,
   ③ 다른 도로와 96 안으로 가까우면 밀어내는 간격, ④ 마지막 ±3칸 90회 스무딩이었다. 선명도(sharp)가 없는 트랙은 SHD 를 쓰고, 밀어내기 간격은 PG 로 줄였다(도로 폭 66+연석이면 128(월드)로 충분).
   점 거리 오차: 평균 10.7→3.5, 최악 58.9→25 (36개 트랙 평균). */
const SHD=.75,PG=64;
const PS=56;/* 차 크기 CARSZ .88 에 맞춤 (64×.88) */let PH=PS*3.5;/* 피트 차고 간격 / 차고 줄 반길이 */
let TNF=1;/* 점 좌표 → 코스 좌표(TR) 배율. 에디터 미리보기가 쓴다 (게임 동작에는 영향 없음) */
let TR=[],TL=0,S0=0,KN=[],CORN=[],BB={},XZONE=[],BR=[],TRID='';/* BR: 다리(입체교차) 구간 [{a,b}] — 게임 거리(s) 기준. 데이터의 bridges 로 만든다 */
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
const RMIN=48;/* 바깥 연석(46.5)까지 접히지 않는 값 */
function roundTight(d,r){const M=d.length,h=r*.5,lim=h/r,len=(i,j)=>Math.hypot(d[j][0]-d[i][0],d[j][1]-d[i][1]);
 /* 결과는 예전 구현(전 점을 매 반복 다시 검사)과 완전히 같다. 다만 '이전 반복 이후 값이 바뀐 점이 창(±A.k..B.k) 안에 없는 점'은 판정이 그대로이므로 다시 계산하지 않는다.
    스즈카·오스틴처럼 급코너가 있어 반복이 많이 도는 트랙이 일정 화면을 열 때·경기 시작 때 ~0.8초 걸리던 것을 줄인다 */
 let wx=0,wy=0,wk=0;
 /* i 에서 dir 쪽으로 거리 h 떨어진 점(wx,wy)과 그 사이 점 수(wk) */
 const walk=(i,dir)=>{let l=0,k=0,a=i;while(k<M/4){const b=(a+dir+M)%M,g=len(a,b);k++;if(l+g>=h){const f=(h-l)/(g||1);wx=d[a][0]+(d[b][0]-d[a][0])*f;wy=d[a][1]+(d[b][1]-d[a][1])*f;wk=k;return}l+=g;a=b}wx=d[a][0];wy=d[a][1];wk=k};
 const Ak=new Int32Array(M),Bk=new Int32Array(M),bad=new Uint8Array(M),dirty=new Uint8Array(M).fill(1),mark=new Uint8Array(M),diff=new Int32Array(M+1),pc=new Int32Array(M+1);
 for(let it=0;it<1500;it++){let nb=0;
  for(let i=0;i<M;i++){if(dirty[i]){walk(i,-1);const ax=wx,ay=wy;Ak[i]=wk;walk(i,1);Bk[i]=wk;const p=d[i],u0=p[0]-ax,u1=p[1]-ay,v0=wx-p[0],v1=wy-p[1];bad[i]=Math.abs(Math.atan2(u0*v1-u1*v0,u0*v0+u1*v1))>lim?1:0}
   nb+=bad[i]}
  if(!nb)return;
  diff.fill(0);
  for(let i=0;i<M;i++)if(bad[i]){const n=Ak[i]+Bk[i]+1,s=(((i-Ak[i])%M)+M)%M;if(s+n<=M){diff[s]++;diff[s+n]--}else{diff[s]++;diff[M]--;diff[0]++;diff[s+n-M]--}}
  {let c=0;for(let i=0;i<M;i++){c+=diff[i];mark[i]=c>0?1:0}}
  for(let i=0;i<M;i++)if(mark[i]){const a=d[(i+M-1)%M],p=d[i],b=d[(i+1)%M];d[i]=[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]}
  /* 값이 바뀐 점(mark)이 창 안에 든 점만 다음 반복에 다시 계산 */
  pc[0]=0;for(let i=0;i<M;i++)pc[i+1]=pc[i]+mark[i];
  for(let i=0;i<M;i++){const n=Ak[i]+Bk[i]+1,s=(((i-Ak[i])%M)+M)%M;const e=s+n;dirty[i]=(e<=M?pc[e]-pc[s]:pc[M]-pc[s]+pc[e-M])>0?1:0}}}
const seeded=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646};
function buildTrack(ti){const P=CIRC[ti].p;let d=[];for(let i=0;i<P.length;i+=2)d.push([P[i],P[i+1]]);
const SH=Math.max(0,Math.min(1,CIRC[ti].sh||SHD)),n=d.length;/* SH: 코너 선명도(0=기존 동작). 올리면 스무딩을 줄이고 최소 회전 반경을 낮춰 찍은 점의 모양에 가깝게 */for(let k=0;k<(SH>=.75?0:SH>=.4?1:2);k++)d=d.map((p,i)=>[0,1].map(j=>(d[(i+n-1)%n][j]+2*p[j]+d[(i+1)%n][j])/4));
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
if(it%8)continue;const push=[];for(let i=0;i<M;i+=8)for(let j=i+136;j<M;j+=8){if(M-j+i<136)continue;if(BRG.length&&bx(i,j))continue;const dx=d[j][0]-d[i][0],dy=d[j][1]-d[i][1],g=Math.hypot(dx,dy);if(g<PG&&g>1)push.push([i,j,dx/g*(PG-g)*.12,dy/g*(PG-g)*.12])}
for(const[i,j,x,y]of push)for(let k=-24;k<=24;k++){const w=1-Math.abs(k)/25,A=d[(i+k+M)%M],B=d[(j+k+M)%M];d[(i+k+M)%M]=[A[0]-x*w,A[1]-y*w];d[(j+k+M)%M]=[B[0]+x*w,B[1]+y*w]}}
/* 마무리 스무딩: 선명도 0 은 예전 그대로(±3칸 90회). 선명도>0 은 점을 몇 개 찍었든 코너가 퍼지는 폭(σ, 코스 길이 3600 기준)이 같도록 ±1칸 횟수를 계산 — σ = 18 + 110(1−SH)²  (1.0→18, .8→22, .5→46). 너무 작으면 코너 감지가 잡음에 반응함 */
{const W=SH>0?1:3,IT=SH>0?Math.min(300,Math.round((18+110*(1-SH)**2)**2/(W*W*(3600/M)**2/2))):90;
for(let it=0;it<IT;it++)d=d.map((p,i)=>{const l=d[(i+M-W)%M],r=d[(i+W)%M];return[(l[0]+2*p[0]+r[0])/4,(l[1]+2*p[1]+r[1])/4]});}
/* 최소 회전 반경: 중심선이 도로 반폭보다 급하게 꺾이면 안쪽 가장자리가 접혀서, 그려지는 코너·주행선·고무 자국이 서로 어긋난다.
   그런 곳만 조금씩 둥글려 반경을 RMIN(월드) 이상으로 만든다 (나머지 구간은 그대로) */
roundTight(d,RMIN/GS);
const FT=typeof ftShape=='function'?ftShape(d,CIRC[ti].features):[];/* 시케인·헤어핀 전용 구간 (js/trackfeat.js) */
const cum=[0];for(let i=1;i<=d.length;i++){const a=d[i-1],b=d[i%d.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
TL=cum[d.length];const N=800;TR=[];const FM=[];let j=0;for(let i=0;i<N;i++){const s=i*TL/N;while(cum[j+1]<s)j++;const a=d[j],b=d[(j+1)%d.length],f=(s-cum[j])/(cum[j+1]-cum[j]);FM.push((j+f)/d.length);TR.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
TR=TR.map(p=>[p[0]*GS,p[1]*GS]);TRID=CIRC[ti].id;/* 코스 배율 — 곡률(KN)·코너 판정은 각도 기준이라 영향 없음 */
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
   (기본 트랙도 같은 방식을 쓴다 — 점 모양을 더 충실히 살리면 예전 봉우리 방식은 한 코너를 여러 개로 세었다. 타이어 마모는 트랙 abrasion 으로 맞춰 둠.) */
const CA=FT.length?ftCorners(CIRC[ti].ca,FT):CIRC[ti].ca,cs=[];
if(Array.isArray(CA)){const seen=new Set();for(const f of CA){if(typeof f!='number'||!isFinite(f))continue;const q=(((f%1)+1)%1)*M,jj=Math.floor(q),i=Math.round((cum[jj]+(cum[jj+1]-cum[jj])*(q-jj))/TL*N)%N;if(!seen.has(i)){seen.add(i);cs.push(i)}}}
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
TW=twCalc(CIRC[ti].ab);TW.feat=FT.length?ftDone(FT,cum,S0):null;TW.pit=CIRC[ti].pit||null;TW.stands=CIRC[ti].stands||null;TW.ro=CIRC[ti].runoff||null;/* TW 에 실어 두면 미리보기의 상태 보관·복원을 그대로 탄다 */TW.f=FM/* 코스 점(800개) → 점 순서 비율. 에디터가 쓴다 */}
/* ---------- 피트 레인 위치 ----------
   값은 시작선 기준 게임 거리(s). a=입구(레인 시작, 음수) · z=출구(레인 끝, 양수) · c=차고 줄 중심. 트랙 데이터 pit:{in,out,box} 가 없으면 기존 위치 */
const PITM=50;/* 차고 줄 끝과 입구·출구 사이 최소 여유 */
function pitCalc(raw,tl,ph){const dz=ph+136/GS,max=Math.max(dz,tl/2-90),need=2*(ph+PITM);
 let a=Math.max(-max,Math.min(-60,raw?.in??-dz)),z=Math.min(max,Math.max(60,raw?.out??dz));
 if(z-a<need){const m=(a+z)/2;a=m-need/2;z=m+need/2}
 const c=Math.max(a+ph+PITM,Math.min(z-ph-PITM,raw?.box??0));
 /* la·lz = 속도 제한 구간의 시작선·끝선(시작선 기준 게임 거리). 데이터 pit.lin·pit.lout, 없으면 기존 위치(입구 뒤 81·출구 앞 75). 차고 줄과 겹치지 않게 제한 */
 return{a,z,c,side:raw?.side===-1?-1:1,la:Math.max(a,Math.min(c-ph-12,raw?.lin??a+81/GS)),lz:Math.min(z,Math.max(c+ph+12,raw?.lout??z-75/GS)),...pitPts(raw,a,z,c,ph)}}/* side: 진행 방향 1=오른쪽, -1=왼쪽 */
/* 피트 길 노드: raw.path=[[s, 도로 중심에서 거리],…]. 노드가 있을 때만 기준점 목록(pts)을 만든다. 차고 구간은 66 으로 고정,
   차가 따라갈 수 있게 노드 사이 기울기를 제한한다. */
const PITN={min:48,max:220,slope:.42};
function pitPts(raw,a,z,c,ph){if(!raw?.path?.length)return null;const g0=c-ph-30,g1=c+ph+30;
 const N=raw.path.filter(q=>(q[0]>a+15&&q[0]<g0-10)||(q[0]>g1+10&&q[0]<z-15)).map(q=>[q[0],Math.max(PITN.min,Math.min(PITN.max,q[1])),1]);
 if(!N.length)return null;const P=[[a,36],...N,[g0,66],[g1,66],[z,36]].sort((p,q)=>p[0]-q[0]);
 const lim=(i,j)=>{if(!P[i][2])return;const d=Math.abs(P[i][0]-P[j][0])*GS*PITN.slope;P[i][1]=Math.max(P[j][1]-d,Math.min(P[j][1]+d,P[i][1]))};
 for(let i=1;i<P.length-1;i++)lim(i,i-1);for(let i=P.length-2;i>0;i--)lim(i,i+1);
 return{pts:P}}
/* 단조 3차 보간: 노드를 지나면서 튀지 않고 부드럽게 */
function pitInterp(P,s){const n=P.length;if(s<=P[0][0])return P[0][1];if(s>=P[n-1][0])return P[n-1][1];
 let i=0;while(s>P[i+1][0])i++;const sl=k=>(P[k+1][1]-P[k][1])/Math.max(1e-6,P[k+1][0]-P[k][0]),
 tan=k=>{if(k<=0||k>=n-1)return 0;const x=sl(k-1),y=sl(k);return x*y<=0?0:2*x*y/(x+y)},
 h=P[i+1][0]-P[i][0],t=(s-P[i][0])/h,t2=t*t,t3=t2*t;
 return(2*t3-3*t2+1)*P[i][1]+(t3-2*t2+t)*h*tan(i)+(3*t2-2*t3)*P[i+1][1]+(t3-t2)*h*tan(i+1)}
/* ---------- 피트 길 곡선 ----------
   중심선에서 옆으로 민 선은 급코너에서 접혀 꼬인다. 입구~차고, 차고~출구 구간은 화면 좌표의 매끈한 곡선으로 다시 만든다.
   at(s,o)=중심선 기준 좌표 → [x,y], lnAt(s)=기본 옆 거리. 반환: s → [x,y,방향] (구간 밖이면 null) */
function pitCurve(at,P,ph,path,lnAt){const g0=P.c-ph-30,g1=P.c+ph+30;
 const cross=(p,q,r,s)=>{const d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-9)return null;const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,u=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d;return t>0&&t<1&&u>0&&u<1?[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]:null};
 const seg=(a,b)=>{if(b-a<20)return null;const N=(path||[]).filter(q=>q[0]>a+10&&q[0]<b-10).sort((p,q)=>p[0]-q[0]);let V=[];
  if(N.length){/* 노드를 지나는 곡선(구심 Catmull-Rom) */
   const e=s=>at(s,lnAt(s)),C=[at(a-40,lnAt(a)),e(a),...N.map(q=>at(q[0],q[1]*P.side)),e(b),at(b+40,lnAt(b))];
   for(let i=1;i<C.length-2;i++){const p=[C[i-1],C[i],C[i+1],C[i+2]],t=[0];for(let k=1;k<4;k++)t[k]=t[k-1]+Math.max(1e-3,Math.sqrt(Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1])));
    const L=(A,B,i0,i1,u)=>[0,1].map(j=>(A[j]*(t[i1]-u)+B[j]*(u-t[i0]))/(t[i1]-t[i0]));
    for(let n=0;n<16;n++){const u=t[1]+(t[2]-t[1])*n/16,A=L(p[0],p[1],0,1,u),B=L(p[1],p[2],1,2,u),D=L(p[2],p[3],2,3,u);V.push(L(L(A,B,0,2,u),L(B,D,1,3,u),1,2,u))}}
   V.push(e(b))}
  else{for(let s=a;s<b;s+=5)V.push(at(s,lnAt(s)));V.push(at(b,lnAt(b)))}
  /* 접혀서 생긴 고리를 잘라낸다 */
  for(let i=0;i<V.length-3;i++)for(let j=V.length-2;j>i+1;j--){const x=cross(V[i],V[i+1],V[j],V[j+1]);if(x){V.splice(i+1,j-i,x);break}}
  for(let it=0;it<(N.length?4:30);it++)for(let i=2;i<V.length-2;i++)V[i]=[(V[i-1][0]+2*V[i][0]+V[i+1][0])/4,(V[i-1][1]+2*V[i][1]+V[i+1][1])/4];
  const cum=[0];for(let i=1;i<V.length;i++)cum.push(cum[i-1]+Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1]));
  return s=>{const d=(s-a)/(b-a)*cum[cum.length-1];let i=1;while(i<V.length-1&&cum[i]<d)i++;const f=Math.max(0,Math.min(1,(d-cum[i-1])/Math.max(1e-6,cum[i]-cum[i-1]))),p=V[i-1],q=V[i];
   return[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f,Math.atan2(q[1]-p[1],q[0]-p[0])]}};
 const E=seg(P.a,g0),X=seg(g1,P.z);return s=>s>P.a&&s<g0&&E?E(s):s>g1&&s<P.z&&X?X(s):null}
let _pitC={k:'',tr:null,f:null};
/* 피트 구역의 (s, 옆 거리) → [x,y,방향]. 구간 밖은 pt() 와 같다 */
function pitPt(s,off){const P=pitG(),r=sWrap(s,TL),path=TW.pit?.path,k=[P.a,P.z,P.c,P.side,PH,JSON.stringify(path||0)].join();
 if(_pitC.tr!==TR||_pitC.k!==k)_pitC={k,tr:TR,f:pitCurve((u,o)=>pt(u,o),P,PH,path,u=>pitLn(u,P))};
 const q=_pitC.f(r);if(!q)return pt(s,off);const d=off-pitLn(r,P);return[q[0]-Math.sin(q[2])*d,q[1]+Math.cos(q[2])*d,q[2]]}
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
   실제 도로 모양 위에서 '가장 덜 휘는 길'을 찾는다: 점마다 도로 폭(±RLN.w) 안에서 좌우로 옮겨 앞뒤 점과 이어지는 곡선이 가장 완만해지게 한다.
   넓은 간격(긴 코너·연속 코너의 큰 흐름)부터 좁은 간격 순으로 다듬으면 아웃-인-아웃, 시케인 가로지르기가 코스 모양대로 나온다.
   값은 중심선에서의 거리(+ = 진행 방향 오른쪽) */
const RLN={n:800,w:31,w1:26,tr:null,off:null,steps:[[24,300],[12,300],[6,300],[3,200],[1,60]],
 /* 2단계(횡G 최적화) 물리값 — race.js 의 drive() 와 같은 기준(게임 단위). lat 횡G 한계 · top 최고속 · acc 가속 · brk 제동(=drive 의 brake×.85) · vmin 하한 ·
    G 마디 간격(점) · M 평가 창(±마디) · S 반복 횟수 · d0→d1 마디 이동 폭(코스 단위) · sm 반복마다 섞는 이웃 비율. 다운포스(ak·ref·amin·amax)는 race.js 의 AEROG 가 있으면 그 값을 쓴다 */
 p:{lat:128,ak:.22,ref:100,amin:.82,amax:1.3,top:195,acc:90,brk:125,vmin:25,G:4,M:14,S:40,d0:4,d1:.5,sm:0,shape:.012,R:7},lt:null};
function buildLine(){const n=RLN.n,ds=TL/n,C=[],N=[],H=[];
 for(let i=0;i<n;i++){const s=i*ds,p=pos(s),a=head(s);C.push(p);H.push(a);N.push([-Math.sin(a),Math.cos(a)])}
 const o=new Float64Array(n),X=C.map(p=>p[0]),Y=C.map(p=>p[1]),W=RLN.w1;/* 1단계(곡률 최소)는 w1, 2단계는 w(연석 직전)까지 */
 for(const[h,its]of RLN.steps)for(let it=0;it<its;it++)for(let i=0;i<n;i++){
  const a=(i-2*h+2*n)%n,b=(i-h+n)%n,c=(i+h)%n,e=(i+2*h)%n,
   q=((4*(X[b]+X[c])-X[a]-X[e])/6-C[i][0])*N[i][0]+((4*(Y[b]+Y[c])-Y[a]-Y[e])/6-C[i][1])*N[i][1];
  o[i]=Math.max(-W,Math.min(W,o[i]+1.5*(q-o[i])));X[i]=C[i][0]+N[i][0]*o[i];Y[i]=C[i][1]+N[i][1]*o[i]}
 /* ---- 2단계: 횡G 한계로 랩타임을 직접 줄인다 ----
    위의 '가장 덜 휘는 길'은 출발점일 뿐이다. 실제로 빠른 길은 ① 코너 한계 속도 v=√(횡G 한계(v)/곡률) — 다운포스 때문에 빠를수록 한계가 커진다 ② 제동·가속 한계(마찰원)로 정해진다.
    점을 G 개마다 하나씩(마디) 좌우로 옮겨 보고, 그 점 앞뒤 ±M 마디 구간의 '속도 프로파일 → 주행 시간'이 줄어드는 쪽으로 이동한다(제동·가속이 이어지는 구간만 따로 계산해 빠르다).
    결과: 긴 직선 앞 코너는 탈출을 위해 늦은 에이펙스, 연속 코너·시케인은 가로질러 속도를 유지, 헤어핀은 깊게 진입해 늦게 돌아 나온다.
    마디 사이는 부드럽게(Catmull-Rom) 이어 800점으로 되돌린다 → 촘촘한 점에서 생기는 지그재그(곡률 계산의 빈틈)가 원천적으로 없다. */
 {const W=RLN.w,P=RLN.p,G=P.G,m=n/G,A=typeof AEROG!=='undefined'?{ak:AEROG.k,ref:AEROG.ref,amin:AEROG.min,amax:AEROG.max}:P,R2=A.ref*A.ref,aa=P.lat*(1-A.ak),bb=P.lat*A.ak/R2,
  vL=k=>{if(k<1e-7)return P.top;let v=k>bb*1.001?Math.sqrt(aa/(k-bb)):P.top;v=Math.min(v,P.top);const f=Math.max(A.amin,Math.min(A.amax,1+A.ak*(v*v/R2-1)));return Math.max(P.vmin,Math.min(P.top,Math.sqrt(P.lat*f/k)))},
  acc=v=>P.acc*Math.max(.12,1-.9*(v/P.top)**3),ix=i=>(i+m)%m,
  C2=[],N2=[],x2=new Float64Array(m),y2=new Float64Array(m),o2=new Float64Array(m),tgt=new Float64Array(m);
  for(let i=0;i<m;i++){C2.push(C[i*G]);N2.push(N[i*G]);o2[i]=o[i*G]}
   /* ---- 아웃-인-아웃 유도 목표 tgt(-1~1) ----
      점질량 모델은 정점이 연석에서 몇 px 떨어져도 시간이 거의 같아서 '온건한' 선이 나온다. 시간이 거의 같을 때만 작용하는 작은 보너스로 실제 레이싱 라인 모양을 고르게 한다:
      코너 안(정점)은 안쪽(+), 코너 앞·뒤(입구·출구)는 그 코너의 바깥쪽(−). 중심선의 방향 변화로 코너 세기(st)와 방향(sg)을 구한다 */
   {const a2=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a},sm2=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},
    st=new Float64Array(m),sg=new Float64Array(m),Rr=P.R;
    for(let i=0;i<m;i++){const d=a2(H[ix(i+1)*G]-H[ix(i-1)*G]),k=Math.abs(d)/(2*G*ds)/.022;st[i]=sm2((k-.15)/.6);sg[i]=Math.sign(d)}
    for(let i=0;i<m;i++){let bw=0,bs=0;for(let j=-Rr;j<=Rr;j++){const q=ix(i+j),w=st[q]*(1-Math.abs(j)/(Rr+1));if(w>bw){bw=w;bs=sg[q]}}
     tgt[i]=sg[i]*st[i]-bs*bw*(1-st[i])}}
  const K=new Float64Array(m),L=new Float64Array(m),VL=new Float64Array(m),V=new Float64Array(m),
  len=i=>{const j=ix(i+1);return Math.hypot(x2[j]-x2[i],y2[j]-y2[i])/GS},
  cv=i=>{const a=ix(i-1),c=ix(i+1),ax=x2[i]-x2[a],ay=y2[i]-y2[a],bx=x2[c]-x2[i],by=y2[c]-y2[i],d=Math.hypot(ax,ay)*Math.hypot(bx,by)*Math.hypot(x2[c]-x2[a],y2[c]-y2[a]);return d>1e-9?2*Math.abs(ax*by-ay*bx)/d*GS:0},/* 세 점을 지나는 원의 곡률(rad/코스 단위) */
  upd=i=>{for(let j=i-1;j<=i+1;j++){const q=ix(j);K[q]=cv(q);VL[q]=vL(K[q])}L[ix(i-1)]=len(ix(i-1));L[ix(i)]=len(ix(i))},
  all=()=>{for(let i=0;i<m;i++){K[i]=cv(i);VL[i]=vL(K[i]);L[i]=len(i)}},
  prof=()=>{let s=0;for(let i=1;i<m;i++)if(VL[i]<VL[s])s=i;V.set(VL);/* 가장 느린 점에서 시작하면 한 바퀴 이어 붙이기가 맞는다 */
   for(let t=1;t<=m;t++){const j=ix(s+t),p=ix(s+t-1);V[j]=Math.min(V[j],Math.sqrt(V[p]*V[p]+2*acc(V[p])*L[p]))}
   for(let t=1;t<=m;t++){const j=ix(s-t),q=ix(s-t+1);V[j]=Math.min(V[j],Math.sqrt(V[q]*V[q]+2*P.brk*L[j]))}},
  lap=()=>{let t=0;for(let i=0;i<m;i++)t+=2*L[i]/(V[i]+V[ix(i+1)]);return t},
  M=P.M,W2=2*M+1,vf=new Float64Array(W2),vb=new Float64Array(W2),
  wt=i=>{const a=ix(i-M);vf[0]=V[a];for(let k=1;k<W2;k++){const j=ix(a+k),p=ix(a+k-1);vf[k]=Math.min(VL[j],Math.sqrt(vf[k-1]*vf[k-1]+2*acc(vf[k-1])*L[p]))}
   vb[W2-1]=V[ix(a+W2-1)];for(let k=W2-2;k>=0;k--){const j=ix(a+k);vb[k]=Math.min(VL[j],Math.sqrt(vb[k+1]*vb[k+1]+2*P.brk*L[j]))}
   let t=0;for(let k=0;k<W2-1;k++)t+=2*L[ix(a+k)]/(Math.min(vf[k],vb[k])+Math.min(vf[k+1],vb[k+1]));return t},
  put=(i,v)=>{o2[i]=v;x2[i]=C2[i][0]+N2[i][0]*v;y2[i]=C2[i][1]+N2[i][1]*v;upd(i)};
  for(let i=0;i<m;i++){x2[i]=C2[i][0]+N2[i][0]*o2[i];y2[i]=C2[i][1]+N2[i][1]*o2[i]}
  all();prof();const t0=lap();
  for(let sw=0;sw<P.S;sw++){const d=P.d0+(P.d1-P.d0)*sw/(P.S-1);
   for(let i=0;i<m;i++){const o0=o2[i],bn=v=>-P.shape*tgt[i]*v/W;let best=o0,bt=wt(i)+bn(o0);
    for(const sg of[-d,d]){const v=Math.max(-W,Math.min(W,o0+sg));if(v===o0)continue;put(i,v);const t=wt(i)+bn(v);if(t<bt-1e-9){bt=t;best=v}}
    put(i,best)}
   const q=Float64Array.from(o2);for(let i=0;i<m;i++){const v=(1-2*P.sm)*q[i]+P.sm*(q[ix(i-1)]+q[ix(i+1)]);o2[i]=v;x2[i]=C2[i][0]+N2[i][0]*v;y2[i]=C2[i][1]+N2[i][1]*v}
   all();prof()}
  RLN.lt=[t0,lap()];
  /* 마디 → 800점: Catmull-Rom 보간 */
  for(let i=0;i<n;i++){const f=i/G,k=Math.floor(f),t=f-k,p0=o2[ix(k-1)],p1=o2[ix(k)],p2=o2[ix(k+1)],p3=o2[ix(k+2)];
   const v=.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t);o[i]=Math.max(-W,Math.min(W,v));X[i]=C[i][0]+N[i][0]*o[i];Y[i]=C[i][1]+N[i][1]*o[i]}}
 /* 헤어핀 표시(0~1): 같은 방향으로 크게 도는 구간. 여기서는 능력치가 낮아도 라인 폭이 크게 줄지 않는다 (RL·RLH) */
 const wr=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
 const kap=new Float64Array(n);for(let i=0;i<n;i++)kap[i]=wr(H[(i+1)%n]-H[(i-1+n)%n])/(2*ds)/.022;
 const hp=new Float64Array(n),sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},on=i=>Math.abs(kap[i%n])>.15?Math.sign(kap[i%n]):0;
 let s0=0;while(s0<n&&on(s0)&&on(s0)==on(s0+n-1))s0++;
 for(let k=0;k<n;){const sg=on(s0+k);if(!sg){k++;continue}let e=k,turn=0;while(e<n&&on(s0+e)==sg)turn+=Math.abs(kap[(s0+e++)%n])*.022*ds;
  const len=(e-k)*ds,w=sm((turn-1.57)/.87)*sm((450-len)/120);/* 450 이상으로 긴 코너는 제외 */
  if(w>0){const pad=Math.round((e-k)*.15);for(let j=k-pad;j<e+pad;j++){const u=(j-k)/(e-k),v=w*sm((u+.15)/.45)*sm((1.15-u)/.4),i=(s0+j+n)%n;if(v>hp[i])hp[i]=v}}
  k=e}
 /* 직접 그린 라인이 있으면 그것을 쓴다 (js/userlines.js) */
 const U=typeof USERLINE!=='undefined'&&!/[?&]myline=0/.test(location.search)&&USERLINE[TRID];
 if(U&&Math.abs(U.TL-TL)<TL*.01)for(let i=0;i<n;i++)o[i]=U.o[i];
 else if(!/[?&]real=0/.test(location.search)){const R2=cornerLine(n,ds,H,C,N,RLN.w);for(let i=0;i<n;i++)o[i]=.65*o[i]+.35*R2[i]}/* 랩타임 최적 라인에 코너 규칙 라인(js/realline.js)을 35% 섞는다. 끄기: &real=0 */
 o.hp=hp;RLN.tr=TR;RLN.off=o}
const RL=(d,q)=>{if(RLN.tr!==TR)buildLine();const f=(((d/TL)%1)+1)%1*RLN.n,i=f|0,a=RLN.off[i%RLN.n];const h=RLN.off.hp?RLN.off.hp[i%RLN.n]:0;/* 헤어핀에서는 능력치가 낮아도 라인 폭이 크게 줄지 않게 */return(q+(1-q)*.75*h)*(a+(RLN.off[(i+1)%RLN.n]-a)*(f-i))};
const RLH=d=>{RL(d,1);return RLN.off.hp?RLN.off.hp[((((d/TL)%1)+1)%1*RLN.n|0)%RLN.n]:0};
const ks=s=>{const x=(((s+S0)%TL)+TL)%TL/TL*KN.length,i=Math.floor(x),a=KN[i%KN.length];return a+(KN[(i+1)%KN.length]-a)*(x-i)};
