/* ---------- 예측선 (Phase 2 ⑦) ----------
   레이스 중 그래프의 '앞으로' 선을 만든다. 지금은 타이어 마모와 트랙 에볼루션,
   Phase 3 ② 에서 부품 내구도·고장 예측선도 같은 방식(랩별 [랩, 값] 배열)으로 붙인다.
   - 모든 함수는 화면을 건드리지 않고 [[랩, 값], …] 만 돌려준다 (그리는 쪽은 meta.js showChart)
   - 첫 점은 마지막 실제 값과 같아서 실제 선과 이어진다. 예측은 R.done 이후엔 쓰지 않는다 */
const PRD={lapsAvg:3,limit:25};   /* 마모율 평균에 쓸 최근 랩 수 · 타이어 한계(잔량 %) */

/* 지금까지 랩 평균 시간(시뮬 초). 예측의 마모·세척 계산용 */
function prdLapT(){const a=R.cars.filter(c=>!c.dnf&&c.last).map(c=>c.last);return a.length?a.reduce((x,y)=>x+y,0)/a.length:realLap(TK())/K}
/* 랩 l 의 마모 조건 계수: 노면 온도 × 비 (실제 마모식 race.js 와 같은 항) */
const prdCond=(tire,tt,rain)=>twFactor(tt)*tyreWearK(tire,rain);

/* ---- 타이어 마모: 잔량(%) 예측 ----
   최근 PRD.lapsAvg 랩의 랩당 마모를 '그 랩의 조건 계수'로 나눠 기본 마모율을 구하고,
   앞으로의 랩은 예보 노면 온도·예보 강우를 곱해 이어 간다.
   계획된 피트(내 팀 c.sp)가 있으면 그 랩 뒤로는 새 타이어(마모 계수 비율 반영)로 이어 간다. */
function tireForecast(c){
 const h=c.hist;if(!h.length||c.dnf||c.fin||R.done)return null;
 const d=[];for(let i=h.length-1;i>=0&&d.length<PRD.lapsAvg;i--){
  const prev=i?h[i-1].w:0;let v=h[i].w-prev,stop=false;if(v<0){v=h[i].w;stop=true}   /* 피트 직후 첫 랩은 0 에서 시작 */
  const tt=R.tth[h[i].l-1],rn=R.plan[h[i].l-1]||0,k=prdCond(c.tire,tt==null?R.tt:tt,rn);
  d.push((k>0?v/k:v)/(h[i].mw||1));if(stop)break}
 if(!d.length)return null;
 const base=d.reduce((x,y)=>x+y,0)/d.length,last=h[h.length-1],stops=(c.sp||[]).filter(s=>!s.done&&s.l>=last.l).sort((a,b)=>a.l-b.l);
 let tire=c.tire,md=c.mode,w=last.w,si=0;const pts=[[last.l,100-w]];let lim=null;
 for(let l=last.l+1;l<=LAPS;l++){
  const pit=stops[si]&&stops[si].l<l?stops[si]:null;
  let rate=base;
  if(pit){si++;tire=pit.t;md=pit.m||md;w=0;rate=base*TIRE[tire].w/TIRE[c.tire].w}else if(tire!=c.tire)rate=base*TIRE[tire].w/TIRE[c.tire].w;
  const k=prdCond(tire,wxFore(l),G.plan[l-1]||0);
  w=Math.min(100,w+rate*k*mdOf({drv:c.drv,mode:md}).w);
  const life=100-w;pts.push([l,life]);
  if(lim==null&&life<PRD.limit&&!pit)lim=l}
 return{pts,lim,pitL:stops.length?stops[0].l:null}}

/* ---- 트랙 에볼루션: 고무 % 예측 ----
   마른 랩: 달리는 차가 많을수록 쌓임(랩당 +달리는차/(전체차×랩수×EVO.laps))
   젖은 랩(예보 강우 > .15): 강우×EVO.wash×랩시간 만큼 씻김 */
function evoForecast(){
 if(R.done)return null;const l0=Math.min(LAPS,R.lead);let v=R.rubL??EVO.start;const pts=[[l0,v*100]];
 const lapT=prdLapT(),act=R.cars.filter(c=>!c.dnf&&!c.fin).length,N=R.cars.length;
 for(let l=l0+1;l<=LAPS;l++){const rn=G.plan[l-1]||0;
  if(rn>.15)v=Math.max(0,v-rn*EVO.wash*lapT);else v=Math.min(1,v+act/(N*LAPS*EVO.laps));
  pts.push([l,v*100])}
 return pts}
/* 접지 보너스(마른 타이어, %) — rubGrip 과 같은 식 */
const evoGrip=v=>EVO.grip*v*100;

/* ---- 부품 내구도 예측 (Phase 3 ② 준비) ----
   지금은 내구도가 레이스가 끝날 때(partFinish) 한꺼번에 깎인다. 이 함수는 '끝날 때 얼마가 될지'를 랩별로 미리 계산만 한다
   (게임 동작은 바꾸지 않음). 현재 주행 습관(공격 비중)과 예보 노면 온도를 반영하고, 같은 식 partK 를 쓴다.
   돌려주는 값: {eng:[[랩,값],…], gbx, chs, bat, slow: 성능 저하 구간에 들어가는 첫 랩, fail: 고장 급증 구간에 들어가는 첫 랩}
   Phase 3 ② 에서 고장 단계·'부품' 그래프 탭이 이 값을 그대로 쓴다 */
function partForecast(c){
 if(!c.pl||c.dnf||c.fin||R.done)return null;
 const p=c.pS||parts(c.di),A=c.pA||{eng:0,gbx:0,chs:0,bat:0},l0=Math.min(LAPS,c.lap),o={slow:null,fail:null};
 for(const n in PRT.list)o[n]=[];
 for(let l=l0;l<=LAPS;l++){
  const tf=wxFore(l),k=partK(c,Math.min(1,l/LAPS),tf);let mn=100;
  for(const n in PRT.list){const v=Math.max(0,p[n]-partRate(c.team,n,tf)*k+A[n]);o[n].push([l,v]);mn=Math.min(mn,v)}
  if(o.slow==null&&mn<PRT.slow)o.slow=l;if(o.fail==null&&mn<PRT.fail)o.fail=l}
 return o}
