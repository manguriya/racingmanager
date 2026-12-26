/* ---------- 도로망 정리 · 교차로 · 노드 편집 ----------
   venue.js 가 만든 여러 갈래 길(바깥 도로·순환로·부지 도로·출입구)을 하나의 도로망으로 합친다.
   - 나란히 겹치는 구간은 하나로 합치고, 끊긴 끝은 가까운 길에 붙인다
   - 만나는 곳은 둥근 모서리의 교차로로 그린다
   - 편집기에서 노드로 고친 길(venue.roads, 코스 점 좌표)이 있으면 그 길을 그대로 쓴다
   값은 RN 표만 고치면 된다. */
const RN={merge:24,step:6,min:30,snap:40,arm:26};
const rnD=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function rnResample(P,step){const o=[P[0]];for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.ceil(rnD(a,b)/step));for(let t=1;t<=n;t++)o.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n])}return o}
const rnLen=P=>P.reduce((s,p,i)=>i?s+rnD(p,P[i-1]):0,0);
function rnHash(){const M=new Map(),k=(x,y)=>Math.floor(x/48)+','+Math.floor(y/48);
 return{add(o){const K=k(o.p[0],o.p[1]);(M.get(K)||M.set(K,[]).get(K)).push(o)},
  near(p,r,ok){let best=null,bd=r;const i0=Math.floor((p[0]-r)/48),i1=Math.floor((p[0]+r)/48),j0=Math.floor((p[1]-r)/48),j1=Math.floor((p[1]+r)/48);
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const o of M.get(i+','+j)||[]){const d=rnD(o.p,p);if(d<bd&&(!ok||ok(o))){bd=d;best=o}}return best}}}
const rnDir=(P,i)=>{const a=P[Math.max(0,i-2)],b=P[Math.min(P.length-1,i+2)],l=rnD(a,b)||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
/* 겹치는 길 합치기: 앞에 있는 길이 우선. hidden = 지하 구간(이을 수 없음) */
function rnMerge(list,hidden){const H=rnHash(),out=[];
 const clear=(a,b)=>![.25,.5,.75].some(t=>hidden(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t));
 for(const raw of list){if(!raw||raw.length<2||rnLen(raw)<8)continue;const P=rnResample(raw,RN.step),n=P.length;
  const cov=P.map((p,i)=>{const d=rnDir(P,i);return!!H.near(p,RN.merge,o=>Math.abs(o.d[0]*d[0]+o.d[1]*d[1])>.72)});
  /* 잠깐만 가까운 곳(비스듬히 가로지름)은 겹침으로 보지 않는다 */
  for(let i=0;i<n;){let j=i;while(j<n&&cov[j]===cov[i])j++;if(cov[i]&&j-i<5&&i&&j<n)cov.fill(false,i,j);i=j}
  for(let i=0;i<n;){if(cov[i]){i++;continue}let j=i;while(j+1<n&&!cov[j+1])j++;
   const run=P.slice(i,j+1),join=(end,prev)=>{const q=H.near(end,prev?RN.merge+10:RN.snap);if(q&&clear(end,q.p))return q.p;return null};
   const a=join(run[0],i>0),b=join(run[run.length-1],j<n-1);i=j+1;
   if(a&&rnD(a,run[0])>.5)run.unshift(a.slice());if(b&&rnD(b,run[run.length-1])>.5)run.push(b.slice());
   const L=rnLen(run);if(run.length<2||L<RN.min&&!(a&&b)||L<RN.min*2&&!a&&!b)continue;
   out.push(run);run.forEach((p,k)=>H.add({p,d:rnDir(run,k)}))}}
 return out}
/* 어디에도 닿지 않은 끝은 바로 옆의 길까지 마저 잇는다 (그 방향 앞쪽에 있을 때만) */
function rnStitch(R,hidden){for(const P of R)for(const head of[1,0]){const e=head?P[0]:P[P.length-1],o=head?P[Math.min(3,P.length-1)]:P[Math.max(0,P.length-4)],l=rnD(e,o)||1,ux=(e[0]-o[0])/l,uy=(e[1]-o[1])/l;
  let best=null,bd=RN.snap,hit=false;for(const Q of R){if(Q===P)continue;for(let i=0;i+1<Q.length;i++){if(vnSeg(e[0],e[1],Q[i],Q[i+1])<5){hit=true;break}}if(hit)break;
    for(const q of Q){const d=rnD(e,q);if(d<bd&&((q[0]-e[0])*ux+(q[1]-e[1])*uy)/(d||1)>.3&&!hidden((e[0]+q[0])/2,(e[1]+q[1])/2)){bd=d;best=q}}}
  if(!hit&&best)head?P.unshift(best.slice()):P.push(best.slice())}
 return R}
/* 교차점: 선분끼리 만나는 곳 + 다른 길에 닿는 끝 */
function rnJunctions(R){const J=[],put=p=>{if(!J.some(q=>rnD(p,q)<24))J.push(p)};
 const G_=new Map(),key=(x,y)=>Math.floor(x/48)+','+Math.floor(y/48),segs=[];
 R.forEach((P,r)=>{for(let i=0;i+1<P.length;i++){const s={r,i,a:P[i],b:P[i+1]};segs.push(s);const k=key((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2);(G_.get(k)||G_.set(k,[]).get(k)).push(s)}});
 const around=(x,y)=>{const o=[],i=Math.floor(x/48),j=Math.floor(y/48);for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++)o.push(...(G_.get(u+','+v)||[]));return o};
 for(const s of segs){for(const t of around((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2)){if(t.r<=s.r)continue;
   const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],ex=t.b[0]-t.a[0],ey=t.b[1]-t.a[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-6)continue;
   const u=((t.a[0]-s.a[0])*ey-(t.a[1]-s.a[1])*ex)/den,v=((t.a[0]-s.a[0])*dy-(t.a[1]-s.a[1])*dx)/den;if(u>=0&&u<=1&&v>=0&&v<=1)put([s.a[0]+u*dx,s.a[1]+u*dy])}}
 R.forEach((P,r)=>{for(const e of[P[0],P[P.length-1]])if(around(e[0],e[1]).some(t=>t.r!==r&&vnSeg(e[0],e[1],t.a,t.b)<5))put(e)});
 /* 각 교차점에서 뻗는 방향들 */
 return J.map(c=>{const arms=[];for(const P of R){let bi=-1,bd=9;P.forEach((p,i)=>{const d=rnD(p,c);if(d<bd){bd=d;bi=i}});if(bi<0)continue;
   for(const dir of[1,-1]){let i=bi,l=0;while(P[i+dir]&&l<RN.arm){l+=rnD(P[i],P[i+dir]);i+=dir}if(l<12)continue;const p=P[i],g=Math.atan2(p[1]-c[1],p[0]-c[0]);
     if(!arms.some(a=>Math.abs(Math.atan2(Math.sin(a.g-g),Math.cos(a.g-g)))<.35))arms.push({p,g,w:P.w})}}
  return{c,arms:arms.sort((a,b)=>a.g-b.g)}}).filter(j=>j.arms.length>2)}
function rnPaint(x,R,J){if(!R||!R.length)return;x.save();x.lineCap='round';x.lineJoin='round';x.setLineDash([]);
 const line=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))};
 const turns=fn=>{for(const j of J)for(let i=0;i<j.arms.length;i++){const a=j.arms[i],b=j.arms[(i+1)%j.arms.length];let g=b.g-a.g;if(g<=0)g+=Math.PI*2;if(g<.9||g>2.5)continue;
   x.beginPath();x.moveTo(a.p[0],a.p[1]);x.quadraticCurveTo(j.c[0],j.c[1],b.p[0],b.p[1]);fn(j,Math.min(a.w||13,b.w||13))}};
 /* 테두리를 전부 먼저, 포장은 나중에 → 만나는 곳이 하나로 이어진다 */
 x.strokeStyle='#575a60';for(const P of R){line(P);x.lineWidth=(P.w||13)+2.4;x.stroke()}turns((j,w)=>{x.lineWidth=w+2.4;x.stroke()});
 x.strokeStyle=x.fillStyle='#6f7378';turns((j,w)=>{x.lineWidth=w;x.stroke();x.lineTo(j.c[0],j.c[1]);x.closePath();x.fill()});
 for(const P of R){line(P);x.lineWidth=P.w||13;x.stroke()}
 /* 중앙선: 교차로 안에서는 긋지 않는다 */
 x.lineCap='butt';x.setLineDash([7,9]);x.lineWidth=.9;x.strokeStyle='rgba(235,228,170,.75)';
 for(const P of R){let run=[];const flush=()=>{if(run.length>4){line(run);x.stroke()}run=[]};for(const p of rnResample(P,4)){if(J.some(j=>rnD(j.c,p)<24))flush();else run.push(p)}flush()}
 x.restore()}
/* 지하 구간을 잘라 지상 도로만 남긴다 */
function rnVisible(list,hidden){const o=[];for(const P of list){if(P.length<2)continue;const{Q,f}=vnTunnelize(P,hidden);let run=[];
  for(let i=0;i<=Q.length;i++){if(i<Q.length&&!f[i]){run.push(Q[i]);continue}if(run.length>2){run.w=P.w;o.push(run)}run=[]}}return o}
/* 시설 바닥(주차장·광장·건물·헬리패드)을 가로지르는 도로는 시설 가장자리에서 끝낸다 */
function rnCutSites(R,sites){const S=(sites||[]).filter(s=>s.w&&s.h),inS=p=>S.some(s=>{const dx=p[0]-s.x,dy=p[1]-s.y,c=Math.cos(s.a),n=Math.sin(s.a);return Math.abs(dx*c+dy*n)<s.w/2-3&&Math.abs(dy*c-dx*n)<s.h/2-3}),o=[];
 for(const P of R){let run=[];const flush=()=>{if(run.length>1&&rnLen(run)>16){run.w=P.w;o.push(run)}run=[]};for(const p of rnResample(P,4)){if(inS(p))flush();else run.push(p)}flush()}
 return o}
/* 지하차도: 입구 앞 48 구간을 입구 방향과 한 줄로 펴고, 맞은편 입구가 있으면 서로 마주 보게 한다 */
function rnAlignPortals(portals){for(const q of portals){const{P,head}=q,Q=head?P.slice():P.slice().reverse(),e=Q[0];let i=0,l=0;while(i+1<Q.length&&l<48){l+=rnD(Q[i],Q[i+1]);i++}
  const a=Q[i],d=rnD(a,e)||1;let ux=(e[0]-a[0])/d,uy=(e[1]-a[1])/d,best=260;
  for(const o of portals){if(o===q)continue;const dx=o[0]-e[0],dy=o[1]-e[1],m=Math.hypot(dx,dy);if(m<best&&m>30&&(dx*ux+dy*uy)/m>.75&&ux*o[2]+uy*o[3]<-.4){best=m;q.to=o}}
  if(q.to){const dx=q.to[0]-e[0],dy=q.to[1]-e[1],m=Math.hypot(dx,dy);ux=dx/m;uy=dy/m}
  const c=[e[0]-ux*d*.55,e[1]-uy*d*.55],tail=[];for(let k=0;k<=8;k++){const t=k/8,v=1-t;tail.push([v*v*e[0]+2*v*t*c[0]+t*t*a[0],v*v*e[1]+2*v*t*c[1]+t*t*a[1]])}
  const N=tail.concat(Q.slice(i+1));if(!head)N.reverse();P.length=0;P.push(...N);q[2]=ux;q[3]=uy}}
function rnBuild(B,V){const sc=TNF||1,custom=(TK().venue||{}).roads;
 const hidden=V.inT||(()=>false),w=(P,v)=>{P.w=v;return P};let R;
 if(custom){R=rnVisible(custom.map(P=>{const Q=vnChaikin(P.map(p=>[p[0]*sc,p[1]*sc]),2);return w(Q,13)}),hidden)}
 else{/* 순환 도로: 막힌 곳에서 끊는다 (venue.js 와 같은 규칙) */
  const ring=[];for(const L of V.ring){let run=[];const flush=()=>{if(run.length>3&&vnLen(run)>200)ring.push(run);run=[]};for(const p of L){if(V.blk(p[0],p[1],VN_TUN.TUN)||V.onSite(p[0],p[1],7)||!V.ringNear(p[0],p[1]))flush();else run.push(p)}flush()}
  /* 출입구 길은 안쪽 진입로까지 한 줄로 → 문 앞에서 끊기지 않는다 */
  const outer=V.gates.map(g=>[[g.x+g.nx*(VN.road+4),g.y+g.ny*(VN.road+4)],g.out[0],g.out[1]]).concat(V.ext);
  const inner=rnVisible(V.roads.concat(V.links,V.routes.map(r=>r.P),V.spurs),hidden);
  R=rnStitch(rnMerge(outer.concat(inner,ring),hidden),hidden);
  for(const P of R)P.w=V.ext.some(E=>rnD(E[E.length>>1],P[P.length>>1])<60)?16:13}
 if(!custom)R=rnCutSites(R,V.sites);
 /* 지하차도 입구: 지상 길의 끝에서 더 가면 지하이고, 다른 길에 이어지지 않는 곳 */
 const portals=[];for(const P of R)for(const[e,o]of[[P[0],P[Math.min(4,P.length-1)]],[P[P.length-1],P[Math.max(0,P.length-5)]]]){const l=rnD(e,o)||1,ux=(e[0]-o[0])/l,uy=(e[1]-o[1])/l;
  if(![10,18,28].some(t=>hidden(e[0]+ux*t,e[1]+uy*t)))continue;
  if(R.some(Q=>Q!==P&&Q.some(q=>rnD(q,e)<10))||portals.some(q=>rnD(q,e)<30))continue;portals.push(Object.assign([e[0],e[1],ux,uy,P.w],{P,head:e===P[0]}))}
 rnAlignPortals(portals,R,hidden);
 const J=rnJunctions(R);
 V.net=R;V.junctions=J;V.ext=R;V.draw=[];V.ring=[];V.portals=portals;
 const on=(x,y,m)=>R.some(P=>P.some(p=>Math.abs(p[0]-x)<m&&Math.abs(p[1]-y)<m));
 V.trees=V.trees.filter(t=>!on(t[0],t[1],t[2]+8));V.lamps=V.lamps.filter(p=>!on(p[0],p[1],6));
 const atP=(x,y,m)=>portals.some(q=>Math.hypot(q[0]-x,q[1]-y)<m);V.trees=V.trees.filter(t=>!atP(t[0],t[1],t[2]+24));V.lamps=V.lamps.filter(p=>!atP(p[0],p[1],22))}
{const build=vnBuild;vnBuild=function(B){const V=build(B);if(V&&V.loops.length&&!V.net)rnBuild(B,V);return V}}

/* ---------- 피트 입구·출구 합류부 (실제 서킷처럼) ----------
   본선 가장자리에서 서서히 넓어지고 → 점선으로 나뉘고 → 두 흰 선이 벌어지며 빗금 구역 → 피트 월.
   u = 피트 길 끝(입구·출구)에서 안쪽으로 잰 거리. pass 0 = 갓길(도로보다 먼저), 1 = 노면과 선. render.js 의 bake() 가 부른다 */
const PMG={lead:120,edge:35.5,half:11.5,gore:17};
const pitLead=()=>PMG.lead/GS;
function pitMerge(x,PL,pass){const S=PL.side,H=PMG.half,L=pitLead(),sm=t=>t*t*(3-2*t);
 const dist=p=>{let m=1e18;for(const q of TR){const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<m)m=d}return Math.sqrt(m)};
 const path=P=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))};
 const stroke=(P,w,c)=>{if(P.length<2)return;path(P);x.lineWidth=w;x.strokeStyle=c;x.stroke()};
 x.save();x.lineCap='round';x.lineJoin='round';
 for(const[end,dir]of[[PL.a,1],[PL.z,-1]]){const O=[],T=[],I=[],D=[];let apart=null;
  for(let u=-L;u<=200/GS;u+=3/GS){const s=end+dir*u,lane=u>=0,c=lane?pitLn(s,PL)*S:36;
   const o=lane?pitPt(s,S*(c+H)):pt(s,S*(PMG.edge+(36+H-PMG.edge)*sm(Math.max(0,(u+L)/L))));
   const i=lane?pitPt(s,S*(c-H)):pt(s,S*(36-H)),d=lane?dist(i):0;
   O.push(o);T.push(pt(s,S*34.5));I.push(i);D.push(d);if(d>PMG.edge+PMG.gore){apart=O.length;break}}
  if(pass===0){stroke(O,13,'#a9a58f');continue}
  const n=O.length,k=D.findIndex(d=>d>PMG.edge+1.5),split=k<0?n-1:k;
  /* 겹치는 구간은 아스팔트 한 장 (먼저 있던 선·갓길을 덮는다) */
  const inner=O.map((_,j)=>pt(end+dir*(-L+j*3/GS),S*30));
  path(inner.concat(O.slice().reverse()));x.closePath();x.fillStyle='#44474c';x.fill();
  stroke(O,2.6,'#eceae4');
  /* 본선 가장자리: 갈라지기 전까지는 점선, 그 뒤로는 실선 */
  x.lineCap='butt';x.setLineDash([9,8]);stroke(T.slice(0,split+1),2.6,'#f4f4f4');x.setLineDash([]);stroke(T.slice(split),3,'#fff');
  if(split<n-1){const g=I.slice(split),t=T.slice(split);stroke(g,2.8,'#fff');
   /* 빗금 구역 */
   x.save();path(t.concat(g.slice().reverse()));x.closePath();x.clip();
   for(let j=2;j<t.length+6;j+=4){const a=t[Math.min(j,t.length-1)],b=g[Math.max(0,Math.min(j-5,g.length-1))];stroke([a,b],3.2,'rgba(240,240,236,.8)')}x.restore()}
  x.lineCap='round'}
 x.restore()}
/* 피트 월이 서는 구간: 피트 길이 본선에서 월이 들어갈 만큼 벌어진 곳부터 (빗금 구역 위에 걸치지 않게) */
function pitWallEnds(PL){const S=PL.side,dist=p=>Math.min(...TR.map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])));
 return[[PL.a,1],[PL.z,-1]].map(([end,dir])=>{let u=105/GS;while(u<220/GS&&dist(pitPt(end+dir*u,pitLn(end+dir*u,PL)-S*PMG.half))<PMG.edge+PMG.gore+1)u+=6/GS;return end+dir*u})}
