/* Phase 3 ① 부품 내구도 (me.parts[차량][부품] 0~100, 상수는 PRT) */
const PRT={list:{eng:['엔진',9,.35],gbx:['기어박스',8,.25],chs:['섀시',6,.25],bat:['배터리',7,.2],fw:['프론트 윙',5,.12],rw:['리어 윙',4,.14],fl:['플로어',5,.12],cool:['냉각',5,.1]},slow:60,slowK:.001,fail:25,failK:.12,push:1.35,
 hz:.0003,hzW:.0012,repT:9,repTo:60,dmg:[6,14],lmp:.85,hnd:.94,
 swapT:4,buyK:1.6,mkK:.9,mkN:2,mkMax:4,
 cs:[.3,.035,.3,2.5]};/* 부품 값 배율 = 기본 + (차량 수준−50)×증가, 최저~최고. 차량이 좋아질수록 부품도 비싸짐 (econ-sim 재검증 2026-12-11) */
/* S2-3 냉각: 엔진·배터리 마모 × coolF. 냉각 cool 이 팀 종합 t.car 보다 높으면 고온(노면 34℃ 초과) 레이스에서 마모↓, 낮으면 ↑.
   효과 = 1 − k × (cool − car) × 열(0~1, = (노면온도−34)÷hot 을 0~1 로 자름) → 34℃ 이하·cool=car 이면 정확히 1(기존과 동일). 범위 lo~hi.
   on=false 면 항상 1(끄는 스위치). S2-4 에서 개발실 냉각 항목이 생겨 true 로 켰다 — AI 는 aiCool(js/rd.js)로 팀 종합보다 조금 높게 개발한다(쉬움은 안 함).
   조정값: COOL (tools/cool-table.js 로 효과표 확인) */
const COOL={on:true,k:.0075,hot:30,lo:.8,hi:1.25};
const coolF=(t,tt)=>{if(!COOL.on)return 1;const r=t.rd;if(!r||r.cool==null)return 1;
 const h=Math.min(1,Math.max(0,((tt||(typeof R!=='undefined'&&R&&R.tt)||34)-34)/COOL.hot)),d=r.cool-(t.car==null?r.cool:t.car);return Math.max(COOL.lo,Math.min(COOL.hi,1-COOL.k*d*h))};
const partScale=(car=ME().car)=>{const c=PRT.cs,v=c[0]+((car||50)-50)*c[1];return Math.max(c[2],Math.min(c[3],v))};
/* 스태프 전문성: 50=배율 1.0, 100=0.8, 0=1.2 (파워유닛 엔지니어=엔진·배터리, 섀시 엔지니어=섀시·기어박스) */
const PSPEC={eng:'pu',bat:'pu',gbx:'ch',chs:'ch',fw:'ch',rw:'ch',fl:'ch',cool:'pu'},specF=v=>1.2-.004*(v??50),partRate=(t,n,tt)=>PRT.list[n][1]*specF(t.st[PSPEC[n]])*(n=='eng'||n=='bat'?engWear(t)*coolF(t,tt):1)*durK(t,n);
/* 엔진 공급 계약 · 사용 횟수 제한 (me.sup, me.engN[드라이버] 이번 시즌 쓴 엔진 수, me.engPen[드라이버] 다음 경기 그리드 후퇴) */
/* 공급사(가상 회사): n 회사 이름 · t 성향 · m 엠블럼 · c 색 · p 출력(R&D 환산) · w 엔진·배터리 마모 배수 · fee 경기당 비용. std·wk·dur 키는 옛 세이브 호환용 */
const ENGS={
 std:{n:'유니온 파워트레인',t:'표준 공급',m:'UP',c:'#8a96ad',p:0,w:1,fee:0,d:'누구에게나 공급하는 무난한 기본 엔진'},
 wk:{n:'벨로체 모토리',t:'워크스 고성능',m:'VM',c:'#e5484d',p:8,w:1.15,fee:40,d:'출력을 끌어올린 대신 빨리 닳아요'},
 dur:{n:'노르트베르크',t:'내구 중시',m:'NB',c:'#3b82f6',p:-4,w:.8,fee:15,d:'힘은 조금 부족해도 오래 버텨요'},
 hay:{n:'하야테 기연',t:'균형형',m:'HY',c:'#3fbf6a',p:4,w:1,fee:28,d:'마모 부담 없이 출력을 올려요'},
 alb:{n:'알비온 엔지니어링',t:'가성비 튜닝',m:'AE',c:'#f0932b',p:3,w:1.1,fee:18,d:'저렴하게 출력을 보강해요'},
 zen:{n:'제니스 다이내믹스',t:'프리미엄',m:'ZD',c:'#a66cff',p:10,w:1.05,fee:65,d:'가장 강력하지만 가장 비싸요'},
 eco:{n:'볼타 일렉트릭',t:'초내구',m:'VE',c:'#22c3c9',p:-2,w:.7,fee:30,d:'부품 교체를 줄이고 싶은 팀에게'}};
const ENGLIM={n:3,pen:5};
/* 엔진 계약 기간 (2026-12-11): 1시즌 정가 · 2시즌 경기당 15% 할인. 기간 안에 다른 계약으로 바꾸면 해지금 = 경기당 비용 × 남은 경기 × 0.5
   세이브: me.supT(계약 마지막 시즌) · me.supK(비용 배수) — cv7 그대로, 옛 세이브는 '이번 시즌까지' 로 봄 */
const ENGC={k:{1:1,2:.85},brk:.5};
const engSup=()=>{const m=ME();if(!ENGS[m.sup])return'std';if(m.sup!='std'&&m.supT==null)m.supT=G.season;return m.sup};
const engFee=()=>{const m=ME(),k=engSup();return Math.round(ENGS[k].fee*(k=='std'?1:(m.supK||1)))};
const engLeft=()=>{const m=ME();return engSup()=='std'?0:Math.max(0,(m.supT-G.season)*RACES+RACES-G.race)};
const engBreak=()=>Math.round(engFee()*engLeft()*ENGC.brk);
const engPow=t=>t.me?ENGS[ENGS[t.sup]?t.sup:'std'].p+focMod(t).pow:0,engWear=t=>t.me?ENGS[ENGS[t.sup]?t.sup:'std'].w:1;
/* 파워 유닛 시즌 할당: 엔진(ICE·터보·배기) ENGLIM.n, 배터리(ES·MGU-K·CE) 그보다 1 적게. 첫 초과 pen×2(기본 10칸), 이후 pen(5칸). 새 시즌마다 초기화(me.engS = 세고 있는 시즌) */
const puLim=n=>n=='bat'?Math.max(1,ENGLIM.n-1):ENGLIM.n;
const engN=()=>{const m=ME();if(m.engS!==G.season){if(m.engS!=null||!G.race){m.engN=[1,1];m.batN=[1,1];m.engPen=[0,0]}m.engS=G.season}m.engN||=[1,1];m.batN||=[1,1];m.engPen||=[0,0];return m.engN};
const engPenalty=di=>{engN();return ME().engPen[di]||0};
function puUse(n,i){if(n!='eng'&&n!='bat')return;const m=ME();engN();const a=n=='eng'?m.engN:m.batN,o=++a[i]-puLim(n);if(o>0)m.engPen[i]+=ENGLIM.pen*(o==1?2:1)}
const puOver=(n,i)=>{if(n!='eng'&&n!='bat')return false;engN();return(n=='eng'?ME().engN:ME().batN)[i]>=puLim(n)};
function engSet(k,y){if(!ENGS[k]||dbgRacing())return;const m=ME(),cur=engSup();y=k=='std'?0:(ENGC.k[y]?+y:1);
 if(k==cur&&k=='std')return;if(k==cur){m.supT=Math.max(m.supT,G.season+y-1);m.supK=ENGC.k[y];save();viewParts();return}/* 같은 계약은 연장(해지금 없음) */
 const brk=cur!='std'&&engLeft()>0?engBreak():0;
 if(brk){if(m.money<brk){alert('해지금 '+brk+'💰이 부족해요');return}if(!confirm(ENGS[cur].n+' 계약 해지금 '+brk+'💰을 내고 '+ENGS[k].n+(y?' ('+y+'시즌)':'')+'으로 바꿀까요?'))return;m.money-=brk}
 m.sup=k;m.supX=null;if(k=='std'){delete m.supT;delete m.supK}else{m.supT=G.season+y-1;m.supK=ENGC.k[y]}save();viewParts()}
const PNK={eng:'엔진',gbx:'기어박스',chs:'섀시',bat:'배터리',fw:'프론트 윙',rw:'리어 윙',fl:'플로어',cool:'냉각'};
/* 옛 세이브·새 팀: 없는 부품 칸은 새 것(100)으로 채움 */
const fullP=p=>{for(const n in PRT.list)p[n]??=100;return p},zeroP=()=>Object.fromEntries(Object.keys(PRT.list).map(n=>[n,0]));
const parts=i=>{const m=ME();m.parts||=[0,1].map(()=>({eng:100,gbx:100,chs:100,bat:100}));return fullP(m.parts[i])};
/* S2-5: AI 팀도 같은 내구도(team.parts[차량]). AI 는 경기 시작 때 AISVC 기준 아래 부품을 새 것으로 교체(비용·PU 페널티 없음) */
const AISVC={base:35,k:.4,iq:[-15,0,10]};/* 교체 기준 = base + 메카닉×k + 난이도 보정(쉬움·보통·어려움) */
const aiSvcTh=t=>AISVC.base+(t.st.mech??50)*AISVC.k+AISVC.iq[Math.max(0,Math.min(2,AIQ()))];
const carParts=c=>c.pl?parts(c.di):fullP((c.team.parts||=[0,1].map(()=>({})))[c.di||0]);
const partMin=c=>Math.min(...Object.values(c.pv||carParts(c)));
const partPerf=c=>(c.dmgK||1)*wingK(c)*(1-Math.max(0,PRT.slow-partMin(c))*PRT.slowK)*(c.fl&&c.fl.gbx?PRT.lmp:1)*(c.fl&&c.fl.chs?PRT.hnd:1)*['fw','rw','fl'].reduce((a,n)=>a*(c.fl&&c.fl[n]?PRT.hnd:1),1)*(c.fl&&c.fl.cool?.92:1);
const partRisk=c=>1+Math.max(0,PRT.fail-partMin(c))*PRT.failK;
/* 공격 주행으로 달린 시간만큼 더 닳는다 */
/* Phase 3 ② 레이스 중 실시간 내구도: 지금 값(c.pv) = 시작값(c.pS) − 마모(partK) + 보정(c.pA: 사고 파손 −, 피트 수리 +). 끝날 때 정산(partFinish)도 같은 식.
   60 미만 성능 저하 → 25 미만 부품별 고장(c.fl): 엔진=블로우(리타이어) · 기어박스=속도 제한 · 섀시=핸들링 저하 · 배터리=오버테이크·충전 불가.
   기어박스·섀시·배터리 고장은 피트에서 수리(+PRT.repT 초, 내구도 PRT.repTo 로 복구) */
function partLive(c){const p=carParts(c);if(!c.pl&&!c.pS&&c.team.svc==null){/* 옛 세이브 첫 경기만 무료 교체 */const th=aiSvcTh(c.team);for(const n in PRT.list)if(!(p[n]>=th))p[n]=100}c.pS||={...p};c.pA||=zeroP();c.pv||={};
 const k=partK(c,Math.min(1,Math.max(0,c.d/TL/LAPS)));for(const n in PRT.list)c.pv[n]=Math.max(0,Math.min(100,c.pS[n]-partRate(c.team,n)*k+c.pA[n]))}
const partMsg=(c,t)=>c.pl&&rEv('race:msg',c,{kind:'part'},'#'+c.num+' '+c.code+' '+t,6);
function partFail(c,n){
 if(n=='eng'){c.pA.eng-=100;if(!incStart(c,'engine')){c.dnf=true;c.v=0;R.dnf.push(c);rEv('race:dnf',c,{why:'engine',lap:c.lap},'#'+c.num+' '+c.code+' 엔진 블로우! 리타이어',6)}return}
 c.fl||={};c.fl[n]=1;
 if(n=='bat'){c.bat=0;partMsg(c,'배터리 고장 — 오버테이크·충전 불가. 피트 수리 필요')}
 else if(n=='gbx')partMsg(c,'기어박스 고장 — 속도 제한. 피트 수리 필요');
 else if(n!='chs')partMsg(c,PNK[n]+' 고장 — 성능 저하. 피트 수리 필요');
  else partMsg(c,'섀시 손상 — 핸들링 저하. 피트 수리 필요')}
/* 마모 리타이어(내 팀·AI 공통): 초당 확률 = hzW × (가장 닳은 부품의 손상 비율)² × 메카닉 × 전문 스태프. 내구도 slow(60) 이상이면 0 */
function partWearOut(c,dt){const n=Object.keys(PRT.list).reduce((a,b)=>c.pv[b]<c.pv[a]?b:a),d=Math.max(0,PRT.slow-c.pv[n])/PRT.slow;
 if(Math.random()>=dt*PRT.hzW*d*d*(1.3-c.team.st.mech*.006)*specF(c.team.st[PSPEC[n]]))return;
 if(n=='eng')return partFail(c,n);
 if(!incStart(c,'mech')){c.dnf=true;c.v=0;R.dnf.push(c);rEv('race:dnf',c,{why:'mech',lap:c.lap},'#'+c.num+' '+c.code+' '+PNK[n]+' 고장! 리타이어',6);rcCaution(c.code,'dnf',0,.6)}}
/* 사고 파손: 스핀·접촉이면 섀시 손상 */
function partDmg(c,why,a,b){if(c.dnf||!c.pA)return;const d=Math.round(rnd(a??PRT.dmg[0],b??PRT.dmg[1])*specF(c.team.st.ch));c.pA.chs-=d;if(c.pl&&Math.random()<.5){const k=Math.random()<.75?'fw':'rw';c.wb||={};if(c.wb[k]!==1){c.wb[k]=1;partMsg(c,WSP[k][0]+' 파손 — 피트에서 교체 필요')}}
 partMsg(c,why+'로 섀시 손상 −'+d+'%')}
/* 스페어 재고(구단 공용): ME().spare 부품별 개수, ME().build 제작 대기열. 구매=즉시·비쌈, 제작=저렴·PRT.mkN 경기 */
const spares=()=>{const m=ME();m.spare||={eng:0,gbx:0,chs:0,bat:0};m.build||=[];m.spare.fw??=1;m.spare.rw??=1;m.spare.fl??=0;m.spare.cool??=0;return m.spare};
/* 윙 스페어(2026-12-21): 접촉 사고로 윙이 부러지면(c.wb) 피트에서 스페어로 교체, 없으면 임시 수리(손실 절반). [이름, -, 값 비율] */
const WSP={fw:['프론트 윙',0,.12],rw:['리어 윙',0,.14]},WDM={fw:.02,rw:.015,temp:.5,t:6,tt:4};
const wingK=c=>c.wb?Object.entries(c.wb).reduce((a,[k,v])=>a*(1-WDM[k]*v),1):1;
const wingPit=c=>c.pl&&c.wb?Object.entries(c.wb).reduce((a,[k,v])=>a+(spares()[k]>0?WDM.t:v==1?WDM.tt:0),0):0;
const spBuyCost=n=>Math.ceil(100*(PRT.list[n]||WSP[n])[2]*PRT.buyK*partScale()),spMkCost=n=>Math.ceil(100*(PRT.list[n]||WSP[n])[2]*PRT.mkK*partScale());
function spBuy(n){const m=ME(),c=spBuyCost(n);spares();if(m.money<c)return;m.money-=c;m.spare[n]++;save();viewParts()}
function spMake(n){const m=ME(),c=spMkCost(n);spares();if(m.money<c||m.build.length>=PRT.mkMax)return;m.money-=c;m.build.push({n,left:PRT.mkN});save();viewParts()}
function spTick(){const m=ME();spares();m.build.forEach(b=>b.left--);m.build.filter(b=>b.left<=0).forEach(b=>m.spare[b.n]++);m.build=m.build.filter(b=>b.left>0)}
/* 피트에서 스페어 교체: 고장 났거나 60 미만인 부품에 스페어가 있으면 갈아 끼움(+PRT.swapT 초/개) */
const partSwaps=c=>{const sp=spares();return c.pl&&c.pv?Object.keys(PRT.list).filter(n=>sp[n]>0&&((c.fl&&c.fl[n])||c.pv[n]<(puOver(n,c.di)?PRT.fail:PRT.slow))/* 할당을 다 쓴 PU 는 위험 수준일 때만 자동 교체(페널티 방지) */):[]};
const partPitExtra=c=>(partPitRaw(c)+wingPit(c))*specF(c.team.st.mech)*(typeof facRepK=='function'?facRepK():1),partPitRaw=c=>{const sw=partSwaps(c),fl=c.fl?Object.keys(c.fl).filter(n=>!sw.includes(n)).length:0;return(fl?PRT.repT:0)+sw.length*PRT.swapT};
function partRepair(c){if(!c.pv)return;const sp=c.pl?spares():{},out=[];
 for(const k in c.wb||{}){if(sp[k]>0){sp[k]--;delete c.wb[k];c.pA[k]+=100-c.pv[k];c.pv[k]=100;if(c.fl)delete c.fl[k];out.push('스페어 '+WSP[k][0])}else if(c.wb[k]==1){c.wb[k]=WDM.temp;out.push(WSP[k][0]+' 임시 수리')}}
 for(const n of partSwaps(c)){sp[n]--;puUse(n,c.di);c.pA[n]+=100-c.pv[n];c.pv[n]=100;if(c.fl)delete c.fl[n];out.push('스페어 '+PNK[n])}
 const ns=c.fl?Object.keys(c.fl):[];for(const n of ns){c.pA[n]+=Math.max(0,PRT.repTo-c.pv[n]);out.push('수리 '+PNK[n])}
 c.fl=null;if(out.length)partMsg(c,'피트 작업 완료 ('+out.join(' · ')+')')}
/* 내 팀·AI 모두 (R.pl 만 돌리면 AI 는 교체·고장 없이 정산 마모만 쌓인다) */
function partStep(dt){for(const c of R.cars)if(!c.fin&&!c.dnf){c.tAll=(c.tAll||0)+dt;if(c.mode=='push')c.tPush=(c.tPush||0)+dt;
 if(c.d>0&&!R.done){partLive(c);const m=partMin(c),w=c.pw2||0;
  if(m<PRT.fail&&w<2){c.pw2=2;partMsg(c,'부품 내구도 위험 — 고장 확률 급증. 피트 점검 권장')}else if(m<PRT.slow&&w<1){c.pw2=1;partMsg(c,'부품 마모 — 성능 저하 구간')}
  if(c.ps==0)for(const n in PRT.list){const v=c.pv[n];if(v<PRT.fail&&!(c.fl&&c.fl[n])&&Math.random()<dt*EVK*PRT.hz*(1+(PRT.fail-v)*PRT.failK)*(1.3-c.team.st.mech*.006)*specF(c.team.st[PSPEC[n]])){partFail(c,n);if(c.dnf)break}}
   if(c.ps==0&&!c.dnf)partWearOut(c,dt)}}}
/* 마모 배율 k: 달린 비율(done 0~1) × 공격 주행 비중 × 고온 × 메카닉. 결과 정산(partFinish)과 레이스 중 예측(predict.js partForecast)이 같은 식을 쓴다.
   tt = 노면 온도(기본: 지금 R.tt). 부품별 마모량 = PRT.list[부품][1] × k */
const partK=(c,done,tt)=>done*(1+(PRT.push-1)*(c.tPush||0)/(c.tAll||1))*(1+Math.max(0,(tt||R.tt||34)-34)*.01)*(1.3-c.team.st.mech*.006);
/* AI 부품 예산·PU 한도: 경기 뒤 정비. 수입 inc(쉬움·보통·어려움) × 차량 수준 배율, 모자라면 닳은 채로 다음 경기.
   team.svc 예산 · team.puN[차량] 시즌 사용 수 · team.puPen[차량] 다음 그리드 후퇴 */
const AIPART={inc:[20,24,28],start:60,cap:150};
const aiPuSeason=t=>{if(t.puS!==G.season){t.puS=G.season;t.puN=[{eng:1,bat:1},{eng:1,bat:1}];t.puPen=[0,0]}};
const gridPen=c=>c.pl?engPenalty(c.di):(c.team.puS===G.season&&c.team.puPen[c.di||0])||0;
function aiService(t){aiPuSeason(t);const sc=partScale(t.car),th=aiSvcTh(t);t.svc=Math.min(AIPART.cap,(t.svc??AIPART.start)+AIPART.inc[Math.max(0,Math.min(2,AIQ()))]*sc);
 for(const di of [0,1]){const p=fullP((t.parts||=[{},{}])[di]),used=t.puN[di];
  for(const n of Object.keys(PRT.list).filter(n=>p[n]<th).sort((a,b)=>p[a]-p[b])){const pu=n=='eng'||n=='bat';if(pu&&used[n]>=puLim(n)&&p[n]>=PRT.fail)continue;
   const cost=Math.ceil((100-p[n])*PRT.list[n][2]*sc);if(cost>t.svc)continue;t.svc-=cost;p[n]=100;
   if(pu){const o=++used[n]-puLim(n);if(o>0)t.puPen[di]+=ENGLIM.pen*(o==1?2:1)}}}}
function partFinish(){const w=G.wk;if(!R||!w||w.partDone)return;w.partDone=true;
 for(const c of R.cars){const p=carParts(c),done=Math.min(1,Math.max(0,c.d/TL/LAPS)),
  k=partK(c,done),A=c.pA||{};
  for(const n in p)p[n]=Math.max(0,Math.min(100,p[n]-partRate(c.team,n)*k+(A[n]||0)));
  if(c.dnf)p.chs=Math.max(0,p.chs-10)}
 spTick();for(const c of R.cars)if(c.pn){const a=c.pl?ME().engPen:c.team.puPen,i=c.di||0;if(a)a[i]=Math.max(0,(a[i]||0)-c.pn)}
  G.teams.forEach(t=>{if(!t.me)aiService(t)});save()}
EV.on('race:finish',partFinish,0,'부품 내구도');
const partCost=(i,n)=>Math.ceil((100-parts(i)[n])*PRT.list[n][2]*engCost()*partScale());
function partNew(i,n){parts(i)[n]=100;puUse(n,i)}
function partFix(i,n){const m=ME(),sp=spares(),c=partCost(i,n);if(!c)return;
 if(sp[n]>0)sp[n]--;else{if(m.money<c)return;m.money-=c}

 partNew(i,n);save();if(typeof NS!='undefined'&&NS.tab=='car'&&NS.sub=='parts')viewParts();else fpView()}
function partFixAll(i){const m=ME(),sp=spares();for(const n in PRT.list){const c=partCost(i,n);if(!c)continue;if(sp[n]>0){sp[n]--;partNew(i,n)}else if(m.money>=c){m.money-=c;partNew(i,n)}}save();viewParts()}
function partsCard(){const L=Object.entries(PRT.list);return`<div class="parts"><b>부품 내구도</b> <span class="mut">${PRT.slow} 미만 성능 저하 · ${PRT.fail} 미만 고장 급증</span><table class="ptb"><tr><th>드라이버${L.map(([n,[kr]])=>`<th>${kr}`).join('')}</tr>${ME().drivers.map((d,i)=>`<tr><td>${d.name}<small class="mut">엔진 ${engN()[i]}/${puLim('eng')} · 배터리 ${ME().batN[i]}/${puLim('bat')}</small>${L.map(([n])=>{const v=Math.floor(parts(i)[n]),cost=partCost(i,n),c=v<PRT.fail?'#e5604d':v<PRT.slow?'#f5d142':'#4cc38a';
 return`<td><b>${v}%</b><i><i style="width:${v}%;background:${c}"></i></i>${cost?`<button ${ME().money<cost&&!spares()[n]?'disabled':''} onclick="partFix(${i},'${n}')">${spares()[n]?'스페어 교체':'교체 '+cost}</button>`:''}`}).join('')}</tr>`).join('')}</table></div>`}

/* 차량 > 부품 탭: 드라이버별 4개 부품의 내구도·상태·교체 비용 */
const PEFF={eng:'엔진 블로우 → 즉시 리타이어',gbx:'기어박스 고장 → 속도 제한 (피트 수리)',chs:'섀시 손상 → 핸들링 저하 (피트 수리)',bat:'배터리 고장 → 오버테이크·충전 불가 (피트 수리)',fw:'프론트 윙 고장 → 핸들링 저하 (피트 수리)',rw:'리어 윙 고장 → 핸들링 저하 (피트 수리)',fl:'플로어 고장 → 핸들링 저하 (피트 수리)',cool:'냉각 고장 → 출력 저하 (피트 수리)'};
const PDESC={eng:'내연기관 + 전기모터',gbx:'변속기',chs:'차체·서스펜션 (스핀·접촉으로 손상)',bat:'에너지 저장·오버테이크 출력',fw:'앞쪽 다운포스',rw:'뒤쪽 다운포스',fl:'차량 바닥 공력',cool:'라디에이터·냉각 계통'};
/* UI-5 ④ 부품 화면 (화면만, 계산·세이브 변화 없음): 상태 요약 · 엔진 계약 · 드라이버별 부품 타일 2×2 · 스페어 표 + 차량 숙련도 */
const PST=v=>v<PRT.fail?{n:'위험',c:'#e5604d'}:v<PRT.slow?{n:'성능 저하',c:'#f5d142'}:{n:'정상',c:'#4cc38a'};
const PICON={eng:'⚙️',gbx:'🔩',chs:'🏎️',bat:'🔋'};
const pchip=(t,c)=>`<span class="pchip" style="--sc:${c}">${t}</span>`;
const pdBar=(v,after)=>`<span class="pdb" title="${PRT.fail} 미만 고장 위험 · ${PRT.slow} 미만 성능 저하 · 빗금 = 한 경기 예상 마모"><i class="pdv" style="width:${v}%;background:${PST(v).c}"></i><i class="pdx" style="left:${after}%;width:${Math.max(0,v-after)}%"></i><u style="left:${PRT.fail}%"></u><u style="left:${PRT.slow}%"></u></span>`;
/* 차량 1·2에 탈 드라이버 바꾸기: 부품·엔진 횟수·숙련도·레이스 엔지니어는 차량(칸)에 남고 드라이버만 맞바뀜 */
function carAssign(i,k){const m=ME();if(k==i||!m.drivers[k]||(typeof R!='undefined'&&R&&R.run))return;[m.drivers[i],m.drivers[k]]=[m.drivers[k],m.drivers[i]];save();viewParts()}
function viewParts(){ensure();const m=ME(),sp=spares(),mk=1.3-m.st.mech*.006,keys=Object.keys(PRT.list),spTot=keys.reduce((a,n)=>a+sp[n],0);
 const stat=(l,v,s)=>`<div class="pst"><span class="mut">${l}</span><b>${v}</b><span class="mut">${s||''}</span></div>`;
 const tile=(i,n)=>{const kr=PRT.list[n][0],p=parts(i),v=Math.floor(p[n]),s=PST(v),cost=partCost(i,n),est=Math.round(partRate(m,n,34)*mk),after=Math.max(0,v-est),sa=PST(after);
  return`<div class="ptl" style="--sc:${s.c}"><div class="pth"><b>${kr}</b>${pchip(s.n,s.c)}</div>
  ${partArt(n,'part-art')}<div class="ptv"><b style="color:${s.c}">${v}</b><small>%</small><span class="mut">한 경기 −${est}% → <b style="color:${sa.c}">${after}%</b></span></div>${pdBar(v,after)}
  <div class="pd">${PDESC[n]}</div><div class="pd pw">⚠ ${PEFF[n]}</div>
  <button class="pbtn" ${!cost||(m.money<cost&&!sp[n])?'disabled':''} onclick="partFix(${i},'${n}')">${cost?(sp[n]?'스페어 교체':'교체 '+cost+'💰'):'새 부품'}</button></div>`};
 const drv=(d,i)=>{const p=parts(i),mn=Math.floor(Math.min(...keys.map(n=>p[n]))),s=PST(mn),tot=keys.reduce((a,n)=>a+(sp[n]>0?0:partCost(i,n)),0),any=keys.some(n=>partCost(i,n)>0);
  return`<div class="card pdc"><div class="pdh"><h2>차량 ${i+1}</h2><label class="pdd">드라이버 <select onchange="carAssign(${i},+this.value)">${m.drivers.map((x,k)=>`<option value="${k}" ${k==i?'selected':''}>${E(x.name)}</option>`).join('')}</select></label>${pchip('가장 낮은 부품 '+mn+'% · '+s.n,s.c)}<span class="pperf">내구도 반영 성능 <b>${(100-Math.max(0,PRT.slow-mn)*PRT.slowK*100).toFixed(1)}%</b></span><span style="flex:1"></span><button ${!any?'disabled':''} onclick="partFixAll(${i})">모두 교체${tot?' · '+tot+'💰':''}</button></div><div class="ptg">${keys.map(n=>tile(i,n)).join('')}</div></div>`};
 const spRows=keys.map(n=>{const q=m.build.filter(b=>b.n==n),k=PRT.list[n][0];return`<div class="spi ${sp[n]?'has':''}"><div class="spic">${partArt(n,'wpic')}<em>×${sp[n]}</em></div><b>${k} 스페어</b><span class="spst">${sp[n]?'보유 중':'재고 없음'}</span><button ${m.money<spBuyCost(n)?'disabled':''} onclick="spBuy('${n}')" title="즉시 입고">구매 ${spBuyCost(n)}💰</button><button ${m.money<spMkCost(n)||m.build.length>=PRT.mkMax?'disabled':''} onclick="spMake('${n}')" title="${PRT.mkN}경기 뒤 입고">제작 ${spMkCost(n)}💰 · ${PRT.mkN}경기</button><span class="spmk">${q.length?'🔨 '+q.map(b=>b.left+'경기 남음').join(', '):''}</span></div>`}).join('');
 $('#app').innerHTML=`<div class="top"><h1>부품</h1><div>💰 <b>${Math.round(m.money)}</b> · 종합 ${m.car}</div></div>
 <div class="card"><h3>부품 내구도 <span class="mut" style="font-weight:400">레이스가 끝나면 마모량만큼 줄어들고, 교체하면 100%로 돌아옵니다</span></h3>
  <div class="pd" style="margin:2px 0 8px">❄️ 냉각 <b>${m.rd.cool??'-'}</b> <span class="mut">(팀 종합 ${m.car})</span> · 고온 레이스(노면 50℃) 엔진·배터리 마모 <b>×${coolF(m,50).toFixed(2)}</b> <span class="mut">— 냉각이 팀 종합보다 높으면 줄고 낮으면 늘어요. 차량 개발에서 올릴 수 있어요</span></div><div class="pleg">${pchip('정상 '+PRT.slow+'+',PST(100).c)}${pchip('성능 저하 '+PRT.fail+'~'+(PRT.slow-1),PST(PRT.slow-1).c)}${pchip('위험 '+PRT.fail+' 미만',PST(0).c)}<span class="mut">막대의 빗금은 한 경기 예상 마모(보통 주행·보통 노면 온도 기준 · 공격 주행·고온이면 더 닳음)</span></div>
  <div class="pstats">${stat('메카닉 '+m.st.mech,'마모 ×'+mk.toFixed(2),'높을수록 덜 닳음')}${stat('부품 값','×'+partScale().toFixed(2),'차량 수준 '+m.car)}${stat('스페어 재고',spTot+'개','피트에서 자동 교체')}${stat('제작 대기열',m.build.length+'/'+PRT.mkMax,PRT.mkN+'경기 소요')}</div></div>
 ${engCardHTML()}
 <div class="pdw">${m.drivers.map(drv).join('')}</div>
 <div class="pbot"><div class="card"><h3>스페어 부품 <span class="mut" style="font-weight:400">구단 공용 재고</span></h3><div class="spinv">${spRows}</div>
  <p class="mut" style="font-size:12px">피트인할 때 ${PRT.slow} 미만이거나 고장 난 부품을 자동으로 갈아 끼웁니다(개당 +${PRT.swapT}초, 고장 수리는 +${PRT.repT}초). 엔진 스페어는 피트에서 갈 수 있지만 이미 터진 엔진(리타이어)은 살릴 수 없고, 스페어는 주말 정비(교체 버튼)에도 먼저 쓰입니다.</p></div>
  ${typeof famCardHTML=='function'?famCardHTML():''}</div>`;
 injectNav('car','parts')}

function engCardHTML(){const m=ME(),en=engN(),cur=engSup(),left=engLeft();
 const card=k=>{const e=ENGS[k],on=k==cur,fee=y=>Math.round(e.fee*(ENGC.k[y]||1));
  const btn=(y,tx)=>`<button class="${on&&(!y||(m.supK||1)==ENGC.k[y])?'on':''}" onclick="engSet('${k}',${y})">${tx}</button>`;
  return`<div class="esup${on?' on':''}" style="--sc:${e.c}"><div class="esh"><i>${e.m}</i><span><b>${e.n}</b><small>${e.t}${on?' · ✓ 계약 중':''}</small></span></div><p>${e.d}</p>
  <dl><dt>출력</dt><dd style="color:${e.p>0?'#4cc38a':e.p<0?'#ff7a6e':'inherit'}">${e.p>0?'+':''}${e.p}</dd><dt>마모</dt><dd style="color:${e.w<1?'#4cc38a':e.w>1?'#ff7a6e':'inherit'}">×${e.w}</dd><dt>경기당</dt><dd>${e.fee?e.fee+'💰':'무료'}</dd></dl>
  <div class="esb">${k=='std'?btn(0,'표준 공급 선택'):btn(1,'1시즌 '+fee(1)+'💰')+btn(2,'2시즌 '+fee(2)+'💰')}</div></div>`};
 const pips=i=>{const n=en[i];return Array.from({length:Math.max(ENGLIM.n,n)},(_,k)=>`<i class="${k>=ENGLIM.n?'x':k<n?'on':''}"></i>`).join('')};
 return`<div class="card"><h3>엔진 공급 계약 · 사용 횟수 <span class="mut" style="font-weight:400">시즌당 드라이버별 ${ENGLIM.n}기까지 · 초과 1기마다 다음 경기 그리드 −${ENGLIM.pen}</span></h3>
 <div class="engw"><div class="engc">${cur=='std'?'현재 <b>표준 공급</b><span class="mut">기간 없음 · 무료</span>':`현재 <b>${ENGS[cur].n}</b><span class="mut">시즌 ${m.supT}까지 (남은 ${left}경기) · 경기당 ${engFee()}💰<br>지금 바꾸면 해지금 <b>${engBreak()}💰</b></span>`}${m.supX?`<span style="color:#f5d142;font-size:12px">지난 계약(${E(m.supX)})이 끝나 표준으로 돌아왔어요</span>`:''}</div>
 ${m.drivers.map((d,i)=>`<div class="engu"><span>차량 ${i+1} <span class="mut">${E(d.name)}</span></span><span class="pips">${pips(i)}</span><b style="color:${en[i]>ENGLIM.n?'#e5604d':en[i]==ENGLIM.n?'#f5d142':'inherit'}">${en[i]}/${ENGLIM.n}</b>${(m.engPen[i]||0)?`<span style="color:#e5604d;font-size:12px">그리드 −${m.engPen[i]}</span>`:''}</div>`).join('')}</div>
 <div class="engg">${Object.keys(ENGS).map(card).join('')}</div>
 <p class="mut" style="font-size:12px;margin:6px 0 0">엔진을 새것으로 바꿀 때(교체·스페어)마다 1기씩 늘어요. 계약은 레이스 중에는 바꿀 수 없고, 기간 중 다른 계약으로 바꾸면 남은 경기 비용의 ${ENGC.brk*100}%를 해지금으로 내요. 기간이 끝나면 표준 공급으로 돌아가요.</p></div>`}
/* 새 시즌: 엔진 사용 횟수·후퇴 초기화 */
{const _ns=nextSeason;nextSeason=function(){_ns.apply(this,arguments);try{const m=ME();m.engN=[1,1];m.engPen=[0,0];if(m.sup&&m.sup!='std'&&m.supT!=null&&G.season>m.supT){m.supX=ENGS[m.sup]?ENGS[m.sup].n:m.sup;m.sup='std';delete m.supT;delete m.supK}}catch(e){}}}

/* 부품 그림(SVG): C=팀 색, 나머지는 카본·금속색 */
const PART_ART={
fw:C=>`<path d="M52 14Q60 6 68 14L71 40H49Z" fill="${C}"/><path d="M8 34Q35 44 49 36M112 34Q85 44 71 36" stroke="${C}" stroke-width="5" fill="none"/><path d="M8 42Q35 52 52 44H68Q85 52 112 42" stroke="#aeb8c8" stroke-width="5" fill="none"/><path d="M8 50Q60 60 112 50" stroke="#6b7488" stroke-width="5" fill="none"/><path d="M4 24L12 28V55H4ZM116 24L108 28V55H116Z" fill="${C}"/>`,
rw:C=>`<path d="M16 6H27L30 52H19ZM104 6H93L90 52H101Z" fill="${C}"/><path d="M27 10Q60 16 93 10V20Q60 27 27 20Z" fill="#aeb8c8"/><path d="M28 24Q60 32 92 24V31Q60 40 28 31Z" fill="${C}"/><path d="M52 33H57V54H52ZM63 33H68V54H63Z" fill="#6b7488"/><path d="M30 47H90V51H30Z" fill="#6b7488"/>`,
fl:C=>`<path d="M10 24L34 20L44 6H88L96 18L112 22V38L96 42L88 54H44L34 40L10 36Z" fill="#3a4256" stroke="#aeb8c8" stroke-width="2"/><path d="M46 14L84 20M46 46L84 40M46 22L80 25M46 38L80 35" stroke="${C}" stroke-width="3"/><path d="M12 27H108V33H12Z" fill="#6b7488"/>`,
eng:C=>`<path d="M36 24H84V50H36Z" fill="#6b7488"/><path d="M36 24L44 8L58 14L52 24ZM84 24L76 8L62 14L68 24Z" fill="${C}"/><path d="M36 30Q14 30 12 52M36 38Q22 38 22 52M84 30Q106 30 108 52M84 38Q98 38 98 52" stroke="#c98a4b" stroke-width="4" fill="none"/><circle cx="60" cy="38" r="9" fill="#2a3142" stroke="#aeb8c8" stroke-width="3"/>`,
gbx:C=>`<path d="M14 18H76L104 26V38L76 50H14Z" fill="#3a4256" stroke="#aeb8c8" stroke-width="2"/><circle cx="36" cy="34" r="12" fill="none" stroke="${C}" stroke-width="5" stroke-dasharray="5 3"/><circle cx="62" cy="34" r="8" fill="none" stroke="#aeb8c8" stroke-width="4" stroke-dasharray="4 2"/><path d="M104 29H116V35H104Z" fill="#6b7488"/>`,
chs:C=>`<path d="M6 42L42 34L56 24H92L112 34V48H26Z" fill="${C}"/><path d="M54 25Q68 4 86 25M70 11V25" stroke="#aeb8c8" stroke-width="4" fill="none"/><ellipse cx="72" cy="27" rx="14" ry="4" fill="#1c2233"/><path d="M26 50H112" stroke="#6b7488" stroke-width="4"/>`,
bat:C=>`<rect x="20" y="14" width="80" height="40" rx="5" fill="#3a4256" stroke="#aeb8c8" stroke-width="2"/><path d="M32 7H44V14H32ZM76 7H88V14H76Z" fill="#aeb8c8"/><path d="M28 22H38V46H28ZM82 22H92V46H82ZM42 22H48V46H42ZM72 22H78V46H72Z" fill="#6b7488"/><path d="M63 18L51 37H60L56 51L70 30H61Z" fill="${C}"/>`,
aero:C=>`<path d="M14 46L40 40L56 30H82L98 36L108 28V46Z" fill="${C}"/><circle cx="34" cy="48" r="8" fill="#6b7488"/><circle cx="90" cy="48" r="8" fill="#6b7488"/><path d="M4 30Q30 30 52 18T116 16M4 18Q30 18 50 7T116 5" stroke="#aeb8c8" stroke-width="2.5" fill="none"/>`,
cool:C=>`<rect x="26" y="6" width="68" height="48" rx="4" fill="#3a4256" stroke="#aeb8c8" stroke-width="2"/><path d="M33 10V50M41 10V50M79 10V50M87 10V50" stroke="#6b7488" stroke-width="3"/><circle cx="60" cy="30" r="15" fill="#1c2233"/><path d="M60 30Q58 14 70 20ZM60 30Q76 32 68 43ZM60 30Q46 42 46 27Z" fill="${C}"/>`};
const partArt=(k,cls)=>{let C='#ff8a3d';try{C=ME().color||C}catch(e){}return`<svg class="${cls}" viewBox="0 0 120 60" role="img" aria-label="${k}">${(PART_ART[k]||PART_ART.chs)(C)}</svg>`};
const wingPic=partArt;
/* 부품 생산실: 윙 스페어를 다른 스페어와 같은 칸에 넣고, 스페어 카드를 맨 위로 올린다 */
{const vp=viewParts;viewParts=function(){vp.apply(this,arguments);const inv=document.querySelector('#app .spinv'),top=document.querySelector('#app .card');if(!inv||!top)return;const m=ME(),sp=spares();
 inv.insertAdjacentHTML('beforeend',Object.entries(WSP).map(([k,[n]])=>{const q=m.build.filter(b=>b.n==k);return`<div class="spi ${sp[k]?'has':''}"><div class="spic">${wingPic(k,'wpic')}<em>×${sp[k]}</em></div><b>${n} 스페어</b><span class="spnum">파손 −${WDM[k]*100}% · 임시 수리 −${WDM[k]*WDM.temp*100}% · 교체 ${WDM.t}초</span><span class="spst">${sp[k]?'보유 중':'재고 없음'}</span><button ${m.money<spBuyCost(k)?'disabled':''} onclick="spBuy('${k}')">구매 ${spBuyCost(k)}💰</button><button ${m.money<spMkCost(k)||m.build.length>=PRT.mkMax?'disabled':''} onclick="spMake('${k}')">제작 ${spMkCost(k)}💰 · ${PRT.mkN}경기</button><span class="spmk">${q.length?'🔨 '+q.map(b=>b.left+'경기 남음').join(', '):''}</span></div>`}).join(''));
 const card=inv.closest('.card');if(card!==top)top.before(card)}}

/* 장착 슬롯·인벤토리: 내구도 부품은 차량별(중고 me.inv + 새 스페어), 설계 버전(me.spec)은 두 차 공용 */
const SLOT={i:0,k:'eng'},SLOTK=['eng','gbx','chs','bat','fw','rw','fl','cool','aero'];
const slotNm=k=>(PART[k]||WPART[k]||PRT.list[k]||[k])[0];
function specSync(m){m.pspec||={};m.pinv||=[];for(const k of SLOTK){const v=m.rd[k];if(v==null||(k=='aero'&&m.rd.fw!=null))continue;const L=m.pspec[k]=(m.pspec[k]||[]).map(x=>typeof x=='number'?{v:x,f:{}}:x),f=(m.foc&&m.foc[k])||{};if(!L.some(x=>x.v==v&&focKey(x.f)==focKey(f)))L.push({v,f:{...f}})}}
const focKey=f=>Object.entries(f||{}).filter(e=>e[1]&&e[0][0]!='_').sort().join();
const slotBusy=(m,k)=>m.proj.some(q=>q.p==k||(q.p=='aero'&&AERO3.includes(k)));
const slotRacing=()=>typeof R!='undefined'&&R&&R.run;
/* 새 부품으로 갈 때 떼어낸 중고는 버리지 않고 보관 (종류별 4개, 낮은 것부터 버림) */
function invKeep(m,n,v){v=Math.floor(v);if(v<=0||v>100)return;m.pinv||=[];m.pinv.push({n,v});const L=m.pinv.filter(x=>x.n==n).sort((a,b)=>b.v-a.v);L.slice(4).forEach(x=>m.pinv.splice(m.pinv.indexOf(x),1))}
{const pn=partNew;partNew=function(i,n){const v=parts(i)[n];pn(i,n);invKeep(ME(),n,v)}}
function slotUsed(j){const m=ME(),x=m.pinv[j];if(!x||slotRacing())return;const p=parts(SLOT.i),old=p[x.n];m.pinv.splice(j,1);if(typeof famDrop=='function')famDrop(SLOT.i,x.n);p[x.n]=x.v;invKeep(m,x.n,old);save();rdView()}
function slotNew(){const n=SLOT.k,sp=spares();if(!(sp[n]>0)||slotRacing()||parts(SLOT.i)[n]>=100)return;sp[n]--;partNew(SLOT.i,n);save();rdView()}
function slotSpec(n){const m=ME(),k=SLOT.k,x=(m.pspec[k]||[])[n];if(slotRacing()||slotBusy(m,k)||!x)return;m.rd[k]=x.v;(m.foc||={})[k]={...x.f};rdDerive(m);sync(m);save();rdView()}
function slotPick(k,i){if(k)SLOT.k=k;if(i!=null)SLOT.i=i;rdView()}
/* 장착 슬롯 (차량 1·2 따로): 위에서 본 차량 그림 위, 부품이 실제로 달리는 자리에 슬롯을 놓는다. 슬롯을 누르면 아래에 그 차량·부품의 인벤토리가 열림.
   SVP[부품] = [쪽, 슬롯 칸 중심 y, 차량 위 점 x, y] (SVG 좌표 300×430, 차량 중심 x=150, 앞쪽이 위) */
const SVP={aero:['L',45,150,40],fw:['L',45,150,40],chs:['L',135,150,135],bat:['L',225,150,215],gbx:['L',340,150,342],fl:['R',100,184,190],cool:['R',215,180,235],eng:['R',305,150,292],rw:['R',400,150,398]};
const slotWear=v=>v>60?'#4cc38a':v>30?'#ffb43a':'#e5604d';
/* 가로형(넓은 화면): 차량을 옆에서 눕혀(앞이 왼쪽) 위·아래 두 줄에 슬롯을 놓음 → 세로 길이 절반 이하. HP[부품] = [위/아래, 슬롯 중심 x, 차량 위 점 x, y] (SVG 780×200) */
const HP={aero:['T',53,74,115],fw:['T',53,74,115],chs:['T',157,150,115],bat:['T',261,214,115],cool:['T',367,240,91],fl:['B',53,194,142],eng:['B',157,276,115],gbx:['B',261,316,115],rw:['B',367,360,115]};
// 차량 드라이버 선택: 팀의 두 드라이버를 맞바꿈 (부품·내구도는 차량에 남음). 경기 주말 중에는 잠금
const seatBusy=()=>!!(G.wk&&G.wk.race===G.race);
const seatSel=i=>{const d=ME().drivers;return`<select class="svc-dr" aria-label="차량 ${i+1} 드라이버" ${seatBusy()?'disabled title="경기 주말 중에는 바꿀 수 없어요"':''} onchange="seatPick(${i},+this.value)">${d.map((x,k)=>x?`<option value="${k}" ${k==i?'selected':''}>${E(x.name)}</option>`:'').join('')}</select>`};
function seatPick(i,k){const d=ME().drivers;if(seatBusy()||k==i||!d[i]||!d[k])return;[d[i],d[k]]=[d[k],d[i]];save();rdView()}
function slotCar(i,keys){const m=ME(),C='#a9b0bd',P=parts(i);
 const info=k=>{const dur=k in PRT.list,d=dur?Math.floor(P[k]):null,pf=m.rd[k],bv=dur?d:pf;return{dur,d,pf,bv,col:dur?slotWear(d):rateCol(pf),on:SLOT.i==i&&SLOT.k==k,nm:slotNm(k)}};
 // 아이템 칸: 아이콘 틀 + 이름 + 수치 + 게이지 (높이 68)
 const item=(k,x,y,w,I)=>`<rect x="${x}" y="${y}" width="${w}" height="68" rx="8"/><rect x="${x+5}" y="${y+4}" width="${w-10}" height="32" rx="6" style="fill:#202a44;stroke:${I.col};stroke-opacity:.75"/>${partArt(k,'sv-ic').replace('<svg ',`<svg x="${x+w/2-30}" y="${y+5}" width="60" height="30" `)}<text x="${x+w/2}" y="${y+48}" text-anchor="middle" class="sv-n">${I.nm}</text><text x="${x+w/2}" y="${y+59}" text-anchor="middle" class="sv-s">${I.pf!=null?'성능 '+I.pf:''}${I.dur?(I.pf!=null?' · ':'')+I.d+'%':''}</text><rect x="${x+7}" y="${y+62}" width="${w-14}" height="3" rx="1.5" class="sv-bt"/><rect x="${x+7}" y="${y+62}" width="${Math.max(2,(w-14)*I.bv/100)}" height="3" rx="1.5" fill="${I.col}"/>`;
 const chip=(k,I,x,y,w,line,dx,dy)=>`<path d="${line}" class="sv-l"/><circle cx="${dx}" cy="${dy}" r="4.5" class="sv-d ${I.on?'on':''}"/><g class="sv-c ${I.on?'on':''}" onclick="slotPick('${k}',${i})" role="button" tabindex="0">${item(k,x,y,w,I)}</g>`;
 const chipW=k=>{const[rw,cx,dx,dy0]=HP[k],dy=dy0+18,w=100,x=cx-w/2,y=rw=='T'?2:196,ey=rw=='T'?70:196;
  return chip(k,info(k),x,y,w,`M${cx} ${ey}V${rw=='T'?ey+5:ey-5}L${dx} ${dy}`,dx,dy)};
 const chipT=k=>{const[sd,cy,dx,dy]=SVP[k],x=sd=='L'?4:212,w=84,ex=sd=='L'?x+w:x;
  return chip(k,info(k),x,cy-34,w,`M${ex} ${cy}H${sd=='L'?ex+6:ex-6}L${dx} ${dy}`,dx,dy)};
 const carT=`<g class="sv-car"><rect x="98" y="16" width="104" height="13" rx="3" fill="#aeb8c8"/><rect x="95" y="12" width="6" height="22" rx="2" fill="#8d96a8"/><rect x="199" y="12" width="6" height="22" rx="2" fill="#8d96a8"/>
 <path d="M144 29H156L160 104H140Z" fill="#8d96a8"/><path d="M118 85H142M158 85H182M122 318H142M158 318H178" stroke="#6b7488" stroke-width="3"/>
 <rect x="96" y="64" width="22" height="40" rx="6" fill="#161b29" stroke="#3a4a70"/><rect x="182" y="64" width="22" height="40" rx="6" fill="#161b29" stroke="#3a4a70"/>
 <rect x="90" y="296" width="30" height="58" rx="7" fill="#161b29" stroke="#3a4a70"/><rect x="180" y="296" width="30" height="58" rx="7" fill="#161b29" stroke="#3a4a70"/>
 <path d="M142 98C136 146 118 168 112 198L116 268C122 300 138 326 142 374H158C162 326 178 300 184 268L188 198C182 168 164 146 158 98Z" fill="#8d96a8" stroke="rgba(0,0,0,.35)"/>
 <path d="M122 200H178M120 238H180" stroke="rgba(0,0,0,.22)" stroke-width="2"/><rect x="143" y="262" width="14" height="96" rx="5" fill="rgba(0,0,0,.35)"/><rect x="141" y="196" width="18" height="26" rx="4" fill="rgba(255,255,255,.18)"/>
 <ellipse cx="150" cy="135" rx="10" ry="18" fill="#10141f" stroke="#aeb8c8" stroke-width="1.5"/><circle cx="150" cy="132" r="5" fill="#8d96a8"/>
 <path d="M150 374V392" stroke="#6b7488" stroke-width="4"/><rect x="104" y="390" width="92" height="14" rx="3" fill="#aeb8c8"/><rect x="101" y="386" width="6" height="22" rx="2" fill="#8d96a8"/><rect x="193" y="386" width="6" height="22" rx="2" fill="#8d96a8"/></g>`;
 const carW=carT.replace('class="sv-car"','class="sv-car" transform="translate(42 253) scale(.8) rotate(-90)"');
 return`<div class="svc"><div class="svc-h"><b>차량 ${i+1}</b>${seatSel(i)}</div><svg viewBox="0 0 420 266" class="svc-s svc-w" role="img" aria-label="차량 ${i+1} 장착 슬롯">${carW}${keys.map(chipW).join('')}</svg><svg viewBox="0 0 300 440" class="svc-s svc-t" role="img" aria-label="차량 ${i+1} 장착 슬롯">${carT}${keys.map(chipT).join('')}</svg></div>`}
function slotDetail(){const m=ME(),sp=spares(),i=SLOT.i,k=SLOT.k,dur=k in PRT.list;
 const cell=(head,body,btn,on)=>`<div class="inv-c ${on?'on':''}">${partArt(k,'inv-a')}<b>${head}</b><span>${body}</span>${btn}</div>`;
 const b=(label,fn,off)=>`<button ${off?'disabled':''} onclick="${fn}">${label}</button>`,now=b('장착 중','',true);
 let h='';
 if(dur){const v=Math.floor(parts(i)[k]);h+=`<div><h4>차량 ${i+1} · ${slotNm(k)} 부품 <span class="mut">이 차량에만 적용</span></h4><div class="inv">${cell('장착 부품','내구도 '+v+'%',now,true)}${m.pinv.map((x,j)=>x.n==k?cell('보관 중고','내구도 '+x.v+'%',b('교체 장착',`slotUsed(${j})`)):'').join('')}${cell('새 스페어 ×'+sp[k],'내구도 100%',b(v>=100?'이미 새 부품':sp[k]?'장착':'재고 없음','slotNew()',v>=100||!sp[k]))}</div></div>`}
 if(m.rd[k]!=null&&!(k=='aero'&&m.rd.fw!=null)){const busy=slotBusy(m,k),cur=m.rd[k];h+=`<div><h4>${slotNm(k)} 설계 버전 <span class="mut">두 차 공용${busy?' · 개발 중에는 바꿀 수 없음':''}</span></h4><div class="inv">${m.pspec[k].map(({v,f},n)=>{const on=v==cur&&focKey(f)==focKey(m.foc&&m.foc[k]),ft=(FOC[k]||[]).filter(([a])=>f[a]).map(([a,l,r])=>(f[a]>0?r:l)+' '+Math.abs(f[a])).join(', ')||'균형';return cell('Mk.'+(n+1),'성능 '+v+(v==cur?'':' ('+(v>cur?'+':'')+(v-cur)+')')+'<br>'+ft,on?now:b('장착',`slotSpec(${n})`,busy),on)}).join('')}</div></div>`}
 else if(!dur)h+=`<p class="mut">공력은 프론트윙·리어윙·플로어의 평균이에요. 세 슬롯에서 바꿔 주세요.</p>`;
 return h}
function slotCard(){const m=ME();specSync(m);const keys=SLOTK.filter(x=>(m.rd[x]!=null||x in PRT.list)&&!(x=='aero'&&m.rd.fw!=null)&&SVP[x]);if(!keys.includes(SLOT.k))SLOT.k=keys[0];
 return`<div class="card slc"><h3>🧰 장착 슬롯 <span class="mut">차량 그림에서 부품이 달린 자리를 누르면 아래에 인벤토리가 열립니다</span></h3><div class="svc-g">${[0,1].map(i=>slotCar(i,keys)).join('')}</div><div class="svd">${slotDetail()}</div></div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);const s=document.querySelector('#app .rdx-sum');if(s)s.insertAdjacentHTML('afterend',slotCard())}}
{const tk=tickRD;tickRD=function(){const m=ME();specSync(m);const before=[...m.proj],r=tk.apply(this,arguments);before.forEach(q=>{if(!m.proj.includes(q)){if(q.f)(m.foc||={})[q.p]=q.f;if(q.up&&m.pspec&&m.pspec[q.p]){const L=m.pspec[q.p],i=L.findIndex(x=>x.v==q.up.v&&focKey(x.f)==q.up.key);if(i>=0&&!(m.rd[q.p]==q.up.v&&focKey((m.foc||{})[q.p])==q.up.key))L.splice(i,1)}}});specSync(m);verTrim(m);return r}}
/* 새로 개발한 버전이 쌓이면 부품마다 DZC.keep 개까지만 보관(장착 중인 버전은 유지, 성능이 낮은 것부터 버림) */
function verTrim(m){for(const k in m.pspec||{}){const L=m.pspec[k];while(L.length>DZC.keep){const cur=L.findIndex(x=>x.v==m.rd[k]&&focKey(x.f)==focKey((m.foc||{})[k]));let j=-1;L.forEach((x,i)=>{if(i!=cur&&(j<0||x.v<L[j].v))j=i});if(j<0)break;L.splice(j,1)}}}
{const ns=nextSeason;nextSeason=function(){const r=ns.apply(this,arguments);const m=ME();m.pinv=[];m.pspec={};m.foc={};return r}}

/* 설계 중점: 개발은 언제나 성능을 올리고, 중점은 '어느 쪽을 더 올리나'를 정한다. 슬라이더 −10~+10 (t = 값/10)
   · 중점을 둔 쪽은 t 에 비례해 보너스(+).  · 반대쪽은 t 가 절반(0.5)을 넘기 전까지 손해 없음 → 그 뒤부터 제곱으로 커져 극단(±10)에서만 기본 상승분을 깎고 기본보다 나빠짐.
   효과 값은 '성능 점수'(표시되는 차량 스펙과 같은 단위, 좋은 쪽이 +) — cdf 코너 다운포스 · top 최고 속도 · dirty 더티 에어 대응 · pow 엔진 출력 · cb 제동 · bb 오버테이크 출력 · tire 타이어 보호(%) · dE/dC/dB 엔진·섀시·배터리 내구(%).
   [축 id, 왼쪽(−), 오른쪽(+), {R: 오른쪽으로 갈 때 효과, L: 왼쪽으로 갈 때 효과}]  (t=1 일 때의 최대치, + 는 이득 · − 는 손해). 내 팀(me.foc)에만 적용, AI 는 중립. */
const FOC={
aero:[['shape','코너 다운포스','직선 속도',{R:{top:5,cdf:-3},L:{cdf:3,top:-5}}]],
fw:[['load','타이어 보호','코너 다운포스',{R:{cdf:3,tire:-6},L:{tire:6,cdf:-3}}]],
rw:[['slim','다운포스','드래그 감소',{R:{top:5,cdf:-3},L:{cdf:3,top:-5}}]],
fl:[['peak','더티 에어 내성','최대 다운포스',{R:{cdf:3,dirty:-8},L:{dirty:8,cdf:-3}}]],
eng:[['pow','내구','출력',{R:{pow:4,dE:-10},L:{dE:10,pow:-4}}]],
chs:[['brk','내구','기계 그립',{R:{cb:5,acc:3,dirty:3,dC:-10},L:{dC:10,cb:-5,acc:-3,dirty:-3}}]],
bat:[['out','내구','오버테이크 출력',{R:{bb:7,dB:-10},L:{dB:10,bb:-7}}]],
cool:[['air','드래그 감소','냉각 강화',{R:{dE:8,dB:8,top:-2},L:{top:2,dE:-8,dB:-8}}]]};
const FOCN={cdf:'코너 다운포스',top:'최고 속도',tire:'타이어 보호',dirty:'더티 에어 대응',pow:'엔진 출력',cb:'제동 성능',acc:'가속',bb:'오버테이크 출력',dE:'엔진 내구',dC:'섀시 내구',dB:'배터리 내구'},FOCPCT={tire:1,dE:1,dC:1,dB:1};
const FOCX=Object.keys(FOCN);
/* 손해(−)는 R&D 센터 레벨이 높을수록 시작이 늦고(±5 → 레벨당 +.5) 작아짐(레벨당 −15%). 레벨은 개발 시작 때 중점 f._lv 로 버전에 저장 */
const focRamp=(v,l)=>{l|=0;const d=.5+.05*l,r=Math.max(0,(v-d)/(1-d));return r*r*(1-.15*l)};
function focPts(f){const o={};FOCX.forEach(x=>o[x]=0);
 for(const k in f||{})for(const[a,,,e] of FOC[k]||[]){const s=(f[k][a]||0)/10;if(!s)continue;const v=Math.abs(s),E=e[s>0?'R':'L'],l=f[k]._lv|0;for(const x in E)o[x]+=E[x]>0?E[x]*v:E[x]*focRamp(v,l)}return o}
/* 성능 점수 → 주행 계산 단위: 코너 다운포스 1점 = .0014 · 최고 속도 1점 = .0015 · 더티 에어 1점 = .015 · 내구 1% = 마모 1% */
function focSum(f){const p=focPts(f);return{p,df:p.cdf*.0014,drag:p.top*.0015,wear:-p.tire/100,dirty:-p.dirty*.015,pow:p.pow,acc:p.acc,cb:p.cb,bb:p.bb,dur:{eng:-p.dE/100,chs:-p.dC/100,bat:-p.dB/100,gbx:0}}}
const focMod=t=>focSum(t&&t.foc),durK=(t,n)=>1+(focMod(t).dur[n]||0);
/* 표시용: CARPERF(최고 속도·가속·코너 다운포스·더티 에어·제동·오버테이크·냉각) 순서의 점수 변화 */
const focRowOf=p=>[p.top+p.pow,.55*p.pow+.25*p.bb+p.acc,p.cdf,p.dirty,p.cb,p.bb,0],focRow=m=>focRowOf(focPts(m&&m.foc));
{const as=aeroSplit;aeroSplit=function(t){const S=as(t),F=focMod(t);return{...S,df:S.df+F.df,drag:S.drag*(1+F.drag),wear:S.wear*(1+F.wear),dirty:S.dirty*(1+F.dirty)}}}
/* 설계 화면 */
let DZ=null;
/* 개발비: 설계 중점 단계 합(축마다 0~10)마다 +6% · 이전 버전 업그레이드는 −25%.  DZ.mode: 'up' 이전(장착 중) 버전을 업그레이드(그 버전을 대체, 중점 이어받기) · 'new' 새로 개발(이전 버전 보관, 중점 처음부터) */
const DZC={step:.06,up:.75,keep:6};
const focMul=f=>1+DZC.step*Object.entries(f||{}).reduce((s,[a,v])=>s+(a[0]=='_'?0:Math.abs(v)),0);
const dzOld=(m,k)=>{if(k=='aero'&&m.rd.fw!=null)return null;specSync(m);const f=(m.foc&&m.foc[k])||{},x=(m.pspec[k]||[]).findIndex(q=>q.v==m.rd[k]&&focKey(q.f)==focKey(f));return x<0?null:{n:x,v:m.rd[k],f:{...f}}};
const dzMul=m=>{const{k,f,mode}=DZ;return focMul(f)*(mode=='up'&&dzOld(m,k)?DZC.up:1)};
function dzMode(md){const m=ME(),o=dzOld(m,DZ.k);if(!o||DZ.mode==md)return;DZ.mode=md;DZ.f=md=='up'?{...o.f,_lv:rdFacLv(m)}:{_lv:rdFacLv(m)};rdView()}
function openDesign(k){const m=ME(),o=dzOld(m,k);DZ={k,mode:o?'up':'new',f:{...(m.foc&&m.foc[k]),_lv:rdFacLv(m)}};rdView();document.querySelector('#app .dz')?.scrollIntoView({block:'nearest'})}
const dzLab=(k,a,v)=>{const x=(FOC[k]||[]).find(q=>q[0]==a);return!x||v==0?'균형':(v>0?x[2]:x[1])+' '+Math.abs(v)+' / 10'};
function dzSet(a,v){DZ.f[a]=+v;const e=document.querySelector('.card.spx');if(e)e.outerHTML=specCard();const l=document.querySelector('#dzv-'+a);if(l)l.textContent=dzLab(DZ.k,a,+v);const m=ME(),b=document.querySelector('.dz-go button.on');if(b&&!b.disabled)b.textContent='이 설계로 개발 시작 · '+Math.round(rdCost(m,DZ.k)*dzMul(m))+'💰';const c=document.querySelector('#dz-cost');if(c)c.innerHTML=dzCostTx(m)}
function dzPreset(s){(FOC[DZ.k]||[]).forEach(([a])=>DZ.f[a]=s);rdView()}
const dzCostTx=m=>{const{k,f,mode}=DZ,b=rdCost(m,k),fm=focMul(f),up=mode=='up'&&dzOld(m,k);return`기본 ${b}${fm>1?` × 중점 ${fm.toFixed(2)}`:''}${up?` × 업그레이드 ${DZC.up}`:''} = <b>${Math.round(b*dzMul(m))}💰</b>`};
function dzGo(){const m=ME(),n=m.proj.length,{k,mode}=DZ,o=mode=='up'?dzOld(m,k):null,f={...DZ.f},mul=dzMul(m);if(!Object.entries(f).some(([a,v])=>a[0]!='_'&&v))delete f._lv;startRD(k,mul,{f,...(o?{up:{v:o.v,key:focKey(o.f)}}:{})});if(m.proj.length>n){DZ=null;save()}rdView()}
const dzTx=E=>{const g=[],c=[];for(const x in E){const v=E[x],s=(v>0?'+':'')+v+(FOCPCT[x]?'%':'');(v>0?g:c).push(FOCN[x]+' '+s)}return`<span class="up">${g.join(' · ')}</span>${c.length?` <span class="dn">극단일 때만 ${c.join(' · ')}</span>`:''}`};
/* 차량 전체 스펙: 현재 → 개발 후(기본 상승분 + 중점). 내가 고른 부품·중점이 어느 항목을 얼마나 올리고 내리는지 */
function specCard(){const m=ME(),{k,f}=DZ,N=G.teams.length,g=rdGain(m),cl=v=>Math.max(0,Math.min(100,Math.round(v*10)/10)),f1=v=>(Math.round(v*10)/10).toFixed(1),sg=v=>(v>0?'+':'')+f1(v);/* 스펙 표는 소수 첫째 자리까지 표기 */
 const sim=x=>{const rd={...m.rd},ks=k=='aero'&&rd.fw!=null?AERO3:[k];ks.forEach(j=>rd[j]=Math.min(99,rd[j]+x));if(rd.fw!=null&&(k=='aero'||AERO3.includes(k)))rd.aero=Math.round(AERO3.reduce((a,j)=>a+rd[j],0)/3);return rd},lo=sim(g[0]),hi=sim(g[1]);
 const cp=focRow(m),np=focRowOf(focPts({...m.foc,[k]:f}));
 const rows=CARPERF.map(([n,F,s],i)=>{const b=F(m.rd),cur=cl(b+cp[i]),x0=cl(F(lo)+np[i]),x1=cl(F(hi)+np[i]),a0=Math.min(x0,x1),a1=Math.max(x0,x1),d0=Math.round((a0-cur)*10)/10,d1=Math.round((a1-cur)*10)/10,fo=np[i]-cp[i],cls=d1<0?'dn':d0>0?'up':d1>0?'up':'';
  const all=G.teams.map(t=>t.me?cur:perfOf(t.rd,F)),rk=1+all.filter(x=>x>cur).length,rk2=1+all.filter(x=>x>(a0+a1)/2).length;
  const lt=Math.min(cur,a0),w=Math.max(0,(d1<0?cur-a0:a1-cur));
  return`<div class="sp-r${d0||d1?'':' z'}"><span class="sp-n">${n}<small class="mut">${s}</small></span><span class="sp-b"><i style="width:${lt}%;background:${rateCol(cur)}"></i><u class="${d1<0?'dn':'up'}" style="left:${lt}%;width:${w}%"></u></span><b>${f1(cur)}</b><em class="${cls}">${d0||d1?(d0==d1?sg(d0):sg(d0)+'~'+sg(d1)):'–'}</em><strong>${a0==a1?f1(a0):f1(a0)+'~'+f1(a1)}</strong><span class="sp-k mut">${rk}→${rk2}위</span></div>`}).join('');
 const P0=focPts(m.foc),P1=focPts({...m.foc,[k]:f}),ex=['tire','dE','dC','dB'].filter(x=>P0[x]||P1[x]).map(x=>{const a=Math.round(P0[x]*10)/10,b=Math.round(P1[x]*10)/10,d=Math.round((b-a)*10)/10;return`<div class="sp-r sp-x"><span class="sp-n">${FOCN[x]}<small class="mut">중점 효과(마모 감소)</small></span><span></span><b>${sg(a)}%</b><em class="${d>0?'up':d<0?'dn':''}">${d?sg(d)+'%':'–'}</em><strong>${sg(b)}%</strong><span></span></div>`}).join('');
 return`<div class="card pf spx"><h3>🏎️ 차량 스펙 <span class="mut">${partNm(k)} 개발 후 예상 · 기본 +${g[0]}~${g[1]} 에 중점 반영 · ${N}팀 중 순위</span></h3><div class="sp-h"><span>항목</span><span></span><span>현재</span><span>변화</span><span>개발 후</span><span>순위</span></div>${rows}${ex}<p class="mut sp-n2">초록 띠는 오르는 몫, 빨강 띠는 내려가는 몫입니다. 한쪽에 중점을 둬도 반대쪽은 기본 상승분이 유지되고, 극단으로 치우칠 때만 깎입니다.</p></div>`}
function dzCard(){const m=ME(),{k,f,mode}=DZ,[lo,hi]=rdGain(m),c=Math.round(rdCost(m,k)*dzMul(m)),ax=FOC[k]||[],old=dzOld(m,k),lv=rdFacLv(m),
 why=m.proj.length>=rdSlotMax(m)?'개발 슬롯이 가득 참':m.proj.some(q=>q.p==k)?'이미 개발 중':m.rd[k]>=99?'최대치':atrFull(m,k)?'공력 동시 개발 한도':devAvail(m)<c?'코스트 캡 초과 허용치까지 부족':'';
 return`<div class="card dz"><h3>📐 ${partNm(k)} 설계 중점 <span class="mut">개발은 항상 성능을 올립니다 · 어디에 더 쓸지 정하세요</span></h3><div class="dz-top">${partArt(k,'part-art')}<div><b>${partNm(k)}</b><span class="mut">성능 ${m.rd[k]} → +${lo}~${hi} · ${rdTime(m)}경기${lv?` · R&D Lv ${lv}: 상승 폭·평균 ↑ 중점 손해 ↓`:''}</span></div></div>
 ${old?`<div class="slot-t dz-md"><button class="${mode=='up'?'on':''}" onclick="dzMode('up')">⬆ Mk.${old.n+1} 업그레이드 <small>개발비 −${Math.round((1-DZC.up)*100)}% · 이전 버전 대체</small></button><button class="${mode=='new'?'on':''}" onclick="dzMode('new')">✨ 새로 개발 <small>이전 버전 보관 · 중점 처음부터</small></button></div>`:''}
 ${ax.length?ax.map(([a,l,r,e])=>`<div class="dz-v" id="dzv-${a}">${dzLab(k,a,f[a]||0)}</div><label class="dz-s"><span>${l}</span><input type="range" min="-10" max="10" step="1" value="${f[a]||0}" oninput="dzSet('${a}',this.value)"><span>${r}</span></label>
 <div class="dz-ex"><div><b>◀ ${l}</b> ${dzTx(e.L)}</div><div><b>${r} ▶</b> ${dzTx(e.R)}</div></div>`).join('')+`<div class="slot-t"><button onclick="dzPreset(-10)">${ax[0][1]} 최대</button><button onclick="dzPreset(0)">균형</button><button onclick="dzPreset(10)">${ax[0][2]} 최대</button></div>`:'<p class="mut">이 부품은 중점 설정 없이 기본 개발만 합니다.</p>'}
 <p class="mut dz-c" id="dz-cost">${dzCostTx(m)}</p><div class="slot-t dz-go"><button class="on" ${why?'disabled':''} onclick="dzGo()">${why?why:'이 설계로 개발 시작 · '+c+'💰'}</button><button onclick="DZ=null;rdView()">닫기</button></div></div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);const s=document.querySelector('#app .rdx-sum');if(s&&DZ)s.insertAdjacentHTML('afterend',dzCard()+specCard())}}
/* 개발실 배치: 왼쪽 = 부품 목록 · 개발 슬롯, 오른쪽 = 설계 중점 · 성능 수치, 아래 = 장착 슬롯 · 경쟁 팀 비교 (한 화면에 보이도록 DOM 재배치 — 각 카드의 내용·동작은 그대로) */
function rdLayout(){const R=document.querySelector('#app .rdx'),bt=R&&R.querySelector(':scope>.rdx-bt');if(!bt||R.querySelector('.rdl'))return;
 const mk=c=>{const d=document.createElement('div');d.className=c;return d},ch=s=>R.querySelector(':scope>'+s),sum=ch('.rdx-sum'),dz=ch('.card.dz'),sp=ch('.card.spx'),pf=ch('.card.pf:not(.spx)'),sl=ch('.card.slc'),ds=ch('.rdx-pn'),parts=bt.children[0],cmp=bt.children[1];
 if(!parts||!cmp||!pf||!ds)return;
const ob=parts.querySelector('button[onclick^="openDesign"]');
 if(!dz&&ob&&!DZAUTO){const k=ob.getAttribute('onclick').split("'")[1],m=ME();DZ={k,mode:dzOld(m,k)?'up':'new',f:{...(m.foc&&m.foc[k]),_lv:rdFacLv(m)}};DZAUTO=true;try{rdView()}finally{DZAUTO=false}return}
 sum.insertAdjacentHTML('beforeend',devInfo());
 const L=mk('rdl'),A=mk('rdl-a'),B=mk('rdl-b'),H=mk('card dzh');
 H.innerHTML='<h3>📐 설계 중점</h3><p class="mut">왼쪽 부품 목록에서 부품을 <b>눌러</b> 보세요. 이곳에 설계 중점과 개발 후 차량 스펙 변화가 나옵니다.</p>';
 A.append(parts,ds);if(dz){B.append(dz,sp);pf.remove()}else B.append(H,pf);L.append(A,B);
 const low=mk('rdl-low');if(sl)low.append(sl);low.append(cmp);bt.remove();
 sum.after(L);L.after(low);
 parts.querySelectorAll('.rdx-it').forEach(it=>{const b=it.querySelector('button[onclick^="openDesign"]');if(!b)return;it.classList.add('pick');it.addEventListener('click',e=>{if(!e.target.closest('button'))b.click()});if(DZ&&b.getAttribute('onclick')==`openDesign('${DZ.k}')`)it.classList.add('sel')})}
let DZAUTO=false;
{const rv=rdView;rdView=function(){rv.apply(this,arguments);rdLayout()}}

/* A-2 출발 전 부품 점검: 전략 화면의 '출발' 위에 닳은 내 부품(slow 미만)과 바로 교체 버튼. 확률·마모 수치는 바꾸지 않는다 */
function stFix(i,n){const m=ME(),sp=spares(),c=partCost(i,n);if(!c)return;if(sp[n]>0)sp[n]--;else{if(m.money<c)return;m.money-=c}partNew(i,n);save();prepView()}
function stPartsHTML(){const m=ME(),sp=spares(),rows=[];let cnt=0;engN();
  m.drivers.forEach((d,i)=>{const L=[];for(const n in PRT.list){const v=Math.floor(parts(i)[n]);if(v>=PRT.slow)continue;const c=partCost(i,n),bad=v<PRT.fail,
     over=puOver(n,i)?ENGLIM.pen*((n=='eng'?m.engN:m.batN)[i]+1-puLim(n)==1?2:1):0;
     L.push(`<span class="stp-it${bad?' bad':''}" title="${bad?'고장 위험':'성능 저하'}">${bad?'⛔':'⚠'} ${PNK[n]} <b>${v}%</b><button ${!sp[n]&&m.money<c?'disabled':''} onclick="stFix(${i},'${n}')">${sp[n]?'스페어로 교체':'교체 '+c+'💰'}</button>${over?`<small class="mut">그리드 −${over}</small>`:''}</span>`)}
   cnt+=L.length;if(L.length)rows.push(`<div class="stp-row"><span class="stp-nm">#${i+1} ${E(d.name)}</span><div class="stp-list">${L.join('')}</div></div>`)});
 return cnt?`<div class="st-parts"><div class="stp-hd"><b>출발 전 부품 점검</b> <span class="mut">${cnt}건 · ⚠ 성능 저하 ⛔ 고장 위험</span></div>${rows.join('')}</div>`:''}
{const pv=prepView;prepView=function(){const r=pv.apply(this,arguments);document.querySelector('#app .st-end')?.insertAdjacentHTML('afterbegin',stPartsHTML());return r}}
