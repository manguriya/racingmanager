/* ---------- 판단 주행 시제품 (주행 시험 화면 index-race.html 전용) ----------
   이론: 미리 계산한 라인(drvOff)과 그 라인의 속도 계획(drvTarget)을 '머릿속 지식'으로 갖는다.
   실전: 0.1초마다 앞쪽 경로 여러 개를 만들어 걸리는 시간·주변 차·직전 판단과의 차이를 비교해 고른다.
   끄기(이전 시험 주행과 비교): &mind=0 */
const MIND={on:!/[?&]mind=0/.test(location.search),
 every:.1,   /* 판단 간격 (초) */
 edge:36,    /* 흰 선 안쪽에서 쓸 수 있는 옆 폭 */
 gap:16,     /* 나란히 달릴 때 필요한 옆 간격 */
 step:8,     /* 경로를 살피는 간격 (m) */
 show:1,
 race:!window.RACE_TEST&&/[?&]mind=1/.test(location.search),/* 실제 경기(index-test.html)에 적용: &mind=1 */
 ex:.05,esc:12,/* 옆 미끄러짐 허용 비율 · 넘치면 눌러 주는 세기 */
 hits:0};    /* 고른 경로 표시 */
/* 코너의 실제 곡률로 정한 한계 속도(m/s). 넓게 편 주행선만 보면 시케인을 직선처럼 지나가므로, 경기의 코너 속도 계산과 같은 값으로 상한을 둔다 */
function mindCorner(car,d){const k=curAt(d),lat=car.mlat;if(!(k>1e-4)||!lat)return 95;let v=Math.sqrt(lat/k);v=Math.sqrt(latV(lat,v)/k);v=Math.sqrt(latV(lat,v)/k);return Math.min(95,v*incMD()/K)}
/* 속도에 따른 제동 능력(m/s²): 다운포스가 큰 고속에서는 약 5G, 저속에서는 약 1.7G */
const mindBrake=(v,mu,kd,b)=>Math.max(16,Math.min(50,mu*(PHY.g+kd*v*v)*.9+PHY.cd*v*v/PHY.m))*Math.min(1.1,b);
const mindClip=o=>Math.max(-MIND.edge,Math.min(MIND.edge,o));
/* 이론 라인에서 벗어난 정도: 지금 값·기울기에서 목표 값까지 매끄럽게 */
function mindDev(P,d){const u=Math.max(0,Math.min(1,sWrap(d-P.d0,TL)/P.len)),u2=u*u,u3=u2*u;
 return(2*u3-3*u2+1)*P.e0+(u3-2*u2+u)*P.len*P.k0+(3*u2-2*u3)*P.e1}
function mindOff(G,d){return mindClip(drvOff(d,G.S)+mindDev(G.mp,d))}
function mindPlan(G){DRV.cur=G;const s=incMD()/GS,b=G.b,S=G.S,V=Math.hypot(b.vx,b.vy),f0=drvFrame(G.d),m=s*f0.t,/* d 1 = m 미터 */
  H=Math.max(90,Math.min(240,V*3)),n=Math.ceil(H/MIND.step),dd=MIND.step/m,F=[];
 for(let i=0;i<=n;i++){const d=G.d+i*dd,f=drvFrame(d);F.push({d,x:f.p[0]*s,y:f.p[1]*s,nx:f.nx*f.n*s,ny:f.ny*f.n*s,r:drvOff(d,S)})}
 const e0=(G.lat||0)-F[0].r,
  /* 지금 차가 향한 방향이 이론 라인과 얼마나 다른가 (경로가 이어지도록) */
  head=Math.atan2(b.vy,b.vx)-Math.atan2(f0.ty,f0.tx),hd=Math.atan2(Math.sin(head),Math.cos(head)),
  k0=V>8?Math.max(-.25,Math.min(.25,Math.tan(Math.max(-.6,Math.min(.6,hd)))*(s*f0.t)/(s*f0.n)-(F[1].r-F[0].r)/dd)):0,
  len=Math.max(30,Math.min(H*.7,V*1.1+20))/m,
  mu=PHY.mu*DRV.grip*S.g,kd=PHY.cl/PHY.m,ab0=S.b,
  end=(()=>{const side=G.side;G.side=0;drvTarget.V=V;let v=drvTarget(F[n].d,s);G.side=side;
   if(G.game)for(let x=0;x<=260;x+=10){const vc=mindCorner(G.car,F[n].d+x/m);v=Math.min(v,Math.sqrt(vc*vc+2*24*x))}return v})(),/* 시야 너머는 이론으로 */
  lim=F.map((q,i)=>G.game?Math.min(mindCorner(G.car,q.d),i<n?mindCorner(G.car,q.d+dd/2):95):95);
 /* 주변 차: 지금 속도·옆 위치가 이어진다고 본다 */
 const near=mindNear(G,m).filter(o=>o.g>-35&&o.g<H+40);
 /* 다음 코너의 안쪽이 어느 옆인지 */
 let cor=null;for(let i=2;i<=n-2;i++){const a=F[i-2],q=F[i],c=F[i+2],ux=q.x-a.x,uy=q.y-a.y,wx=c.x-q.x,wy=c.y-q.y,turn=Math.atan2(ux*wy-uy*wx,ux*wx+uy*wy);
  if(Math.abs(turn)>.16){cor={i,d:q.d,side:(wx-ux)*q.nx+(wy-uy)*q.ny>0?1:-1};break}}
 const car=G.car||{},aggr=Math.max(0,Math.min(1,((car.drv&&car.drv.brk||60)-40)/55)),
  alongside=near.some(o=>Math.abs(o.g)<7),
  chaser=near.find(o=>o.g<=-5&&o.g>-30&&(o.v>V+.5||o.g>-14)),
  prey=!car.yld&&near.filter(o=>o.g>4&&o.g<35&&!o.crash&&V>o.v-2).sort((a,b)=>a.g-b.g)[0];
 /* 방어: 코너 전에 안쪽을 한 번만 잡고, 그 코너를 지날 때까지 바꾸지 않는다 */
 if(G.def&&sWrap(G.d-G.def.d,TL)>0)G.def=null;
 if(!G.def&&!car.yld&&!alongside&&chaser&&!(prey&&prey.g<14)&&cor&&cor.i*MIND.step>30)G.def={d:cor.d,side:cor.side};
 const di=G.def?Math.max(1,Math.min(n,Math.round(sWrap(G.def.d-G.d,TL)/dd))):0,
  ab=ab0*(prey&&cor&&alongside?1.06:1),/* 나란히 들어갈 때는 조금 늦게 제동 */
  goals=[0,e0,e0-8,e0+8,-14,14,-26,26];
 for(const o of near)if(o.g>0)for(const side of[-1,1])goals.push(o.lat+side*(MIND.gap+4)-F[n].r);
 if(G.def)goals.push(G.def.side*22-F[n].r);
 if(cor&&prey)goals.push(cor.side*26-F[n].r);
 if(car.yld)goals.push((car.ys||1)*28-F[n].r);
 /* 바로 앞에 같은 길로 가는 차가 있으면 거리에 맞춰 속도를 줄인다 (차 길이 5.4m + 여유) */
 const front=near.filter(o=>o.g>0&&o.g<40&&Math.abs(o.lat-(G.lat||0))<12);
 G.fc=front.length?Math.min(...front.map(o=>o.v+(o.g-10)*.9)):1e9;
 let best=null;
 for(const e1 of goals){const P={d0:G.d,e0,k0,e1,len},off=F.map(q=>mindClip(q.r+mindDev(P,q.d))),
   X=F.map((q,i)=>q.x+q.nx*off[i]),Y=F.map((q,i)=>q.y+q.ny*off[i]),v=lim.slice(),ds=[];
  for(let i=0;i<n;i++)ds.push(Math.hypot(X[i+1]-X[i],Y[i+1]-Y[i])||.1);
  for(let i=1;i<n;i++){const ux=X[i]-X[i-1],uy=Y[i]-Y[i-1],wx=X[i+1]-X[i],wy=Y[i+1]-Y[i],
    kap=Math.abs(Math.atan2(ux*wy-uy*wx,ux*wx+uy*wy))/((ds[i-1]+ds[i])/2),need=kap-mu*kd;if(need>0)v[i]=Math.min(v[i],Math.sqrt(mu*PHY.g/need))}
  v[0]=v[1];v[n]=Math.min(v[n-1],end);
  /* 주변 차와 겹치는 지점을 찾는다 */
  let cost=Math.abs(e1)*.004+(G.mp?Math.abs(e1-G.mp.e1)*.006:0),t=0,u=Math.max(V,8),cap=1e9;
  if(G.def)cost+=.5*Math.abs(off[di]-G.def.side*20)/36;
  if(prey&&cor&&off[cor.i]*cor.side>prey.lat*cor.side+MIND.gap*.8)cost-=.15+.3*aggr;/* 추월: 앞차보다 안쪽으로 */
  if(car.yld)cost+=.5*Math.abs(off[Math.min(n,8)]-(car.ys||1)*28)/36;/* 블루 플래그: 비켜 준다 */
  /* 사고 차: 알아본 거리부터 속도를 줄인다 (능력치가 높을수록 멀리서) */
  for(const o of near)if(o.crash&&o.g>0&&o.g<110+130*(car.drv?incAware(car):.6))for(let i=1;i<=n;i++){const a=i*MIND.step-o.g;if(a>-45&&a<20)v[i]=Math.min(v[i],30)}
  const hit=new Set();
  for(let i=1;i<=n;i++){const h=ds[i-1]/u;t+=h;u=Math.max(8,Math.min(v[i],cap,u+10*S.p*h));
   for(const o of near){if(hit.has(o))continue;const along=o.g+o.v*t-i*MIND.step;
    if(Math.abs(along)<(o.g>0?8:6)&&Math.abs(off[i]-o.lat)<MIND.gap+(o.crash?8:0)){hit.add(o);
     if(Math.abs(o.g)<7)cost+=4;/* 옆에 있는 차 쪽으로는 꺾지 않는다 */
     else if(o.g>0){/* 앞차: 그 자리부터 속도를 맞춰 따라가야 한다 */const sp=Math.max(o.crash?6:8,o.v-(Math.abs(o.g)<12?4:1));/* 바짝 붙었으면 조금 더 늦춰 거리를 벌린다 */cap=Math.min(cap,sp);
       for(let j=i;j<=n;j++)v[j]=Math.min(v[j],sp);cost+=(o.crash?3:.12*(1.3-S.skill)+.03*Math.max(0,V-o.v))/(.5+t)}}}}
  /* 제동 한계를 뒤에서부터 적용한 뒤 걸리는 시간 */
  for(let i=n-1;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]*v[i+1]+2*mindBrake(v[i+1],mu,kd,ab)*ds[i]));
  let T=0,w=Math.max(V,8);for(let i=1;i<=n;i++){const nx=Math.max(8,Math.min(v[i],Math.sqrt(w*w+2*10*S.p*ds[i-1])));T+=2*ds[i-1]/(w+nx);w=nx}
  /* 빠져나가는 속도가 높을수록 이득 */
  cost+=T-w*.01;
  if(!best||cost<best.cost)best={cost,P,v,off}}
 G.mp=Object.assign(best.P,{v:best.v,dd,X:F.map((q,i)=>[(q.x+q.nx*best.off[i])/s,(q.y+q.ny*best.off[i])/s])})}
const mindV=(P,d)=>{const u=Math.max(0,Math.min(P.v.length-1.001,sWrap(d-P.d0,TL)/P.dd)),i=u|0;return P.v[i]+(P.v[i+1]-P.v[i])*(u-i)};
/* 주변 차 목록: 시험 화면은 시험차끼리, 실제 경기는 경기 차량 전부 (피트·리타이어 제외) */
function mindNear(G,m){if(!G.game)return DRV.cars.filter(o=>o!==G).map(o=>({g:sWrap(o.d-G.d,TL)*m,v:o.crash>0?0:Math.hypot(o.b.vx,o.b.vy),lat:o.lat||0,crash:o.crash>0}));
 const mps=incMD()/K;return R.cars.filter(o=>o!==G.car&&!o.dnf&&!o.fin&&!o.inPit&&!o.ps).map(o=>({g:sWrap(o.d-G.d,TL)*m,v:o.v*mps,lat:o.off,crash:!!(o.spin||o.stopT>0||o.v*mps<12)}))}
/* ── 실제 경기 적용 (&mind=1): 평상시 주행을 판단 주행이 맡고, 피트·사고·SC/VSC·출발 직후는 기존 방식 ── */
function mindGame(c,dt){const mps=incMD()/K,s=incMD()/GS;
 if(dt<=0||c.ps||c.inPit||c.ix||c.stopT>0||c.spin||c.wp||c.fin||c.dnf||c.lkT>0||c.lkR>0||R.flag>=1||c.pbOut>R.t||R.t<6||c.v*mps<(c.pb?12:22)||(!c.pb&&Math.abs(c.off)>34)){c.pb=null;return false}
 const save=DRV.cur;let G=c.pb;
 if(!G||G.tr!==TR||Math.abs(sWrap(c.d-G.d,TL))>20||Math.abs(c.off-G.lat)>14){
  G=c.pb={game:1,car:c,tr:TR,S:drvStyle(c),at:R.t,side:0,d:c.d,lat:c.off,laps:[],outs:0,run:0,t:0};drvReset(G,c.d,c.v*mps);
  const p=pt(c.d,c.off);Object.assign(G.b,{x:p[0]*s,y:p[1]*s,real:1})}
 else{const p=pt(G.d,G.lat),q=pt(c.d,c.off);G.b.x+=(q[0]-p[0])*s;G.b.y+=(q[1]-p[1])*s;G.d=c.d}
 if(R.t-G.at>1){G.at=R.t;G.S=drvStyle(c)}
 const d0=G.d,lat0=G.lat;mindMove(G,dt);DRV.cur=save;
 if(!isFinite(G.d+G.lat)||Math.abs(G.lat)>60){c.pb=null;c.pbOut=R.t+3;return false}
 const dd=sWrap(G.d-d0,TL);c.d+=dd;G.d=c.d;c.ov=Math.max(-45,Math.min(45,(G.lat-lat0)/dt));c.off=G.lat;c.v=Math.max(0,dd/dt);
 {const b=G.b,u=b.vx*Math.cos(b.a)+b.vy*Math.sin(b.a),w=-b.vx*Math.sin(b.a)+b.vy*Math.cos(b.a);c.slr=Math.abs(Math.atan2(w-PHY.lr*b.om,Math.max(8,u)))}/* 뒷바퀴 미끄럼각 (자국 그림용) */
 c.bkp=G.inp.brk;c.thp=G.inp.thr;c.brk=Math.round(c.bkp*100);c.thr=Math.round(c.thp*100);
 c.gLatG=Math.min(6,Math.abs(G.b.om)*Math.hypot(G.b.vx,G.b.vy)/PHY.g);c.gLat=Math.min(1,c.gLatG/5);c.gLon=Math.max(-5.5,Math.min(2,G.b.ax/PHY.g));return true}
/* 프레임마다: 차끼리 접촉, 켜짐 표시 */
function mindRace(dt){if(!(dt>0)||R.red||R.cd>0||R.intro>0)return;
 const L=R.cars.filter(c=>c.pb&&c.pb.b&&!c.dnf&&!c.fin&&!c.inPit),r=PHY.wid;
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i].pb.b,B=L[j].pb.b;if(Math.hypot(A.x-B.x,A.y-B.y)>PHY.len+1)continue;
  for(const p of phDots(A))for(const q of phDots(B)){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<r&&d>1e-6){const nx=(p[0]-q[0])/d,ny=(p[1]-q[1])/d,h=Math.min(.3,(r-d)/2);
     if(phImpulse(A,B,(p[0]+q[0])/2,(p[1]+q[1])/2,nx,ny)>0)MIND.hits++;A.x+=nx*h;A.y+=ny*h;B.x-=nx*h;B.y-=ny*h}}}
 /* 경기 중 라인 계산은 한 번에 수십~수백 ms 씩 화면을 멈춰서 하지 않는다 — 이론 라인은 트랙의 기본 레코드라인 */
 if(!$('#mindtag')){const e=document.createElement('div');e.id='mindtag';e.textContent='판단 주행 시험 중';e.style.cssText='position:fixed;left:8px;bottom:8px;z-index:99;background:#0a0e14cc;color:#3ff;font:12px sans-serif;padding:4px 8px;border-radius:6px;pointer-events:none';document.body.appendChild(e)}}
function mindMove(G,dt){if(G.crash>0){G.mp=null;return drvMove(G,dt)}
 G.b.real=1;DRV.cur=G;const s=incMD()/GS,b=G.b,rdt=dt*K;let left=rdt;
 while(left>1e-6){const h=Math.min(.02,left);left-=h;
  G.mt=(G.mt||0)-h;if(!G.mp||G.mt<=0){mindPlan(G);G.mt=MIND.every*(G.game?2.2:1)}/* 실제 경기는 16대라 조금 드물게 */
  const V=Math.hypot(b.vx,b.vy),f=drvFrame(G.d),L=PHY.lf+PHY.lr,ld=DRV.look[0]+DRV.look[1]*V,da=G.d+ld/(s*f.t),
   aim=pt(da,mindOff(G,da)),al=Math.atan2(aim[1]*s-b.y,aim[0]*s-b.x)-b.a,alpha=Math.atan2(Math.sin(al),Math.cos(al)),
   want=Math.max(-1,Math.min(1,Math.atan2(2*L*Math.sin(alpha),ld)/PHY.steer));
  /* 핸들은 사람 손처럼 한 번에 꺾이지 않는다 */
  G.st=(G.st||0)+Math.max(-4*h,Math.min(4*h,want-(G.st||0)));
  const lead=Math.max(3,V*.2),vt=Math.min(mindV(G.mp,G.d+lead/(s*f.t)),Math.max(8,G.fc??1e9)),req=(vt*vt-V*V)/(2*lead),e=vt-V,I=G.inp={steer:G.st,thr:0,brk:0};
  if(req<-6||e<-2)I.brk=Math.min(1,Math.max(0,-req-PHY.cd*V*V/PHY.m)*PHY.m/PHY.brk+Math.max(0,-e)/12);
  else I.thr=Math.max(0,Math.min(1,.25+e/3))*Math.min(1,G.S.p)*(1-.4*Math.abs(G.st));
  const vx=b.vx*Math.cos(b.a)+b.vy*Math.sin(b.a),vy=-b.vx*Math.sin(b.a)+b.vy*Math.cos(b.a),sl=Math.atan2(vy,Math.max(4,Math.abs(vx)));
  if(Math.abs(sl)>.12){I.thr*=Math.max(0,1-(Math.abs(sl)-.12)*8);I.steer=Math.max(-1,Math.min(1,I.steer+sl/PHY.steer*.8))}
  I.x=I.thr>.7&&!I.brk&&Math.abs(want)<.04&&e>8&&R.rain<.55;
  phStep(b,I,h);
  /* 옆 미끄러짐을 눌러 타이어가 노면을 물고 돌게 한다 (스핀은 경기 쪽이 정한다) */
  {const C=Math.cos(b.a),S=Math.sin(b.a),u=b.vx*C+b.vy*S,w=-b.vx*S+b.vy*C,ex=Math.abs(w)-Math.max(1,Math.abs(u))*MIND.ex;
   if(ex>0){const k=Math.min(1,h*MIND.esc),dw=-Math.sign(w)*ex*k;b.vx-=S*dw;b.vy+=C*dw;b.om*=1-k*.4}}
  G.t+=h;for(let n=0;n<2;n++){const q=drvFrame(G.d),x=((b.x/s-q.p[0])*q.tx+(b.y/s-q.p[1])*q.ty)/q.t;G.d+=x;G.run+=x}
  if(G.run>=TL){G.run=Math.max(0,G.run-TL);G.laps.push(+G.t.toFixed(2));G.t=0}
  const g=drvFrame(G.d),off=((b.x/s-g.p[0])*g.nx+(b.y/s-g.p[1])*g.ny)/g.n;G.lat=off;
  if(Math.abs(off)>100||!isFinite(off)){G.outs++;G.mp=null;drvReset(G,G.d,20);break}}}
/* 추월 횟수: 앞뒤가 바뀌고 거리가 벌어진 경우 */
function mindCount(){const L=DRV.cars,P=L.map((G,n)=>G.laps.length*TL+G.run-n*60),M=DRV.ahead||(DRV.ahead={});
 for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const x=P[i]-P[j];if(Math.abs(x)<12)continue;const k=i+':'+j,v=x>0?1:-1;if(M[k]&&M[k]!==v)DRV.passes=(DRV.passes||0)+1;M[k]=v}}
