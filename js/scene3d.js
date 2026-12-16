/* ---------- 경기장 입체(2.5D) 표현 ----------
   화면 위쪽을 '높이' 방향으로 본다: 높이 z 인 점은 (x, y-z). 빛은 왼쪽 위 → 그림자는 오른쪽 아래.
   bake() 안에서 건물·관중석·나무·펜스를 s3.add 로 모았다가 s3.flush 에서 그림자 → 먼 것부터(y 순서) 그린다.
   그림만 바뀌고 시뮬레이션·세이브는 그대로 */
const S3={tilt:.32,/* 높이가 화면에 드러나는 정도: 0 = 완전 탑뷰, 1 = 이전의 비스듬한 시점 */sx:.32,sy:.24,sh:'rgba(8,14,8,.26)'};
/* ---------- 햇빛: 모든 그림자의 방향·진하기는 여기만 본다 ----------
   방향은 왼쪽 위 빛 → 오른쪽 아래 (.8,.6) 하나. k: 1 = 맑음(선명) … 0 = 흐림·비(옅음) */
const SUN={k:1};
const shA=a=>+(a*(.25+.95*SUN.k)).toFixed(3),shC=(a,rgb='0,0,0')=>`rgba(${rgb},${shA(a)})`;
/* 회전·반전된 좌표계 안에서도 화면 기준 (dx,dy) 쪽이 되도록 지역 좌표로 바꾼다 */
function sunLocal(x,dx,dy){const m=x.getTransform(),det=m.a*m.d-m.b*m.c||1,k=Math.sqrt(Math.abs(det))/det;return[(m.d*dx-m.c*dy)*k,(m.a*dy-m.b*dx)*k]}
/* 날씨(구름 R.cl · 비 R.rain) → k. 4단계이고, 경계에서 깜빡이지 않게 여유를 둔다. 바뀌면 true */
function sunUpdate(){const raw=Math.max(0,Math.min(1,1-((R.cl||0)-.15)*1.2-(R.rain||0)*3));/* 그림자를 바꾸려면 배경 전체를 다시 구워야 해서(화면이 잠깐 멈춤) 눈에 띄게 달라질 때만(2단계 이상), 그리고 직전 변경에서 40초 지난 뒤에만 바꾼다 */
 if(Math.abs(raw-SUN.k)<.5&&!(raw===1&&SUN.k<.5))return false;
 const nw=performance.now();if(R.sunT&&nw-R.sunT<40000)return false;
 const k=Math.round(raw*3)/3;if(k===SUN.k)return false;SUN.k=k;R.sunT=nw;S3.sh=shC(.26,'8,14,8');if(CROWD_ATLAS)CROWD_ATLAS.width=CROWD_ATLAS.height=0;CROWD_ATLAS=null;return true}
const s3Shade=(c,f)=>{const n=parseInt(c.slice(1,7),16),v=k=>Math.max(0,Math.min(255,Math.round(((n>>k)&255)*f)));return`rgb(${v(16)},${v(8)},${v(0)})`};
/* 지역 좌표(lx=진행 방향, ly=오른쪽) → 월드 */
const s3Frame=(px,py,a)=>{const c=Math.cos(a),s=Math.sin(a);return(lx,ly)=>[px+c*lx-s*ly,py+s*lx+c*ly]};
const s3Quad=(F,x0,y0,x1,y1)=>[F(x0,y0),F(x1,y0),F(x1,y1),F(x0,y1)];
function s3Poly(x,P,col,z=0){z*=S3.tilt;x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]-z):x.moveTo(p[0],p[1]-z));x.closePath();x.fillStyle=col;x.fill()}
/* 바닥 사각형 P(4점)를 z0~z1 로 세운 기둥. face(i, at) = i번째 벽이 보일 때 장식 (at(u,v): u 가로 0~1, v 높이 0~1) */
function s3Prism(x,P,z0,z1,wall,top,face){
 const Z1=z1;z0*=S3.tilt;z1*=S3.tilt;
 const cx=(P[0][0]+P[2][0])/2,cy=(P[0][1]+P[2][1])/2,vis=[];
 for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];let nx=b[1]-a[1],ny=a[0]-b[0];
  if(nx*((a[0]+b[0])/2-cx)+ny*((a[1]+b[1])/2-cy)<0){nx=-nx;ny=-ny}
  const L=Math.hypot(nx,ny)||1;if(ny/L>.03)vis.push({i,a,b,nx:nx/L,ny:ny/L})}
 vis.sort((p,q)=>p.a[1]+p.b[1]-q.a[1]-q.b[1]);
 for(const w of vis){const{a,b}=w,col=s3Shade(wall,.72-.2*w.nx);
  x.beginPath();x.moveTo(a[0],a[1]-z0);x.lineTo(b[0],b[1]-z0);x.lineTo(b[0],b[1]-z1);x.lineTo(a[0],a[1]-z1);x.closePath();x.fillStyle=col;x.fill();x.strokeStyle=col;x.lineWidth=.5;x.stroke();
  if(face)face(w.i,(u,v)=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-z0-(z1-z0)*v])}
 if(top)s3Poly(x,P,top,Z1)}
function s3Scene(){const D=[],Sh=[];return{
 add(y,fn){D.push([y,D.length,fn])},
 /* 바닥 다각형이 높이 h 만큼 만드는 그림자 */
 shadow(P,h){Sh.push([P,h])},
 flush(x){x.save();x.fillStyle=S3.sh;
  for(const[P,h]of Sh){const dx=h*S3.sx,dy=h*S3.sy,pts=P.concat(P.map(p=>[p[0]+dx,p[1]+dy])).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),
    cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const H=[];for(const p of L){while(H.length>1&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}H.pop();return H};
   s3Poly(x,half(pts).concat(half(pts.slice().reverse())),S3.sh)}
  x.restore();D.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);for(const d of D){x.save();d[2](x);x.restore()}D.length=Sh.length=0}}}
/* 나무: 줄기 + 둥근 잎 덩어리(빛 받는 쪽이 밝게) */
function s3Tree(sc,a,b,r,dark){const h=r*1.15*S3.tilt;
 sc.add(b,x=>{x.fillStyle=shC(.3,'8,20,8');x.beginPath();x.ellipse(a+r*.66,b+r*.5,r*1.05,r*.6,.64,0,7);x.fill();
  x.fillStyle='#5a4028';x.fillRect(a-r*.14,b-h,r*.28,h);
  for(const[dx,dy,k,col]of[[0,0,1,dark?'#285a31':'#336b36'],[-.18,-.3,.76,dark?'#397a3f':'#4a8a45'],[-.34,-.54,.42,dark?'#55964f':'#6aab58']]){x.fillStyle=col;x.beginPath();x.arc(a+dx*r,b-h+dy*r,r*k,0,7);x.fill()}})}
/* 타이어 방호벽 한 묶음 */
function s3Tyres(sc,p,col,r=4){sc.add(p[1],x=>{x.fillStyle=shC(.26);x.beginPath();x.ellipse(p[0]+2.2,p[1]+1.65,r+.6,r*.75,.64,0,7);x.fill();
 for(let k=0;k<3;k++){x.fillStyle=k%2?'#2a2c30':'#17181b';x.beginPath();x.arc(p[0],p[1]-k*2.4*S3.tilt,r,0,7);x.fill()}
 x.fillStyle=col;x.beginPath();x.arc(p[0],p[1]-6*S3.tilt,r*.6,0,7);x.fill();x.fillStyle='#111';x.beginPath();x.arc(p[0],p[1]-6*S3.tilt,1,0,7);x.fill()})}
/* 안전 펜스 한 칸: 기둥 + 철망 + 윗줄 */
function s3Fence(sc,p,q,H){const h=H*S3.tilt;sc.add((p[1]+q[1])/2,x=>{s3Poly(x,[p,q,[q[0],q[1]-h],[p[0],p[1]-h]],'rgba(205,212,222,.2)');
 x.strokeStyle='#aeb4bd';x.lineWidth=1;x.beginPath();x.moveTo(p[0],p[1]-h);x.lineTo(q[0],q[1]-h);x.moveTo(p[0],p[1]-h*.5);x.lineTo(q[0],q[1]-h*.5);x.stroke();
 x.strokeStyle='#4a505a';x.lineWidth=1.6;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0],p[1]-h-.4);x.stroke()})}
