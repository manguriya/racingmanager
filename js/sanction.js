/* ---------- 스튜어드 판정 · 페널티 이행 · 황색기/VSC · 트랙 리미트 · 벌점 ----------
   값은 core.js 의 RULES, 구간·확률 조정은 아래 STW.
   c.dts = 미이행 드라이브 스루·스톱 앤 고 [{k:'DT'|'SG', why, left}] (left = 남은 이행 기회, 그린 상태 랩만 센다) */
const STW={vscT:14,vscSp:.5,yZone:320,ySp:.55,yBad:.012,jump:.006,line:.005,speed:.004,unsafe:.02,touch:.25,call:520};
const SANC={DT:'드라이브 스루',SG:'10초 스톱 앤 고'};
const neutral=()=>R.flag>=2;
/* SC 또는 VSC 발령. pSC·pVSC = 각각의 확률. SC 가 VSC 를 덮어쓴다 */
function rcCaution(by,why,pSC,pVSC){if(R.flag==2)return false;const r=Math.random();
 if(r<pSC){R.flag=2;R.scT=30;rEv('race:sc',null,{on:true,why,by,t:30});return true}
 if(r<pSC+pVSC&&R.flag!=3){R.flag=3;R.vscT=STW.vscT+rnd(0,6);rEv('race:sc',null,{on:true,vsc:true,why,by},'가상 세이프티카(VSC) · 전 차량 감속, 추월 금지',5)}
 return false}
/* 재출발: 각 차는 다음에 결승선을 지날 때까지 추월 금지 */
function rcRestart(){for(const c of R.cars)if(!c.dnf&&!c.fin&&c.d>0)c.holdK=Math.floor(c.d/TL)}
function vscStep(dt){if(R.flag==3&&(incBusy()||debBusy()))R.vscT=Math.max(R.vscT,2);/* 사고 차량이 치워질 때까지 해제 보류 */if(R.flag==3&&(R.vscT-=dt)<=0){R.flag=0;R.greenAt=R.t;rcRestart();rEv('race:sc',null,{on:false,vsc:true},'VSC 해제 · 결승선 통과 후 추월 가능',5)}}

/* SC·VSC 중 자동 절약: 내 차의 주행 모드는 '절약', 에너지 모드는 '충전'으로 바꿨다가 해제되면 원래 값으로 되돌린다.
   원래 값은 c.nuSv 에 보관. 중립 중에 피트 월에서 직접 바꾸면 pwCmd 가 c.nuSv 도 함께 고쳐 해제 후 그 값으로 돌아간다 */
function nuStep(){const on=R.flag>=2&&!R.done;for(const c of R.pl){
  if(on&&!c.nuSv&&!c.dnf&&!c.fin){c.nuSv={mode:c.mode,em:c.em};c.mode='save';c.em='off';
   if(typeof pwLog=='function')pwLog('피트 월 → '+c.code,(R.flag==3?'VSC':'세이프티카')+'예요. 타이어 아끼고 배터리 충전 모드로 가자.')}
  else if(!on&&c.nuSv){c.mode=c.nuSv.mode;c.em=c.nuSv.em;c.nuSv=null;
   if(!c.dnf&&!c.fin&&typeof pwLog=='function')pwLog('피트 월 → '+c.code,'상황 해제. 원래 주행·에너지 모드로 돌아가자.')}}}

/* ---- 드라이브 스루 · 스톱 앤 고 ---- */
function rcSanction(c,k,why,pp){if(c.dnf)return;
 const lap=Math.min(LAPS,c.lap),late=k=='DT'?RULES.dt.late:RULES.sg.late,e={l:lap,c,why,s:0,k,pp:pp||0};R.rcl.push(e);
 if(c.fin||LAPS-c.lap+1<=RULES.dt.laps){/* 막판·완주 후: 최종 기록에 합산 */
  if(c.fin)c.pen+=late;else c.penF=(c.penF||0)+late;
  e.s=late;e.k=null;e.why=why+' ('+SANC[k]+' → 막판 합산)';
  rEv('race:penalty',c,{why,s:late,lap},'#'+c.num+' '+c.code+' +'+late+'초 (막판 '+SANC[k]+' 대체) · '+why,7);return}
 (c.dts||(c.dts=[])).push({k,why,left:RULES.dt.laps});
 rEv('race:penalty',c,{why,s:0,k,lap},'#'+c.num+' '+c.code+' '+SANC[k]+' · '+why+' ('+RULES.dt.laps+'랩 이내 이행)',8)}
function rcDSQ(c){c.dnf=true;c.dsq=true;c.v=0;c.dts=[];R.dnf.push(c);R.rcl.push({l:Math.min(LAPS,c.lap),c,why:'페널티 미이행',s:0,k:'DSQ'});
 rEv('race:dnf',c,{why:'dsq',lap:c.lap},'#'+c.num+' '+c.code+' 흑기 · 실격 (페널티 미이행)',9)}
/* 매 프레임(트랙 위 차량): 피트 입구 전에 콜 → 입구 구간에서 남은 기회를 센다. 실격이면 true */
function sancStep(c){const s=c.dts&&c.dts[0];if(!s||c.fin)return false;
 const P=pitG(),ah=(((P.a-c.d)%TL)+TL)%TL,k=Math.round((c.d+ah)/TL);
 if(neutral()){if(c.forced){c.pit=false;c.forced=false}return false}/* SC·VSC 중에는 이행 불가 */
 if(ah<STW.call&&c.callK!==k&&k>0&&k<endL(c)){c.callK=k;/* AI 는 바로, 내 차는 마지막 기회에 한 번 자동 콜 */
  if(!c.pit&&(!c.pl||(s.left<=1&&!s.called))){s.called=true;c.pit=true;c.forced=true;c.pitKeep=false;
   if(c.pl)rEv('race:pit',c,{kind:'call'},'#'+c.num+' '+c.code+' 마지막 기회: '+SANC[s.k]+' 이행 콜 (취소하면 실격)',8)}}
 const j=Math.round(c.d/TL),rel=c.d-j*TL;
 if(j>0&&j<endL(c)&&rel>=P.a-54/GS&&rel<P.a+90/GS&&c.dtK!==j){c.dtK=j;
  if(!c.pit&&--s.left<=0){rcDSQ(c);return true}}
 return false}
/* 피트에 들어서는 순간: 이번 방문이 페널티 이행인지 정하고, 진입 반칙을 판정 */
function sancEnter(c){c.serve=!neutral()&&c.dts&&c.dts.length?c.dts[0]:null;if(c.serve)c.pitKeep=!c.forced&&!c.pl;c.forced=false;
 const q=c.pitQ||(c.pitQ=[]);
 if(Math.random()<STW.line*cmpX(c,1.5,1))q.push(['pen',RULES.pitLine.s,'피트 진입선 침범']);
 if(Math.random()<STW.speed*cmpX(c,1.5,1))q.push(['DT',0,'피트 레인 과속',0])}
/* 박스에서 일을 시작할 때: 조기 접촉(시간 페널티 대기 중 미캐닉이 손댐) */
function sancBox(c){if(c.pw>0&&c.pitErr&&Math.random()<STW.touch)c.pitQ.push(['pen',RULES.touch.s,'페널티 대기 중 미캐닉 조기 접촉'])}
/* 피트를 나선 뒤: 이행 처리 + 피트에서 생긴 반칙 통보 (이번 방문에서는 이행할 수 없다) */
function sancExit(c){if(c.serve){c.dts.shift();c.served=(c.served||0)+1;rEv('race:pit',c,{kind:'served'},'#'+c.num+' '+c.code+' '+SANC[c.serve.k]+' 이행 완료',6);c.serve=null;
  c.pit=!!c.pitKeep;c.pitKeep=false}
 for(const[k,s,why]of c.pitQ||[])k=='pen'?rcEv(c,why,s):rcSanction(c,k,why);c.pitQ=[]}
/* 출발 반칙 (점프 스타트) — 경기마다 한 번 */
function jumpStep(){if(R.jsDone||R.t<1.5)return;R.jsDone=true;
 for(const c of R.cars)if(Math.random()<STW.jump*cmpX(c,1.6,1))rcSanction(c,'DT','점프 스타트',0)}

/* ---- 황색기 · 재출발 추월 금지 ----  반환: 속도 상한(px/s, 없으면 Infinity). c.noPass = 이번 프레임 추월 금지 */
function flagLimit(c,near){let cap=Infinity;c.noPass=false;
 if(c.holdK!=null){if(Math.floor(c.d/TL)>c.holdK)c.holdK=null;else c.noPass=true}
 const inY=!neutral()&&c.d>0&&R.cars.some(a=>{if(a===c||a.ps||!incHot(a))return false;const g=((a.d-c.d)%TL+TL)%TL;return g<STW.yZone});
 if(inY){if(!c.yIn){c.yIn=true;c.yBad=Math.random()<STW.yBad*cmpX(c,1.5,1)*(c.drv.tr=='공격형'?1.8:c.drv.tr=='안정형'?.4:1);
    if(c.yBad)rcSanction(c,'DT','황색기 구간 감속 미흡',RULES.lp.yellow)}
  if(!c.yBad){cap=BASE*STW.ySp;c.noPass=true}}
 else c.yIn=false;
 if(R.flag==3)cap=Math.min(cap,BASE*STW.vscSp);
 if(c.noPass&&near&&!near.yld&&!(near.stopT>0)&&!near.ps&&near.d-c.d<32)cap=Math.min(cap,Math.max(near.v*.99,BASE*.3));
 return cap}

/* ---- 트랙 리미트 · 얻은 이득 ---- */
/* 트랙 리미트 판정선: 흰 선 바깥 끝(38) + 안쪽 바퀴의 안쪽 가장자리(차 중심에서 4.2) = 네 바퀴가 모두 선 밖.
   aim = 숏컷 시도 때 향하는 목표 오프셋(연석 바깥 끝 46.5 너머). 선 위에 걸친 바퀴는 위반이 아니다 */
const TLIM={line:38,wheel:4.2,aim:50};
const limitCross=c=>Math.abs(c.off)>=TLIM.line+TLIM.wheel&&!c.inPit&&!c.wp;
function limitCut(c){
 if(c.sqT>0){rcEv(c,'트랙 이탈 — 밀려남·충돌 회피로 면제',0);return}
 c.cut++;
 if(c.cut>RULES.cut.free)rcEv(c,'트랙 리미트 '+c.cut+'회',RULES.cut.s);
 else if(c.cut==RULES.cut.free)rcEv(c,'트랙 리미트 '+c.cut+'/'+RULES.cut.free+' · 흑백기 (최종 경고)',0);
 else rcEv(c,'트랙 리미트 경고 '+c.cut+'/'+RULES.cut.free,0);
 const who=R.cars.filter(a=>a!==c&&!a.dnf&&!a.ps&&!a.fin&&!(a.stopT>0)&&a.d>c.d&&a.d-c.d<30);
 if(who.length)c.adv={t:R.t+2.2,who}}
function advStep(c){
 const g=c.gb;
 if(g){if(g.a.dnf||g.a.ps||g.a.d>c.d+6)c.gb=null;
  else if(R.t>g.t){c.gb=null;rcEv(c,'트랙 이탈로 얻은 순위를 돌려주지 않음',RULES.adv.s)}
  else c.sm*=.8}
 const x=c.adv;if(!x||R.t<x.t)return;c.adv=null;if(neutral())return;
 const a=x.who.find(a=>!a.dnf&&!a.ps&&c.d>a.d+4);if(!a)return;
 const p=.8+.15*(cmpOf(c.drv)-50)/50-(c.drv.tr=='공격형'?.2:0);
 if(Math.random()<p){c.gb={a,t:R.t+5};c.passT=0;rEv('race:msg',c,{kind:'giveback'},'#'+c.num+' '+c.code+' 트랙 밖 추월 → #'+a.num+' '+a.code+' 에게 순위 반환',5)}
 else rcEv(c,'트랙 이탈로 추월 (이득 유지)',RULES.adv.s)}

/* ---- 벌점: 최근 1시즌 분량의 경기에서 누적 RULES.lp.max 점 → 다음 1경기 출전 정지 ---- */
const raceNo=()=>((G.season||1)-1)*RACES+G.race;
const lpSum=d=>(d.lp||[]).filter(x=>x.n>raceNo()-RACES).reduce((a,x)=>a+x.p,0);
function lpApply(){const n=raceNo();for(const e of R.rcl){const d=e.c.drv;if(!e.pp||d.reserve)continue;
  d.lp=(d.lp||[]).filter(x=>x.n>n-RACES);d.lp.push({n,p:e.pp});
  if(d.lp.reduce((a,x)=>a+x.p,0)>=RULES.lp.max){d.ban=n+1;d.lp=[];rEv('race:msg',e.c,{kind:'ban'},d.name+' 벌점 '+RULES.lp.max+'점 · 다음 경기 출전 정지',10)}}}
/* 그리드 구성 시: 출전 정지 선수는 대체 선수가 맨 뒤에서 출발 */
function banGrid(g){const out=[],back=[];for(const c of g){if(c.drv.ban===raceNo()){const d=c.drv;back.push({...c,drv:{...d,name:'리저브 '+tShort(c.team)+' '+(c.di+1),code:undefined,pace:Math.max(25,d.pace-8),pts:0,lp:[],ban:undefined,reserve:true},banned:d.name})}else out.push(c)}
 return out.concat(back)}

/* ---- 연습·예선: 트랙 리미트 위반 랩은 삭제되고 다른 랩 기록이 남는다 ---- */
function qLimit(d,push,t){const p=.05*(push=='att'?1.8:push=='safe'?.4:1)*(d.tr=='공격형'?1.5:d.tr=='안정형'?.6:1)*(1.5-(d.cor??50)/100);
 if(Math.random()>=p)return{t,tl:0};
 const two=Math.random()<.15;/* 다음 랩까지 연속 삭제 */
 return{t:t+(two?rnd(.9,1.8):rnd(.2,.8)),tl:two?2:1}}
const tlMark=n=>n?'⛔ 트랙 리미트 랩 삭제'+(n>1?' (2랩 연속)':''):'';
