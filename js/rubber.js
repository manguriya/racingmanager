/* Phase 2 ④⑤ 타이어 적정 온도 · 트랙 에볼루션 · 고무 자국 (상수는 EVO) */
const EVO={start:.15,laps:.7,grip:.025,wash:.02,temp:.001,tempMax:.015};
const tempPen=(t,tt)=>{const o=TIRE[t].opt;return o&&tt!=null?Math.min(EVO.tempMax,Math.max(0,o[0]-tt,tt-o[1])*EVO.temp):0};
const rubGrip=t=>TIRE[t].opt?1+EVO.grip*(R.rubL||0):1;
function rubStep(dt){gravStep(dt);if(R.rubL==null)R.rubL=R.rain>.15?0:EVO.start;
 if(R.rain>.15){R.rubL=Math.max(0,R.rubL-R.rain*EVO.wash*dt);return}
 let d=0;for(const c of R.cars)if(!c.dnf&&!c.fin)d+=c.v*dt;
 R.rubL=Math.min(1,R.rubL+d/TL/(R.cars.length*LAPS*EVO.laps))}
function rubInit(){const B=R.bg,Z=Math.min(3,Math.sqrt(PERF.px(14e6)/(B.w*B.h))),cv=document.createElement('canvas');cv.width=B.w*Z;cv.height=B.h*Z;
 const x=cv.getContext('2d');x.setTransform(Z,0,0,Z,-B.x*Z,-B.y*Z);x.lineCap='round';
 const M=R.mk={cv,x,n:0,t:0,wash:0,key:''};
 /* 자갈 바퀴 홈 캔버스(M.gcv/M.gx)는 자갈에 들어간 차가 처음 나올 때 rubGrv() 가 만든다 (대부분의 경기에선 안 쓰므로 메모리 절약) */
 /* 도로 고무 조각(마블) 전용 캔버스: 주행선 캔버스(농도 .25~.55로 겹침)와 분리해 진하게, 해상도도 더 높게 */
 {const Zm=Math.min(4,Math.sqrt(PERF.px(16e6)/(B.w*B.h))),mcv=document.createElement('canvas');mcv.width=B.w*Zm;mcv.height=B.h*Zm;const mx=mcv.getContext('2d');mx.setTransform(Zm,0,0,Zm,-B.x*Zm,-B.y*Zm);M.mcv=mcv;M.mx=mx}
  /* 주행선과 고무 조각은 미리 만들지 않는다. 실제로 달린 자리에만 쌓인다 (rubMarks) */
 M.mbl=[];M.mi=0;return M}
/* 쌓인 정도 0~1: 출발값(EVO.start)에서 100% 까지. 비에 씻겨 rubL 이 줄면 같이 줄어든다 */
const rubBuild=()=>Math.max(0,Math.min(1,((R.rubL??EVO.start)-EVO.start)/(1-EVO.start)));
function rubMarbles(){const M=R.mk;
 if(R.rubL!=null&&R.rubL<=.001&&M.mbl.length){M.mbl=[];M.mi=0;M.gone=null;return}/* 비에 다 씻긴 뒤 */
 for(;M.mi<M.mbl.length;M.mi++){if(M.gone&&M.gone[M.mi])continue;const[px,py,w,h,al]=M.mbl[M.mi];{const X=M.mx,rw=w*.62,rh=h*.62,ang=(px*7.3+py*3.1)%3.14;X.fillStyle=`rgba(0,0,0,${al*.35})`;X.beginPath();X.ellipse(px+.55,py+.6,rw,rh,ang,0,7);X.fill();
  X.fillStyle=`rgba(16,15,17,${al})`;X.beginPath();X.ellipse(px,py,rw,rh,ang,0,7);X.fill();
  X.fillStyle=`rgba(150,144,138,${al*.45})`;X.beginPath();X.ellipse(px-rw*.28,py-rh*.3,rw*.38,rh*.3,ang,0,7);X.fill()}M.n++}}
/* 타이어 자국: 프레임마다 직선을 이어 붙이면 꺾임·계단·점(둥근 끝 겹침)이 생긴다.
   차선(lane)마다 '이전 점·이전 중간점'을 기억해, 이전 중간점 → 새 중간점을 이전 점을 제어점으로 하는 이차곡선으로 그린다 (끝은 butt, 접선이 이어져 매끈함) */
function rubQ(c,lane,P,al,w){const x=R.mk.x,k='rq'+lane,st=c[k];if(!st){c[k]={p:P,m:P};return}
 const m=[(st.p[0]+P[0])/2,(st.p[1]+P[1])/2];x.strokeStyle=`rgba(22,17,15,${al})`;x.lineWidth=w;x.lineCap='butt';x.beginPath();x.moveTo(st.m[0],st.m[1]);x.quadraticCurveTo(st.p[0],st.p[1],m[0],m[1]);x.stroke();if(al>.08)rubLog(0,st,m,x);c[k]={p:P,m:m};R.mk.n++}
/* 다시보기 되감기용: 진한 자국·자갈 홈을 최근 75초만 기억 */
function rubLog(g,st,m,x){const L=R.mk.log||(R.mk.log=[]);L.push([R.t,g,st.m,st.p,m,x.strokeStyle,x.lineWidth]);if(L.length>200&&L[0][0]<R.t-75)L.splice(0,L.findIndex(s=>s[0]>=R.t-75))}
const rubBreak=c=>{c.rq0=c.rq1=c.rq2=c.rq3=null};
const SKID={a:.04,al:.28,gain:25,fade:25};/* 자국이 남기 시작하는 뒷바퀴 미끄럼각(rad) · 가장 진한 정도 · 각도에 대한 세기 · 진해지고 옅어지는 거리(m) */
/* 거리에 따라 천천히 변하는 흔들림 (프레임 난수 대신): 같은 위치는 항상 같은 값, 부드럽게 이어짐 */
const rubWob=(d,seed)=>{const h=i=>{const v=Math.sin(i*127.1+seed*311.7)*43758.5453;return v-Math.floor(v)},t=d*GS/60,i=Math.floor(t),f=t-i,u=f*f*(3-2*f);return((h(i)*(1-u)+h(i+1)*u)-.5)*2};
/* 고무 조각: 코너에서 하중을 받는 타이어에서만 떨어져 나가 바깥쪽에 남는다. 마모가 클수록 많이 떨어진다 */
const SHED={every:55,min:.25,cap:7000};
function rubShed(c,len){const M=R.mk,k=c.rk||0;if(k<SHED.min||M.mbl.length>=SHED.cap)return;
 c.shd=(c.shd||0)+len*k*(1+.8*Math.max(0,1-(c.wear??100)/100))*(c.lkT>0||c.spin?3:1);
 while(c.shd>=SHED.every*GS){c.shd-=SHED.every*GS;const s=ks(c.d)>0?-1:1,r=Math.random(),o=c.off+s*(9+r*r*20);if(Math.abs(o)>34)continue;
  const m=pt(c.d-Math.random()*14/GS,o);M.mbl.push([m[0],m[1],.5+Math.random()*.9,.4+Math.random()*.6,.55+Math.random()*.4])}}
function rubMarks(){const M=R.mk,dry=R.rain<=.15;
 for(const c of R.cars){if(c.dnf||c.inPit){c.rp=null;rubBreak(c);continue}
  const p=pt(c.d,c.off),q=c.rp;
  if(!q){c.rp=p;c.rv=c.v;rubBreak(c);continue}
  const len=Math.hypot(p[0]-q[0],p[1]-q[1]);if(len<=3)continue;
  if(R.cd<=0&&len<90*GS)wetPass(q,p);
  const gz=gravZone(c);
  if(gz&&len<90*GS&&c.v>2){/* 자갈 위: 바퀴 홈(어두운 모래) + 가장자리 밝은 능선 */
   const nx=-Math.sin(p[2]),ny=Math.cos(p[2]);[-4.5,4.5].forEach((o,ln)=>{const P=[p[0]+nx*o,p[1]+ny*o],Q=[p[0]+nx*(o+1.5),p[1]+ny*(o+1.5)+.5];
    gvQ(c,ln,P,3.8,'rgba(122,94,50,.3)');gvQ(c,ln,P,1.8,'rgba(98,72,34,.5)');gvQ(c,ln+2,Q,.9,'rgba(244,230,188,.32)')})}
  else{c.gq0=c.gq1=c.gq2=c.gq3=null}
  if(!gz&&dry&&R.cd<=0&&len<90*GS){
   /* 세기를 서서히 바꿔 끊김 없이 이어지게 한다 */
   const k=Math.min(1,Math.abs(ks(c.d))*1.6),brk=Math.max(0,Math.min(1,((c.rv??c.v)-c.v)/6)),go=R.t<5?1-R.t/5:0;
   const ea=1-Math.exp(-len/(70*GS));/* 이동 거리 기준으로 세기를 바꿔 프레임·배속과 무관하게 길게 번지듯 시작·끝남 */c.rb=(c.rb||0)+(brk-(c.rb||0))*ea*.5;c.rk=(c.rk||0)+(k-(c.rk||0))*ea*.6;c.rj=rubWob(c.d,c.num||1)*1.2;
   const al=.016+.018*c.rk+.05*c.rb*c.rb+.06*go+(c.spin?.2:0)+(c.lkT>0?.34:0),nx=-Math.sin(p[2]),ny=Math.cos(p[2]),j=c.rj,j0=c.rj0??j,sw=c.spin?Math.sin(c.spin*2)*10:0;
   [-4.5,4.5].forEach((o,ln)=>{const P=[p[0]+nx*(o+j+sw),p[1]+ny*(o+j+sw)];{const g=.72+.28*rubWob(c.d*3,(c.num||1)+ln*7);rubQ(c,ln,P,al*.5,c.lkT>0?4.6:3.6);rubQ(c,ln,P,al*g,c.lkT>0?2.3:1.7)}});
   c.rj0=j;
   /* 판단 주행: 뒷바퀴가 미끄러지면 뒷바퀴 자리에 자국을 더한다 */
   /* 세기를 거리에 따라 서서히 올리고 내려 토막 없이 이어지게 한다 */
   c.sk=(c.sk||0)+((c.pb?Math.max(0,Math.min(1,((c.slr||0)-SKID.a)*SKID.gain)):0)-(c.sk||0))*(1-Math.exp(-len/(SKID.fade*GS)));
   if(c.sk>.04){const h=p[2]+(c.vyaw||0),bx=p[0]-Math.cos(h)*7,by=p[1]-Math.sin(h)*7;
    [-5,5].forEach((o,ln)=>rubQ(c,ln+2,[bx-Math.sin(h)*o,by+Math.cos(h)*o],SKID.al*c.sk,2.4))}else c.rq2=c.rq3=null;
   rubShed(c,len);}
  if(gz||!(dry&&R.cd<=0&&len<90*GS))rubBreak(c);/* 자국을 안 그린 구간(비·큰 이동)이 끼면 곡선을 끊어 먼 점끼리 이어지지 않게 */
  c.rp=p;c.rv=c.v}}
/* 바닥 이미지(img)를 월드 사각형 B 에 맞춰 그리되, 화면에 보이는 부분만 복사한다 (drawTrack 과 같은 방식).
   전에는 14M·16M 픽셀짜리 캔버스를 통째로 매번 그려서, 시점이 계속 바뀌는 추적캠에서 가장 큰 비용이었다 */
function rubBlit(x,img,B,V,cw,ch){const Z=img.width/B.w,vx=-V.ox/V.z,vy=-V.oy/V.z,ax=Math.max(vx,B.x),ay=Math.max(vy,B.y),bx=Math.min(vx+cw/V.z,B.x+B.w),by=Math.min(vy+ch/V.z,B.y+B.h);
 if(bx>ax&&by>ay)x.drawImage(img,(ax-B.x)*Z,(ay-B.y)*Z,(bx-ax)*Z,(by-ay)*Z,ax,ay,bx-ax,by-ay)}
const RUB_DUTY=20,RUB_MIN_MS=600,RUB_MAX_MS=900;/* 시점이 그대로면 0.6~0.9초마다 다시 합쳐 그린다 (큰 캔버스 합성이 주기적인 끊김이 되는 것을 줄임) */
const NORUB=/[?&]norub\b/.test(location.search);/* 끊김 원인 비교용: 주소 뒤 ?norub 이면 고무 자국 층을 그리지 않는다 */
function rubDraw(V){if(NORUB)return;const M=R.mk||rubInit(),now=performance.now();rubMarks();rubMarbles();
 if(R.rain>.15&&R.t-M.wash>1){M.wash=R.t;for(const[x,c2]of[[M.x,M.cv],[M.mx,M.mcv]]){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';x.fillStyle=`rgba(0,0,0,${.12*R.rain})`;x.fillRect(0,0,c2.width,c2.height);x.restore()}M.n++}
 const cv=$('#cvR');
 if(R.cam){rubCam(M,V,cv,now);return}
 if(M.cc){M.cc.width=M.cc.height=0;M.cc=null}
 const key=cv.width+','+cv.height+','+V.z+','+V.ox+','+V.oy,moved=key!==M.key;
 if(!moved&&(R.speed===0||now-M.t<Math.max(RUB_MIN_MS,Math.min(RUB_MAX_MS,(M.cost||0)*RUB_DUTY))))return;/* 일시정지 중에는 시점이 안 바뀌면 다시 그릴 이유가 없다 */
 /* 한 번 다시 그리는 데 드는 시간(M.cost, 이동평균)이 길수록 다음 갱신을 늦춘다: 느린 기기에서 250ms 마다 20~40ms 씩 끊기던 것을 줄인다. 빠른 기기는 그대로 250ms */
 M.t=now;const _t0=now;M.key=key;if(now-(M.ti||0)>250){M.ti=now;rubInfo()}
 rubPaint(ctxR,V,cv,M);
 if(!moved){const d=performance.now()-_t0;M.cost=M.cost==null?d:M.cost*.6+d*.4}}
/* 여러 원본 캔버스를 V 시점으로 대상 캔버스(cv)에 합쳐 그린다 */
function rubPaint(x,V,cv,M){const B=R.bg;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='low';/* 'high' 는 원본이 바뀔 때마다 축소본을 다시 만들어 비싸다 */x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(V.z,0,0,V.z,V.ox,V.oy);
 const cw=cv.width,ch=cv.height;
 if(M.n>0){x.globalAlpha=.4+.4*(R.rubL||0);rubBlit(x,M.cv,B,V,cw,ch)}
 x.globalAlpha=1;if(M.mi>0||M.mHas){M.mHas=true;rubBlit(x,M.mcv,B,V,cw,ch)}
 if(M.gcv)rubBlit(x,M.gcv,B,V,cw,ch);
 gravDraw(x,V,cv);wetDraw(x,V,cw,ch);}
/* 추적캠: 시점이 매 프레임 바뀌므로, 화면보다 사방 m 만큼 넓은 캐시(M.cc)에 한 번 합쳐 두고 매 프레임에는 캐시만 밀어서 그린다.
   카메라가 여백을 벗어나거나 배율·창 크기·바닥이 바뀌거나 RUB_MIN_MS 가 지나면 캐시를 다시 만든다 */
function rubCam(M,V,cv,now){const m=Math.round(Math.min(cv.width,cv.height)*.2),W=cv.width+2*m,H=cv.height+2*m;
 let c=M.cc;if(!c)c=M.cc=document.createElement('canvas');
 if(c.width!==W||c.height!==H||M.cz!==V.z||M.cb!==R.bg||Math.abs(V.ox-M.cox)>m||Math.abs(V.oy-M.coy)>m||(R.speed!==0&&now-M.t>=RUB_MIN_MS)){
  if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  M.t=now;M.cz=V.z;M.cb=R.bg;M.cox=V.ox;M.coy=V.oy;rubPaint(c.getContext('2d'),{z:V.z,ox:V.ox+m,oy:V.oy+m},c,M)}
 const x=ctxR;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.drawImage(c,V.ox-M.cox-m,V.oy-M.coy-m);
 M.key=''/* 전체뷰로 돌아가면 바로 다시 그리게 */}
function rubInfo(){/* 고무 정보 표시는 없앴다. #rubi 자리는 깃발 상태 · 레이스 메시지(#fl)가 쓴다 */}

/* ================= 자갈 (2026-12-13) =================
   · 스핀으로 자갈 코너 바깥(자갈 구간, 오프 58 이상)까지 나간 차는 자갈에 '바퀴 홈'을 남긴다 (rubber 캔버스와 별도 M.gcv)
   · 자갈에서 나온 차(c.gv>0)는 트랙 복귀 후 GRV.carry 거리 동안 자갈 알갱이를 떨어뜨린다 → R.gd.list (트랙에 쌓이는 조각)
   · 조각이 많은 곳은 접지 소폭 하락(c.gvK, race.js grip 에서 곱함). 차가 지나가면 서서히 쓸려 사라지고, 비가 오면 씻겨 내려간다 */
const GRV={zone:58,carry:160,step:3.2,cap:1400,sweep:.9,wash:.06,grip:.07,carryGrip:.025,inGrip:.62,cell:14};
function gravZone(c){return Math.abs(c.off)>GRV.zone&&roGravAt(c.d,c.off>0?1:-1)}
function rubGrv(){const M=R.mk,B=R.bg;if(!M.gx){const Zg=Math.min(2,Math.sqrt(PERF.px(6e6)/(B.w*B.h))),gcv=document.createElement('canvas');gcv.width=B.w*Zg;gcv.height=B.h*Zg;const gx=gcv.getContext('2d');gx.setTransform(Zg,0,0,Zg,-B.x*Zg,-B.y*Zg);M.gcv=gcv;M.gx=gx}return M.gx}
function gvQ(c,ln,P,w,col){const x=rubGrv(),k='gq'+ln,st=c[k];if(!st){c[k]={p:P,m:P};return}
 const m=[(st.p[0]+P[0])/2,(st.p[1]+P[1])/2];x.strokeStyle=col;x.lineWidth=w;x.lineCap='butt';x.beginPath();x.moveTo(st.m[0],st.m[1]);x.quadraticCurveTo(st.p[0],st.p[1],m[0],m[1]);x.stroke();rubLog(1,st,m,x);c[k]={p:P,m:m}}
const gdCK=(cx,cy)=>(cx+4096)*8192+(cy+4096),/* 셀 번호 → 숫자 키 (±4096 셀 = ±57000px 안). 문자열 키는 매 호출 9개씩 만들어졌다 */
gdKey=(x,y)=>gdCK(Math.floor(x/GRV.cell),Math.floor(y/GRV.cell));
function gdInit(){return R.gd||(R.gd={list:[],grid:new Map(),t:0})}
function gdAdd(g){const D=gdInit(),k=gdKey(g.x,g.y);g.t=R.t;D.list.push(g);let a=D.grid.get(k);if(!a)D.grid.set(k,a=[]);a.push(g)}
function gdNear(x,y,r,fn){const D=gdInit();if(!D.list.length)return;const cx=Math.floor(x/GRV.cell),cy=Math.floor(y/GRV.cell);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=D.grid.get(gdCK(cx+i,cy+j));if(!a)continue;for(const g of a){if(g.al<=.06)continue;const dx=g.x-x,dy=g.y-y;if(dx*dx+dy*dy<r*r)fn(g)}}}
function gdCompact(){const D=gdInit();D.list=D.list.filter(g=>g.al>.06);if(D.list.length>GRV.cap)D.list.splice(0,D.list.length-GRV.cap);D.grid=new Map();for(const g of D.list){const k=gdKey(g.x,g.y);let a=D.grid.get(k);if(!a)D.grid.set(k,a=[]);a.push(g)}}
function gravStep(dt){const D=gdInit();if(!R.cars)return;
 for(const c of R.cars){if(c.dnf||c.inPit||c.ps||(c.fin&&c.v<1)){c.gvK=1;continue}
  const gz=gravZone(c),p=pt(c.d,c.off);
  if(gz){c.gv=1;c.gvA=0}
  else if(c.gv>0&&c.v>12){/* 복귀 후 달리면서 조각을 떨어뜨린다 */
   c.gvA=(c.gvA||0)+c.v*dt*GS;
   while(c.gvA>=GRV.step&&c.gv>0){c.gvA-=GRV.step;c.gv=Math.max(0,c.gv-GRV.step/GRV.carry);
    const n=1+Math.floor(c.gv*2.2*Math.random());
    for(let i=0;i<n;i++){const o=(Math.random()<.5?-4.5:4.5)+(Math.random()-.5)*6,q=pt(c.d-Math.random()*3/GS,c.off+o);
     gdAdd({x:q[0],y:q[1],w:.9+Math.random()*1.5,h:.8+Math.random()*1.2,al:.6+Math.random()*.38,a:Math.random()*3.14})}}}
  /* 쓸림: 지나가는 차가 조각을 지운다 */
  if(c.v>10&&!gz)gdNear(p[0],p[1],7,g=>{g.al-=GRV.sweep*dt*(c.v/80)});
  /* 접지: 자갈 속 / 자갈을 묻히고 있음 / 주변에 쌓인 조각 */
  let sum=0;gdNear(p[0],p[1],10,g=>{sum+=g.al});
  c.gvK=(gz?GRV.inGrip:1)*(1-GRV.grip*Math.min(1,sum/5))*(1-GRV.carryGrip*(c.gv||0))}
 D.t+=dt;if(D.t>1){D.t=0;if(R.rain>.15)for(const g of D.list)g.al-=GRV.wash*R.rain;gdCompact()}}
/* 트랙 위 조각 그리기: 그림자 + 모래색 몸체 + 하이라이트 (rubDraw 가 부름, 이미 월드 좌표 변환이 걸려 있다) */
function gravDraw(x,V,cv){const D=R.gd;if(!D||!D.list.length)return;const z=V.z,W=cv.width,H=cv.height;
 for(const g of D.list){if(g.al<=.06||g.t>R.t)continue;const sx=g.x*z+V.ox,sy=g.y*z+V.oy;if(sx<-12||sy<-12||sx>W+12||sy>H+12)continue;
  const rw=g.w*.7,rh=g.h*.7,a=Math.min(1,g.al);
  x.fillStyle=`rgba(0,0,0,${a*.38})`;x.beginPath();x.ellipse(g.x+.6,g.y+.7,rw,rh,g.a,0,7);x.fill();
  x.fillStyle=`rgba(201,176,120,${a})`;x.beginPath();x.ellipse(g.x,g.y,rw,rh,g.a,0,7);x.fill();
  x.fillStyle=`rgba(246,234,196,${a*.7})`;x.beginPath();x.ellipse(g.x-rw*.28,g.y-rh*.3,rw*.4,rh*.32,g.a,0,7);x.fill()}}
