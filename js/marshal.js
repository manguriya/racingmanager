/* ---------- 마셜(깃발맨) · 신호등 · 옐로 구역 · 체커기 (레이스 연출 · 2026-12-11) ----------
   트랙 곳곳에 실제처럼 마셜 포스트(마셜 + 신호 패널)를 세우고, 레이스 상황에 맞춰 깃발을 흔든다.
   그리는 곳은 차량 층(#cv)이다. render.js drawAll() 이 차량을 그린 뒤 marshDraw(x,V) 를 부른다. 세이브 변경 없음.

   ■ 안전 펜스: 도로에서 93 (render.js bake). 마셜은 펜스 뒤(MSH.off 105), 신호 패널은 펜스 앞 트랙 쪽(MSH.pan 86)
   ■ 마셜 포스트 (marshBuild)
     · 코너마다 진입 쪽·정점 쪽에 코너 바깥, 직선에는 MSH.gap 간격으로 채움. 출발 직선(그리드·피트·관중석)·다리 위·도로에 너무 가까운 곳은 제외
     · 포스트 하나 = 마셜 1명 + 신호 패널(램프 2개). 트랙 상태가 바뀔 때마다 깃발·램프가 바뀐다
   ■ 포스트 상태 (P.st)
     ''   평상시. 깃발을 말아 쥐고 서 있다. 가까이 지나가는 차를 몸·머리로 따라 본다
     dy   더블 옐로(사고 지점 바로 뒤 포스트) — 양손 옐로 흔들기 + 패널 번갈아 점멸
     sy   싱글 옐로 흔들기(사고 바로 앞 포스트)      ss  싱글 옐로 고정(그 앞 포스트)
     gr   사고 구간 끝 포스트의 그린 · gn  옐로·SC 가 풀린 직후 그린(MSH.greenT 초)
     sc   세이프티카 — 모든 포스트가 더블 옐로 + 패널 SC(호박색 고정)
     bl   블루 플래그 — 게임 규정(race.js c.bfC)에서 블루 플래그를 받는 차의 앞쪽 포스트
   ■ 옐로 구역 표시: 정지한 차(c.stopT>0)가 있으면 사고 지점 앞 2개 포스트부터 사고 뒤 포스트까지를
     트랙 위에 노란 띠·점선 테두리·시작(노랑)/끝(초록) 선·라벨(섹터·코너)로 표시 + 미니맵에 굵은 노란 선 + 상단 HUD 에 구역 글자
   ■ 신호등: 출발 라이트 거더(R.cd 와 같은 5쌍 점등, 옐로·SC 때는 양끝 패널 점멸) · 피트 출구 신호(적색=출발 전·적기, 청색 점멸=트랙에서 차가 접근, 녹색=개방)
     · 거더 보조등(2026-12-17): 5구 왼쪽 적색(적기 점멸 · 레이스 종료 고정) · 오른쪽 녹색(포메이션 랩/그리드 인트로)
     · 리피터 · 그리드 패널 · 피트 진입 신호 → marshGridPanels / marshRepeaters / marshPitEntry (아래 '출발 구역 신호')
     · 적기(R.red): 모든 포스트 적색 깃발 + 패널 RED, 빗길(R.rain≥.45)이면 평상시 패널이 노랑·빨강 줄무늬(미끄러움)
   ■ 체커기: 관중석 쪽 출발선 옆 연단의 스타터. 파이널 랩(선두 lap==LAPS)에는 체커기를 들고 천천히 흔들고,
     선두가 들어온 뒤에는 크게 휘두름. 라벨 FINAL LAP / CHEQUERED
   튜닝: MSH 값 · 상태별 모양 MST. 모양을 바꾸려면 marshMan / marshCloth (몸은 meta.js figPaint) 만 보면 된다. */
const MSH={kman:.85,gantryH:14,gantryT:6,perKm:2.8,nMin:12,nMax:20,mateK:.35,kpan:1.5,signS:.85,min:18,gap:150/GS,off:105,pan:86,look:230,greenT:4,minSep:70/GS,start:60,
 col:{y:'#ffd21f',g:'#2fbf5f',b:'#2f7dff',w:'#f2f2f2',k:'#15171b',r:'#e8232a'},vest:'#ee6a12',vest2:'#cf560c'};
/* 상태별 모양: n 깃발 수 · c 색 · amp 흔드는 폭(rad) · w 흔드는 속도 · lamp 패널 램프 방식 */
const MST={
 dy:{n:2,c:'y',amp:1.0,w:8.5,lamp:'wig'},
 sy:{n:1,c:'y',amp:.9,w:7,lamp:'y1'},
 ss:{n:1,c:'y',amp:.07,w:2,lamp:'y1'},
 sc:{n:2,c:'y',amp:1.0,w:7.5,lamp:'sc'},
 gr:{n:1,c:'g',amp:.95,w:6,lamp:'g'},
 gn:{n:1,c:'g',amp:1.1,w:6.5,lamp:'g'},
 bl:{n:1,c:'b',amp:.5,w:5,lamp:'b'},
 bw:{n:1,c:'b',amp:.9,w:7,lamp:'b'},
 rd:{n:1,c:'r',amp:.95,w:6,lamp:'r'}};/* rd = 적기(레드 플래그): 모든 포스트가 적색 깃발 + 패널 적색 */
const MPRI={rd:10,sc:9,dy:8,sy:7,ss:6,bw:4,bl:3,gr:2};
const mNorm=s=>((s%TL)+TL)%TL,mAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),mLerp=(a,b,t)=>a+(b-a)*t;

/* ---------- 포스트 배치 ---------- */
function marshBuild(k=1){
 const gap=MSH.gap*k,sep=MSH.minSep*k;
 const N=TR.length,pitZ=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;const P=pitG();return r>P.a-30/GS&&r<P.z+30/GS},
 startZ=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return Math.abs(r)<PH+MSH.start/GS},
 onBr=s=>BR.some(B=>mNorm(s-B.a)<=B.b-B.a),
 clearP=(p,r)=>!TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<r*r);
 /* 1) 후보: 코너 진입·정점 */
 let cand=[];
 CORN.forEach(c=>{let bi=0,bd=1e18;TR.forEach((q,i)=>{const d=(q[0]-c.x)**2+(q[1]-c.y)**2;if(d<bd){bd=d;bi=i}});const s=mNorm(bi/N*TL-S0);cand.push(mNorm(s-120/GS),s,mNorm(s+110/GS))});
 cand.sort((a,b)=>a-b);
 let keep=[];
 for(const s of cand)if(!keep.length||s-keep[keep.length-1]>=sep)keep.push(s);
 if(keep.length>1&&keep[0]+TL-keep[keep.length-1]<sep)keep.shift();
 /* 2) 직선 채움 */
 const fill=[];
 for(let i=0;i<keep.length;i++){const a=keep[i],b=i+1<keep.length?keep[i+1]:keep[0]+TL,g=b-a;if(g>gap*1.45){const k=Math.max(1,Math.round(g/gap)-1);for(let j=1;j<=k;j++)fill.push(mNorm(a+g*j/(k+1)))}}
 if(!keep.length)for(let s=gap/2;s<TL;s+=gap)fill.push(s);
 const all=keep.concat(fill).sort((a,b)=>a-b),posts=[];
 all.forEach((s,i)=>{
  if(startZ(s)||onBr(s))return;
  const k0=ks(s),k1=ks(s+120/GS);let side=Math.abs(k0)>.12?(k0>0?-1:1):Math.abs(k1)>.12?(k1>0?-1:1):(i%2?1:-1);
  const PSD=pitG().side,bad=sd=>(pitZ(s)&&sd===PSD)||(!!TW.stands&&inStand(s,sd));
   if(bad(side))side=-side;if(bad(side))return;
  const at=sd=>{const d=roB(s,sd);return[pt(s,sd*(d+12)),pt(s+8/GS,sd*(d-7))]},ok=v=>{const d=roB(s,side);return d>=50&&clearP(v[0],d)&&clearP(v[1],d-16)};
  let v=at(side);
  if(!ok(v)){side=-side;if(bad(side))return;v=at(side);if(!ok(v))return}
  const p=v[0],a=p[2],q=v[1];
  posts.push({s,side,x:p[0],y:p[1],a,base:a-side*Math.PI/2,face:a-side*Math.PI/2,px:q[0],py:q[1],
   st:'',gt:0,arm:0,sg:.6,ph:Math.random()*6.28,sw:Math.random()*6.28})});
 if(posts.length<MSH.min&&k>.5)return marshBuild(k*.85);
 /* 피트 레인 출구 전담 포스트 (블루 플래그) */
 {const s=mNorm(pitG().z+45/GS),sd=pitG().side,p=pt(s,sd*(roB(s,sd)+12)),q=pt(s+8/GS,sd*(roB(s,sd)-7)),f=p[2]-sd*Math.PI/2;
  for(let i=posts.length-1;i>=0;i--)if(posts[i].side===sd&&Math.min(mNorm(posts[i].s-s),mNorm(s-posts[i].s))<MSH.minSep)posts.splice(i,1);
  posts.push({exit:true,s,side:sd,x:p[0],y:p[1],a:p[2],base:f,face:f,px:q[0],py:q[1],st:'',gt:0,arm:0,sg:.6,ph:Math.random()*6.28,sw:Math.random()*6.28});
  posts.sort((a,b)=>a.s-b.s)}
   /* 실제 서킷처럼 트랙 길이(km)에 맞춰 솎아낸다: 앞뒤 간격 합이 가장 좁은 포스트부터 */
  const want=Math.max(MSH.nMin,Math.min(MSH.nMax,Math.round(TK().km*MSH.perKm)));
  while(posts.length>want){let bi=-1,bd=1e18,n=posts.length;for(let i=0;i<n;i++){if(posts[i].exit)continue;const d=mNorm(posts[(i+1)%n].s-posts[(i-1+n)%n].s);if(d<bd){bd=d;bi=i}}posts.splice(bi,1)}
  /* 급코너 포스트에는 소화기를 든 보조 마셜 1명 */
  for(const P of posts)if(!P.exit&&Math.max(Math.abs(ks(P.s)),Math.abs(ks(P.s+120/GS)))>MSH.mateK)P.mate={x:P.x+Math.cos(P.a)*15,y:P.y+Math.sin(P.a)*15,face:P.face,arm:0,sg:.6,ph:P.ph+2};
  marshPanelSpots(posts);
  return{posts,zones:[],final:false,t:0,t0:performance.now()/1000}}

/* 신호 패널 자리: 펜스 선(roB) 위에서 모든 마셜(깃발 반경 포함)과 화면상 겹치지 않는 가장 가까운 곳 */
function marshPanelSpots(posts){
 const men=[];for(const P of posts){men.push([P.x,P.y-4]);if(P.mate)men.push([P.mate.x,P.mate.y-4])}
 const k=MSH.kpan,gapTo=(p,m)=>Math.hypot(Math.max(0,Math.abs(m[0]-p[0])-7*k),Math.max(0,p[1]-17*k-m[1],m[1]-p[1]-2*k));
 for(const P of posts){let best=null,bg=-1;
  for(const ds of[26,-26,38,-38,52,-52,68,-68]){const s=P.s+ds/GS,d=roB(s,P.side),p=pt(s,P.side*d),g=Math.min(...men.map(m=>gapTo(p,m)));
   if(g>bg){bg=g;best=p}if(g>17)break}
  P.px=best[0];P.py=best[1];P.pa=best[2]}}

/* ---------- 상태 갱신 (그릴 때마다 1회) ---------- */
function marshUpdate(M,dt){
 const P=M.posts,n=P.length,sc=R.flag>=2,want=new Array(n).fill(''),zones=[];
 const mark=(i,st)=>{if(!want[i]||MPRI[st]>MPRI[want[i]])want[i]=st};
 if(n){
  /* 사고(정지) 차량 → 옐로 구역 */
  for(const c of R.cars){if(!incHot(c)||c.fin)continue;
   const di=mNorm(c.d);let k0=-1;for(let i=0;i<n;i++)if(P[i].s<=di)k0=i;if(k0<0)k0=n-1;
   const k1=(k0-1+n)%n,k2=(k0-2+n)%n,kA=(k0+1)%n;
   mark(k0,'dy');mark(k1,'sy');mark(k2,'ss');mark(kA,'gr');
   const la=Math.min(900,mNorm(di-P[k1].s)),lb=Math.min(420/GS,mNorm(P[kA].s-di));
   const sec=Math.floor(di/TL*3)+1;let tl='';
   if(R.lab&&R.lab.length){const q=pos(di);let bi=-1,bd=240*240;R.lab.forEach((l,i)=>{const d=(l[0]-q[0])**2+(l[1]-q[1])**2;if(d<bd){bd=d;bi=i}});if(bi>=0)tl=' · T'+(bi+1)+' 부근'}
   zones.push({a:di-la,b:di+lb,di,side:P[k0].side,label:'S'+sec+tl,num:c.num})}
  /* 블루 플래그: 규정 쪽이 정한 대상(c.bfC)의 앞쪽 포스트 */
  if(!sc)for(const c of R.cars){if(!c.bfC||c.dnf||c.ps||c.fin)continue;
   const cs=mNorm(c.d);let bi=-1,bd=1e9;for(let i=0;i<n;i++){const d=mNorm(P[i].s-cs);if(d<bd){bd=d;bi=i}}
   if(bi>=0&&bd<430/GS)mark(bi,mNorm(cs-c.bfC.d)<70?'bw':'bl')}/* 뒤차가 70 이내로 붙으면 흔들고, 아니면 고정 */
  /* 피트 아웃 차량이 있고 본선 차량이 다가오면 출구 포스트가 블루 플래그 */
  if(!sc&&R.cd<=0){const es=pitG().z,near=c=>mNorm(es-mNorm(c.d)),on=R.cars.filter(c=>!c.dnf&&!c.fin&&!gone(c));
   if(on.some(c=>c.ps&&near(c)<250)&&on.some(c=>!c.ps&&near(c)<220))mark(P.findIndex(p=>p.exit),'bw')}
  if(sc)for(let i=0;i<n;i++)mark(i,'sc');
  if(R.red)for(let i=0;i<n;i++)mark(i,'rd');/* 적기: 모든 포스트 */
  /* 상태 전환 · 그린 플래그 · 팔 올림 */
  const Y={dy:1,sy:1,ss:1,sc:1};
  for(let i=0;i<n;i++){const p=P[i],nx=want[i];
   if(nx){p.st=nx;p.gt=0}
   else if(Y[p.st]){p.st='gn';p.gt=MSH.greenT}
   else if(p.st=='gn'){if((p.gt-=dt)<=0)p.st=''}
   else p.st='';
   p.arm+=((p.st?1:0)-p.arm)*Math.min(1,dt*7)}}
 M.zones=zones;R.mz=zones.map(z=>z.label);
 /* 파이널 랩 · 체커 */
 const fin=R.fin&&R.fin.length>0,fl=!fin&&R.cd<=0&&!R.intro&&R.t>0&&R.lead>=LAPS;
 if(fl&&!M.final&&!M.finalMsg){M.finalMsg=true;rEv('race:msg',null,{kind:'finallap'},'🏁 파이널 랩',5)}
 M.final=fl;M.chk=fin}

/* ---------- 마셜 한 명 · 깃발 ---------- */
/* 깃발 천: 막대(H→T)에 붙어 sg 쪽으로 펄럭인다. sg(-1~1)가 0 을 지날 때 천이 접혔다 펴져서 펄럭이는 느낌이 난다.
   chk 이면 체커 무늬(nc×nr 칸), 아니면 한 색(가장자리를 곡선으로) */
function marshCloth(x,H,phi,L,wd,sg,col,chk,ph,aw,arm){
 const dx=Math.cos(phi),dy=Math.sin(phi),px=-dy,py=dx,w0=wd*sg;if(Math.abs(w0)<.3)return;
 const U=(u,v)=>{const f=aw*v*Math.sin(ph-u*3.1)*(.3+.7*u),b=.9+L*u;return[H[0]+dx*b+px*(v*w0+f),H[1]+dy*b+py*(v*w0+f)]};
 if(chk){const nc=6,nr=3;for(let r=0;r<nr;r++)for(let c=0;c<nc;c++){const a=U(c/nc,r/nr),b=U((c+1)/nc,r/nr),d=U((c+1)/nc,(r+1)/nr),e=U(c/nc,(r+1)/nr);x.fillStyle=(r+c)%2?MSH.col.k:MSH.col.w;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(d[0],d[1]);x.lineTo(e[0],e[1]);x.closePath();x.fill()}
  const a=U(0,0),b=U(1,0),d=U(1,1),e=U(0,1);x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=.35;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(d[0],d[1]);x.lineTo(e[0],e[1]);x.closePath();x.stroke();return}
 const a=U(0,0),b=U(1,0),c=U(1,1),d=U(0,1),m1=U(.55,1.18),m0=U(.5,0);
 x.fillStyle=col;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.quadraticCurveTo(U(1.02,.55)[0],U(1.02,.55)[1],c[0],c[1]);x.quadraticCurveTo(m1[0],m1[1],d[0],d[1]);x.closePath();x.fill();
 x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=.35;x.stroke()}
/* 한 팔: hs=+1 오른팔, -1 왼팔. a = 몸 방향. flag 가 있으면 막대·천을 쥔다 */
function marshArm(x,a,hs,arm,amp,tt,flag,P,dt,wid,len,chk){
 const q=Math.max(0,Math.min(1,arm*(.7+amp*.2*Math.sin(tt)))),H=figArm(x,a,hs,q,MSH.vest2,'#202226');
 if(!flag)return;
 const phi=a+hs*mLerp(1.42,.55+amp*Math.sin(tt),arm),L=mLerp(3,len,arm),T=[H[0]+Math.cos(phi)*L,H[1]+Math.sin(phi)*L];
 x.strokeStyle='#3a2a1a';x.lineWidth=.9;x.beginPath();x.moveTo(H[0],H[1]);x.lineTo(T[0],T[1]);x.stroke();
 if(arm<.5){x.save();x.translate(T[0],T[1]);x.rotate(phi);x.fillStyle=flag;x.fillRect(-2.6,-.8,3,1.6);x.restore()}
 else{const key=hs>0?'sgR':'sgL',tg=amp>.2?(-Math.cos(tt)>0?1:-1):.62;/* 흔드는 방향의 반대쪽으로 천이 늘어짐 */
  P[key]=(P[key]??.6)+(tg-(P[key]??.6))*Math.min(1,dt*14);
  marshCloth(x,H,phi,L*.95,wid*arm,P[key]*hs,flag,chk,performance.now()/1000*(amp>.2?18:6)+P.ph,.9+amp*1.4,arm)}}
/* 마셜(거의 위에서 본 모습). P.face = 바라보는 방향, lift = 발 밑 높이(연단) */
function marshMan(x,P,cfg,tt,dt,kz,lean,lift=0){
 x.save();x.translate(P.x,P.y-lift);x.scale(kz,kz);
 const ar=P.arm,a=P.face+(lean||0),fl=cfg&&cfg.flags;
 figPaint(x,{a,shirt:MSH.vest,pants:'#2b3140',skin:'#e0a878',helmet:'#eef1f5',stripe:'#fff',noArms:true});
 if(fl&&fl.length){marshArm(x,a,1,ar,cfg.amp,tt,fl[0].c,P,dt,fl[0].wid||6.5,fl[0].len||7,fl[0].chk);
  if(fl.length>1)marshArm(x,a,-1,ar,cfg.amp,tt+Math.PI,fl[1].c,P,dt,6.5,7,false);
  else marshArm(x,a,-1,fl[0].help?ar*.8:0,.25,tt*.9+1,null,P,dt)}
 else{marshArm(x,a,1,0,0,0,cfg&&cfg.idle||MSH.col.y,P,dt);marshArm(x,a,-1,0,0,0,null,P,dt)}
 x.restore()}
/* 포스트 신호 패널 */
function marshPanel(x,P,now){
 const st=P.st,cf=MST[st],lamp=cf?cf.lamp:'';let t=null,b=null;
 const slip=!st&&!R.red&&R.cd<=0&&(R.rain||0)>=.45;/* 빗길(미끄러움): 노랑·빨강 줄무늬 패널 */
 const fl=(hz,ph)=>Math.sin((now*hz+(ph||0))*6.283)>0;
 if(lamp=='wig'){t=fl(3)?'#ffd21f':null;b=fl(3,.5)?'#ffd21f':null}
 else if(lamp=='y1')t=b='#ffd21f';
 else if(lamp=='sc'){t=b='#ffb000'}
 else if(lamp=='g')t=b=fl(2.2)?'#35e070':null;
 else if(lamp=='b')t=b='#3a8bff';
 else if(lamp=='r')t=b=fl(2.4)?'#ff2a2a':'#c01a1a';
 else if(slip)t=b='#ffd21f';
   /* 펜스 사이 기둥에 고정: 지도 크기 그대로라 확대·축소에 따라 함께 변한다. wig 는 위·아래 반쪽이 번갈아 켜진다 */
  x.save();x.translate(P.px,P.py);
  {const c=Math.cos(P.pa)*9,s=Math.sin(P.pa)*9;x.fillStyle=shC(.25);x.beginPath();x.ellipse(5,3.6,7,2,.64,0,7);x.fill();
   x.lineCap='butt';x.strokeStyle='#59616f';x.lineWidth=2.2;for(const u of[-1,1]){x.beginPath();x.moveTo(c*u,s*u);x.lineTo(c*u,s*u-7);x.stroke()}
   x.strokeStyle='#dfe3e8';x.lineWidth=1.1;for(const h of[3,6.5]){x.beginPath();x.moveTo(-c,-s-h);x.lineTo(c,s-h);x.stroke()}}
  x.scale(MSH.kpan,MSH.kpan);
  x.fillStyle='#6b7280';x.fillRect(-2,-.8,4,2);x.strokeStyle='#8b929e';x.lineWidth=1.4;x.beginPath();x.moveTo(0,0);x.lineTo(0,-7);x.stroke();
  x.fillStyle='#3b414e';x.fillRect(-2.5,-7.2,5,1.4);
  x.fillStyle='#14161b';x.fillRect(-5,-16,10,9.5);x.strokeStyle='#8b929e';x.lineWidth=.6;x.strokeRect(-5,-16,10,9.5);
  const half=(y,h,c)=>{if(c)litDefer(x,x=>{const ga=x.globalAlpha;x.fillStyle=c;x.globalAlpha=ga*.25;x.fillRect(-6.5,y-1.5,13,h+3);x.globalAlpha=ga;for(let r=0;r<2;r++)for(let k=0;k<5;k++){x.fillStyle=slip&&k%2?'#e8232a':c;x.fillRect(-4.2+k*1.75,y+.5+r*1.9,1.2,1.3)}});
   for(let r=0;r<2;r++)for(let k=0;k<5;k++){x.fillStyle='#2a2e37';x.fillRect(-4.2+k*1.75,y+.5+r*1.9,1.2,1.3)}};
  half(-15.4,4,t);half(-11.3,4,b);
  if(st=='sc'||st=='rd'){const tx=st=='rd'?'RED':R.flag==3?'VSC':'SC',col2=st=='rd'?'#ff3b3b':'#ffb000';litDefer(x,x=>{x.fillStyle='#15171b';x.fillRect(-3.6,-13.8,7.2,5);x.fillStyle=col2;x.font='bold 5px sans-serif';x.textAlign='center';x.fillText(tx,0,-9.6)})}
  x.restore()}
/* 출발 라이트 거더: HUD 출발 라이트(startLights)와 같은 식으로 켜진다 */
function marshLamp(x,px,py,r,on,col){x.fillStyle='#2c2024';x.beginPath();x.arc(px,py,r,0,7);x.fill();
 x.strokeStyle='#05060a';x.lineWidth=.8;x.beginPath();x.arc(px,py-.2,r+.35,3.5,5.9);x.stroke();/* 차양 */
 if(on)litDefer(x,x=>{x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,7);x.fill();const ga=x.globalAlpha;x.globalAlpha=ga*.28;x.beginPath();x.arc(px,py,r*2.6,0,7);x.fill();x.globalAlpha=ga;x.fillStyle='rgba(255,255,255,.65)';x.beginPath();x.arc(px-r*.3,py-r*.3,r*.3,0,7);x.fill();x.strokeStyle='#05060a';x.lineWidth=.8;x.beginPath();x.arc(px,py-.2,r+.35,3.5,5.9);x.stroke()})}
/* RM 출발 신호판 (정면 모습): 로고판 + 매달린 램프 박스 5개. 위 렌즈는 소등, 아래 렌즈가 적색.
   (cx, top) = 로고판 위 가운데, s = 배율, n = 켜진 개수. 크기는 가로 68s · 세로 41s. 트랙 거더와 화면 상단(render.js startLights)이 같이 쓴다 */
function rmSignal(x,cx,top,s,n){x.save();x.translate(cx,top);x.scale(s,s);x.lineCap='butt';
 const rc=(a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a,b,w,h)},dot=(a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()};
 /* 양옆 지지 파이프 · 램프 박스 사이 가로대 */
 for(const a of[-38,32])rc(a,8,6,2.6,'#9aa1ac');rc(-28,21.5,56,1.4,'#8b929e');
 for(const a of[-34,32]){rc(a,11,2,5,'#14161b');dot(a+1,16.5,1.5,'#22252c')}
 /* 로고판 */
 rc(-32,0,64,17,'#131a33');rc(-32,0,64,1,'#2c3556');x.strokeStyle='#05070f';x.lineWidth=.8;x.strokeRect(-32,0,64,17);
 x.font='italic 900 12.5px Arial Black,Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ff3b4e';x.fillText('RM',-.6,9.2);x.textBaseline='alphabetic';
 for(let i=0;i<5;i++){const a=(i-2)*12.8,on=i<n;
  rc(a-1.5,17,3,2.5,'#3b414e');rc(a-5,19,10,21,'#0c0d11');rc(a-5,19,1,21,'#2a2e37');rc(a-4,40,8,1.2,'#1b1e25');
  for(const[y,lit]of[[24.3,false],[34,on]]){
   dot(a,y,4,'#20232a');dot(a,y,3.3,'#15161b');
   if(lit)litDefer(x,x=>{const d2=(p,q,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(p,q,r,0,7);x.fill()};d2(a,y,3.3,'#e81f38');d2(a,y,2.3,'#ff6274');x.fillStyle='rgba(150,0,20,.35)';for(let u=-2;u<=2;u+=1.3)for(let v=-2;v<=2;v+=1.3)if(u*u+v*v<6)x.fillRect(a+u-.25,y+v-.25,.5,.5);
    const ga=x.globalAlpha;x.globalAlpha=ga*.22;d2(a,y,6.8,'#ff2a40');x.globalAlpha=ga;x.strokeStyle='#000';x.lineWidth=1.3;x.beginPath();x.arc(a,y-.3,3.9,3.45,5.98);x.stroke()});
   x.strokeStyle='#000';x.lineWidth=1.3;x.beginPath();x.arc(a,y-.3,3.9,3.45,5.98);x.stroke()}}/* 차양 */
 x.restore()}
function marshGantry(x,now,kz){
 /* 출발 거더 (일체형): 트랙을 가로지르는 낮은 박스 트러스 들보 하나. 로고 배너와 램프 유닛 5개가 모두 들보에 붙어 들보를 따라 늘어선다.
    배경이 탑뷰에 가까우므로 들보·램프를 코스 방향(들보 기울기)에 맞춰 그리고, 높이는 낮게 (MSH.gantryH) 잡아 차량을 크게 가리지 않는다 */
 const lights=(R.cd>0&&!R.intro),n=lights?Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd))):0,p=pt(3,0),H=MSH.gantryH,TH=MSH.gantryT,F=s3Frame(p[0],p[1],p[2]),A=F(0,-55),B=F(0,55),
  at=(u,h)=>[A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u-h],line=(a,b,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()},
  poly=(P,c)=>{x.fillStyle=c;x.beginPath();P.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill()};
 let th=Math.atan2(B[1]-A[1],B[0]-A[0]);if(th>Math.PI/2)th-=Math.PI;else if(th<-Math.PI/2)th+=Math.PI;
 x.save();x.lineCap='butt';
 const sx=H*.8,sy=H*.6;
 /* 그림자 */
 line([A[0]+sx,A[1]+sy],[B[0]+sx,B[1]+sy],TH*.9,shC(.2));
 /* 기둥: 기초 블록 + 짧은 격자 기둥 */
 for(const q of[A,B]){line(q,[q[0]+sx,q[1]+sy],1.8,shC(.2));x.fillStyle='#a7abb2';x.fillRect(q[0]-4,q[1]-2.2,8,4.4);x.fillStyle='#d5d8dd';x.fillRect(q[0]-4,q[1]-3.2,8,1.8);
  for(const d of[-1.8,1.8])line([q[0]+d,q[1]-2],[q[0]+d,q[1]-H-TH*.5],1.2,'#7c8492');
  for(let h=2;h<H;h+=4)line([q[0]-1.8,q[1]-h],[q[0]+1.8,q[1]-h-4],.6,'#aab1bd')}
 /* 들보: 앞면 + 윗면 + 트러스 사선 */
 poly([at(0,H),at(1,H),at(1,H+TH),at(0,H+TH)],'#3d4553');
 poly([at(0,H+TH),at(1,H+TH),[at(1,H+TH)[0],at(1,H+TH)[1]-1.6],[at(0,H+TH)[0],at(0,H+TH)[1]-1.6]],'#c9ced8');
 line(at(0,H),at(1,H),1,'#1c2028');line(at(0,H+TH),at(1,H+TH),.7,'#e6e9ef');
 for(let i=0;i<30;i++){const a0=i/30,a1=(i+1)/30;line(at(a0,H+.8),at(a1,H+TH-.8),.6,'#8f98a8');line(at(a1,H+.8),at(a0,H+TH-.8),.6,'#8f98a8')}
 /* 램프 유닛 5개: 들보 밑면에 매달린 검은 상자. 상자·렌즈를 들보에 수직인 방향(화면 기준 옆/위아래)으로 2개 나란히 놓고,
    유닛 사이는 들보를 따라 넓게 띄워서 들보가 화면에서 세로로 놓여도 서로 겹치지 않는다 */
 {const ex=Math.cos(th),ey=Math.sin(th),qx=-ey,qy=ex,hw=TH*.7,hd=TH*.95,lo=TH*.47,r=TH*.3;
  for(let i=0;i<5;i++){const u=.26+i*.12,on=i<n,c=at(u,H-TH*.55);
   poly([[c[0]-ex*hw-qx*hd,c[1]-ey*hw-qy*hd],[c[0]+ex*hw-qx*hd,c[1]+ey*hw-qy*hd],[c[0]+ex*hw+qx*hd,c[1]+ey*hw+qy*hd],[c[0]-ex*hw+qx*hd,c[1]-ey*hw+qy*hd]],'#0c0d11');
   x.strokeStyle='#2a2e37';x.lineWidth=.6;x.beginPath();x.moveTo(c[0]-ex*hw-qx*hd,c[1]-ey*hw-qy*hd);x.lineTo(c[0]-ex*hw+qx*hd,c[1]-ey*hw+qy*hd);x.stroke();
   for(const d of[-1,1]){const lx=c[0]+qx*lo*d,ly=c[1]+qy*lo*d;
    x.fillStyle='#20232a';x.beginPath();x.arc(lx,ly,r+.5,0,7);x.fill();
    x.fillStyle='#15161b';x.beginPath();x.arc(lx,ly,r,0,7);x.fill();
    if(on)litDefer(x,x=>{x.fillStyle='#ff4256';x.beginPath();x.arc(lx,ly,r,0,7);x.fill();x.fillStyle='rgba(255,180,188,.85)';x.beginPath();x.arc(lx-r*.25,ly-r*.25,r*.35,0,7);x.fill();const ga=x.globalAlpha;x.globalAlpha=ga*.2;x.fillStyle='#ff2a40';x.beginPath();x.arc(lx,ly,r*1.5,0,7);x.fill();x.globalAlpha=ga})}}}
 /* 스타트 신호등 바로 옆 보조등: 왼쪽 적색(적기·세션 종료) · 오른쪽 녹색(포메이션 랩 출발) */
 {const ex=Math.cos(th),ey=Math.sin(th),qx=-ey,qy=ex,hw=TH*.62,hd=TH*.8,lo=TH*.4,r=TH*.26,
   redOn=R.red?Math.sin(now*14)>0:!!(R.done||(R.fin&&R.fin.length)),grnOn=!!R.intro&&!R.red;
  for(const[u,on,cOn,cHi]of[[.13,redOn,'#ff4256','rgba(255,180,188,.85)'],[.87,grnOn,'#35e070','rgba(200,255,217,.85)']]){const c=at(u,H-TH*.55);
   poly([[c[0]-ex*hw-qx*hd,c[1]-ey*hw-qy*hd],[c[0]+ex*hw-qx*hd,c[1]+ey*hw-qy*hd],[c[0]+ex*hw+qx*hd,c[1]+ey*hw+qy*hd],[c[0]-ex*hw+qx*hd,c[1]-ey*hw+qy*hd]],'#0c0d11');
   x.strokeStyle='#2a2e37';x.lineWidth=.6;x.beginPath();x.moveTo(c[0]-ex*hw-qx*hd,c[1]-ey*hw-qy*hd);x.lineTo(c[0]-ex*hw+qx*hd,c[1]-ey*hw+qy*hd);x.stroke();
   for(const d of[-1,1]){const lx=c[0]+qx*lo*d,ly=c[1]+qy*lo*d;
    x.fillStyle='#20232a';x.beginPath();x.arc(lx,ly,r+.5,0,7);x.fill();
    x.fillStyle='#15161b';x.beginPath();x.arc(lx,ly,r,0,7);x.fill();
    if(on)litDefer(x,x=>{x.fillStyle=cOn;x.beginPath();x.arc(lx,ly,r,0,7);x.fill();x.fillStyle=cHi;x.beginPath();x.arc(lx-r*.25,ly-r*.25,r*.35,0,7);x.fill();const ga=x.globalAlpha;x.globalAlpha=ga*.22;x.fillStyle=cOn;x.beginPath();x.arc(lx,ly,r*1.6,0,7);x.fill();x.globalAlpha=ga})}}}
 /* 양끝 플래그 신호판 */
 const yl=R.red?(Math.sin(now*14)>0?'#ff2a2a':null):R.flag>=2?'#ffb000':R.flag==1&&Math.sin(now*18.8)>0?'#ffd21f':null;
 for(const u of[.02,.98]){const q=at(u,H+TH+1.5);x.fillStyle='#0d0f13';x.fillRect(q[0]-3,q[1]-3,6,6);x.fillStyle='#2b2f38';x.fillRect(q[0]-2.1,q[1]-2.1,4.2,4.2);if(yl)litDefer(x,x=>{x.fillStyle=yl;x.fillRect(q[0]-2.1,q[1]-2.1,4.2,4.2);const ga=x.globalAlpha;x.globalAlpha=ga*.28;x.fillRect(q[0]-5,q[1]-5,10,10);x.globalAlpha=ga})}
 x.restore()}
/* 피트 출구 신호: 적색(출발 전) · 청색 점멸(트랙에서 차가 접근) · 녹색(개방) */
function marshExitOff(s){const P=pitG();return P.side*Math.max(58,Math.abs(pitLn(s,P))+24)}
/* 신호등 자리: 곡선 피트 길 바깥쪽에서 피트 길·본 트랙 어느 쪽도 가리지 않는 가장 가까운 곳 */
let _mx={k:null};
function marshExitPt(s){const P=pitG(),key=[TL,P.a,P.z,P.side,JSON.stringify(TW.pit?.path||0)].join();if(_mx.tr===TR&&_mx.k===key&&_mx.s===s)return _mx.p;
 const road=[];for(let u=0;u<TL;u+=8)road.push(pt(u,0));const lane=[];for(let u=P.a;u<=P.z;u+=6)lane.push(pitPt(u,pitLn(u,P)));
 const free=(q,L,r)=>L.every(v=>Math.hypot(v[0]-q[0],v[1]-q[1])>r);let best=null;
 for(let d=24;d<150&&!best;d+=4)for(const sd of[1,-1]){const q=pitPt(s,pitLn(s,P)+P.side*sd*d);/* 등 머리는 화면 위쪽으로 솟으므로 그 높이까지 비어 있어야 한다 */if(free(q,road,52)&&[0,22,44].every(h=>{const v=[q[0],q[1]-h];return free(v,lane,22)&&free(v,road,44)})){best=q;break}}
 _mx={k:key,tr:TR,s,p:best||pitPt(s,pitLn(s,P)+P.side*40)};return _mx.p}
function marshPitExit(x,now){
 const es=pitG().z-72/GS,p=marshExitPt(es);let st='g';
 if(R.red||R.cd>0||R.t<1.6||R.intro)st='r';
 else for(const c of R.cars){if(c.dnf||c.ps||c.fin||c.d<=0||gone(c))continue;const dd=mNorm(es-mNorm(c.d));if(dd>0&&dd<190){st='b';break}}
   /* 기둥 위에 세운 검은 신호함 (위: 적 · 가운데: 청 · 아래: 녹, 램프마다 차양) */
  x.save();x.translate(p[0],p[1]);x.scale(1.15,1.15);
  x.fillStyle=shC(.25);x.beginPath();x.ellipse(9,6,11,2.6,.64,0,7);x.fill();
  x.fillStyle='#a7abb2';x.fillRect(-4,-2,8,4);x.fillStyle='#868e9b';x.fillRect(-1.3,-14,2.6,14);x.fillStyle='#d5d9e0';x.fillRect(-1.3,-14,.8,14);
  x.fillStyle='#101216';x.fillRect(-5,-35,10,22);x.strokeStyle='#646c7a';x.lineWidth=.8;x.strokeRect(-5,-35,10,22);
  marshLamp(x,0,-30.5,2.6,st=='r','#ff2a1a');marshLamp(x,0,-24,2.6,st=='b'&&Math.sin(now*25)>0,'#3a8bff');marshLamp(x,0,-17.5,2.6,st=='g','#35e070');
  x.restore()}

/* ---------- 출발 구역 신호: 그리드 마셜링 패널 · 리피터 신호등 · 피트 진입 신호 (실제 F1 서킷 배치) ----------
   · 그리드 패널: 그리드 칸(race.js raceCar 의 d·off 식과 같은 자리)과 일직선이 되는 트랙 좌·우 가장자리(피트월·반대편 펜스)에 한 칸에 하나씩.
       꺼짐=대기 · 녹색=그 칸 차량 정렬 완료(뒤 칸부터 차례로) · 황색 점멸=그 칸 차량 시동 꺼짐(정지·리타이어)
   · 리피터: 뒤 그리드에서도 앞차에 가리지 않고 보도록 피트월 높은 기둥 2개(그리드 중간 · 뒤쪽)에 출발 신호등과 같은 5구 점등을 반복
   · 피트 진입 신호: 피트 입구 바로 앞 기둥 — 녹색 화살표(열림) · 적색 X(닫힘: 출발 직후까지) */
const MGR={off:45.5,rep:{s:.5,h:26,m:14},pe:{d:44}};
const mWrap=v=>((v+TL/2)%TL+TL)%TL-TL/2,mGridS=i=>-(Math.floor(i/2)*34+(i%2)*12+16);
function marshLights(){return(R.cd>0&&!R.intro)?Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd))):0}
/* 피트월이 없는 피트 입구 구간(피트 레인과 겹치는 칸)에는 패널을 세우지 않는다 — 트랙마다 한 번 계산 */
let _mg={k:null};
function marshGridOk(){const P=pitG(),n=R.cars.length,key=[TL,P.a,P.z,P.side,n,JSON.stringify(TW.pit?.path||0)].join();if(_mg.tr===TR&&_mg.k===key)return _mg.ok;
 const lane=[];for(let u=P.a;u<=P.z;u+=6)lane.push(pitPt(u,pitLn(u,P)));
 const ok=[];for(let i=0;i<n;i++){const q=pt(mGridS(i),(i%2?-1:1)*MGR.off);ok.push(lane.every(v=>Math.hypot(v[0]-q[0],v[1]-q[1])>16))}
 _mg={k:key,tr:TR,ok};return ok}
function marshGridPanels(x,now,vis){
 const n=R.cars.length;if(!n)return;const okp=marshGridOk();
 const rdy=R.cd>0&&!R.intro,e=rdy?R.cd0-R.cd:0;
 for(let i=0;i<n;i++){if(!okp[i])continue;const s=mGridS(i),sd=i%2?-1:1,p=pt(s,sd*MGR.off);if(!vis(p[0],p[1]))continue;
  let st=0;/* 0 꺼짐 · 1 녹색 · 2 황색 점멸 */
  if(rdy){const c=R.cars.find(q=>Math.abs(mWrap(q.d-s))<14&&(q.off>0?1:-1)===sd);
   if(c&&(c.dnf||c.stopT>0))st=2;else if(c&&e>=(n>1?(n-1-i)/(n-1):0)*.85)st=1}
  const col=st==1?'#35e070':st==2&&Math.sin(now*14)>0?'#ffd21f':null;
  x.save();x.translate(p[0],p[1]);
  x.fillStyle=shC(.22);x.beginPath();x.ellipse(3,2,3.6,1.1,.64,0,7);x.fill();
  x.fillStyle='#a7abb2';x.fillRect(-2,-.8,4,1.6);x.fillStyle='#6b7280';x.fillRect(-.7,-6.4,1.4,6);
  x.fillStyle='#101216';x.fillRect(-4,-11.4,8,5.2);x.strokeStyle='#646c7a';x.lineWidth=.45;x.strokeRect(-4,-11.4,8,5.2);
  x.fillStyle='#262a33';x.fillRect(-3.1,-10.6,6.2,3.6);if(col)litDefer(x,x=>{x.fillStyle=col;x.fillRect(-3.1,-10.6,6.2,3.6);const ga=x.globalAlpha;x.globalAlpha=ga*.3;x.fillRect(-5.4,-12.8,10.8,8.4);x.globalAlpha=ga});
  
  x.restore()}}
/* 리피터 신호등: 가장 가까운 피트월 팀 스탠드 사이 틈에 세운 높은 기둥 */
function marshRepeaters(x,vis){
 const P=pitG(),sd=P.side,N=R.cars.length,nT=(G.teams||[]).length,W=PS/GS,last=mGridS(N-1),n=marshLights(),S=MGR.rep.s,H=MGR.rep.h;
 /* 피트월이 있는 구간 안에만 세운다 (피트 진입·출구 도로 위로 나가지 않게 양끝에서 MGR.rep.m 만큼 안쪽) */
 const[wa,wz]=pitWallEnds(P),lo=wa+MGR.rep.m,hi=wz-MGR.rep.m;if(!(hi>lo))return;
 const T=[Math.max(lo,Math.min(hi,last*.5)),Math.max(lo,Math.min(hi,last+14))],list=T[1]-T[0]>40?T:[T[0]];
 for(const t of list){
  let s=t;if(nT>1){const j=Math.round((s-P.c)/W+(nT-1)/2-.5);if(j>=0&&j<=nT-2)s=Math.max(lo,Math.min(hi,P.c+(j+.5-(nT-1)/2)*W))}
  const p=pt(s,sd*46.5);if(!vis(p[0],p[1]))continue;
  x.save();x.translate(p[0],p[1]);
  x.fillStyle=shC(.25);x.beginPath();x.ellipse(8,5,10,2.4,.64,0,7);x.fill();
  x.fillStyle='#a7abb2';x.fillRect(-3,-1.6,6,3.2);x.fillStyle='#868e9b';x.fillRect(-1.1,-H,2.2,H);x.fillStyle='#d5d9e0';x.fillRect(-1.1,-H,.7,H);
  rmSignal(x,0,-H-41*S,S,n);
  x.restore()}}
/* 피트 진입 신호: 녹색 화살표(열림) · 적색 X(닫힘) */
let _me={k:null};
function marshEntryPt(){const P=pitG(),sd=P.side,key=[TL,P.a,P.z,sd,JSON.stringify(TW.pit?.path||0)].join();if(_me.tr===TR&&_me.k===key)return _me;
 const road=[];for(let u=0;u<TL;u+=8)road.push(pt(u,0));const lane=[];for(let u=P.a;u<=P.z;u+=6)lane.push(pitPt(u,pitLn(u,P)));
 const free=(q,L,r)=>L.every(v=>Math.hypot(v[0]-q[0],v[1]-q[1])>r);let best=null,bs=0;
 /* 피트 입구 앞(상류)에서 입구에 가까운 곳부터: 펜스 선에서 바깥으로, 피트 레인(기둥 높이까지)·본 트랙과 겹치지 않는 첫 자리 */
 for(let k=0;k<10&&!best;k++){const s=P.a-(MGR.pe.d+k*14)/GS;
  for(let d=-3;d<=48&&!best;d+=4){const q=pt(s,sd*(roB(s,sd)+d));
   if(free(q,road,roB(s,sd)-8)&&[0,22,34].every(h=>free([q[0],q[1]-h],lane,28))){best=q;bs=s}}}
 if(!best){bs=P.a-MGR.pe.d/GS;best=pt(bs,sd*(roB(bs,sd)+8))}
 _me={k:key,tr:TR,p:best,s:bs};return _me}
function marshPitEntry(x,now,vis){
 const P=pitG(),sd=P.side,E=marshEntryPt(),s=E.s,p=E.p;if(!vis(p[0],p[1]))return;
 const open=!(R.cd>0||R.intro||R.t<1.6),q=pt(s,sd*60),o=pt(s,0),ang=Math.atan2(q[1]-o[1],q[0]-o[0]);
 x.save();x.translate(p[0],p[1]);x.scale(1.1,1.1);
 x.fillStyle=shC(.25);x.beginPath();x.ellipse(8,5,10,2.4,.64,0,7);x.fill();
 x.fillStyle='#a7abb2';x.fillRect(-3,-1.6,6,3.2);x.fillStyle='#868e9b';x.fillRect(-1.1,-17,2.2,16);
 x.fillStyle='#101216';x.fillRect(-9,-34,18,17);x.strokeStyle='#646c7a';x.lineWidth=.8;x.strokeRect(-9,-34,18,17);
 x.fillStyle='#8b929e';x.font='bold 3.8px sans-serif';x.textAlign='center';x.fillText('PIT',0,-30.2);
 const cx=0,cy=-23.3,col=open?'#35e070':'#ff2a2a';
 litDefer(x,x=>{const ga=x.globalAlpha;x.globalAlpha=ga*.25;x.fillStyle=col;x.fillRect(-8,-33,16,15);x.globalAlpha=ga;
 x.strokeStyle=col;x.fillStyle=col;x.lineCap='round';
 if(open){x.save();x.translate(cx,cy);x.rotate(ang);x.lineWidth=2;x.beginPath();x.moveTo(-5,0);x.lineTo(2,0);x.stroke();x.beginPath();x.moveTo(1,-4);x.lineTo(6,0);x.lineTo(1,4);x.closePath();x.fill();x.restore()}
 else{x.lineWidth=2.2;x.beginPath();x.moveTo(cx-4.2,cy-4);x.lineTo(cx+4.2,cy+4.4);x.moveTo(cx+4.2,cy-4);x.lineTo(cx-4.2,cy+4.4);x.stroke()}});
 x.restore()}
/* 옐로 구역을 트랙 위에 표시 */
function marshZone(x,z,now,V){
 const len=z.b-z.a,n=Math.max(2,Math.ceil(len/10)),path=o=>{x.beginPath();for(let i=0;i<=n;i++){const q=pt(z.a+len*i/n,o);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])}};
 x.save();x.lineJoin='round';x.lineCap='butt';
 path(0);x.strokeStyle=`rgba(255,210,31,${.13+.07*Math.sin(now*5)})`;x.lineWidth=84;x.stroke();
 x.setLineDash([10,8]);x.lineWidth=3.2;x.strokeStyle='#ffd21f';
 for(const sd of[-1,1]){x.lineDashOffset=-now*40*sd;path(sd*43);x.stroke()}
 x.setLineDash([]);
 const cap=(s,col)=>{const a=pt(s,-45),b=pt(s,45);x.strokeStyle=col;x.lineWidth=4;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()};
 cap(z.a,'#ffd21f');cap(z.b,'#35e070');
 const mid=pt(z.a+len*.5,z.side*70),fs=Math.max(7,Math.min(30,12/V.z)),txt='YELLOW · '+z.label;
 litDefer(x,x=>{x.save();x.font='bold '+fs+'px sans-serif';x.textAlign='center';const w=x.measureText(txt).width+fs*1.9,h=fs*1.55;
 x.fillStyle='rgba(18,20,26,.82)';x.strokeStyle='#ffd21f';x.lineWidth=fs*.1;x.beginPath();x.roundRect?x.roundRect(mid[0]-w/2,mid[1]-h/2,w,h,h*.3):x.rect(mid[0]-w/2,mid[1]-h/2,w,h);x.fill();x.stroke();
 x.fillStyle='#ffd21f';const tx=mid[0]-w/2+fs*.85,ty=mid[1];x.beginPath();x.moveTo(tx,ty-fs*.5);x.lineTo(tx+fs*.5,ty+fs*.42);x.lineTo(tx-fs*.5,ty+fs*.42);x.closePath();x.fill();
 x.fillStyle='#121418';x.fillRect(tx-fs*.05,ty-fs*.2,fs*.1,fs*.34);
 x.fillStyle='#ffd21f';x.textBaseline='middle';x.fillText(txt,mid[0]+fs*.7,mid[1]+fs*.04);x.textBaseline='alphabetic';x.restore()});
 x.restore()}
/* 스타터(체커기) 연단 */
function marshStarter(M,x,now,dt,kz,V){
 const PSD=pitG().side,p=pt(38/GS,-57*PSD),a=p[2],S=M.st||(M.st={x:p[0],y:p[1],a,base:a+PSD*Math.PI/2,face:a+PSD*Math.PI/2,px:0,py:0,arm:0,ph:0,sw:0,sg:.6,st:''});
 const fin=M.chk,fl=M.final;
 /* 연단 (배경 건물과 같은 입체) */
 const ks2=MSH.kman*1.05,hP=4*ks2;x.save();s3Prism(x,s3Quad(s3Frame(p[0],p[1],a),-6,-4.5,6,4.5),0,hP,'#7b818c','#a0a6b1',(i,at)=>s3Poly(x,[at(0,.65),at(1,.65),at(1,1),at(0,1)],MSH.col.w));x.restore();
 /* 팔 올림 */
 const tgt=(fl||fin)?1:0;S.arm+=(tgt-S.arm)*Math.min(1,dt*(fin?9:5));
 const w=fin?9.5:3.4,amp=fin?1.2:.55,tt=now*w,cfg={amp,flags:[{c:MSH.col.w,chk:true,wid:11,len:10,help:true}],idle:MSH.col.w};
 marshMan(x,S,cfg,tt,dt,ks2,fin?.16*Math.sin(tt):.05*Math.sin(now*3.2)*S.arm,hP*S3.tilt);
 /* 라벨 */
 const showFin=fin&&R.fin.length&&R.t-R.fin[0].finT<12;
 if(fl||showFin){const lp=pt(0,-92*PSD),fs=Math.max(8,Math.min(26,12/V.z)),txt=fin?'CHEQUERED FLAG':'FINAL LAP';
  litDefer(x,x=>{x.save();x.font='bold '+fs+'px sans-serif';x.textAlign='center';const ww=x.measureText(txt).width+fs*1.8,hh=fs*1.6,al=fin?1:.65+.35*Math.sin(now*6);
  x.globalAlpha=al;x.fillStyle='rgba(18,20,26,.85)';x.strokeStyle='#f2f2f2';x.lineWidth=fs*.09;x.beginPath();x.roundRect?x.roundRect(lp[0]-ww/2,lp[1]-hh/2,ww,hh,hh*.3):x.rect(lp[0]-ww/2,lp[1]-hh/2,ww,hh);x.fill();x.stroke();
  const cs=fs*.36;for(let i=0;i<2;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#f2f2f2':'#15171b';x.fillRect(lp[0]-ww/2+fs*.5+i*cs,lp[1]-cs+j*cs,cs,cs)}
  x.fillStyle='#fff';x.textBaseline='middle';x.fillText(txt,lp[0]+fs*.55,lp[1]+fs*.04);x.restore()})}}

/* ---------- 그리기 (render.js drawAll 이 차량 뒤에 부른다) ---------- */
function marshDraw(x,V){
 if(!R||!R.cars||!TR.length)return;
 const T0=performance.now(),now=T0/1000,M=R.ms||(R.ms=marshBuild()),dt=Math.min(.05,Math.max(0,now-(M.tl||now)));M.tl=now;
 marshUpdate(M,dt);
 const cv=$('#cv'),vx=-V.ox/V.z,vy=-V.oy/V.z,vw=cv.width/V.z,vh=cv.height/V.z,mg=70,kz=Math.max(1,Math.min(2.4,.9/V.z)),
 vis=(px,py)=>px>vx-mg&&px<vx+vw+mg&&py>vy-mg&&py<vy+vh+mg;
 x.save();
 for(const z of M.zones)marshZone(x,z,now,V);
 /* 차량 위치 (마셜이 바라볼 대상) */
 const CP=[];for(const c of R.cars)if(!c.dnf&&!gone(c))CP.push(pos(c.d));
 for(const P of M.posts){
  if(!vis(P.x,P.y))continue;
  
  /* 마셜 포스트: 바닥 발판 + 트랙 쪽 가드레일 */
  x.save();x.translate(P.x,P.y);x.rotate(P.a);
  {const[ux,uy]=sunLocal(x,2.4,1.8);x.fillStyle=shC(.22);x.fillRect(-11+ux,-7+uy,P.mate?34:22,14)}x.fillStyle='#9aa1ab';x.fillRect(-11,-7,P.mate?34:22,14);
  x.fillStyle='#e9ecf0';x.fillRect(-14,-P.side*9-1.5,28,3);x.fillStyle='#5b626d';for(const u of[-13,-4.5,4,12])x.fillRect(u,-P.side*9-2,1.6,4);
  x.restore();
  let bd=MSH.look*MSH.look,tx=null;
  for(const q of CP){const ex=q[0]-P.x,ey=q[1]-P.y,d2=ex*ex+ey*ey;if(d2<bd){bd=d2;tx=Math.atan2(ey,ex)}}
  const want=tx==null?P.base:P.base+Math.max(-1.2,Math.min(1.2,mAng(tx,P.base)));
  P.face+=mAng(want,P.face)*Math.min(1,dt*5);
  const cf=MST[P.st],col=cf?MSH.col[cf.c]:null,tt=now*(cf?cf.w:2)+P.ph;
  const cfg=cf?{amp:cf.amp,flags:cf.n>1?[{c:col},{c:col}]:[{c:col}]}:null;
  marshMan(x,P,cfg,tt,dt,MSH.kman,Math.sin(now*.9+P.sw)*.05*(1-P.arm));
   if(P.mate){const m=P.mate;m.face=P.face;marshMan(x,m,null,0,dt,MSH.kman,0);
    x.fillStyle='#d8261c';x.fillRect(m.x+3,m.y-4.5,2.4,5);x.fillStyle='#15171b';x.fillRect(m.x+3.5,m.y-6,1.4,1.6)}}
 for(const P of M.posts)if(vis(P.px,P.py))marshPanel(x,P,now);
 const g=pt(3,0),pe=marshExitPt(pitG().z-72/GS),st=pt(38/GS,-57*pitG().side);
 if(vis(g[0],g[1])||vis(st[0],st[1])||vis(pe[0],pe[1])||V.z<1.4){marshGantry(x,now,kz);marshPitExit(x,now);marshStarter(M,x,now,dt,kz,V)}
 marshGridPanels(x,now,vis);marshRepeaters(x,vis);marshPitEntry(x,now,vis);
 x.restore();PERF.rec('marsh',performance.now()-T0)}

/* ---------- 미니맵 · HUD ---------- */
function marshMini(x,P){
 if(!R||!R.ms||!R.ms.zones.length)return;
 x.save();x.lineJoin='round';x.lineCap='round';x.lineWidth=5.5;x.strokeStyle=`rgba(255,210,31,${.65+.35*Math.sin(performance.now()/130)})`;
 for(const z of R.ms.zones){const len=z.b-z.a,n=Math.max(3,Math.ceil(len/20));x.beginPath();for(let i=0;i<=n;i++){const q=P(pos(z.a+len*i/n));i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])}x.stroke()}
 x.restore()}
function marshHud(){
 if(!R||!R.ms)return'';let s='';
 if(R.flag==1&&R.mz&&R.mz.length)s+=' <span style="color:#f5d142">'+R.mz.join(' / ')+'</span>';
 if(R.ms.chk)s+=' <span style="color:#fff">🏁 FINISH</span>';
 else if(R.ms.final)s+=' <span style="color:#fff">🏁 FINAL LAP</span>';
 return s}
