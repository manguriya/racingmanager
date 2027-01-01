/* ---------- 충격 흡수 방호벽: 타이어 · 테크프로 (barrier.js) ----------
   타이어: 겹겹이 묶은 타이어 + 트랙 쪽 컨베이어 벨트(고무판). 상설 서킷의 런오프 끝.
   테크프로: 앞줄 회색 블록 + 뒷줄 빨강·흰색 블록. 시가지와 초고속(322km/h~) 충돌 지점. */
/* 충돌 판정용 기록: 그려진 충격 흡수재의 트랙 쪽 면이 펜스(roB)에서 얼마나 안쪽(트랙 쪽)에 있는지.
   BRZ.p[0|1][구간 번호] = 안쪽으로 튀어나온 거리 (없으면 undefined). 그릴 때(render.js 방호벽 루프) 채운다 → js/incident.js 의 roF·incTyre 가 읽는다 */
const BRZ={key:null,p:[[],[]],t:[],b:[]};/* t·b = 놓인 타이어·테크프로 블록 (충돌 변형용, js/dent.js) */
/* 타이어 하나 */
function brTyre(x,a,b,col){const up=3.5*S3.tilt,dark=cleanEdge();/* 정리한 트랙: 타이어도 서킷 색, 안쪽 구멍은 어둡게 */
 x.fillStyle=shC(.13);x.beginPath();x.arc(a+3.4,b+2.5,3.8,0,7);x.fill();x.fillStyle=shC(.24);x.beginPath();x.arc(a+2,b+1.5,3.2,0,7);x.fill();
 x.fillStyle='#24262b';x.beginPath();x.arc(a,b,3.1,0,7);x.fill();
 x.fillStyle=col;x.beginPath();x.arc(a,b-up,3.1,0,7);x.fill();
 x.fillStyle=dark?'#24262b':'#17181c';x.beginPath();x.arc(a,b-up,dark?1.2:1.45,0,7);x.fill()}
/* 정리한 트랙: 타이어 한 줄 밑에 어두운 바탕을 깔아 사이로 바닥이 비치지 않게 (null 이나 벌어진 곳은 끊는다) */
function brBase(sc,row,pitch=6.6){if(!cleanEdge())return;const up=3.5*S3.tilt*.7;
 for(let i=1;i<row.length;i++){const f=row[i-1],g=row[i];if(!f||!g||Math.hypot(f[0]-g[0],f[1]-g[1])>pitch*1.6)continue;
  sc.add(Math.min(f[1],g[1])-.5,x=>{x.strokeStyle='#2a2c31';x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(f[0],f[1]-up);x.lineTo(g[0],g[1]-up);x.stroke()})}}
/* 정리한 트랙: 전용 구간 타이어의 트랙 쪽 벨트 (130px 마다 색 교대) */
function brBelt(sc,row,cols){if(!cleanEdge())return;const up=3.5*S3.tilt;
 for(let i=1;i<row.length;i++){const f=row[i-1],g=row[i];if(!f||!g||Math.hypot(f[0]-g[0],f[1]-g[1])>11)continue;const col=cols[Math.floor(i/20)%cols.length];
  sc.add(Math.max(f[1],g[1])+6,x=>{x.strokeStyle=col;x.lineWidth=4.4;x.lineCap='round';x.beginPath();x.moveTo(f[0],f[1]-up);x.lineTo(g[0],g[1]-up);x.stroke()})}}
function brMark(sd,a,z,prot){const A=BRZ.p[sd<0?0:1];for(let k=Math.floor(a/2);k<=Math.floor(z/2);k++){const i=((k%Math.ceil(TL/2))+Math.ceil(TL/2))%Math.ceil(TL/2);if(!(A[i]>=prot))A[i]=prot}}
const BR_TYRE={default:['#d0342c','#ece9e2'],suzuka:['#ece9e2','#ece9e2'],zandvoort:['#2f7d55','#2f7d55']};
function brWall(sc,c,wid,skip0,fit,rows){
 /* 다른 코너의 안쪽(라운딩 구간)에는 방호벽을 겹쳐 놓지 않는다 */
 const skip=(s,sd)=>skip0(s,sd)||efList().some(f=>f.sd===sd&&efGap(f,s)*GS<50)||ks(s)*sd>.3||(q=>escHit(q[0],q[1],8))(pt(s,sd*(wid(s,sd)-14)));/* 코너 안쪽과 탈출로 위에는 방호벽을 두지 않는다 */
 const tec=TK().st||c.kmh>=(cleanEdge()?250:322);/* 정리한 트랙: 고속 충돌 지점은 테크프로 */
 if(!tec)return brTyres(sc,c,wid,skip,fit,Math.max(2,Math.min(rows+1,3)));
 const pitch=tec?10.5:6.2,gap=tec?6.6:5.8,depth=tec?Math.max(2,Math.min(rows,2)):rows+1,
  cols=trkCol().b,h=3.5;
 const edge=s=>wid(s,c.sd)-7,at=(s,o)=>pt(s,c.sd*o);
 /* 테크프로는 이어진 구간 단위로 모았다가 놓는다. 정리한 트랙에서는 타이어에서 바꾼 벽(250~321)의 10블록(약 105px) 미만 토막은 버린다 (직선에 조각이 생김) */
 let pend=[];const flush=()=>{if(!cleanEdge()||TK().st||c.kmh>=322||pend.length>=10)pend.forEach(f=>f());pend=[]};
 let q=null,d=0,n=0,prev=null;
 for(let s=c.a;s<=c.z;s+=.6){const o=edge(s),p=at(s,o);if(q)d+=Math.hypot(p[0]-q[0],p[1]-q[1]);q=p;if(d<pitch)continue;d-=pitch;n++;
  /* 시가지는 벽이 도로에 바짝 붙어 있다: 폭에 들어가는 줄 수만 벽에 붙여 놓는다 (런오프가 넓어야만 놓던 조건은 시가지에 적용하지 않는다) */
  const st=!!TK().st,dp=st?Math.min(depth,Math.floor((o-43.5)/gap)+1):depth;
  if(skip(s,c.sd)||(st?dp<1:o-depth*gap<44||!fit(s,0))){flush();prev=null;continue}
  if(tec){const mod=n;pend.push(()=>{const s1=s+Math.max(1,pitch-1.2),o1=edge(s1),Q=[at(s,o),at(s1,o1)];
   if(Math.abs(o1-o)>4||Math.hypot(Q[1][0]-Q[0][0],Q[1][1]-Q[0][1])>pitch*1.7)return;
   if(!brOk(Q[0],s,30,8)||!brOk(Q[1],s1,30,8))return;
   brMark(c.sd,s,s1,7+(dp-1)*gap+2.4);/* 테크프로 */
   for(let r=0;r<dp;r++){const f=r*gap,P=[at(s,o-f+2.4),at(s1,o1-f+2.4),at(s1,o1-f-2.4),at(s,o-f-2.4)],front=r===dp-1&&(!st||dp>1),
     red=!front&&mod%2===0,banner=front&&TK().st&&Math.floor(mod/6)%3===0;
    const mute=cityLook(),side=mute?(front?'#5f646d':red?'#6d7480':'#a9adb4'):banner?'#d9a81c':front?'#73777e':red?'#8f231c':'#b9bcc2',
     top=mute?(front?'#8b9099':red?'#8f97a3':'#d4d7dc'):banner?'#f2c230':front?'#a8acb3':red?'#d8392f':'#f1f2f4';
    const lc=!banner?cols[mod%cols.length]:null,sd2=lc?s3Shade(lc,.72):side,tp=lc||top;
    BRZ.b.push({P,h:front?3.2:5,side:sd2,top:tp});
    sc.add(P[0][1],x=>{/* 외톨이 조각(주변 30px 안에 블록 3개 이하)은 그리지 않는다 */
      let n=0;for(const q of BRZ.b)if(Math.hypot(q.P[0][0]-P[0][0],q.P[0][1]-P[0][1])<30&&++n>3)break;if(n>3)s3Prism(x,P,0,front?3.2:5,sd2,tp)})}});
   continue}}
 flush()}
/* 타이어 방호벽: 줄마다 실제 길이를 따라 같은 간격으로 놓는다 (곡선에서 벌어지거나 눌리지 않게).
   이웃 코너가 같은 자리를 또 지나가면 이미 놓인 타이어 위에는 놓지 않는다 */
const _brUsed=new WeakMap();
function brTyres(sc,c,wid,skip,fit,depth){const pitch=6.6,gap=6.8,h=3.5,cols=trkCol().b;
 let G=_brUsed.get(sc);if(!G)_brUsed.set(sc,G=new Map());
 const near=(a,b)=>{const i=Math.floor(a/8),j=Math.floor(b/8);for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(const t of G.get((i+u)+','+(j+v))||[])if((t[0]-a)**2+(t[1]-b)**2<6.3*6.3)return true;return false};
 const runs=[];let run=[];for(let s=c.a;s<=c.z;s+=4){const o=wid(s,c.sd)-7;if(skip(s,c.sd)||o-depth*gap<44||!fit(s,0)){if(run.length>11)runs.push(run);run=[]}else run.push(s)}if(run.length>11)runs.push(run);
 for(let i=runs.length-1;i>0;i--){const a=runs[i-1],b=runs[i],g=b[0]-a[a.length-1];if(g<=24){for(let s=a[a.length-1]+4;s<b[0];s+=4)a.push(s);a.push(...b);runs.splice(i,1)}}
 /* 급커브 바깥(런오프가 깊은 곳)은 4 간격으로 찍은 점이 24 이상 벌어져 벽이 끊겨 보였다: 벌어진 곳만 점을 더 촘촘히 찍는다 */
 const dens=S=>{const o=[];for(let i=0;i<S.length;i++){o.push(S[i]);if(i+1<S.length){const a=S[i],b=S[i+1],p=pt(a,c.sd*(wid(a,c.sd)-7)),q=pt(b,c.sd*(wid(b,c.sd)-7)),n=Math.min(6,Math.ceil(Math.hypot(p[0]-q[0],p[1]-q[1])/12));for(let k=1;k<n;k++)o.push(a+(b-a)*k/n)}}return o};
 for(let S of runs){brMark(c.sd,S[0],S[S.length-1]+4,7+(depth-1)*gap+4.4);/* 타이어: 줄 수만큼 안쪽 + 트랙 쪽 벨트 */
  const placed=[],n0=S.length,S4=S,near4=(a,b)=>S4.reduce((m,s)=>{const q=pt(s,c.sd*30),d=(q[0]-a)**2+(q[1]-b)**2;return d<m[0]?[d,s]:m},[1e12,S4[0]])[1];S=dens(S);const win=Math.round(120*S.length/n0);
  for(let r=0;r<depth;r++){const V=roLoopCut(S.map(s=>{const p=pt(s,c.sd*(brAt(s,c.sd,wid(s,c.sd))-7-r*gap));return[p[0],p[1]]}),win),raw=[];
   let left=r%2?pitch/2:0,n=0;
   for(let i=1;i<V.length;i++){const[x0,y0]=V[i-1],dx=V[i][0]-x0,dy=V[i][1]-y0,L=Math.hypot(dx,dy);if(L>24){left=0;continue}
    for(;left<=L;left+=pitch){const a=x0+dx*left/(L||1),b=y0+dy*left/(L||1);n++;if(near(a,b)||!brOk([a,b],near4(a,b))){raw.push(null);continue}
     raw.push([a,b,cols[Math.floor(n/(cleanEdge()?20:8))%cols.length],dx/(L||1),dy/(L||1)])}
    left-=L}
   const row=brClean(raw);
   placed.push(...row.filter(Boolean));
   brBase(sc,row,pitch);
   for(const t of row){if(!t)continue;const k=c.sd>0?1:-1,o={a:t[0],b:t[1],col:t[2]};
    if(r===depth-1){o.wx=t[0]+t[4]*3.4*k;o.wy=t[1]-t[3]*3.4*k}BRZ.t.push(o)}
   /* 가장 트랙 쪽 줄에는 벨트를 덧댄다 */
   if(r===depth-1){const W=row.map(t=>{if(!t)return null;const k=c.sd>0?1:-1;return[t[0]+t[4]*3.4*k,t[1]-t[3]*3.4*k,t[2]]});
    for(let i=1;i<W.length;i++){const f=W[i-1],g=W[i];if(!f||!g||Math.hypot(f[0]-g[0],f[1]-g[1])>pitch*1.6)continue;
     sc.add(Math.max(f[1],g[1])+.4,x=>{const up=h*S3.tilt;s3Poly(x,[f,g,[g[0],g[1]-up],[f[0],f[1]-up]],g[2]);x.strokeStyle='#2b2d31';x.lineWidth=1.1;x.beginPath();x.moveTo(f[0],f[1]-up);x.lineTo(g[0],g[1]-up);x.stroke()});
     if(cleanEdge())sc.add(Math.max(f[1],g[1])+6,x=>{const up=h*S3.tilt;x.strokeStyle=g[2];x.lineWidth=4.4;x.lineCap='round';x.beginPath();x.moveTo(f[0],f[1]-up);x.lineTo(g[0],g[1]-up);x.stroke()})}}}
  for(const t of placed){const k=Math.floor(t[0]/8)+','+Math.floor(t[1]/8);(G.get(k)||G.set(k,[]).get(k)).push(t);
   const[a,b,col]=t;sc.add(b,x=>brTyre(x,a,b,col))}}}
/* ---------- 배치 검사: 방호벽·블록·도색이 펜스를 넘거나 다른 도로를 침범하지 않게 ---------- */
const brSide=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
/* s 지점의 도로 중심에서 p 까지 가는 선이 펜스(BRZ.FL)를 가로지르지 않고, p 가 어느 도로에도 걸치지 않으면 참 */
function brOk(p,s,road=43,tol=0){if(roHit(p[0],p[1],road))return false;const c=pt(s,0),d=Math.hypot(p[0]-c[0],p[1]-c[1])||1,k=Math.max(0,d-tol)/d;p=[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*k];
 for(const side of BRZ.FL||[])for(const run of side)for(let i=1;i<run.length;i++){const a=run[i-1],b=run[i];
  if(brSide(c,p,a)*brSide(c,p,b)<0&&brSide(a,b,c)*brSide(a,b,p)<0)return false}return true}
/* 타이어 한 줄: 검사에 걸린 자리·급하게 꺾인 자리에서 끊고, 6개 미만 토막은 버린다 (null = 끊김) */
function brClean(row){const out=[];let run=[];const end=()=>{if(run.length>5)out.push(...run,null);run=[]};
 for(const t of row){if(!t){end();continue}const l=run[run.length-1];if(l&&(Math.hypot(t[0]-l[0],t[1]-l[1])>11||t[3]*l[3]+t[4]*l[4]<.6))end();run.push(t)}end();return out}
/* 전용 구간 타이어 점들 → 검사·정리한 줄 (타이어·바탕·벨트가 같은 줄을 쓴다) */
function brRow(E,sOf){const set=new Set(brClean(E.map((p,i)=>{if(roHit(p[0],p[1],48)||escHit(p[0],p[1],7)||!brOk(p,sOf(p),43,3))return null;
  const a=E[Math.max(0,i-1)],b=E[Math.min(E.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[p[0],p[1],p,(b[0]-a[0])/l,(b[1]-a[1])/l]})).filter(Boolean).map(t=>t[2]));
 return E.map(p=>set.has(p)?p:null)}
/* 서로 엇갈리는 펜스 토막은 뒤의 것을 끊는다 (runs 를 나눠 담는다) */
function brUncross(FL){const kept=[];FL.forEach((side,k)=>{const out=[];for(const r of side){let run=[r[0]];
  for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i];if(kept.some(([c,d])=>brSide(a,b,c)*brSide(a,b,d)<0&&brSide(c,d,a)*brSide(c,d,b)<0)){if(run.length>1)out.push(run);run=[b]}else{run.push(b);kept.push([a,b])}}
  if(run.length>1)out.push(run)}FL[k]=out})}
/* 타이어를 그려진 펜스에 붙인다: 중심에서 바깥으로 그은 선이 펜스와 만나는 거리 (근처에 없으면 원래 폭) */
function brAt(s,sd,w){const c=pt(s,0),e=pt(s,sd*(w+70));let best=w,gap=71;
 for(const side of BRZ.FL||[])for(const run of side)for(let i=1;i<run.length;i++){const a=run[i-1],b=run[i],u=brSide(a,b,c),v=brSide(a,b,e);
  if(u*v<0&&brSide(c,e,a)*brSide(c,e,b)<0){const d=(w+70)*u/(u-v);if(Math.abs(d-w)<gap){gap=Math.abs(d-w);best=d}}}return best}
