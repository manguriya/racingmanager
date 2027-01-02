/* ---------- scenery ---------- */
const head=s=>{const p=pos(s-8),q=pos(s+8);return Math.atan2(q[1]-p[1],q[0]-p[0])};
const pt=(s,off)=>{const p=pos(s),a=head(s);return[p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off,a]};
/* 팀별 피트 박스(바닥·갠트리·타이어 랙·차고 건물). 좌표: x = 진행 방향, y = 트랙 중심에서의 거리(차는 y=92) */
function pitBay(x,t,s,sd=1,sc){const p=pt(s,0);if(sd<0)p[2]+=Math.PI;const W=PS-4,h=W/2,c=t.color,R_=(a,b,w,hh,col)=>{x.fillStyle=col;x.fillRect(a,b,w,hh)},
 D=(a,b,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(a,b,r,0,7);x.fill()},
 txt=(t,y,fs,col)=>{x.save();x.translate(0,y);if(Math.cos(p[2])<0)x.rotate(Math.PI);x.fillStyle=col;x.font='900 '+fs+'px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,0,W-8);x.restore()},
 nm=t.name.split(' ')[0];
 x.save();x.translate(p[0],p[1]);x.rotate(p[2]);
 /* 바닥 · 팀 색 테두리 · 정차 표시 · 바닥 글자 */
 R_(-h,78,W,31,'#8f8b81');R_(-h,83,W,26,c+'30');x.strokeStyle=c;x.lineWidth=1.6;x.strokeRect(-h+.8,83,W-1.6,25.5);
 txt(nm,101,10,'rgba(255,255,255,.28)');
 x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=.9;x.beginPath();x.moveTo(14,85);x.lineTo(14,99);x.moveTo(9,85);x.lineTo(19,85);x.moveTo(9,99);x.lineTo(19,99);x.stroke();
 /* 레인과 작업 구역 사이의 팀 띠 */
 R_(-h,77.5,W,5,c);R_(-h,82.5,W,.8,'#fff');txt(nm,80.2,4.8,'#fff');
 x.restore();
 /* 아래는 높이가 있는 것: 갠트리 · 타이어 랙 · 차고 건물 */
 const F=s3Frame(p[0],p[1],p[2]);
 for(const a of[-h+4,h-4]){const u=F(a,85),v=F(a,108);sc.add((u[1]+v[1])/2,x=>{x.lineCap='round';const up=14*S3.tilt;
   for(const q of[u,v]){x.strokeStyle='#2b2f38';x.lineWidth=1.6;x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0],q[1]-up);x.stroke()}
   x.strokeStyle='#3a404c';x.lineWidth=2;x.beginPath();x.moveTo(u[0],u[1]-up);x.lineTo(v[0],v[1]-up);x.stroke();x.strokeStyle=c;x.lineWidth=.8;x.stroke();
   x.fillStyle='#15171c';x.beginPath();x.arc(u[0],u[1]-up,2.4,0,7);x.fill();x.fillStyle='#ff4438';x.beginPath();x.arc(u[0],u[1]-up,1.2,0,7);x.fill()})}
 for(const a of[-h+7,h-19])for(let k=0;k<3;k++){const q=F(a+k*4+1.8,105.5);sc.add(q[1],x=>{for(let j=0;j<3;j++){x.fillStyle=j%2?'#e8892f':'#1d1d20';x.beginPath();x.ellipse(q[0],q[1]-j*2,2,1.8,0,0,7);x.fill()}x.fillStyle='#55585f';x.beginPath();x.arc(q[0],q[1]-4,.7,0,7);x.fill()})}
 const H=15,B=s3Quad(F,-h,109,h,145);sc.shadow(B,H);
 sc.add((B[0][1]+B[2][1])/2,x=>{
  s3Prism(x,B,0,H,'#d6d9de',null,(i,at)=>{const quad=(u0,v0,u1,v1,col)=>s3Poly(x,[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)],col);
   if(i===0){/* 트랙 쪽: 열린 차고 문 */quad(.06,0,.94,.7,'#171b24');quad(.1,.5,.9,.62,'#2c3546');quad(.16,0,.34,.24,c);quad(.66,0,.84,.24,c);quad(0,.76,1,1,c)}
   else if(i===2){/* 뒤쪽: 창문 */for(let k=0;k<4;k++)quad(.08+k*.23,.35,.25+k*.23,.68,'#53607a');quad(0,.82,1,1,c)}
   else quad(0,.82,1,1,c)});
  x.translate(p[0],p[1]-H);x.rotate(p[2]);
  R_(-h,109,W,36,'#c9ccd1');R_(-h,109,W,3,c);R_(-h+1,112,W-2,21,'#2d3544');
  for(let k=0;k<4;k++)for(let j=0;j<2;j++)R_(-h+3+k*(W-6)/4,114+j*9.5,(W-6)/4-1.4,8,(k+j)%2?'#53607a':'#46526a');
  R_(-h+1,133,W-2,9,c);txt(nm,137.7,7.5,'#fff');R_(-h,109,1.4,36,'#eee8da');x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=.8;x.strokeRect(-h+.4,109.4,W-.8,35.2)})}
/* ---------- 레코드라인 러버 (노면의 어두운 주행선) ----------
   여러 폭의 옅은 선을 겹쳐 가운데가 진하고 가장자리가 번지는 그라데이션을 만들고,
   제동 구간·코너는 단계별로 덧칠해 서서히 진해지게 한다. k 는 전체 세기, [a,b] 를 생략하면 한 바퀴 전체.
   바닥 이미지(bake)·다리 데크·고무 층(rubber.js)이 함께 쓴다. */
const RLC={half:36,col:'14,13,15',
 base:[[24,.034],[19,.04],[15,.044],[11,.044],[7,.036]],/* [폭, 진하기] */
 start:[[22,.015],[16,.02],[10,.024],[5,.018]],/* 출발 때: 레코드라인에만 좁고 옅게 */
 heat:[.1,.18,.26,.34,.42,.5,.58,.66],hw:24};
function raceLine(x,k=1,a,b,lite){const full=a==null,N=Math.ceil(TL*GS/5),u=TL/N,
 r=[...Array(N)].map((_,i)=>RL(i*u,.9)),at=(arr,s)=>{const f=((s/u)%N+N)%N,i=f|0,t=f-i;return arr[i]*(1-t)+arr[(i+1)%N]*t};
 /* heat: 지금 곡률과 앞쪽(제동 구간) 곡률을 섞은 뒤 부드럽게 만든 값 */
 let h=r.map((_,i)=>Math.max(Math.abs(ks(i*u)),.85*Math.abs(ks(i*u+45/GS)),.65*Math.abs(ks(i*u+95/GS))));
 for(let n=0;n<3;n++)h=h.map((_,i)=>{let v=0;for(let j=-6;j<=6;j++)v+=h[(i+j+N)%N];return v/13});
 /* 도로 밖으로 나가지 않게 부드럽게 누른다 (딱 자르면 급코너에서 꺾인 선이 생긴다) */
 const soft=(v,l)=>{const k=l*.6,q=Math.abs(v);return q<=k?v:Math.sign(v)*(k+(l-k)*Math.tanh((q-k)/(l-k)))};
 const path=(s0,s1,off,w,al)=>{const lim=RLC.half-Math.min(w,10)/2;/* 넓은 자국도 라인에서 안쪽으로 밀리지 않게 */x.beginPath();for(let s=s0,first=true;;s+=u){const v=Math.min(s,s1),p=pt(v,soft(at(r,v)+off(v),lim));first?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1]);first=false;if(v==s1)break}
  x.lineWidth=w;x.strokeStyle=`rgba(${RLC.col},${al*k})`;x.stroke()};
 /* 양 끝이 서서히 투명해지는 자국: s0~s1 을 잘게 나눠 끝에서 F 만큼은 smoothstep 으로 진하기를 줄인다 (뚝 끊기는 느낌 방지) */
 const taper=(s0,s1,off,w,al,F,pl=14)=>{const L=s1-s0;if(L<=0)return;const n=Math.max(3,Math.ceil(L*GS/pl)),f=Math.max(1e-6,Math.min(L/2,F));
  for(let i=0;i<n;i++){const a0=s0+L*i/n,a1=s0+L*(i+1)/n,t=Math.min(1,Math.min((a0+a1)/2-s0,s1-(a0+a1)/2)/f),g=t*t*(3-2*t);path(a0,a1,off,w,al*g)}};
 const lo=full?0:a,hi=full?TL:b,zero=()=>0;
 x.save();x.lineCap='butt';x.lineJoin='round';
 for(const[w,al]of lite?RLC.start:RLC.base)path(lo,hi,zero,w,al);
 /* 제동·코너: heat 가 문턱을 넘는 구간을 차례로 덧칠 */
 if(!lite)RLC.heat.forEach((th,n)=>{let s0=-1;for(let i=0,m=Math.ceil((hi-lo)/u);i<=m;i++){const s=Math.min(hi,lo+i*u),on=i<m&&at(h,s)>th;if(on&&s0<0)s0=s;if(!on&&s0>=0){const w=RLC.hw-n*2,F=150/GS;taper(s0,s,zero,w,.013,F);taper(s0,s,zero,w*.55,.013,F);s0=-1}}});
 /* 좌우 바퀴 자국 */
 for(const o of[-5.5,5.5])for(const[w,al]of[[7,.035],[3.5,.045]])path(lo,hi,()=>o,w,al*(lite?.35:1));
 /* 결: 길이·위치가 제각각인 가는 줄. 위치는 고정 난수라 다시 구워도 같다 */
 const rn=seeded(9173);for(let i=0,n=Math.round((hi-lo)*GS/22);i<(lite?0:n);i++){const s0=lo+rn()*(hi-lo),L=(30+rn()*110)/GS,s1=Math.min(hi,s0+L),o=(rn()+rn()-1)*15,d=(rn()-.5)*4,w=.5+rn()*1.1,al=(.03+rn()*.07)*(.5+at(h,s0));
  taper(s0,s1,v=>o+d*(v-s0)/L,w,al,L/2,10)}
 x.restore()}
/* 마블: 코너에서 주행선 밖에 쌓이는 고무 조각. 위치 목록만 만들고, 경기가 진행되며 rubber.js 가 앞에서부터 차례로 뿌린다
   (순서를 섞어 두어서 모든 코너에 고르게 조금씩 쌓인다) */
const MBL_SZ=.5;/* 마블 크기 배율 (1 = 예전 크기. 타이어 폭 ≈ 3 에 비해 조각은 훨씬 작다) */
function marbleList(){const rn=seeded(5531),out=[];for(let s=0;s<TL;s+=2/GS){const c=ks(s),q=Math.abs(c);
 /* 곡률에 따라 밀도가 부드럽게 변한다: 코너 중심은 빽빽, 가장자리(진입·탈출)로 갈수록 성기게 → 경계선 없이 사라짐 */
 const z=Math.max(0,Math.min(1,(q-.05)/.55)),dens=z*z*(3-2*z);if(dens<.02)continue;
 for(let n=0;n<3;n++){if(rn()>dens)continue;const dist=19+rn()*rn()*26,off=RL(s,.9)+(c>0?-1:1)*dist;if(Math.abs(off)>32)continue;
  /* 주행선에서 멀수록, 밀도가 낮을수록 더 옅고 작게 */
  const fall=Math.max(0,1-(dist-19)/34),al=Math.min(.95,(.45+rn()*.5)*(.4+.6*dens)*(.5+.5*fall)*1.15),p=pt(s+rn()*3,off);out.push([p[0],p[1],(.9+rn()*1.6)*(.75+.25*dens)*MBL_SZ,(.8+rn()*1.2)*(.75+.25*dens)*MBL_SZ,al])}}
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
/* 피트 월 부스: 트랙과 피트 레인 사이 담장 위, 각 팀 차고 앞. 지붕(팀 색)·모니터·앉은 사람(감독·엔지니어) */
function pitWallStand(x,t,s,sd=1,sc){const p=pt(s,46.5*sd);if(sd<0)p[2]+=Math.PI;const w=PS/GS-6,F=s3Frame(p[0],p[1],p[2]),B=s3Quad(F,-w/2,-6,w/2,6);
 sc.shadow(B,7);
 sc.add(p[1],x=>{
  s3Prism(x,B,0,4,t.me?'#e6e9f0':'#39414f',t.me?'#f4f6fa':'#2a3140');
  for(let i=0;i<3;i++){const u=-w/2+2.5+i*(w-5)/3,m=(w-5)/3-1.5;
   s3Prism(x,s3Quad(F,u,-3,u+m,-1),4,8,'#20293a','#6fd3ff');
   const q=F(u+m/2,2.5);x.fillStyle=t.color;x.fillRect(q[0]-1.8,q[1]-8*S3.tilt-2,3.6,4);x.fillStyle='#e0a878';x.beginPath();x.arc(q[0],q[1]-9.2*S3.tilt-2,1.7,0,7);x.fill()}
  for(const u of[-w/2+.8,w/2-.8]){const q=F(u,-5);x.strokeStyle='#8a93a5';x.lineWidth=.9;x.beginPath();x.moveTo(q[0],q[1]-4*S3.tilt);x.lineTo(q[0],q[1]-14*S3.tilt);x.stroke()}
  /* 지붕은 뒤쪽 절반만 덮어 사람·모니터가 보이게 */
  s3Prism(x,s3Quad(F,-w/2,-7,w/2,-2),14,16,t.color,t.color)})}
/* 관중: 피트 크루(meta.js man)와 비슷한 크기의 사람. 어깨(타원)+머리+머리카락, 트랙을 바라보는 방향. 위치별 고정 해시라 다시 구워도 같은 모습 */
const CROWD_SHIRT=['#e5604d','#f5d142','#4a90d9','#f2f2f2','#2f3640','#f28a1f','#35b36b','#9b59d0','#e873a5','#4cc9d9'],CROWD_SKIN=['#f2c9a0','#e0a878','#c68a5c','#8d5a3a','#5e3b25','#f6d5b8'],CROWD_HAIR=['#1e1a17','#3b2a1c','#6b4423','#c9a54a','#8a8a8a','#b5412b','#101010'];
function crowdH(v){let h=Math.floor(v*131.7)|0;h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489917);return(h^(h>>>16))>>>0}
const CROWD_PANTS=['#2b3140','#3d4a63','#4a4038','#1f232b'];
const crowdO=(look,a,arm)=>{const h=crowdH(look*3.17+1);return{a,arm,shirt:CROWD_SHIRT[look%CROWD_SHIRT.length],skin:CROWD_SKIN[(h>>>9)%CROWD_SKIN.length],hair:CROWD_HAIR[(h>>>12)%CROWD_HAIR.length],pants:CROWD_PANTS[(h>>>5)%CROWD_PANTS.length]}};
function crowdMan(x,p){x.save();x.translate(p.x,p.y);x.scale(p.sz,p.sz);figPaint(x,crowdO(p.look,p.dir*Math.PI/4,0));x.restore()}
/* ---------- 관중 움직임 ----------
   관중은 바닥(bake)에 굽지 않고 CROWD 에 보관해 crowdDraw 가 매 프레임 그린다.
   - 평소: 사람마다 제각각(위치 해시) 살짝 몸을 흔들고 가끔 손을 든다
   - 차량 접근: 관중석(stands 1개 = 1그룹) 전체가 한 번에 서서히 달아오르고, 지나가면 서서히 가라앉는다 (웨이브 없음)
   레이스가 끝나면 결승선 근처 관중석이 환호. 세이브 변경 없음.
   그림은 모습(look)·팔 높이(k)별 스프라이트를 한 번만 만들어 재사용. */
const CW={reach:170,hold:.9,up:.45,down:.95,/* reach: 관중석 앞뒤 반응 거리, hold: 마지막 차 뒤 유지(초), up/down: 오르내림 시간 상수(초) */
 looks:16,lv:7,ss:3,cols:32,gx:6.4,gy:6.4/* 사람 사이 최소 간격(가로·세로) */};
let CROWD={list:[],gr:[],roofs:[],t:0,grid:new Map()};
const crowdNew=()=>({list:[],gr:[],roofs:[],t:0,grid:new Map()});
let CROWD_ATLAS=null;/* 가로 = 팔 높이, 세로 = 모습. 한 장으로 묶어 그리기가 가볍다 */
/* 이미 선 사람과 겹치는 자리면 넣지 않는다 (null) */
function crowdAdd(p,h,g){const G_=CROWD.grid,cx=Math.floor(p[0]/CW.gx),cy=Math.floor(p[1]/CW.gy);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of G_.get((cx+i)+','+(cy+j))||[])if(((q.x-p[0])/CW.gx)**2+((q.y-p[1])/CW.gy)**2<1)return null;
 const r=(n,m)=>((h>>>n)%m)/m,o={x:p[0],y:p[1],g,look:h%CW.looks,dir:((Math.round(p[2]/(Math.PI/4))%8)+8)%8,sz:.82+(h%7)*.02,flag:h%11===0?(h>>>3):-1,
  p1:r(2,997)*6.283,p2:r(7,991)*6.283,p3:r(13,983)*6.283,f1:.7+r(5,101)*1.1,f2:6+r(11,103)*3.5,amp:.75+r(17,89)*.25},k=cx+','+cy;
 G_.has(k)?G_.get(k).push(o):G_.set(k,[o]);CROWD.list.push(o);return o}
function crowdAtlas(){if(CROWD_ATLAS)return CROWD_ATLAS;const S=CW.ss,n=CW.lv+1,c=document.createElement('canvas');c.width=22*S*CW.cols;c.height=22*S*Math.ceil(CW.looks*8*n/CW.cols);const x=c.getContext('2d');
 for(let l=0;l<CW.looks;l++)for(let d=0;d<8;d++)for(let k=0;k<n;k++){const i=(l*8+d)*n+k;x.setTransform(S,0,0,S,(i%CW.cols*22+11)*S,(Math.floor(i/CW.cols)*22+14)*S);figPaint(x,crowdO(l,d*Math.PI/4,k/CW.lv))}
 return CROWD_ATLAS=c}
/* 관중석별 흥분도 e(0~1): 목표 → m → e 두 번 완만하게 따라가서 시작과 끝이 모두 부드럽다 */
function crowdMood(dt){
 for(const g of CROWD.gr){let near=R.cars.some(c=>!c.dnf&&!gone(c)&&Math.abs(sWrap(c.d-g.at,TL))<g.half+CW.reach/GS);
  if(R.fin&&R.fin.length&&Math.abs(sWrap(g.at,TL))<g.half+260/GS)near=true;
  g.hold=near?CW.hold:Math.max(0,g.hold-dt);const tg=g.hold>0?1:0,k=1-Math.exp(-dt/(tg?CW.up:CW.down));
  g.m+=(tg-g.m)*k;g.e+=(g.m-g.e)*k}}
function crowdDraw(x,V){
 const C=CROWD;if(!C.list.length||!R||!R.cars)return;
 const T0=performance.now(),t=T0/1000,dt=Math.min(.06,Math.max(0,t-(C.t||t)));C.t=t;crowdMood(dt);
 const cv=$('#cv'),z=V.z,mg=30,x0=-V.ox/z-mg,y0=-V.oy/z-mg,x1=x0+cv.width/z+mg*2,y1=y0+cv.height/z+mg*2,S=CW.ss,T=G&&G.teams;
 const A=crowdAtlas(),W=22*S,H=22*S,N=CW.lv+1;x.save();
 for(const p of C.list){if(p.x<x0||p.x>x1||p.y<y0||p.y>y1)continue;
  const e=C.gr[p.g].e,slow=Math.sin(t*p.f1+p.p1),fast=Math.sin(t*p.f2+p.p2),lift=Math.max(0,Math.sin(t*p.f1*.8+p.p3));
  let raise=(1-e)*.6*lift*lift*lift+e*p.amp*(.72+.28*fast);
  if(p.flag>=0&&raise<.45)raise=.45;
  const hop=e*Math.abs(Math.sin(t*p.f2*.5+p.p1))*2,px=p.x+slow*.35*(1-e)+Math.sin(t*p.f1*1.7+p.p2)*.4*e,py=p.y-hop*.6,s=p.sz*z*(1+.12*e);
  x.setTransform(s,0,0,s,V.ox+px*z,V.oy+py*z);
  const i=(p.look*8+p.dir)*N+Math.round(Math.min(1,raise)*CW.lv);x.drawImage(A,i%CW.cols*W,Math.floor(i/CW.cols)*H,W,H,-11,-14,22,22);
  if(p.flag>=0&&T&&T.length){const hx=Math.cos(p.dir*Math.PI/4+1.1)*3.6,hy=Math.sin(p.dir*Math.PI/4+1.1)*3.6-3-raise*1.5,w=Math.sin(t*(4+10*e)+p.p2)*(.6+1.1*e);
   x.strokeStyle='#3a2a1a';x.lineWidth=.6;x.beginPath();x.moveTo(hx,hy);x.lineTo(hx+.3,hy-4.5);x.stroke();
   x.fillStyle=T[p.flag%T.length].color;x.beginPath();x.moveTo(hx+.3,hy-4.5);x.lineTo(hx+4.6+w,hy-4);x.lineTo(hx+4.2-w*.5,hy-1.8);x.lineTo(hx+.3,hy-2.1);x.closePath();x.fill()}}
 x.restore();
 for(const r of C.roofs)if(r.x>x0-60&&r.x<x1+60&&r.y>y0-60&&r.y<y1+60){x.save();r.fn(x);x.restore()}/* 지붕은 관중 위에 다시 */
 PERF.rec('crowd',performance.now()-T0)}
/* ---------- 코너 안쪽 라운딩 ----------
   코너 반경이 도로 반폭보다 작으면 안쪽 흰 선·연석·펜스가 한 점으로 접힌다.
   중심선(주행)은 그대로 두고, 접히는 구간의 안쪽 가장자리만 한 중심점 C 를 둔 동심원 호로 바꿔 그린다.
   D = 중심선에서 C 까지의 거리 (직각·일반 76, 헤어핀·시케인 68) */
let EF={key:null,L:[]};
function efFind(sd,D){const step=3/GS,N=Math.ceil(TL/step),u=TL/N,P=[],out=[],win=Math.round(Math.min(900/GS,TL*.25)/u);
 for(let i=0;i<N;i++)P.push(pt(i*u,sd*D));
 const at=i=>P[i%N],cross=(p,q,r,s)=>{const d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-9)return null;const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,v=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d;return t>=0&&t<=1&&v>=0&&v<=1?[t,v]:null};
 for(let i=0;i<N;i++)for(let j=i+win;j>i+1;j--){const h=cross(at(i),at(i+1),at(j),at(j+1));if(!h)continue;
  const s1=(i+h[0])*u,s2=(j+h[1])*u,C=[at(i)[0]+(at(i+1)[0]-at(i)[0])*h[0],at(i)[1]+(at(i+1)[1]-at(i)[1])*h[0]];
  let turn=0;for(let s=s1,a=head(s1);s<s2;){s=Math.min(s2,s+u);const b=head(s);let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;turn+=d;a=b}
  /* 진짜 코너만: 안쪽(sd)으로 0.2rad 이상 꺾이고, C 가 다른 도로에 걸치지 않을 것 */
  if(turn*sd<.2||TR.some(q=>(q[0]-C[0])**2+(q[1]-C[1])**2<(D-4)**2))continue;
  out.push({sd,D,s1,s2,C,turn,a1:head(s1)+(sd>0?Math.PI/2:-Math.PI/2)});i=j;break}
 return out}
/* 늘어짐: 라운딩 구간의 중심선이 C 에서 D 보다 얼마나 더 먼가 (좌표 단위). 긴 헤어핀은 이 값이 커진다 */
const EF_MAX=8,/* 도로가 눈에 띄게 뚱뚱해지면 실제 주행선과 어긋난다 */efStretch=f=>{let m=0;for(let s=f.s1;;s=Math.min(f.s2,s+2)){const p=pos(s);m=Math.max(m,Math.hypot(p[0]-f.C[0],p[1]-f.C[1]));if(s>=f.s2)return m-f.D}};
function efList(){if(EF.key===TR)return EF.L;const L=[],mid=f=>(f.s1+f.s2)/2;
 const A=[efFind(-1,76),efFind(1,76)],B=[efFind(-1,68),efFind(1,68)];
 for(const k of[0,1])for(const f of A[k]){const tight=Math.abs(f.turn)>=2.1||A[1-k].some(g=>Math.abs(sWrap(mid(f)-mid(g),TL))<130);
  let c=tight&&B[k].find(g=>Math.abs(sWrap(mid(f)-mid(g),TL))<60)||f;
  /* 도로가 늘어지면 안 된다: 호가 원래 코스에서 너무 멀어지면 반경을 줄여 보고, 그래도 멀면 원래 모양 그대로 둔다 */
  if(efStretch(c)>EF_MAX)c=[60,54,50].map(D=>efFind(k?1:-1,D).find(g=>efGap(f,mid(g))<=0&&efStretch(g)<=EF_MAX)).find(Boolean);
  if(c)L.push(c)}
 EF={key:TR,L};return L}
const efArc=(f,t,o)=>{const a=f.a1+f.turn*t,r=f.D-o;return[f.C[0]-Math.cos(a)*r,f.C[1]-Math.sin(a)*r]};
/* s 가 f 구간에서 벗어난 거리 (안이면 0) */
const efGap=(f,s)=>{const r=(((s-f.s1)%TL)+TL)%TL,len=f.s2-f.s1;return r<=len?0:Math.min(r-len,TL-r)};
/* 가장자리용 pt: 라운딩 구간의 안쪽이면 호 위의 점 */
function ptE(s,off){const o=Math.abs(off);if(o>=30)for(const f of efList()){if(off*f.sd<0||o>f.D-2||efGap(f,s))continue;
  const p=efArc(f,((((s-f.s1)%TL)+TL)%TL)/(f.s2-f.s1),o);return[p[0],p[1],head(s)]}return pt(s,off)}
/* 안쪽 펜스는 C 를 넘지 않게 좁힌다 (구간 앞뒤로 서서히) */
function efClamp(s,sd,d){for(const f of efList()){if(f.sd!==sd)continue;const g=efGap(f,s)*GS;if(g<120)d=Math.min(d,f.D-14+g*.6);if(!g)d=Math.max(d,f.D-14)}return d}
/* 접힌 자리를 노면으로 메운다 (half = 그 층의 반폭) */
function efPatch(x,half,col){for(const f of efList()){const n=Math.max(8,Math.ceil((f.s2-f.s1)*GS/4));x.beginPath();
  for(let i=0;i<=n;i++){const p=efArc(f,i/n,half);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}
  for(let i=n;i>=0;i--){const p=pos(f.s1+(f.s2-f.s1)*i/n);x.lineTo(p[0],p[1])}x.closePath();x.fillStyle=col;x.fill()}}
/* ---------- 입체 연석 ----------
   블록 하나 = 트랙 쪽은 노면과 같은 높이, 바깥·진행 방향으로 솟는 경사면. 그래서 옆 단면과 톱니 모양 그림자가 생긴다.
   폭 in~out 은 흰색 트랙 리밋선(35.5~38) 바깥. 급코너 안쪽에는 노랑·검정 소시지 연석. 값은 KB 만 고치면 된다 */
const KB={in:37,mid:42,out:46.5,len:10,h:4.6,sh:2.4,tooth:.5,taper:6,sausage:.6,
 col:{def:['#d8382b','#f1efea'],monza:['#d8382b','#f1efea','#2f9a58'],lusail:['#8e2248','#e9e7e2']}};
/* 코너 구간 목록: 같은 방향으로 K 이상 휘는 연속 구간 {a,b,sg(+ 면 sd=+1 쪽이 안쪽),pk(최대 곡률)} */
function cornerSegs(k){const o=[],st=4/GS;let g=null;for(let s=0;s<TL;s+=st){const c=ks(s),sg=Math.abs(c)>k?Math.sign(c):0;
  if(g&&sg!==g.sg){o.push(g);g=null}if(sg){g||(g={a:s,b:s,sg,pk:0});g.b=s;g.pk=Math.max(g.pk,Math.abs(c))}}if(g)o.push(g);return o}
function kerbs(x,runs,skip,clear){const K=cityLook()?{...KB,...CITY_KB}:{...KB,k:.22},C=trkCol().k,T=S3.tilt;
 const poly=(P,col)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=col;x.fill()},
  stroke=(P,w,col)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=col;x.stroke()},
  up=(p,h)=>[p[0],p[1]-h*T];
 /* 연석 자리: 안쪽(정점)은 코너 전체, 바깥쪽은 진입과 탈출에만 (탈출 쪽을 더 길게) */
 const segs=cornerSegs(K.k),within=(s,a,b)=>((s-a)%TL+TL)%TL<=b-a,
  outer=(s,sd)=>segs.some(g=>{if(g.sg===sd)return false;const L=g.b-g.a;return within(s,g.a-30/GS,g.a+L*.1)||within(s,g.b-L*.18,g.b+55/GS)}),
  near=s=>segs.some(g=>within(s,g.a-110/GS,g.b+140/GS));/* 코너 근처에서만 (직선을 가장자리로 달리는 구간은 제외) */
 for(const sd of[-1,1])/* 연석은 라인이 가장자리에 다가가는 자리(정점·진입·탈출)에 놓는다. 급코너 안쪽은 항상 */
  runs(s=>(ftZone(s)?ftKerb(s,sd):(ks(s)*sd>.5||(near(s)&&[-14,0,14].some(e=>RL(s+e/GS,1)*sd>17))))&&!skip(s,sd),(a,b)=>{/* 블록 수·경계는 실제 가장자리 길이 기준 (라운딩 구간에서 블록이 눌리지 않게) */
  livBand(x,a,b,sd,K,skip,clear);
  const NS=Math.max(2,Math.ceil(b-a)),ss=[a],cl=[0];let q=ptE(a,sd*K.mid);for(let k=1;k<=NS;k++){const s=a+(b-a)*k/NS,p=ptE(s,sd*K.mid);cl.push(cl[k-1]+Math.hypot(p[0]-q[0],p[1]-q[1]));ss.push(s);q=p}
  const n=Math.max(1,Math.round(cl[NS]/K.len)),sAt=d=>{let k=1;while(k<NS&&cl[k]<d)k++;return ss[k-1]+(ss[k]-ss[k-1])*Math.max(0,Math.min(1,(d-cl[k-1])/(cl[k]-cl[k-1]||1)))};
  for(let i=0;i<n;i++){const s0=sAt(i*cl[NS]/n),s1=sAt((i+1)*cl[NS]/n),L=s1-s0;if(skip(s0,sd)||skip(s1,sd)||!clear(ptE(s0,sd*K.out),K.out-3.5))continue;
   /* 양 끝은 낮고 좁게 시작해 자연스럽게 솟는다 */
   const k=Math.min(1,(i+1)/K.taper,(n-i)/K.taper),o=K.in+(K.out-K.in)*(.6+.4*k),m=(K.in+o)/2+.5,h0=K.h*k*.35,h1=K.h*k,
    S=[0,.5,1].map(u=>s0+L*u),H=[h0,(h0+h1)/2,h1],I=S.map(s=>ptE(s,sd*K.in)),M=S.map((s,j)=>up(ptE(s,sd*m),H[j]*.6)),G0=S.map((s,j)=>ptE(s,sd*(o-K.tooth*k*(1-j/2)))),O=G0.map((p,j)=>up(p,H[j])),
    col=C[i%C.length],nx=I[1][0]-G0[1][0],ny=I[1][1]-G0[1][1],lit=-(nx*.8+ny*.6)/(Math.hypot(nx,ny)||1)*SUN.k;
   /* 1) 그림자 (블록 끝이 높아서 톱니 모양) */
   poly(G0.concat(G0.map((p,j)=>[p[0]+.8*K.sh*H[j]/K.h,p[1]+.6*K.sh*H[j]/K.h]).reverse()),shC(.3));
   /* 2) 바깥 옆면 · 진행 방향 끝 단면 */
   poly(G0.concat(O.slice().reverse()),s3Shade(col,.72));
   poly([I[2],M[2],O[2],G0[2]],s3Shade(col,.62));
   /* 3) 윗면: 안쪽 완만한 경사 + 바깥 마루 */
   poly(I.concat(M.slice().reverse()),s3Shade(col,.92+.07*lit));
   poly(M.concat(O.slice().reverse()),s3Shade(col,1.02+.08*lit));
   /* 진행 방향 경사: 낮은 쪽은 어둡게, 솟은 끝은 밝게 */
   {const g=x.createLinearGradient(I[0][0],I[0][1],I[2][0],I[2][1]);g.addColorStop(0,'rgba(0,0,0,.1)');g.addColorStop(.6,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(255,255,255,'+(.05+.07*SUN.k).toFixed(2)+')');
    poly(I.concat(O.slice().reverse()),g)}
   stroke(M,.5,'rgba(255,255,255,'+(.15+.3*SUN.k).toFixed(2)+')');
   stroke([I[0],M[0],O[0]],.5,'rgba(0,0,0,.22)');/* 블록 이음새 */
   /* 4) 타이어가 밟고 지나간 고무 자국 (안쪽 절반) */
   poly(I.concat(S.map((s,j)=>up(ptE(s,sd*(K.in+2.8)),H[j]*.3)).reverse()),'rgba(20,18,18,'+(.1+.14*Math.min(1,Math.abs(ks(s0)))).toFixed(2)+')')}});
 /* 소시지 연석: 급코너 안쪽(지름길 방지) */
 if(TK().st)return;
 for(const sd of[-1,1])for(let s=0,i=0;s<TL;s+=6/GS,i++){const c=ks(s),o=sd*(KB.out+3);
  if(c*sd<KB.sausage||Math.abs(ks(s-9/GS))<.45||Math.abs(ks(s+9/GS))<.45||skip(s,sd)||ftZone(s)||roB(s,sd)<58||!clear(ptE(s,o),45))continue;
  const P=[ptE(s,o),ptE(s+2.5/GS,o),ptE(s+5/GS,o)];x.lineCap='round';
  stroke(P.map(p=>[p[0]+1.8,p[1]+1.3]),4,shC(.4));stroke(P,4,i%2?'#1d1e21':'#b98a10');stroke(P.map(p=>up(p,3.5)),3.4,i%2?'#34363b':'#f2bd1d');
  stroke(P.map(p=>up(p,5)),1,'rgba(255,255,255,.35)');x.lineCap='butt'}}
function* bakeG(still){/* still=true: 관중을 그림에 함께 굽는다 (편집기 미리보기) */const BI=biomeOf(TK()),M=biomeMargin(BI),Z=Math.min(3,Math.sqrt(PERF.px(16e6)/((BB.w+M*2)*(BB.h+M*2)))),cv=document.createElement('canvas');cv.width=(BB.w+M*2)*Z;cv.height=(BB.h+M*2)*Z;
const x=cv.getContext('2d');x.scale(Z,Z);x.translate(M-BB.x,M-BB.y);x.lineJoin='round';
/* 땅·물·식생은 날씨와 무관하고 굽는 데 가장 오래 걸리므로(전체의 절반) 한 번 구운 결과를 R.tc 에 두고, 날씨가 바뀌어 다시 구울 때는 그림만 복사한다 */
let BG;{const tk=BI+'|'+Z+'|'+TR.length,C=!still&&!PERF.hm&&R&&R.tc&&R.tc.k===tk?R.tc:null;
if(C){x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(C.cv,0,0);x.restore();BG=C.B}
else{BG=biomeBake(x,BI);/* 경기장 밖 땅·물·식생 (js/biome.js) */
 if(!still&&!PERF.hm&&R){if(R.tc)cvFree(R.tc.cv);const c2=document.createElement('canvas');c2.width=cv.width;c2.height=cv.height;c2.getContext('2d').drawImage(cv,0,0);BG.keep=1;R.tc={k:tk,cv:c2,B:BG}}}}
zones();/* 시케인 방호벽(RO.b)을 부지·나무 배치보다 먼저 확정 */
yield .5;venueGround(x,BG);/* 울타리 안쪽 부지: 잔디·서비스 도로·주차장·광장·패독 포장 (js/venue.js) */
groundDetail(x,BB.x-M,BB.y-M,BB.w+M*2,BB.h+M*2);
function dot(a,b,r,c){x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()}
const clear=(p,r)=>!TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<r*r);
const sc=s3Scene();/* 높이가 있는 것들 (js/scene3d.js) */
function line(a,b,off,w,col){const trim=typeof off=='number'&&Math.abs(off)>30;let run=[];
const flush=()=>{if(run.length>(trim?5:1)){x.beginPath();run.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=col;x.stroke()}run=[]};
for(let s=a;;s+=3/GS){const v=Math.min(s,b),o=typeof off=='function'?off(v):off,p=off.xy?off.xy(v):ptE(v,o);if(trim&&!clear(p,Math.abs(o)-2))flush();else run.push(p);if(v==b)break}flush()}
function box(s,off,w,hh,col){const p=pt(s,off);x.save();x.translate(p[0],p[1]);x.rotate(p[2]);x.fillStyle=col;x.fillRect(-w/2,-hh/2,w,hh);x.restore()}
const PL=pitG(),PSD=PL.side,pit=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-30/GS&&r<PL.z+30/GS};
if(!lsOn(BI)){x.save();x.translate(3.2,2.4);line(0,TL,0,103,shC(.3,'30,38,20'));x.restore()}/* 노면 턱 그림자 (시가지만: 그 밖은 떠 보임) */
{const rim=cityLook()?'#6a6e74':lsOn(BI)?(String(BI).startsWith('desert')?'#c2a87c':'#7f9556'):'#a9a58f';line(0,TL,0,100,rim);efPatch(x,50,rim)}
const runs=(test,fn)=>{const n=Math.ceil(TL/4),u=TL/n,m=[...Array(n)].map((_,i)=>test(i*u)),w=m.map((_,i)=>{for(let k=-7;k<=7;k++)if(m[(i+k+n)%n])return true;return false}),z=Math.max(0,w.indexOf(false));
for(let i=0,a=-1;i<=n;i++){const on=i<n&&w[(z+i)%n];if(on&&a<0)a=i;if(!on&&a>=0){fn((z+a)*u,(z+i)*u);a=-1}}};
const noRo=(s,sd)=>sd===PSD&&pit(s);
const WL=vnWalls(),roW=WL.roW;
/* 펜스 선을 먼저 정하고, 바닥·타이어벽이 그 선을 따른다 */
const{FL,FW}=WL;
yield .55;roGround(x,noRo,TK().st?roW:FW);ftDraw(x);
const used=new Set(),cell=(a,b)=>Math.floor(a/24)+','+Math.floor(b/24);
for(const sd of[-1,1])for(let s=0;s<TL;s+=10){if(noRo(s,sd))continue;for(let o=50;o<=WL.wid(s,sd)+28;o+=12){const p=pt(s,sd*o);used.add(cell(p[0],p[1]))}}
/* 방호벽: 가드레일 + 캐치 펜스(런오프 끝). 위험 코너는 펜스 앞에 타이어 방호벽 */
for(const side of FL)side.forEach((r,i)=>side[i]=roLoopCut(r,60));/* 펜스가 스스로 꼬인 고리 제거 */brUncross(FL);foroCut(FL);
for(const sd of[-1,1])for(const run of FL[sd<0?0:1])for(let i=1;i<run.length;i++){const p=run[i-1],q=run[i];
 if(TK().st&&inStPocket(p,q))continue;
 if(cityLook()){cityRail(sc,p,q,i);sc.shadow([p,q],9);continue}
 sc.add((p[1]+q[1])/2-.5,x=>{if(TK().st){const h=5*S3.tilt;s3Poly(x,[p,q,[q[0],q[1]-h],[p[0],p[1]-h]],'#b9bdc3');x.strokeStyle='#eef0f3';x.lineWidth=3.2}else{x.strokeStyle='#e4e8ec';x.lineWidth=2.6}
  const h=TK().st?5*S3.tilt:2;x.beginPath();x.moveTo(p[0],p[1]-h);x.lineTo(q[0],q[1]-h);x.stroke()});s3Fence(sc,p,q,11);sc.shadow([p,q],9*tsFence())}
/* 충격 흡수재: 위험도에 따라 1~3줄. 시가지의 급제동 코너(이스케이프)는 테크프로 */
BRZ.key=TR;BRZ.FL=FL;BRZ.p=[[],[]];BRZ.t=[];BRZ.b=[];/* 충돌 판정용 충격 흡수재 위치 기록 초기화 (js/barrier.js) */
for(const c of RO.c){const rows=c.sev>.75?3:c.sev>.6?2:c.sev>.45||c.type==='st'?1:0;
 /* 줄마다 시작·끝이 다르다: 런오프가 깊은 곳·코너 가운데로 갈수록 1 → 2 → 3줄 */
 let pk=0;for(let s=c.a;s<=c.z;s+=6)pk=Math.max(pk,roB(s,c.sd));
 const base=TK().st?RO.stBase:RO.base,len=c.z-c.a,fit=(s,r)=>(roB(s,c.sd)-base)/Math.max(1,pk-base)>=[.08,.38,.66][r]&&Math.min(s-c.a,c.z-s)/len>=[0,.14,.27][r];
 if(rows||c.kmh>=250)brWall(sc,c,TK().st?roW:FW,(s,d)=>noRo(s,d)||ftIn(s)||famousIn(s),fit,Math.max(1,rows))}
ftTyres(sc,FL);famousTyres(sc,FL);
/* 피트월 트랙 쪽 캐치 펜스: 벽 구간만 (피트 진입·출구 합류부는 열어 둔다) */
const[wallA,wallZ]=pitWallEnds(PL);
for(let s=wallA,e=wallZ;s<e;s+=12/GS)s3Fence(sc,pt(s,42*PSD),pt(Math.min(e,s+12/GS),42*PSD),9);
const lane=s=>pitLn(s,PL);lane.xy=s=>pitPt(s,pitLn(s,PL));/* 피트 길은 곡선 좌표로 그린다 */
famousDraw(x);pitMerge(x,PL,0);
line(PL.a,PL.z,lane,27,'#e8e8e4');
line(0,TL,0,76,'#e8e8e4');efPatch(x,38,'#e8e8e4');line(0,TL,0,71,'#44474c');efPatch(x,35.5,'#44474c');line(PL.a,PL.z,lane,23,'#44474c');
{const ap=dtlPat(x,'asphalt');line(0,TL,0,71,ap);efPatch(x,35.5,ap);line(PL.a,PL.z,lane,23,ap);for(const sd of[-1,1]){line(0,TL,sd*32,6,'rgba(0,0,0,.13)');line(0,TL,sd*27,7,'rgba(0,0,0,.06)')}}/* 노면 입자 · 가장자리 음영 */
line(PL.z,TL+PL.a,34.5*PSD,3,'#fff');line(PL.a+75/GS,PL.z-75/GS,34.5*PSD,3,'#fff');line(0,TL,-34.5*PSD,3,'#fff');
pitMerge(x,PL,1);

kerbs(x,runs,(s,d)=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return d*PSD>0&&r>PL.a-pitLead()&&r<PL.z+pitLead()},clear);
/* 그리드 칸 표시선: 차량 위치(race.js raceCar 의 d·off)에서 '차량의 진행 방향 기준'으로 그린다.
   예전에는 출발선 앞 13칸(=26)에 있는 '도로 중심선 위의 점'에 선을 그려서, 출발선 앞이 코너인 트랙(헝가로링·오스틴 등)은 뒷줄 칸의 선이 차량보다 앞뒤로 어긋나고 기울었다(최대 약 30°).
   이제 모든 칸이 직선 구간과 같은 모양(앞선 = 차 앞끝 바로 앞, 폭 17.5 · 앞선에서 뒤로 12 길이의 양옆 선)으로 차량마다 나란히 놓인다 */
 for(let i=0;i<G.teams.length*2;i++){const C=pt(-(Math.floor(i/2)*34+(i%2)*12+16),i%2?-13:13);x.save();x.translate(C[0],C[1]);x.rotate(C[2]);x.fillStyle='#eee';const F=11*1.25*CARSZ+1.5;/* 차 앞끝(차체 좌표 11) 바로 앞 */x.fillRect(F,-8.75,2,17.5);x.fillRect(F-12,-8.75,12,1.5);x.fillRect(F-12,7.25,12,1.5);x.restore()}
line(PL.c-PH-46/GS,PL.c+PH+46/GS,92*PSD,28,'#8d8f8a');
for(let s=wallA;s<wallZ;s+=14/GS){const e=Math.min(wallZ,s+14/GS),p=pt(s,47*PSD),q=pt(e,47*PSD),u=pt(e,51*PSD),v=pt(s,51*PSD);sc.shadow([p,q,u,v],6);sc.add((p[1]+u[1])/2,x=>s3Prism(x,[p,q,u,v],0,4.5,'#c4c9cf','#e4e7ea'))}
G.teams.forEach((t,i)=>pitWallStand(x,t,PL.c+(i-(G.teams.length-1)/2)*PS/GS,PSD,sc));
G.teams.forEach((t,i)=>pitBay(x,t,PL.c+(i-(G.teams.length-1)/2)*PS/GS,PSD,sc));
 /* 관중석 (standList: 트랙별 위치·길이·방향·종류·두께). kind 'g' = 노면 관람(잔디 위 서 있는 관중), 아니면 계단식 관중석 */
 CROWD=crowdNew();
 for(const q of standList()){const gi=CROWD.gr.push({at:q.at,half:q.len/2,hold:0,m:0,e:0})-1,sd=q.side,gnd=q.kind==='g',rows=standRows(q),c=STDM[gnd?'g':'s'],a=q.at-q.len/2,b=q.at+q.len/2,onPit=s=>sd===PSD&&pit(s);
  if(!gnd){for(let s=a;s<=b;s+=12/GS){if(onPit(s))continue;for(let r=0;r<rows;r++){const o=sd*(c.r0+r*c.dr),m=pt(s,o);if(!clear(m,56))continue;
      const z=(5+r*4.6)*tsStand(),B=s3Quad(s3Frame(m[0],m[1],m[2]),-6.25,-4,6.25,4),men=[];
      for(let j=-1;j<=1;j++){const h=crowdH(s*GS+r*7.3+j*3.1);if(h%100<9)continue;const ss=s+j*4/GS+(r%2?1:0),oo=o+((h>>>5)%3-1)*.4,p=pt(ss,oo);p[1]-=z*S3.tilt;p[2]-=sd*Math.PI/2;/* 트랙 쪽을 바라봄 */const m_=crowdAdd(p,h,gi);if(m_)men.push(m_)}
      sc.shadow(B,z);sc.add(m[1],x=>{s3Prism(x,B,0,z,'#7a808c',r%2?'#9097a2':'#b4bac3',r?null:(i,at)=>s3Poly(x,[at(0,.2),at(1,.2),at(1,.85),at(0,.85)],Math.floor(s*GS/48)%2?'#2f5f9e':'#c0433a'));if(still)for(const m_ of men)crowdMan(x,m_)})}}
    /* 지붕: 뒷줄이 화면 위쪽인 관중석만 (아래쪽이면 관중을 가리므로, 대신 높은 뒷벽이 보인다) */
    {const bo=sd*(c.r0+(rows-1)*c.dr+9),Z=(5+(rows-1)*4.6+22)*tsStand();for(let s=a;s<b;s+=24/GS){const e=Math.min(b,s+24/GS),p=pt(s,bo),q=pt(e,bo);
      if(onPit(s)||onPit(e)||Math.cos(p[2])*sd>-.35||!clear(p,70)||!clear(q,70))continue;const u=pt(e,bo-sd*11),v=pt(s,bo-sd*11);
      sc.shadow([p,q,u,v],11*tsStand()*tsStand());
      const roof=x=>{x.strokeStyle='#59616f';x.lineWidth=1.8;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0],p[1]-Z*S3.tilt);x.stroke();
        s3Poly(x,[p,q,u,v],Math.floor(s*GS/24)%2?'#eef1f5':'#d5dae2',Z);x.strokeStyle='#5d6676';x.lineWidth=2;x.beginPath();x.moveTo(v[0],v[1]-Z*S3.tilt);x.lineTo(u[0],u[1]-Z*S3.tilt);x.stroke()};sc.add(p[1]+.5,roof);CROWD.roofs.push({x:p[0],y:p[1],fn:roof})}}
    if(sd!==PSD)for(let s=a-10/GS;s<b+10/GS;s+=12/GS){const p=pt(s,sd*54),q=pt(Math.min(b+10/GS,s+12/GS),sd*54);sc.add((p[1]+q[1])/2,x=>s3Poly(x,[p,q,[q[0],q[1]-4*S3.tilt],[p[0],p[1]-4*S3.tilt]],'#cfd3d8'))}}
   else{for(let s=a;s<=b;s+=5/GS){if(onPit(s))continue;for(let r=0;r<rows;r++){const h=crowdH(s*GS*1.7+r*11.3+5);if(h%100<14)continue;const ss=s+((h>>>3)%5-2)*.9/GS,oo=sd*(c.r0+r*c.dr+((h>>>6)%5-2)*.9),p=pt(ss,oo);if(!clear(p,95))continue;p[2]-=sd*Math.PI/2;const m_=crowdAdd(p,h,gi);if(m_&&still)sc.add(p[1],x=>crowdMan(x,m_))}}}}
const mark=(s,o)=>{const p=pt(s,o);used.add(cell(p[0],p[1]))};
for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr+22;for(let s=q.at-q.len/2-20;s<=q.at+q.len/2+20;s+=10)for(let o=c.r0-10;o<=far;o+=14)mark(s,q.side*o)}
for(let s=PL.a;s<=PL.z;s+=10)for(let o=50;o<=190;o+=14)mark(s,PSD*o);
/* 빈 자리인지: 반지름 r, 화면 위로 솟는 높이 h 까지 도로·런오프·관중석·피트·다른 소품과 겹치지 않는가 */
const free=(a,b,r,h=0)=>{for(let z=0;;z+=12){const y=b-Math.min(z,h);if(!clear([a,y],52+r)||escHit(a,y,r+8)||[-r,0,r].some(u=>[-r,0,r].some(v=>used.has(cell(a+u,y+v)))))return false;if(z>=h)return true}},
 take=(a,b,r)=>{for(const u of[-r,0,r])for(const v of[-r,0,r])used.add(cell(a+u,b+v))};
{let seed=20261213;const rn=()=>(seed=seed*16807%2147483647)/2147483647,/* 다시 구워도 나무 위치가 같게 */ground=(s,o,fn)=>{const p=pt(s,o);x.save();x.translate(p[0],p[1]);x.rotate(p[2]);fn();x.restore()},T=(s,o,t,c,fs)=>ground(s,o,()=>{if(Math.cos(pt(s,o)[2])<0)x.rotate(Math.PI);x.fillStyle=c;x.font='bold '+fs+'px sans-serif';x.textAlign='center';x.fillText(t,0,fs*.35)});
for(let i=0;i<14;i++)for(let k=0;k<2;k++)box(k*5-2.5,-35+i*5+2.5,5,5,(i+k)%2?'#15171b':'#f6f6f6');
box(0,0,4,94,'rgba(25,30,42,.3)');
T(PL.a+36/GS,66*PSD,'PIT IN','#f2f2f2',9);T(PL.z-16/GS,66*PSD,'PIT OUT','#f2f2f2',9);
/* 피트 레인 속도 제한 구간: 시작선·끝선(PL.la·PL.lz)을 레인 폭만큼 가로질러 칠하고, 시작 앞에는 제한속도 표지, 끝 앞에는 해제 표지를 그린다 (실제 F1 피트 레인처럼) */
{const kmh=String(Math.round(pitKmh())),LW=11.5,o=s=>pitLn(s,PL),
 pg=(s,fn)=>{const p=pitPt(s,o(s));x.save();x.translate(p[0],p[1]);x.rotate(p[2]);if(Math.cos(p[2])<0)x.rotate(Math.PI);fn();x.restore()},
 band=(s,u,col)=>{const A=pitPt(s,o(s)-LW),B=pitPt(s+u,o(s+u)-LW),C=pitPt(s+u,o(s+u)+LW),D=pitPt(s,o(s)+LW);x.fillStyle=col;x.beginPath();x.moveTo(A[0],A[1]);x.lineTo(B[0],B[1]);x.lineTo(C[0],C[1]);x.lineTo(D[0],D[1]);x.closePath();x.fill()};
 band(PL.la,3.4/GS,'#f4f4ef');band(PL.lz,3.4/GS,'#f4f4ef');
 band(PL.la-4.6/GS,1/GS,'#d8412f');band(PL.lz+4.6/GS,1/GS,'#d8412f');/* 선 옆의 가는 붉은 줄: 멀리서도 눈에 띄게 */
 pg(PL.la-15/GS,()=>{x.fillStyle='#d8412f';x.beginPath();x.arc(0,0,8,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,0,5.8,0,7);x.fill();x.fillStyle='#111';x.font='bold 7px sans-serif';x.textAlign='center';x.fillText(kmh,0,2.4)});
 pg(PL.lz-15/GS,()=>{x.fillStyle='#8d9096';x.beginPath();x.arc(0,0,8,0,7);x.fill();x.fillStyle='#e9e9e4';x.beginPath();x.arc(0,0,5.8,0,7);x.fill();x.strokeStyle='#8d9096';x.lineWidth=.9;for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(i*2.1-3,5);x.lineTo(i*2.1+3,-5);x.stroke()}})}
for(let s=60;s<TL-60;s+=380/GS)for(const sd of[-1,1]){if(pit(s)&&sd===PSD)continue;const p=pt(s,sd*104);if(roB(s,sd)>90||!free(p[0],p[1],6,10))continue;take(p[0],p[1],6);sc.add(p[1],x=>{const[a,b]=p;if(bnOnBldg(sc,a,b,5))return;x.fillStyle=shC(.26);x.beginPath();x.ellipse(a+2.7,b+2,5,2.6,.64,0,7);x.fill();x.fillStyle='#c75f1c';x.fillRect(a-4.5,b-1.5,9,3);s3Poly(x,[[a-3,b-1],[a+3,b-1],[a,b-11]],'#f07e2c');x.fillStyle='#fff';x.fillRect(a-1.7,b-6,3.4,1.8)})}
stadiumProps(sc,free,take,false,still);/* 경기장 자리를 먼저 잡는다 (js/stadium.js) */
for(let s=100;s<TL-100;s+=140/GS){const q=Math.floor(s/(140/GS)),sd=q%2?1:-1;if(pit(s)||Math.abs(ks(s))>.08||roB(s,sd)>100)continue;const p=pt(s,sd*118);if(!free(p[0],p[1],14,10))continue;take(p[0],p[1],14);const B=s3Quad(s3Frame(p[0],p[1],p[2]),-13,-2,13,2),col=G.teams[q%G.teams.length].color;sc.shadow(B,9);sc.add(p[1],x=>s3Prism(x,B,0,9,'#2a3044','#596177',(i,at)=>{if(i===0||i===2)s3Poly(x,[at(.05,.18),at(.95,.18),at(.95,.86),at(.05,.86)],col)}))}
/* 런오프(자갈·아스팔트)와 펜스 안쪽에는 나무를 심지 않는다: 나무 밑동과 잎 높이 두 점을 실제 펜스 거리로 검사 */
const RZ=[];for(let s=0;s<TL;s+=4){const c=pt(s,0),q=pt(s,1);RZ.push([c[0],c[1],q[0]-c[0],q[1]-c[1],WL.wid(s,1),WL.wid(s,-1)])}
const inRo=(a,b,m)=>RZ.some(z=>{const u=a-z[0],v=b-z[1],d=(u*z[2]+v*z[3]>=0?z[4]:z[5])+m;return u*u+v*v<d*d});
yield .62;venueProps(BG,{sc});tsProps({sc,free,take});/* 제동 표지판·전광판 (js/trackside.js) */lsBelt(x,BG,{sc,free,take,inRo,skip:(s,sd)=>sd===PSD&&pit(s)});yield .72;/* 울타리·출입구·팀 트럭·주차장·건물 (js/venue.js) */
yield .78;sc.guard=true;const vin=venueIn(BG),pat=BG.vn&&BG.vn.loops.length?vnPatrol(BG.vn):[];/* 순찰로 위도 비운다 *//* 바이옴 소품은 울타리 바깥에만 */
biomeProps(BG,{free0:free,sc,free:(a,b,r,h)=>free(a,b,r,h)&&!vin(a,b,r+14)&&!vin(a,b-(h||0)*S3.tilt,r+14)&&!bnNear(pat,a,b,r+6),take,inRo})}
CROWD.list.sort((a,b)=>a.y-b.y);CROWD.grid.clear();
yield .84;{const fg=sc.flushG(x);let fr;while(!(fr=fg.next()).done)yield .84+.12*fr.value}
/* 다리 오버레이(데크 + 그림자 + 난간). 아래 도로를 지나는 차량을 먼저 그리고, 그 위에 덮은 뒤, 다리 위 차량을 그린다 */
const brs=BR.map(B=>{const ps=[];for(let s=B.a;s<=B.b;s+=6/GS)ps.push(pt(s,0));const x0=Math.min(...ps.map(p=>p[0]))-110,y0=Math.min(...ps.map(p=>p[1]))-110,x1=Math.max(...ps.map(p=>p[0]))+110,y1=Math.max(...ps.map(p=>p[1]))+110,c=document.createElement('canvas');c.width=Math.ceil((x1-x0)*Z);c.height=Math.ceil((y1-y0)*Z);const g=c.getContext('2d');g.scale(Z,Z);g.translate(-x0,-y0);g.lineJoin='round';g.lineCap='butt';
const seg=(a,b,off,w,col,dx,dy)=>{g.beginPath();for(let s=a;;s+=3/GS){const v=Math.min(s,b),p=pt(v,off);s==a?g.moveTo(p[0]+(dx||0),p[1]+(dy||0)):g.lineTo(p[0]+(dx||0),p[1]+(dy||0));if(v==b)break}g.lineWidth=w;g.strokeStyle=col;g.stroke()};
seg(B.a+14/GS,B.b-14/GS,0,112,shC(.32),12,9);seg(B.a+14/GS,B.b-14/GS,0,104,shC(.26),7,5);
seg(B.a+26/GS,B.b-26/GS,0,98,'#8d939c');seg(B.a+26/GS,B.b-26/GS,0,90,'#c9ced6');
seg(B.a,B.b,0,76,'#e8e8e4');seg(B.a,B.b,0,71,'#44474c');seg(B.a,B.b,-34.5,3,'#fff');seg(B.a,B.b,34.5,3,'#fff');
for(const sd of[-1,1])for(let s=B.a+30/GS;s<=B.b-30/GS;s+=14/GS){const p=pt(s,sd*46);g.fillStyle='#6d737c';g.beginPath();g.arc(p[0],p[1],2.1,0,7);g.fill()}
return{cv:c,x:x0,y:y0,w:x1-x0,h:y1-y0}});
return{cv,x:BB.x-M,y:BB.y-M,w:cv.width/Z,h:cv.height/Z,brs,mid:BG.mid,biome:BI,sea:BG.sea?BG.sea.side:null}}
/* 경기 시작 전 준비(로딩 화면이 진행률로 보여 준다): 이 경기 날씨 예보에 나오는 그림자 단계(맑음 · 흐림/비)의 배경을 미리 모두 굽는다.
   → 경기 중 날씨가 바뀌어도 미리 구운 그림으로 바꾸기만 하면 돼서 화면이 멈추지 않는다.
   저사양(PERF.low)은 메모리를 아끼려고 지금 날씨 하나만 굽고 나머지는 예전처럼 필요할 때 굽는다. yield {p:0~1, t:문구} */
function* raceBakeG(){
 const c0=sunCls(sunRaw(R.cl,R.rain),1),set=new Set([c0]);
 if(!PERF.low)for(let i=0;i<R.plan.length;i++){const raw=sunRaw(WXL[R.lv[i]||0].c,R.plan[i]);if(raw>=.3)set.add(1);if(raw<=.7)set.add(0)}
 const list=[c0,...[...set].filter(c=>c!==c0)],n=list.length+(isNight()?.3:0);R.bgv={};
 const lbl=(i,f)=>i>0?'날씨 변화에 대비해 '+(list[i]?'맑은 날':'흐린·비 오는 날')+' 배경을 굽는 중':f<.5?'지형 · 식생':f<.6?'트랙 · 도로':f<.8?'경기장 시설 · 소품':'그림자 · 마무리';
 for(let i=0;i<list.length;i++){sunSet(list[i]);const g=bakeG();let r;while(!(r=g.next()).done)yield{p:(i+r.value)/n,t:lbl(i,r.value)};R.bgv[list[i]]=r.value}
 sunSet(c0);R.bg=R.bgv[c0];R.tk=null;R.sunT=performance.now();
 if(list.length>1&&R.tc){cvFree(R.tc.cv);R.tc=null}/* 단계별 배경이 다 있으면 지형 복사본은 필요 없다 (메모리는 그대로) */
 if(isNight()&&!R.nm){yield{p:(list.length)/n,t:'야간 조명'};R.nm=nightBuild()}
 yield{p:1,t:'준비 완료'}}
/* 한 번에 끝까지 굽는다 (편집기 미리보기 · 시작 화면 · 날씨 바뀜 대비) */
function bake(still){const g=bakeG(still);let r;while(!(r=g.next()).done);return r.value}
/* ---------- draw ---------- */
function mini(){const m=$('#mm'),x=m.getContext('2d'),n=TR.length,O=Math.round(S0/TL*n);x.clearRect(0,0,200,130);const sc=Math.min(190/BB.w,120/BB.h),ox=5+(190-BB.w*sc)/2-BB.x*sc,oy=5+(120-BB.h*sc)/2-BB.y*sc,P=p=>[p[0]*sc+ox,p[1]*sc+oy];R.mmT={sc,ox,oy};
x.lineJoin='round';x.beginPath();TR.forEach((p,i)=>{const q=P(p);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.closePath();x.lineWidth=5;x.strokeStyle='#6b7794';x.stroke();
marshMini(x,P);/* 옐로 구역 표시 */
R.cars.forEach(c=>{if(c.dnf||gone(c))return;const q=P(pos(c.d)),big=c.pl||c===R.sel;x.fillStyle=c.team.color;x.beginPath();x.arc(q[0],q[1],big?4:2.6,0,7);x.fill();if(big){x.strokeStyle='#fff';x.lineWidth=1;x.stroke()}})}
function mview(){const m=R.mmT,cv=$('#cv');if(!m||(!R.cam&&R.zoom<=1.05))return;const V=view(),x=$('#mm').getContext('2d'),X=v=>v*m.sc,a=-V.ox/V.z,b=-V.oy/V.z;x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1;x.strokeRect(X(a)+m.ox,X(b)+m.oy,X(cv.width/V.z),X(cv.height/V.z))}
function draw(){if(R&&R.loading)return;const t0=performance.now();drawAll();PERF.rec('draw',performance.now()-t0)}
/* ---------- 레이어 (Phase 2 ①) ----------
   #cvT 트랙   바닥 이미지·출발선 표식·코너 번호. 보는 위치(줌·이동·창 크기)가 바뀔 때만 다시 그림
   #cvR 고무 자국  예약. 트랙 에볼루션에서 쓸 층이라 지금은 만들지만 크기 0 (R.rub 를 켜면 fit 이 크기를 준다)
   #cv  차량·피트 크루  매 프레임. 마우스·터치 입력도 이 층이 받는다
   #cvU 화면 효과  비·깃발 테두리·스타트 라이트. 효과가 있을 때만 그림 (비만 있으면 30Hz)
   #cvL 조명·라벨  차량·신호등·경기장 조명과 깃발 라벨. 가장 위 층이라 어두운 필터 영향 없음 (litDefer/litFlush)
   네 장 모두 같은 위치·크기이며 fit()(race.js)이 함께 맞춘다. 시간은 PERF 에 track/car/ui/draw 로 남는다. */
let ctxT=null,ctxU=null,ctxR=null,ctxL=null;
function layersInit(){ctx=$('#cv').getContext('2d');ctxT=$('#cvT').getContext('2d');ctxR=$('#cvR').getContext('2d');ctxU=$('#cvU').getContext('2d');{const e=$('#cvL');ctxL=e?e.getContext('2d'):null}}
/* ---------- #cvL 조명·라벨 층 (가장 위, CSS 필터·비 오버레이·야간 어둠의 영향을 받지 않는다) ----------
   차량 조명(후미등·세이프티카)·마셜 신호등·패널 LED·스타트 라이트·피트 신호·경기장 조명·깃발 라벨(옐로·체커·파이널 랩)은
   그릴 때 litDefer(x,fn) 으로 보내 둔다. 그 순간의 변환(월드→화면)과 알파를 함께 담아 두었다가 drawAll 끝에서 litFlush() 가 #cvL 에 그대로 다시 그린다.
   → 날씨로 화면이 어두워져도 색·밝기가 그대로이고, 관중·건물·차량에 가려지지 않는다. #cvL 이 없으면(예: 옛 화면) fn 을 바로 #cv 에 그린다. */
let _litQ=[],_litOpen=false;
function litDefer(x,fn){if(!ctxL||!_litOpen||x!==ctx){fn(x);return}_litQ.push([x.getTransform(),x.globalAlpha,fn])}
function litFlush(){_litOpen=false;const x=ctxL;if(!x){_litQ.length=0;return}const cv=x.canvas;x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.clearRect(0,0,cv.width,cv.height);
 for(const[m,a,fn]of _litQ){x.save();x.setTransform(m);x.globalAlpha=a;try{fn(x)}catch(e){if(window.__errors)window.__errors.push(String(e))}x.restore()}_litQ.length=0}
/* 캔버스 뒷면 메모리를 바로 돌려준다 (GC 를 기다리면 옛 그림과 새 그림이 잠깐 함께 남아 메모리가 두 배가 된다) */
const cvFree=c=>{if(c){c.width=c.height=0}};
const bgFree=B=>{if(B){cvFree(B.cv);if(B.mid&&!(R&&R.tc&&R.tc.B.mid===B.mid))cvFree(B.mid.cv);if(B.brs)B.brs.forEach(b=>cvFree(b.cv))}};
/* 경기가 끝나면(results) 다음 경기 시작까지 R 이 남아 있으므로, 화면 밖 캔버스(배경·고무 자국·젖은 노면·관중 아틀라스)를 놓아준다 */
function releaseRace(){if(!R)return;if(R.tc){cvFree(R.tc.cv);if(R.tc.B.mid)cvFree(R.tc.B.mid.cv);R.tc=null}if(R.bgv){for(const k in R.bgv)bgFree(R.bgv[k]);R.bgv=null}bgFree(R.bg);R.bg=null;R.tk=null;nightFree(R);
 const M=R.mk;if(M){[M.cv,M.mcv,M.gcv,M.full].forEach(cvFree);R.mk=null}
 if(R.wetArt){[R.wetArt.a,R.wetArt.b,R.wetArt.p,R.wetArt.d,R.wetArt.o].forEach(cvFree);R.wetArt=null}
 if(typeof CROWD_ATLAS!=='undefined'&&CROWD_ATLAS){cvFree(CROWD_ATLAS);CROWD_ATLAS=null}}
/* 시험 옵션 ?bgmap (추적캠 전용): 구운 바닥 전체를 화면에 한 번 올려 두고 매 프레임에는 CSS transform 으로 위치만 옮긴다.
   바닥 그림 밖이 보일 때만 #cvT 에 바깥 지형을 그린다 */
function trackMarks(x){const bar=(s,col)=>{const p=pos(s),q=pos(s+4),a=Math.atan2(q[1]-p[1],q[0]-p[0]);x.save();x.translate(p[0],p[1]);x.rotate(a);x.fillStyle=col;x.fillRect(-2,-35,4,70);x.restore()};
bar(0,'#fff');bar(TL/3,'#f5d142');bar(TL*2/3,'#f5d142');
if(!R.lab){R.lab=[];CORN.forEach(c=>{let m=TR[0];for(const p of TR)if(Math.hypot(p[0]-c.x,p[1]-c.y)<Math.hypot(m[0]-c.x,m[1]-c.y))m=p;const d=Math.hypot(c.x-m[0],c.y-m[1])||1,X=m[0]+(c.x-m[0])/d*56,Y=m[1]+(c.y-m[1])/d*56;if(R.lab.some(q=>Math.hypot(q[0]-X,q[1]-Y)<60))return;R.lab.push([X,Y])})}
x.fillStyle='#fff';x.font='bold 13px sans-serif';x.textAlign='center';R.lab.forEach((q,i)=>x.fillText('T'+(i+1),q[0],q[1]+4))}
const BGMAP=/[?&]bgmap\b/.test(location.search);let _mapW=null;
function bgMapOff(){if(!_mapW)return;_mapW.remove();_mapW=null;R.tk=null}
function bgMapDraw(V){if(!R.bg){R.bg=bake();if(R.bgv)R.bgv[SUN.k>=.5?1:0]=R.bg}const B=R.bg,c=B.cv,Z=c.width/B.w,cv=$('#cvT');
 if(!_mapW||!_mapW.isConnected||_mapW.firstChild!==c){if(_mapW)_mapW.remove();_mapW=document.createElement('div');_mapW.style.cssText='position:fixed;overflow:hidden;pointer-events:none;border-radius:8px;z-index:0';
  c.style.cssText='position:absolute;left:0;top:0;border-radius:0;background:none;max-width:none;transform-origin:0 0;will-change:transform';_mapW.appendChild(c);cv.after(_mapW);R.tk=null}
 if(!B.marked){B.marked=1;const g=c.getContext('2d');g.save();g.setTransform(Z,0,0,Z,-B.x*Z,-B.y*Z);trackMarks(g);g.restore()}
 const box=cv.style.left+cv.style.top+cv.style.width+cv.style.height;if(_mapW.box!==box){_mapW.box=box;for(const n of['left','top','width','height'])_mapW.style[n]=cv.style[n]}
 if(c.style.width!==c.width+'px'){c.style.width=c.width+'px';c.style.height=c.height+'px'}
 if(c.style.filter!==cv.style.filter)c.style.filter=cv.style.filter;
 const d=cv.width/(parseFloat(cv.style.width)||cv.clientWidth);
 c.style.transform=`translate3d(${(V.ox+B.x*V.z)/d}px,${(V.oy+B.y*V.z)/d}px,0) scale(${V.z/Z/d})`;
 const x=ctxT,vx=-V.ox/V.z,vy=-V.oy/V.z,w=cv.width/V.z,h=cv.height/V.z;
 if(vx<B.x||vy<B.y||vx+w>B.x+B.w||vy+h>B.y+B.h){x.setTransform(V.z,0,0,V.z,V.ox,V.oy);biomeOuterFill(x,B,V,cv);const M=B.mid;if(M)x.drawImage(M.cv,M.x,M.y,M.w,M.h)}}
function drawTrack(V){if(sunUpdate()){const v=R.bgv&&R.bgv[SUN.k>=.5?1:0];if(v){R.bg=v;R.tk=null}else{if(!R.bgv)bgFree(R.bg);R.bg=null;R.tk=null}}/* 날씨가 바뀌면 미리 구운 그림으로 바꾸고, 없으면 다시 굽는다 */
if(BGMAP&&R.cam){bgMapDraw(V);return}bgMapOff();
const cv=$('#cvT'),k=cv.width+','+cv.height+','+V.z+','+V.ox+','+V.oy;if(R.tk===k)return;R.tk=k;
const x=ctxT;if(!R.bg){R.bg=bake();if(R.bgv)R.bgv[SUN.k>=.5?1:0]=R.bg}x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.imageSmoothingQuality=R.cam?'low':'high';x.lineJoin='round';
/* 구운 이미지는 화면에 보이는 부분만 복사한다 (확대·추적캠에서 큰 이득) */
{const B=R.bg,Z=B.cv.width/B.w,vx=-V.ox/V.z,vy=-V.oy/V.z,ax=Math.max(vx,B.x),ay=Math.max(vy,B.y),bx=Math.min(vx+cv.width/V.z,B.x+B.w),by=Math.min(vy+cv.height/V.z,B.y+B.h);
if(ax>vx||ay>vy||bx<vx+cv.width/V.z||by<vy+cv.height/V.z){biomeOuterFill(x,R.bg,V,cv);const M2=R.bg.mid;if(M2){const Z2=M2.cv.width/M2.w,mx=Math.max(vx,M2.x),my=Math.max(vy,M2.y),nx=Math.min(vx+cv.width/V.z,M2.x+M2.w),ny=Math.min(vy+cv.height/V.z,M2.y+M2.h);if(nx>mx&&ny>my)x.drawImage(M2.cv,(mx-M2.x)*Z2,(my-M2.y)*Z2,(nx-mx)*Z2,(ny-my)*Z2,mx,my,nx-mx,ny-my)}}
if(bx>ax&&by>ay)x.drawImage(B.cv,(ax-B.x)*Z,(ay-B.y)*Z,(bx-ax)*Z,(by-ay)*Z,ax,ay,bx-ax,by-ay)}
trackMarks(x)}
function drawUI(V){const cv=$('#cvU'),x=ctxU,lights=(R.cd>0&&!R.intro)||(R.cd<=0&&R.t<1.6),rain=R.rain>.03,flag=R.flag;
/* 구름 그림자·비는 땅(월드)에 붙어 있어야 하므로, 카메라가 움직이는 동안은 스로틀 없이 매 프레임 다시 그린다 (경량 모드는 33ms 간격) */
const now=performance.now(),vk=V?V.z+','+V.ox+','+V.oy:'',mv=vk!==R.uiVk&&typeof fxAnchored=='function'&&fxAnchored();if(!lights&&!flag&&now-(R.uiT||0)<(mv?(R.lite?33:0):(rain?33:66)))return;R.uiT=now;R.uiVk=vk;R.uiOn=true;
x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);
fxAtmos(x,cv,V);/* 날씨 분위기: 맑음·구름 조금·흐림·비(강수량별) — js/fx2.js */
if(flag){x.strokeStyle=flag>=2?'#ffa500':'#f5d142';x.lineWidth=6;x.strokeRect(3,3,cv.width-6,cv.height-6)}
if(lights)startLights(x,cv)}
/* ---------- 슬립스트림 (≋) ----------
   앞차 뒤에 실제로 효과가 있는 범위를 그대로 그린다: 길이 slpRng(앞차 속도)(트랙을 따라), 좌우 ±17 (js/race.js 의 dw 식과 같은 값).
   옅은 아지랑이 위에 끊김 없는 긴 물결 세 줄. 거리 감쇠(SLP.p)와 코너 감쇠(kA)를 따라 옅어지고, 뒤차가 받는 중이면(fed>0) 조금 더 또렷해진다 */
const WAKE={half:17,len:34,amp:2,sp:42,idle:.35,live:.55,haze:.03,
 line:[[8,.035],[4.5,.05],[1.8,.095]]};/* 가장 진할 때(빠르고 효과를 받는 중)도 부스터 빛줄기(알파 .24)보다 살짝 옅게 (live·idle·haze 로 조절) *//* [폭, 진하기] 겹쳐 그려 가장자리를 흐리게 */
let _hz=null;/* 둥근 흐림 한 장 (한 번만 만든다) */
function wakeHaze(){if(_hz)return _hz;const D=WAKE.half*2,c=document.createElement('canvas');c.width=c.height=D*4;const h=c.getContext('2d');h.scale(4,4);
 const r=h.createRadialGradient(D/2,D/2,0,D/2,D/2,D/2);[[0,1],[.35,.75],[.65,.35],[1,0]].forEach(([t,al])=>r.addColorStop(t,`rgba(190,228,255,${al})`));h.fillStyle=r;h.fillRect(0,0,D,D);return _hz=c}
function drawWake(x,c,fed){const v=Math.min(1,c.v/60);if(v<.2)return;
 const R0=slpRng(c.v),fast=R0/SLP.rng/* 느릴수록 짧고 흐리게 */,len=R0*GS,n=Math.ceil(len/8),P=[],W=[];
 /* u = 앞차에서 뒤로 잰 화면 길이. 거리 감쇠 × 코너 감쇠 (.55 제곱: 먼 끝도 희미하게 보이게) */
 for(let i=0;i<=n;i++){const q=i/n*R0,s=c.d-q,kA=Math.max(Math.abs(ks(s)),Math.abs(ks(s+45)),Math.abs(ks(s+90))*.8);
  P.push(pt(s,c.off));W.push(Math.pow(Math.pow(Math.max(0,1-q/R0),SLP.p)*Math.max(0,1-kA*2),.55)*Math.min(1,i/n*len/24))}
 const at=(u,o)=>{const f=u/len*n,i=Math.min(n-1,Math.floor(f)),t=f-i,p=P[i],r=P[i+1];return[p[0]+(r[0]-p[0])*t-Math.sin(p[2])*o,p[1]+(r[1]-p[1])*t+Math.cos(p[2])*o]};
 const base=x.globalAlpha,hz=wakeHaze(),A=(fed>0?WAKE.live:WAKE.idle)*v*fast;x.save();
 for(let u=16;u<=len;u+=11){const k=W[Math.min(n,Math.round(u/len*n))]*WAKE.haze*(fed>0?1.5:1)*v*fast;if(k<.01)continue;const p=at(u,0),w=WAKE.half*2.3,h=WAKE.half*2;x.globalAlpha=base*k;x.drawImage(hz,p[0]-w/2,p[1]-h/2,w,h)}
 x.globalAlpha=base;
 /* 물결: 처음부터 끝까지 한 줄로 긋고, 진하기는 길이 방향 그라데이션으로 */
 const s0=at(0,0),s1=at(len,0),g=x.createLinearGradient(s0[0],s0[1],s1[0],s1[1]);
 for(let i=0;i<=8;i++){const t=i/8;g.addColorStop(t,`rgba(228,244,255,${i==8?0:(W[Math.round(t*n)]*A).toFixed(3)})`)}
 const ph=performance.now()/1000*WAKE.sp;x.beginPath();
 for(const lane of[-7,0,7])for(let u=10,first=true;u<=len;u+=3){const p=at(u,lane+Math.sin((u-ph)/WAKE.len*Math.PI*2+lane*.12)*WAKE.amp);first?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1]);first=false}
 x.strokeStyle=g;x.lineCap=x.lineJoin='round';
 for(const[w,al]of WAKE.line){x.lineWidth=w;x.globalAlpha=base*al*2;x.stroke()}
 x.restore()}
/* 지금 바람막이를 만드는 차 → 받는 쪽의 가장 센 값 */
function wakes(list){const fed=new Map();if(R.flag>=2||R.done)return()=>{};for(const c of R.cars)if(c.towBy&&!c.dnf&&!c.inPit)fed.set(c.towBy,Math.max(fed.get(c.towBy)||0,c.slip));
 return f=>list.filter(f).forEach(c=>{if(!c.inPit&&!c.ps&&!c.fin&&R.cd<=0)drawWake(ctx,c,fed.get(c)||0)})}
function draw(){if(R&&R.loading)return;const t0=performance.now();drawAll();PERF.rec('draw',performance.now()-t0)}
/* ---------- 배터리 이펙트 (부스터와 같은 결: 더하기 합성 · 옅은 빛줄기 · 흐린 번짐) ----------
   부스터(오버테이크·부스트)는 car() 안의 c.ot 블록. 여기서는 그 밖의 배터리 상태를 같은 톤으로 보여 준다 (후미등 tailState 와 같은 판정 순서).
   chg  충전 — 제동 회생 · 충전 모드        초록 빛줄기가 뒤·옆에서 차 쪽으로 흘러 들어옴 (부스터는 뒤로 뿜고, 충전은 안으로 빨려 듦)
   low  부족 — 풀스로틀인데 배터리 20% 미만  호박색 옅은 빛이 약하게 깜박임
   dead 방전·고장 — 배터리 3% 이하 · 고장    붉은 불꽃이 뒤에서 튐
   켜고 꺼질 때 툭 끊기지 않게 세기(c.bfI)를 부드럽게 따라가고, 가장 진한 줄도 부스터(.24)보다 살짝 낮다. 상수는 BFX */
const BFX={chg:.2,low:.16,dead:.34,glow:.1,fadeIn:5,fadeOut:4};
function batFx(x,c){
 const now=performance.now(),dt=Math.min(.1,(now-(c.bfT||now))/1000);c.bfT=now;
 let k=null;
 if(!c.dnf&&!c.inPit&&!c.ps&&!c.fin&&R.cd<=0&&c.v>=15){
  const em=c.em=='auto'?c.am:c.em;
  if(c.fl&&c.fl.bat)k='dead';
  else if(!c.ot&&c.brk>8&&c.bat<99.5)k='chg';
  else if(!c.ot&&c.thr>=TLC.full){if(c.bat<=TLC.empty)k='dead';else if(em=='off'&&c.bat<99.5)k='chg';else if(c.bat<TLC.low)k='low'}}
 if(k){if(c.bfK!==k){if((c.bfI||0)>.05)c.bfI*=.4;c.bfK=k}c.bfI=Math.min(1,(c.bfI||0)+dt*BFX.fadeIn)}else c.bfI=Math.max(0,(c.bfI||0)-dt*BFX.fadeOut);
 const a=c.bfI||0;if(a<.02)return;
 const t=now/1000,glow=(r,g,b,al,rad)=>{const q=x.createRadialGradient(0,0,4,0,0,rad);q.addColorStop(0,`rgba(${r},${g},${b},${al.toFixed(3)})`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=q;x.beginPath();x.arc(0,0,rad,0,7);x.fill()};
 x.save();x.globalCompositeOperation='lighter';x.lineCap='round';
 if(c.bfK=='chg'){
  for(const y of[-3.5,3.5]){const g=x.createLinearGradient(-36,0,-9,0);g.addColorStop(0,'rgba(60,230,150,0)');g.addColorStop(1,`rgba(110,255,185,${(BFX.chg*a).toFixed(3)})`);
   x.strokeStyle=g;x.lineWidth=1.5;x.setLineDash([3,7]);x.lineDashOffset=-t*38;x.beginPath();x.moveTo(-36,y);x.lineTo(-9,y);x.stroke()}
  x.setLineDash([]);glow(70,240,160,(BFX.glow+.03*Math.sin(t*14))*a,18)}
 else if(c.bfK=='low'){
  const f=.5+.5*Math.sin(t*10+(c.num||0));
  for(const y of[-3.5,3.5]){const g=x.createLinearGradient(-22,0,-9,0);g.addColorStop(0,'rgba(255,170,60,0)');g.addColorStop(1,`rgba(255,196,90,${(BFX.low*a*f).toFixed(3)})`);
   x.strokeStyle=g;x.lineWidth=1.2;x.beginPath();x.moveTo(-22,y);x.lineTo(-9,y);x.stroke()}
  glow(255,170,60,BFX.glow*.7*a*f,16)}
 else{
  const sd=Math.floor(t*16)+(c.num||0)*31,h=n=>{const v=Math.sin(n*127.1+sd*311.7)*43758.5453;return v-Math.floor(v)};
  for(let i=0;i<4;i++){if(h(i+.5)<.4)continue;const u=h(i+9.3),v=h(i+4.1);
   x.fillStyle=`rgba(255,${130+u*90|0},60,${(BFX.dead*a).toFixed(3)})`;x.beginPath();x.arc(-9-u*13,(v-.5)*8,.3+.3*h(i+2.2),0,7);x.fill()}
  glow(255,70,40,BFX.glow*.8*a*(.6+.4*Math.sin(t*22)),16)}
 x.restore()}
/* ---------- 후미등 (2026 F1 규정 참고) ----------
   중앙 리어 LED + 리어 윙 양쪽 엔드플레이트 보조등이 항상 같은 패턴으로 켜진다. 브레이크등이 아니다.
   위에서부터 먼저 해당하는 것을 쓴다(TL_PAT 이름).
   warn  : 정지·스핀, 세이프티카, 앞쪽에 선 차(황색 구간), 피트 리미터
   wet   : 비 또는 인터·웨트 타이어
   double: MGU-K 완전 중단(배터리 고장·바닥) — 1초에 두 번
   rapid : 제동 충전, 또는 풀 스로틀 중 충전(슈퍼 클리핑) — 빠른 연속 점멸
   single: 최대보다 낮은 출력(직선 배분 전개, 배터리 부족) — 1초에 한 번
   null  : 그 외(최대 전개·코너·배터리 가득 찬 제동)에는 소등
   게임은 시간이 압축돼(1배속도 실제 레이스의 3배, 최대 8배속) 상태가 순식간에 지나가므로,
   점멸 박자는 화면 시간 기준으로 두고 켜진 신호는 TL_HOLD초 동안 유지한다(tailShow) */
const TLC={full:90,empty:3,low:20,near:450};
const TL_PAT={warn:t=>(t*4)%1<.5,wet:t=>(t*4)%1<.5,rapid:t=>(t*9)%1<.5,
 double:t=>{const u=t%1;return u<.12||(u>.24&&u<.36)},single:t=>t%1<.16};
function tailState(c){
 if(R.cd<=0&&!c.fin){if(c.stopT>0||c.inPit||R.flag>=2)return'warn';
  if(R.flag==1&&R.cars.some(a=>a!==c&&!a.dnf&&a.stopT>0&&((a.d-c.d)%TL+TL)%TL<TLC.near))return'warn'}
 if(R.rain>.03||c.tire=='I'||c.tire=='W')return'wet';
 if(R.cd>0||c.fin)return null;
 if(c.fl&&c.fl.bat)return'double';
 if(c.brk>8)return c.bat<99.5?'rapid':null;/* 제동 충전 */
 if(c.thr<TLC.full)return null;
 if(c.ot)return c.otK<1?'single':null;
 if(c.bat<=TLC.empty)return'double';
 if((c.em=='auto'?c.am:c.em)=='off'&&c.bat<99.5)return'rapid';
 return c.bat<TLC.low?'single':null}
const TL_HOLD={warn:.5,wet:.5,rapid:.45,double:1,single:1},TL_RANK={warn:3,wet:3,rapid:2,double:1,single:1};
/* 지금 보여 줄 신호가 켜진 순간인지. 더 급한 신호는 바로 바꾸고, 나머지는 한 박자를 다 보여 준 뒤 바꾼다 */
function tailShow(c,t){const s=tailState(c);let L=c.lamp;
 if(!L||(s!==L.s&&((TL_RANK[s]||0)>(TL_RANK[L.s]||0)||t-L.t0>=(TL_HOLD[L.s]||0))))L=c.lamp={s,t0:t};
 return!!L.s&&TL_PAT[L.s](t-L.t0)}
let _tlg=null;
function tailGlow(){if(_tlg)return _tlg;const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,60,40,.95)');r.addColorStop(.25,'rgba(255,40,30,.5)');r.addColorStop(1,'rgba(255,20,10,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return _tlg=cv}
function tailLight(x,c){if(!c||c.dnf)return;if(!tailShow(c,performance.now()/1000))return;
 litDefer(x,x=>{x.save();x.globalCompositeOperation='lighter';const glow=tailGlow();litPass(x,()=>{const ga=x.globalAlpha;
 x.globalAlpha=ga*.8;x.drawImage(glow,-17,-5.2,13,10.4);
 x.globalAlpha=ga*.65;for(const y of[-5,5])x.drawImage(glow,-14.5,y-3,8,6);/* 윙 보조등 번짐 */
 x.globalAlpha=ga;x.fillStyle='#ff3a24';x.fillRect(-10.7,-.95,.55,1.9);for(const y of[-5,5])x.fillRect(-10.7,y-.4,1.5,.8);
 x.fillStyle='rgba(255,225,210,.9)';x.fillRect(-10.6,-.45,.35,.9);for(const y of[-5,5])x.fillRect(-10.55,y-.18,1,.36)});x.restore()})}
/* 조향각: 코스 곡률(앞쪽을 미리 본 방향 변화)에서 구한다. 휠베이스 ≈ 15.8px(차 스케일 포함), 보기 좋게 1.6배 과장.
   스핀하면 반대로 카운터 스티어. 피트·정차 중엔 0. (+ = 시계 방향 = 오른쪽으로 꺾음) */
const _wr=a=>(((a+Math.PI)%(Math.PI*2))+Math.PI*2)%(Math.PI*2)-Math.PI;
function carSteer(d,c){if(c&&(c.inPit||c.dnf))return 0;const k=_wr(head(d+20)-head(d-4))/(24*GS),sp=c?Math.min(1,c.v/25):1;
 let st=Math.atan(k*15.8)*1.6*sp;if(c&&c.spin)st-=Math.max(-.5,Math.min(.5,c.spin*.6));return Math.max(-.55,Math.min(.55,st))}
/* 내 팀 차량 표시: 모서리 4곳만 얇은 노란색 ㄱ자 괄호 + 약한 빛(천천히 숨 쉬듯). 어두운 밑선으로 밝은 노면에서도 보이게 */
function pickBox(x){const X=11.4,Y=7,L=3.6,P=[[-1,-1],[1,-1],[1,1],[-1,1]],t=performance.now()/1000;x.save();x.lineCap='butt';x.lineJoin='miter';x.beginPath();
 for(const[sx,sy]of P){x.moveTo(sx*X,sy*(Y-L));x.lineTo(sx*X,sy*Y);x.lineTo(sx*(X-L),sy*Y)}
 x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1.7;x.stroke();
 x.shadowColor=`rgba(255,212,0,${(.5+.15*Math.sin(t*2.6)).toFixed(2)})`;x.shadowBlur=5;x.strokeStyle='#ffd400';x.lineWidth=.8;x.stroke();x.restore()}
/* 그림자 스프라이트(1회 생성): 차체·윙·타이어 윤곽 — 선명한 것과 번진 것 두 장을 햇빛 세기로 섞는다 */
/* 차 그림자(태양 방향으로 비스듬히 번지는 것): 차체·바퀴·윙 모양 그대로. 파손(부러진 윙·없는 바퀴)과 윙 눕힘(X-모드)에 맞춰 모양별로 한 번씩 만들어 캐시한다 */
const _csh=new Map();
function shadowSet(D){D=(D|0)&DM_BODY;let s=_csh.get(D);if(!s){if(_csh.size>120)_csh.clear();s=[.8,4].map(blur=>{const S=5,cv=document.createElement('canvas');cv.width=40*S;cv.height=28*S;const g=cv.getContext('2d');g.shadowColor='#000';g.shadowBlur=blur*S;g.shadowOffsetX=1000;g.translate(cv.width/2-1000,cv.height/2);g.scale(S*1.25,S*1.25);g.beginPath();f1Body(g);F1WH.forEach(([X,Y,l,w],i)=>{if(!(D&(256<<i)))g.rect(X-l/2,Y-w/2,l,w)});g.fill();dmWingShadow(g,D,5.3,5);return cv});_csh.set(D,s)}return s}
const CARSZ=.88;/* 트랙 위 차량 크기 배율 (차체·바퀴·그림자·더티 에어 빛, 세이프티카 포함) */
function carShadow(x,a,D){const sh=shadowSet(D);
 const k=SUN.k,ga=x.globalAlpha;
 for(const[dx,dy,img,al]of[[1.1,.82,sh[0],.42*k],[1.1,.82,sh[1],.2*(1-k)],[0,0,sh[0],.22]]){if(al<=0)continue;x.save();x.scale(CARSZ,CARSZ);x.translate(dx,dy);x.rotate(a);x.globalAlpha=ga*al;x.drawImage(img,-20,-14,40,28);x.restore()}}
/* 윙 동작(액티브 에어로): X-모드(c.xm·c.xg)에서 앞·뒤 윙 플랩이 눕고, 해제되면 다시 선다. 앞 윙이 먼저·빠르게, 뒷 윙은 조금 늦게 움직인다. 단계 0·1·2 를 비트로 돌려준다(js/meta.js DM_BODY) */
let WDT=.016;
function wingBits(c){if(!c)return 0;const tg=c.xm&&!c.dnf&&!c.inPit&&!c.ps?Math.min(1,c.xg||0):0,mv=(v,rate)=>(v||0)+Math.max(-WDT*rate,Math.min(WDT*rate,tg-(v||0))),lv=v=>v<.3?0:v<.85?1:2;
 c.wfv=mv(c.wfv,8);c.wrv=mv(c.wrv,5)/* 2027: 직선↔코너 모드 전환 시간 단축 */;return(lv(c.wfv)<<13)|(lv(c.wrv)<<15)}
function drawAll(){const cv=$('#cv'),x=ctx,V=view();let t=performance.now();WDT=Math.min(.1,Math.max(0,(t-(R.wT0||t))/1000));R.wT0=t;
if(t-(R.miniT||0)>66){R.miniT=t;mini();mview()}
drawTrack(V);rubDraw(V);fxUpdate(V);PERF.rec('track',performance.now()-t);t=performance.now();
x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.lineJoin='round';_litQ.length=0;_litOpen=true;
const car=(d,off,col,pl,c,sc)=>{let p=pos(d),a=head(d),yaw=c?(c.vyaw??c.yaw??0)+c.spin:0;x.save();if(c&&c.inPit){const r=sWrap(d,TL),q=pitPt(d,off);x.translate(q[0],q[1]);a=q[2];p=q;yaw-=Math.atan((pitLn(r+4)-pitLn(r-4))/(8*GS))}else if(c&&c.wp)x.translate(c.wp[0],c.wp[1]);/* 사고 미끄러짐 중: 실제 월드 위치 (js/incident.js) */else{let bx=0,by=0;if(c&&c.wpB){const f=1-(R.t-c.wpB.t0)/.9;if(f>0){bx=c.wpB.dx*f;by=c.wpB.dy*f}else c.wpB=null}const vo=c?c.vo||0:0;x.translate(p[0]-Math.sin(a)*(off+vo)+bx,p[1]+Math.cos(a)*(off+vo)+by)}
const DB=sc?0:(c?(c.dm|0)|wingBits(c):0);carShadow(x,a+yaw,DB);
x.rotate(a+yaw);
if(c&&c.dirty>.05&&c.dirty>c.slip){/* 더티 에어만 차 뒤에 주황빛. 슬립스트림은 drawWake */const col='255,150,70',al=.05+.3*c.dirty;x.save();x.scale(CARSZ,CARSZ);x.translate(-24,0);x.scale(1,.38);const gr=x.createRadialGradient(0,0,0,0,0,26);gr.addColorStop(0,`rgba(${col},${al})`);gr.addColorStop(.5,`rgba(${col},${al*.45})`);gr.addColorStop(1,`rgba(${col},0)`);x.fillStyle=gr;x.beginPath();x.arc(0,0,26,0,7);x.fill();x.restore()}
x.scale(1.25*CARSZ,1.25*CARSZ);const st=c?c.steer||0:carSteer(d,c);if(sc){safetyCar(x,st);x.restore();return p}/* 세이프티카: 슈퍼카 (js/meta.js) */
if(c&&c.xm&&!c.ot){x.save();x.globalAlpha=.55*c.xg;x.strokeStyle='#7dffb0';x.lineWidth=1.2;x.lineCap='round';for(const y of[-6.5,6.5]){x.beginPath();x.moveTo(11,y);x.lineTo(-22,y);x.stroke()}x.restore()}
if(c&&c.ot){const t=performance.now()/1000;x.save();x.globalCompositeOperation='lighter';x.lineCap='round';
const g=x.createLinearGradient(-48,0,-8,0);g.addColorStop(0,'rgba(0,170,255,0)');g.addColorStop(1,'rgba(90,225,255,.24)');x.strokeStyle=g;
for(const y of[-3.5,3.5]){x.lineWidth=1.6;x.beginPath();x.moveTo(-9,y);x.lineTo(-34,y);x.stroke()}
x.strokeStyle='rgba(210,250,255,.22)';x.lineWidth=.6;x.beginPath();x.moveTo(-9,0);for(let i=1;i<=5;i++)x.lineTo(-9-i*6,Math.sin(t*45+i*2.3)*4);x.stroke();
const a=.1+.03*Math.sin(t*18),q=x.createRadialGradient(0,0,4,0,0,18);q.addColorStop(0,`rgba(60,200,255,${a})`);q.addColorStop(1,'rgba(60,200,255,0)');x.fillStyle=q;x.beginPath();x.arc(0,0,18,0,7);x.fill();x.restore()}
if(c)batFx(x,c);/* 배터리 이펙트 (충전·부족·방전) */
paintFast(x,carLiv(c,col),c&&c.num,DB);drawCarWheels(x,st,c);tailLight(x,c);if(pl)pickBox(x);x.restore();return p};
const o=order();const CL=[...R.cars].filter(c=>!DRV.solo&&!gone(c)&&(!c.dnf||(c.ix&&c.ix.st!=='gone'))).sort((a,b)=>a.d-b.d),onB=c=>BR.some(B=>(((c.d-B.a)%TL)+TL)%TL<=B.b-B.a),dc=c=>{const p=car(c.d,c.off,c.team.color,c.pl,c);
};/* 차를 따라다니던 타이어 종류·수명 동그라미는 삭제 — 타이밍 타워(타이어 아이콘)와 차량 데이터(남은 수명)에 같은 정보가 있음 */
brDentDraw(x);const wk=wakes(CL);wk(c=>!onB(c));CL.filter(c=>!onB(c)).forEach(dc);CL.filter(c=>!onB(c)).forEach(c=>sprayDraw(x,c));if(R.bg.brs)R.bg.brs.forEach(b=>x.drawImage(b.cv,b.x,b.y,b.w,b.h));wk(onB);CL.filter(onB).forEach(dc);CL.filter(onB).forEach(c=>sprayDraw(x,c));
fxDraw(x);/* 고무 파편 · 휠락 연기 · 웅덩이 물보라 (js/fx2.js) */
drawPit(x);
if(R.flag==2&&!R.done&&R.scPh!=='lead')car(R.scPh==='in'?R.scD:o[0].d+75,R.scOff||0,'#ffd400',false,null,true);
incDraw(x,V);drvDraw(x);marshDraw(x,V);/* 마셜·신호등·옐로 구역·체커기 (js/marshal.js) */
crowdDraw(x,V);/* 관중 (아래 '관중 움직임') */
lampGlow(x,V);/* 흐린 날·비 오는 날 경기장 가로등 빛 (js/fx2.js) */
nightDraw(x,V);/* 야간 서킷: 어둠은 #cv, 조명은 #cvL (js/night.js) */
litFlush();/* 조명·깃발 라벨을 맨 위 층에 그린다 */
PERF.rec('car',performance.now()-t);t=performance.now();drawUI(V);PERF.rec('ui',performance.now()-t)}
/* ---------- start lights ---------- */
function startLights(x,cv){const k=R.dpr||1,u=Math.max(.6,Math.min(1.2,cv.width/k/1100))*k,out=R.cd<=0,n=out?0:Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd))),Y=cv.height*.17;
x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=out?Math.max(0,1-(R.t-.9)/.7):1;
x.lineWidth=5*u;x.strokeStyle='rgba(8,10,16,.85)';x.lineJoin='round';
x.font='bold '+(24*u)+'px sans-serif';x.textAlign='center';x.fillStyle=out?'#4cc38a':'#c9d2e6';{const m=out?'LIGHTS OUT — GO!':(n<5?'GET READY':'HOLD…'),f=x.fillStyle;x.strokeText(m,cv.width/2,Y);x.fillStyle=f;x.fillText(m,cv.width/2,Y)}x.restore()}
/* ---------- driver stats ---------- */
/* ---------- 능력치 정의 (여기 한 곳) ----------
   STATS 한 줄 = [키, 이름, 묶음, 설명, 영향을 주는 곳]. 마우스를 올리면 설명이 뜬다 (title → js/tips.js 가 말풍선으로 보여 줌).
   DST = [[키,이름],…] 은 예전 코드 호환용(묶음 순서). 능력치를 늘리거나 설명을 고칠 때는 이 표와 js/talent.js 의 TLT.ST 만 맞추면 된다.
   침착함(cmp)은 2026-12-17 에 추가: 예전에는 일관성(con)이 '랩타임 편차'와 '압박 속 실수'를 둘 다 맡았고, 이제 실수는 cmp, 편차는 con 이 맡는다. */
const STAT_GROUPS=['주행','레이스 운영','멘탈','관리·적응'];
const STAT_GTIP={'주행':'차의 한계를 끌어내는 기본 주행 실력','레이스 운영':'다른 차와 겨루는 레이스 기술','멘탈':'압박과 반복 속에서 흔들리지 않는 정신력','관리·적응':'타이어·배터리·날씨 같은 자원과 환경을 다루는 능력'};
const STATS=[
 ['pace','속도','주행','한 랩을 얼마나 빠르게 달리는지. 기록 전반을 좌우하는 가장 중요한 능력입니다.','랩타임 · 예선 · 그리드 · 몸값'],
 ['cor','코너링','주행','코너를 빠르고 정확하게 도는 능력. 높을수록 코너 속도가 오르고 레이싱 라인을 정확히 따라가며 가속 페달을 빨리 밟습니다.','코너 속도 · 레이싱 라인 · 가속 반응 · 코너 접촉 · 예선'],
 ['brk','브레이킹','주행','늦게, 안정적으로 제동하는 능력. 높을수록 제동 지점이 늦어지고 휠락과 무리한 다이브 접촉이 줄어듭니다.','제동 거리 · 휠락 · 브레이킹 존 사고 · 예선'],
 ['ovt','추월','레이스 운영','앞차를 따라잡아 안전하게 추월하는 능력. 추월 시도와 성공률, 자동 모드의 오버테이크 판단에 영향을 줍니다.','추월 성공률 · 코너 우선권 다툼 · 오버테이크 판단'],
 ['def','수비','레이스 운영','뒤차를 막는 능력. 높을수록 방어 라인을 잘 고르고 추월을 쉽게 허용하지 않습니다.','추월 허용률 · 코너 방어 라인 · 우선권 다툼'],
 ['rea','반응속도','레이스 운영','레이스 중 상황이 생겼을 때 대응하는 속도. 높을수록 빈틈을 빨리 파고들고, 뒤차의 움직임에 빨리 방어하며, 스핀 때 자세를 빨리 잡습니다.','추월 판단 · 급제동 추월 · 방어 · 스핀 수습'],
 ['st','출발 반응','레이스 운영','출발 신호에 맞춰 튀어나가는 반응 속도. 출발 직후의 가속 차이를 만듭니다.','스타트'],
 ['cmp','침착함','멘탈','압박 속에서도 실수하지 않는 능력. 뒤차가 바짝 붙거나 막판이거나 SC 재출발 직후일수록 실수가 늘어나는데, 침착함이 높으면 덜 흔들립니다.','스핀 · 방어·진로 실수 · 접촉 · 예선 실수 위험'],
 ['con','일관성','멘탈','랩마다 같은 속도로 달리는 능력. 랩타임 편차와 주행 라인의 흔들림이 줄어듭니다 (실수 방지는 침착함 몫).','랩타임 편차 · 라인 안정 · 예선 기록 편차 · 에너지 판단'],
 ['tm','타이어 관리','관리·적응','타이어를 아껴 쓰는 능력. 높을수록 마모가 느려 스틴트를 길게 가져갈 수 있고 스핀 위험도 줄어듭니다.','타이어 마모 · 피트 타이밍 · 스핀 위험'],
 ['ene','에너지 관리','관리·적응','배터리 전개·회수를 판단하는 능력. 자동 모드의 부스트·충전·마지막 랩 올인 타이밍과, 같은 에너지로 얻는 가속 효율에 영향을 줍니다.','배터리 판단 · 오버테이크 · 가속 효율'],
 ['wet','웨트 주행','관리·적응','젖은 노면에서 그립을 끌어내는 능력. 비 오는 날 타이어 그립 손실과 우천 실수, 우천 예선 기록에 영향을 줍니다.','우천 그립 · 우천 실수 · 우천 예선']
];
const DST=STATS.map(x=>[x[0],x[1]]);
const statTip=k=>{const x=STATS.find(y=>y[0]==k);return x?x[1]+' — '+x[3]+'\n▸ 영향: '+x[4]:''};
const statAttr=k=>{const t=statTip(k);return t?' title="'+t.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')+'"':''};
/* 묶음별 머리글 + 줄. fn([키,이름]) 이 한 줄의 HTML 을 돌려준다 */
const STICO={pace:'🚀',cor:'↩️',brk:'🛑',ovt:'⚔️',def:'🛡️',st:'🚦',rea:'⚡',cmp:'🧘',con:'🎯',tm:'🛞',ene:'🔋',wet:'🌧️'},STGICO={'주행':'🏎️','레이스 운영':'🏁','멘탈':'🧠','관리·적응':'🧰'};
const stIco=k=>`<i class="tl-ic">${STICO[k]||'•'}</i>`;
const statGrouped=fn=>STAT_GROUPS.map(g=>`<div class="sgh" title="${g} — ${STAT_GTIP[g]}"><i class="tl-ic">${STGICO[g]||''}</i>${g}</div>`+STATS.filter(x=>x[2]==g).map(x=>fn([x[0],stIco(x[0])+x[1]])).join('')).join('');
const sub=d=>'제동 '+(d.brk??'-')+' · 코너 '+(d.cor??'-')+' · 추월 '+(d.ovt??'-')+' · 수비 '+(d.def??'-')+' · 웨트 '+(d.wet??'-')+' · 출발 '+(d.st??'-')+' · 침착 '+(d.cmp??cmpOf(d))+' · 일관 '+(d.con??'-')+' · 에너지 '+(d.ene??eneOf(d));
function statPanel(d,i){if(d.ene==null)d.ene=eneOf(d);return`<div style="margin:4px 0 10px"><h3>세부 능력치</h3>${statGrouped(([k,n])=>{const v=d[k]??50,c=25+Math.round(v/2);return`<div class="pr"${statAttr(k)}><b>${n}</b><span class="bar"><i style="width:${v}%;background:${rateCol(v)}"></i></span><span>${rateTag(v)}</span><button ${ME().money<c||v>=99?'disabled':''} onclick="trainStat(${i},'${k}')">+2 · ${c}💰</button></div>`})}</div>`}
function trainStat(i,k){const m=ME(),d=m.drivers[i];if(d.ene==null)d.ene=eneOf(d);const c=25+Math.round((d[k]??50)/2);if(m.money<c)return;m.money-=c;d[k]=Math.min(99,(d[k]??50)+2);window.dOpen=i;save();viewDrivers()}
/* ---------- grid intro & podium ---------- */
function introStart(){R.intro={t:0,k:0,t0:performance.now()};introShow()}
/* 스타팅 그리드 소개: 실제 그리드처럼 홀수 순위(폴 쪽)는 왼쪽, 짝수 순위는 오른쪽으로 반 칸 내려 엇갈리게. 카드마다 팀 색 · 차량(리버리) · 이름 · 팀 · 번호 */
/* 그리드 카드 배경: 팀 리버리(본체색 b · 패턴색 p · 포인트색 a · 패턴 종류)로 팀마다 다른 느낌을 낸다 */
const _igBg=new Map();
function igMix(a,b,t){const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16),f=(s)=>Math.round(((A>>s)&255)*(1-t)+((B>>s)&255)*t);return'#'+[16,8,0].map(f).map(v=>v.toString(16).padStart(2,'0')).join('')}
function igLiv(c){const L=livOf(c,c.team.color)||{},H=h=>/^#[0-9a-f]{6}$/i.test(h||'')?h:null,b=H(L.b)||c.team.color,p=H(L.p)||b,a=H(L.a)||p,pt=L.pat|0,key=[pt,b,p,a].join('|');
 let u=_igBg.get(key);
 if(!u){u='';try{const W=760,Hh=128,cv=document.createElement('canvas');cv.width=W;cv.height=Hh;const x=cv.getContext('2d');const bg=x.createLinearGradient(0,0,W,Hh*.9);bg.addColorStop(0,igMix(b,'#ffffff',.3));bg.addColorStop(.45,b);bg.addColorStop(1,igMix(b,'#000000',.48));x.fillStyle=bg;x.fillRect(0,0,W,Hh);
  /* 차체와 같은 패턴 함수 · 앞(+x)이 카드 오른쪽 (차 그림이 있는 쪽) */
  x.save();x.translate(W/2,Hh/2);x.scale(W/18,Hh/9);livPatDraw(x,{pat:pt,p,a});x.restore();
  /* 왼쪽(글자 쪽)은 바탕색을 덮어 읽기 쉽게, 오른쪽으로 갈수록 패턴이 또렷하게 */
  const g=x.createLinearGradient(0,0,W,0);g.addColorStop(0,'rgba(0,0,0,.82)');g.addColorStop(.26,'rgba(0,0,0,.66)');g.addColorStop(.5,'rgba(0,0,0,.3)');g.addColorStop(.68,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,Hh);
  /* 무늬 색(p)도 오른쪽으로 갈수록 밝게 번지는 그라데이션 + 대각선 광택 */
  const pg=x.createLinearGradient(W*.35,0,W,Hh);pg.addColorStop(0,igMix(p,'#ffffff',.55)+'00');pg.addColorStop(1,igMix(p,'#ffffff',.55)+'55');x.fillStyle=pg;x.fillRect(0,0,W,Hh);
  const sh=x.createLinearGradient(0,0,W*.8,Hh*1.6);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(.42,'rgba(255,255,255,.22)');sh.addColorStop(.52,'rgba(255,255,255,0)');x.fillStyle=sh;x.fillRect(0,0,W,Hh);
  const ed=x.createLinearGradient(0,0,W,0);ed.addColorStop(0,'rgba(0,0,0,0)');ed.addColorStop(1,'rgba(0,0,0,.32)');x.fillStyle=ed;x.fillRect(0,0,W,Hh);
  const v=x.createLinearGradient(0,0,0,Hh);v.addColorStop(0,'rgba(255,255,255,.14)');v.addColorStop(.5,'rgba(255,255,255,0)');v.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=v;x.fillRect(0,0,W,Hh);
  u=cv.toDataURL('image/png')}catch(e){console.error(e)}
  if(_igBg.size>80)_igBg.clear();_igBg.set(key,u)}
 const base=u?`url(${u}) center/100% 100% no-repeat, ${b}`:`linear-gradient(100deg,${b} 0%,${b} 58%,color-mix(in srgb,${b} 80%,#000) 100%)`,
 n=parseInt(b.slice(1),16),lt=(((n>>16)&255)*299+((n>>8)&255)*587+(n&255)*114)/1000>150;let lg='none';try{if(typeof brTeamUrl=='function')lg=`url('${new URL(brTeamUrl(c.team),document.baseURI).href}')`}catch(e){}return{base,ov:'none',lt,b,lg}}
/* 차량 리버리 + 그 차 선수의 고유 헬멧(탑뷰용). 차 하나당 한 번만 만든다 */
function carLiv(c,col){const L=livOf(c,col);if(!c||!c.drv||typeof brHelmOf!='function')return L;if(c._lvS!==L){c._lvS=L;try{{const hm=brHelmOf(c.drv);c._lvH={...L,hm,hk:JSON.stringify(hm)}}}catch(e){c._lvH=L}}return c._lvH}
function introShow(){const o=order(),T=TK?.(),dark=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return false;const n=parseInt(m[1],16);return(((n>>16)&255)*299+((n>>8)&255)*587+(n&255)*114)/1000>150},
 card=(c,i)=>{const full=String(c.drv.name||'').trim(),kor=c.drv.nat=='KOR'&&full.length>=2&&!/\s/.test(full),nm=full.split(/\s+/);
   /* 한국 선수는 '성 이름'(띄어쓰기), 그 밖에는 윗줄 이름 · 아랫줄 성 */
   let last=nm.length>1?nm.pop():nm[0],first=nm.length&&full.includes(' ')?nm.join(' '):'';if(kor){last=full.charAt(0)+' '+full.slice(1);first=''}
   const sp=(typeof tiTitleOf=='function'?tiTitleOf(c.team):'')||'',tn=typeof tShort=='function'?tShort(c.team):c.team.name,tEsc=v=>String(v==null?'':v).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  const g=igLiv(c);return`<div class="igk pend${c.pl?' me':''}" data-i="${i}" style="--tc:${c.team.color}"><span class="igp">${i+1}</span><div class="igcd${g.lt?' lt':''}" style="background:${g.base};--ov:${g.ov};--lg:${g.lg}"><div class="igtx"><small>${first||'&nbsp;'}</small><b>${last}</b></div><span class="igtm" title="${tEsc(c.team.name)}"><small>${sp?tEsc(sp):'&nbsp;'}</small><b>${tEsc(tn)}</b></span><span class="ign">#${c.num}</span><div class="igcv"><canvas width="396" height="150" data-ci="${i}"></canvas></div></div></div>`},
 L=o.filter((c,i)=>i%2==0).map(c=>card(c,o.indexOf(c))).join(''),Rt=o.filter((c,i)=>i%2==1).map(c=>card(c,o.indexOf(c))).join('');
 let e=$('#intro');if(!e){e=document.createElement('div');e.id='intro';document.body.appendChild(e)}
 e.innerHTML=`<div class="ip ig"><div class="iph"><b>STARTING GRID</b><span class="mut">${T&&T.n?T.n+' · ':''}폴 포지션 ${o[0].code}</span><span style="flex:1"></span><button onclick="introEnd()">건너뛰기 ⏭</button></div><div class="igb"><div class="igl">${L}</div><div class="igr">${Rt}</div></div></div>`;
 e.querySelectorAll('canvas[data-ci]').forEach(cv=>{const c=o[+cv.dataset.ci],x=cv.getContext('2d');if(!c)return;try{x.translate(cv.width/2,cv.height/2);x.scale(10.2,10.2);paintFast(x,carLiv(c,c.team.color),c.num,0);drawCarWheels(x,0,null)}catch(err){console.error(err)}});
 igPlace()}
/* 중계식 소개: 맨 뒤 줄부터 두 대씩 트랙 화면 가운데에 크게 보여준 뒤 자기 그리드 칸으로 날아가 앉는다. 폴 포지션은 더 길게.
   시간은 실제 시간(레이스 배속과 무관)으로 잰다 */
/* 한 줄(2대): 나타남 IG_POP → 확대 상태로 머묾(IG_HOLD / 폴이 있는 앞줄은 IG_HOLDP) → 칸으로 이동 IG_FLY (초) */
const IG_T0=.7,IG_POP=.22,IG_FLY=.55,IG_HOLD=1.2,IG_HOLDP=2.1,IG_SLOT=IG_POP+IG_HOLD+IG_FLY,IG_POLE=IG_POP+IG_HOLDP+IG_FLY,IG_TAIL=.9;
function igSched(n){const T=[];let t=IG_T0;for(let j=0;j<n;j++){T.push(t);t+=(j==n-1)?IG_POLE:IG_SLOT}return{T,end:t+IG_TAIL}}
/* 순위표·헤더·조작판에 가리지 않는 트랙 영역 */
function igArea(){const W=innerWidth,H=innerHeight,hd=$('#hd'),lf=$('#left'),ct=$('#ctl');let l=8,r=W-8,t=(hd?hd.getBoundingClientRect().bottom:48)+6,b=H-8;
 if(lf&&lf.offsetWidth){const x=lf.getBoundingClientRect().right+8;if(r-x>=520)l=x}
 if(ct&&ct.offsetHeight){const y=ct.getBoundingClientRect().top-8;if(y-t>=420)b=y}
 return{l,r,t,b,w:r-l,h:b-t}}
function igPlace(){const e=$('#intro');if(!e)return;const A=igArea(),n=e.querySelectorAll('.igk').length,key=[A.l,A.r,A.t,A.b,n].map(Math.round).join();if(e.dataset.k==key)return;e.dataset.k=key;
 const rows=Math.ceil(n/2),w=Math.min(720,A.w),ip=e.firstElementChild,ch=Math.max(22,Math.min(46,Math.floor((A.h-84)/(rows+.5))-5));
 e.style.setProperty('--ch',ch+'px');e.classList.toggle('tiny',ch<34);e.style.width=w+'px';e.style.left=(A.l+(A.w-w)/2)+'px';
 e.style.top=(A.t+Math.max(0,(A.h-ip.offsetHeight)/2))+'px'}
addEventListener('resize',()=>igPlace());
/* ids = 같은 줄의 순위 index (왼쪽 칸 먼저) */
function igReveal(ids,pole){const e=$('#intro');if(!e)return;const bx=e.querySelector('.igb'),els=ids.map(i=>e.querySelector('.igk[data-i="'+i+'"]')).filter(Boolean);if(!bx||!els.length)return;
 els.forEach(el=>{el.classList.remove('pend');el.classList.add('act');if(pole)el.classList.add('pole')});bx.classList.add('focus');
 const A=igArea(),R0=els.map(el=>el.getBoundingClientRect()),cw=R0[0].width,chh=R0[0].height,two=els.length>1,side=two&&A.w>=560,
  sc=Math.max(1,Math.min(1.5,side?(A.w*.97-16)/(2*cw):A.w*.94/cw,A.h*(two&&!side?.22:.4)/chh)),cx=A.l+A.w/2,cy=A.t+A.h/2,
  dur=(pole?IG_POLE:IG_SLOT)*1000;
 els.forEach((el,k)=>{const r=R0[k],d=two?(k?1:-1):0,
   tx=cx+(side?d*(cw*sc+16)/2:0),ty=cy+(side?d*chh*sc*.22:d*(chh*sc+10)/2),
   dx=tx-(r.left+r.width/2),dy=ty-(r.top+r.height/2),big='translate('+dx+'px,'+dy+'px) scale('+sc+')';
  if(!el.animate){el.classList.remove('act','pole');bx.classList.remove('focus');return}
  const an=el.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sc*.7+')',opacity:0,offset:0},{transform:big,opacity:1,offset:IG_POP/(dur/1000),easing:'ease-out'},{transform:big,opacity:1,offset:1-IG_FLY/(dur/1000),easing:'cubic-bezier(.3,0,.2,1)'},{transform:'translate(0,0) scale(1)',opacity:1,offset:1}],{duration:dur,fill:'forwards'});
  an.onfinish=()=>{el.classList.remove('act','pole');an.cancel();if(!e.querySelector('.igk.act'))bx.classList.remove('focus')};an.oncancel=()=>el.classList.remove('act','pole')})}
function introStep(dt){const I=R.intro;if(!I.sc){const n=order().length;I.n=n;I.rows=Math.ceil(n/2);I.sc=igSched(I.rows)}
 const el=(performance.now()-I.t0)/1000;I.t=el;igPlace();
 while(I.k<I.rows&&el>=I.sc.T[I.k]){const row=I.rows-1-I.k;igReveal([row*2,row*2+1].filter(i=>i<I.n),row==0);I.k++}
 if(el>=I.sc.end)introEnd()}
function introEnd(){const I=R&&R.intro;if(!I)return;R.intro=null;const e=$('#intro');if(e)e.remove()}
function closePod(){const e=$('#pod');if(e)e.remove();results()}
function podium(){if(!R||!R.done||$('#pod')||!document.body.classList.contains('rc'))return;const f=R.fin.slice(0,3);if(!f.length)return;
const T=TK(),mine=R.fin.map((c,i)=>c.pl?i+1:0).filter(Boolean),fl=R.cars.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0],
blk=(c,pl,h)=>c?`<div class="pb p${pl}" style="--h:${h}px">${pl==1?'<div style="font-size:30px">🏆</div>':''}<canvas width="96" height="54" data-t="${R.cars.indexOf(c)}"></canvas><div class="pn1"><span class="dot" style="background:${c.team.color}"></span>${c.code}${c.pl?' ★':''}</div><div class="pn2">${c.drv.name}</div><div class="pn3">${tDisp(c.team)}</div><div class="step">${pl}</div></div>`:'',
msg=mine.length?(mine[0]<=3?'🎉 내 드라이버가 포디움에 올랐습니다!':'내 팀 최고 순위: '+mine[0]+'위'):'내 차량은 완주하지 못했습니다.';
const el=document.createElement('div');el.id='pod';
el.innerHTML=`<canvas id="conf"></canvas><div class="pbox"><h2>🏆 R${G.race+1} ${T.n} 시상식</h2><div class="pods">${blk(f[1],2,110)}${blk(f[0],1,150)}${blk(f[2],3,80)}</div><p>${msg}${fl?`<br><span class="mut">⏱ 패스티스트 랩 ${fl.code} ${ft(fl.best)}</span>`:''}</p><div class="cp" style="justify-content:center"><button class="big" onclick="closePod()">결과 보기</button></div></div>`;
if(typeof cmClose=='function')cmClose();document.body.appendChild(el);el.querySelectorAll('canvas[data-t]').forEach(cv=>{const c=R.cars[+cv.dataset.t];drawLiv(cv,carLiv(c),4.3,c.num)});
const cf=el.querySelector('#conf'),g=cf.getContext('2d');cf.width=innerWidth;cf.height=innerHeight;const cols=f.map(c=>c.team.color).concat(['#ffd34a','#fff','#4aa3ff']),P=Array.from({length:170},()=>({x:Math.random()*cf.width,y:-Math.random()*cf.height,vx:rnd(-30,30),vy:rnd(70,200),r:rnd(3,7),c:pick(cols),a:Math.random()*6,va:rnd(-6,6)}));let last=performance.now();
(function tick(n){if(!el.isConnected)return;const dt=Math.min(.05,(n-last)/1000);last=n;g.clearRect(0,0,cf.width,cf.height);P.forEach(p=>{p.x+=p.vx*dt+Math.sin(p.a)*20*dt;p.y+=p.vy*dt;p.a+=p.va*dt;if(p.y>cf.height+10){p.y=-10;p.x=Math.random()*cf.width}g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;g.fillRect(-p.r,-p.r/2,p.r*2,p.r);g.restore()});requestAnimationFrame(tick)})(last)}
