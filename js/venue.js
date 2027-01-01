/* ---------- 경기장 부지 (venue) (2026-12-13) ----------
   코스·런오프·관중석·피트를 감싸는 울타리 경계를 만들고, 그 안쪽(인필드 포함)은 시설 지대로 바꾼다.
   바이옴(숲·바다·도심 …)은 울타리 바깥에만 보인다. 시뮬레이션·세이브에는 영향이 없고 그림만 바뀐다.

   구조
   1) vnBuild      : 코스까지 거리장(B.D)으로 '부지 안쪽 값' S(+ = 부지 안)를 만들고 등고선(S=0)을 울타리 선으로 딴다.
                     관중석·피트 뒤 패독 자리는 울타리가 더 멀리 가도록 S 를 키운다. 물가(바다·호수)는 울타리가 비켜 간다.
                     건물·주차장은 패독 뒤 '본부 구역'(vnHub)에 붙여 놓는다. 형식·위치·주차장 수는 코스 모양과 주변 공간에 따라 코스마다 다르다.
                     출입구·광장·헬리패드·서비스 도로·가로수 자리를 정한다. 무작위는 가로수·차량 색 정도에만 쓰고, 같은 트랙은 다시 구워도 같다.
   2) venueGround  : 바닥 그림(잔디·울타리 밖 순찰로·서비스 도로·주차장·광장·패독 포장·출입구 도로). bake() 가 바이옴 바닥 위, 도로 아래에 깐다.
   3) venueProps   : 입체 소품(울타리·출입구·팀 트럭·모터홈·천막·차량·건물·가로등·나무). bake() 가 biomeProps 보다 먼저 부른다.
   4) venueIn      : 울타리 안(+여유 m)인지 → 바이옴 소품(나무·집 …)이 부지 안에 심기지 않게 render.js 가 걸러 낸다.
   값은 아래 VN 표만 고치면 된다. 울타리가 코스에서 얼마나 떨어지는가 = VN.V(± VN.wob 로 들쭉날쭉). */
const VN={V:262,wob:110,margin:460,road:38,fence:9,lot:[96,64],plaza:[112,78],lots:10,plazas:3,gates:3,trees:150};
/* 잔디 두 톤(깎은 줄무늬). 바이옴마다 색이 달라야 이어 보인다 */
const VN_LAWN={meadow:['#79a85a','#86b466'],forest:['#6c9a56','#78a762'],mountain:['#7b9366','#879f72'],coast:['#9aa968','#a6b574'],lake:['#74a35a','#80af66'],desert:['#cdb888','#d6c398'],city:['#82996f','#8da67a'],rural:['#84ab5e','#90b76a'],tropical:['#58a04e','#64ac5a']};
const VN_CAR=['#d8dce2','#2f3338','#c0453c','#3f6fb0','#e8eaee','#8a8f98','#d9b84a','#4f8a58','#7a4a7e'];
const VN_AWN=['#c0453c','#3f6fb0','#e0a93a','#4f9a58','#d8dce2','#7a4a7e'];
const VN_HALL=[{n:'media',w:62,d:30,H:20,wall:'#aeb8c6',roof:'#6f7f95'},{n:'hosp',w:60,d:34,H:16,wall:'#e8e2d4',roof:'#b4442f'},{n:'med',w:44,d:26,H:11,wall:'#f1f3f5',roof:'#d9dde2'},{n:'admin',w:56,d:30,H:14,wall:'#c9bfae',roof:'#8a9099'},{n:'tower',w:24,d:24,H:46,wall:'#9aa5b3',roof:'#6a7482'}];
const VN_C={key:null};/* 같은 코스를 다시 구울 때(날씨 변화 등) 배치를 다시 계산하지 않는다 */

const vnLawn=id=>VN_LAWN[id]||VN_LAWN.meadow;
const vnV=(B,x,y)=>VN.V+(bnFbm(x/480+7,y/480-3,B.seed+301,3)-.5)*VN.wob;
function vnInside(TS,x,y){let c=false;for(let i=0,j=TS.length-1;i<TS.length;j=i++){const a=TS[i],b=TS[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const vnShade=(c,k)=>{try{return bnRgb(bnMix(bnHex(c),k>0?[255,255,255]:[0,0,0],Math.abs(k)))}catch(e){return c}};
/* S 값 읽기(쌍선형). 격자 밖은 -60 */
function vnS(V,x,y){const u=(x-V.fx)/V.CS,v=(y-V.fy)/V.CS,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>=V.nx-1||j>=V.ny-1)return -60;
 const k=j*V.nx+i,a=u-i,b=v-j,S=V.S;return(S[k]*(1-a)+S[k+1]*a)*(1-b)+(S[k+V.nx]*(1-a)+S[k+V.nx+1]*a)*b}
/* 등고선 → 닫힌 선들 (marching squares). 변 번호: 가로 변 = (j*nx+i)*2, 세로 변 = (j*nx+i)*2+1 */
function vnContour(S,nx,ny,CS,fx,fy,lv){
 const ep=e=>{const k=e>>1,i=k%nx,j=(k-i)/nx,h=!(e&1),i2=h?i+1:i,j2=h?j:j+1,a=S[k]-lv,b=S[j2*nx+i2]-lv,t=a/(a-b);return[fx+(i+(i2-i)*t)*CS,fy+(j+(j2-j)*t)*CS]},
  adj=new Map(),link=(a,b)=>{(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)};
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i,va=S[k]-lv,vb=S[k+1]-lv,vc=S[k+nx+1]-lv,vd=S[k+nx]-lv,c=(va>0?1:0)|(vb>0?2:0)|(vc>0?4:0)|(vd>0?8:0);if(c===0||c===15)continue;
  const T=k*2,L=k*2+1,Rr=(k+1)*2+1,Bt=(k+nx)*2,mid=va+vb+vc+vd>0;
  switch(c){case 1:case 14:link(L,T);break;case 2:case 13:link(T,Rr);break;case 3:case 12:link(L,Rr);break;case 4:case 11:link(Rr,Bt);break;case 6:case 9:link(T,Bt);break;case 7:case 8:link(L,Bt);break;
   case 5:if(mid){link(T,Rr);link(L,Bt)}else{link(L,T);link(Rr,Bt)}break;
   case 10:if(mid){link(L,T);link(Rr,Bt)}else{link(T,Rr);link(L,Bt)}break}}
 const used=new Set(),out=[];
 for(const[e0]of adj){if(used.has(e0))continue;const P=[];let prev=-1,cur=e0;
  for(let g=0;g<400000;g++){used.add(cur);P.push(ep(cur));let nx_=-1,closed=false;for(const v of adj.get(cur)){if(v===prev)continue;if(v===e0&&P.length>2){closed=true;break}if(!used.has(v)){nx_=v;break}}if(closed||nx_<0)break;prev=cur;cur=nx_}
  if(P.length>10)out.push(P)}
 return out}
function vnSmooth(P,it){for(let k=0;k<it;k++){const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}P=o}return P}
const vnLen=P=>{let l=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];l+=Math.hypot(b[0]-a[0],b[1]-a[1])}return l};
/* 닫힌 선을 일정한 간격으로 다시 찍는다 */
function vnWalk(P,step){const o=[],n=P.length;let carry=0;o.push(P[0]);for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=step-carry;while(t<=l){o.push([a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l]);t+=step}carry=l-(t-step)}return o}
const vnSeg=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/l)):0;return Math.hypot(px-a[0]-dx*t,py-a[1]-dy*t)};

/* ---------- 실제 펜스 선 (2026-12-30) ----------
   화면의 펜스·타이어 벽은 런오프 기본 폭(roB)보다 바깥에 놓이는 곳이 있다. 시설·나무를 roB 로만 피해 놓으면 주차장·광장 위로 벽이 지나갔다.
   펜스 선을 배치보다 먼저 계산해 render.js(그리기)와 여기(배치)가 같은 선을 쓴다. */
let _vw={tr:null};
function vnWalls(){const PL=pitG(),key=JSON.stringify([rsKey(),PH,PL.side,PL.a,PL.z]);if(_vw.tr===TR&&_vw.key===key)return _vw;
 const PSD=PL.side,pit=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-30/GS&&r<PL.z+30/GS},noRo=(s,sd)=>sd===PSD&&pit(s);
 zones();const roW=roTaper(PL),FL=[-1,1].map(sd=>roFence(sd,escWid(roW),noRo)),FW=roFenceWid(FL,roW),H=new Map(),P=[];
 for(const side of FL)for(const r of side)for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/5)||1;
  for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n,h=Math.floor(x/48)+','+Math.floor(y/48);P.push([x,y]);(H.get(h)||H.set(h,[]).get(h)).push([x,y])}}
 const each=(x,y,r,fn)=>{for(let i=Math.floor((x-r)/48);i<=Math.floor((x+r)/48);i++)for(let j=Math.floor((y-r)/48);j<=Math.floor((y+r)/48);j++){const L=H.get(i+','+j);if(L)for(const p of L)if(fn(p))return true}return false};
 /* 점에서 펜스까지 m 안인가 · 직사각형(중심 x,y · 각 a · 크기 w×h)을 펜스가 m 여유 안으로 지나가는가 */
 const near=(x,y,m)=>each(x,y,m,p=>(p[0]-x)**2+(p[1]-y)**2<m*m),
  cross=(x,y,a,w,h,m=6)=>{const c=Math.cos(a),s=Math.sin(a);return each(x,y,Math.hypot(w,h)/2+m,p=>{const dx=p[0]-x,dy=p[1]-y;return Math.abs(dx*c+dy*s)<w/2+m&&Math.abs(dy*c-dx*s)<h/2+m})};
 /* 구간별 실제 폭: 그 자리에서 가장 먼 펜스까지. 코스 안쪽에서 펜스까지의 땅도 비운다 */
 const N=Math.ceil(TL/6),u=TL/N,C=[],W=[new Float32Array(N),new Float32Array(N)];for(let i=0;i<N;i++){const p=pt(i*u,0),q=pt(i*u,1);C.push([p[0],p[1],q[0]-p[0],q[1]-p[1]])}
 for(const p of P){let m=320*320,bi=-1;for(let i=0;i<N;i++){const d=(p[0]-C[i][0])**2+(p[1]-C[i][1])**2;if(d<m){m=d;bi=i}}if(bi<0)continue;
  const z=C[bi],k=(p[0]-z[0])*z[2]+(p[1]-z[1])*z[3]>=0?1:0,d=Math.sqrt(m);for(let j=-2;j<=2;j++){const i=(bi+j+N)%N;if(d>W[k][i])W[k][i]=d}}
 const wid=(s,sd)=>Math.max(roB(s,sd),W[sd<0?0:1][Math.floor((((s%TL)+TL)%TL)/u)%N]);
 return _vw={tr:TR,key,FL,FW,roW,near,cross,wid}}

/* 패독 뒤 '본부 구역' 배치.
   건물: 패독 뒤 도로를 따라 한 줄(코스가 휘면 같이 휜다). 자리가 모자라면 패독에서 가장 가까운 빈 땅에 한 묶음으로 모은다.
   주차장: 언제나 '붙어 있는 한 단지'(직선 격자). 패독·건물에 가장 가까우면서 가장 많이 들어가는 땅을 코스마다 찾는다. 가까운 칸부터 VIP → 직원 → 고객 */
function vnHub(B,H){
  const vr=H.vr||0;
 const{PL,PSD,inRo,usedS,used,cell}=H,at=(u,v)=>pt(PL.c+u/GS,PSD*v),ext=VN.margin-70,items=[],
  street=!!TK().st,maxLot=street?6:Math.min(VN.lots,6+Math.round(TL*GS/1800));
 /* 직선 길이(피트 앞뒤): 주차 단지의 가로·세로 비율이 코스 디자인을 따른다 */
 let str=0;for(const d of[-1,1])for(let s=0;s<1400;s+=25){if(Math.abs(ks(PL.c+d*s/GS))>.18)break;str+=25}
 const style=street?'compact':str>900?'wide':str>500?'standard':'deep',SH=[[6,2],[5,2],[3,2],[4,3]],[maxC,maxR]=SH[(['wide','standard','compact','deep'].indexOf(style)+vr)%4];
 const ok=(x,y,a,w,h,marks,list)=>{const F=s3Frame(x,y,a),P=[];if(stadHit(x,y,Math.hypot(w,h)/2+12))return false;
  for(const p of[-.5,-.25,0,.25,.5])for(const q of[-.5,0,.5])P.push(F(p*w,q*h));
  if(vnWalls().cross(x,y,a,w,h))return false;
  for(const p of P){if(p[0]<BB.x-ext||p[0]>BB.x+BB.w+ext||p[1]<BB.y-ext||p[1]>BB.y+BB.h+ext||B.dist(p[0],p[1])<62||marks.has(cell(p[0],p[1]))||B.wd(p[0],p[1])<26||inRo(p[0],p[1],8))return false}
  for(const b of list){if(Math.hypot(b.x-x,b.y-y)>b.r+Math.hypot(w,h)/2+4)continue;for(const p of P){const dx=p[0]-b.x,dy=p[1]-b.y;if(Math.abs(dx*Math.cos(b.a)+dy*Math.sin(b.a))<b.w/2+3&&Math.abs(dy*Math.cos(b.a)-dx*Math.sin(b.a))<b.h/2+3)return false}}
  return true};
 const home=at(0,250),seeds=[];for(let y=home[1]-1200;y<=home[1]+1200;y+=32)for(let x=home[0]-1200;x<=home[0]+1200;x+=32)if(B.dist(x,y)>=62)seeds.push([x,y,Math.hypot(x-home[0],y-home[1])]);
 seeds.sort((p,q)=>p[2]-q[2]);
 /* 격자 단지 찾기: 씨앗 칸에서 옆 칸으로만 넓혀 가므로 반드시 붙어 있다 */
 const cluster=(n,cw,ch,w,h,a,T,C,R)=>{let best=null,after=0;const ca=Math.cos(a),sa=Math.sin(a),list=seeds.slice().sort((p,q)=>Math.hypot(p[0]-T[0],p[1]-T[1])-Math.hypot(q[0]-T[0],q[1]-T[1]));
  for(const sd of list){if(after&&++after>220)break;const got=[],seen=new Set(['0,0']),Q=[[0,0]];let i0=0,i1=0,j0=0,j1=0;
   const xy=(i,j)=>[sd[0]+i*cw*ca-j*ch*sa,sd[1]+i*cw*sa+j*ch*ca],d2=c=>{const p=xy(c[0],c[1]);return Math.hypot(p[0]-T[0],p[1]-T[1])};
   while(Q.length&&got.length<n){Q.sort((p,q)=>d2(p)-d2(q));const[i,j]=Q.shift();
    if(Math.max(i1,i)-Math.min(i0,i)>=C||Math.max(j1,j)-Math.min(j0,j)>=R)continue;const p=xy(i,j);if(!ok(p[0],p[1],a,w,h,used,items))continue;
    got.push({x:p[0],y:p[1],i,j});i0=Math.min(i0,i);i1=Math.max(i1,i);j0=Math.min(j0,j);j1=Math.max(j1,j);
    for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(i+u)+','+(j+v);if(!seen.has(k)){seen.add(k);Q.push([i+u,j+v])}}}
   if(!got.length)continue;const far=got.reduce((s,g)=>s+Math.hypot(g.x-T[0],g.y-T[1]),0)/got.length,score=got.length*150-far;
   if(!best||score>best.score)best={got,score,sd,a,cw,ch,xy};if(got.length===n&&!after)after=1}
  return best};
 /* 1) 건물 */
 const names=['hosp','tower','media','admin','med'],hallOf=n=>VN_HALL.find(h=>h.n===n),sfU=-PL.c*GS,fl=((B.seed+vr)&1)?1:-1,order=[0,-76,76,-152,152,-230,230];
 let row=null;
 for(let t=0;t<order.length;t++){const u0=order[(t+vr)%order.length];const L=[],slots=[0,fl,-fl,2*fl,-2*fl].map(k=>u0+k*76),kt=slots.reduce((b,u,i)=>Math.abs(u-sfU)<Math.abs(slots[b]-sfU)?i:b,0),queue=['hosp','media','admin','med'];
  slots.forEach((u,i)=>{const h=hallOf(i===kt?'tower':queue[0]);if(!h)return;const c=at(u,262+h.d/2);if(!ok(c[0],c[1],c[2],h.w,h.d,usedS,L))return;L.push({kind:'hall',hall:h,u,x:c[0],y:c[1],a:c[2],w:h.w,h:h.d,r:Math.hypot(h.w,h.d)/2,seed:Math.round(u)*7+3});if(i!==kt)queue.shift()});
  if(!row||L.length>row.L.length)row={L,u0};if(L.length===5)break}
 const u0=row.u0,ha=at(u0,280)[2];let hallBlock=null;
 if(row.L.length===5)items.push(...row.L);
 else{hallBlock=cluster(5,80,54,62,34,ha,home,5,2);
  if(hallBlock&&hallBlock.got.length>row.L.length)hallBlock.got.forEach((g,i)=>{const h=hallOf(names[i]);items.push({kind:'hall',hall:h,x:g.x,y:g.y,a:ha,w:h.w,h:h.d,r:Math.hypot(h.w,h.d)/2,seed:i*31+7})});
  else{hallBlock=null;items.push(...row.L)}}
 /* 2) 주차 단지 */
 const halls=items.filter(s=>s.kind==='hall'),hc=halls.length?[halls.reduce((a,s)=>a+s.x,0)/halls.length,halls.reduce((a,s)=>a+s.y,0)/halls.length]:home,
  back=at(u0+[0,-330,330,-600,600][vr%5],380),T=hallBlock||halls.length<3?hc:[back[0],back[1]],pa=at(u0,300)[2],blocks=[];
 let need=maxLot;
 for(let k=0;k<2&&need>0;k++){const bl=cluster(need,102,76,VN.lot[0],VN.lot[1],pa,T,maxC,maxR);if(!bl)break;
  const order=bl.got.slice().sort((p,q)=>Math.hypot(p.x-hc[0],p.y-hc[1])-Math.hypot(q.x-hc[0],q.y-hc[1]));
  bl.lots=order.map(g=>{const n=items.filter(s=>s.kind==='lot').length,s={kind:'lot',role:n===0?'vip':n<3?'staff':'customer',x:g.x,y:g.y,a:pa,i:g.i,j:g.j,w:VN.lot[0],h:VN.lot[1],r:Math.hypot(VN.lot[0],VN.lot[1])/2};items.push(s);return s});
  blocks.push(bl);need-=order.length;if(order.length>=4)break}/* 한 단지가 너무 작을 때만 하나 더 */
 return{items,blocks,u0,style,maxLot,home,inRow:!hallBlock,left:names.filter(n=>!halls.some(s=>s.hall.n===n)).map(hallOf)}}

/* ---------- 울타리 (레이아웃을 따라 유동적으로) ---------- */
/* 마스크(1)까지의 거리 (8방향 2회 훑기) */
function vnDT(M,nx,ny,CS){const d=new Float32Array(nx*ny),a=CS,b=CS*1.414;for(let k=0;k<d.length;k++)d[k]=M[k]?0:1e9;
 for(const dir of[1,-1])for(let jj=0;jj<ny;jj++){const j=dir>0?jj:ny-1-jj;for(let ii=0;ii<nx;ii++){const i=dir>0?ii:nx-1-ii,k=j*nx+i;let m=d[k];const pi=i-dir,pj=j-dir;
  if(pi>=0&&pi<nx)m=Math.min(m,d[j*nx+pi]+a);if(pj>=0&&pj<ny){m=Math.min(m,d[pj*nx+i]+a);if(pi>=0&&pi<nx)m=Math.min(m,d[pj*nx+pi]+b);const q=i+dir;if(q>=0&&q<nx)m=Math.min(m,d[pj*nx+q]+b)}d[k]=m}}
 return d}
/* 닫힌 선을 직선 구간들로 단순화 (Douglas-Peucker) */
function vnSimplify(P,eps){const n=P.length;if(n<8)return P;let f=0,fd=0;for(let i=1;i<n;i++){const d=Math.hypot(P[i][0]-P[0][0],P[i][1]-P[0][1]);if(d>fd){fd=d;f=i}}
 const rec=L=>{let m=0,mi=0;for(let i=1;i<L.length-1;i++){const d=vnSeg(L[i][0],L[i][1],L[0],L[L.length-1]);if(d>m){m=d;mi=i}}return m>eps?rec(L.slice(0,mi+1)).slice(0,-1).concat(rec(L.slice(mi))):[L[0],L[L.length-1]]};
 return rec(P.slice(0,f+1)).slice(0,-1).concat(rec(P.slice(f).concat([P[0]])).slice(0,-1))}
/* 안에 있어야 할 것(코스·런오프·관중석·패독·시설)을 칠하고, 부풀렸다 다시 줄여(오목한 곳 메움) 직선 구간으로 잇는다.
   코스 여유 폭이 구간마다 달라서 어떤 쪽은 바짝 붙고 어떤 쪽은 넓은 공터가 남는다 */
function vnFence(B,items,pad,vr){
 const{nx,ny,CS,fx,fy,TS}=B,N=nx*ny,M=new Uint8Array(N),seed=B.seed+vr*131;
 const disc=(x,y,r)=>{const i0=Math.max(1,Math.ceil((x-r-fx)/CS)),i1=Math.min(nx-2,Math.floor((x+r-fx)/CS)),j0=Math.max(1,Math.ceil((y-r-fy)/CS)),j1=Math.min(ny-2,Math.floor((y+r-fy)/CS));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if((fx+i*CS-x)**2+(fy+j*CS-y)**2<=r*r)M[j*nx+i]=1};
 for(let s=0;s<TL;s+=10){const p=pt(s,0),wide=bnSm(.42,.68,bnFbm(p[0]/620+5,p[1]/620-2,seed+301,2));disc(p[0],p[1],Math.max(vnWalls().wid(s,1),vnWalls().wid(s,-1))+22+wide*130)}
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr;for(let s=q.at-q.len/2;s<=q.at+q.len/2;s+=14){const p=pt(s,q.side*far);disc(p[0],p[1],34)}}
 for(let s=pad.s0;s<=pad.s1;s+=10){const p=pt(s,pad.sd*pad.o1);disc(p[0],p[1],36)}
 for(const s of items){const F=s3Frame(s.x,s.y,s.a);for(let u=0;u<=4;u++)for(let v=0;v<=3;v++){const p=F((u/4-.5)*s.w,(v/3-.5)*s.h);disc(p[0],p[1],58)}}
 const R=230,d1=vnDT(M,nx,ny,CS),out=new Uint8Array(N);for(let k=0;k<N;k++)out[k]=d1[k]>R?1:0;
 const d2=vnDT(out,nx,ny,CS),S=new Float32Array(N);
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const x=fx+i*CS,y=fy+j*CS;let v=Math.min(300,d2[k])-R+8;
  if(v<24&&d1[k]>20&&vnInside(TS,x,y))v=24;if(!M[k]){const w=B.wd(x,y);if(w<78)v=Math.min(v,(w-78)*.6)}/* 해변·호숫가 모래까지 비켜 간다 */if(!i||!j||i===nx-1||j===ny-1)v=-60;S[k]=v}
 return vnContour(S,nx,ny,CS,fx,fy,0).map(P=>vnSimplify(P,22)).filter(P=>P.length>2&&vnLen(P)>500)}
/* 울타리 선 → 안쪽이 +인 거리값 */
function vnSdf(B,loops){const{nx,ny,CS,fx,fy}=B,N=nx*ny,I=new Uint8Array(N),O=new Uint8Array(N);
 for(let j=0;j<ny;j++){const y=fy+j*CS,X=[];for(const P of loops)for(let i=0,p=P.length-1;i<P.length;p=i++){const a=P[i],b=P[p];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}
  X.sort((a,b)=>a-b);for(let k=0;k+1<X.length;k+=2)for(let i=Math.max(0,Math.ceil((X[k]-fx)/CS));i<=Math.min(nx-1,Math.floor((X[k+1]-fx)/CS));i++)I[j*nx+i]=1}
 for(let k=0;k<N;k++)O[k]=1-I[k];const di=vnDT(O,nx,ny,CS),dO=vnDT(I,nx,ny,CS),S=new Float32Array(N);for(let k=0;k<N;k++)S[k]=I[k]?Math.min(400,di[k])-CS/2:-Math.min(400,dO[k])+CS/2;return S}
/* 저장된 시설 한 개 → 배치 객체 */
function vnItem(q){const h=q.k==='hall'?VN_HALL.find(h=>h.n===q.n)||VN_HALL[0]:null,[w,d]=h?[h.w,h.d]:q.k==='lot'?VN.lot:q.k==='plaza'?VN.plaza:[46,46];
 return{kind:q.k,x:q.x,y:q.y,a:q.a||0,w,h:d,r:Math.hypot(w,d)/2,seed:Math.abs(Math.round(q.x))%997+7,...(h?{hall:h}:{}),...(q.k==='lot'?{role:q.role||'customer'}:{}),...(q.k==='plaza'?{pk:q.pk||'fan'}:{})}}
/* 편집기에 저장된 시설이 펜스에 걸리면 가장 가까운 빈 자리로 밀고, 자리가 없으면 그리지 않는다 (저장 데이터는 그대로) */
function vnClear(items,WL){const out=[],free=(s,x,y)=>!WL.cross(x,y,s.a,s.w,s.h)&&!roHit(x,y,62+Math.min(s.w,s.h)/2)&&!out.some(o=>vnOver({x,y,a:s.a,w:s.w,h:s.h,m:2},o));
 for(const s of items){if(!WL.cross(s.x,s.y,s.a,s.w,s.h)){out.push(s);continue}
  for(let r=8,done=false;r<=240&&!done;r+=8)for(let k=0;k<24&&!done;k++){const t=k*Math.PI/12,x=s.x+Math.cos(t)*r,y=s.y+Math.sin(t)*r;if(free(s,x,y)){out.push({...s,x,y});done=true}}}
 return out}
/* 트랙 편집기용: 배경을 그리지 않고 배치만 계산 (게임 코스 상태가 미리보기로 바뀐 동안 부른다) */
function vnLayout(){const B=biomeSetup(biomeOf(TK()));bnGridInit(B);const D=B.D=new Float32Array(B.nx*B.ny);for(let j=0,k=0;j<B.ny;j++)for(let i=0;i<B.nx;i++,k++)D[k]=B.dist(B.fx+i*B.CS,B.fy+j*B.CS);VN_C.key=null;const V=vnBuild(B);VN_C.key=null;return V}

/* ---------- 도로망: 출입구 → 본부 도로 → 주차장·시설, 출입구 → 바깥 도로 (격자 최단 경로) ----------
   · 시설이 놓인 칸·관중석·피트·물은 지나가지 못하고, 트랙·런오프는 터널로만 지난다(비용 7배 → 가능하면 돌아간다).
   · 어떤 시설도 도로에 닿지 않은 채 남지 않게 한다. 바깥 도로는 울타리 밖으로 나가 지도 가장자리까지 이어진다. */
function vnHeap(){const K=[],W=[];return{n:()=>K.length,push(k,v){let i=K.length;K.push(k);W.push(v);while(i){const p=(i-1)>>1;if(K[p]<=k)break;K[i]=K[p];W[i]=W[p];i=p}K[i]=k;W[i]=v},
 pop(){const k0=K[0],v0=W[0],k=K.pop(),v=W.pop();if(K.length){let i=0;for(;;){let c=i*2+1;if(c>=K.length)break;if(c+1<K.length&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];W[i]=W[c];i=c}K[i]=k;W[i]=v}return[k0,v0]}}}
const VN_D8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];
/* 여러 시작 칸 → 가장 싼 목표 칸. 거리값은 Float64 (Float32 는 반올림 때문에 탐색이 끝나지 않는다) */
function vnDijkstra(B,cost,starts,goal,opt={}){const{nx,ny}=B,N=nx*ny,dist=new Float64Array(N).fill(1e9),prev=new Int32Array(N).fill(-1),h=vnHeap(),E=B.E,sk=E?opt.slope||0:0,pass=opt.pass;
 for(const s of starts){dist[s]=0;h.push(0,s)}
 while(h.n()){const[d,k]=h.pop();if(d>dist[k])continue;if(d>0&&goal[k]){const o=[];for(let q=k;q>=0;q=prev[q])o.push(q);return o.reverse()}
  const i=k%nx,j=(k-i)/nx;for(const[di,dj,w]of VN_D8){const i2=i+di,j2=j+dj;if(i2<0||j2<0||i2>=nx||j2>=ny)continue;const k2=j2*nx+i2;let c=cost[k2];if(pass&&pass.has(k2))c=1;if(c>=1e8){if(goal[k2])c=1;else continue}
   const nd=d+w*c+(sk?Math.abs(E[k2]-E[k])*sk:0);if(nd<dist[k2]){dist[k2]=nd;prev[k2]=k;h.push(nd,k2)}}}
 return null}
const vnCellPt=(B,k)=>{const i=k%B.nx;return[B.fx+i*B.CS,B.fy+(k-i)/B.nx*B.CS]};
const vnCellOf=(B,x,y)=>Math.max(0,Math.min(B.ny-1,Math.round((y-B.fy)/B.CS)))*B.nx+Math.max(0,Math.min(B.nx-1,Math.round((x-B.fx)/B.CS)));
function vnChaikin(P,n){for(let t=0;t<n;t++){const Q=[P[0]];for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1];Q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}Q.push(P[P.length-1]);P=Q}return P}
function vnSmoothPath(B,cells,th=2,it=2){let P=cells.map(k=>vnCellPt(B,k));if(P.length>th*2){const T=[P[0]];for(let i=th;i<P.length-1;i+=th)T.push(P[i]);T.push(P[P.length-1]);P=T}return vnChaikin(P,it)}
/* 직사각형(시설) 겹침: 분리축 검사 */
function vnCorners(r){const c=Math.cos(r.a),s=Math.sin(r.a),w=r.w/2+(r.m||0),h=r.h/2+(r.m||0);return[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[r.x+u*c-v*s,r.y+u*s+v*c])}
function vnOver(r1,r2){const A=vnCorners(r1),Bc=vnCorners(r2);for(const r of[r1,r2]){const c=Math.cos(r.a),s=Math.sin(r.a);for(const[ax,ay]of[[c,s],[-s,c]]){let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of A){const d=p[0]*ax+p[1]*ay;if(d<a0)a0=d;if(d>a1)a1=d}for(const p of Bc){const d=p[0]*ax+p[1]*ay;if(d<b0)b0=d;if(d>b1)b1=d}if(a1<b0||b1<a0)return false}}return true}
/* 도심: 출입구에서 가장 가까운 시가지 격자 도로(biome.js 132 간격)로 직각으로 나가 지도 끝까지. 울타리·물에 걸리면 null */
function vnStreet(B,V,g,cls){const c=Math.cos(B.ang),s=Math.sin(B.ang),o=g.out[1],u=o[0]*c+o[1]*s,v=-o[0]*s+o[1]*c,xy=(a,b)=>[a*c-b*s,a*s+b*c],
 nu=-g.nx*c-g.ny*s,nv=g.nx*s-g.ny*c,dirs=[[1,0],[-1,0],[0,1],[0,-1]].sort((a,b)=>b[0]*nu+b[1]*nv-a[0]*nu-a[1]*nv).slice(0,3);
 for(const[du,dv]of dirs){const line=du?Math.round((v-B.oy)/264)*264+B.oy:Math.round((u-B.ox)/264)*264+B.ox,q=du?[u,line]:[line,v],P=[o,xy(q[0],q[1])];
  for(let t=40;;t+=40){const p=xy(q[0]+du*t,q[1]+dv*t);P.push(p);if(p[0]<B.fx||p[1]<B.fy||p[0]>B.fx+(B.nx-1)*B.CS||p[1]>B.fy+(B.ny-1)*B.CS)break}
  const ok=P.slice(1).every((p,i)=>{const a=P[i];for(let t=0;t<=1;t+=.25){const x=a[0]+(p[0]-a[0])*t,y=a[1]+(p[1]-a[1])*t;if(vnS(V,x,y)>-20&&Math.hypot(x-o[0],y-o[1])>40||cls[vnCellOf(B,x,y)]===3)return false}return true});
  if(ok)return P}
 return null}
/* 지하차도: TUN = 펜스(roB) 바깥으로 더 띄우는 거리, JOIN = 두 터널 사이 지상 구간이 이보다 짧으면 하나의 긴 터널로 */
const VN_TUN={TUN:40,JOIN:150,END:40,ramp:52};
function vnTunnelize(P,hidden){const Q=[P[0]];for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));for(let t=1;t<=n;t++)Q.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n])}
 const f=Q.map(p=>hidden(p[0],p[1])),len=(i,j)=>{let l=0;for(let k=i;k<j;k++)l+=Math.hypot(Q[k+1][0]-Q[k][0],Q[k+1][1]-Q[k][1]);return l};
 for(let i=0;i<Q.length;){if(f[i]){i++;continue}let j=i;while(j+1<Q.length&&!f[j+1])j++;const L=len(i,j),l=i>0,r=j<Q.length-1;if((l&&r&&L<VN_TUN.JOIN)||((l!==r)&&L<VN_TUN.END))f.fill(true,i,j+1);i=j+1}
 return{Q,f}}
function vnNetwork(B,V,ctx){const{inRo,used,cell}=ctx,{nx,ny,CS}=B,N=nx*ny,cls=new Uint8Array(N),sOn=(s,a,b,m)=>{const dx=a-s.x,dy=b-s.y,c=Math.cos(s.a),sn=Math.sin(s.a);return Math.abs(dx*c+dy*sn)<s.w/2+m&&Math.abs(dy*c-dx*sn)<s.h/2+m};
 V.routes=[];V.ext=[];V.rsegs=[];const hash=new Map(),hk=(x,y)=>Math.floor(x/40)+','+Math.floor(y/40);
 const netM=new Uint8Array(N),addNet=P=>{for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6));for(let t=0;t<=n;t++){const x=a[0]+(b[0]-a[0])*t/n,y=a[1]+(b[1]-a[1])*t/n;netM[vnCellOf(B,x,y)]=1;const k=hk(x,y);(hash.get(k)||hash.set(k,[]).get(k)).push([x,y])}}};
 V.netNear=(x,y,m)=>{const ci=Math.floor(x/40),cj=Math.floor(y/40),r=Math.ceil(m/40);for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){const L=hash.get(i+','+j);if(L)for(const p of L)if(Math.hypot(p[0]-x,p[1]-y)<m)return true}return false};
 const nearNet=(x,y)=>{let m=1e18,b=null;const ci=Math.floor(x/40),cj=Math.floor(y/40);for(let r=1;r<=6&&!b;r++)for(let i=ci-r;i<=ci+r;i++)for(let j=cj-r;j<=cj+r;j++){const L=hash.get(i+','+j);if(L)for(const p of L){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<m){m=d;b=p}}}return b};
 /* 칸 종류: 0 평지 · 1 트랙/런오프(터널) · 2 못 지남(관중석·피트·시설) · 3 물 */
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const x=B.fx+i*CS,y=B.fy+j*CS,s=V.S[k];let c=0;if(B.wd(x,y)<28)c=3;else if(rsKey()==='imola'&&stadHit(x,y,14))c=2;else if(s>14&&B.D[k]<420){if(used.has(cell(x,y)))c=2;else if(B.D[k]<58+VN_TUN.TUN*.5||inRo(x,y,VN_TUN.TUN))c=1}cls[k]=c}
 const sites=V.sites.filter(s=>s.w&&s.h),foot=s=>{const r=Math.hypot(s.w,s.h)/2+12,o=new Set(),i0=Math.max(0,Math.floor((s.x-r-B.fx)/CS)),i1=Math.min(nx-1,Math.ceil((s.x+r-B.fx)/CS)),j0=Math.max(0,Math.floor((s.y-r-B.fy)/CS)),j1=Math.min(ny-1,Math.ceil((s.y+r-B.fy)/CS));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(sOn(s,B.fx+i*CS,B.fy+j*CS,9))o.add(j*nx+i);return o},feet=new Map();
 for(const s of sites){const f=foot(s);feet.set(s,f);for(const k of f)cls[k]=2}
 const cin=new Float32Array(N),cex=new Float32Array(N);
 for(let k=0;k<N;k++){const s=V.S[k],c=cls[k];cin[k]=s<16||c===2||c===3?1e9:c===1?7:(s<30?2.2:1);cex[k]=s>-28||c===3?1e9:1+(B.E?Math.max(0,B.E[k]-.3)*6:0)}
 const tunnels=P=>{const f=P.map(p=>cls[vnCellOf(B,p[0],p[1])]===1),o=[];for(let i=0;i<P.length;){if(!f[i]){i++;continue}let j=i;while(j+1<P.length&&f[j+1])j++;if(j>i)o.push([i,j]);i=j+1}return o};
 const keep=(P,tun)=>{V.routes.push({P,tun});addNet(P);for(let i=0;i+1<P.length;i++)V.rsegs.push([P[i],P[i+1]])};
 for(const R of V.roads.concat(V.links))addNet(R);
 /* 1) 출입구 → 본부 도로 (이미 곧게 이어진 곳은 건너뜀) */
 for(const g of V.gates){if(g.linked)continue;const q=[g.x+g.nx*(VN.road+4),g.y+g.ny*(VN.road+4)],st=vnCellOf(B,q[0],q[1]),c=vnDijkstra(B,cin,[st],netM,{pass:new Set([st])});if(!c)continue;let P=vnSmoothPath(B,c);P[0]=q;const e=nearNet(P[P.length-1][0],P[P.length-1][1]);if(e)P.push(e);keep(P,tunnels(P));g.linked=1}
 for(const R of V.spurs)addNet(R);
 /* 2) 도로에 닿지 않은 시설 → 가장 가까운 도로 (가까운 것부터 이어서 가지가 뻗게) */
 const hc=V.sites.length?[V.sites.reduce((a,s)=>a+s.x,0)/V.sites.length,V.sites.reduce((a,s)=>a+s.y,0)/V.sites.length]:[0,0];
 for(const s of sites.slice().sort((a,b)=>Math.hypot(a.x-hc[0],a.y-hc[1])-Math.hypot(b.x-hc[0],b.y-hc[1]))){let on=false;for(const L of hash.values()){for(const p of L)if(sOn(s,p[0],p[1],20)){on=true;break}if(on)break}if(on)continue;
  const own=feet.get(s),starts=[...own];if(!starts.length)starts.push(vnCellOf(B,s.x,s.y));
  const c=vnDijkstra(B,cin,starts,netM,{pass:own});if(!c){s.orphan=1;continue}let P=vnSmoothPath(B,c);P[0]=[s.x,s.y];const e=nearNet(P[P.length-1][0],P[P.length-1][1]);if(e)P.push(e);keep(P,tunnels(P))}
 /* 3) 출입구 → 지도 가장자리까지 (먼저 만든 바깥 길에 합류할 수 있다) */
 const edge=new Uint8Array(N),exM=new Uint8Array(N);for(let i=0;i<nx;i++){edge[i]=edge[(ny-1)*nx+i]=1}for(let j=0;j<ny;j++){edge[j*nx]=edge[j*nx+nx-1]=1}
 for(const g of V.gates){const o=g.out[1],st=vnCellOf(B,o[0],o[1]),goal=Uint8Array.from(edge,(v,k)=>v|exM[k]),pass=new Set([st]);
  for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=st%nx+di,j=((st-st%nx)/nx)+dj;if(i>=0&&j>=0&&i<nx&&j<ny)pass.add(j*nx+i)}
  let P=B.id==='city'?vnStreet(B,V,g,cls):null;
  if(!P){let c=vnDijkstra(B,cex,[st],goal,{pass,slope:260});
   /* 물에 막히면 다리(비싼 비용)를 허용해 다시 찾는다 */
   if(!c)c=vnDijkstra(B,cex.map((v,k)=>v<1e8?v:(V.S[k]<=-6?9:1e9)),[st],goal,{pass});
   if(!c)continue;P=vnSmoothPath(B,c,3,3);P.unshift(o)}
  V.ext.push(P);for(let i=0;i+1<P.length;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/8));for(let t=0;t<=n;t++)exM[vnCellOf(B,a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n)]=1}}
 /* 4) 부지 안 모든 도로를 같은 규칙으로: 트랙·관중석 근처는 지하, 입구 위치 기록 */
 const hidden=V.inT=(x,y)=>inRo(x,y,VN_TUN.TUN)||B.dist(x,y)<58+VN_TUN.TUN*.5||V.blkR(x,y);
 V.draw=[];V.portals=[];
 for(const P of V.routes.map(r=>r.P).concat(V.roads,V.links,V.spurs)){if(P.length<2)continue;const{Q,f}=vnTunnelize(P,hidden);let run=[];
  for(let i=0;i<=Q.length;i++){if(i<Q.length&&!f[i]){run.push(Q[i]);continue}if(run.length>2)V.draw.push(run);run=[]}
 }
 /* 입구: 지상 구간의 끝에서 더 가면 지하인 곳(다른 도로와 만나는 점은 제외). 선이 끊기는 자리마다 빠짐없이 */
 for(const P of V.draw)for(const[e,o]of[[P[0],P[Math.min(4,P.length-1)]],[P[P.length-1],P[Math.max(0,P.length-5)]]]){const dx=e[0]-o[0],dy=e[1]-o[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  if(![10,18,28].some(t=>hidden(e[0]+ux*t,e[1]+uy*t)))continue;
  if(V.draw.some(R=>R!==P&&R.some(q=>Math.hypot(q[0]-e[0]-ux*14,q[1]-e[1]-uy*14)<9))||V.portals.some(q=>Math.hypot(q[0]-e[0],q[1]-e[1])<30))continue;V.portals.push([e[0],e[1],ux,uy])}
}
/* 터널 입구(위에서 본 모습): 점점 어두워지는 진입로, 양옆 옹벽, 도로를 덮는 콘크리트 상판. (dx,dy) = 땅속으로 들어가는 방향 */
function vnPortal(x,[px,py,dx,dy,w=13]){const R=VN_TUN.ramp*.8;x.save();x.translate(px,py);x.rotate(Math.atan2(dy,dx));x.scale(1,(w+2.4)/15.4);x.lineCap='butt';
 const g=x.createLinearGradient(-R,0,0,0);g.addColorStop(0,'rgba(10,12,16,0)');g.addColorStop(1,'rgba(10,12,16,.62)');x.fillStyle=g;x.fillRect(-R,-7.7,R,15.4);
 for(const u of[-1,1]){x.fillStyle=shC(.28);x.beginPath();x.moveTo(-R,u*7.7);x.lineTo(0,u*7.7);x.lineTo(0,u*13.5);x.closePath();x.fill();
  x.fillStyle='#c6cad0';x.beginPath();x.moveTo(-R,u*7.7);x.lineTo(0,u*8.6);x.lineTo(0,u*11.6);x.lineTo(-R,u*8.6);x.closePath();x.fill()}
 x.fillStyle=shC(.3);x.fillRect(1,-10,13,24);x.fillStyle='#aeb3ba';x.fillRect(0,-12,11,24);x.fillStyle='#d3d7dc';x.fillRect(0,-12,3,24);
 x.fillStyle='#e8c93a';x.fillRect(-1.4,-9,1.4,18);x.restore()}
function vnBuild(B){
 const ov=TK().venue||{},vr=ov.v||0,sc=TNF||1,pk=JSON.stringify([TK().paint||0,ov]),n=G.teams.length;
 if(VN_C.key===TR&&VN_C.id===B.id&&VN_C.n===n&&VN_C.pk===pk&&VN_C.pit===PH)return B.vn=VN_C.vn;
 const{nx,ny,CS,fx,fy,D,TS}=B,N=nx*ny,S=new Float32Array(N).fill(-60),rn=seeded(B.seed*13+5),V={S,nx,ny,CS,fx,fy,loops:[],ring:[],gates:[],sites:[],spurs:[],roads:[],links:[],court:[],trees:[],lamps:[]};
 const PL=pitG(),PSD=PL.side,sT=i=>PL.c+(i-(n-1)/2)*PS/GS,pad={s0:sT(0)-PS/2/GS-3,s1:sT(n-1)+PS/2/GS+3,o0:148,o1:238,sd:PSD};V.pad=pad;
 /* 1) 막힌 곳 판정: 런오프·관중석·피트·코스 */
 const WL=vnWalls(),RZ=[];for(let s=0;s<TL;s+=6){const c=pt(s,0),q=pt(s,1);RZ.push([c[0],c[1],q[0]-c[0],q[1]-c[1],WL.wid(s,1),WL.wid(s,-1)])}
 const inRo=(a,b,m)=>{const R=160+m;for(const z of RZ){const u=a-z[0],v=b-z[1],e=u*u+v*v;if(e>R*R)continue;const d=(u*z[2]+v*z[3]>=0?z[4]:z[5])+m;if(e<d*d)return true}return false};
 const usedS=new Set(),used=new Set(),cell=(a,b)=>Math.floor(a/24)+','+Math.floor(b/24),markTo=(set,s,o)=>{const p=pt(s,o);set.add(cell(p[0],p[1]))};
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr+22;for(let s=q.at-q.len/2-20;s<=q.at+q.len/2+20;s+=10)for(let o=c.r0-10;o<=far;o+=14){markTo(usedS,s,q.side*o);markTo(used,s,q.side*o)}}
 for(let s=PL.a;s<=PL.z;s+=10)for(let o=50;o<=190;o+=14)markTo(used,s,PSD*o);
 for(let s=pad.s0-6;s<=pad.s1+6;s+=8)for(let o=140;o<=pad.o1+10;o+=12)markTo(used,s,PSD*o);
 const blk=(a,b,m=0)=>(rsKey()==='imola'&&stadHit(a,b,m+6))||inRo(a,b,m)||used.has(cell(a,b))||B.dist(a,b)<56+m;V.blk=blk;V.onSite=(a,b,m)=>V.sites.some(s=>{const dx=a-s.x,dy=b-s.y;return Math.abs(dx*Math.cos(s.a)+dy*Math.sin(s.a))<s.w/2+m&&Math.abs(dy*Math.cos(s.a)-dx*Math.sin(s.a))<s.h/2+m});V.blkR=(a,b)=>inRo(a,b,6)||usedS.has(cell(a,b))||B.dist(a,b)<58||B.wd(a,b)<18;
 /* 2) 본부 구역: 건물·주차장·패독 연결 도로 */
 const at=(u,v)=>pt(PL.c+u/GS,PSD*v),H=ov.items?{items:vnClear(ov.items.map(q=>vnItem({...q,x:q.x*sc,y:q.y*sc})),WL),blocks:[],u0:0,style:'custom',maxLot:0,home:at(0,250),inRow:false,left:[]}:vnHub(B,{PL,PSD,inRo,usedS,used,cell,vr}),hub=H.items;V.sites=hub;V.style=H.style;V.maxLot=H.maxLot;
 const line=(a,b,v)=>{const P=[];for(let u=a;;u+=12){const w=Math.min(u,b),p=at(w,v);P.push([p[0],p[1]]);if(w===b)break}return P},vline=(u,v0,v1)=>{const P=[];for(let v=v0;;v+=12){const w=Math.min(v,v1),p=at(u,w);P.push([p[0],p[1]]);if(w===v1)break}return P};
 const straight=(a,b)=>{const k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12)),P=[];for(let i=0;i<=k;i++)P.push([a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k]);return P};
 if(ov.items){const half=n*PS/2+60,main=line(-half,half,250);V.roads.push(main);for(const u of[-38,38])V.roads.push(vline(u,236,250));
   for(const s of hub){if(s.kind==='plaza'||s.kind==='heli')continue;const F=s3Frame(s.x,s.y,s.a),sg=(H.home[0]-s.x)*-Math.sin(s.a)+(H.home[1]-s.y)*Math.cos(s.a)>=0?1:-1,f=F(0,sg*(s.h/2+10));
    if(s.kind==='lot')V.roads.push(straight(F(-s.w/2-3,sg*(s.h/2+10)),F(s.w/2+3,sg*(s.h/2+10))));
    let q=main[0];for(const p of main)if(Math.hypot(p[0]-f[0],p[1]-f[1])<Math.hypot(q[0]-f[0],q[1]-f[1]))q=p;if(Math.hypot(q[0]-f[0],q[1]-f[1])>24)V.links.push(straight(q,f))}}
  else{const halls=hub.filter(s=>s.kind==='hall'),ru=H.inRow&&halls.length?halls.map(s=>s.u):[H.u0],u0=Math.min(...ru,H.u0-60)-46,u1=Math.max(...ru,H.u0+60)+46,main=line(u0,u1,250);
  V.roads.push(main);/* 패독 뒤 간선 도로 */
  for(const u of[H.u0-38,H.u0+38])V.roads.push(vline(u,236,250));/* 패독 → 간선 도로 */
  if(H.inRow&&halls.length)V.court.push([Math.min(...halls.map(s=>s.u-s.w/2))-10,Math.max(...halls.map(s=>s.u+s.w/2))+10,256,304]);
  /* 주차 단지: 줄마다 패독 쪽에 통로, 양 끝을 잇는 길, 간선 도로까지 진입로(코스를 만나면 아래로 지나간다) */
  for(const bl of H.blocks){const a=bl.lots[0].a,ca=Math.cos(a),sa=Math.sin(a),o=bl.lots[0],sg=(H.home[0]-o.x)*-sa+(H.home[1]-o.y)*ca>=0?1:-1,
     P=(i,j,dv)=>{const p=bl.xy(i,j);return[p[0]-sg*dv*sa,p[1]+sg*dv*ca]},I=bl.lots.map(s=>s.i),i0=Math.min(...I),i1=Math.max(...I),ends=[];
   for(const j of[...new Set(bl.lots.map(s=>s.j))]){const R=bl.lots.filter(s=>s.j===j).map(s=>s.i),A=P(Math.min(...R),j,38),Z=P(Math.max(...R),j,38),a2=[A[0]-ca*52,A[1]-sa*52],z2=[Z[0]+ca*52,Z[1]+sa*52];V.roads.push(straight(a2,z2));ends.push([a2,z2,j*-sg])}
   ends.sort((p,q)=>p[2]-q[2]);for(let k=1;k<ends.length;k++)for(const e of[0,1])V.roads.push(straight(ends[k-1][e],ends[k][e]));
   let best=null;for(const e of ends)for(const p of[e[0],e[1],[(e[0][0]+e[1][0])/2,(e[0][1]+e[1][1])/2]])for(const q of[main[0],main[main.length>>1],main[main.length-1]]){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(!best||d<best[0])best=[d,q,p]}
   if(best)V.links.push(straight(best[1],best[2]))}}
  /* 3~4) 울타리: 편집기에서 고친 것이 있으면 그대로, 아니면 레이아웃을 따라 자동 생성 */
  V.loops=ov.fence?ov.fence.map(P=>P.map(p=>[p[0]*sc,p[1]*sc])):vnFence(B,hub,pad,vr);S.set(vnSdf(B,V.loops));
  V.ringNear=(a,b)=>V.sites.some(s=>Math.hypot(s.x-a,s.y-b)<s.r+90)||V.gates.some(g=>Math.hypot(g.x-a,g.y-b)<190);
 if(!V.loops.length){VN_C.key=null;return B.vn=V}
 V.ring=vnContour(S,nx,ny,CS,fx,fy,VN.road).map(P=>vnSmooth(P,2)).filter(P=>vnLen(P)>260);
 /* 5) 출입구: 정문(고객 주차장 쪽) · 직원 입구(직원 주차장 뒤) · 반대편 서비스 입구 */
 const main=V.loops.reduce((p,q)=>vnLen(q)>vnLen(p)?q:p),RS=vnWalk(main,14),hc0=at(H.u0,320),
  far=r=>{const L=hub.filter(s=>s.role===r),d=s=>Math.hypot(s.x-H.home[0],s.y-H.home[1]);return L.length?L.reduce((a,b)=>d(b)>d(a)?b:a):null},
  cs=far('customer'),st=far('staff'),tMain=cs?[cs.x,cs.y]:[hc0[0],hc0[1]],
  tStaff=st?[st.x*2-H.home[0],st.y*2-H.home[1]]:(()=>{const p=at(H.u0,520);return[p[0],p[1]]})();
 const mkGate=idx=>{const p=RS[idx],q=RS[(idx+1)%RS.length],r=RS[(idx+RS.length-1)%RS.length];let tx=q[0]-r[0],ty=q[1]-r[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
   let gx=-ty,gy=tx;if(vnS(V,p[0]-ty*8,p[1]+tx*8)<vnS(V,p[0]+ty*8,p[1]-tx*8)){gx=ty;gy=-tx}return{x:p[0],y:p[1],tx,ty,nx:gx,ny:gy,a:Math.atan2(ty,tx),out:[p,[p[0]-gx*150,p[1]-gy*150]]}},
  gateOK=(g,st=1)=>(!st||!(inRo(g.x,g.y,24)||inRo(g.x+g.nx*46,g.y+g.ny*46,20)))&&![.25,.5,.75,1].some(t=>B.wd(g.out[0][0]+(g.out[1][0]-g.out[0][0])*t,g.out[0][1]+(g.out[1][1]-g.out[0][1])*t)<30)&&!V.gates.some(h=>Math.hypot(h.x-g.x,h.y-g.y)<260),
  byDist=t=>RS.map((p,i)=>i).sort((a,b)=>Math.hypot(RS[a][0]-t[0],RS[a][1]-t[1])-Math.hypot(RS[b][0]-t[0],RS[b][1]-t[1]));
 for(const t of[tMain,tStaff]){for(const i of byDist(t)){const g=mkGate(i);if(gateOK(g)){g.role=V.gates.length?'staff':'main';V.gates.push(g);break}}}
 if(!V.gates.length)for(const i of byDist(tMain)){const g=mkGate(i);if(gateOK(g,0)){g.role='main';V.gates.push(g);break}}
 while(V.gates.length<VN.gates){let best=-1,bi=-1;for(let i=0;i<RS.length;i+=3){const m=Math.min(1e9,...V.gates.map(h=>Math.hypot(h.x-RS[i][0],h.y-RS[i][1]))),g=mkGate(i);if(m>best&&gateOK(g)){best=m;bi=i}}if(bi<0)break;const g=mkGate(bi);g.role='service';V.gates.push(g)}
 /* 6) 나머지 시설은 목적에 맞는 곳 가까이: 입구 광장 · 관중석 팬존 · 마켓 · 헬리패드 · 못 놓은 건물 */
 const hd=(x,y)=>{let m=1e18,bi=0;for(let i=0;i<TS.length;i++){const d=(TS[i][0]-x)**2+(TS[i][1]-y)**2;if(d<m){m=d;bi=i}}const a=TS[(bi+TS.length-2)%TS.length],b=TS[(bi+2)%TS.length];return Math.atan2(b[1]-a[1],b[0]-a[0])};
 const cand=[];for(let y=BB.y-VN.margin;y<BB.y+BB.h+VN.margin;y+=24)for(let x=BB.x-VN.margin;x<BB.x+BB.w+VN.margin;x+=24){const s=vnS(V,x,y);if(s>=14)cand.push([x,y,s])}
 const segs=[];for(const R of V.roads.concat(V.links))for(let i=0;i+1<R.length;i++)segs.push([R[i],R[i+1]]);
 const sites=V.sites,okSite=(x,y,a,w,h)=>{if(WL.cross(x,y,a,w,h))return false;const F=s3Frame(x,y,a);
  for(const[u,v]of[[0,0],[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2],[0,-h/2],[0,h/2],[-w/2,0],[w/2,0]]){const p=F(u,v);if(vnS(V,p[0],p[1])<10||inRo(p[0],p[1],8)||used.has(cell(p[0],p[1]))||B.dist(p[0],p[1])<62)return false;for(const sg of segs)if(vnSeg(p[0],p[1],sg[0],sg[1])<7)return false}
  const r=Math.hypot(w,h)/2,me={x,y,a,w,h,m:8};for(const s of sites)if(s.w&&s.h?vnOver(me,{x:s.x,y:s.y,a:s.a,w:s.w,h:s.h,m:8}):Math.hypot(s.x-x,s.y-y)<(s.r+r)*.86)return false;
  {const ca=Math.cos(a),sa=Math.sin(a);for(const sg of segs){const L=Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1]);if(Math.hypot((sg[0][0]+sg[1][0])/2-x,(sg[0][1]+sg[1][1])/2-y)>r+L/2+14)continue;for(let t=0;t<=1.001;t+=Math.min(.34,6/(L||1))){const px=sg[0][0]+(sg[1][0]-sg[0][0])*t-x,py=sg[0][1]+(sg[1][1]-sg[0][1])*t-y;if(Math.abs(px*ca+py*sa)<w/2+9&&Math.abs(py*ca-px*sa)<h/2+9)return false}}}for(const g of V.gates)if(Math.hypot(g.x-x,g.y-y)<r+46)return false;return true},
  near=(kind,w,h,tx,ty,mn,mx,ex)=>{const L=cand.filter(q=>{const d=Math.hypot(q[0]-tx,q[1]-ty);return d>=mn&&d<=mx}).sort((p,q)=>Math.hypot(p[0]-tx,p[1]-ty)-Math.hypot(q[0]-tx,q[1]-ty));let tries=0;
   for(const q of L){if(++tries>900)break;const a=hd(q[0],q[1]);if(!okSite(q[0],q[1],a,w,h))continue;const s={kind,x:q[0],y:q[1],a,w,h,r:Math.hypot(w,h)/2,...ex};sites.push(s);return s}return null};
 const pc=at(0,250);
  if(!ov.items){
 /* 본부 구역에 못 들어간 건물 → 패독 가까이 (주차장은 떨어뜨려 놓지 않는다) */
 for(const h of H.left)near('hall',h.w,h.d,pc[0],pc[1],60,700,{hall:h,seed:h.w*5+1});
 const gM=V.gates.find(g=>g.role==='main')||V.gates[0],gS=V.gates.find(g=>g.role==='staff')||V.gates[0];
 if(gM)near('plaza',VN.plaza[0],VN.plaza[1],gM.x+gM.nx*130,gM.y+gM.ny*130,0,500,{pk:'fountain'});
 {const q=standList()[0];if(q){const c=STDM[q.kind==='g'?'g':'s'],t=pt(q.at,q.side*(c.r0+standRows(q)*c.dr+90));near('plaza',VN.plaza[0],VN.plaza[1],t[0],t[1],0,600,{pk:'fan'})}else near('plaza',VN.plaza[0],VN.plaza[1],pc[0],pc[1],160,700,{pk:'fan'})}
 if(gS)near('plaza',VN.plaza[0],VN.plaza[1],gS.x+gS.nx*140,gS.y+gS.ny*140,0,600,{pk:'market'});
 near('heli',46,46,pc[0],pc[1],180,1200);/* 의무실과 가까운 헬리패드 */
  }
 /* 7) 시설·출입구 → 서비스 도로 연결 */
 const ringPts=V.ring.flat(),nearOf=(L,x,y)=>{let m=1e18,b=null;for(const p of L){const d=(p[0]-x)**2+(p[1]-y)**2;if(d<m){m=d;b=p}}return[b,Math.sqrt(m)]},clearLine=(a,b)=>{const k=Math.max(12,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/20));for(let i=0;i<=k;i++){const x=a[0]+(b[0]-a[0])*i/k,y=a[1]+(b[1]-a[1])*i/k;if(inRo(x,y,2)||B.dist(x,y)<54||B.wd(x,y)<20)return false}return true};
  for(const R of V.roads.slice(0,1))for(const e of[R[0],R[R.length-1]]){const[p,d]=nearOf(ringPts,e[0],e[1]);if(p&&d<220&&clearLine(e,p))V.spurs.push([e,p])}
 for(const g of V.gates){const q=[g.x+g.nx*(VN.road+4),g.y+g.ny*(VN.road+4)];V.spurs.push([[g.x,g.y],q]);
  /* 정문·직원 입구는 본부 도로까지 진입로를 잇는다 */
  if(g.role!=='service'){const[p,d]=nearOf(V.roads.flat(),q[0],q[1]);if(p&&d<520&&clearLine(q,p)){V.spurs.push([q,p]);g.linked=1}}}
 vnNetwork(B,V,{inRo,used,cell});
 /* 8) 가로수·가로등 */
 const all=segs.concat(V.spurs,V.rsegs),sdist=(x,y)=>{let m=1e9;for(const sp of all){const d=vnSeg(x,y,sp[0],sp[1]);if(d<m)m=d}return m};
 for(let i=cand.length-1;i>0;i--){const j=Math.floor(rn()*(i+1));[cand[i],cand[j]]=[cand[j],cand[i]]}
 for(const q of cand){if(V.trees.length>=VN.trees)break;const[x,y,s]=q,r=5+rn()*4.5;if(s<20||Math.abs(s-VN.road)<10||WL.near(x,y,r+7)||blk(x,y,r+6)||sdist(x,y)<r+9)continue;
  let bad=false;for(const t of sites)if(Math.hypot(t.x-x,t.y-y)<t.r*.95+r+6){bad=true;break}if(bad)continue;for(const g of V.gates)if(Math.hypot(g.x-x,g.y-y)<70){bad=true;break}if(bad)continue;
  for(const t of V.trees)if(Math.hypot(t[0]-x,t[1]-y)<(t[2]+r)*2.2){bad=true;break}if(!bad&&!(rsKey()==='imola'&&stadHit(x,y,r*1.5)))V.trees.push([x,y,r,rn()])}
 for(const R of V.ring)for(const p of vnWalk(R,64)){if(blk(p[0],p[1],6)||!V.ringNear(p[0],p[1]))continue;const sx=vnS(V,p[0]+4,p[1]),sy=vnS(V,p[0],p[1]+4),gx=sx-vnS(V,p[0]-4,p[1]),gy=sy-vnS(V,p[0],p[1]-4),l=Math.hypot(gx,gy)||1;if(!WL.near(p[0]+gx/l*8,p[1]+gy/l*8,9))V.lamps.push([p[0]+gx/l*8,p[1]+gy/l*8])}
 for(const R of V.roads)for(let i=3;i<R.length;i+=6)if(!blk(R[i][0],R[i][1],4)&&!(V.inT&&V.inT(R[i][0],R[i][1])))if(!WL.near(R[i][0],R[i][1],9))V.lamps.push([R[i][0],R[i][1]]);
 VN_C.key=TR;VN_C.id=B.id;VN_C.n=n;VN_C.pk=pk;VN_C.pit=PH;VN_C.vn=V;return B.vn=V}

/* ---------- 바닥 ---------- */
/* 울타리 밖 순찰로의 중심선. 그리기와 나무 배치(길 비우기)가 같은 선을 쓴다 */
function vnPatrol(V){return V.patrol||(V.patrol=vnContour(V.S,V.nx,V.ny,V.CS,V.fx,V.fy,-20).filter(P=>P.length>1).map(P=>rnResample(P.concat([P[0]]),6)))}
function venueGround(x,B){
 const V=vnBuild(B);if(!V||!V.loops.length)return;
 const L=vnLawn(B.id),P=V.loops,path=g=>{g.beginPath();for(const lp of P){lp.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}};
 x.save();x.lineJoin='round';x.lineCap='butt';
 /* 울타리 밖 순찰로(자갈) */
 {x.beginPath();for(const lp of vnPatrol(V)){lp.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}
  x.lineWidth=12;x.strokeStyle='rgba(70,76,58,.16)';x.stroke();x.lineWidth=8;x.strokeStyle='#a39e8a';x.stroke()}
 /* 안쪽 잔디: 바탕 + 깎은 줄무늬 */
 path(x);x.strokeStyle=L[0];for(const[w,a]of[[64,.14],[44,.2],[26,.3],[12,.45]]){x.globalAlpha=a;x.lineWidth=w;x.stroke()}x.globalAlpha=1;
 x.fillStyle=L[0];path(x);x.fill('evenodd');
 x.save();path(x);x.clip('evenodd');
 {const cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,R=Math.hypot(BB.w,BB.h)/2+VN.margin+60,ang=(B.seed%628)/100;x.translate(cx,cy);x.rotate(ang);x.fillStyle=L[1];x.globalAlpha=.3;for(let k=-Math.ceil(R/38);k<=Math.ceil(R/38);k+=2)x.fillRect(k*38,-R,38,2*R);x.globalAlpha=1}
 x.restore();
 lsVerge(x,B);
 /* 이하는 울타리 안쪽에서만 */
 x.save();path(x);x.clip('evenodd');
 const road=(pts,w,col,edge)=>{if(pts.length<2)return;x.lineCap='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(edge){x.lineWidth=w+2.4;x.strokeStyle=edge;x.stroke()}x.lineWidth=w;x.strokeStyle=col;x.stroke();x.lineCap='butt'};
 x.restore();rnPaint(x,V.net,V.junctions||[]);x.save();path(x);x.clip('evenodd');/* 통합 도로망 (js/roads.js): 울타리 안팎을 함께 */
 /* 서비스 도로(순환): 막힌 곳(런오프·관중석·피트)에서는 끊는다 */
 const dash=pts=>{x.save();x.setLineDash([7,9]);x.lineWidth=.9;x.strokeStyle='rgba(235,228,170,.75)';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.restore()};
 const rp=[];/* 순환 도로가 트랙 때문에 끊기는 끝 = 지하차도 입구 */
 for(const R of V.ring){let run=[];const flush=()=>{if(run.length>3&&(vnLen(run)>380||run.some(p=>V.netNear(p[0],p[1],26)))){road(run,11,'#767a80','#5d6066');dash(run);
  for(const P of[run.slice().reverse(),run]){const e=P[P.length-1],o=P[P.length-4],dx=e[0]-o[0],dy=e[1]-o[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;if([10,18,28].some(t=>V.blk(e[0]+ux*t,e[1]+uy*t,VN_TUN.TUN))&&!(V.draw||[]).some(D=>D.some(q=>Math.hypot(q[0]-e[0]-ux*20,q[1]-e[1]-uy*20)<12)))rp.push([e[0],e[1],ux,uy])}}run=[]};for(let i=0;i<R.length;i++){const p=R[i];if(V.blk(p[0],p[1],VN_TUN.TUN)||V.onSite(p[0],p[1],7)||!V.ringNear(p[0],p[1]))flush();else run.push(p)}flush()}
 /* 건물 앞마당: 패독과 같은 포장으로 이어 보이게 */
 {const PL=pitG();for(const[a,b,v0,v1]of V.court)for(let u=a;u<b;u+=20){const w=Math.min(b,u+20.6),q=[[u,v0],[w,v0],[w,v1],[u,v1]].map(([p,o])=>pt(PL.c+p/GS,V.pad.sd*o)),m=pt(PL.c+(u+w)/2/GS,V.pad.sd*(v0+v1)/2);if(V.blk(m[0],m[1],8))continue;
   x.beginPath();q.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle='#9a9c98';x.fill()}}
 /* 도로망 (vnNetwork 4단계에서 지상 구간만 남긴 선) */
 {const D=V.draw||[],pl=(P,w,c)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=c;x.stroke()};
  x.lineCap='round';for(const P of D)pl(P,15.4,'#575a60');for(const P of D)pl(P,13,'#6f7378');x.lineCap='butt';for(const P of D)if(P.length>5)dash(P);}
 /* 패독 포장: 피트 차고 뒤 트럭·모터홈 자리 */
 {const pd=V.pad,A=[],Bq=[];for(let s=pd.s0;s<=pd.s1+.01;s+=6){A.push(pt(s,pd.sd*pd.o0));Bq.push(pt(s,pd.sd*pd.o1))}
  x.beginPath();A.concat(Bq.reverse()).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle='#8f918c';x.fill();x.lineWidth=1.6;x.strokeStyle='#b9bbb6';x.stroke();
  G.teams.forEach((t,i)=>{const s=pd.s0+3+(i+.5)*PS/GS,a=PS/2/GS-3,q=[pt(s-a,pd.sd*(pd.o0+6)),pt(s+a,pd.sd*(pd.o0+6)),pt(s+a,pd.sd*(pd.o1-6)),pt(s-a,pd.sd*(pd.o1-6))];
   x.beginPath();q.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=t.color+'26';x.fill();x.lineWidth=1.1;x.strokeStyle=t.color+'99';x.stroke()})}
 /* 시설별 바닥 */
 for(const s of V.sites){x.save();x.translate(s.x,s.y);x.rotate(s.a);const w=s.w,h=s.h;
  if(s.kind==='lot'){x.fillStyle='#5d6066';x.fillRect(-w/2,-h/2,w,h);x.lineWidth=1.4;x.strokeStyle='#8f9298';x.strokeRect(-w/2+.7,-h/2+.7,w-1.4,h-1.4);
   x.strokeStyle=s.role==='vip'?'rgba(232,196,92,.85)':s.role==='staff'?'rgba(150,200,255,.75)':'rgba(240,240,236,.6)';x.lineWidth=.7;x.beginPath();const nc=13,x0=-w/2+(w-nc*7)/2;for(const ry of[-25,-11,11,25])for(let c=0;c<=nc;c++){x.moveTo(x0+c*7,ry-7);x.lineTo(x0+c*7,ry+7)}x.stroke()}
  else if(s.kind==='plaza'){x.fillStyle='#b9b4a6';x.fillRect(-w/2,-h/2,w,h);x.strokeStyle='rgba(120,114,100,.45)';x.lineWidth=.6;x.beginPath();for(let u=-w/2+8;u<w/2;u+=8){x.moveTo(u,-h/2);x.lineTo(u,h/2)}for(let v=-h/2+8;v<h/2;v+=8){x.moveTo(-w/2,v);x.lineTo(w/2,v)}x.stroke();x.lineWidth=2;x.strokeStyle='#8d8979';x.strokeRect(-w/2+1,-h/2+1,w-2,h-2);
   if(s.pk==='fountain'){x.fillStyle='rgba(95,90,78,.25)';x.beginPath();x.arc(0,0,27,0,7);x.fill()}}
  else if(s.kind==='hall'){x.fillStyle='#9a9c98';x.fillRect(-w/2-6,-h/2-6,w+12,h+12);x.lineWidth=1.2;x.strokeStyle='#b8bab5';x.strokeRect(-w/2-5.4,-h/2-5.4,w+10.8,h+10.8)}
  else if(s.kind==='heli'){x.fillStyle='#6a6e74';x.beginPath();x.arc(0,0,22,0,7);x.fill();x.lineWidth=2;x.strokeStyle='#e8e8e4';x.beginPath();x.arc(0,0,18,0,7);x.stroke();x.rotate(-s.a);x.fillStyle='#e8e8e4';x.font='bold 22px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('H',0,1)}
  x.restore()}
 x.restore();
 /* 출입구 도로: 울타리 밖으로 뻗는다 */
 x.restore();
 /* 지하차도 입구: 울타리에 잘리거나 시설 바닥에 덮이지 않게 맨 마지막에 */
 for(const q of V.portals||[])vnPortal(x,q)}

/* ---------- 입체 소품 ---------- */
function vnTruck(sc,p,ang,col,flip){/* 트레일러 + 캡 */
 const a=ang+(flip?Math.PI:0),F=s3Frame(p[0],p[1],a),T=s3Quad(F,-24,-6,16,6),C=s3Quad(F,16.6,-5,26,5);sc.shadow(T,12);sc.shadow(C,8);
 sc.add(p[1],x=>{s3Prism(x,T,0,12,'#e6e9ed','#f3f4f6',(i,at)=>{if(i===0||i===2){s3Poly(x,[at(0,.18),at(1,.18),at(1,.58),at(0,.58)],col);s3Poly(x,[at(0,.62),at(1,.62),at(1,.7),at(0,.7)],'#2b2f38')}});
  s3Prism(x,C,0,8,'#2c3138','#3d434b',(i,at)=>{if(i===1)s3Poly(x,[at(.1,.5),at(.9,.5),at(.9,.88),at(.1,.88)],'#8fb4d8')})})}
function vnMotorhome(sc,p,ang,col,flip){
 const a=ang+(flip?Math.PI:0),F=s3Frame(p[0],p[1],a),B=s3Quad(F,-14,-5.4,14,5.4);sc.shadow(B,10);
 sc.add(p[1],x=>s3Prism(x,B,0,10,'#dde0e5','#eef0f3',(i,at)=>{if(i===0||i===2){s3Poly(x,[at(0,.3),at(1,.3),at(1,.42),at(0,.42)],col);for(let k=0;k<4;k++)s3Poly(x,[at(.08+k*.22,.52),at(.24+k*.22,.52),at(.24+k*.22,.82),at(.08+k*.22,.82)],'#4f627e')}else if(i===1)s3Poly(x,[at(.1,.5),at(.9,.5),at(.9,.9),at(.1,.9)],'#8fb4d8')}))}
function vnTent(sc,p,ang,col,w,d,z=9){
 const F=s3Frame(p[0],p[1],ang),B=s3Quad(F,-w/2,-d/2,w/2,d/2);sc.shadow(B,z);
 sc.add(p[1],x=>{x.strokeStyle='#4a505a';x.lineWidth=1.2;for(const q of B){x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0],q[1]-z*S3.tilt);x.stroke()}
  s3Poly(x,B,col,z);x.strokeStyle='rgba(255,255,255,.85)';x.lineWidth=1.2;x.beginPath();const m=(i,j,t)=>[B[i][0]+(B[j][0]-B[i][0])*t,B[i][1]+(B[j][1]-B[i][1])*t-z*S3.tilt];for(let t=.25;t<.9;t+=.25){const u=m(0,1,t),v=m(3,2,t);x.moveTo(u[0],u[1]);x.lineTo(v[0],v[1])}x.stroke()})}
function vnStall(sc,F,u,v,w,d,col){
 const B=s3Quad(F,u-w/2,v-d/2,u+w/2,v+d/2),c=F(u,v);sc.shadow(B,5);sc.add(c[1],x=>s3Prism(x,B,0,5,'#c9c3b4','#d8d2c4'));vnTent(sc,[c[0],c[1]+.2],0,col,w,d,10)}
function vnLamp(sc,p,H=15){sc.add(p[1],x=>{x.fillStyle=shC(.22);x.beginPath();x.ellipse(p[0]+1.6,p[1]+1.2,2.2,1.2,.64,0,7);x.fill();x.strokeStyle='#4a505a';x.lineWidth=1.3;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[0],p[1]-H*S3.tilt-2);x.stroke();x.fillStyle='#f2e6a8';x.beginPath();x.arc(p[0],p[1]-H*S3.tilt-2.2,1.5,0,7);x.fill();
  if(typeof litBoost=='function'){const b=litBoost();if(b>1.03){x.save();x.globalCompositeOperation='lighter';x.globalAlpha=Math.min(.9,.18+(b-1)*.5);x.drawImage(glowSprite(255,226,140),p[0]-8,p[1]-H*S3.tilt-2.2-8,16,16);x.restore()}}})}
function vnCar(sc,p,ang,col){sc.add(p[1],x=>{x.save();x.translate(p[0],p[1]);x.rotate(ang);x.fillStyle=shC(.26);x.fillRect(-5.6,-2.2,12,5.6);const h=1.6*S3.tilt*3;
  x.fillStyle=col;x.fillRect(-6,-2.8,12,5.6);x.fillStyle=s3Shade(col.length===7?col:'#888888',1.12);x.fillRect(-3.4,-2.5-h*.2,6.4,5-h*.2);x.fillStyle='#2a3342';x.fillRect(1.6,-2.2-h*.2,1.8,4.4-h*.2);x.restore()})}
function venueProps(B,E){
 const V=B.vn;if(!V||!V.loops.length)return;V.lit=[];const{sc}=E,rn=seeded(B.seed*17+9),T=S3.tilt,n=G.teams.length,PL=pitG(),PSD=PL.side;
 /* 울타리 (출입구 자리는 열어 둔다) */
 for(const lp of V.loops){const RS=vnWalk(lp,14);for(let i=0;i<RS.length;i++){const p=RS[i],q=RS[(i+1)%RS.length],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(V.gates.some(g=>Math.hypot(g.x-mx,g.y-my)<24))continue;s3Fence(sc,p,q,VN.fence)}}
 /* 출입구: 경비실 둘 + 아치 */
 V.gates.forEach((g,gi)=>{const F=s3Frame(g.x,g.y,g.a);
  for(const sg of[-1,1]){const c=[g.x+g.tx*sg*26+g.nx*6,g.y+g.ty*sg*26+g.ny*6],Bq=s3Quad(s3Frame(c[0],c[1],g.a),-6,-5,6,5);sc.shadow(Bq,12);sc.add(c[1],x=>s3Prism(x,Bq,0,12,'#d9dde2','#b4442f',(i,at)=>s3Poly(x,[at(.12,.3),at(.88,.3),at(.88,.72),at(.12,.72)],'#4f627e')))}
  const p1=[g.x+g.tx*20,g.y+g.ty*20],p2=[g.x-g.tx*20,g.y-g.ty*20];
  sc.add(Math.max(p1[1],p2[1])+1,x=>{x.strokeStyle='#4a505a';x.lineWidth=2;for(const q of[p1,p2]){x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0],q[1]-26*T);x.stroke()}
   x.fillStyle=gi%2?'#2f5fb0':'#c0453c';x.beginPath();x.moveTo(p1[0],p1[1]-26*T);x.lineTo(p2[0],p2[1]-26*T);x.lineTo(p2[0],p2[1]-15*T);x.lineTo(p1[0],p1[1]-15*T);x.closePath();x.fill();
   x.strokeStyle='#fff';x.lineWidth=1;x.beginPath();x.moveTo(p1[0],p1[1]-20.5*T);x.lineTo(p2[0],p2[1]-20.5*T);x.stroke()})});
 /* 패독: 팀마다 트럭·모터홈·천막 */
 G.teams.forEach((t,i)=>{const s=PL.c+(i-(n-1)/2)*PS/GS,jit=(rn()-.5)*4/GS,flip=i%2===1;
  vnTruck(sc,pt(s+jit,PSD*168),pt(s,0)[2],t.color,flip);
  vnMotorhome(sc,pt(s-(rn()-.5)*6/GS,PSD*191),pt(s,0)[2],t.color,!flip);
  vnTent(sc,pt(s+4/GS,PSD*211),pt(s,0)[2],t.color,22,11);
  for(let k=0;k<3;k++){const q=pt(s-14/GS+k*7/GS,PSD*(158+((k*5)%3)*0)),F=s3Frame(q[0],q[1],q[2]),Bq=s3Quad(F,-2.6,-2,2.6,2);sc.shadow(Bq,4);sc.add(q[1],x=>s3Prism(x,Bq,0,4,'#2b2f38','#454c58'))}});
 /* 주차장 · 광장 · 건물 · 헬리패드 */
 for(const s of V.sites){const F=s3Frame(s.x,s.y,s.a);
  if(s.kind==='lot'){const nc=13,x0=-s.w/2+(s.w-nc*7)/2;for(const[ri,ry]of[-25,-11,11,25].entries())for(let c=0;c<nc;c++){if(rn()>(s.role==='vip'?.4:s.role==='staff'?.55:.8))continue;const q=F(x0+(c+.5)*7+(rn()-.5)*.8,ry+(rn()-.5)*1.2);vnCar(sc,q,s.a+Math.PI/2,s.role==='vip'?(rn()<.7?'#1c1f24':'#e8eaee'):VN_CAR[(rn()*VN_CAR.length)|0])}
   for(const[u,v]of[[-s.w/2,-s.h/2],[s.w/2,-s.h/2],[s.w/2,s.h/2],[-s.w/2,s.h/2]]){const q=F(u*.96,v*.96);vnLamp(sc,q,16);V.lit.push([q[0],q[1],16])}}
  else if(s.kind==='plaza'){const pk=s.pk;
   if(pk==='fan'){const st=s3Quad(F,-24,-s.h/2+6,24,-s.h/2+18),bk=s3Quad(F,-24,-s.h/2+4,24,-s.h/2+6);sc.shadow(st,5);sc.shadow(bk,22);sc.add(F(0,-s.h/2+12)[1],x=>{s3Prism(x,st,0,5,'#4a505a','#6b7380');s3Prism(x,bk,0,22,'#23262d','#3a3f4a',(i,at)=>{if(i===0||i===2)s3Poly(x,[at(.06,.2),at(.94,.2),at(.94,.9),at(.06,.9)],'#c0453c')})});
    for(let k=0;k<6;k++){const u=-s.w/2+14+k*(s.w-28)/5;vnStall(sc,F,u,s.h/2-11,13,9,VN_AWN[(k+s.seed|0)%VN_AWN.length])}}
   else if(pk==='fountain'){const c=[s.x,s.y];sc.add(c[1]-1,x=>{x.fillStyle=shC(.2);x.beginPath();x.ellipse(c[0]+2,c[1]+2,25,15,0,0,7);x.fill();x.fillStyle='#d6d2c6';x.beginPath();x.ellipse(c[0],c[1],23,14,0,0,7);x.fill();x.fillStyle='#4f93b8';x.beginPath();x.ellipse(c[0],c[1],19,11.4,0,0,7);x.fill();
     x.strokeStyle='rgba(255,255,255,.6)';x.lineWidth=.8;for(let r=5;r<19;r+=5){x.beginPath();x.ellipse(c[0],c[1]+1,r,r*.6,0,0,7);x.stroke()}
     x.strokeStyle='#f4f8fb';x.lineWidth=1.8;x.beginPath();x.moveTo(c[0],c[1]);x.lineTo(c[0],c[1]-16*T-6);x.stroke();for(let k=0;k<8;k++){const a=k*.785;x.beginPath();x.moveTo(c[0],c[1]-16*T-6);x.quadraticCurveTo(c[0]+Math.cos(a)*7,c[1]-16*T-9,c[0]+Math.cos(a)*10,c[1]-3);x.lineWidth=.8;x.stroke()}});
    for(const[u,v]of[[-s.w/2+9,-s.h/2+8],[s.w/2-9,-s.h/2+8],[-s.w/2+9,s.h/2-8],[s.w/2-9,s.h/2-8]]){const q=F(u,v),Bq=s3Quad(s3Frame(q[0],q[1],s.a),-5,-1.6,5,1.6);sc.shadow(Bq,3);sc.add(q[1],x=>s3Prism(x,Bq,0,3,'#7a5a3a','#a07a52'))}}
   else{for(let k=0;k<8;k++){const row=k<4?-1:1,u=-s.w/2+16+(k%4)*(s.w-32)/3;vnStall(sc,F,u,row*(s.h/2-12),14,9,VN_AWN[(k+3)%VN_AWN.length])}
    for(let k=0;k<3;k++){const q=F(-24+k*24,0);sc.add(q[1],x=>{x.fillStyle=shC(.22);x.beginPath();x.ellipse(q[0]+3,q[1]+2,8,4.5,0,0,7);x.fill();x.strokeStyle='#6b5a44';x.lineWidth=1;x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0],q[1]-10*T-4);x.stroke();for(let j=0;j<8;j++){x.fillStyle=j%2?'#fff':VN_AWN[k];x.beginPath();x.moveTo(q[0],q[1]-10*T-5);x.arc(q[0],q[1]-10*T-5,8,j*.785,(j+1)*.785);x.closePath();x.fill()}})}}}
  else if(s.kind==='hall'){const h=s.hall;bnBldg(sc,s.x,s.y,s.a,h.w,h.d,h.H,h.wall,h.roof,s.seed);
   if(h.n==='med')sc.add(s.y+h.d/2+1,x=>{const cy=s.y-h.H*T;x.fillStyle='#d8412f';x.fillRect(s.x-6,cy-1.6,12,3.2);x.fillRect(s.x-1.6,cy-6,3.2,12)});
   if(h.n==='tower')sc.add(s.y+h.d/2+1,x=>{const cy=s.y-h.H*T;x.strokeStyle='#4a505a';x.lineWidth=1.2;x.beginPath();x.moveTo(s.x,cy);x.lineTo(s.x,cy-14);x.stroke();x.fillStyle='#d8412f';x.fillRect(s.x,cy-14,7,4)})}
  else if(s.kind==='heli'){sc.add(s.y-30,x=>{x.fillStyle=shC(.18);x.beginPath();x.ellipse(s.x+3,s.y+3,6,3,0,0,7);x.fill()})}}
 /* 가로등(서비스 도로) · 나무 */
 for(const p of V.lamps){vnLamp(sc,p,15);V.lit.push([p[0],p[1],15])}
 const pal=['tropical','coast','desert'].includes(B.id),con=B.id==='mountain';
 const A=['#336b36','#4a8a45','#6aab58'],Bc=['#285a31','#397a3f','#55964f'],Dr=['#6e7c3e','#8a9648','#a6ae5c'],Pn=['#1f4a2c','#2a5e38','#3a7447'];
 for(const t of V.trees){const[x,y,r,u]=t;if(pal)bnPalm(sc,x,y,r+1,'#2f8a3c','#58b04e');else if(con)bnConifer(sc,x,y,r,Pn,false);else bnBroad(sc,x,y,r,B.id==='desert'?Dr:u<.5?A:Bc)}}

/* 울타리 안(+m)인가: 바이옴 소품(나무·집·바위)이 부지 안에 놓이지 않게 render.js 가 쓴다. 출입구 도로 위도 막는다 */
function venueIn(B){const V=B.vn;if(!V||!V.loops.length)return()=>false;
 return(x,y,m)=>{if(vnS(V,x,y)>-m)return true;for(const g of V.gates)if(vnSeg(x,y,g.out[0],g.out[1])<14+m)return true;return false}}
