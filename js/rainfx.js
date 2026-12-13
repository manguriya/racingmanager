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
 return{a,b,p,P}}
function wetDraw(x){const w=R.wet||0;if(w<.02)return;const A=R.wetArt||(R.wetArt=wetArt()),B=R.bg;
 for(const[img,al]of[[A.a,clamp01(w*2.2)],[A.b,w],[A.p,clamp01((w-.45)*1.9)]])if(al>.01){x.globalAlpha=al;x.drawImage(img,B.x,B.y,B.w,B.h)}x.globalAlpha=1}
