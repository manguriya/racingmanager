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
   ■ 신호등: 출발 라이트 거더(R.cd 와 같은 5쌍 점등, 옐로·SC 때는 양끝 패널 점멸) · 피트 출구 신호(적색=출발 전, 청색 점멸=트랙에서 차가 접근, 녹색=개방)
   ■ 체커기: 관중석 쪽 출발선 옆 연단의 스타터. 파이널 랩(선두 lap==LAPS)에는 체커기를 들고 천천히 흔들고,
     선두가 들어온 뒤에는 크게 휘두름. 라벨 FINAL LAP / CHEQUERED
   튜닝: MSH 값 · 상태별 모양 MST. 모양을 바꾸려면 marshMan / marshCloth 만 보면 된다. */
const MSH={kman:.85,gap:150/GS,off:105,pan:86,look:230,greenT:4,minSep:70/GS,start:60,
 col:{y:'#ffd21f',g:'#2fbf5f',b:'#2f7dff',w:'#f2f2f2',k:'#15171b'},vest:'#ee6a12',vest2:'#cf560c'};
/* 상태별 모양: n 깃발 수 · c 색 · amp 흔드는 폭(rad) · w 흔드는 속도 · lamp 패널 램프 방식 */
const MST={
 dy:{n:2,c:'y',amp:1.0,w:8.5,lamp:'wig'},
 sy:{n:1,c:'y',amp:.9,w:7,lamp:'y1'},
 ss:{n:1,c:'y',amp:.07,w:2,lamp:'y1'},
 sc:{n:2,c:'y',amp:1.0,w:7.5,lamp:'sc'},
 gr:{n:1,c:'g',amp:.95,w:6,lamp:'g'},
 gn:{n:1,c:'g',amp:1.1,w:6.5,lamp:'g'},
 bl:{n:1,c:'b',amp:.5,w:5,lamp:'b'},
 bw:{n:1,c:'b',amp:.9,w:7,lamp:'b'}};
const MPRI={sc:9,dy:8,sy:7,ss:6,bw:4,bl:3,gr:2};
const mNorm=s=>((s%TL)+TL)%TL,mAng=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),mLerp=(a,b,t)=>a+(b-a)*t;

/* ---------- 포스트 배치 ---------- */
function marshBuild(){
 const N=TR.length,pitZ=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;const P=pitG();return r>P.a-30/GS&&r<P.z+30/GS},
 startZ=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return Math.abs(r)<PH+MSH.start/GS},
 onBr=s=>BR.some(B=>mNorm(s-B.a)<=B.b-B.a),
 clearP=(p,r)=>!TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<r*r);
 /* 1) 후보: 코너 진입·정점 */
 let cand=[];
 CORN.forEach(c=>{let bi=0,bd=1e18;TR.forEach((q,i)=>{const d=(q[0]-c.x)**2+(q[1]-c.y)**2;if(d<bd){bd=d;bi=i}});const s=mNorm(bi/N*TL-S0);cand.push(mNorm(s-120/GS),s)});
 cand.sort((a,b)=>a-b);
 let keep=[];
 for(const s of cand)if(!keep.length||s-keep[keep.length-1]>=MSH.minSep)keep.push(s);
 if(keep.length>1&&keep[0]+TL-keep[keep.length-1]<MSH.minSep)keep.shift();
 /* 2) 직선 채움 */
 const fill=[];
 for(let i=0;i<keep.length;i++){const a=keep[i],b=i+1<keep.length?keep[i+1]:keep[0]+TL,g=b-a;if(g>MSH.gap*1.45){const k=Math.max(1,Math.round(g/MSH.gap)-1);for(let j=1;j<=k;j++)fill.push(mNorm(a+g*j/(k+1)))}}
 if(!keep.length)for(let s=MSH.gap/2;s<TL;s+=MSH.gap)fill.push(s);
 const all=keep.concat(fill).sort((a,b)=>a-b),posts=[];
 all.forEach((s,i)=>{
  if(startZ(s)||onBr(s))return;
  const k0=ks(s),k1=ks(s+120/GS);let side=Math.abs(k0)>.12?(k0>0?-1:1):Math.abs(k1)>.12?(k1>0?-1:1):(i%2?1:-1);
  const PSD=pitG().side,bad=sd=>(pitZ(s)&&sd===PSD)||(!!TW.stands&&inStand(s,sd));
   if(bad(side))side=-side;if(bad(side))return;
  const at=sd=>[pt(s,sd*MSH.off),pt(s+8/GS,sd*MSH.pan)],ok=v=>clearP(v[0],92)&&clearP(v[1],76);
  let v=at(side);
  if(!ok(v)){side=-side;if(bad(side))return;v=at(side);if(!ok(v))return}
  const p=v[0],a=p[2],q=v[1];
  posts.push({s,side,x:p[0],y:p[1],a,base:a-side*Math.PI/2,face:a-side*Math.PI/2,px:q[0],py:q[1],
   st:'',gt:0,arm:0,sg:.6,ph:Math.random()*6.28,sw:Math.random()*6.28})});
 return{posts,zones:[],final:false,t:0,t0:performance.now()/1000}}

/* ---------- 상태 갱신 (그릴 때마다 1회) ---------- */
function marshUpdate(M,dt){
 const P=M.posts,n=P.length,sc=R.flag==2,want=new Array(n).fill(''),zones=[];
 const mark=(i,st)=>{if(!want[i]||MPRI[st]>MPRI[want[i]])want[i]=st};
 if(n){
  /* 사고(정지) 차량 → 옐로 구역 */
  for(const c of R.cars){if(!(c.stopT>0)||c.dnf||c.fin)continue;
   const di=mNorm(c.d);let k0=-1;for(let i=0;i<n;i++)if(P[i].s<=di)k0=i;if(k0<0)k0=n-1;
   const k1=(k0-1+n)%n,k2=(k0-2+n)%n,kA=(k0+1)%n;
   mark(k0,'dy');mark(k1,'sy');mark(k2,'ss');mark(kA,'gr');
   const la=Math.min(900,mNorm(di-P[k2].s)),lb=Math.min(130,mNorm(P[kA].s-di));
   const sec=Math.floor(di/TL*3)+1;let tl='';
   if(R.lab&&R.lab.length){const q=pos(di);let bi=-1,bd=240*240;R.lab.forEach((l,i)=>{const d=(l[0]-q[0])**2+(l[1]-q[1])**2;if(d<bd){bd=d;bi=i}});if(bi>=0)tl=' · T'+(bi+1)+' 부근'}
   zones.push({a:di-la,b:di+lb,di,side:P[k0].side,label:'S'+sec+tl,num:c.num})}
  /* 블루 플래그: 규정 쪽이 정한 대상(c.bfC)의 앞쪽 포스트 */
  if(!sc)for(const c of R.cars){if(!c.bfC||c.dnf||c.ps||c.fin)continue;
   const cs=mNorm(c.d);let bi=-1,bd=1e9;for(let i=0;i<n;i++){const d=mNorm(P[i].s-cs);if(d<bd){bd=d;bi=i}}
   if(bi>=0&&bd<190/GS)mark(bi,mNorm(cs-c.bfC.d)<70?'bw':'bl')}/* 뒤차가 70 이내로 붙으면 흔들고, 아니면 고정 */
  if(sc)for(let i=0;i<n;i++)mark(i,'sc');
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
/* 한 팔: hs=+1 오른팔, -1 왼팔(좌우 반전). flag 가 있으면 막대·천을 쥔다 */
function marshArm(x,hs,arm,phi0,amp,tt,flag,P,dt,wid,len,chk){
 x.save();if(hs<0)x.scale(1,-1);
 const phi=mLerp(1.42,phi0+amp*Math.sin(tt),arm),reach=2.1+1.9*arm,S=[0,3.5],H=[S[0]+Math.cos(phi)*reach,S[1]+Math.sin(phi)*reach];
 x.lineCap='round';x.strokeStyle=MSH.vest2;x.lineWidth=2.1;x.beginPath();x.moveTo(S[0],S[1]);x.lineTo(H[0],H[1]);x.stroke();
 if(flag){const L=mLerp(3,len,arm),T=[H[0]+Math.cos(phi)*L,H[1]+Math.sin(phi)*L];
  x.strokeStyle='#3a2a1a';x.lineWidth=.9;x.beginPath();x.moveTo(H[0],H[1]);x.lineTo(T[0],T[1]);x.stroke();
  if(arm<.5){x.fillStyle=flag;x.save();x.translate(T[0],T[1]);x.rotate(phi);x.fillRect(-2.6,-.8,3,1.6);x.restore()}
  else{const key=hs>0?'sgR':'sgL',tg=amp>.2?(-Math.cos(tt)>0?1:-1):.62;/* 흔드는 방향의 반대쪽으로 천이 늘어짐 */
   P[key]=(P[key]??.6)+(tg-(P[key]??.6))*Math.min(1,dt*14);
   marshCloth(x,H,phi,L*.95,wid*arm,P[key],flag,chk,performance.now()/1000*(amp>.2?18:6)+P.ph,.9+amp*1.4,arm)}}
 x.fillStyle='#202226';x.beginPath();x.arc(H[0],H[1],1.05,0,7);x.fill();x.restore()}
/* 마셜(위에서 본 모양). 로컬 좌표: +x = 바라보는 방향, +y = 오른쪽 */
function marshMan(x,P,cfg,tt,dt,kz,lean){
 x.save();x.translate(P.x,P.y);x.rotate(P.face+(lean||0));x.scale(kz,kz);
 const ar=P.arm,adv=ar*2.2;x.translate(adv,0);
 x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.ellipse(-.4,1.1,3,4.8,0,0,7);x.fill();
 /* 팔(아래) */
 const fl=cfg&&cfg.flags;
 if(fl&&fl.length){marshArm(x,1,ar,.5,cfg.amp,tt,fl[0].c,P,dt,fl[0].wid||6.5,fl[0].len||7,fl[0].chk);
  if(fl.length>1)marshArm(x,-1,ar,.5,cfg.amp,tt+Math.PI,fl[1].c,P,dt,6.5,7,false);
  else marshArm(x,-1,fl[0].help?ar*.8:0,.9,.25,tt*.9+1,null,P,dt)}
 else{marshArm(x,1,0,.5,0,0,cfg&&cfg.idle||MSH.col.y,P,dt);marshArm(x,-1,0,.5,0,0,null,P,dt)}
 /* 몸 · 머리 */
 x.fillStyle=MSH.vest;x.beginPath();x.ellipse(0,0,2.5,4.3,0,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.85)';x.fillRect(-.7,-3.9,.7,7.8);
 x.fillStyle='#e9edf2';x.beginPath();x.arc(.2,0,2.15,0,7);x.fill();
 x.fillStyle='#1b2430';x.beginPath();x.moveTo(.4,0);x.arc(.2,0,2.15,-.75,.75);x.closePath();x.fill();
 x.restore()}
/* 포스트 신호 패널 */
function marshPanel(x,P,now,kz){
 const st=P.st,cf=MST[st],lamp=cf?cf.lamp:'';let t=null,b=null;
 const fl=(hz,ph)=>Math.sin((now*hz+(ph||0))*6.283)>0;
 if(lamp=='wig'){t=fl(3)?'#ffd21f':null;b=fl(3,.5)?'#ffd21f':null}
 else if(lamp=='y1')t='#ffd21f';
 else if(lamp=='sc'){t=b='#ffb000'}
 else if(lamp=='g')b=fl(2.2)?'#35e070':null;
 else if(lamp=='b')b='#3a8bff';
 x.save();x.translate(P.px,P.py);x.rotate(P.a);x.scale(kz,kz);
 x.fillStyle='rgba(0,0,0,.25)';x.fillRect(-3,-4.2,6.8,9.6);
 x.fillStyle='#232730';x.fillRect(-3.4,-5,6.8,10);x.strokeStyle='#505766';x.lineWidth=.6;x.strokeRect(-3.4,-5,6.8,10);
 for(const[ly,c]of[[-2.5,t],[2.5,b]]){x.fillStyle=c||'#343944';x.beginPath();x.arc(0,ly,1.7,0,7);x.fill();
  if(c){x.fillStyle=c;x.globalAlpha=.26;x.beginPath();x.arc(0,ly,4.6,0,7);x.fill();x.globalAlpha=1}}
 if(st=='sc'){x.rotate(-P.a);x.fillStyle='#ffb000';x.font='bold 5px sans-serif';x.textAlign='center';x.fillText('SC',0,-6.6)}
 x.restore()}
/* 출발 라이트 거더: HUD 출발 라이트(startLights)와 같은 식으로 켜진다 */
function marshGantry(x,now,kz){
 const lights=(R.cd>0&&!R.intro),n=lights?Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd))):0,p=pt(3,0);
 x.save();x.translate(p[0],p[1]);x.rotate(p[2]);
 x.fillStyle='rgba(0,0,0,.25)';x.fillRect(-1,-50,5,104);
 x.fillStyle='#343a46';x.fillRect(-2.4,-53,4.8,106);x.fillStyle='#4a5160';x.fillRect(-2.4,-53,1.2,106);
 for(const y of[-54,54]){x.fillStyle='#262a32';x.beginPath();x.arc(0,y,3,0,7);x.fill();x.strokeStyle='#5a6270';x.lineWidth=.8;x.stroke()}
 for(let i=0;i<5;i++)for(const dx of[-1.1,1.1]){const y=-28+i*14,on=i<n;x.fillStyle=on?'#ff2a1a':'#3a1a1d';x.beginPath();x.arc(dx,y,2.4,0,7);x.fill();
  if(on){x.fillStyle='#ff4a30';x.globalAlpha=.3;x.beginPath();x.arc(dx,y,6,0,7);x.fill();x.globalAlpha=1}}
 const yl=R.flag==2?'#ffb000':R.flag==1?(Math.sin(now*18.8)>0?'#ffd21f':null):null;
 for(const y of[-45,45]){x.fillStyle=yl||'#3a3520';x.beginPath();x.arc(0,y,2.3,0,7);x.fill();if(yl){x.fillStyle=yl;x.globalAlpha=.28;x.beginPath();x.arc(0,y,6,0,7);x.fill();x.globalAlpha=1}}
 x.restore()}
/* 피트 출구 신호: 적색(출발 전) · 청색 점멸(트랙에서 차가 접근) · 녹색(개방) */
function marshPitExit(x,now){
 const es=pitG().z-72/GS,p=pt(es,66*pitG().side);let st='g';
 if(R.cd>0||R.t<1.6||R.intro)st='r';
 else for(const c of R.cars){if(c.dnf||c.ps||c.fin||c.d<=0||gone(c))continue;const dd=mNorm(es-mNorm(c.d));if(dd>0&&dd<190){st='b';break}}
 x.save();x.translate(p[0],p[1]);x.rotate(p[2]);
 x.fillStyle='rgba(0,0,0,.25)';x.fillRect(-.6,-17,4.2,36);
 x.fillStyle='#303641';x.fillRect(-2,-18,4,36);
 for(const y of[-18,18]){x.fillStyle='#262a32';x.beginPath();x.arc(0,y,2.2,0,7);x.fill()}
 for(const[y,k,col]of[[-9,'r','#ff2a1a'],[0,'b','#3a8bff'],[9,'g','#35e070']]){const on=st==k&&(k!='b'||Math.sin(now*25)>0);x.fillStyle=on?col:'#2b2f38';x.beginPath();x.arc(0,y,2.8,0,7);x.fill();
  if(on){x.fillStyle=col;x.globalAlpha=.3;x.beginPath();x.arc(0,y,6.5,0,7);x.fill();x.globalAlpha=1}}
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
 x.font='bold '+fs+'px sans-serif';x.textAlign='center';const w=x.measureText(txt).width+fs*1.9,h=fs*1.55;
 x.fillStyle='rgba(18,20,26,.82)';x.strokeStyle='#ffd21f';x.lineWidth=fs*.1;x.beginPath();x.roundRect?x.roundRect(mid[0]-w/2,mid[1]-h/2,w,h,h*.3):x.rect(mid[0]-w/2,mid[1]-h/2,w,h);x.fill();x.stroke();
 x.fillStyle='#ffd21f';const tx=mid[0]-w/2+fs*.85,ty=mid[1];x.beginPath();x.moveTo(tx,ty-fs*.5);x.lineTo(tx+fs*.5,ty+fs*.42);x.lineTo(tx-fs*.5,ty+fs*.42);x.closePath();x.fill();
 x.fillStyle='#121418';x.fillRect(tx-fs*.05,ty-fs*.2,fs*.1,fs*.34);
 x.fillStyle='#ffd21f';x.textBaseline='middle';x.fillText(txt,mid[0]+fs*.7,mid[1]+fs*.04);x.textBaseline='alphabetic';
 x.restore()}
/* 스타터(체커기) 연단 */
function marshStarter(M,x,now,dt,kz,V){
 const PSD=pitG().side,p=pt(0,-57*PSD),a=p[2],S=M.st||(M.st={x:p[0],y:p[1],a,base:a+PSD*Math.PI/2,face:a+PSD*Math.PI/2,px:0,py:0,arm:0,ph:0,sw:0,sg:.6,st:''});
 const fin=M.chk,fl=M.final;
 /* 연단 */
 const ks2=MSH.kman*1.05;x.save();x.translate(p[0],p[1]);x.rotate(a);x.scale(ks2,ks2);
 x.fillStyle='rgba(0,0,0,.28)';x.fillRect(-6,-4,16,13);x.fillStyle='#7b818c';x.fillRect(-7,-5,14,10);x.fillStyle='#a0a6b1';x.fillRect(-7,-5,14,1.6);
 x.strokeStyle='#4a505b';x.lineWidth=.8;x.strokeRect(-7,-5,14,10);
 x.fillStyle=MSH.col.w;for(let i=0;i<4;i++)if(i%2==0)x.fillRect(-7+i*3.5,3.4,3.5,1.6);x.restore();
 /* 팔 올림 */
 const tgt=(fl||fin)?1:0;S.arm+=(tgt-S.arm)*Math.min(1,dt*(fin?9:5));
 const w=fin?9.5:3.4,amp=fin?1.2:.55,tt=now*w,cfg={amp,flags:[{c:MSH.col.w,chk:true,wid:11,len:10,help:true}],idle:MSH.col.w};
 marshMan(x,S,cfg,tt,dt,ks2,fin?.16*Math.sin(tt):.05*Math.sin(now*3.2)*S.arm);
 /* 라벨 */
 const showFin=fin&&R.fin.length&&R.t-R.fin[0].finT<12;
 if(fl||showFin){const lp=pt(0,-92*PSD),fs=Math.max(8,Math.min(26,12/V.z)),txt=fin?'CHEQUERED FLAG':'FINAL LAP';
  x.save();x.font='bold '+fs+'px sans-serif';x.textAlign='center';const ww=x.measureText(txt).width+fs*1.8,hh=fs*1.6,al=fin?1:.65+.35*Math.sin(now*6);
  x.globalAlpha=al;x.fillStyle='rgba(18,20,26,.85)';x.strokeStyle='#f2f2f2';x.lineWidth=fs*.09;x.beginPath();x.roundRect?x.roundRect(lp[0]-ww/2,lp[1]-hh/2,ww,hh,hh*.3):x.rect(lp[0]-ww/2,lp[1]-hh/2,ww,hh);x.fill();x.stroke();
  const cs=fs*.36;for(let i=0;i<2;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#f2f2f2':'#15171b';x.fillRect(lp[0]-ww/2+fs*.5+i*cs,lp[1]-cs+j*cs,cs,cs)}
  x.fillStyle='#fff';x.textBaseline='middle';x.fillText(txt,lp[0]+fs*.55,lp[1]+fs*.04);x.restore()}}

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
  marshPanel(x,P,now,kz);
  let bd=MSH.look*MSH.look,tx=null;
  for(const q of CP){const ex=q[0]-P.x,ey=q[1]-P.y,d2=ex*ex+ey*ey;if(d2<bd){bd=d2;tx=Math.atan2(ey,ex)}}
  const want=tx==null?P.base:P.base+Math.max(-1.2,Math.min(1.2,mAng(tx,P.base)));
  P.face+=mAng(want,P.face)*Math.min(1,dt*5);
  const cf=MST[P.st],col=cf?MSH.col[cf.c]:null,tt=now*(cf?cf.w:2)+P.ph;
  const cfg=cf?{amp:cf.amp,flags:cf.n>1?[{c:col},{c:col}]:[{c:col}]}:null;
  marshMan(x,P,cfg,tt,dt,MSH.kman,Math.sin(now*.9+P.sw)*.05*(1-P.arm))}
 const g=pt(3,0),pe=pt(pitG().z-72/GS,66*pitG().side),st=pt(0,-57*pitG().side);
 if(vis(g[0],g[1])||vis(st[0],st[1])||vis(pe[0],pe[1])||V.z<1.4){marshGantry(x,now,kz);marshPitExit(x,now);marshStarter(M,x,now,dt,kz,V)}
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
