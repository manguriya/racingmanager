/* 실제 해안선·지형 (terrain.js) · 그림 전용. citystyle.js 뒤에 로드. 해안은 랩 구간 [시작, 끝] 바깥쪽을 따라간다 (근사) */
const COAST={monaco:{a:.5,b:.9,gap:75,hill:1},baku:{a:.76,b:1.12,gap:105},singapore:{a:.66,b:.9,gap:90},jeddah:{a:.55,b:.97,gap:80,c:'#1f8f96'}};
for(const k in COAST)BIO_REAL[k]='city+city';          /* 기존의 일직선 바다는 끄고 아래 해안으로 바꾼다 */
RS.monaco=RS.monaco.filter(q=>q[0]!=='marina');
/* 해안선 = 바다 방향 u 에서 트랙·피트·관중석 전체를 감싸는 한 줄. 옆으로 지도 끝까지 이어져 잘린 변이 없다 */
function coastShape(C){const R=[];for(let f=C.a;f<=C.b+1e-6;f+=.022)R.push(pt((f%1)*TL,0));
 const cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,mx=R.reduce((a,p)=>a+p[0],0)/R.length-cx,my=R.reduce((a,p)=>a+p[1],0)/R.length-cy,d=Math.hypot(mx,my)||1,u=[mx/d,my/d],
  L=p=>[(p[1]-cy)*u[0]-(p[0]-cx)*u[1],(p[0]-cx)*u[0]+(p[1]-cy)*u[1]],W=(t,v)=>[cx+u[0]*v-u[1]*t,cy+u[1]*v+u[0]*t],Q=[];
 for(let s=0;s<TL;s+=30){Q.push(L(pt(s,roB(s,1))));Q.push(L(pt(s,-roB(s,-1))))}
 const PL=pitG();for(let s=PL.a;s<=PL.z;s+=30)Q.push(L(pt(s,PL.side*236)));
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'];for(let s=q.at-q.len/2;s<=q.at+q.len/2;s+=30)Q.push(L(pt(s,q.side*(c.r0+standRows(q)*c.dr))))}
 const lo=Math.min(...Q.map(q=>q[0])),hi=Math.max(...Q.map(q=>q[0])),need=[];
 for(let t=-3600;t<=3600;t+=60){const at=Math.max(lo,Math.min(hi,t));need.push(Math.max(...Q.filter(q=>Math.abs(q[0]-at)<130).map(q=>q[1]),-1e9))}
 const base=need.map((v,i)=>v>-1e8?v:need[i-1]||0);let m=base.slice();for(let k=0;k<6;k++)m=m.map((v,i)=>Math.max(base[i],((m[i-1]??v)+v+(m[i+1]??v))/3));
 const P=m.map((v,i)=>{const t=-3600+i*60;return W(t,v+C.gap+Math.sin(t/310)*14+Math.sin(t/127)*7)});
 P.push(W(3600,6000),W(-3600,6000));P.u=u;const tr=R.map(p=>L(p)[0]);P.boat=p=>{const t=L(p)[0];return t>Math.min(...tr)&&t<Math.max(...tr)};return P}
const inPoly=(P,x,y)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function segDist(P,x,y){let m=1e9;for(let i=1;i<P.length-2;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t))}return m}
function coastPaint(g,P,C,seed){const path=()=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()},line=(w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();P.slice(0,-2).forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()},rn=seeded(seed);
 g.save();g.lineJoin='round';line(30,'#cbbf9f');path();g.fillStyle=C.c||'#1f6f96';g.fill();g.clip();line(70,'rgba(140,220,225,.28)');line(9,'#8c8473');
 for(let i=1;i<P.length-2;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;let nx=-dy/L,ny=dx/L;if(!inPoly(P,a[0]+dx/2+nx*8,a[1]+dy/2+ny*8)){nx=-nx;ny=-ny}
  for(let t=10;t<L;t+=21){const x=a[0]+dx*t/L,y=a[1]+dy*t/L,l=18+rn()*18;if(!P.boat([x,y])||rn()<.35)continue;g.strokeStyle='#8a6f4d';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+nx*12,y+ny*12);g.stroke();
   g.strokeStyle=rn()<.85?'#f4f6f8':'#2d4668';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(x+nx*14,y+ny*14);g.lineTo(x+nx*(14+l),y+ny*(14+l));g.stroke()}}
 /* 물결 */
 g.strokeStyle='rgba(210,240,250,.16)';g.lineWidth=2;g.beginPath();for(let i=0;i<900;i++){const x=BB.x-900+rn()*(BB.w+1800),y=BB.y-800+rn()*(BB.h+1600);g.moveTo(x,y);g.lineTo(x+10+rn()*18,y)}g.stroke();
 g.restore()}
/* 내륙 언덕: 바다 반대쪽으로 갈수록 높아지는 능선 음영 */
function hillPaint(g,P){const n=P.length,u=P.u,cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,R=Math.hypot(BB.w,BB.h)/2;
 g.save();g.lineCap='round';for(let k=0;k<5;k++){const d=R*.75+k*90;for(const[w,c,o]of[[34,'rgba(40,45,25,.2)',14],[20,'rgba(255,245,205,.2)',0]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(let t=-1500;t<=1500;t+=100){const v=d+Math.sin(t/230+k*2)*38+o,x=cx-u[0]*v-u[1]*t,y=cy-u[1]*v+u[0]*t;t>-1500?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}}g.restore()}
{const bake=biomeBake;biomeBake=function(x,id){const B=bake(x,id),C=COAST[rsKey()];if(!C)return B;const P=coastShape(C),wd=B.wd;
 B.wd=(a,b)=>inPoly(P,a,b)?-segDist(P,a,b):Math.min(wd(a,b),segDist(P,a,b));
 for(const g of[x,B.mid&&B.mid.cv.getContext('2d')])if(g){if(C.hill)hillPaint(g,P);coastPaint(g,P,C,B.seed+1801)}return B}}
/* 도로·울타리선이 바다를 지나가지 않게, 도로(-3e9)보다 위에 바다를 한 번 더 그린다 */
{const props=biomeProps;biomeProps=function(B,E){props(B,E);const C=COAST[rsKey()];if(C){const P=coastShape(C);E.sc.add(-2.5e9,g=>coastPaint(g,P,C,B.seed+1801))}}}
/* 트랙 미리보기: 배경 그림 바깥(회색)이 보이지 않게 화면 범위를 묶는다 */
{const draw=teRvDraw;teRvDraw=function(cv){const o=TE.rv,c=cv||$('#teRvC');if(o&&c&&o.bk.w){const b=o.bk,V=o.view,a=c.height/c.width;V.hw=Math.min(V.hw,b.w/2,b.h/2/a);V.cx=Math.max(b.x+V.hw,Math.min(b.x+b.w-V.hw,V.cx));V.cy=Math.max(b.y+V.hw*a,Math.min(b.y+b.h-V.hw*a,V.cy))}draw(cv)}}
