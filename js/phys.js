/* ---------- 공통 차량 물리 (phys.js) ----------
   주행·사고·피트가 함께 쓸 2D '자전거 모델'. 게임 전역 값을 읽지 않는 순수 계산이다.
   단위는 실제 값(m · s · kg · rad). 게임 좌표(px)·게임 시간(K 배)은 부르는 쪽에서 바꿔 넘긴다.
   아직 게임에는 연결하지 않았다 (순서는 '개발 계획.txt' 의 P 항목). */
const PHY={h:1/240,g:9.81,
 m:768,iz:1000,lf:1.87,lr:1.53,hc:.28,   /* 2027 규정: 최소 768kg · 휠베이스 3.4m */
      /* 질량 · 회전 관성 · 무게중심→앞축/뒤축 · 무게중심 높이 */
 mu:1.8,B:11,C:1.4,E:-.2,ls:.1,             /* 타이어 마찰계수 · 단순화한 Pacejka 계수 · 하중 민감도 */
 ice:420e3,ers:300e3,cd:.80,cl:2.9,bal:.45,/* 엔진·MGU-K 출력(W) · 항력/다운포스 계수(0.5·ρ·C·A) · 앞 다운포스 비율 */
 xcd:.65,xcl:.7,                            /* X(직선) 모드의 항력·다운포스 배율 (게임용 가정값) */
 brk:52000,bb:.58,steer:.4,                 /* 최대 제동력(N) · 앞 제동 비율 · 최대 조향각 */
 len:5.4,wid:2.0,rest:.25,fric:.35,
 /* b.real=1 인 차(판단 주행)에만: 핸들이 따라가는 빠르기(1/s) · 타이어 힘이 생기는 거리(m) */
 str:40,relax:.5};        /* 차체 크기 · 반발 · 접촉 마찰 */
const PHY_ROAD={mu:1,lat:1,lon:1,drag:0};    /* 노면: 마찰 배율 · 옆/앞뒤 배율 · 속도 비례 저항(1/s) */

const phBody=(x,y,a,V=0)=>({x,y,a,vx:V*Math.cos(a),vy:V*Math.sin(a),om:0,dl:0,ax:0,acc:0});

/* 고정 간격 한 걸음. inp={steer:-1..1, thr:0..1, brk:0..1, ers:0..1(기본 1), x:X 모드} */
function phSub(b,inp,sf,h){
 const c=Math.cos(b.a),s=Math.sin(b.a),u=b.vx*c+b.vy*s,w=-b.vx*s+b.vy*c,L=PHY.lf+PHY.lr,V2=u*u+w*w;
 const cmd=Math.max(-1,Math.min(1,inp.steer||0))*PHY.steer;
 b.dl=b.real?b.dl+(cmd-b.dl)*Math.min(1,h*PHY.str):cmd;
 /* 축 하중 = 무게 + 다운포스 ∓ 앞뒤 하중 이동 */
 const down=PHY.cl*(inp.x?PHY.xcl:1)*V2*(sf.df??1),shift=PHY.m*b.ax*PHY.hc/L,
  Nf=Math.max(0,PHY.m*PHY.g*PHY.lr/L+down*PHY.bal-shift),Nr=Math.max(0,PHY.m*PHY.g*PHY.lf/L+down*(1-PHY.bal)+shift),
  mu=PHY.mu*sf.mu,thr=Math.max(0,Math.min(1,inp.thr||0)),brk=Math.max(0,Math.min(1,inp.brk||0)),
  dir=Math.max(-1,Math.min(1,u*2));/* 멈춘 차는 제동이 뒤로 밀지 않는다 */
 let Fxf=-PHY.brk*brk*PHY.bb*dir, Fxr=thr*Math.min((PHY.ice+PHY.ers*(inp.ers??1))/Math.max(Math.abs(u),1),mu*sf.lon*Nr)-PHY.brk*brk*(1-PHY.bb)*dir;
 /* 타이어: 바퀴 방향 기준 미끄럼각 → 옆 힘 (앞뒤 힘과 합쳐 마찰원 안) */
 const slow=Math.min(1,Math.hypot(u,w,b.om*L)/3),uu=Math.max(Math.abs(u),3),
  af=Math.atan2(w+PHY.lf*b.om,uu)-b.dl*(u<0?-1:1),ar=Math.atan2(w-PHY.lr*b.om,uu),
  N0=PHY.m*PHY.g/2,
  lagA=b.real?Math.min(1,Math.max(Math.abs(u),8)*h/PHY.relax):1,
  tyre=(Fx,a,N)=>{const mx=mu*N*Math.min(1.15,Math.pow(Math.max(N,1)/N0,-PHY.ls));/* 하중이 커질수록 마찰계수는 조금씩 준다 */if(!mx)return[0,0];let x=Fx/(mx*sf.lon),q=PHY.B*a,y=-Math.sin(PHY.C*Math.atan(q-PHY.E*(q-Math.atan(q))))*slow;
   const t=Math.hypot(x,y);if(t>1){x/=t;y/=t}return[x*mx*sf.lon,y*mx*sf.lat]},
  sf_=b.af=(b.af??af)+(af-(b.af??af))*lagA,sr_=b.ar=(b.ar??ar)+(ar-(b.ar??ar))*lagA,
  [fx,fy]=tyre(Fxf,sf_,Nf*(sf.front??1)),[rx,ry]=tyre(Fxr,sr_,Nr*(sf.rear??1)),
  cd=Math.cos(b.dl),sd=Math.sin(b.dl),
  Fx=fx*cd-fy*sd+rx, Fy=fx*sd+fy*cd+ry,
  V=Math.sqrt(V2),res=PHY.cd*(inp.x?PHY.xcd:1)*V+PHY.m*sf.drag,/* 공기 저항 + 노면 저항 (속도 벡터 반대) */
  ax=(Fx*c-Fy*s-res*b.vx)/PHY.m, ay=(Fx*s+Fy*c-res*b.vy)/PHY.m;
 b.vx+=ax*h;b.vy+=ay*h;
 b.om+=(PHY.lf*(fx*sd+fy*cd)-PHY.lr*ry)/PHY.iz*h;
 b.ax+=(ax*c+ay*s-b.ax)*Math.min(1,h*12);
 b.x+=b.vx*h;b.y+=b.vy*h;b.a+=b.om*h;
 if(!thr&&Math.hypot(b.vx,b.vy)<.3){b.vx=b.vy=b.om=0}}

/* dt 초만큼 진행. 남는 시간은 b.acc 에 모아, 화면 프레임이 달라도 결과가 같다 */
function phStep(b,inp,dt,sf=PHY_ROAD){b.acc+=dt;while(b.acc>=PHY.h-1e-9){phSub(b,inp,sf,PHY.h);b.acc-=PHY.h}return b}

/* 충격량: 접점 (px,py), 법선 n(=B→A). B 가 없으면 벽. 반환값 = 법선 접근 속도(m/s, 파손 판정용) */
function phImpulse(A,B,px,py,nx,ny){
 const rax=px-A.x,ray=py-A.y,rbx=B?px-B.x:0,rby=B?py-B.y:0,
  vx=A.vx-A.om*ray-(B?B.vx-B.om*rby:0), vy=A.vy+A.om*rax-(B?B.vy+B.om*rbx:0),vn=vx*nx+vy*ny;
 if(vn>=0)return 0;
 const k=(tx,ty)=>{const a=rax*ty-ray*tx,q=rbx*ty-rby*tx;return 1/PHY.m+a*a/PHY.iz+(B?1/PHY.m+q*q/PHY.iz:0)},
  put=(Jx,Jy)=>{A.vx+=Jx/PHY.m;A.vy+=Jy/PHY.m;A.om+=(rax*Jy-ray*Jx)/PHY.iz;if(B){B.vx-=Jx/PHY.m;B.vy-=Jy/PHY.m;B.om-=(rbx*Jy-rby*Jx)/PHY.iz}},
  j=-(1+PHY.rest)*vn/k(nx,ny),tx=-ny,ty=nx,vt=vx*tx+vy*ty,
  jt=Math.max(-PHY.fric*j,Math.min(PHY.fric*j,-vt/k(tx,ty)));
 put(j*nx+jt*tx,j*ny+jt*ty);return-vn}

/* 차체 = 길이 방향으로 놓은 원 3개 */
const phDots=b=>{const d=(PHY.len-PHY.wid)/2,c=Math.cos(b.a),s=Math.sin(b.a);return[-d,0,d].map(o=>[b.x+c*o,b.y+s*o])};
function phCollide(A,B){
 if((A.x-B.x)**2+(A.y-B.y)**2>PHY.len*PHY.len)return 0;/* 먼 차는 바로 제외 */
 let best=null;for(const p of phDots(A))for(const q of phDots(B)){const dx=p[0]-q[0],dy=p[1]-q[1],d=Math.hypot(dx,dy),o=PHY.wid-d;if(o>0&&d>1e-6&&(!best||o>best.o))best={o,nx:dx/d,ny:dy/d,px:(p[0]+q[0])/2,py:(p[1]+q[1])/2}}
 if(!best)return 0;const{o,nx,ny,px,py}=best;
 A.x+=nx*o/2;A.y+=ny*o/2;B.x-=nx*o/2;B.y-=ny*o/2;
 return phImpulse(A,B,px,py,nx,ny)}
/* 벽: (wx,wy) = 벽 위의 한 점, (nx,ny) = 트랙 안쪽을 향한 단위 법선 */
function phWall(b,wx,wy,nx,ny){
 let best=null;for(const p of phDots(b)){const o=PHY.wid/2-((p[0]-wx)*nx+(p[1]-wy)*ny);if(o>0&&(!best||o>best.o))best={o,p}}
 if(!best)return 0;b.x+=nx*best.o;b.y+=ny*best.o;
 return phImpulse(b,null,best.p[0]-nx*PHY.wid/2,best.p[1]-ny*PHY.wid/2,nx,ny)}

if(typeof module!=='undefined')module.exports={PHY,PHY_ROAD,phBody,phStep,phCollide,phWall};
