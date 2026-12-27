/* ---------- 런오프(안전지대) · 방호벽 위치 (2026-12-13) ----------
   코너마다 위험도(꺾임 + 진입 직선 길이)를 매겨 바깥쪽을 부채꼴로 넓힌다. roB(s,sd) = 그 지점의 펜스 거리.
   마셜(marshal.js)도 같은 값을 쓴다. 튜닝은 RO 값만. */
/* 안전지대 스타일: f = 펜스까지 폭 중 포장(감속) 구간 비율, 나머지가 자갈 트랩 */
const RO_STYLE={classic:{n:'기본 (포장+자갈)',f:.5},ricard:{n:'폴 리카르 (파랑·빨강 줄무늬)',f:.72},sand:{n:'잔드보르트 (모래·자갈 위주)',f:.12},turf:{n:'바레인 (포장+인조잔디)',f:.68}};
const RO_AUTO={bahrain:'turf',zandvoort:'sand'};
const RO={base:58,stBase:51,stExtra:14,escape:58,extra:92,max:150,gmax:250,n:480,key:null,b:null,c:null};
function roBuild(){
 const n=RO.n,u=TL/n,K=[...Array(n)].map((_,i)=>ks(i*u)),st=!!TK().st,base=st?RO.stBase:RO.base,
  want=[0,1].map(()=>Array(n).fill(base)),corners=[],sm=t=>t*t*(3-2*t),w=i=>((i%n)+n)%n;
 let i0=K.findIndex(k=>Math.abs(k)<.22);if(i0<0)i0=0;
 for(let j=0;j<n;){const k=K[w(i0+j)];if(Math.abs(k)<.22){j++;continue}
  const sg=Math.sign(k);let e=j,pk=0,ap=j;
  while(e<n&&Math.abs(K[w(i0+e)])>=.22&&Math.sign(K[w(i0+e)])==sg){const a=Math.abs(K[w(i0+e)]);if(a>pk){pk=a;ap=e}e++}
  let back=1;while(back<n&&Math.abs(K[w(i0+j-back)])<.22)back++;
  const sev=Math.max(0,Math.min(1,.55*(pk-.25)/.6+.6*Math.min(1,back*u/900)));
  /* FIA 방식의 근사: 진입 직선 길이·코너 급함으로 이탈 속도를 어림해 깊이를 정한다 (저속 좁게, 직선 끝·고속 코너 넓게) */
  const L=back*u*TK().km*1000/TL,kmh=Math.max(120+210*(1-Math.exp(-L/350)),320-240*Math.min(1,pk)),off=kmh>=295?165:kmh>=250?130:kmh>=200?100:74;
  const esc=st&&sev>.75,sd=sg>0?-1:1,side=sd<0?0:1,a=j-Math.round((60+160*sev)/u),p=Math.round(esc?j+(ap-j)*.25:ap+(e-ap)*.6),z=e+Math.round((100+180*sev)/u),top=st?base+RO.stExtra*sev+(esc?RO.escape:0):Math.max(base+20*sev,off);
  for(let q=a;q<=z;q++){const t=q<p?(q-a)/Math.max(1,p-a):(z-q)/Math.max(1,z-p),v=base+(top-base)*sm(Math.max(0,Math.min(1,t))),m=w(i0+q);want[side][m]=Math.max(want[side][m],v)}
  corners.push({kmh,off,a:(i0+a)*u,z:(i0+z)*u,sd,sev,pk,esc,s0:(i0+j)*u,s1:(i0+e)*u,am:(i0+ap)*u,type:st?'st':pk<.5?'asphalt':'gravel'});j=e}
 const stands=standList(),near=(x,y,r)=>TR.some(q=>(q[0]-x)**2+(q[1]-y)**2<r*r);
 const b=want.map((arr,side)=>{const sd=side?1:-1;
  const cap=arr.map((v,i)=>{const s=i*u;v=Math.min(v,RO.max);
   for(const q of stands)if(q.side===sd&&Math.abs(sWrap(s-q.at,TL))<q.len/2+20)v=Math.min(v,q.kind==='g'?104:57);
   let d=40;while(d<v){const nx=Math.min(v,d+5),p=pt(s,sd*nx);if(near(p[0],p[1],nx-3))break;d=nx}return d});
  /* 급격한 계단 없이: 기울기 제한 후 부드럽게 */
  for(let r=0;r<2;r++){for(let i=1;i<n*2;i++)cap[i%n]=Math.min(cap[i%n],cap[(i-1)%n]+u*.55);for(let i=n*2;i>0;i--)cap[(i-1)%n]=Math.min(cap[(i-1)%n],cap[i%n]+u*.55)}
  return cap.map((v,i)=>Math.min(v,(cap[w(i-2)]+cap[w(i-1)]+v+cap[w(i+1)]+cap[w(i+2)])/5))});
 /* 자연스럽게: 좁게 파인 틈을 메우고(닫힘 연산) 둥글게 다듬되, 다른 도로·관중석 한계는 넘지 않는다 */
 roSmooth(b,near,stands,u,n);
 roWedge(b,corners,near,stands,u,n);
 RO.e=roChicane(b,corners,near,stands,u,n);
 /* 편집기에서 직접 그린 안전지대: 그 구간은 자동값 대신 노드가 정한 폭 (다른 도로를 넘지는 않는다) */
 for(const z of TW.ro||[]){const P=z.pts,a=P[0][0],len=P[P.length-1][0]-a,side=z.side<0?0:1;
  for(let i=0;i<n;i++){const r=(((i*u-a)%TL)+TL)%TL;if(r>len)continue;let j=1;while(j<P.length-1&&P[j][0]-a<r)j++;
   const v=P[j-1][1]+(P[j][1]-P[j-1][1])*sm01((a+r-P[j-1][0])/Math.max(1,P[j][0]-P[j-1][0]))+7;
   let d=40;while(d<v){const nx=Math.min(v,d+5),p=pt(i*u,z.side*nx);if(near(p[0],p[1],nx-3))break;d=nx}
   b[side][i]+=(d-b[side][i])*sm01(Math.min(r,len-r)/80)}
  corners.push({a,z:a+len,sd:z.side,sev:0,pk:0,esc:false,type:z.kind==='a'?'asphalt':'gravel'})}
 RO.key=TR;RO.b=b;RO.c=corners}
/* 실제 서킷의 트랩 모양: 코너를 못 돌고 직진하는 차를 받는 쐐기꼴. 펜스를 도로와 평행하게 두지 않고
   진입 접선 · 탈출 접선 · 정점 바깥의 마감선(직선 3개)까지 넓힌다. 다른 도로·관중석 한계는 넘지 않는다. */
function roWedge(b,corners,near,stands,u,n){const w=i=>((i%n)+n)%n;
 for(const c of corners){if(c.type==='st'||(c.sev<.35&&!(c.kmh>=250)))continue;const side=c.sd<0?0:1,off=c.off,
   line=(s,o)=>{const q=pt(s,c.sd*o),a=head(s);return{q,t:[Math.cos(a),Math.sin(a)]}},
   L=[[line(c.s0,off),1],[line(c.s1,off),-1],[line(c.am,off+25+45*c.sev),0]],pad=Math.max(40,(c.s0-c.a)*.8),
   want=Array(n).fill(0);
  for(let i=Math.floor((c.s0-pad)/u);i<=Math.ceil((c.s1+pad)/u);i++){const s=i*u,sc=Math.max(c.s0,Math.min(c.s1,s)),P=pt(sc,0),a=head(sc),N=[-Math.sin(a)*c.sd,Math.cos(a)*c.sd];
   let d=RO.gmax;for(const[l,dir]of L){const den=N[0]*l.t[1]-N[1]*l.t[0];if(Math.abs(den)<1e-3)continue;const x=l.q[0]-P[0],y=l.q[1]-P[1],t=(x*l.t[1]-y*l.t[0])/den,m=(x*N[1]-y*N[0])/den;
    /* m: 선 위의 위치. 진입선은 앞쪽, 탈출선은 뒤쪽만 유효 */
    if(t>0&&!(dir===1&&-m<-60)&&!(dir===-1&&-m>60))d=Math.min(d,t)}
   const k=sm01(1-Math.abs(s-sc)/pad),j=w(i),base=b[side][j];want[j]=base+Math.max(0,d-base)*k}
  for(let i=0;i<n;i++){if(!want[i])continue;const s=i*u;let v=Math.min(want[i],RO.gmax);
   for(const q of stands)if(q.side===c.sd&&Math.abs(sWrap(s-q.at,TL))<q.len/2+20)v=Math.min(v,q.kind==='g'?104:57);
   let d=40;while(d<v){const nx=Math.min(v,d+5),p=pt(s,c.sd*nx);if(near(p[0],p[1],nx-3))break;d=nx}
   want[i]=d}
  /* 막힌 곳 옆이 계단지지 않게 */
  for(let i=1;i<n*2;i++)if(want[i%n])want[i%n]=Math.min(want[i%n],(want[(i-1)%n]||b[side][(i-1)%n])+u*1.3);
  for(let i=n*2;i>0;i--)if(want[(i-1)%n])want[(i-1)%n]=Math.min(want[(i-1)%n],(want[i%n]||b[side][i%n])+u*1.3);
  for(let i=0;i<n;i++)if(want[i])b[side][i]=Math.max(b[side][i],want[i]);
  c.a=Math.min(c.a,c.s0-pad);c.z=Math.max(c.z,c.s1+pad)}}
/* ---------- 시케인 직진 탈출로 (우선 몬자 첫 시케인) ----------
   긴 직선 뒤 처음 나오는 '반대로 꺾는 급코너 쌍'에, 진입 접선을 따라 뻗어 시케인 뒤에서 합류하는 포장 길을 낸다.
   트랙 좌표는 그대로라 꺾임이 얕으므로 길을 바깥으로 bow 만큼 휘어 사이에 섬이 생기게 한다. 방호벽은 그 길 밖 gap 까지 물린다.
   서킷별로 켜고 끄기·모양은 RO_ESC 만 고치면 된다 (길이 len · 휨 bow · 폭 절반 half · 길 바깥 여유 gap, 화면 px) */
const RO_ESC={monza:{len:272,bow:44,half:15,gap:40,paint:'#2f9a58'}};
function roChicane(b,corners,near,stands,u,n){const E=RO_ESC[TK().id];if(!E)return null;
 const L=corners.slice().sort((p,q)=>p.s0-q.s0),
  i=L.findIndex((A,i)=>{const Z=L[i+1],P=L[(i+L.length-1)%L.length];return!!Z&&A.sd!==Z.sd&&A.pk>=.45&&Z.pk>=.45&&(Z.s0-A.s1)*GS<110&&((A.s0-P.s1+TL)%TL)*GS>300});
 if(i<0)return null;
 const A=L[i],sd=A.sd,side=sd<0?0:1,p=pt(A.s0,0),q=pt(A.s0,sd),dx=Math.cos(p[2]),dy=Math.sin(p[2]),nx=q[0]-p[0],ny=q[1]-p[1],
  at=(d,o)=>{const k=E.bow*Math.sin(Math.PI*Math.max(0,Math.min(1,d/E.len)))**1.3+o;return[p[0]+dx*d+nx*k,p[1]+dy*d+ny*k]},
  path=[],wall=[];
 for(let d=0;d<=E.len;d+=8)path.push(at(d,0));
 for(let d=-24;d<=E.len+40;d+=8)wall.push(at(d,E.half+E.gap));
 /* 각 지점의 법선이 새 방호벽 선과 만나는 거리까지 펜스를 물린다 (다른 도로는 넘지 않는다) */
 const end=A.s0+(E.len+40)/GS;
 for(let k=Math.floor(A.s0/u);k<=Math.ceil(end/u);k++){const s=k*u,c=pt(s,0),r=pt(s,sd),ax=r[0]-c[0],ay=r[1]-c[1];let hit=0;
  for(let j=1;j<wall.length;j++){const[x1,y1]=wall[j-1],ex=wall[j][0]-x1,ey=wall[j][1]-y1,den=ax*ey-ay*ex;if(Math.abs(den)<1e-6)continue;
   const t=((x1-c[0])*ey-(y1-c[1])*ex)/den,m=((x1-c[0])*ay-(y1-c[1])*ax)/den;if(t>0&&t<RO.gmax&&m>=0&&m<=1&&(!hit||t<hit))hit=t}
  const m=((k%n)+n)%n;let d=40;while(d<hit){const v=Math.min(hit,d+5),o=pt(s,sd*v);if(near(o[0],o[1],v-3))break;d=v}
  if(d>b[side][m])b[side][m]=d}
 A.z=Math.max(A.z,end);
 return{...E,sd,s0:A.s0,path,wall,at}}
/* 탈출로가 지나가는 구간인가 (mood.js 가 그 위에 서킷 색 띠를 덧칠하지 않게) */
function roEscAt(s,sd){const E=RO.e;return!!E&&E.sd===sd&&((s-E.s0+10)%TL+TL)%TL<=E.len/GS+20}
/* 탈출로 바깥 방호벽: 코너 안쪽은 접힘 방지(efClamp) 때문에 폭만 늘려서는 물러나지 않으므로,
   기본 펜스가 탈출로 방호벽 선보다 안쪽인 구간(fa~fz)은 그 선의 점을 그대로 쓴다 */
function roEscWall(sd,wid){const E=RO.e;if(!E||E.sd!==sd)return null;const W=E.wall,
 near=p=>W.reduce((m,q,i)=>{const h=Math.hypot(q[0]-p[0],q[1]-p[1]);return h<m[1]?[i,h]:m},[0,1e9])[0];
 let fa=null,fz=null;
 for(let s=E.s0;s<=E.s0+E.len/GS;s+=4){const p=ptE(s,sd*efClamp(s,sd,wid(s,sd))),q=W[near(p)],c=pt(s,0);
  if(Math.hypot(p[0]-c[0],p[1]-c[1])<Math.hypot(q[0]-c[0],q[1]-c[1])){if(fa===null)fa=s;fz=s}}
 if(fa===null)return null;
 const i=near(ptE(fa,sd*efClamp(fa,sd,wid(fa,sd)))),j=near(ptE(fz,sd*efClamp(fz,sd,wid(fz,sd))));
 return{fa,fz,pts:W.slice(i,j+1).map((p,k,a)=>{const q=a[Math.min(a.length-1,k+1)],o=a[Math.max(0,k-1)];return[p[0],p[1],Math.atan2(q[1]-o[1],q[0]-o[0])]})}}
/* 탈출로 그림: 섬 도색 → 아스팔트 + 흰 테두리 → 번갈아 막는 블록 (도로·연석보다 먼저 그려 합류부는 도로가 덮는다) */
function roEscape(x){const E=RO.e;if(!E)return;const{path,at,half,len,sd,s0}=E,
  poly=(P,col)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=col;x.fill()},
  line=(P,w,col)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=col;x.stroke()};
 const road=[];for(let s=s0;s<=s0+(len-10)/GS;s+=4)road.push(pt(s,sd*40));
 poly(path.concat(road.reverse()),E.paint);
 const ds=[...Array(35)].map((_,i)=>len*i/34),
  band=(a,b,col,from,to)=>{const D=ds.filter(d=>d>=len*from&&d<=len*to);poly(D.map(d=>at(d,a)).concat(D.map(d=>at(d,b)).reverse()),col)};
 /* 길 바깥: 포장 여유 → 방호벽 앞 자갈 (탈출로 끝 쪽일수록 넓게) */
 band(half,half+E.gap-3,'#60646b',.12,.9);
 {const D=ds.filter(d=>d>=len*.3&&d<=len*.9),w=d=>(E.gap-11)*sm01((d-len*.3)/(len*.25))*sm01((len*.9-d)/(len*.12)),out=half+E.gap-4;
  poly(D.map(d=>at(d,out-w(d))).concat(D.map(d=>at(d,out)).reverse()),'#d8c493');
  for(const d0 of D)for(let k=0;k<5;k++){const d=d0+k*1.7,o=out-w(d)*((k*7+d0*3)%17)/17,q=at(d,o);x.fillStyle=k%2?'#bda671':'#eadcb4';x.fillRect(q[0],q[1],1.6,1.6)}}
 poly(ds.map(d=>at(d,-half)).concat(ds.map(d=>at(d,half)).reverse()),'#565a61');
 for(const o of[-half,half]){line(ds.map(d=>at(d,o*(1+5/half))),7,E.paint);line(ds.map(d=>at(d,o)),2,'#eceee8')}
 /* 스티로폼 블록: 첫 줄은 한쪽, 둘째 줄은 반대쪽에서 막아 S 자로 빠져나가게 */
 for(const[f,side]of[[.42,-1],[.62,1]])for(let j=0;j<4;j++){const q=at(len*f,side*(half-3-j*5.5));x.fillStyle=shC(.4);x.fillRect(q[0]-1,q[1]-1,6,4.5);x.fillStyle=j%2?'#f6f6f2':'#f07a22';x.fillRect(q[0]-2.5,q[1]-5,5,6.5)}}
function roSmooth(b,near,stands,u,n){const W=Math.max(2,Math.round(120/u)),R=Math.max(2,Math.round(30/u)),at=(a,i)=>a[((i%n)+n)%n];
 b.forEach((a,side)=>{const sd=side?1:-1,lim=a.map((v,i)=>{const s=i*u;let m=RO.max;for(const q of stands)if(q.side===sd&&Math.abs(sWrap(s-q.at,TL))<q.len/2+20)m=Math.min(m,q.kind==='g'?104:57);
    let d=40;while(d<m){const nx=Math.min(m,d+5),p=pt(s,sd*nx);if(near(p[0],p[1],nx-3))break;d=nx}return Math.max(d,v)});
  const win=(x,r,f)=>x.map((_,i)=>f(Array.from({length:2*r+1},(_,k)=>at(x,i+k-r))));
  let v=win(win(a,W,q=>Math.max(...q)),W,q=>Math.min(...q)).map((q,i)=>Math.min(q,lim[i]));
  for(let k=0;k<4;k++)v=win(v,R,q=>q.reduce((x,y)=>x+y)/q.length).map((q,i)=>Math.min(q,lim[i]));b[side]=v})}
function roB(s,sd){if(RO.key!==TR)roBuild();const n=RO.n,x=((s%TL)+TL)%TL/TL*n,i=Math.floor(x),a=RO.b[sd<0?0:1];return a[i%n]+(a[(i+1)%n]-a[i%n])*(x-i)}
/* 자갈 지대 여부: s 위치의 sd 쪽(-1/1)이 '자갈' 코너 구간 안인가 (rubber.js 자갈 자국·묻어나기가 사용) */
function roGravAt(s,sd){if(RO.key!==TR)roBuild();for(const c of RO.c){if(c.type!=='gravel'||c.sd!==sd)continue;if(Math.abs(sWrap(s-(c.a+c.z)/2,TL))<=(c.z-c.a)/2)return true}return false}
/* 노면 바깥 완충 구간 그리기 (render.js bake, 도로보다 먼저) */
/* 피트 길과 만나기 전에는 펜스가 도로 쪽으로 서서히 모인다 (그림에만 적용) */
function roTaper(PL){const R=120,a=PL.a-30/GS,z=PL.z+30/GS,sm=t=>t*t*(3-2*t);
 return(s,sd)=>{const v=roB(s,sd);if(sd!==PL.side||v<=56)return v;const r=((s+TL/2)%TL+TL)%TL-TL/2;if(r>a&&r<z)return v;
  const g=Math.min(Math.abs(sWrap(r-a,TL)),Math.abs(sWrap(r-z,TL)))*GS;return g>=R?v:56+(v-56)*sm(g/R)}}
/* 코너마다 따로 덧칠하면 다음 코너의 바탕이 앞 코너의 띠를 덮어 조각나 보인다.
   → 층(바탕 → 줄무늬 → 자갈 → 인조잔디·모래 띠)별로, 한쪽의 코너 구간들을 하나로 이어 그리고 양 끝은 서서히 좁힌다 */
const RO_JOIN=150,RO_END=80;/* 이보다 가까운 구간은 잇는다 · 끝이 좁아지는 길이 (화면 px) */
function roCover(spans,N,u){const on=new Uint8Array(N),g=Math.round(RO_JOIN/GS/u);
 for(const[a,z]of spans)for(let i=Math.floor(a/u);i<=Math.ceil(z/u);i++)on[((i%N)+N)%N]=1;
 const st=on.indexOf(1);if(st<0)return null;
 for(let k=1,last=0;k<=N;k++){const i=(st+k)%N;if(!on[i])continue;const gap=k-last-1;if(gap>0&&gap<=g)for(let m=1;m<=gap;m++)on[(st+last+m)%N]=1;last=k}
 /* 각 점에서 구간 끝까지의 거리 → 끝 좁힘 비율 0~1 */
 const d=new Float64Array(N).fill(1e9);for(let i=0;i<N;i++)if(!on[i])d[i]=0;
 for(let k=1;k<N*2;k++)d[k%N]=Math.min(d[k%N],d[(k-1)%N]+u);for(let k=N*2;k>0;k--)d[(k-1)%N]=Math.min(d[(k-1)%N],d[k%N]+u);
 return{on,k:Array.from(d,v=>sm01(Math.min(1,v*GS/RO_END)))}}
function roGround(x,skip,wid=roB){
 roBuild();
 const N=Math.ceil(TL/6),u=TL/N;
 /* 시가지 */
 for(const c of RO.c){if(c.type!=='st')continue;
  let A=[],B=[];const flush=()=>{if(A.length>1){x.beginPath();A.concat(B.reverse()).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle='#6a6e74';x.fill()}A=[];B=[]};
  for(let s=c.a;s<=c.z;s+=6){const o=Math.min(200,wid(s,c.sd)-7);if(o<=39||skip(s,c.sd)){flush();continue}A.push(pt(s,c.sd*38));B.push(pt(s,c.sd*o))}flush();
  /* 이스케이프 로드: 급제동 코너 바깥의 비상 통로 (노란 빗금) */
  if(c.esc)for(let s=c.a;s<=c.z;s+=16){const d=wid(s,c.sd)-10;if(d<72||skip(s,c.sd))continue;const p=pt(s,c.sd*48),q=pt(s+12,c.sd*d);x.strokeStyle='rgba(242,201,60,.75)';x.lineWidth=3;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke()}}
 /* 트랙 끝(연석) → 좁은 자갈·인조잔디 띠(트랙 리밋) → 포장 감속 구간 → 방호벽 앞 자갈 트랩 */
 const style=TK().roStyle||RO_AUTO[TK().id]||'classic',F=RO_STYLE[style]?RO_STYLE[style].f:.5,
  isTrap=c=>c.type==='gravel'||c.kmh>=250||style==='sand',
  run=RO.c.filter(c=>c.type!=='st'),
  layer=(pick,start)=>[-1,1].map(sd=>({sd,cv:roCover(run.filter(c=>c.sd===sd&&pick(c)).map(c=>[start(c),c.z]),N,u)})).filter(l=>l.cv),
  all=layer(()=>true,c=>c.a),traps=layer(isTrap,c=>c.a),edge=layer(()=>true,c=>c.am==null?c.a:c.am),
  gs=(s,sd)=>62+Math.max(0,wid(s,sd)-69)*F,
  /* from~to 사이를 칠한다. outer=true 면 끝에서 바깥(벽 쪽)으로, 아니면 안(도로 쪽)으로 모인다 */
  ribbon=(L,from,to,col,outer)=>{for(const{sd,cv}of L){let A=[],B=[];
    const flush=()=>{if(A.length>1){x.beginPath();A.concat(B.reverse()).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=col;x.fill()}A=[];B=[]};
    const z=Math.max(0,cv.on.indexOf(0));
    for(let n=0;n<=N;n++){const i=(z+n)%N,s=(z+n)*u;if(!cv.on[i]||skip(s,sd)){flush();continue}
     let f=typeof from=='function'?from(s,sd):from,o=Math.min(typeof to=='function'?to(s,sd):to,wid(s,sd)-7);
     if(o<=f){o=f}const k=cv.k[i];if(outer)f=o-(o-f)*k;else o=f+(o-f)*k;
     A.push(pt(s,sd*f));B.push(pt(s,sd*o))}
    flush()}};
 ribbon(all,38,300,'#60646b');
 if(style==='ricard')for(let o=62,i=0;o<220;o+=17,i++)ribbon(all,o,(s,sd)=>Math.min(o+9,isTrapAt(s,sd)?gs(s,sd):300),o<125?'#2f8fd6':'#d23b3b');
 ribbon(traps,gs,300,'#d8c493',true);
 ribbon(all,42,50,'#3f9a55');
 ribbon(edge,52,61,style==='turf'?'#4f9a46':style==='ricard'?'#e9ecef':'#cdb37c');
 /* 자갈 알갱이 · 써레 자국 */
 for(const{sd,cv}of traps)for(let s=0;s<TL;s+=5){const i=Math.floor(s/u)%N;if(!cv.on[i]||skip(s,sd))continue;const w=wid(s,sd);
  for(let o=w-7-(w-7-gs(s,sd))*cv.k[i]+3;o<w-10;o+=7){const p=pt(s+(o*7%11)-5,sd*(o+(s*3%5)));x.fillStyle=(o+s|0)%3?'#bda671':'#eadcb4';x.fillRect(p[0],p[1],1.6,1.6)}}
 function isTrapAt(s,sd){const L=traps.find(l=>l.sd===sd);return!!L&&!!L.cv.on[((Math.floor(s/u)%N)+N)%N]}}

/* 헤어핀 안쪽처럼 도로를 옆으로 민 선이 서로 엇갈려 생기는 고리를 잘라낸다 (win = 앞으로 몇 점까지 교차를 찾을지) */
function roLoopCut(V,win){const cross=(p,q,r,s)=>{const d=(q[0]-p[0])*(s[1]-r[1])-(q[1]-p[1])*(s[0]-r[0]);if(Math.abs(d)<1e-9)return null;const t=((r[0]-p[0])*(s[1]-r[1])-(r[1]-p[1])*(s[0]-r[0]))/d,u=((r[0]-p[0])*(q[1]-p[1])-(r[1]-p[1])*(q[0]-p[0]))/d;return t>=0&&t<=1&&u>=0&&u<=1?[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]:null};
 for(let i=0;i<V.length-3;i++)for(let j=Math.min(V.length-2,i+win);j>i+1;j--){const x=cross(V[i],V[i+1],V[j],V[j+1]);if(x){V.splice(i+1,j-i,x);break}}
 return V}
/* 도로 중심선에서 r 안쪽에 점이 있는가 (격자 검색) */
let _rg={key:null,m:null};
function roHit(x,y,r){if(_rg.key!==TR){const m=new Map();for(const q of TR){const k=Math.floor(q[0]/64)+','+Math.floor(q[1]/64);(m.get(k)||m.set(k,[]).get(k)).push(q)}_rg={key:TR,m}}
 const i=Math.floor(x/64),j=Math.floor(y/64);const n=Math.ceil(r/64);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const q of _rg.m.get((i+a)+','+(j+b))||[])if((q[0]-x)**2+(q[1]-y)**2<r*r)return true;return false}
/* 선을 같은 간격 step 으로 다시 나눈다 */
function roEven(V,step){const out=[V[0]];let left=step;for(let i=1;i<V.length;i++){let[x,y]=out.length?V[i-1]:V[0];const[u,v]=V[i];let L=Math.hypot(u-x,v-y);
  while(L>=left){x+=(u-x)*left/L;y+=(v-y)*left/L;out.push([x,y,V[i][2]]);L-=left;left=step}left-=L}
 const e=V[V.length-1],l=out[out.length-1];if(Math.hypot(e[0]-l[0],e[1]-l[1])>step*.3)out.push(e);return out}
/* 꺾인 선을 부드럽게. 도로에 minD 보다 가까워지는 이동은 하지 않는다 (양 끝점은 고정) */
function roSoft(V,iters,minD){const P=V.map(p=>p.slice()),/* 도로 가까운 점(안쪽)은 minD 만 지키면 자유롭게 펴고, 넓은 런오프 끝(바깥)은 안으로 당기지 않는다 (타이어 벽을 가로지르지 않게) */
   need=P.map(p=>{let d=20;while(d<280&&!roHit(p[0],p[1],d+2))d+=2;return d<minD+16?Math.min(d,minD):d});
 for(let it=0;it<iters;it++)for(let i=1;i<P.length-1;i++){const x=(P[i-1][0]+2*P[i][0]+P[i+1][0])/4,y=(P[i-1][1]+2*P[i][1]+P[i+1][1])/4;
   if(Math.abs(x-P[i][0])+Math.abs(y-P[i][1])<.03||roHit(x,y,need[i]-.01))continue;P[i][0]=x;P[i][1]=y}
 return P}
/* 한쪽(sd) 펜스 선: 끊기는 곳마다 나눈 점 목록들. 고리를 자른 뒤 다른 도로 구간에 너무 붙는 점은 비운다 */
function roFence(sd,wid,skip){const step=12/GS,win=Math.round(Math.min(1200,TL*.3)/step),runs=[];let run=[];
 const flush=()=>{if(run.length>1){let part=[];const end=()=>{if(part.length>1)runs.push(part);part=[]};
   for(const p of roLoopCut(run,win))TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<42*42)?end():part.push(p);end()}run=[]};
 const EW=roEscWall(sd,wid);let put=false;
 for(let s=0;s<=TL;s+=step){if(EW&&s>=EW.fa&&s<=EW.fz){if(!put){run.push(...EW.pts);put=true}continue}const d=efClamp(s,sd,wid(s,sd));if(skip(s,sd)||d<48){flush();continue}const p=ptE(s,sd*d);run.push([p[0],p[1],p[2]])}
 flush();return runs.map(r=>roEven(roSoft(roEven(r,8),160,56),11))}
