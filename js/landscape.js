/* ---------- 조경 층 (배경을 구울 때만 실행 · 게임 난수 미사용) ----------
   ① lsLand : 경기장 밖을 실제 항공사진처럼 '구획'(밭·목초지·흙·숲)으로 나누고 생울타리·농로를 둔다
   ② lsVerge: 트랙 옆 잔디를 깎은 잔디로 이어 붙여 도로가 땅에 박혀 보이게 한다
   ③ lsBelt : 펜스 바깥 순환 관리도로 + 수림대 (실제 서킷 조경) */
const LS={w:210,h:160,jit:52,crown:12.5,
 /* wood: 이 값보다 잡음이 크면 숲 (작을수록 숲이 많음) · cols: 밭 색 · belt: 트랙 주변 나무 밀도 */
 b:{meadow:{wood:.57,belt:.5,cols:['#8aa656','#9fb366','#b9b06a','#7f9d4e','#a89a68','#93ab5c']},
  forest:{wood:.45,belt:.95,cols:['#6f9150','#7d9c58','#67894a','#8aa160']},
  mountain:{wood:.5,belt:.6,cols:['#7f9459','#8f9c63','#748a52','#9a9a70']},
  coast:{wood:.66,belt:.3,cols:['#a9ad6c','#bcb67a','#94a562','#c3ad7c','#b4b472']},
  lake:{wood:.52,belt:.6,cols:['#86a654','#99b262','#aeab66','#78994c']},
  desert:{wood:2,belt:0,cols:['#d9b985','#cfae7a','#e0c491','#c6a271','#d4b27e']},
  rural:{wood:.64,belt:.35,cols:['#c6b463','#739c4e','#9a805a','#8cac5c','#d0bd68','#5f8a46','#b19c6c']},
  tropical:{wood:.45,belt:.8,cols:['#5f9848','#74a852','#8fae58','#a58e62','#4f8a42']}}};
const lsCfg=id=>LS.b[String(id).split(/[+@]/)[0]];
const lsOn=id=>!TK().st&&!!lsCfg(id);
const lsNoise=(B,x,y)=>bnFbm(x/520+5.3,y/520-2.1,B.seed+501,3);
/* 구획 격자: 모서리를 이웃끼리 공유해 빈틈 없이 비뚤비뚤한 사각형이 된다 */
function lsCorner(B,i,j){const c=Math.cos(B.ang),s=Math.sin(B.ang),u=i*LS.w+(bnHash(i,j,B.seed+511)-.5)*LS.jit*2+(j&1)*LS.w*.37,v=j*LS.h+(bnHash(i,j,B.seed+512)-.5)*LS.jit;
 return[u*c-v*s,u*s+v*c]}
function lsKind(B,x,y){const C=lsCfg(B.id);return lsNoise(B,x,y)>C.wood?'wood':'field'}
/* 나무 한 그루 그림(왼쪽 위에서 빛 · 오른쪽 아래 그림자)을 미리 만들어 도장처럼 찍는다 */
const LS_CR=new Map();
function lsCrown(dark,mid,lit){const k=mid;let c=LS_CR.get(k);if(c)return c;c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),
 el=(a,b,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(a,b,r,0,7);g.fill()};
 g.fillStyle='rgba(8,20,6,.45)';g.beginPath();g.ellipse(39,40,20,17,.7,0,7);g.fill();
 el(28,27,19,dark);for(const[a,b,r]of[[22,24,11],[33,20,10],[37,31,10],[24,35,10]])el(a,b,r,mid);for(const[a,b,r]of[[20,20,7],[30,17,6],[24,28,5]])el(a,b,r,lit);
 LS_CR.set(k,c);return c}
const lsTrees=id=>id==='tropical'?[['#1c5a2c','#2f7c3a','#52a04a'],['#246432','#3d8a40','#66ae50']]:id==='mountain'?[['#1c3a28','#2b5236','#416c46'],['#24432c','#37603c','#507a4a']]:
 [['#24482a','#386636','#568646'],['#2d5030','#477439','#6c964c'],['#1f4030','#2f573c','#45724a'],['#3b5a2c','#5a7e38','#82a04c']];

function lsLand(x,B,L){if(!lsOn(B.id)||B.id==='desert')return;/* 사막은 원래의 모래·바위 지형이 실제에 가깝다 */const C=lsCfg(B.id),V=B.vn||vnBuild(B),R=L.lo?L.rect:B.near,ways=bnAccess(B).concat(V&&V.loops.length?vnPatrol(V):[]),/* 순찰로 위에는 나무를 심지 않는다 */
 c=Math.cos(B.ang),s=Math.sin(B.ang),uv=[[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1]].map(p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c]),
 i0=Math.floor(Math.min(...uv.map(p=>p[0]))/LS.w)-2,i1=Math.ceil(Math.max(...uv.map(p=>p[0]))/LS.w)+1,j0=Math.floor(Math.min(...uv.map(p=>p[1]))/LS.h)-1,j1=Math.ceil(Math.max(...uv.map(p=>p[1]))/LS.h)+1;
 const painted=(a,b)=>B.user.some(S=>bnStrokeDist(S,a,b)<S.R+12),wet=(a,b)=>B.wd(a,b)<34;
 const cells=[];for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const P=[lsCorner(B,i,j),lsCorner(B,i+1,j),lsCorner(B,i+1,j+1),lsCorner(B,i,j+1)],m=[(P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2];
  if(m[0]<R.x0-200||m[0]>R.x1+200||m[1]<R.y0-200||m[1]>R.y1+200)continue;if(P.concat([m]).some(p=>wet(p[0],p[1])||painted(p[0],p[1])))continue;
  const k=lsKind(B,m[0],m[1]),e=B.id==='mountain'?B.elev(m[0],m[1]):0;if(e>(k==='wood'?.66:.44))continue;/* 높은 곳은 바위·눈 그대로 */cells.push({i,j,P,m,k})}
 const path=P=>{x.beginPath();P.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()};
 x.save();x.lineJoin='round';
 /* 울타리 안쪽은 건드리지 않는다 */
 if(V&&V.loops.length){x.beginPath();x.rect(B.fx,B.fy,B.fw,B.fh);for(const lp of V.loops){lp.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}x.clip('evenodd')}
 for(const q of cells){const h=bnHash(q.i,q.j,B.seed+521),h2=bnHash(q.i,q.j,B.seed+522),col=C.cols[h*C.cols.length|0];
  path(q.P);x.fillStyle=q.k==='wood'?'#35552f':col;x.globalAlpha=q.k==='wood'?1:.93;x.fill();x.globalAlpha=1;
  if(q.k==='wood')continue;
  /* 밭고랑 · 풀 깎은 결 */
  if(h2<.62){x.save();path(q.P);x.clip();x.translate(q.m[0],q.m[1]);x.rotate(B.ang+(h2<.3?0:Math.PI/2));const step=h2%.1<.05?6:11;
   for(let v=-170;v<170;v+=step){x.fillStyle='rgba(60,44,16,.13)';x.fillRect(-190,v,380,step*.42);x.fillStyle='rgba(255,244,190,.09)';x.fillRect(-190,v+step*.5,380,step*.25)}x.restore()}
  else{x.save();path(q.P);x.clip();for(let n=0;n<9;n++){const a=q.m[0]+(bnHash(q.i*13+n,q.j,B.seed+523)-.5)*LS.w,b=q.m[1]+(bnHash(q.i,q.j*13+n,B.seed+524)-.5)*LS.h;
    x.drawImage(bnSoft(n%2?'rgba(70,100,36,.3)':'rgba(214,196,128,.3)'),a-34,b-26,68,52)}x.restore()}
  /* 경계: 농로 또는 생울타리 */
  path(q.P);if(h2>.82){x.lineWidth=8;x.strokeStyle=B.id==='desert'?'#b7966a':'#bfae86';x.stroke()}else{x.lineWidth=2.2;x.strokeStyle='rgba(58,70,32,.35)';x.stroke()}}
 x.restore();
 /* 입체: 숲 수관과 생울타리 (울타리 밖에만) */
 const T=lsTrees(B.id).map(a=>lsCrown(...a)),free=(a,b,r)=>(!B.out||B.out(a,b)>r+8)&&!wet(a,b)&&!bnNear(ways,a,b,r+8),
  stamp=(a,b,r,t)=>x.drawImage(T[t%T.length],a-r*1.45,b-r*1.45,r*3.2,r*3.2);
 const sp=LS.crown,list=[];
 for(const q of cells){const[p0,p1,p2,p3]=q.P;
  if(q.k==='wood'){const nu=Math.ceil(LS.w/sp),nv=Math.ceil(LS.h/sp),sp_=bnHash(q.i>>1,q.j>>1,B.seed+531)*4|0;
   for(let v=0;v<=nv;v++)for(let u=0;u<=nu;u++){const h=bnHash(q.i*97+u,q.j*89+v,B.seed+532),fu=(u+h-.5)/nu,fv=(v+(h*7%1)-.5)/nv,
     a=(p0[0]*(1-fu)+p1[0]*fu)*(1-fv)+(p3[0]*(1-fu)+p2[0]*fu)*fv,b=(p0[1]*(1-fu)+p1[1]*fu)*(1-fv)+(p3[1]*(1-fu)+p2[1]*fu)*fv,r=5.6+(h*13%1)*4;
     if(free(a,b,r))list.push([a,b,r,h<.8?sp_:sp_+1])}}
  else if(B.id!=='desert'){for(const[A,Z,e]of[[p0,p1,0],[p0,p3,1]]){if(bnHash(q.i,q.j,B.seed+540+e)>.3)continue;const l=Math.hypot(Z[0]-A[0],Z[1]-A[1]);
    for(let d=0;d<l;d+=9){const h=bnHash(q.i*31+d|0,q.j*17+e,B.seed+541),a=A[0]+(Z[0]-A[0])*d/l+(h-.5)*5,b=A[1]+(Z[1]-A[1])*d/l+((h*9%1)-.5)*5,r=3.8+h*3.4;if(free(a,b,r))list.push([a,b,r,h*4|0])}}}}
 list.sort((a,b)=>a[1]-b[1]);for(const t of list)stamp(t[0],t[1],t[2],t[3])}

/* 트랙 옆 깎은 잔디: 트랙 둘레에서 바깥으로 점점 옅어지는 띠 + 진행 방향 줄무늬 */
function lsVerge(x,B){if(!lsOn(B.id))return;const L=vnLawn(B.id),desert=B.id==='desert';
 /* 인필드: 마른 풀 · 짙은 풀 · 맨흙 얼룩 (울타리 안 잔디가 한 색 판처럼 보이지 않게) */
 const V=B.vn;if(V&&V.loops.length){x.save();x.beginPath();for(const lp of V.loops){lp.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}x.clip('evenodd');
  const rn=seeded(B.seed+561),cols=desert?['rgba(150,112,68,.3)','rgba(246,224,170,.35)']:['rgba(176,164,92,.42)','rgba(52,92,36,.34)','rgba(150,124,84,.32)'],n=Math.round((BB.w+600)*(BB.h+600)/15000);
  for(let i=0;i<n;i++){const a=BB.x-300+rn()*(BB.w+600),b=BB.y-300+rn()*(BB.h+600),r=18+rn()*55;x.drawImage(bnSoft(cols[rn()*cols.length|0]),a-r,b-r*.7,r*2,r*1.4)}x.restore()}
 const trace=()=>{x.beginPath();for(let s=0;s<TL;s+=4){const p=pos(s);s?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.closePath()};
 x.save();x.lineJoin='round';trace();x.strokeStyle=desert?'#cdb185':L[1];
 for(const[w,a]of[[178,.16],[152,.24],[132,.38],[116,.6]]){x.globalAlpha=a;x.lineWidth=w;x.stroke()}
 if(!desert){x.globalAlpha=.13;x.strokeStyle='#f2ffc8';x.lineWidth=128;x.setLineDash([26,26]);x.stroke();x.setLineDash([])}
 x.restore()}

/* 펜스 밖 순환 관리도로 + 수림대 */
function lsBelt(x,B,{sc,free,take,inRo,skip}){if(!lsOn(B.id))return;const C=lsCfg(B.id),V=B.vn,
 net=(V&&V.net||[]).flatMap(P=>rnResample(P,8)),
 busy=(a,b,m)=>V&&V.loops.length&&((V.onSite&&V.onSite(a,b,m))||vnS(V,a,b)<m+8/* 울타리에 걸치지 않게 */||net.some(p=>Math.abs(p[0]-a)<m+9&&Math.abs(p[1]-b)<m+9)||(V.portals||[]).some(q=>Math.hypot(q[0]-a,q[1]-b)<m+30));
 x.save();x.lineJoin=x.lineCap='round';
 const laid=[];/* 이미 놓인 관리도로 [x,y,s]: 다른 구간의 길과 나란히 겹쳐 그리지 않는다 */
 for(const sd of[-1,1]){const runs=[];let run=[];const end=()=>{if(run.length>14){runs.push(run);for(const p of run)laid.push(p)}run=[]};
  for(let s=0;s<TL;s+=8/GS){const o=roB(s,sd)+17,p=pt(s,sd*o),twin=laid.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<24&&Math.min(Math.abs(q[3]-s),TL-Math.abs(q[3]-s))>80);
   if(twin||skip(s,sd)||inRo(p[0],p[1],13)||busy(p[0],p[1],13)||B.wd(p[0],p[1])<14)end();else run.push([p[0],p[1],p[2],s])}end();
  for(const R of runs){x.beginPath();R.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=10.5;x.strokeStyle='rgba(70,66,48,.35)';x.stroke();x.lineWidth=8;x.strokeStyle='#b3ab94';x.stroke()}}
 x.restore();
 if(!C.belt)return;
 const T=lsTrees(B.id).map(a=>lsCrown(...a)),got=[];
 for(const sd of[-1,1])for(let s=0;s<TL;s+=11/GS){if(skip(s,sd))continue;
  for(let k=0;k<4;k++){const h=bnHash(s*GS|0,sd*7+k,B.seed+551),o=roB(s,sd)+34+k*13+h*8,p=pt(s+(h*5%1-.5)*9,sd*o),a=p[0],b=p[1],r=5+(h*11%1)*4.2;
   /* 덩어리로 심고 사이는 비운다 (관중 시야 · 실제 조경) */
   if(bnFbm(a/190,b/190,B.seed+552,2)<.68-C.belt*.34||inRo(a,b,r+9)||busy(a,b,r+4)||B.wd(a,b)<r+20||!free(a,b,r,r*1.4))continue;got.push([a,b,r,h*31|0])}}
 for(const[a,b,r,t]of got){take(a,b,r*.4);const im=T[t%T.length],lift=r*.7;sc.add(b,g=>bnOnBldg(sc,a,b,r*.6)||g.drawImage(im,a-r*1.45,b-r*1.45-lift,r*3.2,r*3.2));sc.shadow([[a-r*.6,b],[a,b-r*.4],[a+r*.6,b],[a,b+r*.4]],8)}}
