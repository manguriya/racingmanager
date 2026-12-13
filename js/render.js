/* ---------- scenery ---------- */
const head=s=>{const p=pos(s-8),q=pos(s+8);return Math.atan2(q[1]-p[1],q[0]-p[0])};
const pt=(s,off)=>{const p=pos(s),a=head(s);return[p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off,a]};
/* 팀별 피트 박스(바닥·갠트리·타이어 랙·차고 건물). 좌표: x = 진행 방향, y = 트랙 중심에서의 거리(차는 y=92) */
function pitBay(x,t,s,sd=1){const p=pt(s,0);if(sd<0)p[2]+=Math.PI;const W=PS-4,h=W/2,c=t.color,R_=(a,b,w,hh,col)=>{x.fillStyle=col;x.fillRect(a,b,w,hh)},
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
 /* 오버헤드 갠트리(호스 거치대)와 신호등 */
 for(const a of[-h+4,h-4]){R_(a-.8,85,1.6,24,'#2b2f38');R_(a-.3,85,.6,24,c);D(a,85,2.2,'#15171c');D(a,85,1.1,'#ff4438')}
 /* 타이어 랙 */
 for(const a of[-h+7,h-19])for(let k=0;k<3;k++){R_(a+k*4,103,3.6,5.5,'#e8892f');D(a+k*4+1.8,105.7,1.3,'#1a1a1a')}
 /* 차고 건물: 팀 색 처마 · 유리 지붕 · 팀 이름 띠 · 뒤쪽 통로 */
 R_(-h-2,109,PS,36,'#c9ccd1');R_(-h,109,W,3,c);R_(-h+1,112,W-2,21,'#2d3544');
 for(let k=0;k<4;k++)for(let j=0;j<2;j++)R_(-h+3+k*(W-6)/4,114+j*9.5,(W-6)/4-1.4,8,(k+j)%2?'#53607a':'#46526a');
 R_(-h+1,133,W-2,9,c);txt(nm,137.7,7.5,'#fff');R_(-h-2,109,1.6,36,'#eee8da');
 x.restore()}
/* ---------- 레코드라인 러버 (노면의 어두운 주행선) ----------
   여러 폭의 옅은 선을 겹쳐 가운데가 진하고 가장자리가 번지는 그라데이션을 만들고,
   제동 구간·코너는 단계별로 덧칠해 서서히 진해지게 한다. k 는 전체 세기, [a,b] 를 생략하면 한 바퀴 전체.
   바닥 이미지(bake)·다리 데크·고무 층(rubber.js)이 함께 쓴다. */
const RLC={half:33,col:'14,13,15',
 base:[[44,.022],[37,.026],[30,.03],[24,.034],[18,.038],[12,.036],[6,.024]],/* [폭, 진하기] */
 start:[[22,.015],[16,.02],[10,.024],[5,.018]],/* 출발 때: 레코드라인에만 좁고 옅게 */
 heat:[.1,.18,.26,.34,.42,.5,.58,.66],hw:24};
function raceLine(x,k=1,a,b,lite){const full=a==null,N=Math.ceil(TL*GS/5),u=TL/N,
 r=[...Array(N)].map((_,i)=>RL(i*u,.9)),at=(arr,s)=>{const f=((s/u)%N+N)%N,i=f|0,t=f-i;return arr[i]*(1-t)+arr[(i+1)%N]*t};
 /* heat: 지금 곡률과 앞쪽(제동 구간) 곡률을 섞은 뒤 부드럽게 만든 값 */
 let h=r.map((_,i)=>Math.max(Math.abs(ks(i*u)),.85*Math.abs(ks(i*u+45/GS)),.65*Math.abs(ks(i*u+95/GS))));
 for(let n=0;n<3;n++)h=h.map((_,i)=>{let v=0;for(let j=-6;j<=6;j++)v+=h[(i+j+N)%N];return v/13});
 const path=(s0,s1,off,w,al)=>{const lim=RLC.half-w/2;x.beginPath();for(let s=s0,first=true;;s+=u){const v=Math.min(s,s1),p=pt(v,Math.max(-lim,Math.min(lim,at(r,v)+off(v))));first?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1]);first=false;if(v==s1)break}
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
function marbleList(){const rn=seeded(5531),out=[];for(let s=0;s<TL;s+=2/GS){const c=ks(s),q=Math.abs(c);
 /* 곡률에 따라 밀도가 부드럽게 변한다: 코너 중심은 빽빽, 가장자리(진입·탈출)로 갈수록 성기게 → 경계선 없이 사라짐 */
 const z=Math.max(0,Math.min(1,(q-.05)/.55)),dens=z*z*(3-2*z);if(dens<.02)continue;
 for(let n=0;n<3;n++){if(rn()>dens)continue;const dist=19+rn()*rn()*26,off=RL(s,.9)+(c>0?-1:1)*dist;if(Math.abs(off)>32)continue;
  /* 주행선에서 멀수록, 밀도가 낮을수록 더 옅고 작게 */
  const fall=Math.max(0,1-(dist-19)/34),al=(.25+rn()*.5)*(.35+.65*dens)*(.4+.6*fall),p=pt(s+rn()*3,off);out.push([p[0],p[1],(.6+rn()*1.3)*(.7+.3*dens),(.5+rn()*1)*(.7+.3*dens),al])}}
 for(let i=out.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
/* 피트 월 부스: 트랙과 피트 레인 사이 담장 위, 각 팀 차고 앞. 지붕(팀 색)·모니터·앉은 사람(감독·엔지니어) */
function pitWallStand(x,t,s,sd=1){const p=pt(s,46.5*sd);if(sd<0)p[2]+=Math.PI;const w=PS/GS-6;x.save();x.translate(p[0],p[1]);x.rotate(p[2]);
 const R_=(a,b,ww,h,col)=>{x.fillStyle=col;x.fillRect(a,b,ww,h)};
 R_(-w/2+1,-5,w,13,'rgba(0,0,0,.3)');R_(-w/2,-7,w,13,t.me?'#f4f6fa':'#2a3140');R_(-w/2,-7,w,3,t.color);
 for(let i=0;i<3;i++){const a=-w/2+2.5+i*(w-5)/3;R_(a,-3,(w-5)/3-1.5,3,'#10151f');R_(a+.7,-2.4,(w-5)/3-2.9,1.6,'#6fd3ff');
  x.fillStyle=t.color;x.beginPath();x.arc(a+(w-5)/6-.7,3,2.1,0,7);x.fill()}
 x.restore()}
/* 관중: 피트 크루(meta.js man)와 비슷한 크기의 사람. 어깨(타원)+머리+머리카락, 트랙을 바라보는 방향. 위치별 고정 해시라 다시 구워도 같은 모습 */
const CROWD_SHIRT=['#e5604d','#f5d142','#4a90d9','#f2f2f2','#2f3640','#f28a1f','#35b36b','#9b59d0','#e873a5','#4cc9d9'],CROWD_SKIN=['#f2c9a0','#e0a878','#c68a5c','#8d5a3a','#5e3b25','#f6d5b8'],CROWD_HAIR=['#1e1a17','#3b2a1c','#6b4423','#c9a54a','#8a8a8a','#b5412b','#101010'];
function crowdH(v){let h=Math.floor(v*131.7)|0;h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489917);return(h^(h>>>16))>>>0}
function crowdMan(x,px,py,ang,h){const sz=.8+(h%7)*.02,sh=CROWD_SHIRT[(h>>>4)%CROWD_SHIRT.length],sk=CROWD_SKIN[(h>>>9)%CROWD_SKIN.length],hr=CROWD_HAIR[(h>>>12)%CROWD_HAIR.length];
 x.save();x.translate(px,py);x.rotate(ang);
 x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(.7,.9,2.7*sz,3.7*sz,0,0,7);x.fill();
 x.fillStyle=sh;x.beginPath();x.ellipse(0,0,2.7*sz,3.7*sz,0,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=.5;x.stroke();
 x.fillStyle=sk;x.beginPath();x.arc(0,0,2.1*sz,0,7);x.fill();
 x.fillStyle=hr;x.beginPath();x.arc(-.4*sz,0,1.75*sz,0,7);x.fill();
 x.restore()}
/* ---------- 관중 움직임 ----------
   바닥(bake)에는 가만히 서 있는 관중이 구워지고, 같은 사람 목록을 CROWD 에 보관한다.
   매 프레임 crowdDraw 가 차량 가까이의 사람만 골라(구간 버킷) 그 위에 다시 그린다: 차가 지나갈수록 몸을 키우며 흔들고 양손을 들고,
   일부(7명 중 1명)는 팀 색 깃발을 흔든다. 차가 멀어지면 서서히 가라앉는다. 레이스가 끝나면 결승선 근처 관중이 모두 환호. 세이브 변경 없음. */
const CW={bw:30/GS,reach:130,up:14,down:2.6};
let CROWD={list:[],bk:[],nB:1,act:[],fr:0,t:0};
const crowdNew=()=>({list:[],bk:[],nB:1,act:[],fr:0,t:0});
function crowdAdd(p,h,s){CROWD.list.push({x:p[0],y:p[1],a:p[2],h,s:((s%TL)+TL)%TL,e:0,w:0,f:0,on:false})}
function crowdIndex(){const C=CROWD;C.nB=Math.max(1,Math.ceil(TL/CW.bw));C.bk=Array.from({length:C.nB},()=>[]);for(const p of C.list)C.bk[Math.min(C.nB-1,Math.floor(p.s/CW.bw))].push(p)}
function crowdMan2(x,p,e,t,col){const h=p.h,sz=(.8+(h%7)*.02)*(1+.14*e),sh=CROWD_SHIRT[(h>>>4)%CROWD_SHIRT.length],sk=CROWD_SKIN[(h>>>9)%CROWD_SKIN.length],hr=CROWD_HAIR[(h>>>12)%CROWD_HAIR.length],ph=(h%628)/100,sw=Math.sin(t*(7+h%4)+ph);
 x.save();x.translate(p.x,p.y);x.rotate(p.a+sw*.2*e);
 x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.ellipse(.7,.9,2.7*sz,3.7*sz,0,0,7);x.fill();
 x.fillStyle=sh;x.beginPath();x.ellipse(0,0,2.7*sz,3.7*sz,0,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=.5;x.stroke();
 x.fillStyle=sk;x.beginPath();x.arc(0,0,2.1*sz,0,7);x.fill();
 x.fillStyle=hr;x.beginPath();x.arc(-.4*sz,0,1.75*sz,0,7);x.fill();
 /* 두 손: 위로 든 팔이 위에서 보면 어깨 바깥·앞쪽으로 뻗어 흔들린다 */
 x.lineCap='round';
 for(const sd of[-1,1]){const w=Math.sin(t*(9+h%3)+ph+(sd>0?0:1.9)),hx=(1.2+1.6*w)*e*sz,hy=sd*(3.5+1.7*e)*sz;
  x.strokeStyle=sh;x.lineWidth=1.3*sz;x.beginPath();x.moveTo(0,sd*3*sz);x.lineTo(hx,hy);x.stroke();
  x.fillStyle=sk;x.beginPath();x.arc(hx,hy,.95*sz,0,7);x.fill();
  if(col&&sd>0){const fw=Math.sin(t*14+ph)*1.4;x.strokeStyle='#3a2a1a';x.lineWidth=.6;x.beginPath();x.moveTo(hx,hy);x.lineTo(hx+.5,hy+4.5);x.stroke();
   x.fillStyle=col;x.beginPath();x.moveTo(hx+.5,hy+4.5);x.lineTo(hx+4.6+fw,hy+4.9);x.lineTo(hx+4.2-fw*.5,hy+7.4);x.lineTo(hx+.5,hy+7);x.closePath();x.fill()}}
 x.restore()}
function crowdDraw(x,V){
 const C=CROWD;if(!C||!C.list.length||!R||!R.cars)return;
 const T0=performance.now(),now=T0/1000,dt=Math.min(.06,Math.max(0,now-(C.t||now)));C.t=now;const fr=++C.fr;
 const cv=$('#cv'),vx=-V.ox/V.z,vy=-V.oy/V.z,vw=cv.width/V.z,vh=cv.height/V.z,mg=30,reachS=CW.reach/GS,nb=Math.ceil(reachS/CW.bw)+1;
 const src=[];for(const c of R.cars){if(c.dnf||gone(c))continue;src.push([c.d,1])}
 if(R.fin&&R.fin.length)src.push([0,.85,260/GS]);
 const touched=[];
 for(const[d,k,rs]of src){const r=rs||reachS,dd=((d%TL)+TL)%TL,b0=Math.floor(dd/CW.bw),n=Math.ceil(r/CW.bw)+1;
  for(let i=-n;i<=n;i++){const B=C.bk[((b0+i)%C.nB+C.nB)%C.nB];if(!B)continue;
   for(const p of B){const ds=Math.abs(sWrap(p.s-dd,TL));if(ds>r)continue;const g=1-ds/r,v=k*g*g*(3-2*g);
    if(p.f!==fr){p.f=fr;p.tg=0;touched.push(p)}if(v>p.tg)p.tg=v}}}
 for(const p of touched){if(!p.on){p.on=true;C.act.push(p)}}
 const keep=[];
 for(const p of C.act){const tg=p.f===fr?p.tg:0;p.e+=(tg-p.e)*Math.min(1,dt*(tg>p.e?CW.up:CW.down));
  if(p.e<.03&&tg===0){p.e=0;p.on=false;continue}keep.push(p);
  if(p.x<vx-mg||p.x>vx+vw+mg||p.y<vy-mg||p.y>vy+vh+mg)continue;
  const col=(p.h%7===0&&G&&G.teams&&G.teams.length)?G.teams[(p.h>>>3)%G.teams.length].color:null;
  crowdMan2(x,p,p.e,now,col)}
 C.act=keep;PERF.rec('crowd',performance.now()-T0)}
function bake(){const M=160,Z=Math.min(3,Math.sqrt(16e6/((BB.w+M*2)*(BB.h+M*2)))),cv=document.createElement('canvas');cv.width=(BB.w+M*2)*Z;cv.height=(BB.h+M*2)*Z;
const x=cv.getContext('2d');x.scale(Z,Z);x.translate(M-BB.x,M-BB.y);x.lineJoin='round';
x.fillStyle=TK().st?'#8a8d91':'#6f9a55';x.fillRect(BB.x-M,BB.y-M,cv.width/Z,cv.height/Z);
if(!TK().st)R.dec.forEach(d=>dot(d.x,d.y,d.r,d.c));
function dot(a,b,r,c){x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()}
const clear=(p,r)=>!TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<r*r);
function line(a,b,off,w,col){const trim=typeof off=='number'&&Math.abs(off)>30;let run=[];
const flush=()=>{if(run.length>(trim?5:1)){x.beginPath();run.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=col;x.stroke()}run=[]};
for(let s=a;;s+=3/GS){const v=Math.min(s,b),o=typeof off=='function'?off(v):off,p=pt(v,o);if(trim&&!clear(p,Math.abs(o)-2))flush();else run.push(p);if(v==b)break}flush()}
function box(s,off,w,hh,col){const p=pt(s,off);x.save();x.translate(p[0],p[1]);x.rotate(p[2]);x.fillStyle=col;x.fillRect(-w/2,-hh/2,w,hh);x.restore()}
const PL=pitG(),PSD=PL.side,pit=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-30/GS&&r<PL.z+30/GS};
line(0,TL,0,100,'#a9a58f');
const runs=(test,fn)=>{const n=Math.ceil(TL/4),u=TL/n,m=[...Array(n)].map((_,i)=>test(i*u)),w=m.map((_,i)=>{for(let k=-7;k<=7;k++)if(m[(i+k+n)%n])return true;return false}),z=Math.max(0,w.indexOf(false));
for(let i=0,a=-1;i<=n;i++){const on=i<n&&w[(z+i)%n];if(on&&a<0)a=i;if(!on&&a>=0){fn((z+a)*u,(z+i)*u);a=-1}}};
for(const sd of[-1,1])runs(s=>Math.abs(ks(s))>.3&&(ks(s)>0?-1:1)==sd&&!(pit(s)&&sd===PSD),(a,b)=>{line(a,b,sd*62,40,'#d3bd8c');line(a,b,sd*46,12,'#55585e');x.setLineDash([14,30]);line(a,b,sd*46,12,'#b8443a');x.setLineDash([]);line(a,b,sd*93,2,'#cfd3d8');
for(let s=a,i=0;s<=b;s+=8/GS,i++){const p=pt(s,sd*86);if(clear(p,80)){dot(p[0],p[1],4,'#222');dot(p[0],p[1],2.2,i%2?'#d8412f':'#eee')}}});
/* 안전 펜스(캐치 펜스): 도로에서 93. 마셜은 이 펜스 뒤, 신호 패널은 펜스 앞(js/marshal.js) */
for(const sd of[-1,1]){const a=PL.z+30/GS,b=TL+PL.a-30/GS;line(a,b,sd*93,5,'rgba(207,211,216,.22)');line(a,b,sd*93,1.6,'#aeb4bd');for(let s=a;s<=b;s+=12/GS){const p=pt(s,sd*93);if(clear(p,90))dot(p[0],p[1],1.5,'#3a3f48')}}
const lane=s=>pitLn(s,PL);
line(PL.a,PL.z,lane,27,'#e8e8e4');
line(0,TL,0,76,'#e8e8e4');line(0,TL,0,71,'#44474c');line(PL.a,PL.z,lane,23,'#44474c');
line(PL.z,TL+PL.a,34.5*PSD,3,'#fff');line(PL.a+75/GS,PL.z-75/GS,34.5*PSD,3,'#fff');line(0,TL,-34.5*PSD,3,'#fff');
raceLine(x,1,null,null,true);
for(const d of[-39,39])runs(s=>Math.abs(ks(s))>.22&&!(d*PSD>0&&pit(s)),(a,b)=>{line(a,b,d,7,'#f2f2f2');x.setLineDash([10,10]);line(a,b,d,7,'#d8412f');x.setLineDash([])});
for(let i=0;i<G.teams.length*2;i++){const s=-(Math.floor(i/2)*34+(i%2)*12+16)+13,o=i%2?-13:13;box(s,o,2,16,'#eee');box(s-6,o-8,12,1.5,'#eee');box(s-6,o+8,12,1.5,'#eee')}
line(PL.c-PH-46/GS,PL.c+PH+46/GS,92*PSD,28,'#8d8f8a');
line(PL.a+75/GS,PL.z-75/GS,49*PSD,4,'#cfd3d8');
G.teams.forEach((t,i)=>pitWallStand(x,t,PL.c+(i-(G.teams.length-1)/2)*PS/GS,PSD));
G.teams.forEach((t,i)=>pitBay(x,t,PL.c+(i-(G.teams.length-1)/2)*PS/GS,PSD));
 /* 관중석 (standList: 트랙별 위치·길이·방향·종류·두께). kind 'g' = 노면 관람(잔디 위 서 있는 관중), 아니면 계단식 관중석 */
 CROWD=crowdNew();
 for(const q of standList()){const sd=q.side,gnd=q.kind==='g',rows=standRows(q),c=STDM[gnd?'g':'s'],a=q.at-q.len/2,b=q.at+q.len/2,onPit=s=>sd===PSD&&pit(s);
  if(!gnd){for(let s=a;s<=b;s+=12/GS){if(onPit(s))continue;for(let r=0;r<rows;r++){const o=sd*(c.r0+r*c.dr);if(!clear(pt(s,o),56))continue;box(s,o,12.5,8,r%2?'#8b919c':'#9aa0aa');for(let j=-1;j<=1;j++){const h=crowdH(s*GS+r*7.3+j*3.1);if(h%100<9)continue;const ss=s+j*4/GS+((h>>>3)%3-1)*.4/GS,oo=o+((h>>>5)%3-1)*.6,p=pt(ss,oo);crowdMan(x,p[0],p[1],p[2],h);crowdAdd(p,h,ss)}}}
   if(sd!==PSD)line(a-10/GS,b+10/GS,sd*54,3,'#cfd3d8')}
  else{for(let s=a;s<=b;s+=5/GS){if(onPit(s))continue;for(let r=0;r<rows;r++){const h=crowdH(s*GS*1.7+r*11.3+5);if(h%100<14)continue;const ss=s+((h>>>3)%5-2)*.9/GS,oo=sd*(c.r0+r*c.dr+((h>>>6)%5-2)*.9),p=pt(ss,oo);if(!clear(p,95))continue;crowdMan(x,p[0],p[1],p[2],h);crowdAdd(p,h,ss)}}}}
 crowdIndex();
{const rn=Math.random,ground=(s,o,fn)=>{const p=pt(s,o);x.save();x.translate(p[0],p[1]);x.rotate(p[2]);fn();x.restore()},T=(s,o,t,c,fs)=>ground(s,o,()=>{if(Math.cos(pt(s,o)[2])<0)x.rotate(Math.PI);x.fillStyle=c;x.font='bold '+fs+'px sans-serif';x.textAlign='center';x.fillText(t,0,fs*.35)});
for(let i=0;i<14;i++)for(let k=0;k<2;k++)box(k*5-2.5,-35+i*5+2.5,5,5,(i+k)%2?'#15171b':'#f6f6f6');
box(0,-47,6,6,'#3a4150');box(0,47,6,6,'#3a4150');box(0,0,4,94,'rgba(25,30,42,.3)');for(let i=0;i<5;i++){const p=pt(0,-30+i*15);dot(p[0],p[1],2,'#c0392b')}
T(PL.a+36/GS,66*PSD,'PIT IN','#f2f2f2',9);T(PL.z-16/GS,66*PSD,'PIT OUT','#f2f2f2',9);
ground(PL.a+81/GS,66*PSD,()=>{if(Math.cos(pt(PL.a+81/GS,66*PSD)[2])<0)x.rotate(Math.PI);x.fillStyle='#d8412f';x.beginPath();x.arc(0,0,8,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,0,5.8,0,7);x.fill();x.fillStyle='#111';x.font='bold 7px sans-serif';x.textAlign='center';x.fillText('80',0,2.4)});
if(!TK().st)for(let n=0;n<160*GS*GS;n++){const a=BB.x-M+40+rn()*(BB.w+2*M-80),b=BB.y-M+40+rn()*(BB.h+2*M-80);if(!clear([a,b],125))continue;let g_=false;for(let s=PL.c-PH-40;s<=PL.c+PH+40&&!g_;s+=20/GS){const p=pt(s,126*PSD);g_=(p[0]-a)**2+(p[1]-b)**2<42*42}if(g_)continue;const r=6+rn()*7;dot(a+3,b+4,r,'rgba(0,0,0,.22)');dot(a,b,r,rn()<.5?'#2f6a37':'#3a7a3f');dot(a-r*.25,b-r*.25,r*.55,'#4f9150')}
for(let s=60;s<TL-60;s+=380/GS)for(const sd of[-1,1]){if(pit(s)&&sd===PSD)continue;if(!clear(pt(s,sd*104),98))continue;ground(s,sd*104,()=>{x.fillStyle='#e8742a';x.fillRect(-4,-3,8,6);x.fillStyle='#fff';x.fillRect(-4,-.7,8,1.4);x.fillStyle='rgba(0,0,0,.2)';x.fillRect(-4,3,8,1.5)})}
for(let s=100;s<TL-100;s+=140/GS){const q=Math.floor(s/(140/GS)),sd=q%2?1:-1;if(pit(s)||Math.abs(ks(s))>.08||!clear(pt(s,sd*118),108))continue;box(s,sd*118,26,5,'#1b2030');box(s,sd*118,24,3.2,G.teams[q%G.teams.length].color)}}
/* 다리 오버레이(데크 + 그림자 + 난간). 아래 도로를 지나는 차량을 먼저 그리고, 그 위에 덮은 뒤, 다리 위 차량을 그린다 */
const brs=BR.map(B=>{const ps=[];for(let s=B.a;s<=B.b;s+=6/GS)ps.push(pt(s,0));const x0=Math.min(...ps.map(p=>p[0]))-110,y0=Math.min(...ps.map(p=>p[1]))-110,x1=Math.max(...ps.map(p=>p[0]))+110,y1=Math.max(...ps.map(p=>p[1]))+110,c=document.createElement('canvas');c.width=Math.ceil((x1-x0)*Z);c.height=Math.ceil((y1-y0)*Z);const g=c.getContext('2d');g.scale(Z,Z);g.translate(-x0,-y0);g.lineJoin='round';g.lineCap='butt';
const seg=(a,b,off,w,col,dx,dy)=>{g.beginPath();for(let s=a;;s+=3/GS){const v=Math.min(s,b),p=pt(v,off);s==a?g.moveTo(p[0]+(dx||0),p[1]+(dy||0)):g.lineTo(p[0]+(dx||0),p[1]+(dy||0));if(v==b)break}g.lineWidth=w;g.strokeStyle=col;g.stroke()};
seg(B.a+14/GS,B.b-14/GS,0,112,'rgba(0,0,0,.34)',9,12);seg(B.a+14/GS,B.b-14/GS,0,104,'rgba(0,0,0,.28)',5,7);
seg(B.a+26/GS,B.b-26/GS,0,98,'#8d939c');seg(B.a+26/GS,B.b-26/GS,0,90,'#c9ced6');
seg(B.a,B.b,0,76,'#e8e8e4');seg(B.a,B.b,0,71,'#44474c');raceLine(g,1,B.a,B.b,true);seg(B.a,B.b,-34.5,3,'#fff');seg(B.a,B.b,34.5,3,'#fff');
for(const sd of[-1,1])for(let s=B.a+30/GS;s<=B.b-30/GS;s+=14/GS){const p=pt(s,sd*46);g.fillStyle='#6d737c';g.beginPath();g.arc(p[0],p[1],2.1,0,7);g.fill()}
return{cv:c,x:x0,y:y0,w:x1-x0,h:y1-y0}});
return{cv,x:BB.x-M,y:BB.y-M,w:cv.width/Z,h:cv.height/Z,brs}}
/* ---------- draw ---------- */
function mini(){const m=$('#mm'),x=m.getContext('2d'),n=TR.length,O=Math.round(S0/TL*n);x.clearRect(0,0,200,130);const sc=Math.min(190/BB.w,120/BB.h),ox=5+(190-BB.w*sc)/2-BB.x*sc,oy=5+(120-BB.h*sc)/2-BB.y*sc,P=p=>[p[0]*sc+ox,p[1]*sc+oy];R.mmT={sc,ox,oy};
x.lineJoin='round';x.beginPath();TR.forEach((p,i)=>{const q=P(p);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.closePath();x.lineWidth=5;x.strokeStyle='#6b7794';x.stroke();
marshMini(x,P);/* 옐로 구역 표시 */
R.cars.forEach(c=>{if(c.dnf||gone(c))return;const q=P(pos(c.d)),big=c.pl||c===R.sel;x.fillStyle=c.team.color;x.beginPath();x.arc(q[0],q[1],big?4:2.6,0,7);x.fill();if(big){x.strokeStyle='#fff';x.lineWidth=1;x.stroke()}})}
function mview(){const m=R.mmT,cv=$('#cv');if(!m||(!R.cam&&R.zoom<=1.05))return;const V=view(),x=$('#mm').getContext('2d'),X=v=>v*m.sc,a=-V.ox/V.z,b=-V.oy/V.z;x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1;x.strokeRect(X(a)+m.ox,X(b)+m.oy,X(cv.width/V.z),X(cv.height/V.z))}
function draw(){const t0=performance.now();drawAll();PERF.rec('draw',performance.now()-t0)}
/* ---------- 레이어 (Phase 2 ①) ----------
   #cvT 트랙   바닥 이미지·출발선 표식·코너 번호. 보는 위치(줌·이동·창 크기)가 바뀔 때만 다시 그림
   #cvR 고무 자국  예약. 트랙 에볼루션에서 쓸 층이라 지금은 만들지만 크기 0 (R.rub 를 켜면 fit 이 크기를 준다)
   #cv  차량·피트 크루  매 프레임. 마우스·터치 입력도 이 층이 받는다
   #cvU 화면 효과  비·깃발 테두리·스타트 라이트. 효과가 있을 때만 그림 (비만 있으면 30Hz)
   네 장 모두 같은 위치·크기이며 fit()(race.js)이 함께 맞춘다. 시간은 PERF 에 track/car/ui/draw 로 남는다. */
let ctxT=null,ctxU=null,ctxR=null;
function layersInit(){ctx=$('#cv').getContext('2d');ctxT=$('#cvT').getContext('2d');ctxR=$('#cvR').getContext('2d');ctxU=$('#cvU').getContext('2d')}
function drawTrack(V){const cv=$('#cvT'),k=cv.width+','+cv.height+','+V.z+','+V.ox+','+V.oy;if(R.tk===k)return;R.tk=k;
const x=ctxT;if(!R.bg)R.bg=bake();x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.imageSmoothingQuality=R.cam?'low':'high';x.lineJoin='round';
/* 구운 이미지는 화면에 보이는 부분만 복사한다 (확대·추적캠에서 큰 이득) */
{const B=R.bg,Z=B.cv.width/B.w,vx=-V.ox/V.z,vy=-V.oy/V.z,ax=Math.max(vx,B.x),ay=Math.max(vy,B.y),bx=Math.min(vx+cv.width/V.z,B.x+B.w),by=Math.min(vy+cv.height/V.z,B.y+B.h);
if(ax>vx||ay>vy||bx<vx+cv.width/V.z||by<vy+cv.height/V.z){x.save();x.setTransform(1,0,0,1,0,0);x.fillStyle=TK().st?'#8a8d91':'#6f9a55';x.fillRect(0,0,cv.width,cv.height);x.restore()}
if(bx>ax&&by>ay)x.drawImage(B.cv,(ax-B.x)*Z,(ay-B.y)*Z,(bx-ax)*Z,(by-ay)*Z,ax,ay,bx-ax,by-ay)}
const bar=(s,col)=>{const p=pos(s),q=pos(s+4),a=Math.atan2(q[1]-p[1],q[0]-p[0]);x.save();x.translate(p[0],p[1]);x.rotate(a);x.fillStyle=col;x.fillRect(-2,-35,4,70);x.restore()};
bar(0,'#fff');bar(TL/3,'#f5d142');bar(TL*2/3,'#f5d142');
if(!R.lab){R.lab=[];CORN.forEach(c=>{let m=TR[0];for(const p of TR)if(Math.hypot(p[0]-c.x,p[1]-c.y)<Math.hypot(m[0]-c.x,m[1]-c.y))m=p;const d=Math.hypot(c.x-m[0],c.y-m[1])||1,X=m[0]+(c.x-m[0])/d*56,Y=m[1]+(c.y-m[1])/d*56;if(R.lab.some(q=>Math.hypot(q[0]-X,q[1]-Y)<60))return;R.lab.push([X,Y])})}
x.fillStyle='#fff';x.font='bold 13px sans-serif';x.textAlign='center';R.lab.forEach((q,i)=>x.fillText('T'+(i+1),q[0],q[1]+4))}
function drawUI(){const cv=$('#cvU'),x=ctxU,lights=(R.cd>0&&!R.intro)||(R.cd<=0&&R.t<1.6),rain=R.rain>.03,flag=R.flag;
const now=performance.now();if(!lights&&!flag&&now-(R.uiT||0)<(rain?33:66))return;R.uiT=now;R.uiOn=true;
x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);
fxAtmos(x,cv);/* 날씨 분위기: 맑음·구름 조금·흐림·비(강수량별) — js/fx2.js */
if(flag){x.strokeStyle=flag==2?'#ffa500':'#f5d142';x.lineWidth=6;x.strokeRect(3,3,cv.width-6,cv.height-6)}
if(lights)startLights(x,cv)}
/* ---------- 슬립스트림 (≋) ----------
   앞차 뒤에 실제로 효과가 있는 범위를 그대로 그린다: 길이 slpRng(앞차 속도)(트랙을 따라), 좌우 ±17 (js/race.js 의 dw 식과 같은 값).
   옅은 아지랑이 위에 끊김 없는 긴 물결 세 줄. 거리 감쇠(SLP.p)와 코너 감쇠(kA)를 따라 옅어지고, 뒤차가 받는 중이면(fed>0) 조금 더 또렷해진다 */
const WAKE={half:17,len:34,amp:2,sp:42,idle:.55,live:1,haze:.055,
 line:[[8,.035],[4.5,.05],[1.8,.095]]};/* 가장 진할 때(빠르고 효과를 받는 중)가 더티 에어 주황빛 정도 *//* [폭, 진하기] 겹쳐 그려 가장자리를 흐리게 */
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
function wakes(list){const fed=new Map();if(R.flag==2||R.done)return()=>{};for(const c of R.cars)if(c.towBy&&!c.dnf&&!c.inPit)fed.set(c.towBy,Math.max(fed.get(c.towBy)||0,c.slip));
 return f=>list.filter(f).forEach(c=>{if(!c.inPit&&!c.ps&&!c.fin&&R.cd<=0)drawWake(ctx,c,fed.get(c)||0)})}
function draw(){const t0=performance.now();drawAll();PERF.rec('draw',performance.now()-t0)}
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
 if(R.cd<=0&&!c.fin){if(c.stopT>0||c.inPit||R.flag==2)return'warn';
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
 x.save();x.globalCompositeOperation='lighter';const ga=x.globalAlpha,glow=tailGlow();
 x.globalAlpha=ga*.8;x.drawImage(glow,-17,-5.2,13,10.4);
 x.globalAlpha=ga*.65;for(const y of[-5,5])x.drawImage(glow,-14.5,y-3,8,6);/* 윙 보조등 번짐 */
 x.globalAlpha=ga;x.fillStyle='#ff3a24';x.fillRect(-10.7,-.95,.55,1.9);for(const y of[-5,5])x.fillRect(-10.7,y-.4,1.5,.8);
 x.fillStyle='rgba(255,225,210,.9)';x.fillRect(-10.6,-.45,.35,.9);for(const y of[-5,5])x.fillRect(-10.55,y-.18,1,.36);x.restore()}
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
function drawAll(){const cv=$('#cv'),x=ctx,V=view();let t=performance.now();
if(t-(R.miniT||0)>66){R.miniT=t;mini();mview()}
drawTrack(V);rubDraw(V);fxUpdate(V);PERF.rec('track',performance.now()-t);t=performance.now();
x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.lineJoin='round';
const car=(d,off,col,pl,c,sc)=>{const p=pos(d),a=head(d),yaw=c?(c.yaw||0)+c.spin:0;x.save();x.translate(p[0]-Math.sin(a)*off,p[1]+Math.cos(a)*off);x.rotate(a+yaw);
if(c&&c.dirty>.05&&c.dirty>c.slip){/* 더티 에어만 차 뒤에 주황빛. 슬립스트림은 drawWake */const col='255,150,70',al=.05+.3*c.dirty;x.save();x.translate(-24,0);x.scale(1,.38);const gr=x.createRadialGradient(0,0,0,0,0,26);gr.addColorStop(0,`rgba(${col},${al})`);gr.addColorStop(.5,`rgba(${col},${al*.45})`);gr.addColorStop(1,`rgba(${col},0)`);x.fillStyle=gr;x.beginPath();x.arc(0,0,26,0,7);x.fill();x.restore()}
x.scale(1.25,1.25);const st=c?c.steer||0:carSteer(d,c);if(sc){safetyCar(x,st);x.restore();return p}/* 세이프티카: 슈퍼카 (js/meta.js) */
if(c&&c.xm&&!c.ot){x.save();x.globalAlpha=.55*c.xg;x.strokeStyle='#7dffb0';x.lineWidth=1.2;x.lineCap='round';for(const y of[-6.5,6.5]){x.beginPath();x.moveTo(11,y);x.lineTo(-22,y);x.stroke()}x.restore()}
if(c&&c.ot){const t=performance.now()/1000;x.save();x.globalCompositeOperation='lighter';x.lineCap='round';
const g=x.createLinearGradient(-48,0,-8,0);g.addColorStop(0,'rgba(0,170,255,0)');g.addColorStop(1,'rgba(90,225,255,.9)');x.strokeStyle=g;
for(const y of[-3.5,3.5]){x.lineWidth=3;x.beginPath();x.moveTo(-9,y);x.lineTo(-48,y);x.stroke()}
x.strokeStyle='rgba(210,250,255,.95)';x.lineWidth=1;x.beginPath();x.moveTo(-9,0);for(let i=1;i<=5;i++)x.lineTo(-9-i*6,Math.sin(t*45+i*2.3)*4);x.stroke();
const a=.5+.2*Math.sin(t*18),q=x.createRadialGradient(0,0,4,0,0,18);q.addColorStop(0,`rgba(60,200,255,${a})`);q.addColorStop(1,'rgba(60,200,255,0)');x.fillStyle=q;x.beginPath();x.arc(0,0,18,0,7);x.fill();x.restore()}
paintFast(x,livOf(c,col),c&&c.num);drawFrontWheels(x,st);tailLight(x,c);if(pl)pickBox(x);x.restore();return p};
const o=order();const CL=[...R.cars].filter(c=>!gone(c)&&!c.dnf).sort((a,b)=>a.d-b.d),onB=c=>BR.some(B=>(((c.d-B.a)%TL)+TL)%TL<=B.b-B.a),dc=c=>{const p=car(c.d,c.off,c.team.color,c.pl,c);
};/* 차를 따라다니던 타이어 종류·수명 동그라미는 삭제 — 타이밍 타워(타이어 아이콘)와 차량 데이터(남은 수명)에 같은 정보가 있음 */
const wk=wakes(CL);wk(c=>!onB(c));CL.filter(c=>!onB(c)).forEach(dc);CL.filter(c=>!onB(c)).forEach(c=>sprayDraw(x,c));if(R.bg.brs)R.bg.brs.forEach(b=>x.drawImage(b.cv,b.x,b.y,b.w,b.h));wk(onB);CL.filter(onB).forEach(dc);CL.filter(onB).forEach(c=>sprayDraw(x,c));
fxDraw(x);/* 고무 파편 · 휠락 연기 · 웅덩이 물보라 (js/fx2.js) */
drawPit(x);
if(R.flag==2&&!R.done)car(o[0].d+75,0,'#ffd400',false,null,true);
marshDraw(x,V);/* 마셜·신호등·옐로 구역·체커기 (js/marshal.js) */
crowdDraw(x,V);/* 차량 가까이의 관중 응원 (아래 '관중 움직임') */
PERF.rec('car',performance.now()-t);t=performance.now();drawUI();PERF.rec('ui',performance.now()-t)}
/* ---------- start lights ---------- */
function startLights(x,cv){const k=R.dpr||1,u=Math.max(.6,Math.min(1.2,cv.width/k/1100))*k,out=R.cd<=0,n=out?0:Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd))),W=360*u,H=110*u,X=cv.width/2-W/2,Y=cv.height*.12;
x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=out?Math.max(0,1-(R.t-.9)/.7):1;x.fillStyle='rgba(8,10,16,.9)';x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1.5*k;x.beginPath();x.roundRect?x.roundRect(X,Y,W,H,14*u):x.rect(X,Y,W,H);x.fill();x.stroke();
for(let i=0;i<5;i++)for(const fy of[.3,.7]){const cx=X+W/10+i*W/5,cy=Y+H*fy,on=i<n;x.save();x.fillStyle=on?'#ff2a1a':'#2a1114';if(on){x.shadowColor='#ff2a1a';x.shadowBlur=26*u}x.beginPath();x.arc(cx,cy,17*u,0,7);x.fill();x.restore();x.strokeStyle='#12151c';x.lineWidth=3*u;x.beginPath();x.arc(cx,cy,17*u,0,7);x.stroke()}
x.font='bold '+(24*u)+'px sans-serif';x.textAlign='center';x.fillStyle=out?'#4cc38a':'#c9d2e6';x.fillText(out?'LIGHTS OUT — GO!':(n<5?'GET READY':'HOLD…'),cv.width/2,Y+H+30*u);x.restore()}
/* ---------- driver stats ---------- */
const DST=[['pace','속도'],['tm','타이어 관리'],['brk','브레이킹'],['cor','코너링'],['ovt','추월'],['def','수비'],['wet','웨트 주행'],['st','출발 반응'],['con','일관성']];
const sub=d=>'제동 '+(d.brk??'-')+' · 코너 '+(d.cor??'-')+' · 추월 '+(d.ovt??'-')+' · 수비 '+(d.def??'-')+' · 웨트 '+(d.wet??'-')+' · 출발 '+(d.st??'-')+' · 일관 '+(d.con??'-');
function statPanel(d,i){return`<div style="margin:4px 0 10px"><h3>세부 능력치</h3>${DST.map(([k,n])=>{const v=d[k]??50,c=25+Math.round(v/2);return`<div class="pr"><b>${n}</b><span class="bar"><i style="width:${v}%;background:${v>75?'#4cc38a':v>55?'#f5b942':'#e5604d'}"></i></span><span>${v}</span><button ${ME().money<c||v>=99?'disabled':''} onclick="trainStat(${i},'${k}')">+2 · ${c}💰</button></div>`}).join('')}</div>`}
function trainStat(i,k){const m=ME(),d=m.drivers[i],c=25+Math.round((d[k]??50)/2);if(m.money<c)return;m.money-=c;d[k]=Math.min(99,(d[k]??50)+2);window.dOpen=i;save();viewDrivers()}
/* ---------- grid intro & podium ---------- */
function introStart(){const o=order().slice().reverse(),h=Math.ceil(o.length/2);R.intro={lo:o.slice(0,h),up:o.slice(h),half:0,t:0};introShow()}
function introShow(){const I=R.intro,n=R.cars.length,h=Math.ceil(n/2),lo=I.half==0,rows=(lo?I.lo.map((c,i)=>[c,n-i]):I.up.map((c,i)=>[c,n-h-i])).reverse();let e=$('#intro');if(!e){e=document.createElement('div');e.id='intro';document.body.appendChild(e)}
e.innerHTML=`<div class="ip"><div class="iph"><b>${lo?'그리드 하위 절반':'그리드 상위 절반'}</b> <span class="mut">P${rows[0][1]}–P${rows[rows.length-1][1]}${lo?'':' · 폴 포지션 '+rows[0][0].code}</span><span style="flex:1"></span><button onclick="introEnd()">건너뛰기 ⏭</button></div><table>${rows.map(([c,p],k)=>`<tr class="${c.pl?'me':''}" style="animation-delay:${k*.2}s"><td class="ipp">P${p}<td><span class="inum" style="background:${c.team.color}">${c.num}</span><td><b>${c.drv.name}</b> <span class="mut">${c.code}</span><td>${c.team.name}<td class="mut">${c.drv.tr}<td>속도 <b>${c.drv.pace}</b><td class="mut">${c.drv.age}세`).join('')}</table></div>`}
function introStep(dt){const I=R.intro;I.t+=dt;if(I.t>=6){I.t=0;if(++I.half>1)return introEnd();introShow()}}
function introEnd(){const I=R&&R.intro;if(!I)return;R.intro=null;const e=$('#intro');if(e)e.remove()}
function closePod(){const e=$('#pod');if(e)e.remove();results()}
function podium(){if(!R||!R.done||$('#pod')||!document.body.classList.contains('rc'))return;const f=R.fin.slice(0,3);if(!f.length)return;
const T=TK(),mine=R.fin.map((c,i)=>c.pl?i+1:0).filter(Boolean),fl=R.cars.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0],
blk=(c,pl,h)=>c?`<div class="pb p${pl}" style="--h:${h}px">${pl==1?'<div style="font-size:30px">🏆</div>':''}<canvas width="96" height="54" data-t="${R.cars.indexOf(c)}"></canvas><div class="pn1"><span class="dot" style="background:${c.team.color}"></span>${c.code}${c.pl?' ★':''}</div><div class="pn2">${c.drv.name}</div><div class="pn3">${c.team.name}</div><div class="step">${pl}</div></div>`:'',
msg=mine.length?(mine[0]<=3?'🎉 내 드라이버가 포디움에 올랐습니다!':'내 팀 최고 순위: '+mine[0]+'위'):'내 차량은 완주하지 못했습니다.';
const el=document.createElement('div');el.id='pod';
el.innerHTML=`<canvas id="conf"></canvas><div class="pbox"><h2>🏆 R${G.race+1} ${T.n} 시상식</h2><div class="pods">${blk(f[1],2,110)}${blk(f[0],1,150)}${blk(f[2],3,80)}</div><p>${msg}${fl?`<br><span class="mut">⏱ 패스티스트 랩 ${fl.code} ${ft(fl.best)}</span>`:''}</p><div class="cp" style="justify-content:center"><button class="big" onclick="closePod()">결과 보기</button></div></div>`;
document.body.appendChild(el);el.querySelectorAll('canvas[data-t]').forEach(cv=>{const c=R.cars[+cv.dataset.t];drawLiv(cv,livOf(c),4.3,c.num)});
const cf=el.querySelector('#conf'),g=cf.getContext('2d');cf.width=innerWidth;cf.height=innerHeight;const cols=f.map(c=>c.team.color).concat(['#ffd34a','#fff','#4aa3ff']),P=Array.from({length:170},()=>({x:Math.random()*cf.width,y:-Math.random()*cf.height,vx:rnd(-30,30),vy:rnd(70,200),r:rnd(3,7),c:pick(cols),a:Math.random()*6,va:rnd(-6,6)}));let last=performance.now();
(function tick(n){if(!el.isConnected)return;const dt=Math.min(.05,(n-last)/1000);last=n;g.clearRect(0,0,cf.width,cf.height);P.forEach(p=>{p.x+=p.vx*dt+Math.sin(p.a)*20*dt;p.y+=p.vy*dt;p.a+=p.va*dt;if(p.y>cf.height+10){p.y=-10;p.x=Math.random()*cf.width}g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;g.fillRect(-p.r,-p.r/2,p.r*2,p.r);g.restore()});requestAnimationFrame(tick)})(last)}
