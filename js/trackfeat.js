/* ---------- 전용 구간: 시케인 · 헤어핀 (trackfeat.js · 2026-12-27) ----------
   트랙 데이터 features[] 의 구간은 '점 찍고 평균내기' 대신 여기서 모양을 직접 만든다. 도로·방호벽·노면·탈출로를 한 데이터가 정하고
   자동 런오프·충격 흡수재·색 띠는 그 구간에 관여하지 않는다.
   좌표: 구간 시작점 기준 [along, right] — along = 진입 방향 앞, right = 진행 방향 오른쪽. 단위 = 화면 px (도로 폭 71).
   { type:'chicane', from, to (점 순서 비율 0~1),
     nodes:[[along,right,반경],…,[along,right]]   꺾는 점과 둥글림 반경. 마지막 점에서 원래 코스(to)로 곡선 연결
     또는 type:'hairpin', center:[along,right], radius, turn:1(우)|-1(좌)   원을 감아 도는 모양
     escape:{from,straight,join,half, drive:[[along,right],…], blocks:[[along,right0,right1],…]},
     walls:{left:[[along,right],…], right:[…]},  tyres:[{side,from,to,rows}],
     ground:[{k:'a'(포장)|'g'(자갈)|'p'(초록 도색), p:[[along,right],…]} | {k, side, off:[안,밖], along:[a,b]}] } */
const FT_RMIN=48;
const ftLen=P=>P.reduce((m,p,i)=>i?m+Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1]):0,0);
function ftEven(P,n){const C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
 const L=C[C.length-1],o=[];let j=0;for(let k=0;k<n;k++){const s=L*k/(n-1);while(j<P.length-2&&C[j+1]<s)j++;const f=(s-C[j])/(C[j+1]-C[j]||1);o.push([P[j][0]+(P[j+1][0]-P[j][0])*f,P[j][1]+(P[j+1][1]-P[j][1])*f])}return o}
/* 두 점과 그 방향을 잇는 곡선 */
function ftHermite(a,ha,b,hb,n=60){const m=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[Math.cos(ha)*m,Math.sin(ha)*m],v=[Math.cos(hb)*m,Math.sin(hb)*m];
 return[...Array(n+1)].map((_,i)=>{const t=i/n,t2=t*t,t3=t2*t;return[0,1].map(j=>(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*u[j]+(3*t2-2*t3)*b[j]+(t3-t2)*v[j])})}
/* 꺾은 선의 모서리를 지정한 반경의 원호로. apex = 원호 가운데가 몇 번째 점인지 */
function ftFillet(P){const out=[P[0].slice(0,2)],apex=[];
 for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],h1=Math.atan2(b[1]-a[1],b[0]-a[0]),h2=Math.atan2(c[1]-b[1],c[0]-b[0]),th=Math.atan2(Math.sin(h2-h1),Math.cos(h2-h1)),
   half=Math.min(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]))*(i>1&&i<P.length-2?.5:.95),R=Math.max(FT_RMIN,b[2]||60),T=Math.tan(Math.abs(th)/2),t=Math.min(R*T,half),r=t/(T||1),sg=Math.sign(th)||1,
   s=[b[0]-Math.cos(h1)*t,b[1]-Math.sin(h1)*t],o=[s[0]-Math.sin(h1)*r*sg,s[1]+Math.cos(h1)*r*sg],a0=Math.atan2(s[1]-o[1],s[0]-o[0]);
  for(let k=0;k<=24;k++){const q=a0+th*k/24;out.push([o[0]+Math.cos(q)*r,o[1]+Math.sin(q)*r]);if(k===12)apex.push(out.length-1)}}
 out.push(P[P.length-1].slice(0,2));return{P:out,apex}}
/* 구간 중심선 (화면 px). A,hA = 시작점·방향, B,hB = 끝점·방향 */
function ftPath(F,A,hA,B,hB,loc,orig){
 if(F.type==='hairpin'){const C=loc(F.center[0],F.center[1]),r=Math.max(FT_RMIN,F.radius),sg=F.turn<0?-1:1,
   tan=(P,k)=>{const D=Math.hypot(C[0]-P[0],C[1]-P[1]),h=Math.atan2(C[1]-P[1],C[0]-P[0])-k*sg*Math.asin(Math.min(1,r/D)),L=Math.sqrt(Math.max(0,D*D-r*r));return{p:[P[0]+Math.cos(h)*L,P[1]+Math.sin(h)*L],h}},
   i=tan(A,1),o=tan(B,-1),a0=Math.atan2(i.p[1]-C[1],i.p[0]-C[0]);let sw=(Math.atan2(o.p[1]-C[1],o.p[0]-C[0])-a0)*sg;sw=((sw%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
  const arc=[...Array(61)].map((_,k)=>{const q=a0+sg*sw*k/60;return[C[0]+Math.cos(q)*r,C[1]+Math.sin(q)*r]}),p1=ftHermite(A,hA,i.p,i.h),p2=ftHermite(o.p,o.h+Math.PI,B,hB);
  return{P:p1.concat(arc.slice(1),p2.slice(1)),apex:[p1.length+29]}}
 const N=F.nodes.map(q=>[...loc(q[0],q[1]),q[2]]),f=ftFillet([A,...N]),e=N[N.length-1],p=N.length>1?N[N.length-2]:A,he=Math.atan2(e[1]-p[1],e[0]-p[0]);
 if(!F.merge)return{P:f.P.concat(ftHermite(e,he,B,hB).slice(1)),apex:f.apex};
 /* merge: 마지막 점 뒤로는 원래 코스를 옆으로 민 선을 따라가며 서서히 겹친다 (뒤의 큰 코너 모양이 그대로 남는다) */
 const last=F.nodes[F.nodes.length-1],ca=Math.cos(hA),sa=Math.sin(hA),al=p=>(p[0]-A[0])*ca+(p[1]-A[1])*sa,rt=p=>-(p[0]-A[0])*sa+(p[1]-A[1])*ca,
  i0=Math.max(1,orig.findIndex(p=>al(p)>=last[0])),R=orig.slice(i0),C=[0];for(let i=1;i<R.length;i++)C.push(C[i-1]+Math.hypot(R[i][0]-R[i-1][0],R[i][1]-R[i-1][1]));
 const off=last[1]-rt(R[0]),tail=R.map((p,i)=>{const a=orig[i0+i-1],b=orig[Math.min(orig.length-1,i0+i+1)],h=Math.atan2(b[1]-a[1],b[0]-a[0]),k=off*(1-sm01(C[i]/C[C.length-1]));return[p[0]-Math.sin(h)*k,p[1]+Math.cos(h)*k]});
 /* 꺾는 점을 고친 구간: 마지막 점과 원래 코스의 이음새를 곡선으로 (방향이 갑자기 바뀌지 않게) */
 let j=1;if(F.edited){while(j<tail.length-2&&C[j]<110)j++;const a=tail[j-1],b=tail[j+1];return{P:f.P.concat(ftHermite(e,he,tail[j],Math.atan2(b[1]-a[1],b[0]-a[0])).slice(1),tail.slice(j+1)),apex:f.apex}}
 return{P:f.P.concat(tail.slice(1)),apex:f.apex}}
/* buildTrack: d(배율 전 중심선 점)에서 구간을 바꿔 넣는다. 점 개수는 그대로라 start·cornerAt·bridges 의 '점 순서 비율'이 유지된다 */
function ftShape(d,list){const M=d.length,out=[];
 for(const F of list||[]){if(F.keep)continue;/* 예전 '자동 적용'으로 저장된 구간은 무시 */const i1=Math.round(F.from*M),i2=Math.round(F.to*M);if(!(i1>8&&i2<M-8&&i2-i1>30))continue;
  const W=p=>[p[0]*GS,p[1]*GS],A=W(d[i1]),B=W(d[i2]),a0=W(d[i1-4]),b1=W(d[i2+4]),hA=Math.atan2(A[1]-a0[1],A[0]-a0[0]),hB=Math.atan2(b1[1]-B[1],b1[0]-B[0]),
   loc=(a,r)=>[A[0]+Math.cos(hA)*a-Math.sin(hA)*r,A[1]+Math.sin(hA)*a+Math.cos(hA)*r];
  const path=ftPath(F,A,hA,B,hB,loc,d.slice(i1,i2+1).map(W)),n=i2-i1+1,even=ftEven(path.P,n),total=ftLen(path.P);
  for(let k=1;k<n-1;k++)d[i1+k]=[even[k][0]/GS,even[k][1]/GS];
  out.push({F,i1,i2,A,hA,loc,apex:path.apex.map(i=>(i1+ftLen(path.P.slice(0,i+1))/total*(n-1))/M),M})}
 return out}
/* cornerAt 중 구간 안의 것은 새 꼭짓점으로 바꾼다 */
const ftCorners=(ca,L)=>Array.isArray(ca)?L.reduce((c,q)=>c.filter(f=>f<q.F.from||f>q.F.to).concat(q.apex),ca):ca;
/* 시작선(S0)이 정해진 뒤: 게임 거리 구간 za~zz */
function ftDone(L,cum,s0){const tl=cum[cum.length-1];for(const q of L){q.za=((cum[q.i1]-s0)%tl+tl)%tl;q.zz=q.za+cum[q.i2]-cum[q.i1];const M=cum.length-1;q.ap=q.apex.map(u=>((cum[Math.round(u*M)%M]-s0)%tl+tl)%tl)}return L}
/* ---------- 게임 중 조회 ---------- */
const ftList=()=>TW.feat||[];
const ftAt=s=>{if(!TW.feat||!TW.feat.length)return null;const x=((s%TL)+TL)%TL;return TW.feat.find(q=>x>=q.za&&x<=q.zz)||null};
const ftIn=s=>!!ftAt(s);
function ftKerb(s,sd){const q=ftZone(s);if(!q)return false;const x=((s%TL)+TL)%TL;
 return q.ap.some((a,i)=>{const sg=Math.sign(ks(a))||1,d=x-a;return sd===sg?Math.abs(d)<24/GS:i===q.ap.length-1&&d>14/GS&&d<80/GS})}
/* 점이 다각형 안인가 */
function ftInside(P,x,y){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
/* 중심선 법선(s, sd 쪽)이 선과 처음 만나는 거리 (40 이상). 없으면 0 */
function ftRay(s,sd,V){const c=pt(s,0),q=pt(s,sd),ax=q[0]-c[0],ay=q[1]-c[1];let hit=0;
 for(let j=1;j<V.length;j++){const x=V[j-1][0],y=V[j-1][1],ex=V[j][0]-x,ey=V[j][1]-y,den=ax*ey-ay*ex;if(Math.abs(den)<1e-6)continue;
  const t=((x-c[0])*ey-(y-c[1])*ex)/den,m=((x-c[0])*ay-(y-c[1])*ax)/den;if(t>40&&m>=0&&m<=1&&(!hit||t<hit))hit=t}
 return hit}
function ftSmooth(P){const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],e=P[Math.min(P.length-1,i+2)],n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/10));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-e[j])*t2+(3*b[j]-a[j]-3*c[j]+e[j])*t3)))}}
 o.push(P[P.length-1].slice(0,2));/* 방향 */
 return o.map((p,i)=>{const q=o[Math.min(o.length-1,i+1)],r=o[Math.max(0,i-1)];return[p[0],p[1],Math.atan2(q[1]-r[1],q[0]-r[0])]})}
/* 런오프(runoff.js roBuild): 구간의 방호벽 선을 만들고 펜스 거리 b 를 그 선에 맞춘다. 구간 앞뒤 자동 값은 부드럽게 잇는다 */
function ftRunoff(b,u,n){const w=i=>((i%n)+n)%n;
 for(const q of ftList()){const F=q.F,ka=Math.ceil(q.za/u),kz=Math.floor(q.zz/u);q.wall=[];
  for(const side of[0,1]){const sd=side?1:-1,mid=(F.walls?.[side?'right':'left']||[]).map(p=>q.loc(p[0],p[1])),A0=Math.min(130,b[side][w(ka)]),B0=Math.min(130,b[side][w(kz)]);
   const V=ftSmooth([pt(q.za,sd*A0),...mid,pt(q.zz,sd*B0)]);q.wall[side]=V;
   const hit=[];for(let k=ka;k<=kz;k++)hit.push(ftRay(k*u,sd,V));hit[0]=A0;hit[hit.length-1]=B0;
   for(let i=0;i<hit.length;i++)if(!hit[i]){let j=i;while(!hit[j])j++;hit[i]=hit[i-1]+(hit[j]-hit[i-1])/(j-i+1)}
   for(let k=ka;k<=kz;k++)b[side][w(k)]=hit[k-ka];
   /* 구간 밖 150px 는 끝 값에서 자동 값으로 서서히 */
   const R=Math.round(150/GS/u);for(let k=1;k<R;k++){const t=sm01(k/R);let i=w(ka-k);b[side][i]=A0+(b[side][i]-A0)*t;i=w(kz+k);b[side][i]=B0+(b[side][i]-B0)*t}}
  q.esc=ftEscape(q);q.ground=(F.ground||[]).map(g=>({k:g.k,P:ftPoly(q,g)}));
  if(q.esc)q.ground.push({k:'a',P:q.esc.outline})}}
function ftPoly(q,g){if(g.p)return g.p.map(p=>q.loc(p[0],p[1]));
 const L=q.zz-q.za,a=q.za+L*g.along[0],z=q.za+L*g.along[1],o=[],i=[];for(let s=a;s<=z;s+=3){i.push(pt(s,g.side*g.off[0]));o.push(pt(s,g.side*g.off[1]))}return i.concat(o.reverse()).map(p=>[p[0],p[1]])}
/* 선을 따라가며 (s, off) 로 옮긴다. s 는 뒤로 가지 않는다 */
function ftProject(P,s0,s1){let s=s0;return P.map(([x,y])=>{let best=1e9,bs=s;for(let t=s;t<=Math.min(s1,s+260);t+=2){const c=pt(t,0),h=(c[0]-x)**2+(c[1]-y)**2;if(h<best){best=h;bs=t}}
  s=bs;const c=pt(s,0),r=pt(s,1),off=(x-c[0])*(r[0]-c[0])+(y-c[1])*(r[1]-c[1]);return{x,y,s,off}})}
/* 탈출로: 진입 방향 직진 → join 지점에서 코스에 합류. road = 길 중심, drive = 차가 달리는 선(블록을 S 자로 피함) */
function ftEscape(q){const E=q.F.escape;if(!E)return null;
 /* join(along)에 가장 가까운 코스 점 */
 let js=q.za,best=1e9;for(let s=q.za+120;s<=q.zz;s+=2){const c=pt(s,0),a=(c[0]-q.A[0])*Math.cos(q.hA)+(c[1]-q.A[1])*Math.sin(q.hA);if(Math.abs(a-E.join)<best){best=Math.abs(a-E.join);js=s}}
 const J=pt(js,0),hj=head(js),tail=ftHermite(q.loc(E.straight,0),q.hA,[J[0],J[1]],hj,40),
  line=N=>ftEven(N.slice(0,-1).concat(ftHermite(N[N.length-1],q.hA,[J[0],J[1]],hj,40)),Math.ceil((ftLen(N)+ftLen(tail))/7)),
  road=ftEven([q.loc(E.from,0),q.loc(E.straight,0)].concat(tail.slice(1)),90),
  drive=line(ftSmooth([q.loc(E.from-60,0),...E.drive.map(p=>q.loc(p[0],p[1])),q.loc(E.straight,0)])),
  side=k=>road.map((p,i)=>{const a=road[Math.max(0,i-1)],b=road[Math.min(road.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0]-(b[1]-a[1])/l*k,p[1]+(b[0]-a[0])/l*k]}),
  L=side(-E.half),R=side(E.half),s0=q.za,D=ftProject(drive,s0,q.zz);
 let len=0;for(let i=0;i<D.length;i++){if(i)len+=Math.hypot(D[i].x-D[i-1].x,D[i].y-D[i-1].y);D[i].u=len}
 const along=p=>(p.x-q.A[0])*Math.cos(q.hA)+(p.y-q.A[1])*Math.sin(q.hA),B=E.blocks||[],u=a=>(D.find(p=>along(p)>=a)||D[D.length-1]).u;
 return{half:E.half,road:ftProject(road,s0,q.zz),drive:D,len,L,R,outline:L.concat(R.slice().reverse()),sIn:D[0].s,blocks:B,u0:B.length?u(B[0][0]-45):len/2,u1:B.length?u(B[B.length-1][0]+30):len/2}}
/* 그림 (render.js, 도로보다 먼저) */
function ftDraw(x){roB(0,1);for(const q of ftList()){
 const path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))},fill=(P,col)=>{path(P);x.closePath();x.fillStyle=col;x.fill()},line=(P,w,col)=>{path(P);x.lineWidth=w;x.strokeStyle=col;x.stroke()},
  COL={a:'#62666d',g:'#d8c493',p:'#2f9a58',r:'#c8433a'};
 /* 전용 시케인: 조각난 포장 다각형 대신 탈출로 길 하나만 깔끔하게 그린다 */
 const clean=q.esc;
 for(const g of q.ground){if(g.P.length<3||clean&&g.k==='a')continue;fill(g.k==='g'?ftRound(g.P):g.P,COL[g.k]);
  if(g.k==='g'){const xs=g.P.map(p=>p[0]),ys=g.P.map(p=>p[1]);for(let a=Math.min(...xs);a<Math.max(...xs);a+=6)for(let b=Math.min(...ys);b<Math.max(...ys);b+=6){const h=Math.abs(Math.sin(a*12.9+b*78.2)*43758)%1,px=a+h*5,py=b+(h*7%1)*5;if(!ftInside(g.P,px,py))continue;x.fillStyle=h<.5?'#bda671':'#eadcb4';x.fillRect(px,py,1.6,1.6)}}}
 if(clean){const M=q.esc.road.map(p=>[p.x,p.y]),C=[],a=q.esc.road[0].s,z=q.esc.road[q.esc.road.length-1].s,w=q.esc.half*2;
  for(let s=a;s<z;s+=6)C.push(pt(s,0));
  x.save();x.lineJoin='round';x.lineCap='butt';fill(C.concat(M.slice().reverse()),'#4c8f4a');line(M,w+5,'#eceee8');line(M,w,'#54575d');line(M,w,dtlPat(x,'asphalt'));x.restore()}
 if(q.esc)escPaint(x,q)}}
/* 타이어 방호벽: 방호벽 선에서 트랙 쪽으로 rows 줄. 충돌 판정(BRZ)에도 알린다 */
function ftTyres(sc,FL){/* FL = 실제로 그려지는 펜스 선(다듬은 뒤). 타이어는 그 선 안쪽에 놓는다 */roB(0,1);const cols=trkCol().b;
 for(const q of ftList())for(const t of q.F.tyres||[]){const side=t.side<0?0:1,sd=t.side<0?-1:1,
   W=q.wall[side],run=FL[side].map(r=>r.filter(p=>{const a=(p[0]-q.A[0])*Math.cos(q.hA)+(p[1]-q.A[1])*Math.sin(q.hA);return a>=t.from&&a<=t.to&&W.some(w=>Math.hypot(w[0]-p[0],w[1]-p[1])<30)})).sort((a,b)=>b.length-a.length)[0]||[],
   V=run.map((p,i)=>{const a=run[Math.max(0,i-1)],b=run[Math.min(run.length-1,i+1)];return[p[0],p[1],Math.atan2(b[1]-a[1],b[0]-a[0])]});if(V.length<2)continue;
  for(let r=0;r<t.rows;r++){const inset=V.map(p=>{let nx=-Math.sin(p[2]),ny=Math.cos(p[2]);const s=ftProject([[p[0],p[1]]],q.za,q.zz)[0].s,c=pt(s,0);if((c[0]-p[0])*nx+(c[1]-p[1])*ny<0){nx=-nx;ny=-ny}return[p[0]+nx*(6+r*6.8),p[1]+ny*(6+r*6.8),s]});
   const E=ftEven(inset,Math.max(2,Math.round(ftLen(inset)/6.6)));const R_=brRow(E,p=>ftProject([[p[0],p[1]]],q.za,q.zz)[0].s);R_.forEach((p,i)=>{if(!p)return;const col=cols[Math.floor(i/8)%cols.length];BRZ.t.push({a:p[0],b:p[1],col});sc.add(p[1],x=>brTyre(x,p[0],p[1],col))});
   const keep=p=>roHit(p[0],p[1],48)||escHit(p[0],p[1],7)?null:p;brBase(sc,R_);
   if(r===t.rows-1){const out=inset.map((p,i)=>[p[0]+(p[0]-V[i][0])/(6+r*6.8)*3.4,p[1]+(p[1]-V[i][1])/(6+r*6.8)*3.4]);brBelt(sc,brRow(ftEven(out,Math.max(2,Math.round(ftLen(out)/6.6))),p=>ftProject([[p[0],p[1]]],q.za,q.zz)[0].s),cols)}}
  const P=ftProject(V.map(p=>[p[0],p[1]]),q.za,q.zz);for(const p of P)brMark(sd,p.s,p.s+4,6+(t.rows-1)*6.8+4)}}
/* 노면 판정 (incident.js): 구간 안이면 그 지점의 실제 영역, 아니면 null */
function ftSurf(s,off){const q=ftAt(s);if(!q||!q.ground)return null;const p=pt(s,off);let k=null;for(const g of q.ground)if(ftInside(g.P,p[0],p[1]))k=g.k;
 return k==='g'?'grav':k?'pave':'grass'}
/* ---------- 탈출로 주행 ----------
   제동을 놓친 차는 탈출로로 직진해 블록을 S 자로 피하고 코스에 합류한다. 위치는 c.wp(실제 좌표), 순위·간격은 c.d 로 */
const FTE={p:.012,vBlock:34,vMax:105,brk:260,acc:75};
const ftNext=c=>{for(const q of escList()){const g=(((q.esc.sIn-c.d)%TL)+TL)%TL;if(g<110)return{q,g}}return null};
/* 사고 판정 직전: 탈출로가 앞에 있으면 사고 대신 그리로 */
function ftTake(c,why){if(c.escR||c.escW)return true;const n=ftNext(c);if(!n)return false;c.escW={q:n.q,why};return true}
function ftStep(c,dt,neu){
 if(c.escR){const R_=c.escR,E=R_.q.esc,D=E.drive;
  const want=R_.u<E.u0?Math.max(FTE.vBlock,Math.sqrt(FTE.vBlock**2+2*FTE.brk*(E.u0-R_.u)/GS)):R_.u<E.u1?FTE.vBlock:FTE.vMax;
  /* 합류 직전: 코스 위의 차가 바로 옆·뒤에 있으면 속도를 낮춰 보내고 들어간다 (최대 3초) */
  const busy=R_.u>E.len-170&&(R_.wait||0)<3&&R.cars.some(a=>a!==c&&!a.dnf&&!a.ps&&!a.escR&&!a.fin&&Math.abs(sWrap(c.d-a.d,TL))<24);
  if(busy){R_.wait=(R_.wait||0)+dt}
  const goal=busy?Math.min(want,FTE.vBlock*.6):want;
  c.v=c.v>goal?Math.max(goal,c.v-FTE.brk*dt):Math.min(goal,c.v+FTE.acc*dt);R_.u+=c.v*GS*dt;
  while(R_.i<D.length-2&&D[R_.i+1].u<R_.u)R_.i++;
  const a=D[R_.i],b=D[R_.i+1],f=Math.max(0,Math.min(1,(R_.u-a.u)/(b.u-a.u||1))),h=Math.atan2(b.y-a.y,b.x-a.x),keep=Math.max(0,1-R_.u/140),
   x=a.x+(b.x-a.x)*f-Math.sin(h)*R_.off0*keep,y=a.y+(b.y-a.y)*f+Math.cos(h)*R_.off0*keep,d=R_.k*TL+a.s+(b.s-a.s)*f;
  c.d=Math.max(c.d,d);c.off=a.off+(b.off-a.off)*f+R_.off0*keep;c.wp=[x,y];c.spin=incAng(h-head(c.d));c.yaw=0;c.ov=0;c.thr=want>c.v?80:0;c.brk=c.v>want?90:0;
  if(R_.u>=E.len){c.escR=null;c.wp=null;c.spin=0;c.off=0;c.lkT=c.lkR=0}
  return true}
 if(c.d<=0||c.fin||c.ix||c.pit||neu||c.stopT>0){c.escW=null;return false}
 for(const q of escList()){const E=q.esc,k=Math.floor((c.d-E.sIn+TL/2)/TL),g=c.d-(k*TL+E.sIn);
  if(g<0||g>40)continue;const key=k+':'+q.za;
  if(c.escK!==key){c.escK=key;const br=c.drv.brk??c.drv.pace??60;
   if(!c.escW&&((c.lkT||0)>0||(c.lkR||0)>0?Math.random()<.5:Math.random()<FTE.p*(1.6-br/100)*(1+R.rain*2.5)*(c.wear>70?1.8:1)*(c.mode=='push'?1.5:1)*(c.dive>0?3:1)))c.escW={q,why:'제동 실수'}}
  if(c.escW&&c.escW.q===q){const w=c.escW;c.escW=null;c.escR={q,k,i:0,u:0,off0:c.off-E.drive[0].off};c.passT=0;c.lkT=c.lkR=0;c.ot=c.xm=false;c.escN=(c.escN||0)+1;
   rEv('race:msg',c,{kind:'off'},'#'+c.num+' '+c.code+' '+w.why+' — 탈출로 이용',4);return ftStep(c,dt,neu)}}
 return false}
/* ---------- 유명 코너 꾸밈: 도로·방호벽은 그대로, 연석·도색·자갈만 (트랙 id · 랩 비율로 지정) ---------- */
const FAMOUS={imola:{a:.082,z:.192,ap:[.112,.132,.155],/* 탐부렐로: 좌–우–좌 */
 /* [시작, 끝, 옆(1=오른쪽)] */gravel:[[.090,.139,1],[.118,.156,-1],[.140,.188,1]],tyres:[[.096,.136,1],[.122,.150,-1],[.145,.180,1]]}};
/* 시케인 자동 찾기: 짧은 급코너가 좌·우로 바로 이어지는 곳. 시가지·전용 구간(시케인 탈출로)·직접 지정한 구간은 제외 */
let _cz={tr:null,key:null,L:[]};
/* 탈출로 크기 단계 [반폭, 직진해서 벌어지는 거리]. 펜스 안에 안 들어가면 다음 단계, 끝까지 안 되면 탈출로 없음 */
const ESC_LEN=580;/* 탈출로 주행선 최대 길이 (px) */
const ESC_SIZE=[[30,78],[26,66],[22,56]];let _ez={tr:null,lv:{}};
/* 완성된 펜스 선과 도로에 대해 검사: 길 가장자리가 펜스에 닿거나 넘음 · 도로를 가로질러 반대편으로 · 떨어진 다른 구간에 겹침 */
function escBad(q,FL){const E=q.esc,M=E.mid,need=E.half+6,
  seg=(p,a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t)};
 /* 너무 긴 탈출로: 더 작은 크기로 다시 만들고, 그래도 길면 두지 않는다 */
 if(E.len>ESC_LEN)return true;
 for(let i=0;i<M.length;i++){const p=M[i],u=i/(M.length-1),d=E.drive[i];
  if(u>.2&&u<.8&&d.off*E.sd<-8)return true;
  for(let t=0;t<TL;t+=8){if(Math.abs(sWrap(t-d.s,TL))*GS<=420)continue;const c=pt(t,0);if(Math.hypot(c[0]-p[0],c[1]-p[1])<E.half+44)return true}
  /* 갈라지고 합쳐지는 곳은 본선 위라 펜스 검사에서 뺀다 */
  if(Math.abs(d.off)<50)continue;
  for(const side of FL)for(const r of side)for(let j=1;j<r.length;j++)if(seg(p,r[j-1],r[j])<need)return true}
 return false}
/* 점이 탈출로 위(여유 r)인가: 타이어·나무를 놓지 않는다 */
const escHit=(x,y,r)=>escList().some(q=>{const E=q.esc;return(E.mid||E.road.map(p=>[p.x,p.y])).some(p=>Math.hypot(p[0]-x,p[1]-y)<E.half+r)});
/* ---------- 시가지 시케인: 직진해서 빠지는 짧은 탈출로(고마찰 노면 + 끝에 테크프로). 벽(RO.b)도 그만큼 바깥으로 낸다. 그림 전용 ---------- */
function stEscapes(){roBuild();const G=[];let g=[];
 for(const c of cornerSegs(.3).filter(c=>c.pk>.45&&(c.b-c.a)*GS<320)){const p=g[g.length-1];if(p&&c.sg!==p.sg&&(c.a-p.b)*GS<110&&g.length<3)g.push(c);else{if(g.length>1)G.push(g);g=[c]}}if(g.length>1)G.push(g);
 const PL=pitG(),far=(x,y,s,d)=>{for(let t=0;t<TL;t+=8)if(Math.abs(sWrap(t-s,TL))*GS>420){const c=pt(t,0);if(Math.hypot(c[0]-x,c[1]-y)<d)return false}return true};
 for(const C of G){const a=C[0].a,sd=-C[0].sg;if(a*GS<200||a>TL-200)continue;
  const s0=a-50/GS,A=pt(s0,0),p=pt(a-90/GS,0),h=Math.atan2(A[1]-p[1],A[0]-p[0]),dx=Math.cos(h),dy=Math.sin(h),r=((s0+TL/2)%TL+TL)%TL-TL/2;
  if(sd===PL.side&&r>PL.a-80/GS&&r<PL.z+80/GS)continue;
  if(standList().some(q=>q.side===sd&&Math.abs(sWrap(s0-q.at,TL))<q.len/2+60))continue;
  const path=[];let l=0,out=0;
  for(;l<=240;l+=8){const x=A[0]+dx*l,y=A[1]+dy*l,q=ftProject([[x,y]],s0,C[C.length-1].b+150/GS)[0];if(!far(x,y,q.s,105)||q.off*sd<-10)break;path.push(q);out=Math.max(out,q.off*sd);if(out>=106)break}
  if(out<82)continue;
  _cz.ST.push({x:A[0],y:A[1],h,len:Math.min(l,(path.length-1)*8)});
  const b=RO.b[sd<0?0:1],du=TL/b.length;
  for(const q of path){const need=Math.min(146,q.off*sd+40),k=Math.round(q.s/du);if(need<50)continue;
   for(let j=-3;j<=3;j++){const n=((k+j)%b.length+b.length)%b.length,v=need-Math.max(0,Math.abs(j)-1)*8;b[n]=Math.max(b[n],v);_cz.W.push([sd<0?0:1,n,v])}}}}
/* 선분이 시가지 탈출로 안을 지나는가: 그 펜스는 그리지 않는다 */
const inStPocket=(p,q)=>[0,.25,.5,.75,1].some(t=>{const X=p[0]+(q[0]-p[0])*t,Y=p[1]+(q[1]-p[1])*t;return(_cz.ST||[]).some(E=>{const u=(X-E.x)*Math.cos(E.h)+(Y-E.y)*Math.sin(E.h),v=(Y-E.y)*Math.cos(E.h)-(X-E.x)*Math.sin(E.h);return u>0&&u<E.len+8&&Math.abs(v)<32})});
function stPaint(x){for(const E of _cz.ST){const L=E.len,w=28;x.save();x.translate(E.x,E.y);x.rotate(E.h);
 x.fillStyle='#eceee8';x.fillRect(0,-w-3,L+4,w*2+6);x.fillStyle='#55585e';x.fillRect(0,-w,L+4,w*2);x.fillStyle=dtlPat(x,'asphalt');x.fillRect(0,-w,L+4,w*2);
 /* 고마찰 노면: 끝쪽 빨강 바탕에 파랑 갈매기 무늬 */
 const h0=L-62;x.fillStyle='#a93f38';x.fillRect(h0,-w,50,w*2);x.strokeStyle='#2f4f86';x.lineWidth=7;for(let u=h0+8;u<h0+46;u+=16){x.beginPath();x.moveTo(u-7,-w);x.lineTo(u+7,0);x.lineTo(u-7,w);x.stroke()}
 x.fillStyle='rgba(12,12,14,.28)';for(const o of[-9,7])x.fillRect(10,o,L-40,3);
 /* 테크프로: 두 줄, 빨강·흰 번갈아 */
 for(let r=0;r<2;r++)for(let i=0;i<7;i++){const X=L-10+r*8,Y=-w+i*w*2/7;x.fillStyle='rgba(0,0,0,.35)';x.fillRect(X+2,Y+2,7,7);x.fillStyle=(i+r)%2?'#f4f4f0':'#cf3a30';x.fillRect(X,Y+.5,7,7)}
 x.restore()}}
function zones(){const key=rsKey();if(_cz.tr===TR&&_cz.key===key)return _cz.L;
 const F=FAMOUS[key],L=F?[F]:[];_cz={tr:TR,key,L,W:[],S:[],ST:[]};if(TK().st&&!F)stEscapes();if(TK().st||key==='suzuka')return L;/* 스즈카 S자는 시케인이 아니다 */roBuild();
 const S=cornerSegs(.3).filter(g=>g.pk>.45&&(g.b-g.a)*GS<230),groups=[];let G=[];
 for(const g of S){const p=G[G.length-1];if(p&&g.sg!==p.sg&&(g.a-p.b)*GS<80&&G.length<3)G.push(g);else{if(G.length>1)groups.push(G);G=[g]}}if(G.length>1)groups.push(G);
 for(const G of groups){const a=G[0].a-110/GS,z=G[G.length-1].b+130/GS;if(a<0||z>TL||(z-a)*GS>800||[0,.25,.5,.75,1].some(u=>ftAt(a+(z-a)*u))||(F&&a/TL<F.z&&z/TL>F.a))continue;
  const Z={a:a/TL,z:z/TL,ap:[],gravel:[],tyres:[],chic:true};
  for(const g of G){let m=g.a;for(let s=g.a;s<=g.b;s+=2)if(Math.abs(ks(s))>Math.abs(ks(m)))m=s;
   const at=d=>Math.max(0,Math.min(1,(m+d/GS)/TL)),grav=RO.c.some(c=>c.type==='gravel'&&c.sd===-g.sg&&m>=c.a&&m<=c.z);
   Z.ap.push(m/TL);Z.gravel.push([at(-90),at(110),-g.sg,grav?'#cdb784':'#7b7e84',grav]);Z.tyres.push([at(-70),at(90),-g.sg])}
  if(_ez.tr!==TR)_ez={tr:TR,lv:{}};const id=Math.round(G[0].a),sz=ESC_SIZE[_ez.lv[id]||0];
  Z.id=id;Z.q=sz?escAuto(G,sz[0],sz[1]):null;/* 첫 코너를 못 돌면 쓰는 탈출로 */
  if(Z.q){Z.a=Math.min(Z.a,Z.q.za/TL);Z.z=Math.max(Z.z,Z.q.zz/TL)}
  L.push(Z);czWall(Z)}
 const PL=pitG(),noRo=(s,sd)=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return sd===PL.side&&r>PL.a-30/GS&&r<PL.z+30/GS},
  FL=L.some(z=>z.q&&z.chic)?[-1,1].map(sd=>roFence(sd,roTaper(PL),noRo)):null,
  bad=L.filter(z=>z.chic&&z.q&&escBad(z.q,FL));
 if(bad.length){for(const z of bad)_ez.lv[z.id]=(_ez.lv[z.id]||0)+1;_cz.tr=null;RO.key=null;return zones()}
 return L}
/* ---------- 시케인 방호벽: 굴곡을 따라가지 않고, 시케인 전체를 바깥에서 감싸는 곧은 선 (실제 서킷 구조) ----------
   구간 시작·끝을 잇는 축에서 '가장 바깥 점들'만 이은 볼록 껍질. 다른 도로·관중석·피트를 침범하면 그 쪽은 자동 펜스를 그대로 쓴다 */
function czHull(A,B,sd,pts){const L=Math.hypot(B[0]-A[0],B[1]-A[1]),cx=(B[0]-A[0])/L,cy=(B[1]-A[1])/L,
  uv=p=>[(p[0]-A[0])*cx+(p[1]-A[1])*cy,((p[1]-A[1])*cx-(p[0]-A[0])*cy)*sd,p],H=[];
 for(const q of[uv(A),...pts.map(uv).filter(q=>q[0]>1&&q[0]<L-1).sort((a,b)=>a[0]-b[0]),uv(B)]){
  while(H.length>1){const a=H[H.length-2],b=H[H.length-1];if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])<0)break;H.pop()}H.push(q)}
 return H.map(q=>[q[2][0],q[2][1]])}
function czWall(Z){const za=Z.a*TL,zz=Z.z*TL,n=RO.n,u=TL/n,w=i=>((i%n)+n)%n,ka=Math.ceil(za/u),kz=Math.floor(zz/u),PL=pitG();
 Z.wall=[];if(kz-ka<4)return;
 const E=Z.q&&Z.q.esc,C0=pt(za,0),C1=pt(zz,0),ch=Math.atan2(C1[1]-C0[1],C1[0]-C0[0]);
 /* 구간이 축에 대해 되돌아가면(헤어핀이 섞인 곳) 곧은 벽을 만들 수 없다 */
 let last=-1e9;for(let s=za;s<=zz;s+=12){const c=pt(s,0),a=(c[0]-C0[0])*Math.cos(ch)+(c[1]-C0[1])*Math.sin(ch);if(a<last-4)return;last=Math.max(last,a)}
 for(const side of[0,1]){const sd=side?1:-1;
  let pit=false;for(let s=za;s<=zz;s+=10){const r=((s+TL/2)%TL+TL)%TL-TL/2;if(sd===PL.side&&r>PL.a-60/GS&&r<PL.z+60/GS)pit=true}if(pit)continue;
  const lim=s=>{let m=300;for(const q of standList())if(q.side===sd&&Math.abs(sWrap(s-q.at,TL))<q.len/2+20)m=Math.min(m,q.kind==='g'?104:57);return m};
  const A=pt(za,sd*Math.min(roB(za,sd),lim(za))),B=pt(zz,sd*Math.min(roB(zz,sd),lim(zz)));
  /* 깊은 자갈 트랩 → 안 되면 얕게 */
  for(const depth of[135,100,0]){const P=[];
   for(let s=za;s<=zz;s+=5){const p=pt(s,sd*Math.min(72,lim(s)));P.push([p[0],p[1]])}
   if(E&&E.sd===sd)for(const p of E.outer){const s=ftProject([p],za,zz)[0].s,c=pt(s,0),d=Math.hypot(p[0]-c[0],p[1]-c[1])||1,o=Math.min(d+14,lim(s));P.push([c[0]+(p[0]-c[0])/d*o,c[1]+(p[1]-c[1])/d*o])}
   if(depth)for(const[u0,u1,gs,,grav]of Z.gravel)if(grav&&gs===sd)for(let s=u0*TL+20/GS;s<=u1*TL-20/GS;s+=8){const o=Math.min(depth,lim(s)),p=pt(s,sd*o);if(!roHit(p[0],p[1],o-4))P.push([p[0],p[1]])}
   const H=czHull(A,B,sd,P),V=ftEven(H,Math.max(2,Math.ceil(ftLen(H)/9)));
   const bad=V.some(p=>{if(roHit(p[0],p[1],52))return true;const q=ftProject([p],za,zz)[0],c=pt(q.s,0),d=Math.hypot(p[0]-c[0],p[1]-c[1]);return d>290||d>lim(q.s)+16});
   if(bad)continue;
   const hit=[];for(let k=ka;k<=kz;k++)hit.push(ftRay(k*u,sd,V));
   const b=RO.b[side],A0=b[w(ka)],B0=b[w(kz)],set=(i,v)=>{b[i]=v;_cz.S.push([side,i,v])};
   hit[0]=hit[0]||A0;hit[hit.length-1]=hit[hit.length-1]||B0;
   for(let i=1;i<hit.length;i++)if(!hit[i])hit[i]=hit[i-1];
   for(let k=ka;k<=kz;k++)set(w(k),hit[k-ka]);
   const R=Math.round(120/GS/u);for(let k=1;k<R;k++){const t=sm01(k/R);let i=w(ka-k);set(i,hit[0]+(b[i]-hit[0])*t);i=w(kz+k);set(i,hit[hit.length-1]+(b[i]-hit[hit.length-1])*t)}
   Z.wall[side]={V:ftSmooth(V.filter((_,i)=>i%3===0||i===V.length-1)),a:za,z:zz};break}}}
/* 자동 시케인 탈출로 (실제 서킷 구조: 직진 포장 → 노란 유도선·블록 → 시케인 바로 뒤 합류).
   진입 = 턴인 직전 주행라인의 방향, 모든 점은 방호벽 안쪽(roB)에 가둔다 → 펜스·시설·외부 도로와 겹치지 않는다 */
function escAuto(G,half,reach){const g=G[0],z=G[G.length-1],sd=-g.sg,za=Math.max(1,g.a-120/GS);
 if(g.a<=za||z.b>=TL-20)return null;
 /* 진입 직선의 각도 그대로 직진 (브레이크 실패 = 핸들이 아니라 속도를 못 줄여 곧장 나간다) */
 const p0=pt(g.a-170/GS,0),A=pt(za,0),p1=pt(g.a-60/GS,0),hA=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),dx=Math.cos(hA),dy=Math.sin(hA);
 /* 직진 끝: 도로에서 충분히 벌어진 곳. 다른 도로에 가까워지면 그 전에 멈춘다 */
 let P=[A[0],A[1]],l=0,at=za;
 while(l<320){const x=A[0]+dx*(l+8),y=A[1]+dy*(l+8),q=ftProject([[x,y]],at,z.b+200/GS)[0];
  let far=false;for(let t=0;t<TL&&!far;t+=8)if(Math.abs(sWrap(t-q.s,TL))*GS>420){const c=pt(t,0);far=Math.hypot(c[0]-x,c[1]-y)<170}
  if(far)break;l+=8;at=q.s;P=[x,y];if(q.off*sd>=reach)break}
 /* 합류: 직진 끝에서 같은 방향으로 출발해 시케인 뒤에서 코스 방향에 맞춘다 */
 /* 길게 끌지 않는다: 시케인을 지나면 바로, 비스듬히(약 17°) 합류 */
 const zz=Math.min(TL-1,Math.max(z.b+40/GS,at+120/GS)),B=pt(zz,0),
  line=[0,.25,.5,.75].map(u=>[A[0]+(P[0]-A[0])*u,A[1]+(P[1]-A[1])*u]).concat(ftHermite(P,hA,[B[0],B[1]],B[2]-sd*.3,40)),
  D=ftProject(ftEven(line,60),za,zz);
 /* 다른 도로가 멀 때만 런오프 원본(RO.b)을 넓혀 펜스·시설이 함께 따라오게 한다 */
 const b=RO.b[sd<0?0:1],du=TL/b.length;
 D.forEach((p,i)=>{
  const need=Math.min(140,p.off*sd+half+12),q=pt(p.s,sd*(need+50));
  for(let t=0;t<TL;t+=8)if(Math.abs(sWrap(t-p.s,TL))*GS>420){const c=pt(t,0);if(Math.hypot(c[0]-q[0],c[1]-q[1])<150)return}
  const k=Math.round(p.s/du);for(let j=-3;j<=3;j++){const n=((k+j)%b.length+b.length)%b.length;const v=need-Math.max(0,Math.abs(j)-1)*8;b[n]=Math.max(b[n],v);_cz.W.push([sd<0?0:1,n,v])}});
 /* 방호벽 안쪽에 가두기: 선 전체를 순서대로 투영해야 s 가 맞는다. 옮긴 뒤 s 가 달라질 수 있어 반복 */
 const fit=P=>{for(let n=0;n<5;n++)P=ftProject(P,za-40,zz+40).map(q=>{const v=q.off<0?-1:1,m=Math.max(0,Math.min(130,roB(q.s,v)-10));if(Math.abs(q.off)<=m)return[q.x,q.y];const c=pt(q.s,v*m);return[c[0],c[1]]});return P},
  drive=ftProject(fit(D.map(p=>{const c=pt(p.s,p.off);return[c[0],c[1]]})),za-40,zz+40);
 let u=0;drive.forEach((p,i)=>{if(i)u+=Math.hypot(p.x-drive[i-1].x,p.y-drive[i-1].y);p.u=u});
 const edge=k=>fit(drive.map(p=>{const c=pt(p.s,p.off+k*half);return[c[0],c[1]]}));
 /* 투영으로 생긴 잔떨림을 지워 포장 가장자리를 매끈하게 (양 끝은 고정) */
 for(let n=0;n<40;n++){let a=drive[0];for(let i=1;i<drive.length-1;i++){const p=drive[i],c={x:p.x,y:p.y},b=drive[i+1];p.x=(a.x+2*c.x+b.x)/4;p.y=(a.y+2*c.y+b.y)/4;a=c}}
 const outer=edge(sd),inner=edge(-sd),mid=drive.map(p=>[p.x,p.y]),blocks=[],
  free=drive.filter(p=>p.off*sd-half>44&&p.u<u*.8),ua=free.length?free[0].u:0,span=free.length?free[free.length-1].u-ua:0,
  at_=v=>{let i=0;while(i<drive.length-2&&drive[i+1].u<v)i++;const a=drive[i],b=drive[i+1],l=Math.hypot(b.x-a.x,b.y-a.y)||1;return{u:v,x:a.x,y:a.y,nx:-(b.y-a.y)/l,ny:(b.x-a.x)/l}};
 /* 직선이 길면 3열, 짧으면 2열 블록, 아주 짧으면 유연 볼라드 */
 for(const[j,f]of(span>=130?[.15,.5,.85]:span>=70?[.2,.8]:[]).entries())blocks.push({...at_(ua+span*f),k:j%2?-1:1});
 const post=!blocks.length&&free.length?at_(ua+span/2):null;
 /* 차는 블록 반대쪽으로 비켜 S자로 통과 */
 for(const p of drive){const n=at_(p.u);let w=0;for(const B of blocks)w-=B.k*10*Math.exp(-(((p.u-B.u)/18)**2));p.x+=n.nx*w;p.y+=n.ny*w}
 return{za,zz,esc:{half,sd,drive,mid,blocks,post,len:u,sIn:drive[0].s,u0:u*.3,u1:u*.72,outer,inner}}}
/* 방호벽은 따로 물리지 않는다. zones() 를 먼저 만들어 RO.b 확장이 펜스에 반영되게 한다 */
function escWid(wid){zones();return wid}
const escList=()=>ftList().filter(q=>q.esc).concat(zones().filter(F=>F.q).map(F=>F.q));
/* 편집기 탈출로와 같은 그림: 흰 경계선 + 주황·흰 블록 */
function escPaint(x,q){const E=q.esc,path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))};
 x.lineCap='butt';for(const P of[E.L,E.R]){path(P);x.lineWidth=2.2;x.strokeStyle='#eceee8';x.stroke()}
 for(const[a,r0,r1]of E.blocks){const n=Math.max(2,Math.round((r1-r0)/6)+1);for(let j=0;j<n;j++){const p=q.loc(a,r0+(r1-r0)*j/(n-1));x.fillStyle=shC(.4);x.fillRect(p[0]-1,p[1]-1,6,4.5);x.fillStyle=j%2?'#f6f6f2':'#f07a22';x.fillRect(p[0]-2.5,p[1]-5,5,6.5)}}}
/* 자동 탈출로 그림: 초록 섬 → 흰 경계선을 두른 일정한 폭의 포장 → 제동 자국 → 노란 유도선 → 합류 대기선 → 블록·볼라드 → 에이펙스 소시지 연석.
   본선 노면이 이 위에 그려지므로 갈라지고 합쳐지는 곳은 자연스러운 예각이 된다 */
function autoPaint(x,F){const E=F.q.esc,D=E.drive,M=E.mid,path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))},
  line=(P,w,c)=>{path(P);x.lineWidth=w;x.strokeStyle=c;x.stroke()},C=[];
 x.save();x.lineCap='butt';x.lineJoin='round';
 for(let s=D[0].s;s<D[D.length-1].s;s+=6)C.push(pt(s,0));
 /* 초록 섬: 잔디 줄무늬 + 가장자리의 밝은 인조잔디 도색 */
 path(C.concat(M.slice().reverse()));x.closePath();x.fillStyle='#4c8f4a';x.fill();
 x.save();x.clip();for(let i=0;i<M.length;i+=2)line([M[i],C[Math.min(C.length-1,Math.round(i/M.length*C.length))]],7,'rgba(255,255,255,.06)');
 line(M,E.half*2+28,'#2fa66f');line(C,100,'#2fa66f');x.restore();
 line(M,E.half*2+5,'#eceee8');line(M,E.half*2,'#54575d');line(M,E.half*2,dtlPat(x,'asphalt'));
 const head_=M.slice(0,Math.max(2,Math.round(M.length*.4)));
 for(const o of[-9,9])line(head_.map((p,i)=>{const q=head_[Math.min(i+1,head_.length-1)],r=head_[Math.max(0,i-1)],l=Math.hypot(q[0]-r[0],q[1]-r[1])||1;return[p[0]-(q[1]-r[1])/l*o,p[1]+(q[0]-r[0])/l*o]}),3,'rgba(15,15,18,.22)');
 /* 갈라지는 입구: 섬 쪽 가장자리의 빨강·흰 연석과 노란 턱 */
 const side_=(k,a,z)=>M.slice(Math.round(M.length*a),Math.round(M.length*z)).map((p,j)=>{const i=Math.round(M.length*a)+j,q=M[Math.min(M.length-1,i+1)],r=M[Math.max(0,i-1)],l=Math.hypot(q[0]-r[0],q[1]-r[1])||1,d=D[i],
   nx=-(q[1]-r[1])/l,ny=(q[0]-r[0])/l,c=pt(d.s,0),g=(c[0]-p[0])*nx+(c[1]-p[1])*ny>0?1:-1;return[p[0]+nx*g*k,p[1]+ny*g*k]});
 const K=side_(E.half+4,.2,.55);if(K.length>2){line(K,7,'#f4f4f0');x.setLineDash([8,8]);line(K,7,'#cf3a30');x.setLineDash([]);line(side_(E.half+10,.24,.5),3,'#e9c52f')}
 x.setLineDash([9,7]);line(D.map(p=>[p.x,p.y]),2,'#e9c52f');
 const J=D.filter(p=>p.u>E.len*.6&&p.off*E.sd-E.half<44).map(p=>pt(p.s,E.sd*45));
 if(J.length>2){x.setLineDash([5,5]);line(J,2.5,'#eceee8')}x.setLineDash([]);
 /* 스티로폼 블록: 한쪽 가장자리에서 가운데까지, 빨강·흰색 */
 for(const B of E.blocks)for(let j=0;j<3;j++){const o=B.k*(5+j*9);x.save();x.translate(B.x+B.nx*o,B.y+B.ny*o);x.rotate(Math.atan2(B.ny,B.nx));
  x.fillStyle='rgba(0,0,0,.35)';x.fillRect(-3,-1,8.5,7);x.fillStyle=j===1?'#f6f6f2':'#d3342b';x.fillRect(-4.25,-3.5,8.5,7);x.restore()}
 if(E.post)for(const o of[-7,7]){const X=E.post.x+E.post.nx*o,Y=E.post.y+E.post.ny*o;
  for(const[dx,dy,r,c]of[[2,2,4,'rgba(0,0,0,.35)'],[0,0,4,'#f07a22'],[0,0,2,'#f6f6f2']]){x.fillStyle=c;x.beginPath();x.arc(X+dx,Y+dy,r,0,7);x.fill()}}
 for(const u of F.ap){const s=u*TL,P=[];for(let d=-12;d<=12;d+=4)P.push(pt(s+d/GS,(Math.sign(RL(s,1))||1)*43));x.setLineDash([5,3]);line(P,3.5,'#e9c52f');x.setLineDash([])}
 x.restore()}
const zoneAt=s=>{const x=(((s%TL)+TL)%TL)/TL;return zones().find(F=>x>=F.a&&x<=F.z)};
const ftZone=s=>{const q=ftAt(s);if(q)return q;const F=zoneAt(s);return F?{ap:F.ap.map(u=>u*TL)}:null};
const famousIn=s=>!!zoneAt(s);
/* 구간 바닥: 자동 런오프 대신. 좁은 포장 → 초록 도색(흰 경계선) → 바깥쪽 자갈밭(써레 자국). 펜스 밖으로 나가지 않는다 */
function famousDraw(x){const W=escWid(roB);zones();stPaint(x);for(const F of zones()){
 const edge=(u0,u1,sd,off,taper)=>[...Array(61)].map((_,n)=>{const s=(u0+(u1-u0)*n/60)*TL,lim=Math.max(40,W(s,sd)-7),k=taper?sm01(Math.min(1,Math.min(n,60-n)/22)):1;return pt(s,sd*Math.min(lim,taper?40+(off-40)*k:off))});
 const path=P=>{x.beginPath();P.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))};
 const fill=(u0,u1,sd,i,o,col,taper)=>{path(edge(u0,u1,sd,i,taper).concat(edge(u0,u1,sd,o,taper).reverse()));x.closePath();x.fillStyle=col;x.fill()};
 const line=(P,col,w)=>{path(P);x.strokeStyle=col;x.lineWidth=w;x.stroke()};
 if(F.chic){chicDraw(x,F,W);continue}
 for(const[u0,u1,sd,col='#cdb784',grav=true]of F.gravel){const q=(u1-u0)*.25;fill(u0-q,u1+q,sd,52,grav?190:150,col,true);
  if(grav)for(let o=74;o<186;o+=9){x.setLineDash([22,5]);line(edge(u0,u1,sd,o,true).slice(7,-7),'rgba(120,98,60,.28)',1.3)}x.setLineDash([])}
 for(const sd of[-1,1]){fill(F.a,F.z,sd,36,66,'#6d7076');fill(F.a,F.z,sd,41,57,'#2f8f55');line(edge(F.a,F.z,sd,57),'#e8e8e4',1.6)}
 }}
/* 시케인 바닥: 자갈 트랩(방호벽까지) → 직선 변의 포장 런오프 한 덩어리 → 초록 도색 띠 → 탈출로 표시 */
function chicDraw(x,F,W){const za=F.a*TL,zz=F.z*TL,N=80,path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))},
  poly=(P,c)=>{path(P);x.closePath();x.fillStyle=c;x.fill()},line=(P,w,c)=>{path(P);x.lineWidth=w;x.strokeStyle=c;x.stroke()};
 for(const[u0,u1,sd,,grav]of F.gravel){if(!grav)continue;const I=[],O=[];
  /* 앞뒤로 35% 넓혀 잡고, 바깥 선은 평균을 내 다듬은 뒤 완만한 곡선(부채꼴)으로 넓어지고 좁아지게 한다 */
  const M=60,pad=(u1-u0)*.35,S=[...Array(M+1)].map((_,n)=>(u0-pad+(u1-u0+pad*2)*n/M)*TL);
  let R=S.map(s=>Math.max(0,W(s,sd)-10-56));for(let r=0;r<6;r++)R=R.map((v,i)=>Math.min(v,(R[Math.max(0,i-2)]+R[Math.max(0,i-1)]+v+R[Math.min(M,i+1)]+R[Math.min(M,i+2)])/5));
  S.forEach((s,n)=>{const k=sm01(Math.min(1,Math.min(n,M-n)/(M*.4)));I.push(pt(s,sd*56));O.push(pt(s,sd*(56+R[n]*k)))});
  const G=I.concat(O.reverse());poly(G,'#d8c493');line(G.slice(M+1),2.5,'rgba(150,130,85,.45)');
  for(let j=0;j<G.length*5;j++){const a=G[j%G.length],b=G[(j*7+13)%G.length],t=(j*.618)%1,X=a[0]+(b[0]-a[0])*t,Y=a[1]+(b[1]-a[1])*t;if(ftInside(G,X,Y)){x.fillStyle=j%3?'#bda671':'#eadcb4';x.fillRect(X,Y,1.6,1.6)}}}
 const E=F.q&&F.q.esc;
 for(const sd of[-1,1]){const I=[],O=[];for(let n=0;n<=N;n++){const s=za+(zz-za)*n/N,k=Math.min(1,Math.min(n,N-n)/6);I.push(pt(s,sd*40));O.push(pt(s,sd*(40+17*k)))}poly(I.concat(O.slice().reverse()),'#2f8f55');line(O,1.6,'#e8e8e4')}
 if(E)autoPaint(x,F)}
function famousTyres(sc,FL){for(const F of zones()){const cols=trkCol().b;
 for(const[u0,u1,sd]of F.tyres){const za=u0*TL,zz=u1*TL,sOf=p=>ftProject([[p[0],p[1]]],za-60,zz+60)[0].s;
  const run=FL[sd<0?0:1].map(r=>r.filter(p=>{const s=sOf(p),c=pt(s,0);return s>=za&&s<=zz&&Math.hypot(p[0]-c[0],p[1]-c[1])<330})).sort((a,b)=>b.length-a.length)[0]||[];if(run.length<2)continue;
  for(let r=0;r<3;r++){const V=run.map(p=>{const i=run.indexOf(p),a=run[Math.max(0,i-2)],b=run[Math.min(run.length-1,i+2)],c=pt(sOf(p),0),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;if((c[0]-p[0])*nx+(c[1]-p[1])*ny<0){nx=-nx;ny=-ny}return[p[0]+nx*(6+r*6.8),p[1]+ny*(6+r*6.8)]});
   const E=ftEven(V,Math.max(2,Math.round(ftLen(V)/6.6)));const R_=brRow(E,sOf);R_.forEach((p,i)=>{if(!p)return;const col=cols[Math.floor(i/8)%cols.length];BRZ.t.push({a:p[0],b:p[1],col});sc.add(p[1],c=>brTyre(c,p[0],p[1],col))});
   const keep=p=>roHit(p[0],p[1],48)||escHit(p[0],p[1],7)?null:p;brBase(sc,R_);
   if(r===2){const out=V.map((p,i)=>[p[0]+(p[0]-run[i][0])/(6+r*6.8)*3.4,p[1]+(p[1]-run[i][1])/(6+r*6.8)*3.4]);brBelt(sc,brRow(ftEven(out,Math.max(2,Math.round(ftLen(out)/6.6))),p=>ftProject([[p[0],p[1]]],za-60,zz+60)[0].s),cols)}}
  for(const p of run){const s=sOf(p);brMark(sd,s,s+4,24)}}}}
/* 다각형의 꺾인 모서리를 둥글게 (모서리에서 최대 45 까지, 그림 전용) */
function ftRound(P){const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],
  cut=q=>{const l=Math.hypot(q[0]-b[0],q[1]-b[1])||1,k=Math.min(45,l/2)/l;return[b[0]+(q[0]-b[0])*k,b[1]+(q[1]-b[1])*k]},p=cut(a),r=cut(c);
  for(let j=0;j<=6;j++){const u=j/6,v=1-u;o.push([v*v*p[0]+2*u*v*b[0]+u*u*r[0],v*v*p[1]+2*u*v*b[1]+u*u*r[1]])}}return o}
