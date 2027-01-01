/* ---------- 스핀·코스 이탈을 공통 물리(phys.js)로 매 프레임 계산 (P-2) ----------
   incident.js 의 재생 코드가 쓰는 경로 형식(S.P · S.imp)을 그대로 쓰되, 필요한 만큼만 앞으로 계산한다.
   게임 px·게임 초 ↔ 실제 m·초: 길이 × md/GS, 시간 × K. INC.live=0 이면 예전의 '미리 계산' 방식. */
const INCLV={mu:.42,kick:[1.1,2.3],rearLoss:.45,rearT:.9,lockFront:.35,lockT:1.1};/* mu = 노면 마찰 전체 배율(사고 정도 조절) */
function incLive(c,kind){
 const md=incMD(),s=md/GS,spin=kind==='spin',dt=INC.dt,h0=head(c.d),p0=pt(c.d,c.off),V0=c.v*GS,
  kr=incAng(head(c.d+8)-head(c.d-8))/(16*GS),cd=Math.sign(kr)||(Math.random()<.5?-1:1),dir=Math.random()<.75?cd:-cd,
  agg=.75+.5*Math.random()+.25*Math.min(1,R.rain||0)+(c.mode=='push'?.12:0),
  b=phBody(p0[0]*s,p0[1]*s,h0+(c.yaw||0)),va=h0+Math.atan2(c.ov||0,Math.max(60,V0)),v=V0*s/K;
 b.vx=v*Math.cos(va);b.vy=v*Math.sin(va);b.om=V0*kr/K;
 if(spin)b.om+=dir*(INCLV.kick[0]+(INCLV.kick[1]-INCLV.kick[0])*Math.random())*agg;/* 각도를 순간에 바꾸지 않고 회전 속도로 시작한다 */
 const skill=.45+.4*((c.drv.cmp??60)/100)+.3*reaQ(c.drv),react=.35*(1-.5*reaQ(c.drv));
 let dd=c.d,steer=0,t=0,last=-9;
 const S={live:true,done:false,P:[],imp:[],gEntry:0,sfEnd:'trk',rest:null};
 const sample=()=>{const x=b.x/s,y=b.y/s,V=Math.hypot(b.vx,b.vy)*K/s;
  {let bud=(V*dt*1.5+6)/GS;for(let i=0;i<6;i++){const q=pos(dd),h=head(dd);let dl=((x-q[0])*Math.cos(h)+(y-q[1])*Math.sin(h))/GS;dl=Math.max(-bud,Math.min(bud,dl));dd+=dl;bud-=Math.abs(dl);if(Math.abs(dl)<.01||bud<=0)break}}
  const q=pos(dd),h=head(dd),off=-(x-q[0])*Math.sin(h)+(y-q[1])*Math.cos(h),sf=incSurf(dd,off,b.a-h);
  let rel=b.a-h;const pr=S.P[S.P.length-1];if(pr)rel=pr.b+incAng(rel-pr.b);
  const o={d:dd,off,b:rel,V,sf,x,y,ang:b.a,st:b.dl,vx:b.vx,vy:b.vy,om:b.om};S.P.push(o);S.rest=o;S.sfEnd=sf;return o};
 sample();
 /* i 번째 기록으로 되돌리고 충돌 뒤 속도를 넣어 거기서부터 다시 계산 */
 S.set=(i,v)=>{i=Math.max(0,Math.min(i,S.P.length-1));const o=S.P[i];S.P.length=i+1;S.rest=o;S.done=false;dd=o.d;t=i*dt;
  b.x=o.x*s;b.y=o.y*s;b.a=o.ang;b.vx=o.vx=v.vx;b.vy=o.vy=v.vy;b.om=o.om=v.om;o.V=Math.hypot(v.vx,v.vy)*K/s;S.imp=S.imp.filter(m=>m.i<=i)};
 S.step=()=>{
  const p=S.P[S.P.length-1],sk=p.sf==='wall'?'grav':p.sf,F=INCSF[sk],u=b.vx*Math.cos(b.a)+b.vy*Math.sin(b.a),w=-b.vx*Math.sin(b.a)+b.vy*Math.cos(b.a);
  /* 운전자: 잠깐은 그대로, 그 뒤 진행 방향 쪽으로 앞바퀴를 돌리며 제동 */
  if(t>react){const want=u>3?Math.max(-1,Math.min(1,Math.atan2(w+PHY.lf*b.om,u)/PHY.steer*skill)):0;steer+=Math.max(-3*dt*K,Math.min(3*dt*K,want-steer))}
  const real=t*K,sf={mu:incMu(sk,kind)*INCLV.mu,lat:F.lat,lon:F.lon,drag:F.drag/K,df:.15,
   rear:spin&&real<INCLV.rearT?INCLV.rearLoss:1,front:!spin&&real<INCLV.lockT?INCLV.lockFront:1};
  for(let i=0;i<4;i++){phStep(b,{steer,brk:t>react?.8:.3},dt*K/4,sf)}
  t+=dt;const o=sample();
  if(F.kick&&o.sf!==p.sf)b.om+=(Math.random()*2-1)*F.kick*(.4+.6*Math.min(1,o.V/(330*GS/2)))/K;
  if(o.sf==='grav'&&!S.gEntry)S.gEntry=incKmh(o.V);
  if(o.sf==='wall'){const h=head(o.d),sg=o.off<0?-1:1,nx=-Math.sin(h)*sg,ny=Math.cos(h)*sg,vn=b.vx*nx+b.vy*ny;
   let q=null,best=-1e18;for(const z of phDots(b)){const e=z[0]*nx+z[1]*ny;if(e>best){best=e;q=z}}
   if(vn>0){const vt=Math.abs(-b.vx*ny+b.vy*nx),ty=incPro(o.d,sg)>0;
    if(vn>1.5&&t-last>.25&&S.imp.length<3){S.imp.push({t,vn:vn*3.6,vt:vt*3.6,i:S.P.length-1,ty});last=t}
    phImpulse(b,null,q[0]+nx*PHY.wid/2,q[1]+ny*PHY.wid/2,-nx,-ny);if(ty){b.vx*=.9;b.vy*=.9;b.om*=.9}}
   const push=Math.min(Math.abs(o.off)+incExt(o.b)-(roF(o.d,sg)-1),o.V*dt*1.2+1);
   if(push>0){b.x-=nx*push*s;b.y-=ny*push*s;o.x-=nx*push;o.y-=ny*push;o.off-=sg*push}}
  if(o.V<3||t>=INC.tmax){S.done=true;o.V=0}
 };
 return S}
/* 결과 판정: 첫 충돌 순간, 또는 멈춘 순간에 */
function incLiveJudge(c){const x=c.ix,S=x.S,O=x.O;
 if(S.imp.length&&!x.judged){x.judged=1;Object.assign(O,incOutcome(c,x.kind,S));if(O.sev>=3&&x.oil)x.oil.bad=true}
 if(S.done&&!x.ended){x.ended=1;if(x.judged)O.onTrk=Math.abs(S.rest.off)<39;else Object.assign(O,incOutcome(c,x.kind,S))}}
/* ---------- 차끼리 충돌 (P-3): 접촉은 게임의 carHit(화면 크기)로 찾고, 밀림·회전은 phys.js 충격량으로 ---------- */
const INCHIT={spin:10,hurt:2,cool:.6};/* 접근 속도(m/s): 이 이상이면 상대도 스핀 · 파손 · 같은 상대 재판정 간격(초) */
function incBodyOf(c){const s=incMD()/GS,x=c.ix,live=x&&x.S.live,p=c.wp||pt(c.d,c.off),h=head(c.d),b=phBody(p[0]*s,p[1]*s,h+(x?c.spin||0:c.yaw||0));
 if(live){const o=x.S.P[Math.min(x.S.P.length-1,Math.floor(x.t/INC.dt))];b.vx=o.vx;b.vy=o.vy;b.om=o.om}
 else if(!x){const v=c.v*GS*s/K,a=h+Math.atan2(c.ov||0,Math.max(60,c.v*GS));b.vx=v*Math.cos(a);b.vy=v*Math.sin(a)}
 return b}
function incLiveHit(c,a){
 const x=c.ix,now=x.age;x.cool||={};if(now<(x.cool[a.num]||0))return;
 if(!carHit(c,a))return;
 const A=incBodyOf(c),B=incBodyOf(a),dx=A.x-B.x,dy=A.y-B.y,d=Math.hypot(dx,dy)||1,fixed=a.ix&&!a.ix.S.live||a.ix&&a.ix.st!=='slide',
  vn=phImpulse(A,fixed?null:B,(A.x+B.x)/2,(A.y+B.y)/2,dx/d,dy/d);
 if(!vn)return;x.cool[a.num]=now+INCHIT.cool;
 const put=(car,body)=>{car.ix.S.set(Math.floor(car.ix.t/INC.dt),body);if(!car.ix.hit)car.ix.judged=0;car.ix.ended=0};
 put(c,A);
 const p=pt(c.d,c.off);if(vn>INCHIT.hurt)incSparks(p[0],p[1],8);
 if(fixed)return;
 if(a.ix){put(a,B);return}
 if(vn>INCHIT.spin&&incStart(a,'spin','사고 연루')){if(a.ix.S.live)a.ix.S.set(0,B)}
 else{const h=head(a.d),md=incMD();a.v=Math.max(0,(B.vx*Math.cos(h)+B.vy*Math.sin(h))*K/md);
  a.off=Math.max(-34,Math.min(34,a.off+(-B.vx*Math.sin(h)+B.vy*Math.cos(h))*.15*GS/md));
  if(vn>INCHIT.hurt)incDamage(a,1,'#'+a.num+' '+a.code+' 사고 차량과 접촉')}}
