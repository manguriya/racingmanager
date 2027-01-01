/* ---------- 사고 시스템: 코스 이탈 · 스핀 · 방호벽 충돌 · 파손 · 수습 (2026-12-18) ----------
   스핀·브레이킹 실수·접촉·고장이 나면 incStart(c, 종류, 이유) 가 차의 '미끄러짐 경로'를 한 번에 미리 계산한다.
   · 월드 좌표에서 속도·노면(트랙/연석/포장 런오프/자갈/잔디)별 마찰로 감속하며 직진 → 코너가 휘어 있어 바깥으로 밀려난다
   · 방호벽(roB) 에 닿으면 법선 속도(km/h)로 충격량을 매기고 튕겨 나온다 → 경(1)·중(2)·대(3)·심각(4) 단계
   · 결과: 스스로 복귀 / 자갈에 박힘(견인) / 파손 리타이어(견인·크레인) / 트랙 위 정차
   · 경로를 시간순으로 재생하고(incTick), 충돌 순간 파편·불꽃·파손·리타이어 처리
   · 정차 뒤에는 마셜(달려옴)·견인차(크레인 역할)·메디컬카가 출동해 차를 치운다 (incCrew…). 치워질 때까지 SC·VSC 해제 보류
   · SC·VSC·적기는 사고의 정도로 결정(incCall). 가벼운 코스 이탈은 옐로만.
   차 상태: c.ix = {kind,S(경로),O(결과),st:'slide'|'rest'|'wait'|'crew'|'gone',hot,crew…}. 세이브 변경 없음.
   · 파편(deb)은 SC·VSC·적기 동안 마셜이 포스트에서 달려 나와 직접 수거한다 (incSweep). 수거가 끝나기 전에는 SC·VSC·적기를 풀지 않는다 (debBusy)
   값은 INC 에서 조정. 차를 그리는 곳은 render.js (파손 차는 gone 전까지 그림), 작업조·파편은 incDraw(x,V). */
const INC={live:1,dt:.05,tmax:14,
 mu:{trk:1.05,curb:.95,pave:.9,grass:.55,grav:1.9},wetK:.45,lock:1.3,coast:.32,spinW:.05,
 hit:[14,40,78,125],/* 법선 속도 환산(km/h) 경계: 경·중·대·심각 */
 hitK:.7,react:1.6,towV:34,outV:16,men:58,age:110,debLife:70,
 pLock:.00090,/* 브레이킹 실수 확률 (S1-8 C안, 12-20: .0012 → .0009) */
 pSpin:.00072};/* 코너 이탈 스핀 기본 확률 (S1-8 C안, 12-20: race.js 의 .0009 를 상수로 빼고 -20%) */
/* 노면별 타이어 특성 (2026-12-19) — 실제 F1 의 노면 차이를 흉내 낸다
   mu   건조 마찰계수(타이어 한계, ×gA)        wet  강수 1 일 때 마찰이 줄어드는 비율
   lat  옆 마찰 배율 · lon 앞뒤(제동·구동) 배율   drag 속도에 비례하는 저항(1/초) — 자갈이 파고들어 세게 잡는 정도
   kick 이 노면으로 바뀔 때 차체를 흔드는 정도(요 각속도 충격)
   · trk  아스팔트 트랙: 가장 높은 접지. 비에 크게 떨어짐
   · curb 연석(페인트): 마른 날엔 조금 낮고, 젖으면 매우 미끄러움. 올라서면 차체가 튐
   · pave 포장 런오프: 트랙보다 약간 낮음. 젖으면 트랙과 비슷하게 미끄러움
   · grass 잔디: 마른 날도 낮고, 젖으면 거의 얼음. 제동이 거의 듣지 않아 길게 미끄러짐
   · grav 자갈 트랩: 파고드는 저항으로 속도가 높을수록 세게 잡음(제동력 증가). 비 영향은 작음.
         다만 빠른 속도로 들어가면 하부·서스펜션이 손상된다(incOutcome 의 gdm), 너무 빠르면 박힘 */
const INCSF={trk:{mu:1.05,wet:.45,lat:1,lon:1,drag:0,kick:0},
 curb:{mu:.95,wet:.62,lat:.95,lon:.95,drag:0,kick:.5},
 pave:{mu:.9,wet:.42,lat:.95,lon:.9,drag:0,kick:.06},
 grass:{mu:.65,wet:.5,lat:.95,lon:.7,drag:.01,kick:.14},
 grav:{mu:1.5,wet:.1,lat:1.1,lon:1.25,drag:.1,kick:.3}};
function incMu(sf,kind){const F=INCSF[sf]||INCSF.grav;let m=F.mu*(1-F.wet*Math.min(1,R.rain||0));if(kind==='lock'&&(sf==='trk'||sf==='curb'))m*=INC.lock;return m}
/* 파편 수거: n 동시 작업 마셜 수 · v 달리는 속도(px/s) · pick 줍는 시간(바퀴는 pickW) · react SC 선언 뒤 출동까지(초) · edge 이 안쪽(|off|)이 트랙 위
   · limit 이 시간(초)을 넘기면 강제 정리 · vscAfter/vscN 중립화 없이 트랙 위 파편이 이만큼 남으면 VSC 로 치운다 */
const INCSW={n:5,v:66,pick:1.1,pickW:2.6,react:5,edge:41,limit:170,vscAfter:6,vscN:3};
const incMD=()=>TK().km*1000/TL;/* d 한 칸이 실제 몇 m 인가 */
const incKmh=v=>v/GS*incMD()*3.6/K;/* 월드 px/s → km/h (게임 시간은 실제의 K 배 빠름) */
const incW=()=>R.ix||(R.ix={deb:[],fx:[],oil:[],haz:[],sw:[],n:0});
const incHot=c=>c.ix?c.ix.hot:(c.stopT>0&&!c.dnf);
const incBusy=()=>R&&R.cars.some(c=>c.ix&&c.ix.hot);
const incAng=a=>{a%=2*Math.PI;return a>Math.PI?a-2*Math.PI:a<-Math.PI?a+2*Math.PI:a};
/* 충격 흡수재(타이어·테크프로)가 놓인 곳은 그 트랙 쪽 면이 벽이다 — 펜스까지 뚫고 가지 않는다 (BRZ: js/barrier.js) */
const incPro=(s,sd)=>{if(typeof BRZ==='undefined'||BRZ.key!==TR)return 0;const n=Math.ceil(TL/2),k=(((Math.floor(((s%TL)+TL)%TL/2))%n)+n)%n;return BRZ.p[sd<0?0:1][k]||0};
const roF=(s,sd)=>roB(s,sd)-incPro(s,sd);
/* 노면 종류 */
/* rel = 트랙 방향에 대한 차체 각. 방호벽은 외곽선(모서리)이 닿아야 충돌 */
const incExt=rel=>carHalfL()*Math.abs(Math.sin(rel||0))+carHalfW()*Math.abs(Math.cos(rel||0));
function incSurf(s,off,rel){const a=Math.abs(off);if(a<=34)return'trk';
 const sd=off<0?-1:1,f=roB(s,sd);if(a+incExt(rel)>=roF(s,sd))return'wall';if(a<=39)return'curb';
 const fs=ftSurf(s,off);if(fs)return fs;
 const st=TK().roStyle||RO_AUTO[TK().id]||'classic',F=RO_STYLE[st]?RO_STYLE[st].f:.5,sp=39+(f-39)*F;
 return roGravAt(s,sd)?(a<sp?'pave':'grav'):(a<sp+(f-sp)*.5?'pave':'grass')}
/* ① 미끄러짐 경로 (스핀 · 브레이킹 실수) */
/* 스핀 차체 동역학 (2026-12-19): 차를 앞·뒤 두 축의 '자전거 모델'로 본다.
   · 상태: 속도 벡터(vx,vy) · 차체 각 b · 요 각속도 om · 앞바퀴 조향각 dl. 진행 방향(속도 벡터)과 차체 방향이 따로 움직인다.
   · 타이어: 축별 옆 미끄럼 속도에 따라 포화하는 옆 마찰력 Fy = −N·μ·tanh(옆속도/vs). 앞뒤 방향은 굴러가며 제동하는 정도(lam)만큼.
     마찰 원(앞뒤+옆 합력 ≤ μg)을 넘지 않게 줄인다. 옆으로 미끄러지는 차는 속도 벡터가 차체 축 쪽으로 휘며(곡선 궤적), 옆 마찰의 모멘트는
     앞뒤 축에서 거의 상쇄돼 고속에서는 회전이 오래 가고, 속도가 떨어지면 회전이 급히 죽는다(실제 스핀의 모습).
   · 단위: 길이는 실제 미터 × (GS/md) 픽셀, 시간은 게임 초(실제 × 1/K). gA 가 이미 K² 를 포함하므로 각가속도도 실제 × K² 가 된다.
   · 방향: 코너를 도는 방향(오버스티어 = 코너 안쪽으로 감김)이 대부분, 일부는 반대로 감김(카운터스티어 과다).
     처음 어긋남(c.sl)·차체 각(c.yaw)이 코너 안쪽이면 그쪽으로 감길 확률이 높아진다. 비·마모·공격적 모드일수록 거칠다. 값은 INCSP. */
const INCSP={wb:3.6,fa:.55,k2:.85,lam:.75,vs0:1.2,vsK:.035,react:.3,steerRate:5,steerMax:.45,
 into:.72,intoSl:.18,intoYaw:.1,om:[.4,1],slipB:[.05,.19]};
function incSpinStep(S,Q,h){
 const fx=Math.cos(S.b),fy=Math.sin(S.b),u=S.vx*fx+S.vy*fy,wl=-S.vx*fy+S.vy*fx,Vn=Math.hypot(S.vx,S.vy),vs=Math.max(Q.vs0,Q.vsK*Vn);
 let Fx=-Q.lam*Math.tanh(u/vs),Ff=-Q.lat*Q.nf*Math.tanh((wl+Q.A*S.om-u*Math.tan(S.dl))/vs),Fr=-Q.lat*(1-Q.nf)*Math.tanh((wl-Q.B*S.om)/vs);
 const tot=Math.hypot(Fx,Ff+Fr);if(tot>1){Fx/=tot;Ff/=tot;Fr/=tot}
 const Fy=Ff+Fr,m=Q.m;
 S.vx+=m*(Fx*fx-Fy*fy)*h;S.vy+=m*(Fx*fy+Fy*fx)*h;
 S.om+=m*(Q.A*Ff-Q.B*Fr)/Q.k2*h;S.b+=S.om*h}
/* 운전자: 처음 잠깐은 조향을 그대로 두고, 그 뒤 앞바퀴를 진행 방향 쪽으로 돌린다(카운터스티어). 뒤로 미끄러질 땐 손을 뗀다 */
function incSpinSteer(S,Q,t,dt){
 const fx=Math.cos(S.b),fy=Math.sin(S.b),u=S.vx*fx+S.vy*fy,wl=-S.vx*fy+S.vy*fx,Vn=Math.hypot(S.vx,S.vy);let tg=0;
 if(t<Q.react)tg=S.dl0;
 else if(u>.2*Vn)tg=Math.max(-Q.sm,Math.min(Q.sm,Math.atan2(wl+Q.A*S.om,Math.max(u,.25*Vn))*Q.skill));
 const d=tg-S.dl,r=Q.sr*dt;S.dl+=Math.max(-r,Math.min(r,d))}
function incSlide(c,kind){
 const md=incMD(),gA=9.8*K*K/md*GS,dt=INC.dt,k0=ks(c.d),sd=k0>0?-1:1,a0=head(c.d),p0=pt(c.d,c.off),spin=kind==='spin';
 let x=p0[0],y=p0[1],V=c.v*GS,w=Math.min(1,Math.abs(k0)/.6),
  ph=a0+Math.atan2(c.ov||0,Math.max(60,V))+(spin?sd*(.03+.09*Math.random()*w):0),b=a0+(c.yaw||0),om=0;
 let dd=c.d;const P=[],imp=[];let gEntry=0,sfEnd='trk',surf0=null,psf=null;
 /* 스핀: 동역학 상태와 초기 조건 */
 let S=null,Q=null;
 if(spin){
  const SP=INCSP,s=GS/md,Lw=SP.wb*s,A=SP.fa*Lw,B=(1-SP.fa)*Lw,
   kr=incAng(head(c.d+8)-head(c.d-8))/(16*GS)/* 지금 코너의 곡률(rad/px) */,cd=Math.sign(kr)||(Math.random()<.5?-1:1),
   into=Math.max(.5,Math.min(.95,SP.into+SP.intoSl*Math.sign(c.sl||0)*cd*Math.min(1,Math.abs(c.sl||0)/.15)+SP.intoYaw*Math.sign(c.yaw||0)*cd*Math.min(1,Math.abs(c.yaw||0)/.2))),
   dir=Math.random()<into?cd:-cd,/* 감기는 방향: 코너 안쪽(오버스티어)이 대부분 */
   agg=.75+.5*Math.random()+.25*Math.min(1,R.rain||0)+(c.mode=='push'?.12:0);
  b+=dir*(SP.slipB[0]+(SP.slipB[1]-SP.slipB[0])*Math.random())*(.4+.6*w);/* 꼬리가 먼저 빠지며 생기는 처음 어긋남 */
  om=V*kr*(dir===cd?1:.35)/* 코너를 돌던 각속도 */+dir*INC.spinW*(V/GS)*(SP.om[0]+(SP.om[1]-SP.om[0])*Math.random())*agg;
  Q={lat:1,drag:0,A,B,nf:1-SP.fa,k2:SP.k2*A*B,lam:SP.lam,vs0:SP.vs0*s*K,vsK:SP.vsK,m:gA,react:SP.react*(1-reaQ(c.drv))/K,sr:SP.steerRate*K,sm:SP.steerMax,
   skill:.45+.4*(((c.drv&&c.drv.cmp!=null)?c.drv.cmp:60)/100)+.3*reaQ(c.drv)};
  S={vx:V*Math.cos(ph),vy:V*Math.sin(ph),b,om,dl:c.steer||0,dl0:c.steer||0}}
 for(let tt=0;tt<INC.tmax;tt+=dt){
  if(spin){V=Math.hypot(S.vx,S.vy);ph=Math.atan2(S.vy,S.vx);b=S.b;om=S.om}
  /* 코스 좌표 찾기: 코너 안쪽·코스에서 멀리 떨어진 곳에서는 한 번에 크게 움직이면 엉뚱한 구간(맞은편·교차 구간)으로 튀므로
     한 걸음에 움직이는 양을 차의 이동 거리 안으로 제한하고 여러 번 나눠 맞춘다 */
  {let bud=(V*dt*1.5+6)/GS;for(let i=0;i<6;i++){const q=pos(dd),h=head(dd);let dl=((x-q[0])*Math.cos(h)+(y-q[1])*Math.sin(h))/GS;dl=Math.max(-bud,Math.min(bud,dl));dd+=dl;bud-=Math.abs(dl);if(Math.abs(dl)<.01||bud<=0)break}}
  const q=pos(dd),h=head(dd),ex=x-q[0],ey=y-q[1],off=-ex*Math.sin(h)+ey*Math.cos(h),sf=incSurf(dd,off,b-h);
  let rel=b-h;if(P.length){const pr=P[P.length-1].b;rel=pr+incAng(rel-pr)}
  P.push({d:dd,off,b:rel,V,sf,x,y,ang:b,st:spin?S.dl:undefined});sfEnd=sf;
  /* 노면이 바뀌는 순간(연석·잔디·자갈에 올라설 때) 차체가 튄다 */
  if(spin&&psf&&sf!==psf&&sf!=='wall'){const F=INCSF[sf];if(F&&F.kick)S.om+=(Math.random()*2-1)*F.kick*(.4+.6*Math.min(1,V/(330*GS/2)))}psf=sf;/* x,y,ang = 실제 월드 위치·방향. 코너 안쪽 바깥에서는 (d,off) 좌표가 접혀 튀므로 미끄러지는 동안은 이쪽으로 그린다 (c.wp). st = 앞바퀴 조향각 */
  if(sf==='grav'&&!gEntry)gEntry=incKmh(V);
  if(sf==='wall'){/* 방호벽: 충돌 기록은 3번까지만 남기지만, 벽 밖으로 빠져나가지 않도록 몇 번째 접촉이든 안쪽으로 되돌리고 튕긴다 */
   const sg=off<0?-1:1,nx=-Math.sin(h)*sg,ny=Math.cos(h)*sg,vx=V*Math.cos(ph),vy=V*Math.sin(ph),vn=vx*nx+vy*ny;
   if(vn>0){const tx=vx-vn*nx,ty=vy-vn*ny;const ty_=incPro(dd,sg)>0;/* 타이어 방호벽: 충격을 흡수해 덜 튕기고 충격도 약하다 */
    if(imp.length<3)imp.push({t:tt,vn:incKmh(vn),vt:incKmh(Math.hypot(tx,ty)),i:P.length-1,ty:ty_});
    const nvx=tx*(ty_?.6:.72)-(ty_?.07:.22)*vn*nx,nvy=ty*(ty_?.6:.72)-(ty_?.07:.22)*vn*ny;V=Math.hypot(nvx,nvy);ph=Math.atan2(nvy,nvx);
    om+=(Math.random()-.5)*7*Math.min(1,vn/300)}
   else V=Math.max(0,V-(INCSF.grav.mu*gA+INCSF.grav.drag*V)*dt);
   let push=Math.abs(off)+incExt(b-h)-(roF(dd,sg)-1);if(push>0){push=Math.min(push,V*dt*1.2+1);/* 이동 거리 안으로만 밀어낸다 *//* 타이어 구간 시작점에서 한 번에 튀지 않도록 한 걸음 이동 거리 안으로 제한 */x-=nx*push;y-=ny*push}
   if(spin){S.vx=V*Math.cos(ph);S.vy=V*Math.sin(ph);S.om=om}}
  else{const sk=sf==='wall'?'grav':sf,F=INCSF[sk],mu=incMu(sk,kind);
   if(spin){Q.m=mu*gA;Q.lat=F.lat;Q.lam=INCSP.lam*F.lon;Q.drag=F.drag}else V=Math.max(0,V-(mu*gA*F.lon+F.drag*V)*dt)}
  if(spin){/* 동역학 두 걸음(안정성) */
   incSpinSteer(S,Q,tt,dt);incSpinStep(S,Q,dt/2);incSpinStep(S,Q,dt/2);
   if(Q.drag){const kd=Math.max(0,1-Q.drag*dt);S.vx*=kd;S.vy*=kd}
   x+=S.vx*dt;y+=S.vy*dt;V=Math.hypot(S.vx,S.vy);if(V<3)break;continue}
  x+=V*Math.cos(ph)*dt;y+=V*Math.sin(ph)*dt;
  if(om){b+=om*dt;om*=Math.exp(-dt*(.5+(V<90?5:0)))}else b+=incAng(ph-b)*Math.min(1,dt*4);
  if(V<3)break}
 return{P,imp,gEntry,sfEnd,rest:P[P.length-1]}}
/* ② 고장: 서서히 속도가 줄며 코스 바깥으로 비켜 선다 */
function incCoast(c){
 const gA=9.8*K*K/incMD()*GS,dt=INC.dt,sd=(Math.abs(c.off)>8?Math.sign(c.off):(ks(c.d)>0?-1:1)),tg=sd*(46+Math.random()*10);
 let V=c.v*GS,d=c.d,off=c.off,vo=Math.max(-12,Math.min(12,c.ov||0));const P=[{d,off,b:Math.atan2(vo,Math.max(V,40)),V,sf:incSurf(d,off,Math.atan2(vo,Math.max(V,40)))}];/* 출발 지점부터 기록 — 첫 프레임에 한 칸 건너뛰지 않게 */
 for(let tt=0;tt<INC.tmax;tt+=dt){/* 옆으로 비키는 속도는 앞으로 가는 속도에 묶인다(차는 게걸음을 못 친다): 느려질수록 거의 직진 · 조향은 서서히 */
  const lim=Math.min(26,.22*V),want=Math.max(-lim,Math.min(lim,(tg-off)*1.6));vo+=(want-vo)*Math.min(1,dt*3);off+=vo*dt;
  /* 코너 바깥쪽 라인은 같은 d 간격이 더 먼 거리라서, d 로 속도를 주면 바깥에서 실제보다 빨리 달린다 → 지금 위치에서 d 1칸이 월드 몇 px 인지로 나눈다 */
  {/* 한 걸음에 월드에서 실제로 V·dt(앞으로 가는 성분) 만큼만 가도록 d 를 구한다. 출발점의 ppd 만 쓰면 코너 시작처럼 ppd 가 급히 변하는 곳에서 한 걸음 어긋나 화면 속도가 늘었다 줄었다(고무줄) 했다 */const q1=pt(d,off),q2=pt(d+.5,off),ppd=Math.max(.35*GS,Math.hypot(q2[0]-q1[0],q2[1]-q1[1])/.5),Vf=Math.sqrt(Math.max(0,V*V-vo*vo)),want=Vf*dt;let d2=d+want/ppd;for(let it=0;it<4;it++){const q=pt(d2,off),w=Math.hypot(q[0]-q1[0],q[1]-q1[1]);if(w<1e-6)break;d2=d+(d2-d)*Math.max(.5,Math.min(2,want/w))}d=d2}
  V=Math.max(0,V-INC.coast*gA*dt*(Math.abs(off)>39?2.2:1));P.push({d,off,b:Math.atan2(vo,Math.max(V,40)),V,sf:incSurf(d,off,Math.atan2(vo,Math.max(V,40)))});if(V<3)break}
 return{P,imp:[],gEntry:0,sfEnd:P[P.length-1].sf,rest:P[P.length-1]}}
/* ③ 결과 판정 */
function incOutcome(c,kind,S){
 const m=S.imp[0];let sev=0;
 if(m){const e=(m.vn+.12*m.vt)*INC.hitK*(m.ty?.72:1);sev=e>=INC.hit[3]?4:e>=INC.hit[2]?3:e>=INC.hit[1]?2:e>=INC.hit[0]?1:0;if(S.imp.length>1&&sev<4&&S.imp[1].vn>40)sev++}
 const wall=!!m,beach=!wall&&S.sfEnd==='grav'&&Math.random()<Math.min(.9,Math.max(0,(S.gEntry-70)/130)),
  mech=kind==='mech'||kind==='engine',dnf=mech||beach||(wall&&(sev>=3||(sev==2&&Math.random()<.5))),
  fire=(wall&&sev>=3&&Math.random()<.22*(sev-2))||(kind==='engine'&&Math.random()<.3);
 const gdm=(!wall&&!mech&&S.gEntry>0)?(Math.random()<Math.min(.85,Math.max(0,(S.gEntry-90)/170))?(S.gEntry>200?2:1):0):0;/* 자갈 트랩에 빠른 속도로 들어가면 하부·서스펜션 손상 */
 return{gdm,sev,wall,beach,mech,dnf,fire,onTrk:Math.abs(S.rest.off)<39,kmh:m?Math.round(m.vn):0}}
/* ④ 시작 */
function incStart(c,kind,why){
 if(!R||c.ix||c.escR||c.dnf||c.fin||c.ps||!(c.d>0))return false;
 const S=(kind==='mech'||kind==='engine')?incCoast(c):INC.live?incLive(c,kind):incSlide(c,kind),O=incOutcome(c,kind,S),X=incW(),T='#'+c.num+' '+c.code;
 c.ix={kind,why,S,O,t0:R.t,t:0,st:'slide',hot:true,age:0,hit:0,called:false,callAt:null,timer:0,crew:null,hs:new Set()};
 c.stopT=99;c.ov=0;c.lkT=c.lkR=0;/* 휠락 중에 사고로 넘어가면 타이머가 남아, 코스에 복귀한 뒤 휠락이 되살아나 옆으로 크게 튀었다 */c.dirty=c.slip=0;c.xm=c.ot=false;X.n++;
 if(kind==='spin')rEv('race:spin',c,{sc:false,lap:c.lap,why},T+' 스핀 ('+why+')',6);
 else if(kind==='lock')rEv('race:msg',c,{kind:'off'},T+' 코스 이탈 ('+why+')',5);
 else{c.dnf=true;R.dnf.push(c);
  rEv('race:dnf',c,{why:kind==='engine'?'engine':'mech',lap:c.lap},T+(kind==='engine'?' 엔진 블로우! 리타이어':' 기계 고장 — 코스 밖에 정차 · 리타이어'),6);
  if(kind==='engine'){X.oil.push({a:c.d,b:S.rest.d,live:true});c.ix.callAt=1.5}
  else c.ix.callAt=2}
 return true}
/* ⑤ 충돌 순간 */
function incImpact(c,m,n){
 const x=c.ix,O=x.O,T='#'+c.num+' '+c.code,p=c.wp||pt(c.d,c.off);
 incSparks(p[0],p[1],6+O.sev*4);
 if(n===0){
  if(typeof brHit==='function')brHit(c,O.sev,p);
  if(O.sev>=2)incDeb(c,O.sev*2,false,x);/* 잔 조각. 바퀴·윙 파편은 incVis 가 실제 부서진 부위만 만든다 */
  if(O.dnf){c.dnf=true;R.dnf.push(c);
   rEv('race:dnf',c,{why:'crash',lap:c.lap,kmh:O.kmh},T+' 방호벽 충돌 (약 '+O.kmh+'km/h) — '+(O.sev>=4?'대형 사고, 차량 심하게 파손':'파손으로 리타이어'),7)}
  else if(O.sev>=1)incDamage(c,O.sev,T+' 방호벽 접촉 (약 '+O.kmh+'km/h)',true);
  incVis(c,O.sev);if(O.fire)c.dm=(c.dm|0)|4096;
  else rEv('race:msg',c,{kind:'off'},T+' 방호벽에 살짝 접촉',4);
  if(c.pl)incPart(c,O.sev);
  if(x.callAt==null)x.callAt=x.t+1.2}
 else{if(typeof brHit==='function')brHit(c,1,p);incVis(c,1)}}
/* 파손 → 성능 저하 · 피트 */
/* 사고 때 차체 그림 파손 (c.dm 비트 — js/meta.js 'DM_BODY' 설명). 겹쳐 맞을수록 누적된다 */
function incVis(c,sev){if(!c||sev<1)return;const old=c.dm|0;let m=old;const r=Math.random,tip=side=>{m|=side?(r()<.5?1:2):(r()<.5?8:16)},scr=()=>{m|=r()<.5?64:128},
  wheel=()=>{const f=[0,1,2,3].filter(i=>!(m&(256<<i)));if(f.length)m|=256<<f[Math.floor(r()*f.length)]};
 if(sev===1){const q=r();if(q<.45)tip(true);else if(q<.65)tip(false);else scr()}
 else if(sev===2){tip(true);if(r()<.5)tip(false);if(r()<.6)scr();if(r()<.15)wheel()}
 else if(sev===3){if(r()<.7)m|=4;else{m|=3}if(r()<.5)m|=32;else tip(false);scr();if(r()<.6)wheel();if(r()<.4)m|=4096}
 else{m|=4|(r()<.6?32:24);m|=64|128|4096;wheel();if(r()<.5)wheel()}
 if((m&3)===3)m|=4;if((m&24)===24)m|=32;c.dm=m;incPartDeb(c,m&~old)}
function incDamage(c,sev,msg,noVis){if(!noVis)incVis(c,sev);
 const k=c.pl?.5:1;c.dmgK=Math.min(c.dmgK||1,1-(sev==1?rnd(.015,.04):rnd(.05,.12))*k);
 if(!c.pit&&!c.ps&&!c.fin){if(!c.pl){c.pit=true;c.nt=c.nt||c.tire}}
 if(c.pl||sev>=2)rEv('race:msg',c,{kind:'dmg'},msg+' — 앞날개 손상, 피트 권장',6)}
function incPart(c,sev){if(typeof partDmg!=='function')return;const a=[0,2,8,25,50][sev],b=[0,5,18,45,80][sev];if(a)partDmg(c,'사고',a,b)}
/* 파편: 트랙 위 파편은 지나가는 차를 펑크낼 수 있다 */
function incDeb(c,n,wheel,x){const X=incW();
 for(let i=0;i<n&&X.deb.length<48;i++){const wh=wheel&&i==0,sp=rnd(20,wh?95:70);
  X.deb.push({d:c.d,off:c.off,vd:(c.v*.35+sp*rnd(-1,1))*.7,vo:sp*rnd(-1,1)*1.5,a:rnd(0,6.28),w:wh?9:rnd(2.2,5.5),h:wh?9:rnd(1.4,3),
   col:wh?'#1b1c20':(Math.random()<.5?'#2a2d33':c.team.color),wh,sm:!wh&&sp<70&&n<=3,live:true,t:0,src:c})}}
function incSparks(x,y,n){const X=incW();for(let i=0;i<n&&X.fx.length<170;i++){const a=Math.random()*6.28,s=rnd(30,120);X.fx.push({k:'sp',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rnd(.15,.45),t:0,r:1})}}
function incPuff(k,x,y,vx,vy,r,life){const X=incW();if(X.fx.length<170)X.fx.push({k,x,y,vx,vy,r,life,t:0})}
/* 접촉(휠투휠) 뒤: 작은 파편·앞날개 손상 */
function incContact(f,v){if(!R)return;for(const q of[f,v]){if(!q||q.dnf||q.ix)continue;
 if(Math.random()<.35){incDamage(q,1,'#'+q.num+' '+q.code+' 접촉')}}}
/* ⑥ 매 프레임 */
function incWorld(dt){
 if(!R)return;const X=R.ix;if(!X&&!R.cars.some(c=>c.ix))return;const W=incW();
 for(const c of R.cars)if(c.ix)incTick(c,dt);
 rcRedCheck();
 /* 파편 */
 W.haz=[];
 for(const p of W.deb){if(!p.live)continue;p.t+=dt;
  const sp=Math.hypot(p.vd*GS,p.vo);
  if(sp>2){p.d+=p.vd*dt;p.off+=p.vo*dt;const f=Math.exp(-dt*2.6);p.vd*=f;p.vo*=f;p.a+=p.vd*dt*.4;const lim=roB(p.d,p.off<0?-1:1)-4;if(Math.abs(p.off)>lim){p.off=Math.sign(p.off)*lim;p.vo*=-.3}}
  if(p.t>(p.sm?25:INC.debLife)&&!(incNeutral()&&Math.abs(p.off)<INCSW.edge))p.live=false;/* 중립화(SC·VSC·적기) 중 트랙 위 파편은 마셜이 치울 때까지 남는다 */
  if(Math.abs(p.off)<38&&p.live)for(const c of R.cars){if(p.sw||c.ix||c.dnf||c.ps||c.fin||c.leak||!(c.v>30))continue;
   if(Math.abs(sWrap(c.d-p.d,TL))*GS<7&&Math.abs(c.off-p.off)<7){p.live=false;
    if(Math.random()<(p.wh?.3:p.w>=4?.1:.04)){c.leak=1;c.dmgK=Math.min(c.dmgK||1,.97);if(!c.ps){c.pit=true;c.nt=c.nt||c.tire}
     rEv('race:msg',c,{kind:'punct'},'#'+c.num+' '+c.code+' 파편 밟아 펑크 — 피트로',6)}}}}
 W.deb=W.deb.filter(p=>p.live);
 /* 오일 */
 W.oil=W.oil.filter(o=>o.live);
 if(W.oil.length&&!incNeutral())for(const c of R.cars){if(c.ix||c.dnf||c.ps||c.fin||!(c.v>60))continue;
  for(const o of W.oil)if(sWrap(c.d-o.a,TL)>0&&sWrap(c.d-o.b,TL)<0&&Math.abs(c.off)<36&&Math.random()<dt*.55*(1-.5*(c.drv.tm||50)/100)){if(incStart(c,'spin','오일')){c.ix.oil=o;o.n=(o.n|0)+1;/* 이 기름띠에 당한 차 수 — 적기 판정 */if(c.ix.O.sev>=3)o.bad=true}break}}
 /* 펑크 난 타이어는 급격히 닳는다 */
 for(const c of R.cars)if(c.leak&&!c.dnf&&!c.ps)c.wear=Math.min(100,c.wear+dt*9);
 /* 회피 대상: 트랙 위에 선 파손차·작업 차량 */
 for(const c of R.cars)if(c.ix&&c.ix.crew)for(const e of[c.ix.crew.truck,c.ix.crew.med])if(e&&Math.abs(e.off)<42)W.haz.push({d:e.d,off:e.off});
 incSweep(W,dt);
 incLeave(W,dt);
 /* 입자 */
 for(const f of W.fx){f.t+=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.k!=='sp'){const g=Math.exp(-dt*1.4);f.vx*=g;f.vy*=g}}
 W.fx=W.fx.filter(f=>f.t<f.life)}
/* 레이스 흐름이 쓰는 회피: 트랙 위 정차 차량·작업 차량 옆으로 비켜 지나간다 */
/* 사고 차 회피: 알아보는 시간·내다보는 거리·꺾는 힘이 능력치(incAware)를 따른다. 미끄러지는 중이면 어디로 갈지 보고 반대쪽으로 피한다 */
const INCEV={react:[.08,.45],look:[1.2,1.8],room:20,edge:40,dec:130,crawl:45};
function incEvade(c,to){
 if(c.ps||c.fin||c.dnf)return to;
 const aw=incAware(c),look=Math.max(170,c.v*GS*(INCEV.look[0]+INCEV.look[1]*aw));
 for(const h of R.cars){if(h===c||!h.ix||h.ix.st==='gone')continue;
  const ahead=sWrap(h.d-c.d,TL)*GS;if(ahead<-6||ahead>look||Math.abs(h.off)>52)continue;
  const x=h.ix,seen=x.seen||(x.seen={});if(seen[c.num]===undefined)seen[c.num]=R.t+(INCEV.react[0]+(INCEV.react[1]-INCEV.react[0])*(1-aw)*(.6+.8*Math.random()))/K;
  if(R.t<seen[c.num])continue;
  /* 도착할 때쯤의 옆 위치 예측 */
  let lat=0,hv=0;if(x.st==='slide'&&x.S.live){const o=x.S.P[Math.min(x.S.P.length-1,Math.floor(x.t/INC.dt))],a=head(h.d),k=K*GS/incMD();lat=(-o.vx*Math.sin(a)+o.vy*Math.cos(a))*k;hv=Math.max(0,(o.vx*Math.cos(a)+o.vy*Math.sin(a))*k/GS)}
  const T=Math.min(1,Math.max(0,ahead)/Math.max(40,(c.v-hv)*GS)),pr=Math.max(-48,Math.min(48,h.off+lat*T*(.35+.5*aw))),
   lo=Math.min(h.off,pr)-INCEV.room,hi=Math.max(h.off,pr)+INCEV.room;
  c.sm=(c.sm||1)*(1-.07*Math.max(0,1-ahead/look));
  if(to<=lo||to>=hi)continue;
  const E=INCEV.edge,okL=lo>=-E,okR=hi<=E;let go;
  if(okL&&okR)go=Math.abs(c.off-lo)+(lat<-8?-14:0)<Math.abs(c.off-hi)+(lat>8?-14:0)?lo:hi;/* 사고 차가 향하는 반대쪽을 선호 */
  else go=okL?lo:okR?hi:(h.off>0?-E:E);
  to=Math.max(-E,Math.min(E,go));c.evT=R.t+.5;c.evA=aw;
  if(c.off>lo+4&&c.off<hi-4){/* 아직 길이 겹친다: 닿기 전에 줄일 수 있는 속도까지 */
   const v=Math.sqrt(hv*hv+2*INCEV.dec*(.8+.4*aw)*Math.max(0,ahead-34)/GS);c.avCap=Math.min(c.avCap??1e9,Math.max(INCEV.crawl,v))}}
 return to}
function incAvoid(c,to){c.avCap=undefined;const X=R.ix;if(!X||c.ix)return to;
 for(const h of X.haz){const dl=sWrap(h.d-c.d,TL);if(dl>1&&dl<95&&Math.abs(to-h.off)<24){
  to=Math.max(-34,Math.min(34,h.off+(c.off>=h.off?1:-1)*26));c.sm=(c.sm||1)*(dl<60?.9:.97)}}
 to=incAvoidDeb(c,to,X);
 to=incEvade(c,to);
 return to}
/* 파편 회피 (능력치): 침착함·일관성·브레이킹 감각이 좋을수록 파편을 일찍·확실히 알아보고 비켜 간다.
   우천엔 시야가 나빠지고(우천 능력으로 완화), 못 알아본 파편은 그대로 밟는다. 값은 INCAV 에서 조정 */
const INCAV={look0:55,look1:120,see0:.3,see1:.65,gap:20,side:24,slow:.985};
function incAware(c){const d=c.drv,v=(cmpOf(d)*.5+(d.con??d.pace??50)*.3+(d.brk??50)*.2)/100;
 return Math.max(0,Math.min(1,v))*(1-.3*(R.rain||0)*(1-(d.wet??50)/100))}
function incAvoidDeb(c,to,X){
 if(!X.deb||!X.deb.length||c.ps||c.fin||c.dnf||!(c.v>30))return to;
 const aw=incAware(c),look=INCAV.look0+aw*INCAV.look1;
 for(const p of X.deb){if(!p.live||p.sw||Math.abs(p.off)>=38)continue;
  const dl=sWrap(p.d-c.d,TL)*GS;if(dl<2||dl>look)continue;
  /* 처음 시야에 들어올 때 한 번만 알아봤는지 정한다 */
  const sn=p.sn||(p.sn=new Set());if(!sn.has(c.num)){sn.add(c.num);if(!(Math.random()<INCAV.see0+INCAV.see1*aw)){(p.bl||(p.bl=new Set())).add(c.num)}}
  if(p.bl&&p.bl.has(c.num))continue;
  if(Math.abs(to-p.off)<INCAV.gap){let t=p.off+(c.off>=p.off?1:-1)*INCAV.side;if(Math.abs(t)>34)t=p.off-Math.sign(t)*INCAV.side;
   to=Math.max(-34,Math.min(34,t));c.sm=(c.sm||1)*INCAV.slow}}
 return to}
function incTick(c,dt){
 const x=c.ix,S=x.S,P=S.P,O=x.O;x.age+=dt;x.t+=dt;
 if(x.callAt!=null&&!x.called&&x.t>=x.callAt)incCall(c);
 if(x.st==='slide'){
  const f=x.t/INC.dt;if(S.live){while(!S.done&&P.length<f+3)S.step();incLiveJudge(c)}
    const i=Math.min(P.length-1,Math.floor(f)),j=Math.min(P.length-1,i+1),u=Math.min(1,f-i),A=P[i],B=P[j];
  c.d=A.d+(B.d-A.d)*u;c.off=A.off+(B.off-A.off)*u;c.yaw=0;c.v=(A.V+(B.V-A.V)*u)/GS;
  if(A.x!==undefined){c.wp=[A.x+(B.x-A.x)*u,A.y+(B.y-A.y)*u];c.spin=incAng(A.ang+(B.ang-A.ang)*u-head(c.d))}
  else{c.wp=null;c.spin=A.b+(B.b-A.b)*u}
  if(A.st!==undefined)c.steer=A.st+(B.st-A.st)*u;/* 스핀 중 앞바퀴 조향각(카운터스티어) */
   /* 노면별 효과: 자갈 먼지 · 잔디 조각 · 아스팔트 타이어 연기(젖었으면 물보라) */
   if(c.v>20){const sf=A.sf,q=c.wp||pt(c.d,c.off),r=Math.random();
    if(sf==='grav'){if(r<.9)incPuff('dust',q[0],q[1],rnd(-34,34),rnd(-34,34),rnd(3,7),rnd(.6,1.1))}
    else if(sf==='grass'){if(r<.55)incPuff('turf',q[0],q[1],rnd(-24,24),rnd(-24,24),rnd(2,4.5),rnd(.5,.9))}
    else if((sf==='trk'||sf==='pave'||sf==='curb')&&c.v>35&&r<.4)incPuff((R.rain||0)>.3?'foam':'tsm',q[0],q[1],rnd(-14,14),rnd(-14,14),rnd(2.5,5),rnd(.5,.9))}
  while(x.hit<S.imp.length&&S.imp[x.hit].i<=i){incImpact(c,S.imp[x.hit],x.hit);x.hit++}
  /* 미끄러지는 차가 다른 차와 겹치면 연쇄 접촉 */
  if(S.live){for(const a of R.cars)if(a!==c&&!a.ps&&!a.fin&&!(a.ix?a.ix.st==='gone':a.dnf))incLiveHit(c,a)}
    else if(c.v>30)for(const a of R.cars){if(a===c||a.ix||a.dnf||a.ps||a.fin||x.hs.has(a))continue;
   if(carHit(c,a)){x.hs.add(a);
    a.v*=.8;if(Math.random()<.28)incStart(a,'spin','사고 연루');else{incDamage(a,1,'#'+a.num+' '+a.code+' 사고 파편과 접촉')}}}
  if(f>=P.length-1&&(!S.live||S.done))incRest(c);return}
 c.v=0;c.stopT=99;c.steer=(c.steer||0)*(1-Math.min(1,dt*5));/* 멈춘 뒤 앞바퀴는 서서히 바로 */
 if(x.st==='gone');/* 견인·철거된 차는 연기·불꽃을 더 내지 않는다 */else if(O.fire&&x.fire!==false){const q=pt(c.d,c.off);if(Math.random()<dt*14)incPuff('fire',q[0]+rnd(-4,4),q[1]+rnd(-4,4),rnd(-8,8),rnd(-14,-4),rnd(3,6),rnd(.3,.6));
  if(Math.random()<dt*7)incPuff('smoke',q[0],q[1],rnd(-8,8),rnd(-8,8),rnd(5,9),rnd(1.2,2.2))}
 else if(x.O.dnf&&(O.sev>=2||O.mech)&&Math.random()<dt*3){const q=pt(c.d,c.off);incPuff('smoke',q[0],q[1],rnd(-6,6),rnd(-6,6),rnd(4,7),rnd(1,1.8))}
 if(x.st==='wait')incWait(c,dt);else if(x.st==='crew')incCrewTick(c,dt);
 if(x.age>INC.age&&x.st!=='gone'&&x.st!=='slide')incFinish(c)}
function incRest(c){
 const x=c.ix,O=x.O,T='#'+c.num+' '+c.code;x.st='rest';c.v=0;
 if(c.wp){/* 멈춘 자리의 (d,off) 를 월드 위치에서 다시 정확히 구한다 (작업조·견인은 이 좌표를 쓴다) */
  const L0=x.S.P[x.S.P.length-1];let d=L0&&L0.d!==undefined?L0.d:c.d;/* 슬라이드가 마지막으로 추적한 코스 위치에서 시작 (엉뚱한 구간으로 수렴 방지) */
  for(let i=0;i<14;i++){const q=pos(d),h=head(d);let dl=((c.wp[0]-q[0])*Math.cos(h)+(c.wp[1]-q[1])*Math.sin(h))/GS;dl=Math.max(-40/GS,Math.min(40/GS,dl));d+=dl;if(Math.abs(dl)<.001)break}
  const q=pos(d),h=head(d);c.off=-(c.wp[0]-q[0])*Math.sin(h)+(c.wp[1]-q[1])*Math.cos(h);c.d=d;
  const L=x.S.P[x.S.P.length-1];if(L&&L.ang!==undefined)c.spin=incAng(L.ang-h)}/* c.wp 는 유지: 멈춘 모습은 실제 위치 그대로 그리고, 견인이 시작될 때 부드럽게 넘긴다 */
 if(!c.dnf&&O.gdm&&!O.beach)incDamage(c,O.gdm,T+' 자갈 트랩에 고속 진입(약 '+Math.round(x.S.gEntry)+'km/h) — 하부·서스펜션 손상',true);
 if(!c.dnf&&O.beach){c.dnf=true;R.dnf.push(c);rEv('race:dnf',c,{why:'beach',lap:c.lap},T+' 자갈에 박힘 — 자력 복귀 불가, 리타이어',6)}
 if(!x.called&&x.callAt==null)x.callAt=x.t;
 if(c.dnf){x.st='crew';x.crew={st:'react',t:0,men:[],truck:null,med:null,fireOut:!O.fire}}
 else{x.st='wait';x.timer=rnd(2,3.6)+(O.sev?1.5:0);x.turn=0}}
/* 자력 복귀: 시동을 다시 걸고 방향을 돌린 뒤, 뒤에서 오는 차가 없을 때 합류 */
function incWait(c,dt){
 const x=c.ix;x.timer-=dt;if(x.timer>0)return;
 {const e=incAng(0-c.spin),mx=2.5*dt;/* 멈춘 차가 방향을 바로잡는 속도에 한도(약 2.5rad/s) — 순식간에 도는 것처럼 보이지 않게 */c.spin=incAng(c.spin+Math.max(-mx,Math.min(mx,e*Math.min(1,dt*4))))}
 if(Math.abs(c.spin)>.12&&x.age<INC.age-20)return;
 const edge=Math.abs(c.off)>50?45:110,clear=R.cars.every(a=>a===c||a.dnf||a.ps||a.fin||a.ix||!(((c.d-a.d)%TL+TL)%TL<edge&&((c.d-a.d)%TL+TL)%TL>-20)||(R.flag>=2&&a.v<40));
 if(clear||x.age>INC.age-20)incFinish(c)}
function incFinish(c){const x=c.ix;if(!x)return;
 /* 코스 복귀: 실제 월드 위치(wp) 와 (d,off) 로 다시 그린 위치가 어긋나 있으면 한 번에 튀지 않도록 차이(wpB)를 0.9초 동안 서서히 풀어 준다 (render.js) */
 if(!c.dnf&&c.wp){const q=pt(c.d,c.off),dx=c.wp[0]-q[0],dy=c.wp[1]-q[1];if(Math.hypot(dx,dy)>.8)c.wpB={dx,dy,t0:R.t}}
 c.wp=null;
 if(c.dnf){x.st='gone';x.hot=false;incDebOff(c);return}
 c.ix=null;c.stopT=0;c.spin=0;c.v=0;c.ov=0;c.sl=0}
/* 차가 치워져도 트랙 위 파편은 남는다(마셜이 수거). 코스 밖으로 튄 조각만 함께 정리 */
function incDebOff(c){for(const p of incW().deb)if(p.src===c&&Math.abs(p.off)>=INCSW.edge)p.live=false}
function incClearAll(){if(!R)return;for(const c of R.cars)if(c.escR||c.escW){if(c.escR){c.wp=null;c.spin=0;c.off=0}c.escR=c.escW=null}
 for(const c of R.cars)if(c.ix){c.wp=null;if(c.dnf){c.ix.st='gone';c.ix.hot=false}else{c.ix=null;c.stopT=0;c.spin=0}}
 const W=incW();W.deb=[];W.oil=[];W.cl=null;W.oilT=0;W.fx=[];W.haz=[];W.sw=[];W.neuT=0;W.debT=0;W.swMsg=W.swDone=false}
function incRepair(c){c.dmgK=1;c.leak=0;c.dm=0}
/* ⑦ SC · VSC: 사고 한 건의 정도로 결정 (적기는 아래 rcRedCheck 가 코스 전체 상황을 보고 결정) */
function incCall(c){
 const x=c.ix;x.called=true;if(R.flag==2||R.red)return;
 const O=x.O,W=incW(),deb=W.deb.filter(p=>p.live&&Math.abs(p.off)<38).length,dn=O.dnf||O.beach,onT=O.onTrk&&dn;
 let ps=0,pv=0;
 if(O.sev>=3||onT||deb>=4||x.O.fire){ps=.9;pv=.1}
 else if(dn||O.sev==2||deb>=1){ps=.12;pv=.75}
 else if(O.onTrk&&x.kind!=='lock'){pv=.3}
 if(x.kind==='engine'&&W.oil.some(o=>o.live))pv=Math.max(pv,1-ps);/* 오일이 깔렸으면 최소 VSC */
 if(ps+pv>0)rcCaution(c.code,x.kind,ps,pv)}
/* ⑦-2 적기 판정: 2차 사고 위험을 코스 전체로 본다. SC·VSC 가 이미 나와 있어도 올라간다.
   · 연쇄 충돌: dist(m) 안에서 win(게임 초) 안에 난 사고를 한 묶음으로 본다
       - 3대 이상 + 주행 불가 1대 이상 + (주행 불가 2대 · 트랙 위 2대 · 파편 deb 개 중 하나)
       - 2대 모두 주행 불가 + 트랙을 막음
   · 오일: 같은 기름띠에 oilN 대 이상이 당함, 또는 당한 차가 대파
   · 폭우: 강수 rain 이상에서 사고 차 rainN 대 이상(주행 불가 포함)
   · 단독 대형 사고(4단계): 트랙 위·화재면 pOn, 코스 밖이면 방호벽 보수 pOff
   남발 방지: 경기당 max 회. 두 번째부터는 연쇄 충돌·오일만, 재출발 뒤 gap 초가 지나야 한다. 완주한 차가 생기면 내지 않는다.
   미끄러지는 차가 모두 멈춘 뒤에 판정한다 (결과가 확정된 다음 · 미끄러지던 차가 적기로 지워지지 않게) */
const INCRED={dist:250,win:9,deb:8,oilN:2,rain:.8,rainN:3,pOn:.6,pOff:.35,max:2,gap:30};
function rcRedWhy(){
 const W=incW(),I=INCRED,first=!R.redN,near=I.dist/incMD(),
  L=R.cars.filter(c=>{const x=c.ix;return x&&x.st!=='gone'&&x.kind!=='mech'&&x.kind!=='engine'&&(c.dnf||x.O.sev>=1||Math.abs(c.off)<39)}),
  heavy=c=>c.dnf||c.ix.O.sev>=3,block=c=>Math.abs(c.off)<39;
 for(const a of L){const G=L.filter(c=>Math.abs(sWrap(c.d-a.d,TL))<=near&&Math.abs(c.ix.t0-a.ix.t0)<=I.win),n=G.length;
  if(n<2)continue;
  const h=G.filter(heavy).length,b=G.filter(block).length,deb=W.deb.filter(p=>debOn(p)&&Math.abs(sWrap(p.d-a.d,TL))<=near).length;
  if((n>=3&&h>=1&&(h>=2||b>=2||deb>=I.deb))||(h>=2&&b>=1))return n+'대 연쇄 충돌 — 2차 사고 위험'}
 if(W.oil.some(o=>o.live&&((o.n|0)>=I.oilN||o.bad)))return'트랙 위 오일로 사고 연발';
 if(!first)return null;
 if((R.rain||0)>=I.rain&&L.length>=I.rainN&&L.some(heavy))return'폭우 속 사고 다발';
 for(const c of L){const x=c.ix;if(x.O.sev<4||x.redRoll)continue;x.redRoll=true;/* 차마다 한 번만 판정 */
  const on=x.O.fire||block(c);if(Math.random()<(on?I.pOn:I.pOff))return'#'+c.num+' '+c.code+(on?' 대형 사고 — 코스 위 수습 필요':' 대형 사고 — 방호벽 보수')}
 return null}
function rcRedCheck(){
 if(R.red||R.done||R.cd>0||R.fin.length||(R.redN|0)>=INCRED.max)return;
 if(R.redN&&R.t-(R.goAt||0)<INCRED.gap)return;
 if(R.cars.some(c=>c.ix&&c.ix.st==='slide'))return;
 const why=rcRedWhy();if(why)redFlag(why)}
/* ⑧ 수습 작업조: 마셜 달려옴 → 견인차·메디컬카 도착 → 연결 → 견인 */
function incPost(c){const M=R.ms&&R.ms.posts;if(!M||!M.length)return null;let best=null,bq=1e9;
 for(const P of M){const q=((c.d-P.s)%TL+TL)%TL;if(q>25/GS&&q<bq){bq=q;best=P}}return best?{P:best,q:bq}:null}
function incSpawnEnt(c,k){const U=incPost(c),sd=U?U.P.side:(c.off<0?-1:1),s=U?c.d-U.q:c.d-130;
 return{k,d:s,off:sd*(roB(s,sd)+10),v:0,rel:0,st:'in',t:0}}
function incDrive(e,dt,tgd,tgo,vmax){
 const dl=sWrap(tgd-e.d,TL),fy=tgo-e.off,dist=Math.hypot(dl*GS,fy);
 if(dist>.5){const v=Math.min(vmax,Math.max(5,dist*.9));e.v+=(v-e.v)*Math.min(1,dt*3);const px=Math.min(dist,e.v*dt*GS);
  e.d+=dl*GS/dist*px/GS;e.off+=fy/dist*px;e.rel+=incAng(Math.atan2(fy,dl*GS)-e.rel)*Math.min(1,dt*4)}
 return dist}
function incCrewTick(c,dt){
 const x=c.ix,Cw=x.crew,O=x.O;Cw.t+=dt;
 const car=pt(c.d,c.off),side=c.off<0?-1:1;
 if(Cw.st==='react'){if(Cw.t<INC.react)return;
  Cw.st='in';Cw.t=0;Cw.truck=incSpawnEnt(c,'tow');if(O.sev>=3||O.fire)Cw.med=incSpawnEnt(c,'med');
  const U=incPost(c),n=O.fire?3:2;let sx=car[0]-60*Math.cos(car[2]),sy=car[1]-60*Math.sin(car[2]);
  if(U){sx=U.P.x;sy=U.P.y}
  for(let i=0;i<n;i++)Cw.men.push({x:sx+rnd(-4,4),y:sy+rnd(-4,4),sx,sy,i,st:'run',ph:Math.random()*6})
  return}
 const E=[Cw.truck,Cw.med].filter(Boolean);
 for(const m of Cw.men){const tx=m.st==='back'?m.sx:car[0]+Math.cos(car[2]+(m.i-.5)*2.1)*17,ty=m.st==='back'?m.sy:car[1]+Math.sin(car[2]+(m.i-.5)*2.1)*17,
  dx=tx-m.x,dy=ty-m.y,r=Math.hypot(dx,dy);m.f=Math.atan2(dy,dx);
  if(r>2.5){const s=Math.min(r,INC.men*dt);m.x+=dx/r*s;m.y+=dy/r*s;m.run=true}else{m.run=false;if(m.st==='back')m.st='off';else if(m.st==='run')m.st='stand'}}
 if(Cw.st==='in'){
  const tr=Cw.truck,dT=incDrive(tr,dt,c.d-12,c.off,INC.towV);
  if(Cw.med)incDrive(Cw.med,dt,c.d-5,c.off+(c.off>=0?-1:1)*20,INC.towV);
  if(dT<7&&Cw.men.every(m=>m.st!=='run')){Cw.st='work';Cw.t=0}
  return}
 if(Cw.st==='work'){
  const w=2.2+(O.fire?2:0)+(O.sev>=3?1.5:0);
  if(O.fire&&!Cw.fireOut){const q=car;for(const m of Cw.men)if(Math.random()<dt*22)incPuff('foam',m.x,m.y,Math.cos(m.f)*34+rnd(-8,8),Math.sin(m.f)*34+rnd(-8,8),rnd(2,4),rnd(.35,.6));
   if(Cw.t>w*.55){Cw.fireOut=true;x.fire=false;rEv('race:msg',c,{kind:'fire'},'#'+c.num+' '+c.code+' 화재 진압',4)}}
  if(Cw.t>=w){Cw.st='tow';Cw.t=0;x.hook=true;for(const m of Cw.men)m.st='back'}return}
 if(Cw.st==='tow'){
  const tr=Cw.truck,sd=side,ex=sd*(roB(tr.d,sd)+8);
  incDrive(tr,dt,tr.d+26,ex,INC.outV);
  /* 차는 견인차 뒤에 끌려간다 */
  /* 걸이 연결 순간 견인차 위치로 한 프레임에 튀지 않도록, 목표 위치로 빠르게 따라붙게 한다 */
  {const td=tr.d-Math.cos(tr.rel)*14/GS,to=tr.off-Math.sin(tr.rel)*14,k=Math.min(1,dt*5),
    cap=(tr.v*GS+36)*dt;/* 끌려 올라가는 속도 한도: 견인차 속도 + 크레인이 당기는 속도(약 36px/s) — 한 프레임에 꼬리로 튀지 않는다 */
   if(c.wp){const tp=pt(td,to),dx=tp[0]-c.wp[0],dy=tp[1]-c.wp[1],r=Math.hypot(dx,dy),s=r>1e-6?Math.min(r*k,cap)/r:0;
    c.wp=[c.wp[0]+dx*s,c.wp[1]+dy*s];if(Math.hypot(tp[0]-c.wp[0],tp[1]-c.wp[1])<1.5)c.wp=null;c.d=td;c.off=to}
   else{const dx=(td-c.d)*GS,dy=to-c.off,r=Math.hypot(dx,dy),s=r>1e-6?Math.min(r*k,cap)/r:0;c.d+=dx*s/GS;c.off+=dy*s}}
  {const e=incAng(c.spin-tr.rel),mx=2.2*dt;/* 차 방향도 서서히(약 2.2rad/s) 견인차 방향으로 */c.spin=tr.rel+(Math.abs(e)<=mx?0:e-Math.sign(e)*mx)}
  if(Math.abs(tr.off)>=roB(tr.d,sd)+4){Cw.st='out';x.st='gone';x.hot=false;x.hook=false;
   incDebOff(c);
   if(Cw.med){const W=incW();W.leave=(W.leave||[]);Cw.med.st='leave';Cw.med.t=0;Cw.med.c=c}}
  return}}
/* 작업 차량 이동 (사고 차가 치워진 뒤 메디컬카는 마저 떠난다) */
function incLeave(W,dt){const L=W.leave;if(!L||!L.length)return;
 for(const e of L){e.t+=dt;const sd=e.off<0?-1:1;incDrive(e,dt,e.d+30,sd*(roB(e.d,sd)+10),INC.towV*.8)}
 W.leave=L.filter(e=>e.t<5)}
/* ⑩ 파편 수거: SC·VSC·적기 동안 마셜이 가장 가까운 포스트에서 달려 나와 트랙 위 파편을 줍고 돌아간다.
   · 사고 차 견인 · 소화는 기존 작업조(incCrewTick)가, 파편은 이쪽이 맡는다. 둘 다 끝나야 SC·VSC·적기가 풀린다
   · 파편 위치는 회피 대상(haz)이라 차들이 비켜 지나가고, 수거 중인 파편은 타이어를 찢지 않는다
   · 중립화 없이 트랙 위 파편이 많이 남으면(INCSW.vscN 개 이상 또는 바퀴) VSC 를 불러 치운다 */
const incNeutral=()=>!!R&&(R.flag>=2||!!R.red);
const debOn=p=>p.live&&Math.abs(p.off)<INCSW.edge;
function debBusy(){const W=R&&R.ix;if(!W)return false;return W.deb.some(debOn)||(W.sw||[]).some(m=>m.st!=='off')||W.oil.some(o=>o.live)}
/* ⑩-2 오일 청소차: SC·VSC·적기 중 코스에 들어와 기름띠를 따라가며 지운다. 중립화가 없으면 VSC 를 부른다 */
const INCOIL={time:14/* 한 구간을 닦는 최대 시간(초) */,min:30/* 최소 속도(트랙 거리/초) */};
function incOil(W,dt,neu){
 const o=W.oil.find(o=>o.live);let C=W.cl;
 if(C&&(!neu||C.o!==o)){const e=C.e;e.st='leave';e.t=0;(W.leave||(W.leave=[])).push(e);C=W.cl=null}
 if(!o){W.oilT=0;return}
 if(!neu){if(!R.done&&R.cd<=0){W.oilT=(W.oilT||0)+dt;if(W.oilT>INCSW.vscAfter){W.oilT=0;rcCaution('','debris',0,1)}}return}
 W.oilT=0;
 if(W.neuT>INCSW.limit){o.live=false;return}
 if(W.neuT<=INCSW.react)return;
 if(!C){C=W.cl={o,st:'in',e:incSpawnEnt({d:o.a,off:1},'sweep')};
  rEv('race:msg',null,{kind:'sweep'},'청소차 투입 · 트랙 위 오일 제거 중',5)}
 const e=C.e;if(Math.abs(e.off)<42)W.haz.push({d:e.d,off:e.off});
 if(C.st==='in'){if(incDrive(e,dt,o.a,0,INC.towV)<8){C.st='clean';C.sp=Math.max(INCOIL.min,sWrap(o.b-o.a,TL)/INCOIL.time)}return}
 const left=sWrap(o.b-o.a,TL),step=C.sp*dt;
 if(left<=step){o.live=false;rEv('race:msg',null,{kind:'sweep'},'오일 제거 완료',5);return}
 o.a+=step;e.d=o.a;e.off=0;e.rel=0}
function incSweepCar(x,e,now){const q=pt(e.d,e.off);x.save();x.translate(q[0],q[1]);x.rotate(q[2]+e.rel);
 x.fillStyle='rgba(0,0,0,.3)';x.fillRect(-13,-6,30,17);
 x.fillStyle='#f2bd1d';x.fillRect(-15,-8,30,16);x.fillStyle='#2b2d31';x.fillRect(6,-7,8,14);x.fillStyle='#8fd0ff';x.fillRect(9,-6,3,12);
 x.fillStyle='#e8e8e4';x.beginPath();x.arc(-6,0,6,0,7);x.fill();
 x.save();x.translate(-17,0);x.rotate(now*9);x.strokeStyle='#c9ced6';x.lineWidth=2;for(let i=0;i<3;i++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(-7,0);x.lineTo(7,0);x.stroke()}x.restore();
 x.fillStyle=Math.floor(now*4)%2?'#ff8a00':'#ffe27a';x.beginPath();x.arc(2,0,2.6,0,7);x.fill();x.restore()}
function incPostAt(d){const M=R.ms&&R.ms.posts;
 if(M&&M.length){let b=M[0],bq=1e9;for(const P of M){const q=Math.abs(sWrap(P.s-d,TL));if(q<bq){bq=q;b=P}}return{x:b.x,y:b.y}}
 const q=pt(d-40/GS,roB(d,1)+10);return{x:q[0],y:q[1]}}
function incSweep(W,dt){
 const L=W.sw||(W.sw=[]),neu=incNeutral();
 const un=W.deb.filter(p=>debOn(p)&&!p.sw);
 if(!neu&&!R.done&&R.cd<=0&&(un.length>=INCSW.vscN||un.some(p=>p.wh)))W.debT=(W.debT||0)+dt;else W.debT=0;
 if(W.debT>INCSW.vscAfter){W.debT=0;rcCaution('','debris',0,1)}
 if(neu)W.neuT=(W.neuT||0)+dt;
 else{W.neuT=0;for(const m of L)if(m.st==='run'||m.st==='pick'){if(m.tg)m.tg.sw=false;m.tg=null;m.st='back'}}
 if(neu&&W.neuT>INCSW.limit){for(const p of W.deb)if(debOn(p))p.live=false;for(const m of L){m.tg=null;m.st='off'}}
 if(neu&&W.neuT>INCSW.react){
  for(const p of W.deb){if(L.length>=INCSW.n)break;
   if(!debOn(p)||p.sw||Math.hypot(p.vd*GS,p.vo)>3)continue;
   const u=incPostAt(p.d);p.sw=true;
   L.push({x:u.x,y:u.y,sx:u.x,sy:u.y,f:0,run:true,st:'run',tg:p,t:0,i:L.length%2,ph:Math.random()*6,carry:0});
   if(!W.swMsg){W.swMsg=true;W.swDone=false;rEv('race:msg',null,{kind:'sweep'},'마셜이 트랙 위 파편을 수거합니다',5)}}}
 for(const m of L){
  if(m.st==='run'||m.st==='pick'){const p=m.tg;if(!p||!p.live){m.tg=null;m.st='back';continue}
   const q=pt(p.d,p.off),dx=q[0]-m.x,dy=q[1]-m.y,r=Math.hypot(dx,dy);m.f=Math.atan2(dy,dx);
   if(m.st==='run'){if(r>2.5){const s=Math.min(r,INCSW.v*dt);m.x+=dx/r*s;m.y+=dy/r*s;m.run=true}else{m.st='pick';m.t=0;m.run=false}}
   else{m.run=false;m.t+=dt;if(m.t>=(p.wh?INCSW.pickW:INCSW.pick)){p.live=false;m.carry=p.wh?2:1;m.tg=null;m.st='back'}}
   if(m.tg)W.haz.push({d:p.d,off:p.off})}
  else if(m.st==='back'){const dx=m.sx-m.x,dy=m.sy-m.y,r=Math.hypot(dx,dy);m.f=Math.atan2(dy,dx);
   if(r>2.5){const s=Math.min(r,INCSW.v*dt);m.x+=dx/r*s;m.y+=dy/r*s;m.run=true}else{m.st='off';m.run=false}}}
 if(neu)for(const p of W.deb)if(debOn(p)&&!p.sw)W.haz.push({d:p.d,off:p.off});/* 아직 안 치운 파편도 SC 중에는 차들이 비켜 간다 */
 W.sw=L.filter(m=>m.st!=='off');
 incOil(W,dt,neu);
 const clear=!W.sw.length&&!W.deb.some(debOn);
 if(W.swMsg&&!W.swDone&&clear){W.swDone=true;rEv('race:msg',null,{kind:'sweep'},'파편 수거 완료 · 트랙 정리됨',5)}
 if(!neu&&clear)W.swMsg=W.swDone=false}
/* ⑨ 그리기 (차량 층 위, 마셜 다음) */
function incDraw(x,V){
 if(!R||!R.ix)return;const W=R.ix,now=performance.now()/1000;
 x.save();
 for(const o of W.oil){const n=Math.max(2,Math.ceil(Math.abs(sWrap(o.b-o.a,TL))/12));x.strokeStyle='rgba(18,16,14,.42)';x.lineWidth=9;x.lineCap='round';x.beginPath();
  for(let i=0;i<=n;i++){const q=pt(o.a+sWrap(o.b-o.a,TL)*i/n,Math.sin(i*1.3)*4);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])}x.stroke()}
 for(const p of W.deb){const q=pt(p.d,p.off);x.save();x.translate(q[0],q[1]);x.rotate(q[2]+p.a);
  if(p.wh||p.k)debDraw(x,p);
  else{x.fillStyle=p.col;x.fillRect(-p.w/2,-p.h/2,p.w,p.h)}x.restore()}
 const ents=[];for(const c of R.cars)if(c.ix&&c.ix.crew){const C=c.ix.crew;if(c.ix.st==='gone')continue;for(const m of C.men)if(m.st!=='off')incMan(x,m,now);if(C.truck)ents.push([C.truck,c]);if(C.med)ents.push([C.med,c])}
 if(W.leave)for(const e of W.leave)ents.push([e,e.c]);
  if(W.cl)ents.push([W.cl.e]);
 for(const[e,c]of ents){if(e.k==='tow'&&c.ix&&c.ix.hook){const q=pt(e.d,e.off),a=q[2]+e.rel,r=pt(c.d,c.off);x.strokeStyle='#222';x.lineWidth=1.3;x.beginPath();x.moveTo(q[0]-Math.cos(a)*17,q[1]-Math.sin(a)*17);x.lineTo(r[0],r[1]);x.stroke()}
  e.k==='sweep'?incSweepCar(x,e,now):incVeh(x,e,now)}
 for(const m of W.sw||[]){incMan(x,m,now);if(m.carry){x.save();x.translate(m.x,m.y);x.rotate(m.f||0);x.fillStyle=m.carry>1?'#1b1c20':'#2a2d33';
  if(m.carry>1){x.beginPath();x.arc(5,0,2.6,0,7);x.fill()}else x.fillRect(3,-2,5,3.2);x.restore()}}
 for(const f of W.fx){const u=f.t/f.life;
  if(f.k==='sp'){x.fillStyle=`rgba(255,${190+60*(1-u)|0},90,${1-u})`;x.fillRect(f.x,f.y,1.6,1.6)}
  else if(f.k==='fire'){x.fillStyle=`rgba(255,${120+110*(1-u)|0},30,${.85*(1-u)})`;x.beginPath();x.arc(f.x,f.y,f.r*(1-u*.5),0,7);x.fill()}
  else if(f.k==='foam'){x.fillStyle=`rgba(245,248,250,${.75*(1-u)})`;x.beginPath();x.arc(f.x,f.y,f.r*(1+u),0,7);x.fill()}
  else if(f.k==='turf'){x.fillStyle=`rgba(${78+40*u|0},${112-14*u|0},50,${.8*(1-u)})`;x.fillRect(f.x,f.y,f.r*.8,f.r*.8)}
  else if(f.k==='tsm'){x.fillStyle=`rgba(232,232,236,${.34*(1-u)})`;x.beginPath();x.arc(f.x,f.y,f.r*(1+u*2.2),0,7);x.fill()}
  else if(f.k==='dust'){x.fillStyle=`rgba(176,150,108,${.45*(1-u)})`;x.beginPath();x.arc(f.x,f.y,f.r*(1+u*1.6),0,7);x.fill()}
  else{x.fillStyle=`rgba(40,40,44,${.5*(1-u)})`;x.beginPath();x.arc(f.x,f.y,f.r*(1+u*2),0,7);x.fill()}}
 x.restore()}
function incMan(x,m,t){x.save();x.translate(m.x,m.y);x.rotate(m.f||0);const b=m.run?Math.sin(t*14+m.ph)*1.2:0;
 x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(.6,.8,4,3.2,0,0,7);x.fill();
 x.fillStyle='#ee6a12';x.beginPath();x.ellipse(0,0,2.6,4.2,0,0,7);x.fill();
 x.fillStyle='#202226';x.fillRect(1.2,-2.6+b,3.2,1.6);x.fillRect(1.2,1+(-b),3.2,1.6);
 x.fillStyle='#d9b28a';x.beginPath();x.arc(.4,0,1.9,0,7);x.fill();
 if(m.st==='stand'&&m.i===0){x.fillStyle='#d8261c';x.fillRect(2,-.6,4.6,1.6)}
 x.restore()}
function incVeh(x,e,t){const p=pt(e.d,e.off),a=p[2]+e.rel,on=Math.floor(t*7)%2;
 x.save();x.translate(p[0],p[1]);x.rotate(a);
 x.fillStyle='rgba(0,0,0,.28)';x.fillRect(-16,-5,33,12);
 if(e.k==='tow'){x.fillStyle='#e9ecf0';x.fillRect(-17,-5.5,21,11);x.fillStyle='#ee6a12';x.fillRect(-17,-5.5,21,2.2);x.fillRect(-17,3.3,21,2.2);
  x.fillStyle='#3a404c';x.fillRect(-19,-1,3,2);x.fillStyle='#f4f6f8';x.fillRect(4,-5,10,10);x.fillStyle='#4a90c4';x.fillRect(10,-3.6,3.4,7.2);
  x.fillStyle=on?'#ffb000':'#6e4a00';x.fillRect(6,-4.4,2,8.8)}
 else{x.fillStyle='#f6f7f9';x.fillRect(-15,-5,29,10);x.fillStyle='#d8261c';x.fillRect(-9,-1,8,2);x.fillRect(-6,-4,2,8);x.fillStyle='#4a90c4';x.fillRect(9,-3.6,4,7.2);
  x.fillStyle=on?'#2f7dff':'#183b7a';x.fillRect(6,-4.4,2,8.8)}
 x.restore()}
