/* 비 오는 날 효과: 노면이 서서히 젖음 · 물보라 · 물보라에 가린 시야 (상수는 RFX)
   게임 거리(s)·속도(v)는 내부 값. 화면 길이 = s × GS */
const RFX={wetUp:.004,wetRain:.03,wetDry:.005,/* 젖는 속도(초당) = wetUp + wetRain×비 세기, 마르는 속도 */
 v0:60,v1:195,/* 물보라가 생기기 시작하는 속도 ~ 최대가 되는 속도 */
 len0:20,len1:75,half:24,/* 시야 방해 거리(게임 거리)와 좌우 폭 */
 spin:1.2,cut:.8,react:.5,pass:.25,pace:.012};/* 시야 방해가 최대(1)일 때: 스핀·숏컷 확률 증가, 판단 지연, 추월 시도 감소, 페이스 손실 */
const clamp01=v=>Math.max(0,Math.min(1,v));
function wetStep(dt){if(R.wet==null)R.wet=clamp01(R.rain*1.2);
 const t=clamp01(R.rain*1.3),rate=t>R.wet?RFX.wetUp+RFX.wetRain*R.rain:RFX.wetDry;
 R.wet+=Math.sign(t-R.wet)*Math.min(Math.abs(t-R.wet),rate*dt)}
/* 물보라 세기 0~1: 빠를수록 × 비가 많이 올수록 (비가 그쳐도 노면에 남은 물만큼 조금 남는다) */
const sprayOf=c=>c.dnf||c.inPit?0:clamp01((c.v-RFX.v0)/(RFX.v1-RFX.v0))*clamp01((R.rain*.75+(R.wet||0)*.25)/.85);
/* 앞차 물보라에 가린 정도 0~1: 가깝고 정면일수록 크다 */
function sprayBlind(c,a){if(!a)return 0;const S=sprayOf(a),L=RFX.len0+(RFX.len1-RFX.len0)*S,g=a.d-c.d,lat=Math.abs(a.off-c.off);
 return g>0&&g<L&&lat<RFX.half?S*(1-.6*g/L)*(1-.6*lat/RFX.half):0}
/* 마른 주행선: 차가 지나간 두 바퀴 자리의 물이 밀려난다. 지나간 만큼 '건조 기록'(A.d)에 쌓이고, 비가 오면 다시 차오른다.
   여기(DRYL)는 그림용. 접지력에 쓰는 기록은 아래 WGR 쪽이 따로 갖는다(화면 없이도 같은 결과가 나오게). 통과 1회당 걷어내는 비율(wheel·side), 비에 다시 차는 빠르기(fill), 가장 많이 걷혔을 때의 비율(max) */
const DRYL={wheel:.17,side:.045,ww:5.5,sw:18,fill:.1,every:2,max:.9,tint:.5,deep:.6,redraw:450};/* tint = 마른 자리에 얹는 옅은 회색(마른 아스팔트 색) 농도 */
/* 차가 q → p (월드 px) 로 움직인 구간을 기록한다 (rubber.js 의 rubMarks 가 부름) */
function wetPass(q,p){const A=R.wetArt;if(!A||(R.wet||0)<.02)return;const g=A.gd;
 g.lineCap='butt';
 const line=(o,w,al)=>{g.lineWidth=w;g.strokeStyle=`rgba(158,152,142,${al})`;/* 지울 때는 농도만, 색은 마른 자리 표시에 쓴다 */g.beginPath();g.moveTo(q[0]-Math.sin(q[2])*o,q[1]+Math.cos(q[2])*o);g.lineTo(p[0]-Math.sin(p[2])*o,p[1]+Math.cos(p[2])*o);g.stroke()};
 line(-4.5,DRYL.ww,DRYL.wheel);line(4.5,DRYL.ww,DRYL.wheel);line(0,DRYL.sw,DRYL.side);
 for(const u of A.P){const dx=u.x-p[0],dy=u.y-p[1],r=Math.max(u.ry,9);if(dx*dx+dy*dy<r*r)u.dry=Math.min(1,(u.dry||0)+DRYL.wheel)}}
/* 비가 오는 동안에는 걷어낸 자리에 물이 다시 고인다 */
function wetRefill(A){if(R.t<A.ft)A.ft=R.t;/* 다시보기 되감기 */const el=R.t-A.ft;if(el<DRYL.every)return;A.ft=R.t;
 const k=Math.min(.6,DRYL.fill*R.rain*el/DRYL.every);if(k<=0)return;const g=A.gd,c=A.d;
 g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-out';g.fillStyle=`rgba(0,0,0,${k})`;g.fillRect(0,0,c.width,c.height);g.restore();
 for(const u of A.P)if(u.dry)u.dry*=1-k}
/* ---------- 노면 건조도 → 접지력 ----------
   트랙을 길이 bin(게임 거리) × 옆 칸(lane px) 격자로 나눠, 차가 지나간 바퀴 자리가 마르는 정도 0~1 을 기록한다. 마른 노면(R.wet=0)에서는 아무 영향 없음.
   gain = 마른 자리의 접지 이득, loss = 주행선보다 덜 마른 곳의 접지 손실, slick = 비가 잦아든 뒤 남은 물 위의 마른 타이어(S·M·H) 추가 손실,
   spin = 주행선을 벗어났을 때 스핀·휠락 확률 증가, fear = AI 가 젖은 쪽 추월을 꺼리는 정도 */
const WGR={bin:20,lane:6,half:6,pass:.16,fill:.1,every:2,gain:.04,loss:.14,slick:.12,spin:6,fear:28};
function roadInit(){const n=Math.ceil(TL/WGR.bin),w=WGR.half*2+1;return R.road={TL,n,w,g:new Float32Array(n*w),t:R.t,used:false}}
const roadIdx=(Q,d)=>Math.min(Q.n-1,Math.floor((((d%TL)+TL)%TL)/WGR.bin));
function roadAdd(Q,i,off,v){const u=off/WGR.lane+WGR.half,k=Math.floor(u),f=u-k;
 for(const[j,s]of[[k,1-f],[k+1,f]])if(j>=0&&j<Q.w&&s>0){const p=i*Q.w+j;Q.g[p]+=(1-Q.g[p])*v*s}}
/* 그 자리가 마른 정도 0~1 */
function roadDry(d,off){const Q=R.road;if(!Q||!Q.used)return 0;const u=off/WGR.lane+WGR.half,k=Math.floor(u),f=u-k,p=roadIdx(Q,d)*Q.w,
 at=j=>j<0||j>=Q.w?0:Q.g[p+j];return at(k)*(1-f)+at(k+1)*f}
function roadStep(dt){if((R.wet||0)<.02){if(R.road&&R.road.used){R.road.g.fill(0);R.road.used=false}return}
 const Q=R.road&&R.road.TL===TL?R.road:roadInit();
 for(const c of R.cars){if(c.dnf||c.inPit||c.ps||c.d<0){c.rdi=null;continue}
  const i=roadIdx(Q,c.d);if(c.rdi==null||i===c.rdi){c.rdi=i;continue}
  for(let j=c.rdi,n=0;j!==i&&n<8;n++){j=(j+1)%Q.n;roadAdd(Q,j,c.off-4.5,WGR.pass);roadAdd(Q,j,c.off+4.5,WGR.pass)}
  c.rdi=i;Q.used=true}
 if(R.t<Q.t)Q.t=R.t;const el=R.t-Q.t;if(el>=WGR.every){Q.t=R.t;const k=1-Math.min(.6,WGR.fill*R.rain*el/WGR.every);if(k<1)for(let p=0;p<Q.g.length;p++)Q.g[p]*=k}}
/* 주행선과 비교해 덜 마른 정도 0~1 */
const roadOff=(d,off)=>Math.max(0,roadDry(d,RL(d,1))-roadDry(d,off));
/* 지금 위치의 접지 배율 (코너 한계·제동에 곱한다) */
function roadGrip(c){const w=R.wet||0;if(w<.02)return 1;const d=c.d+20,D=roadDry(d,c.off),
 left=c.tire=='I'||c.tire=='W'?0:Math.max(0,w*(1-.9*D)-Math.min(1,R.rain*1.3));/* 지금 내리는 비의 몫은 tyrePen 이 이미 반영 */
 return 1+w*(WGR.gain*D-WGR.loss*roadOff(d,c.off))-WGR.slick*left}
/* 스핀·휠락 확률 배율: 젖은 쪽 라인일수록 커진다 */
const roadRisk=c=>(R.wet||0)<.02?1:1+WGR.spin*R.wet*roadOff(c.d+20,c.off);
/* AI 가 옆 위치 x 로 추월을 고를 때의 감점 (공격적인 선수 aw 는 덜 꺼린다) */
const roadFear=(c,x,aw)=>(R.wet||0)<.02?0:WGR.fear*R.wet*roadOff(c.d+40,x)*(1.3-aw);
/* ---------- 그리기 ---------- */
let _mist=null;
function mist(){if(_mist)return _mist;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
 [[0,1],[.4,.65],[.7,.25],[1,0]].forEach(([t,a])=>r.addColorStop(t,`rgba(226,238,250,${a})`));g.fillStyle=r;g.fillRect(0,0,64,64);return _mist=c}
function sprayDraw(x,c){const S=sprayOf(c);if(S<.03||R.cd>0||R.done)return;
 const img=mist(),base=x.globalAlpha,len=30+150*S,t=performance.now()/1000,N=Math.round(7+9*S);
 for(let i=0;i<N;i++){const f=(i/N+t*2.2)%1,/* 0=차 바로 뒤, 1=끝. 뒤로 흘러가며 퍼지고 옅어진다 */
   u=12+f*len,w=12+f*(18+22*S),j=(i%2?1:-1)*(3+f*7)+Math.sin(i*7.3+c.num*3.1+t*5)*f*2.5,/* 좌우 바퀴에서 부채꼴로 퍼진다 */p=pt(c.d-u/GS,c.off+j);
  x.globalAlpha=base*.62*(.35+.65*S)*Math.min(1,f*8)*Math.pow(1-f,.8)*Math.min(1,S*2.5);x.drawImage(img,p[0]-w/2,p[1]-w/2,w,w)}
 x.globalAlpha=base}
/* 젖은 노면: 얼룩 → 전체 → 물웅덩이 순으로 겹쳐 서서히 젖어 보이게. 그림 3장은 처음 필요할 때 한 번만 만든다 */
function wetArt(){const B=R.bg,Z=Math.min(1,Math.sqrt(3e6/(B.w*B.h))),
  mk=()=>{const c=document.createElement('canvas');c.width=B.w*Z;c.height=B.h*Z;const g=c.getContext('2d');g.setTransform(Z,0,0,Z,-B.x*Z,-B.y*Z);g.lineCap=g.lineJoin='round';return[c,g]},
  [a,ga]=mk(),[b,gb]=mk(),[p,gp]=mk(),rn=seeded(4421),P=[],
  road=(g,off,w,col,s0=0,s1=TL)=>{g.beginPath();for(let s=s0,f=true;;s+=5){const v=Math.min(s,s1),q=pt(v,off);f?g.moveTo(q[0],q[1]):g.lineTo(q[0],q[1]);f=false;if(v==s1)break}g.lineWidth=w;g.strokeStyle=col;g.stroke()},
  blob=(g,s,off,rx,ry,col)=>{const q=pt(s,off);g.save();g.translate(q[0],q[1]);g.rotate(q[2]);g.scale(rx,ry);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,`rgba(${col})`);r.addColorStop(.6,`rgba(${col.replace(/[^,]+$/,m=>m*.6)})`);r.addColorStop(1,`rgba(${col.replace(/[^,]+$/,'0')})`);g.fillStyle=r;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()};
 for(let s=0;s<TL;s+=14)blob(ga,s+rn()*14,(rn()-.5)*48,14+rn()*26,6+rn()*9,'8,16,32,.42');
 road(gb,0,70,'rgba(10,22,44,.34)');
 for(let s=0;s<TL;s+=22){const o=(rn()-.5)*54,L=12+rn()*40;road(gb,o,.8+rn()*2,`rgba(170,200,235,${.05+rn()*.1})`,s,s+L)}/* 빛 반사 */
 for(let s=0;s<TL;s+=55){const o=(rn()<.5?-1:1)*(8+rn()*18),q=s+rn()*55,rx=9+rn()*18,ry=4+rn()*6;{const pp=pt(q,o);P.push({s:q,o,rx,ry,x:pp[0],y:pp[1],a:pp[2]})}blob(gp,q,o,rx,ry,'120,160,205,.42');blob(gp,q+2,o-1.5,rx*.45,ry*.3,'225,240,255,.4')}
 const[d,gd]=mk(),o=document.createElement('canvas');o.width=a.width;o.height=a.height;
 return{a,b,p,P,d,gd,o,go:o.getContext('2d'),ft:R.t,ct:0}}
/* 젖은 층 3장을 한 장(A.o)으로 합치고 마른 주행선만큼 지운다 */
function wetCompose(A,w){const g=A.go,c=A.o;g.globalCompositeOperation='source-over';g.clearRect(0,0,c.width,c.height);
 for(const[img,al]of[[A.a,clamp01(w*2.2)],[A.b,w],[A.b,w*DRYL.deep],[A.p,clamp01((w-.45)*1.9)]])/* A.b 를 한 번 더 = 젖은 도로를 더 짙게 */if(al>.01){g.globalAlpha=al;g.drawImage(img,0,0)}
 g.globalCompositeOperation='destination-out';g.globalAlpha=DRYL.max;g.drawImage(A.d,0,0);g.drawImage(A.d,0,0);/* 두 번 = 옅게 쌓인 곳도 또렷하게 */
 g.globalCompositeOperation='source-over';g.globalAlpha=DRYL.tint*clamp01(w*2);g.drawImage(A.d,0,0);g.globalAlpha=1}
function wetDraw(x,V,cw,ch){const w=R.wet||0;
 if(w<.02){const A=R.wetArt;if(A&&A.ct){/* 다 말랐으면 다음 비를 위해 기록을 비운다 */A.gd.save();A.gd.setTransform(1,0,0,1,0,0);A.gd.clearRect(0,0,A.d.width,A.d.height);A.gd.restore();for(const u of A.P)u.dry=0;A.ct=0}return}
 const A=R.wetArt||(R.wetArt=wetArt()),now=performance.now();wetRefill(A);
 if(!A.ct||now-A.ct>=DRYL.redraw){A.ct=now;wetCompose(A,w)}
 rubBlit(x,A.o,R.bg,V,cw,ch)}
