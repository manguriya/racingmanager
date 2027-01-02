/* ---------- 이벤트 다시보기 (2026-12-18) ----------
   레이스 중 매 1/12 초(게임 시간)마다 차량·사고 작업조·파편의 모습을 최근 70초 분량 기록해 두고,
   페널티·스핀·리타이어·SC·VSC·접촉 같은 사건이 생기면 그 앞 8~12초 ~ 뒤 7초를 '장면'으로 등록한다 (비슷한 시각의 사건은 한 장면으로 합친다).
   ■ 쓰는 법: 상단 [🎬 다시보기] 메뉴에서 장면을 고르거나 R 키(가장 최근 장면). 경기는 멈추고 그 장면이 반복 재생된다.
     상단 ▶ 버튼 · x1~x8 · 스페이스 · Esc · 아래 [원래 화면] 중 아무거나 누르면 원래 경기 화면으로 돌아와 이어서 달린다.
   ■ 원리: 다시보기를 열 때 진행 중인 경기 상태를 통째로 보관하고, 매 프레임 기록된 두 프레임 사이를 보간해 R.cars · R.ix(파편·입자·작업조)에
     덮어쓴 뒤 평소 그리기 함수(draw)를 그대로 쓴다. 닫을 때 보관해 둔 상태를 되돌린다. 경기는 멈춰 있으므로 진행에는 영향이 없다.
   ■ 세이브 변경 없음. 값은 RPL, 기록할 차량 항목은 RPF 에서 조정. */
const RPL={hz:12,keep:70,pre:8,preSC:12,prePen:12,post:7,maxEv:14,merge:3};
const RPY={R:null,on:false,buf:[],ev:[],lastT:-9,clip:null,pos:0,rate:1,loop:true,pause:false,save:null,tn:0,drag:false};
const RPF=['wp','dm','d','off','spin','yaw','vyaw','vo','v','steer','dirty','slip','xg','thr','brk','bat','wear','otK','inPit','dnf','xm','ot','tire','ps','fin','lap','stopT','leak'];
const RPN=new Set(['d','off','spin','yaw','vyaw','vo','v','steer','dirty','slip','xg','thr','brk','bat','wear','otK']);
const RPA=new Set(['spin','yaw','vyaw']);
const RP_IC={'race:penalty':'🚩','race:spin':'🌀','race:dnf':'💥','race:sc':'🚨','race:msg':'⚠️','race:inc':'💥'};
const RP_PRI={'race:sc':5,'race:dnf':4,'race:inc':3,'race:spin':2,'race:msg':1,'race:penalty':1};
const rpEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rpAng=(a,b,u)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+d*u};
const _rpSetSp=setSp;

/* ---------- 기록 ---------- */
function rpEnsure(){if(RPY.R!==R){RPY.R=R;RPY.buf=[];RPY.ev=[];RPY.lastT=-9;RPY.clip=null;RPY.on=false}}
function rpIx(c){const x=c.ix;if(!x)return null;const C=x.crew,E=e=>e?[e.k,e.d,e.off,e.rel]:null;
 return{st:x.st,hot:!!x.hot,hook:!!x.hook,
  men:C?C.men.filter(m=>m.st!=='off').map(m=>[m.x,m.y,m.f||0,m.run?1:0,m.st,m.i,m.ph]):[],tr:C?E(C.truck):null,md:C?E(C.med):null}}
function rpSnap(){const W=R.ix,s={t:R.t,flag:R.flag,scPh:R.scPh,scD:R.scD,scOff:R.scOff,
 cs:R.cars.map(c=>{const o={};for(const k of RPF)o[k]=c[k];o.ix=rpIx(c);return o}),deb:[],fx:[],oil:[],sw:[],lv:[]};
 if(W){s.deb=W.deb.filter(p=>p.live).map(p=>[p.d,p.off,p.a,p.w,p.h,p.col,p.wh?1:0,p.k||'',p.col2||'']);
  s.fx=W.fx.slice(0,90).map(f=>[f.k,f.x,f.y,f.r,f.life,f.t]);s.oil=W.oil.map(o=>[o.a,o.b]);
  s.sw=(W.sw||[]).map(m=>[m.x,m.y,m.f||0,m.run?1:0,m.st,m.i,m.ph,m.carry||0]);
  s.lv=(W.leave||[]).concat(W.cl?[W.cl.e]:[]).map(e=>[e.k,e.d,e.off,e.rel,R.cars.indexOf(e.c)])}
 return s}
function rpRec(){
 if(!R||!R.cars||R.loading||R.cd>0||R.intro||R.done||RPY.on||!document.body.classList.contains('rc'))return;
 rpEnsure();if(R.t<RPY.lastT)RPY.lastT=-9;if(R.t-RPY.lastT<1/RPL.hz)return;
 RPY.lastT=R.t;RPY.buf.push(rpSnap());
 const n=RPL.keep*RPL.hz;if(RPY.buf.length>n)RPY.buf.splice(0,RPY.buf.length-n)}
/* 사건 → 장면 */
['race:penalty','race:spin','race:dnf','race:sc','race:msg','race:inc'].forEach(n=>EV.on(n,function rpRecord(d,name){
 if(!R||!d||RPY.on||!document.body.classList.contains('rc'))return;
 let msg=d.msg;
 if(name==='race:sc'){if(d.on===false)return;if(!msg)msg='세이프티카 출동'+(d.by?' · '+d.by:'')}
 else if(!msg)return;
 if(d.kind==='sweep'||d.kind==='sc'||d.kind==='fire')return;
 rpEnsure();const t=R.t,pre=name==='race:sc'?RPL.preSC:name==='race:penalty'?RPL.prePen:RPL.pre,pri=d.kind==='red'?6:RP_PRI[name]||1,
  car=R.cars.find(c=>c.code===(d.code||d.by))||null,L=RPY.ev[RPY.ev.length-1];
 if(L&&t-L.t<RPL.merge){/* 처음 사건에서 3초 안의 사건만 합친다 (연쇄로 이어 붙이지 않음) */L.n++;L.t2=t;L.b=t+RPL.post;L.a=Math.min(L.a,t-pre);
  if(pri>L.pri){L.pri=pri;L.ic=RP_IC[name]||'🎬';L.base=msg;L.car=car||L.car}
  L.msg=L.base+(L.n>1?' 외 '+(L.n-1)+'건':'');return}
 RPY.ev.push({t,a:t-pre,b:t+RPL.post,pri,ic:RP_IC[name]||'🎬',base:msg,msg,car,lap:Math.min(LAPS,R.lead||1),n:1});
 if(RPY.ev.length>RPL.maxEv)RPY.ev.shift()},-10,'다시보기 기록'));

/* ---------- 보간 · 적용 ---------- */
const rpL=(a,b,u,ang)=>{if(!b||b.length!==a.length)return a;return a.map((r,j)=>{const q=b[j];return r.map((v,k)=>typeof v==='number'&&typeof q[k]==='number'?(k===ang?rpAng(v,q[k],u):v+(q[k]-v)*u):v)})};
function rpFind(pos){const B=RPY.buf;let lo=0,hi=B.length-1;if(pos<=B[0].t)return[B[0],B[0],0];if(pos>=B[hi].t)return[B[hi],B[hi],0];
 while(hi-lo>1){const m=(lo+hi)>>1;if(B[m].t<=pos)lo=m;else hi=m}
 return[B[lo],B[hi],(pos-B[lo].t)/((B[hi].t-B[lo].t)||1)]}
const rpMen=m=>({x:m[0],y:m[1],f:m[2],run:!!m[3],st:m[4],i:m[5],ph:m[6]});
const rpEnt=e=>e?{k:e[0],d:e[1],off:e[2],rel:e[3]}:null;
const rpE2=(a,b,u)=>a&&b?[a[0],a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,rpAng(a[3],b[3],u)]:a;
function rpApply(pos){
 if(!RPY.buf.length)return;const[A,B,u]=rpFind(pos);
 R.t=pos;rpMarkSync(pos);R.flag=A.flag;R.scPh=A.scPh;R.scD=(A.scD!=null&&B.scD!=null)?A.scD+(B.scD-A.scD)*u:A.scD;R.scOff=A.scOff;
 R.cars.forEach((c,i)=>{const a=A.cs[i],b=B.cs[i];if(!a)return;const ok=b&&Math.abs(b.d-a.d)<TL*.3;
  for(const k of RPF){let v=a[k];if(ok&&RPN.has(k)&&typeof v==='number'&&typeof b[k]==='number')v=RPA.has(k)?rpAng(v,b[k],u):v+(b[k]-v)*u;c[k]=v}
  if(ok&&a.wp&&b.wp)c.wp=[a.wp[0]+(b.wp[0]-a.wp[0])*u,a.wp[1]+(b.wp[1]-a.wp[1])*u];
  const x=a.ix;if(!x){c.ix=null;return}const y=ok&&b.ix?b.ix:null;
  c.ix={st:x.st,hot:x.hot,hook:x.hook,crew:{men:rpL(x.men,y&&y.men,u,2).map(rpMen),truck:rpEnt(rpE2(x.tr,y&&y.tr,u)),med:rpEnt(rpE2(x.md,y&&y.md,u))}}});
 const W={deb:rpL(A.deb,B.deb,u,2).map(r=>({d:r[0],off:r[1],a:r[2],w:r[3],h:r[4],col:r[5],wh:!!r[6],k:r[7],col2:r[8],live:true})),
  fx:rpL(A.fx,B.fx,u).map(r=>({k:r[0],x:r[1],y:r[2],r:r[3],life:r[4],t:r[5]})),
  oil:A.oil.map(r=>({a:r[0],b:r[1]})),haz:[],n:0,
  sw:rpL(A.sw,B.sw,u,2).map(r=>({...rpMen(r),carry:r[7]})),
  leave:rpL(A.lv,B.lv,u,3).map(r=>({k:r[0],d:r[1],off:r[2],rel:r[3],c:R.cars[r[4]]}))};
 R.ix=W}

/* ---------- 타이어 자국 · 자갈 홈 되감기 ----------
   자국은 누적 그림이라, 장면 시작 뒤에 생긴 진한 자국(M.log)을 잠시 지웠다가 시각에 맞춰 다시 그린다. 닫으면 원본 그림으로 복구 */
let RPM=null;
const rpStroke=(M,s,erase)=>{const x=s[1]?M.gx:M.x;if(!x)return;x.save();if(erase)x.globalCompositeOperation='destination-out';
 x.strokeStyle=erase?'#000':s[5];x.lineWidth=erase?s[6]+1.2:s[6];x.lineCap='butt';x.beginPath();x.moveTo(s[2][0],s[2][1]);x.quadraticCurveTo(s[3][0],s[3][1],s[4][0],s[4][1]);x.stroke();x.restore();M.key='';M.n++};
const rpCopy=cv=>{if(!cv)return null;const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;c.getContext('2d').drawImage(cv,0,0);return c};
const rpPut=(x,img)=>{if(!x||!img)return;x.save();x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,img.width,img.height);x.drawImage(img,0,0);x.restore()};
function rpMarkEnd(){const M=R&&R.mk;if(M&&RPM){rpPut(M.x,RPM.cv);rpPut(M.gx,RPM.gcv);M.key=''}RPM=null}
function rpMarkBegin(a){rpMarkEnd();const M=R.mk;if(!M)return;const L=(M.log||[]).filter(s=>s[0]>a);
 RPM={L,i:0,a,last:a,cv:rpCopy(M.cv),gcv:rpCopy(M.gcv)};L.forEach(s=>rpStroke(M,s,true))}
function rpMarkSync(pos){const M=R.mk;if(!M||!RPM)return;
 if(pos<RPM.last){RPM.L.forEach(s=>rpStroke(M,s,true));RPM.i=0}
 RPM.last=pos;while(RPM.i<RPM.L.length&&RPM.L[RPM.i][0]<=pos)rpStroke(M,RPM.L[RPM.i++])}
/* 다시보기 중에는 새 자국을 남기지 않는다 */
{const f=rubMarks;rubMarks=function(){if(RPY.on){for(const c of R.cars){c.rp=null;rubBreak(c)}return}return f.apply(this,arguments)}}

/* ---------- 열기 · 닫기 ---------- */
function rpOpen(e){
 if(!e||!R||R!==RPY.R||!RPY.buf.length)return;
 const t0=RPY.buf[0].t,t1=RPY.buf[RPY.buf.length-1].t,a=Math.max(e.a,t0),b=Math.min(e.b,t1);if(b-a<1)return;
 if(!RPY.on){
  RPY.save={t:R.t,sp:R.speed,sp0:R.sp0,cam:R.cam,cx:R.cx,cy:R.cy,zoom:R.zoom,zf:R.zf,sel:R.sel,flag:R.flag,scPh:R.scPh,scD:R.scD,scOff:R.scOff,ix:R.ix,
   cs:R.cars.map(c=>{const o={ix:c.ix,lamp:c.lamp};for(const k of RPF)o[k]=c[k];return o})};
  _rpSetSp(0);RPY.on=true;document.body.classList.add('rp');
  const bar=$('#rpbar'),v=$('#rpv');if(bar)bar.hidden=false;if(v)v.hidden=false}
 rpMarkBegin(a);RPY.clip={a,b,e};RPY.pos=a;RPY.pause=false;RPY.tn=performance.now();
 if(e.car){R.sel=e.car;setCam(true)}/* 차가 있는 장면은 그 차를 따라가는 추적 카메라 */
 rpApply(a);rpBarSync()}
function rpClose(sp){
 if(!RPY.on)return;const L=RPY.save;RPY.on=false;RPY.clip=null;
 R.cars.forEach((c,i)=>{const o=L.cs[i];if(!o)return;for(const k of RPF)c[k]=o[k];c.ix=o.ix;c.lamp=o.lamp});
 rpMarkEnd();R.t=L.t;R.ix=L.ix;R.flag=L.flag;R.scPh=L.scPh;R.scD=L.scD;R.scOff=L.scOff;R.sel=L.sel;
 setCam(!!L.cam);R.cx=L.cx;R.cy=L.cy;R.zoom=L.zoom;R.zf=L.zf;
 document.body.classList.remove('rp');const bar=$('#rpbar'),v=$('#rpv');if(bar)bar.hidden=true;if(v)v.hidden=true;
 RPY.lastT=-9;RPY.save=null;_rpSetSp(sp||L.sp||L.sp0||1)}
function rpTick(){
 const now=performance.now(),dt=Math.min(.1,(now-RPY.tn)/1000),C=RPY.clip;RPY.tn=now;if(!C)return;
 if(!RPY.pause&&!RPY.drag){RPY.pos+=dt*RPY.rate*PACE;if(RPY.pos>=C.b){if(RPY.loop)RPY.pos=C.a;else{RPY.pos=C.b;RPY.pause=true}}}
 rpApply(RPY.pos);rpBarSync()}

/* ---------- 화면 ---------- */
function rpBarSync(){const C=RPY.clip;if(!C)return;
 const p=$('#rpp'),x=$('#rpx'),s=$('#rps'),t=$('#rpt'),v=$('#rpv b');
 if(p)p.textContent=RPY.pause?'▶':'⏸';if(x)x.textContent=RPY.rate+'x';
 if(s&&!RPY.drag)s.value=Math.round(1000*(RPY.pos-C.a)/(C.b-C.a));
 if(t)t.textContent=(RPY.pos-C.a).toFixed(1)+' / '+(C.b-C.a).toFixed(1)+'s';
 if(v){const m='🎬 REPLAY · '+C.e.ic+' '+C.e.msg;if(v.dataset.m!==m){v.dataset.m=m;v.textContent=m}}}
function rpMenu(){const m=$('#rpm');if(!m)return;const t0=RPY.buf.length?RPY.buf[0].t:1e9,L=[];
 for(let i=RPY.ev.length-1;i>=0;i--){const e=RPY.ev[i];L.push('<button class="rpi" data-i="'+i+'"'+(e.b<t0+1?' disabled':'')+'>'+e.ic+' '+rpEsc(e.msg)+'<small>LAP '+e.lap+'</small></button>')}
 m.innerHTML=L.length?L.join(''):'<span class="mut" style="padding:4px 8px">아직 기록된 장면이 없어요</span>'}
const RPCSS='#rpv{position:fixed;inset:0;z-index:2;pointer-events:none;box-shadow:inset 0 0 0 3px rgba(255,90,70,.85),inset 0 0 60px rgba(255,60,40,.18)}'+
 '#rpv[hidden],#rpbar[hidden]{display:none}'+
 '#rpv b{position:absolute;left:264px;top:calc(var(--ht,48px) + 10px);font:800 14px/1.2 system-ui,sans-serif;color:#fff;background:rgba(200,40,30,.92);padding:4px 10px;border-radius:8px;max-width:calc(100vw - 300px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
 'body.rp #ctl,body.rp #sig{display:none!important}'+
 '#rpbar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:40;display:flex;align-items:center;gap:8px;padding:6px 10px;background:rgba(8,13,26,.92);border:1px solid rgba(255,255,255,.18);border-radius:12px;color:#e8ecf4;font-size:12.5px}'+
 '#rpbar button{padding:5px 10px;border-radius:8px;white-space:nowrap}#rpbar input{width:min(36vw,360px)}'+
 '#rpbar #rpt{min-width:92px;text-align:center;font-variant-numeric:tabular-nums}#rpbar #rpc{font-weight:700;border-color:#ff7a5a}'+
 '#rpd .ddm{left:0;right:auto;min-width:280px;max-width:min(92vw,420px);max-height:50vh;overflow:auto}#rpd .ddm button{white-space:normal}#rpd .ddm small{opacity:.6;margin-left:6px}#rpd .ddm button:disabled{opacity:.35}'+
 '@media(max-width:800px){#rpbar{width:calc(100vw - 16px);flex-wrap:wrap;justify-content:center}#rpv b{left:8px;max-width:calc(100vw - 16px)}}';
function rpMount(){
 RPY.R=R;RPY.buf=[];RPY.ev=[];RPY.lastT=-9;RPY.clip=null;RPY.on=false;
 if(!$('#rpcss')){const st=document.createElement('style');st.id='rpcss';st.textContent=RPCSS;document.head.appendChild(st)}
 if(!$('#rpbar')){document.body.insertAdjacentHTML('beforeend','<div id="rpv" hidden><b></b></div><div id="rpbar" hidden><button id="rpr" title="장면 처음부터">⏮</button><button id="rpp" title="일시정지 / 재생">⏸</button><button id="rpx" title="재생 속도">1x</button><input id="rps" type="range" min="0" max="1000" value="0"><span id="rpt">0.0s</span><button id="rpc" title="원래 경기 화면으로 (상단 ▶ 도 같음)">✕ 원래 화면</button></div>');
  $('#rpr').onclick=()=>{if(RPY.clip){RPY.pos=RPY.clip.a;RPY.pause=false}};
  $('#rpp').onclick=()=>{RPY.pause=!RPY.pause};
  $('#rpx').onclick=()=>{const r=[1,.5,.25,2];RPY.rate=r[(r.indexOf(RPY.rate)+1)%r.length]};
  $('#rpc').onclick=()=>rpClose();
  const r=$('#rps');r.addEventListener('pointerdown',()=>{RPY.drag=true});
  addEventListener('pointerup',()=>{RPY.drag=false});
  r.addEventListener('input',()=>{if(RPY.clip)RPY.pos=RPY.clip.a+(RPY.clip.b-RPY.clip.a)*r.value/1000});
  r.addEventListener('change',()=>r.blur())}
 const bar=$('#rpbar'),v=$('#rpv');bar.hidden=true;v.hidden=true;document.body.classList.remove('rp');
 if(!$('#rpd')){const g=$('#hd .hg.sgm');if(g){g.insertAdjacentHTML('beforebegin','<span class="hg"><details class="dd" id="rpd"><summary title="사고·페널티 장면 다시보기 (R)">🎬 다시보기</summary><div class="ddm" id="rpm"></div></details></span>');
  $('#rpd').addEventListener('toggle',()=>{if($('#rpd').open){dkClose();rpMenu()}fit()});
  $('#rpm').addEventListener('click',e=>{const b=e.target.closest('button.rpi');if(!b||b.disabled)return;$('#rpd').open=false;rpOpen(RPY.ev[+b.dataset.i])})}}}

/* ---------- 기존 함수에 연결 (원래 함수는 고치지 않고 감싼다) ---------- */
{const f=step;step=function(dt){const r=f.apply(this,arguments);try{rpRec()}catch(e){console.error('다시보기 기록 오류:',e)}return r}}
{const f=draw;draw=function(){if(RPY.on&&R&&R===RPY.R&&!R.loading){try{rpTick()}catch(e){console.error('다시보기 오류:',e);rpClose()}}return f.apply(this,arguments)}}
{const f=fxDraw;fxDraw=function(x){if(RPY.on)return;return f.call(this,x)}}/* 멈춰 있는 고무 파편·연기 입자는 다시보기 중 숨긴다 */
{const f=startRace;startRace=function(){const r=f.apply(this,arguments);try{rpMount()}catch(e){console.error('다시보기 준비 오류:',e)}return r}}
{const f=releaseRace;releaseRace=function(){document.body.classList.remove('rp');RPY.on=false;RPM=null;RPY.R=null;RPY.buf=[];RPY.ev=[];RPY.clip=null;RPY.save=null;
 const b=$('#rpbar'),v=$('#rpv');if(b)b.hidden=true;if(v)v.hidden=true;return f.apply(this,arguments)}}
setSp=function(s){if(RPY.on&&s){rpClose(s);return}return _rpSetSp.apply(this,arguments)};/* 다시보기 중 ▶ · x1~x8 · 스페이스 = 원래 화면으로 */
document.addEventListener('keydown',e=>{if(!R||!document.body.classList.contains('rc')||(e.target&&e.target.tagName==='INPUT'))return;
 if(e.key==='r'||e.key==='R'){if(e.repeat)return;if(RPY.on)rpClose();else{const l=RPY.ev[RPY.ev.length-1];if(l)rpOpen(l)}}
 else if(e.key==='Escape'&&RPY.on)rpClose()});
