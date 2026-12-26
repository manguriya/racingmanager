/* 실제 해안선·지형 (terrain.js) · 그림 전용. citystyle.js 뒤에 로드. 해안은 랩 구간 [시작, 끝] 바깥쪽을 따라간다 (근사) */
const COAST={monaco:{a:.5,b:.9,gap:75,hill:1},baku:{a:.76,b:1.12,gap:105},singapore:{a:.66,b:.9,gap:90},jeddah:{a:.55,b:.97,gap:80,c:'#1f8f96'}};
for(const k in COAST)BIO_REAL[k]='city+city';          /* 기존의 일직선 바다는 끄고 아래 해안으로 바꾼다 */
RS.monaco=RS.monaco.filter(q=>q[0]!=='marina');
function coastShape(C){const P=[];for(let f=C.a;f<=C.b+1e-6;f+=.022){const s=(f%1)*TL,p=pt(s,0);let sd=1;const q=pt(s,60);if(rsInside(q[0],q[1]))sd=-1;P.push(pt(s,sd*(roB(s,sd)+C.gap)))}
 /* 바다 방향: 트랙 중심 → 해안 평균 */
 let mx=0,my=0;for(const p of P){mx+=p[0]/P.length;my+=p[1]/P.length}const dx=mx-BB.x-BB.w/2,dy=my-BB.y-BB.h/2,d=Math.hypot(dx,dy)||1,u=[dx/d,dy/d],far=(p,side)=>[p[0]+u[0]*3000-u[1]*side,p[1]+u[1]*3000+u[0]*side];
 const A=P[0],Z=P[P.length-1],sg=(Z[0]-A[0])*-u[1]+(Z[1]-A[1])*u[0]>0?1:-1;
 return P.concat([far(Z,1500*sg),far(A,-1500*sg)])}
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function segDist(P,x,y){let m=1e9;for(let i=1;i<P.length-2;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t))}return m}
function coastPaint(g,P,C,seed){const path=()=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()},line=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();P.slice(0,-2).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()},rn=seeded(seed);
 g.save();g.lineJoin='round';line(30,'#cbbf9f');path();g.fillStyle=C.c||'#1f6f96';g.fill();g.clip();line(70,'rgba(140,220,225,.28)');line(9,'#8c8473');
 for(let i=1;i<P.length-2;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;if(!inPoly(P,a[0]+dx/2+nx*8,a[1]+dy/2+ny*8)){nx=-nx;ny=-ny}
  for(let t=10;t<L;t+=19){const x=a[0]+dx*t/L,y=a[1]+dy*t/L,l=18+rn()*18;g.strokeStyle='#8a6f4d';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+nx*12,y+ny*12);g.stroke();
   g.strokeStyle=rn()<.85?'#f4f6f8':'#2d4668';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x+nx*14,y+ny*14);g.lineTo(x+nx*(14+l),y+ny*(14+l));g.stroke()}}
 g.restore()}
/* 내륙 언덕: 바다 반대쪽으로 갈수록 높아지는 능선 음영 */
function hillPaint(g,P){const n=P.length,u=[(P[n-2][0]-P[n-3][0])/3354,(P[n-2][1]-P[n-3][1])/3354],cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,R=Math.hypot(BB.w,BB.h)/2;
 g.save();g.lineCap='round';for(let k=0;k<5;k++){const d=R*.75+k*90;for(const[w,c,o]of[[34,'rgba(40,45,25,.2)',14],[20,'rgba(255,245,205,.2)',0]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let t=-1500;t<=1500;t+=100){const v=d+Math.sin(t/230+k*2)*38+o,x=cx-u[0]*v-u[1]*t,y=cy-u[1]*v+u[0]*t;t>-1500?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}g.restore()}
{const bake=biomeBake;biomeBake=function(x,id){const B=bake(x,id),C=COAST[rsKey()];if(!C)return B;const P=coastShape(C),wd=B.wd;
 B.wd=(a,b)=>inPoly(P,a,b)?-segDist(P,a,b):Math.min(wd(a,b),segDist(P,a,b));
 for(const g of[x,B.mid&&B.mid.cv.getContext('2d')])if(g){if(C.hill)hillPaint(g,P);coastPaint(g,P,C,B.seed+1801)}return B}}
/* 도로·울타리선이 바다를 지나가지 않게, 도로(-3e9)보다 위에 바다를 한 번 더 그린다 */
{const props=biomeProps;biomeProps=function(B,E){props(B,E);const C=COAST[rsKey()];if(C){const P=coastShape(C);E.sc.add(-2.5e9,g=>coastPaint(g,P,C,B.seed+1801))}}}
