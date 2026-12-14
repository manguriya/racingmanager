/* ---------- 시작 화면 배경: 실제 경기 중계 (homebg.js) ----------
   경기 화면과 같은 코드(buildTrack · raceCar · step · drawAll)로 데모 레이스를 돌린다. 트랙·차량·시설·날씨 효과가 경기 중 모습 그대로다.
   데모는 임시 G·R 에서만 돌고, 매 프레임이 끝나면 원래 값으로 되돌린다(저장·기록·수입에는 영향 없음).
   이 파일을 index.html 에서 빼면 home.js 의 단순 배경으로 돌아간다. */
const HM_CAM={all:'서킷 전경',chase:'추적 카메라',pack:'배틀 중계'};
const HM_WXS=[{n:'맑음',ic:'☀️',lv:0,cl:.05},{n:'맑음',ic:'☀️',lv:0,cl:.05},{n:'구름 조금',ic:'⛅',lv:1,cl:.35},{n:'흐림',ic:'☁️',lv:2,cl:.85},{n:'비',ic:'🌧',lv:4,cl:.9},{n:'폭우',ic:'⛈',lv:7,cl:1}];
const HM_DUR=8,HM_LAPS=999;
/* 배경 캔버스 해상도 배율. 시작 화면은 화면 크기(약 2MP)만 채우면 되는데 경기용 배경은 최대 16MP·고무 자국 14MP+16MP 라 새 서킷을 굽는 데 1~2초가 걸렸다.
   이 값을 낮추면 더 빨리 넘어가고(배경이 조금 흐려짐), 올리면 선명해지지만 전환 때 더 멈춘다. 1 = 경기 화면과 같은 화질 */
const HM_Q=.3;

function hmBg(){const mark=$('#hmBg');if(!mark)return;const home=document.getElementById('home');if(!home)return;
 const pool=CIRC.filter(t=>t.p&&t.p.length>=60);if(!pool.length)return;
 mark.style.visibility='hidden';
 const stage=document.createElement('div');stage.id='hmStage';
 stage.innerHTML='<canvas id="cvT"></canvas><canvas id="cvR"></canvas><canvas id="cv"></canvas><canvas id="cvU"></canvas><canvas id="mm" width="200" height="130"></canvas><div class="hm-wipe on"><div><small>NEXT CIRCUIT</small><b></b><i></i></div></div><div class="hm-dip"></div>';
 mark.after(stage);
 let cap=document.getElementById('hmCap');if(!cap){cap=document.createElement('div');cap.id='hmCap';home.appendChild(cap)}
 const D={G:null,R:null};let bag=[],cut=0,t=0,last=performance.now(),track=null,wx=null,job=null;
 /* 전환 화면: 트랙을 새로 굽는 동안(화면이 잠깐 멈추는 구간)을 가린다. 움직임은 CSS 애니메이션이라 그동안에도 끊기지 않는다 */

 /* 데모용 G·R 로 바꿔 끼우고 fn 실행 → 원상 복구. 저장과 게임 이벤트는 잠시 끈다 */
 const sandbox=fn=>{const k={G,R,LAPS,RACES,save,emit:EV.emit,hm:PERF.hm};G=D.G;R=D.R;LAPS=HM_LAPS;save=()=>{};EV.emit=()=>{};PERF.hm=HM_Q;
  try{fn()}finally{D.R=R;G=k.G;R=k.R;LAPS=k.LAPS;RACES=k.RACES;save=k.save;EV.emit=k.emit;PERF.hm=k.hm}};

 const wipe=stage.querySelector('.hm-wipe'),dip=stage.querySelector('.hm-dip');
 function choose(){
  if(!bag.length)bag=pool.map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
  track=bag.pop();wx=pick(HM_WXS);wipe.querySelector('b').textContent=track.n}
 function load(){
  if(D.R)sandbox(()=>{releaseRace();R=null});
  NU.clear();
  const teams=AI.slice(0,8).map(a=>({name:a[0],color:a[1],car:Math.round(rnd(55,70)),crew:50,drivers:[mkDrv(rnd(60,72)),mkDrv(rnd(58,70))],pts:0}));
  NU.clear();
  D.G={teams,season:1,race:0,races:10,diff:'normal',cal:Array(10).fill(track.id)};
  sandbox(()=>{ensure();buildTrack(TI(track.id))})}
 function load2(){
  sandbox(()=>{LAPS=HM_LAPS;
   const rain=WXL[wx.lv].r,plan=Array(HM_LAPS).fill(rain),air=clim(TK()).a,sun=1-wx.cl;
   G.plan=plan;G.grid=G.teams.flatMap((tm,ti)=>tm.drivers.map((drv,di)=>({team:tm,drv,num:ti*2+di+1,str:0,pl:false,di}))).map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
   const cars=G.grid.map((c,i)=>raceCar(c,i,plan)),tt=trkTemp(air,sun,rain,wx.cl);
   R={cars,t:0,cd:0,intro:null,speed:1,plan,rain,rt:rain,air,sun,tt,twf:twFactor(tt),tth:[],rubH:[],mmL:[],lv:Array(HM_LAPS).fill(wx.lv),cl:wx.cl,ct:wx.cl,lead:1,gtab:'lap',grOn:false,dnf:[],fin:[],done:false,acc:0,lastMon:0,pl:[],flag:0,scT:0,gb:[1e9,1e9,1e9],gm:0,sig:'',msg:'',msgT:0,rcl:[],
    dec:Array.from({length:150*GS*GS},()=>({x:BB.x-120+Math.random()*(BB.w+240),y:BB.y-120+Math.random()*(BB.h+240),r:rnd(4,12),c:Math.random()<.5?'#527f42':'#4b7a3d'}))};
   R.sel=cars[0];R.cd0=0;
   const raw=[...Array(800)].map((_,i)=>{const s=i*TL/800,a=head(s+12)-head(s-12);return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/24});
   R.cur=raw.map((_,i)=>{let v=0;for(let k=-5;k<=5;k++)v+=raw[(i+k+800)%800];return v/11});
   layersInit()})}

 /* 화면 크기 맞춤 (race.js 의 fit 과 같은 방식) */
 function size(){const d=Math.min(1,devicePixelRatio||1),w=stage.clientWidth||innerWidth,h=stage.clientHeight||innerHeight,W=Math.round(w*d),H=Math.round(h*d),cv=$('#cv');
  if(cv.width!==W||cv.height!==H){for(const id of['cvT','cvR','cv','cvU']){const e=$('#'+id);e.width=W;e.height=H}R.tk=null}
  R.dpr=d;R.fs=Math.min(w/(innerWidth<900?1:1.24)/(BB.w+120),h/(BB.h+120))*d}

 function setCut(){const cam=['all','chase','pack'][cut%3];
  cut++;t=0;
  sandbox(()=>{const o=order();R.cam=cam!=='all';R.zoom=1;R.cx=R.cy=null;R.zf=(cam==='pack'?2:2.8)*GS;R.sel=o[cam==='pack'?Math.floor(rnd(3,8)):Math.floor(rnd(0,3))]||o[0];R.tk=null});
  const bio=BIOME_MAP[biomeOf(track)]||{n:'',ic:''};
  cap.innerHTML=`<div class="hc-top"><i class="hc-live"></i>LIVE<span>${HM_CAM[cam]}</span></div><b>${E(track.n)}</b><div class="hc-sub"><span>${bio.ic} ${bio.n}</span><span>${E(track.km)}km · ${E(track.t)}코너 · ${track.st?'시가지':'상설'}</span><span>${wx.ic} ${wx.n}</span></div>`;
  cap.classList.remove('in');void cap.offsetWidth;cap.classList.add('in')}

 const stop=()=>{if(D.R)sandbox(()=>{releaseRace();R=null})};
 const fail=e=>{console.warn('시작 화면 배경을 그리지 못했습니다:',e);stage.remove();mark.style.visibility=''};
 const draw=dt=>sandbox(()=>{size();let left=dt;while(left>1e-6){const u=Math.min(1/60,left);step(u);left-=u}drawAll()});
 /* 서킷 교체를 여러 프레임에 나눠 처리: 덮기 → 트랙 만들기 → 미리 달리기 → 첫 장면 그리기 → 걷기 */
 function change(now,covered){choose();wipe.classList.add('on');cap.classList.remove('in');job={at:now+(covered?60:600),step:0}}
 function work(now){if(now<job.at)return;
  if(job.step===0){load();job.step=1}
  else if(job.step===1){load2();job.step=2;job.n=0}
  else if(job.step===2){const t0=performance.now();sandbox(()=>{while(job.n<600&&performance.now()-t0<8){step(1/30);job.n++}});if(job.n>=600)job.step=21}
  else if(job.step===21){setCut();job.step=22}
  /* 첫 장면은 한 프레임에 몰아 그리지 않고 배경 굽기 → 고무 자국 → 나머지 그리기로 나눈다 */
  else if(job.step===22){sandbox(()=>{size();drawTrack(view())});job.step=23}
  else if(job.step===23){sandbox(()=>{rubDraw(view())});job.step=24}
  else if(job.step===24){draw(0);job.step=25}
  else if(job.step<28){draw(1/60);job.step++}
  else{wipe.classList.remove('on');job=null;t=0}}
 const fr=now=>{if(document.getElementById('hmBg')!==mark){stop();return}
  if(!job&&!document.hidden&&now-last<30){requestAnimationFrame(fr);return}
  try{if(!document.hidden){const dt=Math.min(.1,(now-last)/1000);
    if(job)work(now);
    else{t+=dt;draw(dt);
     if(cut%3===0){if(t>=HM_DUR)change(now)}
     /* 같은 서킷 안의 카메라 전환은 짧게 어두워졌다 밝아진다 */
     else{if(t>=HM_DUR-.25)dip.classList.add('on');if(t>=HM_DUR){setCut();draw(0);dip.classList.remove('on')}}}}}
  catch(e){fail(e);return}
  last=now;requestAnimationFrame(fr)};
 change(performance.now(),true);
 requestAnimationFrame(fr)}
