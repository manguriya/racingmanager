/* F1 레이스크래프트 — 실제 F1 의 직선·코너 교전 규칙을 선수 능력치와 연결한다.
   race.js 의 차량 루프가 rcRule(c,to,x) 를 부르면 목표 옆위치(to)를 돌려준다 (속도 보정은 c.sm 에 곱한다).

   ① 직선: 원무브 룰(방어 1회 — race.js c.df) · 나란히 달릴 때 진로 침범 금지 (RULES.sbs)
   ② 브레이킹 존: 방어 진로 변경 금지 (race.js, RULES.brk) — 갑자기 바뀌면 뒤차가 놀라 감속·접촉 가능 (rcBrkHit)
   ③ 코너 직전(브레이킹 전)의 방어 라인: 인-인-아웃으로 안쪽을 선점. 직선 방어 1회와 별개(코너 준비 이동은 정당) → 탈출 속도 손해
   ④ 코너 에이펙스 우선권: 턴인 순간 두 차의 겹침 f = 후행차 앞코가 선행차 차체에 걸친 비율
        안쪽 후행차 f > 절반 → 선행차가 양보 (충돌 시 선행차 책임, 방어 실패)
        안쪽 후행차 f < 절반 → 후행차가 양보 (충돌 시 후행차 책임, 공격 실패)
        딱 절반      → 애매: 잃을 게 많은 쪽이 양보, 둘 다 욕심이 크면 서로 안 비켜 충돌 (세나식)
        바깥쪽 후행차 → 나란히(f>outer)가 아니면 후행차 양보. 나란히면 기존 공간의 의무(race.js)가 처리
        헤어핀      → 선행차 라인 보호(후행차는 f>hair 이어야 우선권), 충돌하면 스핀 위험↑, 안쪽을 판 차는 탈출이 늦어 스위치백 가능
   능력치: def(방어 라인 선택) · con(규정 준수/실수) · wet(우천 실수) · tr(공격형/안정형) · ovt·def(애매할 때 양보 안 하는 의지) · 챔피언십 순위(잃을 것)
           brk(브레이킹 존에서 놀란 뒤차의 대응)
   값은 RCF 에서 조정 */
const RCF={L:22,band:.08,hair:.62,outer:.85,base:.02};
const rcAg=c=>c.drv.tr=='공격형'?1:c.drv.tr=='안정형'?0:.5;
/* 잃을 것(0~1): 시즌 포인트 순위가 높을수록 큼. 시즌 초반(포인트 없음)은 .5 */
function rcStake(c){if(!R.stk){const a=R.cars.slice().sort((p,q)=>(q.drv.pts||0)-(p.drv.pts||0)),any=a.some(x=>x.drv.pts>0);R.stk=new Map(a.map((x,i)=>[x,any?1-i/Math.max(1,a.length-1):.5]))}return R.stk.get(c)??.5}
/* 양보하지 않을 의지 */
const rcWill=c=>.45*rcAg(c)+.3*((c.drv.def??50)+(c.drv.ovt??50))/200+.25*(1-rcStake(c));
/* 양보해야 하는 차가 제대로 양보하지 못할 확률 */
const rcFail=(y,hair)=>Math.min(.5,RCF.base*(1.6-(y.drv.con??50)/100)*(.4+1.8*rcAg(y))*(1+R.rain*(1.2-(y.drv.wet??50)/100))*(1.25-.5*rcStake(y))*(hair?1.6:1));
const rcCnt=()=>R.rcn||(R.rcn={res:0,yld:0,hit:0,sbs:0,dfd:0});
function rcSpin(c,why){c.stopT=3+rnd(0,3);partDmg(c,'스핀');const sc=Math.random()<.4;rEv('race:spin',c,{sc,lap:c.lap},'#'+c.num+' '+c.code+' 스핀 ('+why+')',6);if(sc&&R.flag!=2){R.flag=2;R.scT=30;rEv('race:sc',null,{on:true,why:'spin',by:c.code,t:30})}}
/* 접촉: 책임 차량(f)에 페널티, 두 차 모두 속도·타이어·(내 차) 부품 손해, 피해 차(v)는 스핀할 수 있다. pen===false 면 페널티 없이 물리 결과만 */
function rcContact(f,v,why,hair,pen){
 let spun=false;
 if(Math.random()<(hair?.5:.25)*(1.35-(v.drv.con??50)/100)){spun=true;rcSpin(v,'접촉')}
 else if(Math.random()<.08){rcSpin(f,'접촉')}
 for(const x of[f,v]){x.v*=.88;x.wear=Math.min(100,x.wear+2);partDmg(x,'접촉',3,8)}
 if(pen!==false)rcEv(f,why,spun?RULES.apx.s2:RULES.apx.s);
 rcCnt().hit++}
/* 양보 판정 — 턴인 순간 한 번 */
function rcResolve(a,b,cin){
 const t=R.t,n=rcCnt(),ch=a.d<=b.d?a:b,ld=ch===a?b:a,f=Math.max(0,Math.min(1,1-(ld.d-ch.d)/RCF.L));
 a.rcP=b;b.rcP=a;a.rcU=b.rcU=t+4;
 if(f<.08)return;
 const hair=RLH(ld.d)>.5,thr=hair?RCF.hair:.5,chIn=ch.off*cin>ld.off*cin;
 let y,kind;
 if(chIn){
  if(f>thr+RCF.band){y=ld;kind='def'}
  else if(f<thr-RCF.band){y=ch;kind='atk'}
  else{/* 딱 절반 — 애매 */
   const wl=rcWill(ld),wc=rcWill(ch);
   if(wl>.55&&wc>.55)kind='both';
   else{y=wl<wc?ld:ch;kind=y===ld?'def':'atk'}}
 }else{
  if(f>RCF.outer)return;/* 바깥에서 완전히 나란히 — 공간의 의무(race.js)가 처리 */
  y=ch;kind='atk'}
 n.res++;
 if(kind=='both'){/* 서로 안 비킴: 의지가 더 큰 쪽이 책임 */
  const fl=rcWill(ld)>=rcWill(ch)?ld:ch,vi=fl===ld?ch:ld;
  rcContact(fl,vi,'코너에서 서로 양보하지 않아 접촉',hair);return}
 const o=y===ld?ch:ld;
 if(Math.random()<rcFail(y,hair)){/* 양보에 실패 → 접촉, 책임은 양보했어야 할 차 */
  rcContact(y,o,kind=='def'?'방어 실패 후 접촉 (코너 우선권 위반)':'무리한 코너 진입으로 접촉',hair)}
 else{y.rcYo=o;y.rcY=t+(hair?2.8:2.2);n.yld++;
  /* 헤어핀에서 안쪽을 판 후행차는 탈출이 늦어, 선행차가 스위치백으로 되찾을 수 있다 */
  if(hair&&chIn&&kind=='def'){ch.rcSw=t+2.5;ld.rcSb=t+2.5}}}
/* 브레이킹 존 진로 변경(race.js 가 페널티를 준 직후): 뒤차가 놀라 감속하고, 가끔 접촉한다 */
function rcBrkHit(c,ch){
 if(!ch||ch.dnf||ch.ps)return;
 ch.rcSlow=R.t+1.1;
 if(Math.random()<.1*(1.5-(ch.drv.con??50)/100)*(1.4-(ch.drv.brk??50)/100))rcContact(c,ch,'브레이킹 중 진로 변경으로 접촉',false,false)}
/* 매 프레임, 차량마다 호출 — 목표 옆위치(to)를 돌려준다 */
function rcRule(c,to,x){
 const t=R.t,act=x.act,dt=x.dt,kA=x.kA,ak=x.ak,bz=x.bz,cin=x.cin,ch=x.ch;
 if(!act||c.stopT>0)return to;
 /* 남은 영향: 브레이킹 존에서 놀람 / 스위치백 / 방어 라인으로 입은 탈출 손해 */
 if(c.rcSlow>t)c.sm*=.93;
 if(c.rcSw>t)c.sm*=.965;else if(c.rcSb>t)c.sm*=1.015;
 if(c.rcPay&&ak>.35)c.sm*=.985;
 if(ak<.2)c.rcPay=false;
 /* ④ 코너 턴인 순간 — 옆에 겹친 차와 에이펙스 우선권 판정 */
 if(ak<.25)c.rcArm=true;
 else if(c.rcArm&&ak>=.35){c.rcArm=false;
  for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin||a.stopT>0||(a.bfC&&a.yld))continue;
   if(Math.abs(a.d-c.d)<RCF.L&&Math.abs(a.off-c.off)<26&&!(c.rcP===a&&c.rcU>t))rcResolve(c,a,cin)}}
 /* 양보 실행: 선행차는 바깥으로 비키고, 후행차는 감속한다 */
 if(c.rcY>t&&c.rcYo){const o=c.rcYo;
  if(o.dnf||o.ps)c.rcY=0;
  else{c.sm*=.97;
   if(c.d>o.d)to=Math.max(-28,Math.min(28,o.off-cin*15));
   else c.sm*=.97}
  return to}
 /* ① 직선에서 나란히 달릴 때: 옆 차 쪽으로 움직이면 안 된다 (원무브 룰의 한계 — 공간 침범은 페널티) */
 if(kA<.2&&!c.pit){
  let nb=null;
  for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin||a.stopT>0)continue;
   if(Math.abs(a.d-c.d)<16&&Math.abs(a.off-c.off)<22&&(!nb||Math.abs(a.off-c.off)<Math.abs(nb.off-c.off)))nb=a}
  if(nb){const dir=Math.sign(nb.off-c.off)||1,gap=Math.abs(nb.off-c.off);
   /* 실수: 침착함이 낮고 공격적일수록 옆 차를 보지 못하고 움직인다 */
   if(!(c.rcMis>t)&&!(c.rcMc>t)&&Math.random()<dt*.5*(1.5-(c.drv.con??50)/100)*(.5+rcAg(c))){c.rcMis=t+.7;c.rcMc=t+6}
   if(c.rcMis>t){
    if(gap<13&&c.ov*dir>3&&!(c.sbT>t)){rcEv(c,'나란히 달리는 중 진로 침범',RULES.sbs.s);c.sbT=t+5;nb.sqT=.6;rcCnt().sbs++}}
   else if(gap<16&&(to-c.off)*dir>0)to=c.off}}
 /* ③ 코너 직전(브레이킹 전) 방어 라인: 뒤차가 붙어 있으면 다음 코너 안쪽을 미리 선점 (인-인-아웃) — 직선 방어 1회와 별개 */
 if(ch&&!bz&&ak<.3&&!(c.dfAct>0)&&!(c.rcLn>t)&&!(c.rcLc>t)){
  const kN=ks(c.d+140);
  if(Math.abs(kN)>.4&&Math.random()<dt*1.2*(.4+(c.drv.def??50)/100)*(.6+.8*rcAg(c))){
   c.rcLn=t+1.6;c.rcLc=t+8;c.rcLT=Math.sign(kN)*14;c.rcPay=true;rcCnt().dfd++}}
 if(c.rcLn>t&&!bz)to=c.rcLT;
 return to}
