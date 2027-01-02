/* 경기 화면 효과 2 — 고무 파편 · 휠락 연기 · 웅덩이 물보라 · 날씨별 화면 분위기(셰이더 느낌)
   draw 쪽 연출만 다룬다(세이브·시뮬 변경 없음). 예외: 휠락 상태 c.lkT 는 race.js step 이 만든다.
   게임 거리(s)·속도(v)는 내부 값, 화면(월드) 길이 = s × GS.  상수는 FXC.

   ① 고무 파편  rubber.js 가 코너에 뿌린 마블(M.mbl)을 차가 밟으면 → 절반은 타이어에 눌려 '펴진 자국'(진행 방향으로 번짐),
      나머지는 파편으로 튀어 올라 옆으로 흩어졌다가 떨어진 자리에 다시 고무 조각으로 남는다.
   ② 휠락  제동이 너무 강하면(race.js c.lkT>0) 앞바퀴에서 흰 연기가 계속 나오고 트랙에 짙은 자국이 남는다. 스핀·정지 직전의 미끄러짐도 같은 연기.
   ③ 웅덩이  wetArt 의 물웅덩이(R.wetArt.P)를 달리면 바퀴에서 물방울이 부채꼴로 튀고 물안개·파문이 생긴다. 비가 오면 웅덩이에 빗방울 파문.
   ④ 날씨 분위기  맑음(따뜻한 색감·햇빛 번짐·빛줄기) · 구름 조금(흘러가는 구름 그림자) · 흐림(탈색된 평평한 빛) ·
      비(강수량별로 빗줄기 수·길이·속도·기울기·바닥 튀김·안개·어두움이 확실히 달라짐, 폭우는 번개).
      색감은 트랙·차 캔버스에 CSS filter(GPU), 안개·비·그림자는 #cvU 에 그린다. */
const FXC={cell:24,hitR:6.5,chipG:260,maxChip:260,maxDyn:2500,maxSmoke:360,maxDrop:700,maxRip:260,
 gradeEvery:.2};
const fxR=(a,b)=>a+Math.random()*(b-a);
const fxNew=()=>({tn:0,deb:[],cells:new Map(),seen:0,dyn:0,chips:[],smoke:[],drops:[],rip:[],dr:[],sp:[],cs:null,lt:fxR(5,11),flash:0,dbl:-5,gt:0,gs:'',au:0,V:null});
let _smk=null;
function smokeSpr(){if(_smk)return _smk;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 [[0,.85],[.35,.55],[.7,.18],[1,0]].forEach(([t,a])=>r.addColorStop(t,`rgba(240,240,244,${a})`));g.fillStyle=r;g.fillRect(0,0,64,64);return _smk=c}
const fxKey=(x,y)=>(Math.floor(x/FXC.cell)+1024)*8192+Math.floor(y/FXC.cell)+1024;
function fxAdd(F,o){const k=fxKey(o.x,o.y);let a=F.cells.get(k);if(!a)F.cells.set(k,a=[]);a.push(o);F.deb.push(o)}
/* 차 한 대의 위치·방향·바퀴 */
function fxCar(c){const p=pt(c.d,c.off),h=p[2],fx=Math.cos(h),fy=Math.sin(h);return{x:p[0],y:p[1],fx,fy,nx:-fy,ny:fx,sp:c.v*GS}}
/* ---------------- 갱신 ---------------- */
function fxUpdate(V){if(!R||!R.cars||!R.bg)return;const F=R.fx||(R.fx=fxNew()),now=performance.now();F.V=V;
 let dt=Math.min(.05,(now-(F.tn||now))/1000);F.tn=now;if(R.cd>0||R.intro)return;dt=Math.min(.1,dt*(R.speed||0)*PACE);if(dt<=0)return;
 const M=R.mk;
 if(M)fxDebris(F,M,dt);
 fxTyreMarbles(F,dt);
 fxSmoke(F,dt);fxPuddles(F,dt,V);
 /* 파편·연기·물방울 이동 */
 for(const o of F.chips){o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.vz-=FXC.chipG*dt;o.vx*=1-.6*dt;o.vy*=1-.6*dt;
  if(o.z<=0){o.dead=true;if(M){const x=M.x;x.fillStyle=`rgba(14,13,15,${Math.min(1,o.al*.85)})`;x.fillRect(o.x,o.y,o.w*.75,o.h*.75);M.n++;
    if(F.dyn<FXC.maxDyn){F.dyn++;fxAdd(F,{x:o.x,y:o.y,w:o.w*.75,h:o.h*.75,al:o.al*.85,i:-1,on:true})}}}}
 F.chips=F.chips.filter(o=>!o.dead);
 for(const o of F.smoke){o.age+=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;o.vx*=1-.9*dt;o.vy*=1-.9*dt}
 F.smoke=F.smoke.filter(o=>o.age<o.life);if(F.smoke.length>FXC.maxSmoke)F.smoke.splice(0,F.smoke.length-FXC.maxSmoke);
 for(const o of F.drops){o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;o.vz-=FXC.chipG*1.15*dt;
  if(o.z<=0){o.dead=true;if(F.rip.length<FXC.maxRip)F.rip.push({x:o.x,y:o.y,age:0,life:fxR(.45,.8),r1:fxR(2.5,6),al:.55})}}
 F.drops=F.drops.filter(o=>!o.dead);
 for(const o of F.rip)o.age+=dt;F.rip=F.rip.filter(o=>o.age<o.life)}
/* ① 고무 파편 */
function fxDebris(F,M,dt){
 if(M.mi<F.seen){F.deb=F.deb.filter(o=>o.i<0||o.i<M.mi);F.cells.clear();const all=F.deb;F.deb=[];for(const o of all)fxAdd(F,o);F.seen=Math.min(F.seen,M.mi)}
 for(;F.seen<M.mi;F.seen++){if(M.gone&&M.gone[F.seen])continue;const m=M.mbl[F.seen];fxAdd(F,{x:m[0],y:m[1],w:m[2],h:m[3],al:m[4],i:F.seen,on:true})}
 for(const c of R.cars){if(c.dnf||c.inPit||c.ps||c.v<25)continue;const q=fxCar(c);
  for(const side of[-1,1])for(const lon of[6,-8]){const wx=q.x+q.nx*side*6.5+q.fx*lon,wy=q.y+q.ny*side*6.5+q.fy*lon,cx=Math.floor(wx/FXC.cell),cy=Math.floor(wy/FXC.cell);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const arr=F.cells.get((cx+a+1024)*8192+cy+b+1024);if(!arr)continue;
    for(const o of arr){if(!o.on)continue;const dx=o.x-wx,dy=o.y-wy,r=FXC.hitR+o.w;if(dx*dx+dy*dy>r*r)continue;fxKick(F,M,o,q,side,dx,dy)}}}}
 /* 꺼진 조각은 가끔 정리 */
 if((F.pg=(F.pg||0)+dt)>3){F.pg=0;if(F.deb.length>6000){F.deb=F.deb.filter(o=>o.on);F.cells.clear();const all=F.deb;F.deb=[];for(const o of all)fxAdd(F,o)}}}
function fxKick(F,M,o,q,side,dx,dy){o.on=false;if(o.i>=0){M.gone||(M.gone={});M.gone[o.i]=1}
 const x=M.x;x.save();x.globalCompositeOperation='destination-out';x.fillStyle='#000';x.fillRect(o.x-.5,o.y-.5,o.w+1,o.h+1);
 const fast=Math.min(1,q.sp/220);
 if(Math.random()<.5){/* 타이어에 눌려 진행 방향으로 펴진다 */
  x.globalCompositeOperation='source-over';x.lineCap='round';x.strokeStyle=`rgba(14,13,15,${Math.min(1,o.al*.34)})`;x.lineWidth=o.h*1.5+.7;
  const L=(3+Math.random()*9)*(.4+.6*fast),j=(Math.random()-.5)*.35,ca=Math.cos(j),sa=Math.sin(j);
  x.beginPath();x.moveTo(o.x,o.y);x.lineTo(o.x+(q.fx*ca-q.fy*sa)*L,o.y+(q.fy*ca+q.fx*sa)*L);x.stroke()}
 else if(F.chips.length<FXC.maxChip){/* 튕겨 올라 옆으로 흩어진다 */
  const s=dx*q.nx+dy*q.ny>=0?1:-1,n=1+((Math.random()*3)|0);
  for(let k=0;k<n;k++)F.chips.push({x:o.x,y:o.y,z:.6,vx:q.fx*q.sp*fxR(.05,.3)+q.nx*s*fxR(25,95)+fxR(-14,14),vy:q.fy*q.sp*fxR(.05,.3)+q.ny*s*fxR(25,95)+fxR(-14,14),vz:fxR(30,95),w:o.w*fxR(.45,.95),h:o.h*fxR(.45,.95),al:o.al})}
 x.restore();M.n++}
/* ⑤ 마모 타이어 마블: 마모 35%↑ 인 차가 코너(조향각 큼)에서 코너 바깥 뒷바퀴 쪽으로 작은 고무 조각을 흩뿌린다.
   ①의 파편(F.chips)을 그대로 써서, 떨어진 자리에 고무 조각이 남는다. 마모·조향각이 클수록 자주(최대 초당 약 1.6개) */
function fxTyreMarbles(F,dt){for(const c of R.cars){if(c.dnf||c.inPit||c.ps||c.v<30||(c.wear||0)<35)continue;const st=c.steer||0,as=Math.abs(st);if(as<.08)continue;
 if(F.chips.length>=FXC.maxChip||Math.random()>((c.wear-35)/65)*Math.min(1,as/.25)*1.6*dt)continue;
 const q=fxCar(c),s=st>0?-1:1,wx=q.x+q.nx*s*6.3-q.fx*8,wy=q.y+q.ny*s*6.3-q.fy*8;
 F.chips.push({x:wx,y:wy,z:.6,vx:q.fx*q.sp*fxR(0,.12)+q.nx*s*fxR(12,45)+fxR(-8,8),vy:q.fy*q.sp*fxR(0,.12)+q.ny*s*fxR(12,45)+fxR(-8,8),vz:fxR(25,70),w:fxR(.5,1.1),h:fxR(.5,1.1),al:fxR(.5,.9)})}}
/* ② 휠락 연기 (+스핀 미끄러짐) */
function fxSmoke(F,dt){
 for(const c of R.cars){if(c.dnf||c.inPit||c.ps)continue;const lock=(c.lkT||0)>0||(c.stopT>0&&c.v>25);if(!lock||c.v<18){c.fxs=0;continue}
  const q=fxCar(c),wet=clamp01((R.rain*.7+(R.wet||0)*.3)/.8);
  c.fxs=(c.fxs||0)+dt*(34+46*Math.min(1,q.sp/260));let n=Math.floor(c.fxs);c.fxs-=n;
  for(let k=0;k<n;k++)for(const side of[-1,1]){const lon=c.stopT>0?-2:9,ox=q.x+q.fx*lon+q.nx*side*6.2-q.fx*fxR(0,5),oy=q.y+q.fy*lon+q.ny*side*6.2-q.fy*fxR(0,5);
   F.smoke.push({x:ox,y:oy,vx:-q.fx*q.sp*.04+fxR(-7,7)+q.nx*side*fxR(0,6),vy:-q.fy*q.sp*.04+fxR(-7,7)+q.ny*side*fxR(0,6),age:0,life:fxR(.9,1.7),s0:fxR(6,10),s1:fxR(24,44),al:fxR(.3,.55)*(1-.4*wet)})}}}
/* ③ 웅덩이 */
function fxPuddles(F,dt,V){const A=R.wetArt,P=A&&A.P;if(!P||(R.wet||0)<.58)return;
 const x0=-V.ox/V.z,y0=-V.oy/V.z,x1=x0+$('#cv').width/V.z,y1=y0+$('#cv').height/V.z;
 /* 빗방울 파문 */
 if(R.rain>.12&&F.rip.length<FXC.maxRip-30)for(const p of P){if(p.x<x0-60||p.x>x1+60||p.y<y0-60||p.y>y1+60)continue;
  if(Math.random()<dt*R.rain*3.2){const u=fxR(-.8,.8),v=fxR(-.8,.8);if(u*u+v*v>1)continue;const ca=Math.cos(p.a),sa=Math.sin(p.a);
   F.rip.push({x:p.x+(u*p.rx*ca-v*p.ry*sa),y:p.y+(u*p.rx*sa+v*p.ry*ca),age:0,life:fxR(.7,1.3),r1:fxR(3,7),al:.4})}}
 /* 차가 웅덩이를 지나갈 때 */
 for(const c of R.cars){if(c.dnf||c.inPit||c.ps||c.v<45)continue;const q=fxCar(c);
  for(const p of P){const ddx=p.x-q.x,ddy=p.y-q.y,rr=p.rx+14;if(ddx*ddx+ddy*ddy>rr*rr)continue;const ca=Math.cos(p.a),sa=Math.sin(p.a);
   for(const side of[-1,1])for(const lon of[7,-7]){const wx=q.x+q.nx*side*6.5+q.fx*lon,wy=q.y+q.ny*side*6.5+q.fy*lon,dx=wx-p.x,dy=wy-p.y,u=(dx*ca+dy*sa)/p.rx,v=(-dx*sa+dy*ca)/p.ry;if(u*u+v*v>1.1)continue;
    let n=q.sp*dt*.16*(lon>0?.8:1.1)*(1-.8*(p.dry||0));/* 마른 주행선 위에서는 덜 튄다 */n=Math.floor(n)+(Math.random()<n%1?1:0);
    for(let k=0;k<n&&F.drops.length<FXC.maxDrop;k++)F.drops.push({x:wx,y:wy,z:1,vx:q.fx*q.sp*fxR(.12,.5)+q.nx*side*fxR(18,110)+fxR(-12,12),vy:q.fy*q.sp*fxR(.12,.5)+q.ny*side*fxR(18,110)+fxR(-12,12),vz:fxR(35,125)*(.55+.45*Math.min(1,q.sp/300)),s:fxR(1.4,3.2)});
    if(Math.random()<dt*14*Math.min(1,q.sp/200))F.smoke.push({x:wx,y:wy,vx:q.fx*q.sp*.08+q.nx*side*fxR(10,45),vy:q.fy*q.sp*.08+q.ny*side*fxR(10,45),age:0,life:fxR(.5,.95),s0:fxR(7,11),s1:fxR(20,34),al:fxR(.2,.34),water:true});
    if(Math.random()<dt*10)F.rip.push({x:wx,y:wy,age:0,life:fxR(.6,1.0),r1:fxR(5,10),al:.5})}}}}
/* ---------------- 그리기 (월드 좌표, 차 위) ---------------- */
function fxDraw(x){const F=R.fx;if(!F)return;const base=x.globalAlpha;
 /* 연기·물안개 */
 if(F.smoke.length){const s=smokeSpr(),w=mist();for(const o of F.smoke){const t=o.age/o.life,sz=o.s0+(o.s1-o.s0)*Math.sqrt(t);x.globalAlpha=base*o.al*Math.pow(1-t,1.4)*Math.min(1,t*7);const img=o.water?w:s;x.drawImage(img,o.x-sz/2,o.y-sz/2,sz,sz)}}
 /* 파문 */
 if(F.rip.length){x.lineWidth=.9;for(const o of F.rip){const t=o.age/o.life;x.globalAlpha=base*o.al*(1-t)*(1-t);x.strokeStyle='rgb(228,242,255)';x.beginPath();x.ellipse(o.x,o.y,1+o.r1*t,(1+o.r1*t)*.8,0,0,7);x.stroke()}}
 /* 고무 파편 */
 for(const o of F.chips){x.globalAlpha=base*.35;x.fillStyle='#000';x.fillRect(o.x,o.y,o.w*.7,o.h*.7);x.globalAlpha=base*Math.min(1,o.al+.15);x.fillStyle='#0e0d0f';x.fillRect(o.x,o.y-o.z*.55,o.w,o.h)}
 /* 물방울 */
 for(const o of F.drops){const y=o.y-o.z*.6;x.globalAlpha=base*.75;x.fillStyle='#d6e8fa';x.beginPath();x.arc(o.x,y,o.s,0,7);x.fill();x.globalAlpha=base*.9;x.fillStyle='#fff';x.beginPath();x.arc(o.x-o.s*.3,y-o.s*.3,o.s*.38,0,7);x.fill()}
 x.globalAlpha=base}
/* ---------------- ④ 날씨 분위기 ---------------- */
const fxLerp=(a,b,t)=>a+(b-a)*t;
/* 트랙·차 캔버스 색감 (CSS filter, GPU). 구름량 R.cl · 강우 R.rain 에 따라 이어서 변한다 */
const litBoost=()=>{if(typeof ctxL!=='undefined'&&ctxL)return 1;/* 조명 층(#cvL)은 어두운 필터 위라 보정이 필요 없다 */const F=typeof R!=='undefined'&&R&&R.fx;return F&&F.lb>1?F.lb:1};
/* 라이트 그리기: fn 을 알파를 키워 여러 번 겹쳐 그린다 (날씨가 어두울수록 라이트는 그대로 밝게) */
/* 라이트 색 보정: 캔버스 CSS 필터(채도↓·색조 이동)와 비 오버레이가 빛을 칙칙하게 만드는 만큼 반대로 걸어 원래 색을 유지 */
/* ctx.filter 는 호출마다 CPU 필터라 프레임이 크게 떨어지므로 쓰지 않는다. 대신 라이트 스프라이트의 RGB 를 미리 보정한다(litTone, 스프라이트는 캐시) */
function litTone(r,g,b){if(typeof ctxL!=='undefined'&&ctxL)return[r,g,b];const F=typeof R!=='undefined'&&R&&R.fx,m=F&&F.lm;if(!m)return[r,g,b];const c=v=>v<0?0:v>255?255:Math.round(v);return[c(m[0]*r+m[1]*g+m[2]*b),c(m[3]*r+m[4]*g+m[5]*b),c(m[6]*r+m[7]*g+m[8]*b)]}
function litPass(x,fn){const a0=x.globalAlpha;let r=litBoost();do{x.globalAlpha=a0*Math.min(1,r);fn();r-=1}while(r>.04);x.globalAlpha=a0}
/* 흐린 날·비 오는 날 경기장 가로등: 어두워진 만큼 가로등 머리에 빛 번짐을 #cvL 에 올린다 (야간 서킷은 night.js 가 따로 처리). 위치는 venue.js 가 V.lit 에 모아 둔다 */
function lampGlow(x,V){const F=typeof R!=='undefined'&&R&&R.fx;if(!F||!(F.lb>1.03)||(typeof isNight=='function'&&isNight()))return;
 const vn=typeof VN_C!=='undefined'?VN_C.vn:null,L=vn&&vn.lit;if(!L||!L.length)return;
 const b=F.lb,cv=x.canvas,vx=-V.ox/V.z-20,vy=-V.oy/V.z-30,vx2=vx+cv.width/V.z+40,vy2=vy+cv.height/V.z+60;
 litDefer(x,xl=>{xl.globalCompositeOperation='lighter';xl.globalAlpha=Math.min(.9,.18+(b-1)*.5);const sp=glowSprite(255,226,140);
  for(const p of L){if(p[0]<vx||p[0]>vx2||p[1]<vy||p[1]>vy2)continue;xl.drawImage(sp,p[0]-8,p[1]-p[2]*S3.tilt-2.2-8,16,16)}})}
function fxGrade(F){const now=performance.now()/1000;if(now-F.gt<FXC.gradeEvery)return;F.gt=now;
 const cl=clamp01(R.cl||0),i=clamp01((R.rain||0)/.9),k=clamp01(cl/.85);
 let sat=fxLerp(1.16,.78,k),bri=fxLerp(1.05,.93,k),con=fxLerp(1.07,.95,k),sep=.06*(1-k),hue=-4*k;
 const ip=Math.pow(i,.8);sat*=1-.55*ip;bri*=1-.3*i;con+=.1*i;hue-=10*i;sep*=1-i;
 const s=`saturate(${sat.toFixed(2)}) brightness(${bri.toFixed(2)}) contrast(${con.toFixed(2)}) sepia(${sep.toFixed(2)}) hue-rotate(${hue.toFixed(0)}deg)`;
 /* 조명 보정: 캔버스 밝기 필터 + 비 오버레이로 어두워진 만큼 라이트 알파를 키운다 (litBoost / litPass) */
 F.lb=Math.max(1,Math.min(2.6,1/(Math.min(1,bri)*(1-(i>.02?.05+.2*i:0)))));
 {/* 라이트 색 보정 행렬: 색조 되돌리기 → 채도 올리기 (필터와 같은 식, 값은 양자화해 스프라이트 캐시가 늘지 않게 한다) */
  const need=Math.abs(sat-1)>.04||Math.abs(hue)>.5||i>.02,cs=Math.round(Math.min(3.2,(1/Math.max(.3,sat))*(1+.35*i))*10)/10,th=-Math.round(hue/2)*2*Math.PI/180,key=need?cs+'|'+th.toFixed(3):'';
  if(key!==F.lk){F.lk=key;if(!need)F.lm=null;else{const c=Math.cos(th),s2=Math.sin(th),H=[.213+c*.787-s2*.213,.715-c*.715-s2*.715,.072-c*.072+s2*.928,.213-c*.213+s2*.143,.715+c*.285+s2*.140,.072-c*.072-s2*.283,.213-c*.213-s2*.787,.715-c*.715+s2*.715,.072+c*.928+s2*.072],a=.213*(1-cs),b2=.715*(1-cs),d=.072*(1-cs),S=[a+cs,b2,d,a,b2+cs,d,a,b2,d+cs],M=[];for(let r=0;r<3;r++)for(let q=0;q<3;q++)M.push(S[r*3]*H[q]+S[r*3+1]*H[3+q]+S[r*3+2]*H[6+q]);F.lm=M}}}
 if(s===F.gs&&F.gl===!!R.lite)return;F.gs=s;F.gl=!!R.lite;/* 경량 모드(R.lite): 큰 캔버스 3장에 매 프레임 거는 CSS 필터가 느린 기기에서 가장 비싸므로 트랙 바닥(#cvT)에만 건다 */for(const id of['cvT','cvR','cv']){const e=document.getElementById(id);if(e)e.style.filter=R.lite&&id!=='cvT'?'':s}}
/* 땅(월드)에 붙어야 하는 날씨 연출(구름 그림자·비)이 지금 켜져 있는가 — 켜져 있으면 카메라가 움직이는 동안 매 프레임 다시 그린다 (render.js drawUI) */
function fxAnchored(){const cl=clamp01(R.cl||0),i=clamp01((R.rain||0)/.9);return(R.rain||0)>.03||Math.sin(Math.PI*clamp01(cl/.95))*(1-clamp01(i*5))>.06}
/* V = 이번 프레임 카메라 {z,ox,oy} (월드→화면: sx=wx·z+ox). 구름 그림자·빗줄기·바닥 파문을 이 카메라에 맞춰 그려서, 카메라를 움직이거나 확대해도 땅에 붙어 있게 한다 */
function fxAtmos(x,cv,V){const F=R.fx||(R.fx=fxNew()),k=R.dpr||1,W=cv.width,H=cv.height,now=performance.now()/1000,dt=Math.min(.1,Math.max(0,now-(F.au||now)));F.au=now;
 V=V||(typeof view=='function'?view():{z:R.fs||1,ox:0,oy:0});
 const cl=clamp01(R.cl||0),r=R.rain||0,i=clamp01(r/.9);fxGrade(F);
 const sunny=clamp01(1-cl*1.3)*(1-clamp01(i*4));
 /* 맑음: 따뜻한 색 · 왼쪽 위 햇빛 번짐 · 천천히 흔들리는 빛줄기 */
 if(sunny>.02){x.fillStyle=`rgba(255,206,128,${.065*sunny})`;x.fillRect(0,0,W,H);
  const gx=W*.06,gy=-H*.06,g=x.createRadialGradient(gx,gy,0,gx,gy,Math.max(W,H)*.9);g.addColorStop(0,`rgba(255,248,220,${.28*sunny})`);g.addColorStop(.3,`rgba(255,238,196,${.12*sunny})`);g.addColorStop(1,'rgba(255,238,196,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let j=0;j<4;j++){const ox=W*(.14+j*.2)+Math.sin(now*.17+j*1.7)*W*.025,bw=W*(.05+.02*(j%2)),a=.04*sunny*(.55+.45*Math.sin(now*.45+j*2.1));
   x.fillStyle=`rgba(255,246,214,${a})`;x.beginPath();x.moveTo(ox,0);x.lineTo(ox+bw,0);x.lineTo(ox+bw-H*.6,H);x.lineTo(ox-H*.6,H);x.closePath();x.fill()}}
 /* 구름 조금: 땅 위로 흘러가는 구름 그림자. 구름은 트랙(월드) 좌표에 있고 바람 따라 흐른다 → 카메라를 움직이거나 확대해도 땅에 붙어 있다 */
 const sh=Math.sin(Math.PI*clamp01(cl/.95))*(1-clamp01(i*5));
 if(sh>.06)fxClouds(x,F,V,W,H,k,dt,sh);
 /* 흐림: 그림자 없이 평평하게 가라앉은 빛 */
 const flat=clamp01((cl-.5)/.4)*(1-i);if(flat>.02){x.fillStyle=`rgba(86,98,116,${.13*flat})`;x.fillRect(0,0,W,H)}
 /* 가장자리 어둠 */
 {const v=.06+.14*cl+.34*i,g=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.35,W/2,H/2,Math.hypot(W,H)*.55);g.addColorStop(0,'rgba(4,8,20,0)');g.addColorStop(1,`rgba(4,8,20,${v})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
 if(r>.03)fxRain(x,F,W,H,k,dt,i,now,V);else F.pv=null}
/* 구름 그림자(월드 고정): 구름 8개를 '전체 보기 화면 한 장' 크기의 월드 타일 안에 두고, 타일을 사방으로 이어 붙여 어디를 비춰도 같은 밀도로 채운다.
   전체 보기에서는 예전과 같은 크기·속도, 확대·추적캠에서는 땅에 붙은 채 함께 커진다. 크기·속도는 월드 단위(화면 px ÷ 기준 배율)로 저장 */
function fxClouds(x,F,V,W,H,k,dt,sh){
 if(!F.cs){const ref=R.fs||V.z||1,a=[];for(let j=0;j<8;j++)a.push({x:Math.random(),y:Math.random(),r:fxR(240,520)*k/ref,vx:fxR(16,30)*k/ref,vy:fxR(2,9)*k/ref,a:fxR(.22,.34)});
  F.cs={tw:W/ref,th:H/ref,a};for(const o of a){o.x*=F.cs.tw;o.y*=F.cs.th}}
 const C=F.cs,tw=C.tw,th=C.th,vx0=-V.ox/V.z,vx1=(W-V.ox)/V.z,vy0=-V.oy/V.z,vy1=(H-V.oy)/V.z;
 for(const o of C.a){o.x=(o.x+o.vx*dt)%tw;o.y=(o.y+o.vy*dt)%th;
  const rs=o.r*V.z,i0=Math.ceil((vx0-o.r-o.x)/tw),i1=Math.floor((vx1+o.r-o.x)/tw),j0=Math.ceil((vy0-o.r-o.y)/th),j1=Math.floor((vy1+o.r-o.y)/th);
  if(i1-i0>6||j1-j0>6)continue;/* 비정상적으로 멀리 줌아웃했을 때 방어 */
  for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){const px=(o.x+a*tw)*V.z+V.ox,py=(o.y+b*th)*V.z+V.oy,
    g=x.createRadialGradient(px,py,0,px,py,rs);g.addColorStop(0,`rgba(14,24,44,${o.a*sh})`);g.addColorStop(.55,`rgba(14,24,44,${o.a*sh*.55})`);g.addColorStop(1,'rgba(14,24,44,0)');x.fillStyle=g;
   const l=Math.max(0,px-rs),t=Math.max(0,py-rs),rr=Math.min(W,px+rs),bb=Math.min(H,py+rs);if(rr>l&&bb>t)x.fillRect(l,t,rr-l,bb-t)}}}
/* 비: 강수량(i=0.13 이슬비 … 1 폭우)에 따라 눈에 띄게 다르다 */
function fxRain(x,F,W,H,k,dt,i,now,V){
 x.fillStyle=`rgba(14,24,48,${.05+.2*i})`;x.fillRect(0,0,W,H);
 {const f=.03+.2*i*i,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(168,186,212,${f*1.3})`);g.addColorStop(.55,`rgba(168,186,212,${f*.4})`);g.addColorStop(1,`rgba(168,186,212,${f})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
 const A=(W/k)*(H/k)/1e6,want=Math.min(2600,Math.round(A*(30+1300*Math.pow(i,1.3))));
 while(F.dr.length<want)F.dr.push({x:Math.random()*W*1.2-W*.1,y:Math.random()*H,z:Math.random()});if(F.dr.length>want)F.dr.length=want;
 const spd=(520+1500*i)*k,slant=.12+.26*i+Math.sin(now*.35)*.07*i+Math.sin(now*1.3)*.03*i,len=(7+31*i)*k,lw=(.7+.8*i)*k;
 const far=[],near=[];
 /* 카메라가 움직인 만큼 빗줄기도 땅을 따라 밀린다(가까운 줄기일수록 조금 더 — 시차). 화면 밖으로 나가면 반대편으로 이어 붙여 밀도를 유지 */
 const P=F.pv,mv=!!P&&(P.z!==V.z||P.ox!==V.ox||P.oy!==V.oy),xl=-W*.1,xs=W*1.3,yl=-len*3,ys=H+len*4;F.pv={z:V.z,ox:V.ox,oy:V.oy};
 for(const d of F.dr){if(mv){const q=.9+.5*d.z,rz=V.z/P.z,gx=V.ox+(d.x-P.ox)*rz,gy=V.oy+(d.y-P.oy)*rz;d.x+=(gx-d.x)*q;d.y+=(gy-d.y)*q;d.x=xl+(((d.x-xl)%xs)+xs)%xs;d.y=yl+(((d.y-yl)%ys)+ys)%ys}
  const sp=spd*(.55+.6*d.z),dy=sp*dt;d.y+=dy;d.x-=slant*dy;if(d.y>H+len||d.x<-len*2){d.y=-Math.random()*len*3;d.x=Math.random()*(W*1.25)-W*.05;d.z=Math.random()}(d.z<.5?far:near).push(d)}
 for(const[arr,fa,fw,fl,col]of[[far,.55,.65,.6,'rgba(190,208,235,'],[near,1,1.1,1.15,'rgba(214,230,255,']]){if(!arr.length)continue;
  x.strokeStyle=col+((.2+.32*i)*fa).toFixed(3)+')';x.lineWidth=lw*fw;x.lineCap='round';x.beginPath();
  for(const d of arr){const l=len*fl*(.7+.5*d.z);x.moveTo(d.x,d.y);x.lineTo(d.x-slant*l,d.y+l)}x.stroke()}
 /* 바닥에 떨어지는 빗방울 파문 */
 const rate=A*(10+800*Math.pow(i,1.6));F.sa=(F.sa||0)+rate*dt;let n=Math.floor(F.sa);F.sa-=n;
 while(n-->0&&F.sp.length<420)F.sp.push({x:(Math.random()*W-V.ox)/V.z,y:(Math.random()*H-V.oy)/V.z,age:0,life:fxR(.22,.38),r1:(2+5*i)*k*fxR(.7,1.2)});/* 파문은 땅(월드) 좌표에 만든다 */
 if(F.sp.length){x.lineWidth=.9*k;x.strokeStyle='rgb(210,228,250)';const rsc=Math.max(.7,Math.min(2.5,V.z/(R.fs||V.z)));/* 확대하면 파문도 땅에 붙어 함께 커진다(너무 커지지 않게 제한) */
  for(const bk of[0,1,2]){x.beginPath();let ok=false;for(const o of F.sp){if(bk==0)o.age+=dt;const t=o.age/o.life;if(Math.min(2,Math.floor(t*3))!=bk)continue;const rr=(1+o.r1*t)*rsc,px=o.x*V.z+V.ox,py=o.y*V.z+V.oy;if(px<-rr||px>W+rr||py<-rr||py>H+rr)continue;x.moveTo(px+rr,py);x.ellipse(px,py,rr,rr*.55,0,0,7);ok=true}
   if(ok){x.globalAlpha=[.5,.32,.15][bk]*(.5+.5*i);x.stroke()}}x.globalAlpha=1;F.sp=F.sp.filter(o=>o.age<o.life)}
 /* 폭우: 번개 */
 if(i>=.8){F.lt-=dt;if(F.lt<=0){F.flash=1;F.lt=fxR(9,20);F.dbl=.14}
  if(F.dbl>-1){F.dbl-=dt;if(F.dbl<=0){F.flash=Math.max(F.flash,.7);F.dbl=-5}}
  F.flash*=Math.exp(-dt*9);if(F.flash>.02){x.fillStyle=`rgba(222,230,255,${.3*F.flash})`;x.fillRect(0,0,W,H)}}}
