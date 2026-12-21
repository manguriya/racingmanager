/* Phase 3 ① 부품 내구도 (me.parts[차량][부품] 0~100, 상수는 PRT) */
const PRT={list:{eng:['엔진',9,.35],gbx:['기어박스',8,.25],chs:['섀시',6,.25],bat:['배터리',7,.2]},slow:60,slowK:.001,fail:25,failK:.12,push:1.35,
 hz:.0007,repT:9,repTo:60,dmg:[6,14],lmp:.85,hnd:.94,
 swapT:4,buyK:1.6,mkK:.9,mkN:2,mkMax:4,
 cs:[.3,.035,.3,2.5]};/* 부품 값 배율 = 기본 + (차량 수준−50)×증가, 최저~최고. 차량이 좋아질수록 부품도 비싸짐 (econ-sim 재검증 2026-12-11) */
/* S2-3 냉각: 엔진·배터리 마모 × coolF. 냉각 cool 이 팀 종합 t.car 보다 높으면 고온(노면 34℃ 초과) 레이스에서 마모↓, 낮으면 ↑.
   효과 = 1 − k × (cool − car) × 열(0~1, = (노면온도−34)÷hot 을 0~1 로 자름) → 34℃ 이하·cool=car 이면 정확히 1(기존과 동일). 범위 lo~hi.
   on=false 면 항상 1(끄는 스위치). S2-4 에서 개발실 냉각 항목이 생겨 true 로 켰다 — AI 냉각은 sync 가 팀 종합과 같게 맞춰 효과 0.
   조정값: COOL (tools/cool-table.js 로 효과표 확인) */
const COOL={on:true,k:.0075,hot:30,lo:.8,hi:1.25};
const coolF=(t,tt)=>{if(!COOL.on)return 1;const r=t.rd;if(!r||r.cool==null)return 1;
 const h=Math.min(1,Math.max(0,((tt||(typeof R!=='undefined'&&R&&R.tt)||34)-34)/COOL.hot)),d=r.cool-(t.car==null?r.cool:t.car);return Math.max(COOL.lo,Math.min(COOL.hi,1-COOL.k*d*h))};
const partScale=()=>{const c=PRT.cs,v=c[0]+((ME().car||50)-50)*c[1];return Math.max(c[2],Math.min(c[3],v))};
/* 스태프 전문성: 50=배율 1.0, 100=0.8, 0=1.2 (파워유닛 엔지니어=엔진·배터리, 섀시 엔지니어=섀시·기어박스) */
const PSPEC={eng:'pu',bat:'pu',gbx:'ch',chs:'ch'},specF=v=>1.2-.004*(v??50),partRate=(t,n,tt)=>PRT.list[n][1]*specF(t.st[PSPEC[n]])*(n=='eng'||n=='bat'?engWear(t)*coolF(t,tt):1)*durK(t,n);
/* 엔진 공급 계약 · 사용 횟수 제한 (me.sup, me.engN[드라이버] 이번 시즌 쓴 엔진 수, me.engPen[드라이버] 다음 경기 그리드 후퇴) */
const ENGS={std:{n:'표준 공급',p:0,w:1,fee:0,d:'무난한 기본 계약'},wk:{n:'워크스 고성능',p:8,w:1.15,fee:40,d:'엔진 출력 +8(R&D 수준 환산, 개발 2회분) · 엔진·배터리 마모 ×1.15 · 경기당 40💰'},dur:{n:'내구 중시',p:-4,w:.8,fee:15,d:'엔진 출력 −4 · 엔진·배터리 마모 ×0.8 · 경기당 15💰'}};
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
const PNK={eng:'엔진',gbx:'기어박스',chs:'섀시',bat:'배터리'};
const parts=i=>{const m=ME();m.parts||=[0,1].map(()=>({eng:100,gbx:100,chs:100,bat:100}));return m.parts[i]};
const partMin=c=>Math.min(...Object.values(c.pv||parts(c.di)));
const partPerf=c=>(c.dmgK||1)*wingK(c)*(c.pl?(1-Math.max(0,PRT.slow-partMin(c))*PRT.slowK)*(c.fl&&c.fl.gbx?PRT.lmp:1)*(c.fl&&c.fl.chs?PRT.hnd:1):1);
const partRisk=c=>c.pl?1+Math.max(0,PRT.fail-partMin(c))*PRT.failK:1;
/* 공격 주행으로 달린 시간만큼 더 닳는다 */
/* Phase 3 ② 레이스 중 실시간 내구도: 지금 값(c.pv) = 시작값(c.pS) − 마모(partK) + 보정(c.pA: 사고 파손 −, 피트 수리 +). 끝날 때 정산(partFinish)도 같은 식.
   60 미만 성능 저하 → 25 미만 부품별 고장(c.fl): 엔진=블로우(리타이어) · 기어박스=속도 제한 · 섀시=핸들링 저하 · 배터리=오버테이크·충전 불가.
   기어박스·섀시·배터리 고장은 피트에서 수리(+PRT.repT 초, 내구도 PRT.repTo 로 복구) */
function partLive(c){const p=parts(c.di);c.pS||={...p};c.pA||={eng:0,gbx:0,chs:0,bat:0};c.pv||={};
 const k=partK(c,Math.min(1,Math.max(0,c.d/TL/LAPS)));for(const n in PRT.list)c.pv[n]=Math.max(0,Math.min(100,c.pS[n]-partRate(c.team,n)*k+c.pA[n]))}
const partMsg=(c,t)=>rEv('race:msg',c,{kind:'part'},'#'+c.num+' '+c.code+' '+t,6);
function partFail(c,n){
 if(n=='eng'){c.pA.eng-=100;if(!incStart(c,'engine')){c.dnf=true;c.v=0;R.dnf.push(c);rEv('race:dnf',c,{why:'engine',lap:c.lap},'#'+c.num+' '+c.code+' 엔진 블로우! 리타이어',6)}return}
 c.fl||={};c.fl[n]=1;
 if(n=='bat'){c.bat=0;partMsg(c,'배터리 고장 — 오버테이크·충전 불가. 피트 수리 필요')}
 else if(n=='gbx')partMsg(c,'기어박스 고장 — 속도 제한. 피트 수리 필요');
 else partMsg(c,'섀시 손상 — 핸들링 저하. 피트 수리 필요')}
/* 사고 파손: 스핀·접촉이면 섀시 손상 */
function partDmg(c,why,a,b){if(!c.pl||c.dnf||!c.pA)return;const d=Math.round(rnd(a??PRT.dmg[0],b??PRT.dmg[1])*specF(c.team.st.ch));c.pA.chs-=d;if(Math.random()<.5){const k=Math.random()<.75?'fw':'rw';c.wb||={};if(c.wb[k]!==1){c.wb[k]=1;partMsg(c,WSP[k][0]+' 파손 — 피트에서 교체 필요')}}
 partMsg(c,why+'로 섀시 손상 −'+d+'%')}
/* 스페어 재고(구단 공용): ME().spare 부품별 개수, ME().build 제작 대기열. 구매=즉시·비쌈, 제작=저렴·PRT.mkN 경기 */
const spares=()=>{const m=ME();m.spare||={eng:0,gbx:0,chs:0,bat:0};m.build||=[];m.spare.fw??=1;m.spare.rw??=1;return m.spare};
/* 윙 스페어(2026-12-21): 접촉 사고로 윙이 부러지면(c.wb) 피트에서 스페어로 교체, 없으면 임시 수리(손실 절반). [이름, -, 값 비율] */
const WSP={fw:['프론트 윙',0,.12],rw:['리어 윙',0,.14]},WDM={fw:.02,rw:.015,temp:.5,t:6,tt:4};
const wingK=c=>c.wb?Object.entries(c.wb).reduce((a,[k,v])=>a*(1-WDM[k]*v),1):1;
const wingPit=c=>c.pl&&c.wb?Object.entries(c.wb).reduce((a,[k,v])=>a+(spares()[k]>0?WDM.t:v==1?WDM.tt:0),0):0;
const spBuyCost=n=>Math.ceil(100*(PRT.list[n]||WSP[n])[2]*PRT.buyK*partScale()),spMkCost=n=>Math.ceil(100*(PRT.list[n]||WSP[n])[2]*PRT.mkK*partScale());
function spBuy(n){const m=ME(),c=spBuyCost(n);spares();if(m.money<c)return;m.money-=c;m.spare[n]++;save();viewParts()}
function spMake(n){const m=ME(),c=spMkCost(n);spares();if(m.money<c||m.build.length>=PRT.mkMax)return;m.money-=c;m.build.push({n,left:PRT.mkN});save();viewParts()}
function spTick(){const m=ME();spares();m.build.forEach(b=>b.left--);m.build.filter(b=>b.left<=0).forEach(b=>m.spare[b.n]++);m.build=m.build.filter(b=>b.left>0)}
/* 피트에서 스페어 교체: 고장 났거나 60 미만인 부품에 스페어가 있으면 갈아 끼움(+PRT.swapT 초/개) */
const partSwaps=c=>{const sp=spares();return c.pv?Object.keys(PRT.list).filter(n=>sp[n]>0&&((c.fl&&c.fl[n])||c.pv[n]<(puOver(n,c.di)?PRT.fail:PRT.slow))/* 할당을 다 쓴 PU 는 위험 수준일 때만 자동 교체(페널티 방지) */):[]};
const partPitExtra=c=>(partPitRaw(c)+wingPit(c))*specF(c.team.st.mech),partPitRaw=c=>{if(!c.pl)return 0;const sw=partSwaps(c),fl=c.fl?Object.keys(c.fl).filter(n=>!sw.includes(n)).length:0;return(fl?PRT.repT:0)+sw.length*PRT.swapT};
function partRepair(c){if(!c.pl||!c.pv)return;const sp=spares(),out=[];
 for(const k in c.wb||{}){if(sp[k]>0){sp[k]--;delete c.wb[k];out.push('스페어 '+WSP[k][0])}else if(c.wb[k]==1){c.wb[k]=WDM.temp;out.push(WSP[k][0]+' 임시 수리')}}
 for(const n of partSwaps(c)){sp[n]--;puUse(n,c.di);c.pA[n]+=100-c.pv[n];c.pv[n]=100;if(c.fl)delete c.fl[n];out.push('스페어 '+PNK[n])}
 const ns=c.fl?Object.keys(c.fl):[];for(const n of ns){c.pA[n]+=Math.max(0,PRT.repTo-c.pv[n]);out.push('수리 '+PNK[n])}
 c.fl=null;if(out.length)partMsg(c,'피트 작업 완료 ('+out.join(' · ')+')')}
function partStep(dt){for(const c of R.pl)if(!c.fin&&!c.dnf){c.tAll=(c.tAll||0)+dt;if(c.mode=='push')c.tPush=(c.tPush||0)+dt;
 if(c.d>0&&!R.done){partLive(c);const m=partMin(c),w=c.pw2||0;
  if(m<PRT.fail&&w<2){c.pw2=2;partMsg(c,'부품 내구도 위험 — 고장 확률 급증. 피트 점검 권장')}else if(m<PRT.slow&&w<1){c.pw2=1;partMsg(c,'부품 마모 — 성능 저하 구간')}
  if(c.ps==0)for(const n in PRT.list){const v=c.pv[n];if(v<PRT.fail&&!(c.fl&&c.fl[n])&&Math.random()<dt*PRT.hz*(1+(PRT.fail-v)*PRT.failK)*(1.3-c.team.st.mech*.006)*specF(c.team.st[PSPEC[n]])){partFail(c,n);if(c.dnf)break}}}}}
/* 마모 배율 k: 달린 비율(done 0~1) × 공격 주행 비중 × 고온 × 메카닉. 결과 정산(partFinish)과 레이스 중 예측(predict.js partForecast)이 같은 식을 쓴다.
   tt = 노면 온도(기본: 지금 R.tt). 부품별 마모량 = PRT.list[부품][1] × k */
const partK=(c,done,tt)=>done*(1+(PRT.push-1)*(c.tPush||0)/(c.tAll||1))*(1+Math.max(0,(tt||R.tt||34)-34)*.01)*(1.3-c.team.st.mech*.006);
function partFinish(){const w=G.wk;if(!R||!w||w.partDone)return;w.partDone=true;
 for(const c of R.pl){const p=parts(c.di),done=Math.min(1,Math.max(0,c.d/TL/LAPS)),
  k=partK(c,done),A=c.pA||{};
  for(const n in p)p[n]=Math.max(0,Math.min(100,p[n]-partRate(c.team,n)*k+(A[n]||0)));
  if(c.dnf)p.chs=Math.max(0,p.chs-10)}
 spTick();for(const c of R.pl)if(c.pn)ME().engPen[c.di]=Math.max(0,(ME().engPen[c.di]||0)-c.pn);save()}
EV.on('race:finish',partFinish,0,'부품 내구도');
const partCost=(i,n)=>Math.ceil((100-parts(i)[n])*PRT.list[n][2]*engCost()*partScale());
function partNew(i,n){parts(i)[n]=100;puUse(n,i)}
function partFix(i,n){const m=ME(),sp=spares(),c=partCost(i,n);if(!c)return;
 if(sp[n]>0)sp[n]--;else{if(m.money<c)return;m.money-=c}

 partNew(i,n);save();if(typeof NS!='undefined'&&NS.tab=='car'&&NS.sub=='parts')viewParts();else fpView()}
function partFixAll(i){const m=ME(),sp=spares();for(const n in PRT.list){const c=partCost(i,n);if(!c)continue;if(sp[n]>0){sp[n]--;partNew(i,n)}else if(m.money>=c){m.money-=c;partNew(i,n)}}save();viewParts()}
function partsCard(){return`<div class="parts"><b>부품 내구도</b> <span class="mut">${PRT.slow} 미만 성능 저하 · ${PRT.fail} 미만 고장 급증</span>${ME().drivers.map((d,i)=>`<div class="cp"><span>${d.name} <small class="mut">엔진 ${engN()[i]}/${puLim('eng')} · 배터리 ${ME().batN[i]}/${puLim('bat')}</small></span>${Object.entries(PRT.list).map(([n,[kr]])=>{const v=Math.floor(parts(i)[n]),cost=partCost(i,n);
 return`<button ${!cost||(ME().money<cost&&!spares()[n])?'disabled':''} onclick="partFix(${i},'${n}')" style="border-bottom:3px solid ${v<PRT.fail?'#e5604d':v<PRT.slow?'#f5d142':'#4cc38a'}">${kr} ${v}%${cost?(spares()[n]?' · 스페어 교체':' · 교체 '+cost):''}</button>`}).join('')}</div>`).join('')}</div>`}

/* 차량 > 부품 탭: 드라이버별 4개 부품의 내구도·상태·교체 비용 */
const PEFF={eng:'엔진 블로우 → 즉시 리타이어',gbx:'기어박스 고장 → 속도 제한 (피트 수리)',chs:'섀시 손상 → 핸들링 저하 (피트 수리)',bat:'배터리 고장 → 오버테이크·충전 불가 (피트 수리)'};
const PDESC={eng:'내연기관 + 전기모터',gbx:'변속기',chs:'차체·서스펜션 (스핀·접촉으로 손상)',bat:'에너지 저장·오버테이크 출력'};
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
 const btn=(k,y)=>{const e=ENGS[k],on=k==cur&&(k=='std'||(m.supK||1)==ENGC.k[y]);return`<button class="engb ${on?'on':''}" onclick="engSet('${k}',${y})"><b>${e.n}${y?' · '+y+'시즌':''}${on?' ✓':''}</b><span class="mut">${e.d}${y==2?' · 경기당 '+Math.round(e.fee*ENGC.k[2])+'💰(−15%)':''}</span></button>`};
 const pips=i=>{const n=en[i];return Array.from({length:Math.max(ENGLIM.n,n)},(_,k)=>`<i class="${k>=ENGLIM.n?'x':k<n?'on':''}"></i>`).join('')};
 return`<div class="card"><h3>엔진 공급 계약 · 사용 횟수 <span class="mut" style="font-weight:400">시즌당 드라이버별 ${ENGLIM.n}기까지 · 초과 1기마다 다음 경기 그리드 −${ENGLIM.pen}</span></h3>
 <div class="engw"><div class="engc">${cur=='std'?'현재 <b>표준 공급</b><span class="mut">기간 없음 · 무료</span>':`현재 <b>${ENGS[cur].n}</b><span class="mut">시즌 ${m.supT}까지 (남은 ${left}경기) · 경기당 ${engFee()}💰<br>지금 바꾸면 해지금 <b>${engBreak()}💰</b></span>`}${m.supX?`<span style="color:#f5d142;font-size:12px">지난 계약(${E(m.supX)})이 끝나 표준으로 돌아왔어요</span>`:''}</div>
 ${m.drivers.map((d,i)=>`<div class="engu"><span>차량 ${i+1} <span class="mut">${E(d.name)}</span></span><span class="pips">${pips(i)}</span><b style="color:${en[i]>ENGLIM.n?'#e5604d':en[i]==ENGLIM.n?'#f5d142':'inherit'}">${en[i]}/${ENGLIM.n}</b>${(m.engPen[i]||0)?`<span style="color:#e5604d;font-size:12px">그리드 −${m.engPen[i]}</span>`:''}</div>`).join('')}</div>
 <div class="engg">${btn('std',0)}${Object.keys(ENGS).filter(k=>k!='std').map(k=>btn(k,1)+btn(k,2)).join('')}</div>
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
const focKey=f=>Object.entries(f||{}).filter(e=>e[1]).sort().join();
const slotBusy=(m,k)=>m.proj.some(q=>q.p==k||(q.p=='aero'&&AERO3.includes(k)));
const slotRacing=()=>typeof R!='undefined'&&R&&R.run;
/* 새 부품으로 갈 때 떼어낸 중고는 버리지 않고 보관 (종류별 4개, 낮은 것부터 버림) */
function invKeep(m,n,v){v=Math.floor(v);if(v<=0||v>100)return;m.pinv||=[];m.pinv.push({n,v});const L=m.pinv.filter(x=>x.n==n).sort((a,b)=>b.v-a.v);L.slice(4).forEach(x=>m.pinv.splice(m.pinv.indexOf(x),1))}
{const pn=partNew;partNew=function(i,n){const v=parts(i)[n];pn(i,n);invKeep(ME(),n,v)}}
function slotUsed(j){const m=ME(),x=m.pinv[j];if(!x||slotRacing())return;const p=parts(SLOT.i),old=p[x.n];m.pinv.splice(j,1);if(typeof famDrop=='function')famDrop(SLOT.i,x.n);p[x.n]=x.v;invKeep(m,x.n,old);save();rdView()}
function slotNew(){const n=SLOT.k,sp=spares();if(!(sp[n]>0)||slotRacing()||parts(SLOT.i)[n]>=100)return;sp[n]--;partNew(SLOT.i,n);save();rdView()}
function slotSpec(n){const m=ME(),k=SLOT.k,x=(m.pspec[k]||[])[n];if(slotRacing()||slotBusy(m,k)||!x)return;m.rd[k]=x.v;(m.foc||={})[k]={...x.f};rdDerive(m);sync(m);save();rdView()}
function slotPick(k,i){if(k)SLOT.k=k;if(i!=null)SLOT.i=i;rdView()}
function slotCard(){const m=ME();specSync(m);const sp=spares(),i=SLOT.i,k=SLOT.k,dur=k in PRT.list,keys=SLOTK.filter(x=>(m.rd[x]!=null||x in PRT.list)&&!(x=='aero'&&m.rd.fw!=null));
 const cell=(head,body,btn,on)=>`<div class="inv-c ${on?'on':''}">${partArt(k,'inv-a')}<b>${head}</b><span>${body}</span>${btn}</div>`;
 const b=(label,fn,off)=>`<button ${off?'disabled':''} onclick="${fn}">${label}</button>`,now=b('장착 중','',true);
 let h='';
 if(dur){const v=Math.floor(parts(i)[k]);h+=`<h4>차량 ${i+1} ${slotNm(k)} 부품</h4><div class="inv">${cell('장착 부품','내구도 '+v+'%',now,true)}${m.pinv.map((x,j)=>x.n==k?cell('보관 중고','내구도 '+x.v+'%',b('교체 장착',`slotUsed(${j})`)):'').join('')}${cell('새 스페어 ×'+sp[k],'내구도 100%',b(v>=100?'이미 새 부품':sp[k]?'장착':'재고 없음','slotNew()',v>=100||!sp[k]))}</div>`}
 if(m.rd[k]!=null&&!(k=='aero'&&m.rd.fw!=null)){const busy=slotBusy(m,k),cur=m.rd[k];h+=`<h4>${slotNm(k)} 설계 버전 <span class="mut">두 차 공용${busy?' · 개발 중에는 바꿀 수 없음':''}</span></h4><div class="inv">${m.pspec[k].map(({v,f},n)=>{const on=v==cur&&focKey(f)==focKey(m.foc&&m.foc[k]),ft=(FOC[k]||[]).filter(([a])=>f[a]).map(([a,l,r])=>(f[a]>0?r:l)+' '+Math.abs(f[a])).join(', ')||'균형';return cell('Mk.'+(n+1),'성능 '+v+(v==cur?'':' ('+(v>cur?'+':'')+(v-cur)+')')+'<br>'+ft,on?now:b('장착',`slotSpec(${n})`,busy),on)}).join('')}</div>`}
 else if(!dur)h+=`<p class="mut">공력은 프론트윙·리어윙·플로어의 평균이에요. 세 슬롯에서 바꿔 주세요.</p>`;
 return`<div class="card slc"><h3>🧰 장착 슬롯 <span class="mut">슬롯을 누르면 인벤토리가 열립니다</span></h3><div class="slot-t">${[0,1].map(c=>`<button class="${c==i?'on':''}" onclick="slotPick(null,${c})">차량 ${c+1} · ${E(m.drivers[c].name)}</button>`).join('')}</div>
 <div class="slots">${keys.map(x=>`<button class="slot ${x==k?'on':''}" onclick="slotPick('${x}')">${partArt(x,'inv-a')}<b>${slotNm(x)}</b><span>${m.rd[x]!=null?'성능 '+m.rd[x]:''}${m.rd[x]!=null&&x in PRT.list?' · ':''}${x in PRT.list?Math.floor(parts(i)[x])+'%':''}</span></button>`).join('')}</div>${h}</div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);const s=document.querySelector('#app .rdx-sum');if(s)s.insertAdjacentHTML('afterend',slotCard())}}
{const tk=tickRD;tickRD=function(){const m=ME();specSync(m);const before=[...m.proj],r=tk.apply(this,arguments);before.forEach(q=>{if(q.f&&!m.proj.includes(q))(m.foc||={})[q.p]=q.f});specSync(m);return r}}
{const ns=nextSeason;nextSeason=function(){const r=ns.apply(this,arguments);const m=ME();m.pinv=[];m.pspec={};m.foc={};return r}}

/* 설계 중점: 한 축(−2~+2)마다 얻는 것과 잃는 것이 함께 있다. 내 팀(me.foc)에만 적용, AI 는 중립.
   [축 이름, 왼쪽(−), 오른쪽(+), +1 단계당 효과]  df 코너 다운포스 · drag 최고속(+가 빠름) · wear 타이어 마모 · dirty 더티에어 손실 · pow 엔진 출력 · cb 제동 · bb 오버테이크 · dur 부품 마모 */
const FOC={
fw:[['load','타이어 보호','코너 다운포스',{df:.003,wear:.04}]],
rw:[['slim','다운포스','드래그 감소',{drag:.006,df:-.002}]],
fl:[['peak','더티 에어 내성','최대 다운포스',{df:.003,dirty:.12}]],
eng:[['pow','내구','출력',{pow:3,dur:{eng:.08}}]],
chs:[['brk','내구','제동 성능',{cb:5,dur:{chs:.08}}]],
bat:[['out','내구','오버테이크 출력',{bb:5,dur:{bat:.08}}]],
cool:[['air','드래그 감소','냉각 강화',{drag:-.0015,dur:{eng:-.05,bat:-.05}}]]};
const DZN=5; /* 슬라이더 −10~+10, FOC 효과표의 '+1 단계'는 슬라이더 5칸 */
function focSum(f){const o={df:0,drag:0,wear:0,dirty:0,pow:0,cb:0,bb:0,dur:{eng:0,chs:0,bat:0,gbx:0}};
 for(const k in f||{})for(const[a,,,e] of FOC[k]||[]){const s=(f[k][a]||0)/DZN;for(const x in e){if(x=='dur')for(const n in e.dur)o.dur[n]+=e.dur[n]*s;else o[x]+=e[x]*s}}return o}
const focMod=t=>focSum(t&&t.foc),durK=(t,n)=>1+focMod(t).dur[n];
{const as=aeroSplit;aeroSplit=function(t){const S=as(t),F=focMod(t);return{...S,df:S.df+F.df,drag:S.drag*(1+F.drag),wear:S.wear*(1+F.wear),dirty:S.dirty*(1+F.dirty)}}}
/* 설계 화면 */
let DZ=null;
function openDesign(k){if(!FOC[k]){startRD(k);return}const m=ME();DZ={k,f:{...(m.foc&&m.foc[k])}};rdView();document.querySelector('#app .dz')?.scrollIntoView({block:'start'})}
const dzLab=(k,a,v)=>{const x=FOC[k].find(q=>q[0]==a);return v==0?'균형':(v>0?x[2]:x[1])+' '+Math.abs(v)+' / 10'};
function dzSet(a,v){DZ.f[a]=+v;const e=document.querySelector('#dzp');if(e)e.innerHTML=dzTable();const l=document.querySelector('#dzv-'+a);if(l)l.textContent=dzLab(DZ.k,a,+v)}
function dzPreset(s){FOC[DZ.k].forEach(([a])=>DZ.f[a]=s);rdView()}
function dzGo(){const m=ME(),n=m.proj.length,{k,f}=DZ;startRD(k);if(m.proj.length>n){m.proj[m.proj.length-1].f=f;DZ=null;save()}rdView()}
function dzTable(){const m=ME(),k=DZ.k,cur=focSum(m.foc),nw=focSum({...m.foc,[k]:DZ.f}),[lo,hi]=rdGain(m),aw={fw:.30,rw:.25,fl:.45}[k]||0,d=(a,b)=>nw[a]-cur[a],dd=(a)=>nw.dur[a]-cur.dur[a];
 /* [항목, 개발 1점당 기본 상승, 중점 변화(장착 대비), 좋은 방향(+1 클수록 좋음 / −1 작을수록 좋음), 단위] */
 const R2=[['부품 성능',aw?1:0,0,1,'p'],['코너 다운포스',aw*.14,d('df')*100,1,'%'],['최고 속도',0,d('drag')*100,1,'%'],['타이어 마모',0,d('wear')*100,-1,'%'],['더티 에어 손실',0,d('dirty')*100,-1,'%'],
 ['엔진 출력',k=='eng'?1:0,d('pow'),1,'p'],['제동 성능',k=='chs'?1:0,d('cb'),1,'p'],['오버테이크 출력',k=='bat'?1:0,d('bb'),1,'p'],['냉각 성능',k=='cool'?1:0,0,1,'p'],
 ['엔진 내구 마모',0,dd('eng')*100,-1,'%'],['섀시 내구 마모',0,dd('chs')*100,-1,'%'],['배터리 내구 마모',0,dd('bat')*100,-1,'%']];
 const r1=v=>Math.round(v*10)/10,sg=v=>(v>0?'+':'')+r1(v),rg=(a,b,u)=>(r1(a)==r1(b)?sg(a):sg(a)+'~'+r1(b))+(u=='%'?'%':'');
 const rows=R2.filter(([,b,f])=>b||Math.abs(f)>1e-9).map(([n,b,f,g,u])=>{const mid=(lo+hi)/2*b+f,cl=Math.abs(mid)<.05?'':mid*g>0?'up':'dn';
  return`<tr><td>${n}</td><td>${b?rg(lo*b,hi*b,u):'–'}</td><td class="${Math.abs(f)<1e-9?'':f*g>0?'up':'dn'}">${Math.abs(f)<1e-9?'0':sg(f)+(u=='%'?'%':'')}</td><td class="${cl}">${rg(lo*b+f,hi*b+f,u)}</td></tr>`}).join('');
 return`<table class="dz-t"><tr><th>항목</th><th>기본 개발</th><th>중점 변화</th><th>예상 결과</th></tr>${rows}</table><p class="mut dz-n">기본 개발은 개발 성공 시 오르는 폭(성능 +${lo}~${hi}), 중점 변화는 지금 장착한 설계와 비교한 값입니다.</p>`}
function dzCard(){const m=ME(),{k,f}=DZ,[lo,hi]=rdGain(m),c=rdCost(m,k);return`<div class="card dz"><h3>📐 ${partNm(k)} 설계 중점 <span class="mut">한쪽을 얻으면 다른 쪽을 잃어요</span></h3><div class="dz-g"><div class="dz-l"><div class="dz-top">${partArt(k,'part-art')}<div><b>${partNm(k)}</b><span class="mut">성능 ${m.rd[k]} → +${lo}~${hi}</span></div></div>
 ${FOC[k].map(([a,l,r])=>`<div class="dz-v" id="dzv-${a}">${dzLab(k,a,f[a]||0)}</div><label class="dz-s"><span>${l}</span><input type="range" min="-10" max="10" step="1" value="${f[a]||0}" oninput="dzSet('${a}',this.value)"><span>${r}</span></label>`).join('')}
 <div class="slot-t"><button onclick="dzPreset(-10)">${FOC[k][0][1]} 최대</button><button onclick="dzPreset(0)">균형</button><button onclick="dzPreset(10)">${FOC[k][0][2]} 최대</button></div>
 <div class="slot-t dz-go"><button class="on" ${m.money<c?'disabled':''} onclick="dzGo()">이 설계로 개발 시작 · ${c}💰</button><button onclick="DZ=null;rdView()">취소</button></div></div><div id="dzp">${dzTable()}</div></div></div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);const s=document.querySelector('#app .rdx-sum');if(s&&DZ)s.insertAdjacentHTML('afterend',dzCard())}}
/* 개발실 배치: 왼쪽 = 부품 목록 · 개발 슬롯, 오른쪽 = 설계 중점 · 성능 수치, 아래 = 장착 슬롯 · 경쟁 팀 비교 (한 화면에 보이도록 DOM 재배치 — 각 카드의 내용·동작은 그대로) */
function rdLayout(){const R=document.querySelector('#app .rdx'),bt=R&&R.querySelector(':scope>.rdx-bt');if(!bt||R.querySelector('.rdl'))return;
 const mk=c=>{const d=document.createElement('div');d.className=c;return d},ch=s=>R.querySelector(':scope>'+s),sum=ch('.rdx-sum'),dz=ch('.card.dz'),pf=ch('.card.pf'),sl=ch('.card.slc'),ds=ch('.rdx-pn'),parts=bt.children[0],cmp=bt.children[1];
 if(!parts||!cmp||!pf||!ds)return;
 const L=mk('rdl'),A=mk('rdl-a'),B=mk('rdl-b'),H=mk('card dzh');
 H.innerHTML='<h3>📐 설계 중점</h3><p class="mut">왼쪽 부품 목록에서 <b>개발</b> 을 누르면 이곳에서 설계 중점(얻는 것·잃는 것)을 정할 수 있어요.</p>';
 A.append(parts,ds);B.append(dz||H,pf);L.append(A,B);
 const low=mk('rdl-low');if(sl)low.append(sl);low.append(cmp);bt.remove();
 sum.after(L);L.after(low);
 if(DZ){const b=parts.querySelector(`button[onclick="openDesign('${DZ.k}')"]`);b&&b.closest('.rdx-it')?.classList.add('sel')}}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);rdLayout()}}
