/* ---------- 운전자 모델 (P-4a) ----------
   반투명 '시험 주행차' 1대가 phys.js 로 레코드라인을 따라 달린다. 경기 결과에는 영향이 없다.
   기본 꺼짐. 켜기: 주소에 &drv=1, 또는 콘솔에서 DRV.on=1 (끄기 DRV.on=0) */
const DRV={fuel:null,/* 시험용 연료 kg. null = 레이스 진행률에 따름 */
 solo:window.RACE_TEST?1:0,rate:1,/* solo: 주행 시험 화면(index-race.html). 기존 차는 멈추고 숨긴다 */
 on:window.RACE_TEST||/[?&]drv=1/.test(location.search)?1:0,
 grip:.62,        /* 코너에서 한계 접지력의 몇 % 를 쓸지 */
 ff:1,            /* 1 = 필요한 감속도만큼 브레이크를 밟는다 (0 = 이전의 속도 차 비례 방식) */
 tc:1,            /* 1 = 미끄러지면 가속을 풀고 역조향 */
 brake:24,        /* 계획 감속도 (m/s²) — 클수록 늦게 제동 */
 look:[12,.4],
 num:null,        /* 볼 차량 번호 목록. null 이면 첫 차와 마지막 차 */
 opt:2500,err:6,  /* 랩타임 다듬기 횟수 · 능력이 낮을 때의 라인 오차(px) */
 wide:36,ln:{TR:null,TL:0,m:{}},cur:null,
 cars:null};
function drvFrame(d){const p=pt(d,0),q=pt(d+1,0),o=pt(d,1),t=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=Math.hypot(o[0]-p[0],o[1]-p[1])||1;
 return {p,tx:(q[0]-p[0])/t,ty:(q[1]-p[1])/t,t,nx:(o[0]-p[0])/n,ny:(o[1]-p[1])/n,n}}
/* 실제 경기 차량의 성향별 주행 라인. 라인 모양만 바꾸고 속도·랩타임 계산은 그대로. 끄기: 주소에 &line=0
   늦은 정점 = 기본 라인보다 늦게 꺾음, 이른 정점 = 먼저 꺾음, 넓게 = 폭을 더 씀 */
const DRVLINE={on:!/[?&]line=0/.test(location.search),late:[7,1],early:[-6,1],wide:[0,1.15],max:34};
function drvKind(c){const n=k=>drvSpd(c.drv,k,R.rain),B=n('brk'),M=n('tm'),P=n('pace');return B>=M&&B>=P?'late':M>=P?'wide':'early'}
function drvRL(c,d,q){if(!DRVLINE.on)return RL(d,q);const[sh,w]=DRVLINE[drvKind(c)];return Math.max(-DRVLINE.max,Math.min(DRVLINE.max,RL(d-sh,q)*w))}
/* 드라이버·차량별 성향: 접지력(g)·제동(b)·가속(p) 배율과 실수 폭(err, px) */
function drvStyle(c){const n=k=>drvSpd(c.drv,k,R.rain)/100,m=mdOf(c),up=v=>Math.max(0,Math.min(1,v)),
 gr=Math.max(.55,Math.min(1.15,grip(c)||1)),/* 타이어 종류·마모·온도, 노면 고무(에볼루션), 날씨, 서킷 숙련도, 부품 */
 S={g:(.9+.13*up(n('pace')))*Math.sqrt(m.lat||1)*gr,b:(.8+.3*up(n('brk')))*(m.brk||1)*gr,p:1,
  skill:up(.5*n('pace')+.25*n('brk')+.25*n('tm')),num:c.num};
 /* 주행 성향: 가장 앞선 능력이 정한다 (브레이킹=늦은 정점, 타이어 관리=넓게, 페이스=이른 정점) */
 S.style=drvKind(c);
 /* 연료 무게: 빈 차를 기준으로 무거울수록 코너·제동이 느려진다 (주행이 불안정해지지 않게 1 을 넘기지 않음. 가속은 drvMove 에서) */
 const mk=FUEL.mass/(FUEL.mass+(DRV.fuel??fuelKg(c)));S.g*=mk**FUEL.lat;S.b*=mk**FUEL.brk;S.p*=mk**FUEL.pwr;
 /* 팀 R&D: 경기 코드와 같은 값(엔진·공력·섀시). 최고 성능을 1 로 두고 낮을수록 느려진다 */
 const T=c.team,top=.93+100*.0014;
 S.p*=Math.min(1,(.93+(T.rd.eng+engPow(T))*.0014)/top);S.g*=Math.sqrt(Math.min(1,(.93+T.rd.aero*.0014)/top));S.b*=Math.min(1,.9+(T.rd.chs+focMod(T).cb)*.002);
 S.key=c.num+':'+Math.round(S.g*20)+','+Math.round(S.b*20)+','+Math.round(S.p*20);return S}
const DRV_DEF={g:1,b:1,p:1,skill:1,num:0,key:'0'};
/* 라인의 예상 랩타임: 코너 한계 속도 → 가속·제동 한계를 앞뒤로 적용 */
function drvLap(F,o,S,s){const N=o.length,X=new Float64Array(N),Y=new Float64Array(N),ds=new Float64Array(N),v=new Float64Array(N);
 for(let i=0;i<N;i++){X[i]=(F[i][0]+F[i][2]*o[i])*s;Y[i]=(F[i][1]+F[i][3]*o[i])*s}
 const k=PHY.cl/PHY.m,mu=PHY.mu*DRV.grip*S.g;let low=0;
 for(let i=0;i<N;i++){const a=(i-2+N)%N,c=(i+2)%N,ux=X[i]-X[a],uy=Y[i]-Y[a],wx=X[c]-X[i],wy=Y[c]-Y[i],
   kap=Math.abs(Math.atan2(ux*wy-uy*wx,ux*wx+uy*wy))/((Math.hypot(ux,uy)+Math.hypot(wx,wy))/2||1),need=kap-mu*k;
  v[i]=need>0?Math.min(95,Math.sqrt(mu*PHY.g/need)):95;ds[i]=Math.hypot(X[(i+1)%N]-X[i],Y[(i+1)%N]-Y[i]);if(v[i]<v[low])low=i}
 const aB=DRV.brake*S.b,P=(PHY.ice+PHY.ers)*S.p/PHY.m,drag=PHY.cd/PHY.m;
 for(let n=1;n<=N;n++){const i=(low+n)%N,h=(i-1+N)%N,u=v[h],a=Math.min(mu*PHY.g*.7,P/Math.max(u,8))-drag*u*u;v[i]=Math.min(v[i],Math.sqrt(Math.max(1,u*u+2*a*ds[h])))}
 for(let n=1;n<=N;n++){const i=(low-n+N)%N,c=(i+1)%N;v[i]=Math.min(v[i],Math.sqrt(v[c]*v[c]+2*aB*ds[i]))}
 let T=0;for(let i=0;i<N;i++)T+=2*ds[i]/(v[i]+v[(i+1)%N]);drvLap.v=v;return T}
/* 코너 구간을 실제로 주행시켜 걸린 시간 (이탈하면 Infinity) */
function drvSector(S,o,du,from,to,laps){/* laps 를 주면 그 바퀴의 랩타임을 잰다 */const keep=DRV.cur,C=DRV.ln,old=C.m[S.key];C.m[S.key]={du,o,v:o};
 const G={TR,S,laps:[],outs:0,run:0,t:0};drvReset(G,from,30);
 for(let i=0;i<(laps?12000:2500)&&(laps?G.laps.length<laps:G.run<to-from)&&!G.outs;i++)drvMove(G,1/60);/* 화면과 같은 간격으로 */
 DRV.cur=keep;if(old)C.m[S.key]=old;else delete C.m[S.key];if(laps)return G.outs||G.laps.length<laps?Infinity:G.laps[laps-1];return G.outs||G.run<to-from?Infinity:G.t-(G.run-(to-from))*.005}
/* 코너 라인 유형: [진입 바깥, 정점 안쪽, 탈출 바깥, 정점 위치 이동, 진입 길이, 탈출 길이] (옆 값은 트랙 폭 비율, 길이는 점 개수) */
const DRVPAT={late:[.9,.95,.8,4,22,28],deep:[1,.9,1,7,24,34],early:[.8,.9,.9,-3,18,30],wide:[1,.7,1,0,30,30],tight:[.4,.9,.4,0,16,16]};
/* 코너마다 라인 유형과 직선화를 시험한다. 시간은 코너 앞부터 다음 코너 직전(직선 포함)까지 재서,
   코너에서 손해를 봐도 이어지는 직선에서 더 벌면 채택한다 */
function* drvCorners(S,o,du,apex,F,clip){const N=o.length,W=DRV.wide,X=(n,i)=>F[i][0]+F[i][2]*n[i],Y=(n,i)=>F[i][1]+F[i][3]*n[i];
 /* 드라이버 성향: 같은 값이면 먼저 시험한 라인이 남으므로 순서가 선수마다 다르다 */
 const names=Object.keys(DRVPAT),r=S.num%names.length,order=names.slice(r).concat(names.slice(0,r));
 for(let j=0;j<apex.length;j++){const c=apex[j],p=F[(c-4+N)%N],f=F[c],q=F[(c+4)%N],ins=(q[0]-2*f[0]+p[0])*f[2]+(q[1]-2*f[1]+p[1])*f[3]>0?1:-1,
   gap=((apex[(j+1)%apex.length]-c+N)%N)||N,from=(c-40)*du,to=(c+Math.max(45,Math.min(220,gap)))*du;let best=drvSector(S,o,du,from,to);
  const put=(n,i,v,q)=>{const k=(i+2*N)%N;n[k]=clip(n[k]+(v-n[k])*q)},ease=u=>.5-.5*Math.cos(Math.PI*u);
  const tries=order.map(name=>n=>{const[en,ap,ex,sh,le,lx]=DRVPAT[name],m=c+sh,a=-ins*W*en,b=ins*W*ap,e=-ins*W*ex;
   for(let k=-le-10;k<=lx+10;k++){const v=k<-le?a:k<0?a+(b-a)*ease((k+le)/le):k<lx?b+(e-b)*ease(k/lx):e,
     fade=k<-le?(k+le+10)/10:k>lx?(lx+10-k)/10:1;put(n,m+k,v,fade)}});
  for(const w of[14,26])tries.push(n=>{const i0=(c-w+N)%N,i1=(c+w)%N,ax=X(n,i0),ay=Y(n,i0),bx=X(n,i1),by=Y(n,i1);
    for(let k=1;k<2*w;k++){const i=(i0+k)%N,g=F[i],u=k/(2*w),x=ax+(bx-ax)*u,y=ay+(by-ay)*u;n[i]=clip(((x-g[0])*g[2]+(y-g[1])*g[3])/(g[2]*g[2]+g[3]*g[3]))}});
  for(const mod of tries){const n=o.slice();mod(n);drvSmooth(n,6);/* 매끄럽게 편 뒤에 잰다 */const T=drvSector(S,n,du,from,to);if(T<best-.03){best=T;o.set(n)}yield}
  /* 성향 라인: 0.08초 안쪽의 차이면 자기 방식대로 돈다 */
  {const n=o.slice();order.length&&tries[order.indexOf(S.style||'late')](n);drvSmooth(n,6);if(drvSector(S,n,du,from,to)<best+.08)o.set(n)}
  yield}}
/* 라인의 꺾임을 펴 준다 (이웃 점과 평균을 n번) */
function drvSmooth(o,n){const N=o.length;while(n-->0){let prev=o[N-1];const first=o[0];for(let i=0;i<N;i++){const c=o[i];o[i]=(prev+2*c+(i<N-1?o[i+1]:first))/4;prev=c}}return o}
/* 라인 만들기: 부드러운 기본 라인 → 구간을 조금씩 옮겨 보며 예상 랩타임이 줄 때만 채택.
   성향이 다르면 가장 빠른 라인도 달라진다. 능력이 낮으면 덜 다듬고 작은 오차가 남는다 */
function* drvBuild(S){const N=Math.max(64,Math.round(TL/4))&~15,du=TL/N,F=[],o=new Float64Array(N),W=DRV.wide,s=incMD()/GS;
 for(let i=0;i<N;i++){const f=drvFrame(i*du);F.push([f.p[0],f.p[1],f.nx*f.n,f.ny*f.n]);o[i]=Math.max(-W,Math.min(W,RL(i*du,1)))}
 const X=i=>F[i][0]+F[i][2]*o[i],Y=i=>F[i][1]+F[i][3]*o[i],clip=v=>Math.max(-W,Math.min(W,v));
 for(const st of[16,8,4,2,1])for(let it=0;it<30;it++)for(let i=0;i<N;i+=st){
  const a=(i-2*st+N)%N,b=(i-st+N)%N,c=(i+st)%N,e=(i+2*st)%N,f=F[i],
   tx=(4*(X(b)+X(c))-X(a)-X(e))/6,ty=(4*(Y(b)+Y(c))-Y(a)-Y(e))/6;
  o[i]=clip(((tx-f[0])*f[2]+(ty-f[1])*f[3])/(f[2]*f[2]+f[3]*f[3]));
  if(st>1){const p=o[i],q=o[c];for(let k=1;k<st;k++)o[(i+k)%N]=p+(q-p)*k/st}}
 let seed=S.num*7919+17;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;
 let best=drvLap(F,o,S,s);const its=Math.round(DRV.opt*(.35+.65*S.skill)),old=new Float64Array(N);
 for(let n=0;n<its;n++){const c=rnd()*N|0,w=10+(rnd()*rnd()*60|0),amp=(rnd()-.5)*(n<its/2?30:12);
  old.set(o);for(let k=-w;k<=w;k++){const i=(c+k+N)%N,q=.5+.5*Math.cos(Math.PI*k/w);o[i]=clip(o[i]+amp*q)}
  const T=drvLap(F,o,S,s);if(T<best)best=T;else o.set(old);if(n%60===59)yield}
 /* 코너 정점 집중 탐색: 정점마다 안팎으로 크고 작게 옮겨 보고 빨라지면 채택 */
 const bend=i=>{const a=F[(i-4+N)%N],b=F[i],c=F[(i+4)%N],ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1];return Math.abs(Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy))},
  K_=Array.from({length:N},(_,i)=>bend(i)),apex=[];
 for(let i=0;i<N;i++){let top=K_[i]>.12;for(let k=-8;top&&k<=8;k++)if(K_[(i+k+N)%N]>K_[i])top=false;if(top&&(!apex.length||i-apex[apex.length-1]>8))apex.push(i)}
 if(S.skill>.3)for(let round=0;round<3;round++)for(const c of apex)for(const sh of[-5,0,5])for(const w of[8,16,30])for(const amp of[14,-14,5,-5]){
  old.set(o);for(let k=-w;k<=w;k++){const i=(c+sh+k+2*N)%N,q=.5+.5*Math.cos(Math.PI*k/w);o[i]=clip(o[i]+amp*q)}
  const T=drvLap(F,o,S,s);if(T<best-.005)best=T;else o.set(old);yield}
 const err=(1-S.skill)*DRV.err,ph=rnd()*6.28;for(let i=0;i<N;i++)o[i]=clip(o[i]+err*Math.sin(i/N*6.283*23+ph));
 drvSmooth(o,12);
 /* 코너 탐색의 출발점: 다듬은 라인과 기본 라인 중 실제 주행이 빠른 쪽. 결과가 더 느리면 출발점으로 되돌린다 */
 const lap=n=>drvSector(S,n,du,R.cars[0].d,0,2),rl=new Float64Array(N);for(let i=0;i<N;i++)rl[i]=clip(RL(i*du,1));drvSmooth(rl,6);
 yield;let top=lap(o);yield;const T0=lap(rl);if(!(top<T0)){o.set(rl);top=T0}
 if(S.skill>.3){const start=o.slice();yield;yield* drvCorners(S,o,du,apex,F,clip);if(!(lap(o)<top+.4))o.set(start)}/* 성향 때문에 한 바퀴 0.4초까지는 허용 */
 /* 마지막 확인: 살짝만 편 기본 라인이 더 빠르면 그것을 쓴다 */
 const soft=new Float64Array(N);for(let i=0;i<N;i++)soft[i]=clip(RL(i*du,1));drvSmooth(soft,6);
 yield;const T1=lap(o);yield;if(!(T1<lap(soft)+.4))o.set(soft);
 const est=drvLap(F,o,S,s);
 return {TL,TR,du,o,v:drvLap.v,est}}
function drvOff(d,S=(DRV.cur&&DRV.cur.S)||DRV_DEF){if(!DRV.wide)return RL(d,1);const C=DRV.ln,L=C.TR===TR&&C.m[S.key];
 if(!L)return RL(d,1);/* 계산이 끝나기 전에는 기본 라인 */
 const N=L.o.length,u=((d/L.du)%N+N)%N,i=u|0,k=u-i,a=L.o[(i-1+N)%N],b=L.o[i%N],c=L.o[(i+1)%N],e=L.o[(i+2)%N];
 return b+.5*k*(c-a+k*(2*a-5*b+4*c-e+k*(3*(b-c)+e-a)))}/* 점 사이는 곡선으로 잇는다 */
/* 라인 계산은 화면이 멈추지 않게 프레임마다 조금씩. 조건이 바뀌면 새 라인을 만들어 교체 */
function drvPlan(G,dt){const C=DRV.ln;if(C.TR!==TR||C.TL!==TL){C.TR=TR;C.TL=TL;C.m={};G.job=null}
 G.chk=(G.chk||0)-dt;
 if(!G.job&&G.chk<=0){G.chk=3;const S=drvStyle(G.car);if(C.m[S.key])G.S=S;else G.job={S,it:drvBuild(S)}}
 if(!G.job)return;const keep=DRV.cur;DRV.cur={S:G.job.S};const r=G.job.it.next();DRV.cur=keep;
 if(r.done){C.m[G.job.S.key]=r.value;G.S=G.job.S;G.job=null}}
const drvLine=(d,s)=>{const p=pt(d,Math.max(-DRV.wide,Math.min(DRV.wide,drvOff(d)+(DRV.cur&&DRV.cur.side||0))));return[p[0]*s,p[1]*s]};/* 지금 계산 중인 시험차의 라인 (m) */
function drvReset(G,d,V){DRV.cur=G;const s=incMD()/GS,a=drvLine(d,s),b=drvLine(d+4,s);
 return Object.assign(G,{b:phBody(a[0],a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),V),d,inp:{}})}
/* 앞쪽 라인의 굽은 정도로 지금 낼 수 있는 속도 (m/s) */
function drvTarget(d,s){const S=DRV.cur?DRV.cur.S:DRV_DEF,step=6,du=step/(s*drvFrame(d).t),k=PHY.cl/PHY.m,mu=PHY.mu*DRV.grip*S.g,V=drvTarget.V||0;let v=105,req=0,a=drvLine(d,s),b=drvLine(d+du,s);
 for(let i=2;i<=45;i++){const c=drvLine(d+du*i,s),ux=b[0]-a[0],uy=b[1]-a[1],wx=c[0]-b[0],wy=c[1]-b[1],
   kap=Math.abs(Math.atan2(ux*wy-uy*wx,ux*wx+uy*wy))/(Math.hypot(ux,uy)||1),need=kap-mu*k;
  if(need>0){const vc2=mu*PHY.g/need,dist=Math.max(0,(i-2)*step);v=Math.min(v,Math.sqrt(vc2+2*DRV.brake*S.b*dist));req=Math.max(req,(V*V-vc2)/(2*Math.max(6,dist-V*.06)))}/* 페달 지연만큼 여유 */
  a=b;b=c}
 drvTarget.req=req;return v}
/* 여러 대 주행 (P-4c 첫 부분): 앞차가 가까우면 옆으로 비켜 추월하고, 길이 막히면 속도를 맞춘다 */
/* ── 실제 경기에 새 주행 적용 (P-4d, 선택 옵션: js/driver.js DRVG) ──
   순위·타이어·피트·SC·추월 판단은 경기 로직 그대로. 평상시 주행(속도·위치)만 물리 차체가 맡고,
   피트·사고·SC/VSC·휠락·완주 중이거나 라인에서 크게 벗어나면 기존 방식으로 넘긴다 */
/* 기본 꺼짐: 화면에서 부자연스러워 다시 껐다 (2027-01-03). &phys=1 로 켜면 skip 트랙도 켜진다.
   skip = 물리 차체가 라인을 못 따라가 느려지거나(2% 넘게) 자주 벗어나는 서킷 — 고칠 때까지 기존 주행 */
const DRVG={on:/[?&]phys=1/.test(location.search),force:/[?&]phys=1/.test(location.search),skip:['monaco','zandvoort','lusail','inje','everland','taebaek'],grip:.62,assist:1,startT:6,vOn:28,vOff:18,dev:.7,pdev:1,prate:22,max:20,hand:1,look:[18,.5],sm:1.5,muMax:1.5,muK:1.3,esc:12,slip:.1,catch:1.5,lagMax:30,/* esc·slip = 미끄러짐 바로잡기 · catch·lagMax = 기준 주행과 벌어진 거리를 따라잡는 세기·한도 *//* 추월·차선 이동 폭 (1 = 기존 경기만큼. 클수록 코스를 벗어남) */tabs:{},used:0,drop:0};
/* 성향별 라인을 미리 편 표 */
function drvGameLine(c,d){if(DRVG.tr!==TR){DRVG.tr=TR;DRVG.tabs={}}
 const k=drvKind(c);let T=DRVG.tabs[k];
 if(!T){const N=Math.max(64,Math.round(TL/4))&~15,o=new Float64Array(N);for(let i=0;i<N;i++)o[i]=drvRL(c,i*TL/N,1);T=DRVG.tabs[k]=drvSmooth(o,6)}
 const N=T.length,u=((d/TL*N)%N+N)%N,i=u|0,f=u-i;return T[i]*(1-f)+T[(i+1)%N]*f}
function drvGame(c,dt,vt,acc,dec,ped){
 if(typeof MIND!=='undefined'&&MIND.race)return mindGame(c,dt);
 if(!DRVG.on||dt<=0||(!DRVG.force&&DRVG.skip.includes(TK().id)))return false;
 if(c.ps||c.inPit||c.ix||c.stopT>0||c.spin||c.wp||c.fin||c.dnf||c.lkT>0||c.lkR>0||R.flag>=2||c.pbOut>R.t){c.pb=null;return false}
 if(DRVG.hand&&(c.passT>0||c.ft)){c.pb=null;return false}/* 추월 중(페인트 포함)에는 기존 주행에 넘긴다 */
 /* 정지 출발·저속에서는 물리 차체가 좌우로 헤매므로 속도가 붙을 때까지 기존 방식 */
 if(R.t<DRVG.startT||c.v*incMD()/K<(c.pb?DRVG.vOff:DRVG.vOn)){c.pb=null;return false}
 if(!c.pb&&Math.abs(c.off)>34)return false;/* 코스 밖에서 돌아오는 중에는 넘겨받지 않는다 — 넘겨받는 순간 안쪽으로 순간이동했다 */
 const s=incMD()/GS,mps=incMD()/K,save=DRV.cur,grip0=DRV.grip;let G=c.pb;DRV.grip=DRVG.grip;
 if(!G||G.tr!==TR||Math.abs(sWrap(c.d-G.d,TL))>20||Math.abs(c.off-G.lat)>14){
  G=c.pb={game:1,car:c,tr:TR,S:drvStyle(c),at:R.t,side:0,d:c.d,lat:c.off,inp:{}};G.side=c.off-drvGameLine(c,c.d);drvReset(G,c.d,c.v*mps)}
 else{DRV.cur=G;/* 충돌·간격 보정으로 경기 쪽 위치가 바뀌었으면 차체도 옮긴다 */const p=pt(G.d,G.lat),q=pt(c.d,c.off);G.b.x+=(q[0]-p[0])*s;G.b.y+=(q[1]-p[1])*s;G.d=c.d}
 if(R.t-G.at>1){G.at=R.t;G.S=drvStyle(c)}
 DRV.cur=G;const b=G.b,passing=c.passT>0||c.yld||c.ft||c.dive>0||!!c.toY,/* 추월·양보 중에는 옆 이동 폭을 줄이지 않는다 — 줄이면 앞차와 13.5px 이상 벌어지지 못해 계속 막혔다 */want=Math.max(-DRVG.max,Math.min(DRVG.max,(c.dev||0)*(passing?DRVG.pdev:DRVG.dev))),rdt=dt*K;
 /* 흔들림 억제: 경기 쪽 목표 옆 위치(c.dev)의 잦은 변화를 한 번 걸러 따라간다. 추월·양보는 바로 반영 */
 G.want=passing||!DRVG.sm||G.want===undefined?want:G.want+(want-G.want)*Math.min(1,rdt/DRVG.sm);
 {const rate=(passing?DRVG.prate:22)*rdt;G.side+=Math.max(-rate,Math.min(rate,G.want-G.side))}
 /* 목표 속도는 경기 로직(코너·제동·앞차 간격)이 구한 값. 서킷마다 랩타임이 어긋나지 않는다 */
 /* 기준 주행: 기존 방식처럼 목표 속도를 향해 가감속하는 가상의 차. 라인 길이·코너에서 벌어진 거리(lag)만큼 목표를 올리거나 내려 서킷마다 랩타임이 같게 */
 const R0=G.ref||(G.ref={v:c.v,bkp:c.bkp||0,thp:c.thp??1});R0.v=Math.max(0,R0.v+ped(R0));G.rv=R0.v;
 const vref=Math.max(0,G.rv+(G.lag||0)*DRVG.catch)*mps,aRef=(acc||0)*mps/K,dRef=(dec||0)*mps/K;drvTarget.V=Math.hypot(b.vx,b.vy);
 let left=rdt,d=G.d,off=G.lat;
 while(left>1e-6){const h=Math.min(.02,left);left-=h;
  const V=Math.hypot(b.vx,b.vy),f=drvFrame(d),L=PHY.lf+PHY.lr,ld=DRVG.look[0]+DRVG.look[1]*V,aim=drvLine(d+ld/(s*f.t),s),
   al=Math.atan2(aim[1]-b.y,aim[0]-b.x)-b.a,alpha=Math.atan2(Math.sin(al),Math.cos(al)),
   steer=Math.max(-1,Math.min(1,Math.atan2(2*L*Math.sin(alpha),ld)/PHY.steer)),e=Math.min(vref,Math.abs(off)>42?18:1e9)-V;
  const I=G.inp={steer,thr:e>-.3?Math.max(0,Math.min(1,.25+e/3)):0,brk:e<-.8?Math.min(1,-e/4):0};
  const vx=b.vx*Math.cos(b.a)+b.vy*Math.sin(b.a),vy=-b.vx*Math.sin(b.a)+b.vy*Math.cos(b.a),sl=Math.atan2(vy,Math.max(4,Math.abs(vx)));
  if(Math.abs(sl)>.12){I.thr*=Math.max(0,1-(Math.abs(sl)-.12)*8);I.steer=Math.max(-1,Math.min(1,steer+sl/PHY.steer*.8))}
  I.x=I.thr>.7&&!I.brk&&Math.abs(steer)<.04&&e>8&&R.rain<.55;
  /* 접지 보정: 경기 로직의 코너 속도는 서킷에 따라 실제 타이어 한계(약 2.5g)를 넘는다. 라인을 따라 도는 데 필요한 만큼만 마찰을 보탠다 (최대 DRVG.muMax) */
  const need=V*V*Math.abs(2*Math.sin(alpha)/ld)/(PHY.mu*PHY.g+PHY.cl*V*V/PHY.m);
  phStep(b,I,h,{mu:Math.max(1,Math.min(DRVG.muMax,need*DRVG.muK)),lat:1,lon:1,drag:0});
  /* 자세 제어: 스핀은 경기 쪽(c.spin)이 정하므로, 그 밖의 미끄러짐은 옆 속도와 회전을 눌러 바로잡는다 */
  {const C=Math.cos(b.a),S=Math.sin(b.a),u=b.vx*C+b.vy*S,w=-b.vx*S+b.vy*C,ex=Math.abs(w)-Math.max(4,Math.abs(u))*DRVG.slip;
   if(ex>0){const k=Math.min(1,h*DRVG.esc),dw=-Math.sign(w)*ex*k;b.vx-=S*dw;b.vy+=C*dw;b.om*=1-k*.5}}
  /* 페이스 보정: 물리 차체의 가감속이 경기 밸런스보다 모자란 만큼 진행 방향 속도를 보탠다 (미끄러지는 중에는 끔) */
  if(DRVG.assist&&Math.abs(sl)<.12){const W=Math.hypot(b.vx,b.vy);if(W>3){const dW=W<vref?Math.min(vref-W,Math.max(0,aRef-b.ax)*h*I.thr):-Math.min(W-vref,Math.max(0,dRef+b.ax)*h*I.brk),m=1+dW*DRVG.assist/W;b.vx*=m;b.vy*=m}}
  const q=drvFrame(d);d+=((b.x/s-q.p[0])*q.tx+(b.y/s-q.p[1])*q.ty)/q.t;const g=drvFrame(d);off=((b.x/s-g.p[0])*g.nx+(b.y/s-g.p[1])*g.ny)/g.n}
 DRV.cur=save;DRV.grip=grip0;
 if(!isFinite(d+off)||Math.abs(off)>60){c.pb=null;c.pbOut=R.t+3;DRVG.drop++;return false}
 const dd=sWrap(d-G.d,TL);G.lag=Math.max(-DRVG.lagMax,Math.min(DRVG.lagMax,(G.lag||0)+G.rv*dt-dd));G.d+=dd;c.d+=dd;/* 차체 방향(pose)은 옆 속도로 정해지므로 물리 차체의 실제 옆 이동을 넘긴다. 지난 프레임의 물리 위치(G.lat)와 비교하고 상한을 둔다 — 경기 쪽 c.off 와 비교하면 값이 수천까지 튀고, 추월 때 기존 주행이 그 속도를 이어받아 차가 날아갔다 */c.ov=Math.max(-45,Math.min(45,(off-G.lat)/dt));G.lat=off;c.off=off;c.v=Math.max(0,dd/dt);
 c.bkp=G.inp.brk;c.thp=G.inp.thr;c.brk=Math.round(c.bkp*100);c.thr=Math.round(c.thp*100);
 c.gLat=Math.min(1,Math.abs(b.om)*Math.hypot(b.vx,b.vy)/35);c.gLatG=c.gLat*4;c.gLon=G.inp.brk?-G.inp.brk*4:G.inp.thr*1.5;DRVG.used++;return true}
function drvTraffic(dt){const L=DRV.cars;for(const G of L){let near=null,gap=70,back=null,bg=35;
  for(const o of L){if(o===G||o.crash>0)continue;const g=sWrap(o.d-G.d,TL);if(g>0&&g<gap){gap=g;near=o}if(g<0&&-g<bg){bg=-g;back=o}}
  const line=drvOff(G.d,G.S),me=G.lat??line,sp=o=>Math.hypot(o.b.vx,o.b.vy);let want=0;G.cap=undefined;
  if(near){const nl=near.lat||0;
   if(Math.abs(nl-line)<18){const side=nl>0?-1:1;want=nl+side*20-line}
   /* 길이 겹치면 가까울수록 앞차 속도에 맞춘다 (멀면 조금 더 빠르게 다가감) */
   if(gap<45&&Math.abs(me-nl)<13)G.cap=Math.max(8,sp(near)+(gap-20)*.35)}
  else if(back&&sp(back)>sp(G)+1){/* 방어: 뒤차가 붙으면 다음 코너 안쪽을 먼저 막는다 */const ap=drvOff(G.d+70,G.S);if(Math.abs(ap)>10)want=Math.max(-10,Math.min(10,ap-line))}
  /* 나란히 달리는 차 쪽으로는 파고들지 않는다 */
  for(const o of L){if(o===G||Math.abs(sWrap(o.d-G.d,TL))>=18)continue;const ol=o.lat||0,s=me>=ol?1:-1;if((line+want-ol)*s<17)want=ol+s*17-line}
  /* 사고 회피: 능력치(incAware)가 높을수록 멀리서 알아보고, 사고 차 반대쪽으로 비켜 감속한다 */
  let urg=30;const aw=incAware(G.car);for(const o of L){if(o===G||!(o.crash>0)||DRV.noAvoid)continue;const g=sWrap(o.d-G.d,TL);if(g<-8||g>120+140*aw)continue;
   const ol=o.lat||0,side=ol>6?-1:ol<-6?1:me>=ol?1:-1;want=Math.max(-36,Math.min(36,ol+side*26))-line;urg=60;
   const v=Math.abs(me-ol)<20?Math.sqrt(2*10*Math.max(0,g-30)*GS*8)+6:45;G.cap=Math.min(G.cap??1e9,Math.max(8,v))}
  G.side=(G.side||0)+Math.max(-urg*dt,Math.min(urg*dt,want-(G.side||0)))}
 /* 추월 횟수: 두 차의 앞뒤가 바뀐 횟수 (0.5초에 해당하는 거리 이상 벌어져야 인정) */
 const P=L.map((G,n)=>G.laps.length*TL+G.run-n*60),M=DRV.ahead||(DRV.ahead={});for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const x=P[i]-P[j];if(Math.abs(x)<12)continue;const k=i+':'+j,s=x>0?1:-1;if(M[k]&&M[k]!==s)DRV.passes=(DRV.passes||0)+1;M[k]=s}}
/* 차끼리 접촉: 차체 원이 겹치면 떼어 놓고 충격량을 준다 */
function drvHit(){const L=DRV.cars,r=PHY.wid;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const A=L[i].b,B=L[j].b;if(Math.hypot(A.x-B.x,A.y-B.y)>PHY.len+1)continue;
  let best=null;for(const p of phDots(A))for(const q of phDots(B)){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<r&&d>1e-6&&(!best||d<best.d))best={d,p,q}}
  if(!best){L[i].touch&&L[i].touch.delete(j);continue}
  const{d,p,q}=best,nx=(p[0]-q[0])/d,ny=(p[1]-q[1])/d,push=(r-d)/2;
  phImpulse(A,B,(p[0]+q[0])/2,(p[1]+q[1])/2,nx,ny);A.x+=nx*push;A.y+=ny*push;B.x-=nx*push;B.y-=ny*push;
  const T=L[i].touch||(L[i].touch=new Set());if(!T.has(j)){T.add(j);DRV.hits=(DRV.hits||0)+1}}}
function drvStep(dt){
 if(typeof MIND!=='undefined'&&MIND.race)return mindRace(dt);
 if(!DRV.on){DRV.cars=null;return}
 if(!(dt>0)||R.red||R.cd>0||R.intro>0)return;
 if(!DRV.cars||DRV.cars[0].TR!==TR){const L=DRV.num?[].concat(DRV.num).map(n=>R.cars.find(c=>c.num===n)).filter(Boolean):[R.cars[0],R.cars[R.cars.length-1]];
  DRV.cars=L.map((c,n)=>drvReset({TR,car:c,S:drvStyle(c),col:c.team&&c.team.color||'#3ff',code:c.code,laps:[],outs:0,run:0,t:0},R.cars[0].d-n*60,30))}
 const mind=DRV.solo&&typeof MIND!=='undefined'&&MIND.on;/* 시험 화면: 판단 주행 (js/mind.js) */
 if(mind){for(const G of DRV.cars)mindMove(G,dt);mindCount()}else{drvTraffic(dt);for(const G of DRV.cars)drvMove(G,dt)}drvHit();
 const P=DRV.cars.slice(0,2),W=P.find(G=>G.job)||P[DRV.turn=((DRV.turn||0)+1)%P.length];if(W)drvPlan(W,dt)}/* 라인 계산은 앞의 2대만 */
/* 시험용 사고: 한 대를 스핀시켜 잠시 세워 둔다 */
function drvCrash(){const G=DRV.cars&&DRV.cars.find(G=>!(G.crash>0)&&Math.hypot(G.b.vx,G.b.vy)>25);if(!G)return;G.crash=9;G.b.om+=(Math.random()<.5?-1:1)*5}
function drvMove(G,dt){DRV.cur=G;
 if(G.crash>0){const s=incMD()/GS,b=G.b,p=drvFrame(G.d);let left=dt*K;G.crash-=dt;G.inp={steer:.3,thr:0,brk:.8};while(left>1e-6){const h=Math.min(.02,left);left-=h;phStep(b,G.inp,h)}
  const q=drvFrame(G.d);const dd=((b.x/s-q.p[0])*q.tx+(b.y/s-q.p[1])*q.ty)/q.t;G.d+=dd;G.run+=dd;G.t+=dt*K;G.lat=((b.x/s-q.p[0])*q.nx+(b.y/s-q.p[1])*q.ny)/q.n;
  if(G.crash<=0)drvReset(G,G.d,8);return}
 const s=incMD()/GS,b=G.b,rdt=dt*K;/* 게임 시간 → 실제 초 */
 let left=rdt;while(left>1e-6){const h=Math.min(.02,left);left-=h;
  const V=Math.hypot(b.vx,b.vy),f=drvFrame(G.d),L=PHY.lf+PHY.lr,ld=DRV.look[0]+DRV.look[1]*V,
   aim=drvLine(G.d+ld/(s*f.t),s),al=Math.atan2(aim[1]-b.y,aim[0]-b.x)-b.a,alpha=Math.atan2(Math.sin(al),Math.cos(al)),
   steer=Math.max(-1,Math.min(1,Math.atan2(2*L*Math.sin(alpha),ld)/PHY.steer)),vt=(drvTarget.V=V,Math.min(drvTarget(G.d,s),G.cap??1e9,DRV.tc&&Math.abs(G.lat||0)>42?18:1e9)),e=vt-V;/* 밖으로 밀리면 속도를 낮춰 스스로 돌아온다 */
  G.inp={steer,thr:e>0?Math.min(1,e/4)*(1-.5*Math.abs(steer)):0,brk:e<-1?Math.min(1,-e/8):0};
  if(DRV.ff){const ab=DRV.brake*G.S.b;/* 필요한 감속도가 계획값에 가까워지면 그만큼 밟는다 */
   if(drvTarget.req>ab*.85){G.inp.thr=0;G.inp.brk=Math.min(1,Math.max(0,drvTarget.req-PHY.cd*V*V/PHY.m)*PHY.m/PHY.brk)}}
  /* 가속: 차량 출력·연료 무게만큼 (가장 센 차 = 1). 곧게 뻗은 구간의 마른 노면에서는 X 모드 */
  G.inp.thr*=Math.min(1,G.S.p);
  G.inp.x=G.inp.thr>.7&&!G.inp.brk&&Math.abs(steer)<.04&&e>8&&R.rain<.55;
  if(DRV.tc){const vx=b.vx*Math.cos(b.a)+b.vy*Math.sin(b.a),vy=-b.vx*Math.sin(b.a)+b.vy*Math.cos(b.a),sl=Math.atan2(vy,Math.max(4,Math.abs(vx)));
   G.inp.thr*=1-.5*Math.abs(steer);/* 핸들을 꺾은 만큼 가속을 덜 준다 */
   if(Math.abs(sl)>.12){G.inp.thr*=Math.max(0,1-(Math.abs(sl)-.12)*8);G.inp.steer=Math.max(-1,Math.min(1,steer+sl/PHY.steer*.8))}}
  phStep(b,G.inp,h);
  /* 진행 거리: 지금 위치를 중심선에 다시 투영 (이동량만 더하면 코너에서 오차가 쌓인다) */
  G.t+=h;for(let n=0;n<2;n++){const q=drvFrame(G.d),dd=((b.x/s-q.p[0])*q.tx+(b.y/s-q.p[1])*q.ty)/q.t;G.d+=dd;G.run+=dd}
  if(G.run>=TL){G.run-=TL;G.run=Math.max(0,G.run);G.laps.push(+G.t.toFixed(2));G.t=0}
  /* 옆으로 크게 벗어나면 라인 위로 되돌리고 횟수를 센다 */
  const g=drvFrame(G.d),off=((b.x/s-g.p[0])*g.nx+(b.y/s-g.p[1])*g.ny)/g.n;
  G.lat=off;
  if(Math.abs(off)>(DRV.tc?100:55)||!isFinite(off)){G.outs++;drvReset(G,G.d,20);break}}}
function drvDraw(x){if(!DRV.on||!DRV.cars)return;const s=incMD()/GS;
  const z=Math.max(.2,x.getTransform().a),COL=['#ff8a1f','#ffe23a'];
 for(const[n,G]of DRV.cars.entries()){DRV.cur=G;const b=G.b,col=DRV.solo?COL[n]||G.col:G.col;x.save();x.globalAlpha=DRV.solo?.95:.6;x.strokeStyle=col;x.lineWidth=DRV.solo?2.4/z:2;
  if(n<2){x.beginPath();/* 시험 화면은 한 바퀴 전체 라인 (둘째 차는 점선이라 겹쳐도 보인다) */
  if(DRV.solo){if(n)x.setLineDash([9/z,7/z]);for(let d=0;d<=TL;d+=5){const p=drvLine(d,s);x[d?'lineTo':'moveTo'](p[0]/s,p[1]/s)}}
  else for(let i=-5;i<60;i++){const p=drvLine(G.d+i*6,s);x[i<-4?'moveTo':'lineTo'](p[0]/s,p[1]/s)}
  x.stroke();x.setLineDash([]);}
  if(DRV.solo&&typeof MIND!=='undefined'&&MIND.on&&MIND.show&&G.mp){x.save();x.strokeStyle='#3ff';x.lineWidth=2/z;x.beginPath();G.mp.X.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();x.restore()}
  x.translate(b.x/s,b.y/s);x.rotate(b.a);x.globalAlpha=1;
  x.save();const k=Math.max(1.25*CARSZ,1.1/z);x.scale(k,k);/* 멀리서 봐도 차가 보이게 */paintFast(x,carLiv(G.car,G.col),G.car.num,0);drawCarWheels(x,G.inp.steer||0,G.car);x.restore();
  x.fillStyle='#fff';x.font='10px sans-serif';x.rotate(-b.a);x.fillText(G.code||'',8,-8);x.restore()}}
