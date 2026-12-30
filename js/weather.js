/* ---------- 날씨 · 온도 · 기상 레이더 (Phase 2 ③) ----------
   트랙마다 기후 climate:{air(평균 기온 °C), sun(일사량 0~1), rain(주말에 비가 올 확률 0~1)} 를 가진다 (tracks.json).
   · 건조 지역(rain 낮음)은 비가 거의 안 오고, 다습 지역은 자주 온다. 값은 확률이라 같은 트랙도 주말마다 다르다.
   · 주말마다 '실제 날씨'(G.wx.act 랩별 강우, air, sun)를 뽑고, 예보(G.plan, G.wx.fa, G.wx.fs)는 거기에 오차를 섞는다.
   · 오차는 기상 레이더 시설(내 팀 radar 0~5)이 높을수록 줄어든다.
   · 노면 온도 = 기온 + 22×일사량×(1−.75×강우) − 9×강우 → 타이어 마모에 곱한다 (twFactor). 기준 온도는 기본 트랙 평균에 맞춰 밸런스 유지.
   숫자는 WXC 한 곳에서 조정한다. */
const WXC={
 sunK:22,sunRain:.75,rainDrop:9,          /* 노면 온도식 */
 wearK:.010,wearRef:34,wearLo:.85,wearHi:1.25,  /* 마모 계수 = 1 + K×(노면온도 − 기준), 기본 트랙 평균 노면 온도 ≈ 34 */
 airJit:4,sunJit:.15,                      /* 주말마다 기온 ±4℃, 일사량 ±.15 */
 wet0:.8,wetUp:.05,wetDown:.22,            /* 시작부터 비 = rain×.8, 랩마다 맑음→비 = rain×.05, 비→변화 = .22 (주말 중 비 한 번이라도 ≈ rain+.03) */
 err0:.25,errStep:.04,                     /* 강우 예보 오차(랩별 틀릴 확률) = .25 − .04×레벨 (레벨 5 = 5%) */
 tErr0:4,tErrStep:.7,sErr0:.2,sErrStep:.03,/* 기온 예보 오차 ±(4 − .7×레벨)℃, 일사량 ±(.2 − .03×레벨) */
 radar:{max:5,cost:[50,90,140,200,280]},   /* 레이더 레벨 1~5 구입 비용 */
 lagT:.05,                                 /* 레이스 중 노면 온도가 목표를 따라가는 속도(1/초) */
 cloudK:.4,cloudRef:.35,                   /* 구름 보정: 일사량 × (1 − .4×(구름량 − .35)), 비가 오면(>.15) 적용 안 함 */
 mmMax:25,mmExp:1.6                         /* 강수량 mm/h = 25×(강우세기/.9)^1.6 (폭우 25mm/h) */
};
const WX_DEF={a:22,s:.5,r:.2};
const clim=T=>(T&&T.cl)||WX_DEF;
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
/* 구름량 c(0~1)를 일사량에 반영. 비가 오면 이미 강우항이 있으므로 건너뜀 */
const trkTemp=(air,sun,rain,cl)=>{const f=(cl==null||rain>.15)?1:Math.max(.6,1-WXC.cloudK*(cl-WXC.cloudRef));return air+WXC.sunK*sun*f*(1-WXC.sunRain*rain)-WXC.rainDrop*rain};
const twFactor=tt=>clampN(1+WXC.wearK*((tt==null?WXC.wearRef:tt)-WXC.wearRef),WXC.wearLo,WXC.wearHi);
const radarLv=()=>{try{return Math.max(0,Math.min(WXC.radar.max,(ME().radar)|0))}catch(e){return 0}};
const wxErr=lv=>Math.max(.03,WXC.err0-WXC.errStep*lv);
const radarCost=lv=>WXC.radar.cost[lv]||0;
const climLabel=r=>r<.08?'건조':r<.2?'보통':r<.35?'다습':'우천 많음';
/* ---- 날씨 8단계: 맑음 · 구름 조금 · 흐림 · 이슬비 · 약한 비 · 비 · 강한 비 · 폭우 ----
   r = 기존 강우 세기(0~.9, 타이어 접지·마모 계산에 그대로 쓰임), c = 구름량(0~1).
   세이브에는 r 배열(G.plan, G.wx.act)이 그대로 있고, 단계 번호는 G.wl(예보) · G.wx.al(실제)에 따로 저장. 없으면 r 로 추정 */
const WXL=[
 {n:'맑음',ic:'☀️',r:0,c:.05,col:'#f5d142'},
 {n:'구름 조금',ic:'🌤',r:0,c:.35,col:'#e2c45e'},
 {n:'흐림',ic:'☁️',r:0,c:.85,col:'#98a6b8'},
 {n:'이슬비',ic:'🌦',r:.12,c:.9,col:'#8fc4de'},
 {n:'약한 비',ic:'🌦',r:.25,c:.92,col:'#6fb2e0'},
 {n:'비',ic:'🌧',r:.4,c:.95,col:'#4aa3ff'},
 {n:'강한 비',ic:'🌧',r:.65,c:.97,col:'#2f7fe0'},
 {n:'폭우',ic:'⛈',r:.9,c:1,col:'#7a62ff'}],
 WXN=WXL.length-1,RAINLV=[3,4,5,6,7],RAINLW=[.22,.3,.26,.16,.06];
const RAINST=WXL.map(l=>l.r);
/* 강우 세기 r → 강수량 mm/h (이슬비 ≈1, 약한 비 ≈3, 비 ≈7, 강한 비 ≈15, 폭우 25) */
const wxMM=r=>r<.03?0:WXC.mmMax*Math.pow(Math.min(.9,r)/.9,WXC.mmExp);
const mmFmt=mm=>mm<.05?'0mm/h':(mm<10?mm.toFixed(1):Math.round(mm))+'mm/h';
const mmTx=mm=>(mm<10?mm.toFixed(1):Math.round(mm))+'mm';
/* r(·구름량 c) → 단계 번호. 비가 없으면 구름량(없으면 맑음)으로 구분 */
function lvOf(r,c){if(r<.03){return c==null?0:c<.2?0:c<.6?1:2}let b=3,d=9;for(let i=3;i<=WXN;i++){const e=Math.abs(WXL[i].r-r);if(e<d){d=e;b=i}}return b}
/* 지금 상태(비 세기·구름량)의 이름표: '🌧 강한 비' */
function wxName(r,c){const L=WXL[lvOf(r,c==null?.05:c)];return L.ic+' '+L.n}
const WXN_R=r=>r<.18?3:r<.32?4:r<.52?5:r<.78?6:7;   /* 연속 값(레이스 중 서서히 변함)을 단계로 */
const wxNameLive=(r,c)=>{const L=WXL[r<.03?lvOf(0,c==null?.05:c):WXN_R(r)];return L.ic+' '+L.n};
/* 예보 단계: 새 세이브는 G.wl, 옛 세이브는 G.plan(r)에서 추정 */
const wxLvF=l=>{const i=Math.min((G.plan||[]).length,l)-1;return(G.wl&&G.wl[i]!=null)?G.wl[i]:lvOf((G.plan||[])[i]||0,(G.wx&&G.wx.fs!=null)?(G.wx.fs>.6?.05:G.wx.fs>.4?.35:.85):.05)};
const wxCloudF=l=>WXL[wxLvF(l)].c;
/* 경기 중 예상 강수량 합계(mm): 랩별 mm/h × 랩 시간 */
function wxTotalMM(){const lapH=realLap(TK())/3600;return(G.plan||[]).reduce((a,r)=>a+wxMM(r)*lapH,0)}

/* 한 랩씩 단계가 바뀌는 과정으로 주말 실제 날씨(단계 번호 배열)를 뽑는다
   맑음·구름 조금·흐림 사이를 천천히 오가다가, 흐림에서 비가 시작되기 쉽고, 비가 그치면 대개 흐림으로 돌아온다 */
function wxLevels(n,rr,sun){
 const pw=(a,w)=>{let t=w.reduce((x,y)=>x+y,0)*Math.random();for(let i=0;i<a.length;i++){t-=w[i];if(t<=0)return a[i]}return a[a.length-1]};
 const dryW=[sun,.55,Math.max(.1,1-sun)],UP=[.4,.8,1.8];
 let v=Math.random()<rr*WXC.wet0?pw(RAINLV,RAINLW):pw([0,1,2],dryW);const a=[];
 for(let i=0;i<n;i++){
  if(i){
   if(v<3){if(Math.random()<rr*WXC.wetUp*UP[v])v=pw(RAINLV,RAINLW);else if(Math.random()<.18)v=clampN(v+(Math.random()<.5?-1:1),0,2)}
   else if(Math.random()<WXC.wetDown)v=Math.random()<.55?pw([2,1,0],[.6,.3,.1]):clampN(v+(Math.random()<.5?-1:1),3,WXN);
   else if(Math.random()<.15)v=clampN(v+(Math.random()<.5?-1:1),3,WXN)}
  a.push(v)}
 return a}
/* 새 주말 날씨: 실제(act·al·air·sun) + 예보(plan·wl·fa·fs). G.plan 이 예보(강우 세기), 실제는 G.wx.act */
const lapStretch=(a,n)=>Array.from({length:n},(_,i)=>a[Math.min(a.length-1,Math.floor(i/LAPX))]);
function wxNew(T,n){
 const c=clim(T),lv=radarLv(),e=wxErr(lv),al=lapStretch(wxLevels(Math.ceil(n/LAPX),c.r,c.s),n),/* 날씨 변화 횟수는 랩 수 배율 전과 같게 */act=al.map(i=>WXL[i].r);
 const air=Math.round((c.a+rnd(-WXC.airJit,WXC.airJit))*10)/10,sun=clampN(Math.round((c.s+rnd(-WXC.sunJit,WXC.sunJit))*100)/100,.1,1);
 /* 예보 오차: 확률 e 로 한 단계(가끔 두 단계) 어긋남 */
 const wl=lapStretch(al.filter((v,i)=>i%LAPX==0).map(v=>Math.random()<e?clampN(v+(Math.random()<.5?-1:1)*(Math.random()<.25?2:1),0,WXN):v),n),plan=wl.map(i=>WXL[i].r);
 const te=WXC.tErr0-WXC.tErrStep*lv,se=WXC.sErr0-WXC.sErrStep*lv;
 G.plan=plan;G.wl=wl;G.rain0=plan[0];
 G.wx={air,sun,fa:Math.round((air+rnd(-te,te))*10)/10,fs:clampN(Math.round((sun+rnd(-se,se))*100)/100,.1,1),act,al,lv,e:Math.round(e*100),te:Math.round(te*10)/10}}
/* 예보 기준 랩별 노면 온도 (G.wx 가 없는 옛 세이브는 트랙 평균 기후로 대신) */
function wxFore(l){
 const w=G.wx,c=clim(TK()),plan=G.plan||[];
 return trkTemp(w?w.fa:c.a,w?w.fs:c.s,plan[Math.min(plan.length,l)-1]||0,wxCloudF(l))}
const wxForeAvg=()=>{const n=(G.plan||[]).length||1;let s=0;for(let l=1;l<=n;l++)s+=wxFore(l);return s/n};
function wxInfo(){const w=G.wx,c=clim(TK());return{air:w?w.fa:c.a,sun:w?w.fs:c.s,lv:w?w.lv:radarLv(),e:w?w.e:Math.round(wxErr(0)*100),te:w?w.te:WXC.tErr0}}

/* 레이스 시작: 실제 날씨를 R 에 넣는다 */
function wxRace(plan0){
 const w=G.wx,c=clim(TK()),plan=(w&&w.act&&w.act.length?w.act.slice():plan0),sun=w?w.sun:c.s,cs=sun>.6?.05:sun>.4?.35:.85;
 const lv=(w&&w.al&&w.al.length==plan.length)?w.al.slice():plan.map(r=>lvOf(r,cs));
 return{plan,lv,air:w?w.air:c.a,sun}}

/* ---- 기상 레이더 구입 ---- */
function buyRadar(){const m=ME(),lv=radarLv(),c=radarCost(lv);if(lv>=WXC.radar.max||m.money<c)return;m.money-=c;m.radar=lv+1;save();facView()}
function radarCardHTML(){
 const m=ME(),lv=radarLv(),mx=WXC.radar.max,c=radarCost(lv),can=lv<mx&&m.money>=c;
 const row=i=>`<tr class="${i==lv?'me':''}"><td>Lv ${i}<td>강우 예보 틀릴 확률 ${Math.round(wxErr(i)*100)}%<td>기온 ±${(WXC.tErr0-WXC.tErrStep*i).toFixed(1)}℃<td class="mut">${i?(radarCost(i-1))+'💰':'기본'}</tr>`;
 return`<div class="card"><h3>📡 시설 · 기상 레이더 <span class="mut">Lv ${lv}/${mx}</span></h3><p class="mut">레이더를 업그레이드할수록 레이스 주말의 강우·기온 예보가 정확해집니다. 비가 잦은 서킷(스파, 세팡, 싱가포르 등)에서 타이어·전략 판단에 큰 도움이 됩니다.</p>
 <div class="pr"><b>레이더</b><span class="bar"><i style="width:${lv/mx*100}%;background:#6fd3ff"></i></span><span>Lv ${lv}</span><span style="flex:1"></span><button ${can?'':'disabled'} onclick="buyRadar()">${lv>=mx?'최대 레벨':'Lv '+(lv+1)+' 업그레이드 · '+c+'💰'}</button></div>
   <p class="mut" style="font-size:12px">라이벌 팀 레이더 · ${G.teams.filter(t=>!t.me).map(t=>E(t.name)+' Lv '+aiRadar(t)).join(' · ')}</p>
 <table class="rt rt2" style="margin-top:6px"><tr><th>레벨<th>강우 예보 오차<th>기온 예보 오차<th>비용</tr>${Array.from({length:mx+1},(_,i)=>row(i)).join('')}</table></div>`}
