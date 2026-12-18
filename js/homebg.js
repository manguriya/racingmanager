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
/* ---------- 장면 캐시 (2026-12-14) ----------
   새 서킷을 굽는 순간(buildTrack · bake · 관중 · 고무 캔버스 …)이 메뉴를 멈추게 했다.
   그래서 ① 게임을 처음 켤 때 '로딩' 화면에서 서킷 HM_N 개를 미리 구워 두고(hmPreload, main.js 가 호출),
   ② 시작 화면은 그 HM_N 개 장면만 돌려 가며 보여 준다(다시 굽지 않는다). 새 서킷은 앱을 껐다 켤 때만 새로 고른다.
   장면 하나 = 데모용 G·R(구운 배경 포함) + 서킷 전역 상태(TR · TL · CROWD · RO …)를 찍어 둔 사본(sv).
   트랙 전역은 한 벌뿐이라, 장면을 바꿀 때 sv 를 다시 끼워 넣는다(hmPut). 쓰는 동안 고무 자국 캔버스는 활성 장면만 갖는다(메모리). */
const HM_N=5;
const HMC={sc:[],stage:null};
const hmShuf=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]);
const hmPool=()=>CIRC.filter(t=>t.p&&t.p.length>=60);
/* 데모용 G·R 로 바꿔 끼우고 fn 실행 → 원상 복구. 저장과 게임 이벤트는 잠시 끈다. 끝날 때 서킷 전역 상태를 장면에 찍어 둔다 */
/* 로딩 화면에 돌려 보여 줄 게임 팁 (읽기 전용 문구. 고치거나 늘려도 게임 동작에는 영향 없음) */
const HM_TIPS=[
 '경기 중 스페이스 바로 일시정지할 수 있어요. 멈춘 동안에도 전략·타이어·피트인을 바꿀 수 있어요.',
 '속도는 1배·2배·4배·8배로 바꿀 수 있어요. 지루한 구간은 빠르게 넘겨 보세요.',
 '서킷에 맞춰 차량 세팅을 조절하면 랩타임이 달라져요. 경기 전 세팅을 꼭 확인해 보세요.',
 '타이어는 온도가 적정 범위일 때 가장 잘 달려요. 너무 차갑거나 뜨거우면 접지력이 떨어져요.',
 '코너가 많고 급한 서킷일수록 타이어가 빨리 닳아요. 피트스톱 타이밍을 넉넉히 계획해 두세요.',
 '"공격" 모드는 더 빠르지만 타이어가 빨리 닳고, "절약" 모드는 조금 느린 대신 타이어를 아껴요.',
 '배터리는 "부스트"로 가속을 높이고 "충전"으로 모아요. "자동"은 드라이버 능력에 맞춰 알아서 골라 줘요.',
 '피트인 버튼을 누르면 다음에 피트 입구를 지날 때 들어와요. 다시 누르면 취소돼요.',
 '랩별 날씨 예보는 예보일 뿐이에요. 실제 날씨는 달라질 수 있으니 우산(레인 타이어)도 생각해 두세요.',
 '경기가 진행될수록 노면에 고무가 쌓여 접지력이 조금씩 올라가요. 비가 오면 씻겨 내려가요.',
 '엔진 사용 한도를 넘기면 그리드 순서가 뒤로 밀려요. 부품 내구도와 사용 횟수를 눈여겨보세요.',
 '부품 내구도가 낮으면 차가 느려지거나 고장 날 수 있어요. 교체용 스페어 부품도 챙겨 두세요.',
 '개발실(R&D)에서 연구를 진행하면 차량 성능을 꾸준히 올릴 수 있어요.',
 '스폰서 계약은 수입이 되지만 경기 목표가 따라와요. 조건을 읽고 우리 팀에 맞는 계약을 고르세요.',
 '구단 명성이 높아질수록 혜택이 커져요. 명성 시스템에서 얻는 방법과 등급 혜택을 확인해 보세요.',
 '기록실에서는 트랙·드라이버·구단의 역대 기록을 볼 수 있어요.',
 '트랙 편집기로 나만의 서킷을 만들고, 트랙 도감에서 가져오기·내보내기를 할 수 있어요.',
 '저장 슬롯은 3개예요. 다른 기기로 옮길 때는 JSON으로 내보내고 불러오면 돼요.'];
function hmSand(S,fn){const k={GS,K,WK,TNF,PH,G,R,LAPS,RACES,save,emit:EV.emit,hm:PERF.hm};G=S.G;R=S.R;LAPS=HM_LAPS;save=()=>{};EV.emit=()=>{};PERF.hm=HM_Q;
 try{fn();S.sv=hmGrab()}finally{S.R=R;GS=k.GS;K=k.K;WK=k.WK;TNF=k.TNF;PH=k.PH;G=k.G;R=k.R;LAPS=k.LAPS;RACES=k.RACES;save=k.save;EV.emit=k.emit;PERF.hm=k.hm}}
const hmGrab=()=>({GS,TNF,PH,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,CROWD,CROWD_ATLAS,ro:[RO.key,RO.b,RO.c],rl:[RLN.tr,RLN.off],pc:_pitC,mx:_mx,vn:Object.assign({},VN_C),sun:SUN.k,sh:S3.sh});
function hmPut(v){({GS,TNF,PH,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,CROWD,CROWD_ATLAS}=v);if(CROWD_ATLAS&&!CROWD_ATLAS.width)CROWD_ATLAS=null;
 [RO.key,RO.b,RO.c]=v.ro;[RLN.tr,RLN.off]=v.rl;_pitC=v.pc;_mx=v.mx;for(const k in VN_C)delete VN_C[k];Object.assign(VN_C,v.vn);SUN.k=v.sun;S3.sh=v.sh}
/* 쓰지 않는 장면은 고무 자국·젖은 노면 캔버스를 놓아 준다 (구운 배경만 남긴다) */
function hmSlim(S){const r=S&&S.R;if(!r)return;const M=r.mk;if(M){[M.cv,M.mcv,M.gcv,M.full].forEach(cvFree);r.mk=null}
 if(r.wetArt){[r.wetArt.a,r.wetArt.b,r.wetArt.p].forEach(cvFree);r.wetArt=null}r.tk=null}
function hmDrop(){for(const S of HMC.sc){if(S.R){bgFree(S.R.bg);S.R.bg=null;nightFree(S.R)}hmSlim(S);if(S.sv&&S.sv.CROWD_ATLAS)cvFree(S.sv.CROWD_ATLAS);S.sv=null}HMC.sc=[]}
function hmSize(stg){const d=Math.min(1,devicePixelRatio||1),w=stg.clientWidth||innerWidth,h=stg.clientHeight||innerHeight,W=Math.round(w*d),H=Math.round(h*d),cv=$('#cv');
 if(cv.width!==W||cv.height!==H){for(const id of['cvT','cvR','cv','cvU']){const e=$('#'+id);e.width=W;e.height=H}R.tk=null}
 R.dpr=d;R.fs=Math.min(w/(innerWidth<900?1:1.24)/(BB.w+120),h/(BB.h+120))*d}
const hmNew=track=>({track,wx:pick(HM_WXS),G:null,R:null,sv:null});
/* 장면 만들기 (제너레이터: yield 마다 한 프레임 쉰다). 트랙 → 차량·날씨 → 미리 달리기 → 배경 굽기 → 고무 캔버스 → 한 프레임 */
function* hmBuild(S,stg){const sb=fn=>hmSand(S,fn),{track,wx}=S;
 NU.clear();
 const teams=AI.slice(0,8).map(a=>({name:a[0],color:a[1],car:Math.round(rnd(55,70)),crew:50,drivers:[mkDrv(rnd(60,72)),mkDrv(rnd(58,70))],pts:0}));
 NU.clear();
 S.G={teams,season:1,race:0,races:10,diff:'normal',cal:Array(10).fill(track.id)};
 sb(()=>{ensure();buildTrack(TI(track.id))});yield;
 sb(()=>{LAPS=HM_LAPS;
  const rain=WXL[wx.lv].r,plan=Array(HM_LAPS).fill(rain),air=clim(TK()).a,sun=1-wx.cl;
  G.plan=plan;G.grid=G.teams.flatMap((tm,ti)=>tm.drivers.map((drv,di)=>({team:tm,drv,num:ti*2+di+1,str:0,pl:false,di}))).map(v=>[Math.random(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
  const cars=G.grid.map((c,i)=>raceCar(c,i,plan)),tt=trkTemp(air,sun,rain,wx.cl);
  R={cars,t:0,cd:0,intro:null,speed:1,plan,rain,rt:rain,air,sun,tt,twf:twFactor(tt),tth:[],rubH:[],mmL:[],lv:Array(HM_LAPS).fill(wx.lv),cl:wx.cl,ct:wx.cl,lead:1,gtab:'lap',grOn:false,dnf:[],fin:[],done:false,acc:0,lastMon:0,pl:[],flag:0,scT:0,gb:[1e9,1e9,1e9],gm:0,sig:'',msg:'',msgT:0,rcl:[],
   dec:Array.from({length:Math.min(1200,150*GS*GS)},()=>({x:BB.x-120+Math.random()*(BB.w+240),y:BB.y-120+Math.random()*(BB.h+240),r:rnd(4,12),c:Math.random()<.5?'#527f42':'#4b7a3d'}))};
  R.sel=cars[0];R.cd0=0;
  const raw=[...Array(800)].map((_,i)=>{const s=i*TL/800,a=head(s+12)-head(s-12);return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/24});
  R.cur=raw.map((_,i)=>{let v=0;for(let k=-5;k<=5;k++)v+=raw[(i+k+800)%800];return v/11});
  layersInit()});yield;
 for(let n=0;n<600;){const t0=performance.now();sb(()=>{while(n<600&&performance.now()-t0<8){step(1/30);n++}});yield}
 sb(()=>{layersInit();hmSize(stg);drawTrack(view())});yield;/* 배경 굽기 (가장 무거운 단계) */
 sb(()=>{rubDraw(view())});yield;
 sb(()=>{drawAll()});yield;
 hmSlim(S)}
/* 게임을 처음 켤 때: 로딩 화면을 보여 주며 서킷 HM_N 개를 미리 구워 둔다. 실패해도 게임은 그대로 시작한다 (시작 화면이 필요할 때 하나씩 굽는 예전 방식으로 대체) */
function hmPreload(){return new Promise(res=>{
 try{const pool=hmPool();if(!pool.length||HMC.sc.length)return res();
  const ov=document.createElement('div');ov.id='hmLoad';
  ov.innerHTML='<div class=\"hl-in\"><small>RACING MANAGER</small><h1>게임 로딩 중…</h1><div class=\"hl-bar\"><i></i></div><p class=\"hl-msg\">0%</p><div class=\"hl-tip\"><b>TIP</b><span></span></div></div>';
  const pre=document.createElement('div');pre.id='hmPre';pre.innerHTML='<canvas id="cvT"></canvas><canvas id="cvR"></canvas><canvas id="cv"></canvas><canvas id="cvU"></canvas><canvas id="mm" width="200" height="130"></canvas>';
  document.body.appendChild(ov);document.body.appendChild(pre);
  const picks=hmShuf(pool).slice(0,Math.min(HM_N,pool.length)),total=picks.length,bar=ov.querySelector('.hl-bar i'),msg=ov.querySelector('.hl-msg'),tipEl=ov.querySelector('.hl-tip'),tipTx=tipEl.querySelector('span'),t0=performance.now(),tips=hmShuf(HM_TIPS);
  let ti=0;const showTip=()=>{tipEl.classList.remove('on');setTimeout(()=>{tipTx.textContent=tips[ti++%tips.length];tipEl.classList.add('on')},280)};
  showTip();const tipT=setInterval(showTip,4200);
  let i=0,g=null,S=null,k=0,ended=false;
  const end=()=>{if(ended)return;ended=true;clearInterval(tipT);pre.remove();ov.classList.add('out');setTimeout(()=>ov.remove(),450);res()};
  const tick=()=>{if(ended)return;
   try{
    if(!g){if(i>=total){bar.style.width='100%';msg.textContent='100%';if(performance.now()-t0<3500){requestAnimationFrame(tick);return}end();return}
     S=hmNew(picks[i]);g=hmBuild(S,pre);k=0}
    let r;try{r=g.next()}catch(e){console.warn('장면 준비 실패(건너뜀):',picks[i].n,e);r={done:true,failed:true}}
    k++;{const pc=Math.round((i+Math.min(.98,k/22))/total*100);bar.style.width=pc+'%';msg.textContent=pc+'%'}
    if(r.done){if(!r.failed)HMC.sc.push(S);g=null;S=null;i++}
   }catch(e){console.warn('로딩 중 오류, 그대로 시작합니다:',e);end();return}
   requestAnimationFrame(tick)};
  requestAnimationFrame(tick)
 }catch(e){console.warn(e);res()}})}



function hmBg(){const mark=$('#hmBg');if(!mark)return;const home=document.getElementById('home');if(!home)return;
 const pool=hmPool();if(!pool.length)return;
 /* 편집기 등으로 트랙 목록이 바뀌어 사라진 서킷의 장면은 버린다 */
 HMC.sc=HMC.sc.filter(S=>{const ok=CIRC.includes(S.track);if(!ok){if(S.R)bgFree(S.R.bg);hmSlim(S)}return ok});
 mark.style.visibility='hidden';
 const stage=document.createElement('div');stage.id='hmStage';
 stage.innerHTML='<canvas id="cvT"></canvas><canvas id="cvR"></canvas><canvas id="cv"></canvas><canvas id="cvU"></canvas><canvas id="mm" width="200" height="130"></canvas><div class="hm-wipe on"><div><small>NEXT CIRCUIT</small><b></b><i></i></div></div><div class="hm-dip"></div>';
 mark.after(stage);HMC.stage=stage;
 let cap=document.getElementById('hmCap');if(!cap){cap=document.createElement('div');cap.id='hmCap';home.appendChild(cap)}
 let cur=null,bag=[],cut=0,t=0,last=performance.now(),job=null;
 const sandbox=fn=>hmSand(cur,fn),wipe=stage.querySelector('.hm-wipe'),dip=stage.querySelector('.hm-dip');
 const want=Math.min(HM_N,pool.length);
 /* 다음 장면: 구워 둔 장면이 충분하면 그것들만 돌려 쓴다. 모자라면(미리 굽기 실패·메모리 반환 뒤) 아직 안 구운 서킷을 하나 골라 굽고 캐시에 넣는다 */
 function choose(){let S=null,tr=null;
  if(HMC.sc.length>=want){if(!bag.length)bag=hmShuf(HMC.sc.slice());S=bag.pop();if(S===cur&&bag.length){const o=bag.pop();bag.push(S);S=o}}
  else{const rest=pool.filter(p=>!HMC.sc.some(s=>s.track===p));tr=pick(rest.length?rest:pool);S=HMC.sc.find(s=>s.track===tr)||null}
  wipe.querySelector('b').textContent=(S?S.track:tr).n;return{S,tr}}
 function setCut(){const cam=['all','chase','pack'][cut%3],track=cur.track,wx=cur.wx;
  cut++;t=0;
  sandbox(()=>{const o=order();R.cam=cam!=='all';R.zoom=1;R.cx=R.cy=null;R.zf=(cam==='pack'?2:2.8)*GS;R.sel=o[cam==='pack'?Math.floor(rnd(3,8)):Math.floor(rnd(0,3))]||o[0];R.tk=null});
  const bio=BIOME_MAP[biomeOf(track)]||{n:'',ic:''};
  cap.innerHTML=`<div class="hc-top"><i class="hc-live"></i>LIVE<span>${HM_CAM[cam]}</span></div><b>${E(track.n)}</b><div class="hc-sub"><span>${bio.ic} ${bio.n}</span><span>${E(track.km)}km · ${E(track.t)}코너 · ${track.st?'시가지':'상설'}</span><span>${wx.ic} ${wx.n}</span></div>`;
  cap.classList.remove('in');void cap.offsetWidth;cap.classList.add('in')}
 const stop=()=>{if(cur)hmSlim(cur);cur=null;if(HMC.stage===stage)HMC.stage=null};
 const fail=e=>{console.warn('시작 화면 배경을 그리지 못했습니다:',e);stop();stage.remove();mark.style.visibility=''};
 const draw=dt=>sandbox(()=>{hmSize(stage);let left=dt;while(left>1e-6){const u=Math.min(1/60,left);step(u);left-=u}drawAll()});
 /* 서킷 교체를 여러 프레임에 나눠 처리: 덮기 → (필요하면 굽기) → 장면 끼우기 → 첫 장면 그리기 → 걷기. 구워 둔 장면이면 굽기가 없어 멈춤이 거의 없다 */
 function change(now,covered){const c=choose();if(cur){hmSlim(cur);cur=null}wipe.classList.add('on');cap.classList.remove('in');job={at:now+(covered?60:600),step:0,S:c.S,tr:c.tr}}
 function work(now){if(now<job.at)return;
  if(job.step===0){if(job.S){job.step=3}else{job.S=hmNew(job.tr);job.gen=hmBuild(job.S,stage);job.step=1}}
  else if(job.step===1){const t0=performance.now();let r;do{r=job.gen.next()}while(!r.done&&performance.now()-t0<4);if(r.done){HMC.sc.push(job.S);job.gen=null;job.step=3}}
  else if(job.step===3){const S=job.S;hmPut(S.sv);cur=S;sandbox(()=>{layersInit();hmSize(stage);R.tk=null});job.step=21}
  else if(job.step===21){setCut();job.step=22}
  /* 첫 장면은 한 프레임에 몰아 그리지 않고 배경 → 고무 자국 → 나머지 그리기로 나눈다 */
  else if(job.step===22){sandbox(()=>{hmSize(stage);drawTrack(view())});job.step=23}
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
/* 저사양 기기는 경기 화면이 메모리를 더 필요로 하므로, 경기를 시작할 때 구워 둔 장면을 놓아 준다 (경기 뒤 시작 화면에서는 필요한 만큼 다시 굽는다) */
if(typeof startRace==='function'){const _sr=startRace;startRace=function(){if(PERF.low)hmDrop();return _sr.apply(this,arguments)}}
