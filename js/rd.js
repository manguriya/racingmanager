/* ---------- stage 5: R&D · staff · pit crew ---------- */
const PART={eng:['엔진','최고 속도·가속 (내연기관 + 전기모터 50:50)'],aero:['공력','코너 속도·X-모드 효과'],chs:['섀시','제동·타이어 마모'],bat:['배터리','오버테이크 출력·충전'],cool:['냉각','고온 경기에서 엔진·배터리 마모 감소 (팀 종합보다 높을수록 유리, 낮으면 마모 증가) · 차량 종합에는 들어가지 않음']};
const CREW={gun:['타이어 건맨','휠 교체 시간 (가장 큰 비중)'],jack:['잭맨','차체 들기·내리기'],rel:['릴리스 담당','출발 신호·실수 방지']};
const STAFF={mech:['정비 스태프','기계 고장 ↓ · 피트 수리·교체 시간 ↓'],eng:['R&D 엔지니어','개발 성과 ↑·기간 ↓ · 부품 교체비 ↓'],pu:['파워유닛 엔지니어','엔진·배터리 마모 ↓ · 배터리 회생 ↑'],ch:['섀시 엔지니어','섀시·기어박스 마모·파손 ↓ · 타이어 마모 ↓'],ana:['데이터 분석가','세팅 개선 폭 ↑ · 타이어 데이터 추가 확보'],re0:['엔지니어 (1번 차)','전담 무전 · 세팅 · 피트 실수 ↓'],re1:['엔지니어 (2번 차)','전담 무전 · 세팅 · 피트 실수 ↓'],sc:['스카우터','선수 능력치·잠재력 정보가 더 정확해지고 스카우트 효율 ↑']};
const avg=o=>Object.values(o).reduce((a,b)=>a+b,0)/Object.keys(o).length;
/* S2-1 (cv9): 공력 aero 는 프론트윙 fw · 리어윙 rw · 플로어 fl 의 평균(호환용 파생값). 냉각 cool 은 S2-3 전까지 레이스에 안 쓰이고 차량 종합에도 안 든다.
   S2-2 가 끝나기 전에는 세 값이 늘 같이 오르므로 aero 는 예전과 같다(랩타임 동치). 부품 점수는 rdAdd 로만 올릴 것(t.rd[p]+= 로 직접 올리면 aero 가 어긋남) */
const AERO3=['fw','rw','fl'];
/* S2-4: 개발실의 공력 단품 개발. PART 에는 넣지 않는다(표·AI 개발 대상은 그대로). 비용 = 같은 값 부품의 WCOST 배 */
const WPART={fw:['프론트윙','코너 다운포스 · 공력 평균보다 높으면 앞 타이어 마모 증가'],rw:['리어윙','코너 안정·X-모드 · 공력 평균보다 높으면 직선 최고속 감소'],fl:['플로어','코너 다운포스(가장 큼) · 더티 에어 손실 감소']},WCOST=.35;
const partNm=p=>(PART[p]||WPART[p])[0];
/* S2-4 ②: 팀 비교 화면의 부품 순서. 공력 뒤에 윙·플로어(옛 값이 없으면 공력으로 표시) */
const cmpKeys=()=>Object.keys(PART).flatMap(k=>k=='aero'?[k,...Object.keys(WPART)]:[k]),rdVal=(t,k)=>t.rd[k]??t.rd.aero;
function rdDerive(t){if(t.rd.fw!=null)t.rd.aero=Math.round(AERO3.reduce((a,k)=>a+t.rd[k],0)/3)}
/* 개발 규정: 시즌 개발 예산(모든 팀 같은 금액) · 순위별 개발 효율(ATR) · 엔진 따라잡기(ADUO). 조절: DEVR */
const DEVR={bud:600,top:.7,last:1.15,aduo:[.05,.10],
 /* 코스트 캡: 경기 수 보정(10경기 기준, 1경기당) · 규정 개편 추가분 · 이월 상한 · 초과 허용치 · 경미/중대 경계 */
 perRace:20,reg:{aero:60,pu:60,chs:60,era:120},carry:.10,over:.10,minor:.05,
 /* [다음 시즌 캡 삭감 배율, 벌금 배율] */
 penMin:[1.25,1],penMaj:[2,2]};
const capBase=()=>DEVR.bud+(RACES-10)*DEVR.perRace+((G.reg&&G.reg.s===G.season&&DEVR.reg[G.reg.type])||0);
/* 시즌이 바뀌면 지난 시즌을 정산: 남은 돈은 일부 이월, 초과분은 벌금 + 캡 삭감. 새 규정이 정해지기 전에는 정산을 미룬다 */
const devLeft=m=>{if(m.devS!==G.season&&!(m.devS!=null&&G.reg&&G.reg.s<G.season)){
 let adj=0,note='';const cap=m.devCap||DEVR.bud,left=m.devBud;
 if(m.devS===G.season-1){
  if(left<0){const over=-left,maj=over>cap*DEVR.minor,[cut,fine]=maj?DEVR.penMaj:DEVR.penMin,pay=Math.round(over*fine);
   adj=-Math.round(over*cut);m.money=Math.max(0,m.money-pay);note=`지난 시즌 ${maj?'중대':'경미'} 초과 ${over}: 벌금 ${pay}💰, 캡 ${adj}`}
  else{adj=Math.min(left,Math.round(cap*DEVR.carry));if(adj)note=`지난 시즌 이월 +${adj}`}}
 m.devS=G.season;m.devCap=capBase()+adj;m.devBud=m.devCap;m.capNote=note}
 return m.devBud};
const capOf=m=>{devLeft(m);return m.devCap||DEVR.bud};
/* 지금 쓸 수 있는 최대치 = 남은 캡 + 초과 허용분 */
const devAvail=m=>devLeft(m)+Math.round(capOf(m)*DEVR.over);
/* AI 코스트 캡: 새 시즌마다 지난 지출을 정산(삭감·이월)하고 초과·절약을 고른다. AI 는 자금이 없어 벌금은 없음. 저장: team.cap={s,cap,spend} */
const AICAP={push:.2,chase:.25,era:.15,major:.2,save:.2};
function aiCapSeason(){const audit=[],era=G.reg&&G.reg.type!=='stable';
 G.teams.forEach((t,i)=>{if(t.me)return;const p=t.cap;let adj=0;
  if(p&&p.s===G.season-1){const over=p.spend-p.cap;
   if(over>0){const maj=over>p.cap*DEVR.minor;adj=-Math.round(over*(maj?DEVR.penMaj:DEVR.penMin)[0]);audit.push(`${t.name} ${over} 초과(${maj?'중대':'경미'}) → 캡 ${adj}`)}
   else adj=Math.min(-over,Math.round(p.cap*DEVR.carry))}
  /* 지난 시즌 2~4위는 우승 추격, 규정 개편 해에는 더 과감하게. 벌칙을 받은 해에는 초과하지 않음 */
  const n=G.atrPrev?G.atrPrev[i]:null,cap=capBase()+adj;
  const push=adj<0?0:AICAP.push+(n>=1&&n<=3?AICAP.chase:0)+(era?AICAP.era:0);
  let r=1;
  if(Math.random()<push)r=Math.random()<AICAP.major?rnd(1.06,1+DEVR.over):rnd(1.01,1+DEVR.minor);
  else if(!era&&Math.random()<AICAP.save)r=1-DEVR.carry;
  t.cap={s:G.season,cap,spend:Math.round(cap*r)}});
 if(audit.length)tlNews('🔎 코스트 캡 감사 — '+audit.join(' · '),false,'mkt')}
/* AI 개발량 배율: 쓴 금액 ÷ 기본 캡. 정보가 없으면(첫 시즌·옛 세이브) 1 */
const aiCapMul=t=>t.cap&&t.cap.s===G.season?t.cap.spend/DEVR.bud:1;
/* 컨스트럭터 순위(팀 번호 → 0부터). 점수가 아직 없으면 null */
function devOrder(){const a=G.teams.map((t,i)=>[t.pts||0,i]);if(!a.some(x=>x[0]))return null;const o=[];a.sort((x,y)=>y[0]-x[0]).forEach(([,i],n)=>o[i]=n);return o}
/* 시즌 시작(지난 시즌 순위)과 시즌 중반에 한 번씩 갱신 */
function devRank(t){const h=G.race>=Math.floor(RACES/2)?1:0,c=G.atr;if(!c||c.s!==G.season||c.h!==h)G.atr={s:G.season,h,o:(h?devOrder():null)||G.atrPrev||null};return G.atr.o?G.atr.o[G.teams.indexOf(t)]:null}
function devEff(t){if(t.me)return .85;/* 내 팀은 순위 배분을 풍동·CFD 사용량(js/facility.js)으로 받음 */const n=devRank(t);return n==null?1:DEVR.top+(DEVR.last-DEVR.top)*n/Math.max(1,G.teams.length-1)}
/* 효율을 곱한 상승폭 (소수점은 확률로 올림) */
const devN=(t,g)=>{const v=g*devEff(t),f=Math.floor(v);return f+(Math.random()<v-f?1:0)};
const aduo=t=>{const best=Math.max(...G.teams.map(x=>x.rd.eng)),gap=1-t.rd.eng/best;return gap>=DEVR.aduo[1]?2:gap>=DEVR.aduo[0]?1:0};
const devInfo=()=>{const m=ME(),n=devRank(m),a=aduo(m);return`<span title="시즌 코스트 캡. 남으면 10%까지 이월, 최대 10%까지 초과할 수 있지만 다음 시즌에 벌칙">코스트 캡 잔여 <b>${devLeft(m)}</b> / ${capOf(m)}${m.capNote?' · '+m.capNote:''}</span><span title="순위가 낮을수록 풍동·CFD 사용량이 많아요. 시즌 시작과 중반에 갱신">풍동 배분 <b>${Math.round(atrPct(m)*100)}%</b>${n==null?'':' ('+(n+1)+'위 기준)'}</span>${a?`<span title="선두 엔진과 차이가 커서 엔진 개발에 추가 상승">엔진 따라잡기 <b>+${a}</b></span>`:''}`};
function rdAdd(t,p,g){if(p==='eng')g+=aduo(t);if(typeof regGain=='function')g=regGain(t,p,g);if(p==='aero'&&t.rd.fw!=null)AERO3.forEach(k=>t.rd[k]=Math.min(99,t.rd[k]+g));else t.rd[p]=Math.min(99,t.rd[p]+g);rdDerive(t);return g}
/* S2-5c: AI 의 공력 개발은 윙·플로어에 나눠 담는다. 세 값의 상승 합은 3×g 그대로라 공력 평균(=차량 종합)은 예전과 같고 배분만 다르다.
   쉬움(iq0): 무작위로 2점 옮김(편차 허용 8) · 보통(iq1): 팀마다 정해진 성향으로 1점(허용 3) · 어려움(iq2): 효과가 큰 플로어로 1점(허용 4).
   평균과의 차이가 cap 을 넘으면 똑같이 올린다. 99 를 넘친 점수는 낮은 부품으로 옮긴다. 조정값: AIAERO */
const AIAERO={step:[2,1,1],cap:[8,3,4]};
function aiAdd(t,p,g){if(p!=='aero'||t.rd.fw==null)return rdAdd(t,p,g);
 const q=Math.max(0,Math.min(2,AIQ())),r=t.rd,i=Math.max(0,G.teams.indexOf(t));let up,dn;
 if(q>=2){up='fl';dn=r.fw>=r.rw?'fw':'rw'}
 else if(q==1){up=AERO3[i%3];dn=AERO3[(i%3+1+Math.floor(i/3)%2)%3]}
 else{up=pick(AERO3);dn=pick(AERO3.filter(k=>k!=up))}
 const s=Math.min(AIAERO.step[q],g),ae=(r.fw+r.rw+r.fl)/3,c=AIAERO.cap[q],
  ok=r[up]+s-ae<=c&&ae-(r[dn]-s)<=c;
 let over=0;AERO3.forEach(k=>{const v=r[k]+g+(ok?(k==up?s:k==dn?-s:0):0);over+=Math.max(0,v-99);r[k]=Math.min(99,v)});
 for(;over>0;over--){const k=AERO3.filter(k=>r[k]<99).sort((a,b)=>r[a]-r[b])[0];if(!k)break;r[k]++}
 rdDerive(t)}

/* S2-2 윙·플로어 분리 효과 (같은 값 fw=rw=fl=aero 이면 기존과 완전히 같다 — 평균 ae 와의 차이만 작용)
   fw 프론트윙: 코너 다운포스(가중 .30) · 앞 타이어 마모↑(ae 보다 높으면)
   rw 리어윙:  코너 안정(가중 .25) · 직선 항력(ae 보다 높으면 최고속↓) · X-모드 효과
   fl 플로어:  코너 다운포스(가중 .45, 가장 큼) · 더티 에어 손실↓
   불균형 감점(bal): 세 값이 평균에서 벌어질수록(Σ편차²) 코너 다운포스가 깎여, 한 부품 올인이 항상 최선이 되지 않는다(같은 값이면 0)
   조정값: AEF */
const AEF={wF:.30,wR:.25,wL:.45,drag:.0006,wear:.0015,dirty:.015,chsD:.005,trac:.0003,xm:.00006,bal:.000012};
function aeroSplit(t){const r=t.rd;if(r.fw==null)return{ae:r.aero,df:.93+r.aero*.0014,rw:r.aero,drag:1,wear:1,dirty:1};
 const ae=(r.fw+r.rw+r.fl)/3,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
 const dv=(r.fw-ae)**2+(r.rw-ae)**2+(r.fl-ae)**2;
 return{ae,df:(.93+(AEF.wF*r.fw+AEF.wR*r.rw+AEF.wL*r.fl)*.0014)*(1-AEF.bal*dv),rw:r.rw,drag:1-AEF.drag*(r.rw-ae),wear:1+AEF.wear*(r.fw-ae),dirty:cl(1-AEF.dirty*(r.fl-ae)-AEF.chsD*(r.chs-ae),.5,1.5)}}
/* S2-5d: AI 냉각 개발. 여유분(cool − car)을 상태로 써서 새 저장 필드가 없다. 목표 여유분: 쉬움 0 · 보통 팀별 2/5/8 · 어려움 10.
   난수를 쓰지 않고 다른 부품의 개발 기회도 빼앗지 않는다. 조정값: AICOOL */
const AICOOL={cap:[0,[2,5,8],10]};
const aiCoolCap=t=>{const c=AICOOL.cap[Math.max(0,Math.min(2,AIQ()))];return Array.isArray(c)?c[Math.max(0,G.teams.indexOf(t))%c.length]:c};
const aiCoolGap=(t,d)=>Math.max(0,Math.min(aiCoolCap(t),d||0));
function aiCool(t,g){if(t.rd.cool==null||t.car==null)return;t.rd.cool=Math.min(99,t.car+aiCoolGap(t,t.rd.cool-t.car+g))}
function sync(t){rdDerive(t);const d=t.rd.cool-t.car;t.car=Math.round((t.rd.eng+t.rd.aero+t.rd.chs+t.rd.bat)/4);t.crew=Math.round(avg(t.pc));if(!t.me&&t.rd.cool!=null)t.rd.cool=Math.min(99,t.car+aiCoolGap(t,d))/* AI 냉각: 팀 종합이 올라도 여유분 유지 */}
const rdCost=(t,p)=>Math.round((55+t.rd[p]*1.6)*(p=='fl'?WCOST*2:WPART[p]?WCOST:1));/* 플로어는 효과가 커서 2배(2026-12-21 랩타임 측정) */
const rdTime=t=>t.st.eng>=70?1:2;
/* R&D 센터 레벨(Lv)이 높을수록: 상승 폭 최소 +round(.7×Lv)·최대 +Lv, 뽑기는 높은 쪽으로 치우침(rdRoll), 설계 중점의 손해는 늦게 시작하고 작아짐(parts.js focRamp) */
const rdGain=t=>{const l=rdFacLv(t),e=devEff(t);return[Math.round(1+t.st.eng/40)+Math.round(l*.7),Math.round(3+t.st.eng/30)+l].map(v=>Math.max(1,Math.round(v*e)))};
const rdRoll=(a,b,l)=>Math.round(a+(b+.99-a)*Math.pow(Math.random(),1/(1+.35*l)));
const pcCost=(t,k)=>Math.round(30+t.pc[k]*.8),stCost=(t,k)=>Math.round(45+t.st[k]*1.1);
function pitPlan(t,di=0){const p=t.pc,base=1.3+(100-p.gun)*.016+(100-p.jack)*.006+(100-p.rel)*.004,err=Math.random()<(.02+.14*(1-avg(p)/100))*specF(t.st&&t.st['re'+di]);return{t:base+(err?rnd(1,2.6):0)+rnd(0,.25),err}}
/* 시설 (2026-12-20): R&D 센터 레벨이 오를수록 동시에 진행할 수 있는 개발 슬롯이 늘어난다. m.fac.rd = 레벨(없으면 0, 옛 세이브 그대로 호환)
   slots[레벨] = 최대 동시 개발 수 · cost[레벨] = 그 레벨에서 다음 레벨로 올리는 비용. 부품이 5종이라 5칸이면 전부 동시에 개발 가능 */
const RDF={max:5,slots:[2,3,4,5,6,7],cost:[150,300,520,850,1300]};
const rdFacLv=m=>Math.max(0,Math.min(RDF.max,((m.fac&&m.fac.rd)|0))),rdSlotMax=m=>RDF.slots[rdFacLv(m)];
function buyRdFac(){const m=ME(),lv=rdFacLv(m),c=RDF.cost[lv];if(lv>=RDF.max||m.money<c)return;m.money-=c;m.fac=m.fac||{};m.fac.rd=lv+1;save();facView()}
/* ATR(공기역학 테스트 제한): 공력 계열은 동시에 2건까지 */
const ATR={list:['aero','fw','rw','fl'],max:2};
const atrFull=(m,p)=>ATR.list.includes(p)&&m.proj.filter(q=>ATR.list.includes(q.p)).length>=ATR.max;
/* mul = 개발비 배율(설계 중점 단계·업그레이드 할인), ex = 개발 항목에 같이 저장할 값(f 중점 · up 업그레이드 대상) */
function startRD(p,mul,ex){if(atrFull(ME(),p))return;const m=ME(),c=Math.round(rdCost(m,p)*(mul||1));if(devAvail(m)<c||m.proj.length>=rdSlotMax(m)||m.proj.some(q=>q.p==p)||m.rd[p]>=99)return;const ov=c-devLeft(m);if(ov>0){const tot=Math.max(0,-(m.devBud-c)),maj=tot>capOf(m)*DEVR.minor,[cut,fine]=maj?DEVR.penMaj:DEVR.penMin;if(!confirm(`코스트 캡을 ${tot} 초과합니다 (${maj?'중대':'경미'}).\n시즌 종료 때 벌금 ${Math.round(tot*fine)}💰, 다음 시즌 캡 -${Math.round(tot*cut)}. 진행할까요?`))return}m.devBud-=c;const[a,b]=rdGain(m);m.proj.push({p,left:rdTime(m),t:rdTime(m),lo:a,hi:b,gain:rdRoll(a,b,rdFacLv(m)),...(ex||{})});save();rdView()}
function trainPC(k){const m=ME(),c=pcCost(m,k);if(m.money<c||m.pc[k]>=99)return;m.money-=c;m.pc[k]=Math.min(99,m.pc[k]+5);sync(m);save();facView()}
function upST(k){const m=ME(),c=stCost(m,k);if(m.money<c||m.st[k]>=99)return;m.money-=c;m.st[k]=Math.min(99,m.st[k]+5);save();facView()}
/* UI-5 ③ R&D 진행 표시 (화면만): q.t=시작 때 기간 · q.lo~q.hi=시작 때 예상 성과(옛 세이브엔 없어 현재 값으로 대체). 실제 성과 q.gain 은 화면에 쓰지 않음 */
const rdQ=(m,q)=>{const g=rdGain(m),t=Math.max(q.t||rdTime(m),q.left),lo=q.lo??g[0],hi=q.hi??g[1];return{t,done:t-q.left,pct:Math.round((t-q.left)/t*100),lo,hi}};
const rdSlotCards=m=>{const mx=rdSlotMax(m),tot=RDF.slots[RDF.max];/* 부품실의 스페어 카드처럼 슬롯을 칸으로 보여 준다: 진행 중 · 빈 칸 · 잠긴 칸(시설 레벨 필요) */
 return`<div class="dvs-row">${Array.from({length:tot},(_,i)=>{
  if(i>=mx){const need=RDF.slots.findIndex(n=>n>i);return`<div class="dvs lock" title="R&D 센터 Lv ${need} 에서 열려요 (시설)"><div class="dvs-h"><span>슬롯 ${i+1}</span><em>잠김</em></div><div class="dvs-b"><span class="dvs-ic">🔒</span><b>R&D 센터 Lv ${need}</b><span class="mut">시설에서 확장</span></div></div>`}
  const q=m.proj[i];
  if(!q)return`<div class="dvs emp"><div class="dvs-h"><span>슬롯 ${i+1}</span><em>비어 있음</em></div><div class="dvs-b"><span class="dvs-ic">＋</span><b>빈 슬롯</b><span class="mut">아래 목록에서 개발할 부품을 고르세요</span></div></div>`;
  const r=rdQ(m,q),v=m.rd[q.p];
  return`<div class="dvs on"><div class="dvs-h"><span>슬롯 ${i+1}</span><em>${q.left}경기 남음</em></div><div class="dvs-b"><span class="dvs-ic">${(typeof TLICO!='undefined'&&TLICO[WPART[q.p]?'aero':q.p])||'🔩'}</span><b>${partNm(q.p)}</b><span class="dvs-pg"><i style="width:${Math.max(6,r.pct)}%"></i></span><span class="mut">${r.done}/${r.t}경기 · 예상 +${r.lo}~${r.hi}</span><span>${rateTag(Math.min(99,v+r.lo))} ~ ${rateTag(Math.min(99,v+r.hi))}</span></div></div>`}).join('')}</div>`};
/* 시설 카드: R&D 센터 (기상 레이더 카드는 js/weather.js radarCardHTML) */
const rdFacCardHTML=m=>{const lv=rdFacLv(m),mx=RDF.max,c=RDF.cost[lv],can=lv<mx&&m.money>=c,row=i=>`<tr class="${i==lv?'me':''}"><td>Lv ${i}<td>동시 개발 ${RDF.slots[i]}칸<td>성능 +${rdGain({st:m.st,fac:{rd:i}}).join('~')} · 중점 손해 −${i*15}%<td class="mut">${i?RDF.cost[i-1]+'💰':'기본'}</tr>`;
 return`<div class="card"><h3>🧪 시설 · R&D 센터 <span class="mut">Lv ${lv}/${mx}</span></h3><p class="mut">레벨을 올릴수록 개발 슬롯이 늘고, 개발로 오르는 성능의 폭과 평균이 높아지며, 설계 중점의 손해는 늦게 시작해 작아집니다. 여러 부품을 한꺼번에 개발할 수도 있지만, 개발마다 비용이 먼저 들어갑니다.</p>
 <div class="pr"><b>R&D 센터</b><span class="bar"><i style="width:${lv/mx*100}%;background:#ffb347"></i></span><span>Lv ${lv}</span><span style="flex:1"></span><button ${can?'':'disabled'} onclick="buyRdFac()">${lv>=mx?'최대 레벨':'Lv '+(lv+1)+' 업그레이드 · '+c+'💰'}</button></div>
 <table class="rt rt2" style="margin-top:6px"><tr><th>레벨<th>개발 슬롯<th>비용</tr>${Array.from({length:mx+1},(_,i)=>row(i)).join('')}</table></div>`};
/* 개발 중인 부품 막대: 현재 값 + 예상 성과 구간(옅은 띠: 최소~최대) */
const rdBarQ=(m,q,k)=>{const v=m.rd[k],r=rdQ(m,q),a=Math.min(99-v,r.lo),b=Math.min(99-v,r.hi);return`<span class="bar" style="position:relative"><i style="width:${v}%;background:${rateCol(v)}"></i><i class="rdgh" style="left:${v}%;width:${a}%"></i><i class="rdgh x" style="left:${v+a}%;width:${Math.max(0,b-a)}%"></i></span>`};
function tickRD(all){const done=[];G.teams.forEach(t=>{if(t.me){t.proj=t.proj.filter(q=>{if(all||--q.left<=0){const v=t.rd[q.p],g=Math.min(99-v,rdAdd(t,q.p,q.gain));done.push(`${partNm(q.p)} +${g}`);return false}return true})}
else aiRdTick(t);sync(t)});return done}
/* 개발실 아이템 줄: 왼쪽 등급 배지와 막대 색(core.js RATE)으로 업그레이드 단계를 보여 줌. 설명은 마우스를 올리면 표시 */
const rdNext=v=>{const r=[...RATE].reverse().find(r=>r[0]>v);return r?`${r[1]}등급까지 ${r[0]-v}`:'최고 등급'};
const rdBtn=(label,cost,max,money,fn,blocked)=>{const off=max||blocked||money<cost,why=max?'':blocked||(money<cost?Math.ceil(cost-money)+' 부족':'');
 return`<button class="rdx-btn" ${off?'disabled':''} ${why?`title="${why}"`:''} onclick="${fn}">${max?'최대치':`<span>${label}</span><span>💰${cost}</span>`}</button>`};
function rdItem(name,desc,v,info,act,extra){const t=rateT(v);
 return`<div class="rdx-it" style="--rc:${t[2]}">
 <span class="rdx-g" title="${t[1]}등급 · ${t[3]} · ${rdNext(v)}">${t[1]}</span>
 <div class="rdx-md" title="${desc}"><div><b>${name}</b><span>${info||''}</span></div><span class="rdx-bar"><i style="width:${v}%"></i></span></div>
 <span class="rdx-v">${v}</span>${act}${extra||''}</div>`}
function rdView(){rdPages('car')}
function facView(){rdPages('fac')}
function rdPages(w){const m=ME();
const pt0=(1.3+(100-m.pc.gun)*.016+(100-m.pc.jack)*.006+(100-m.pc.rel)*.004).toFixed(2),err=Math.round((.02+.14*(1-avg(m.pc)/100))*100);
const ai=G.teams.filter(t=>!t.me),rk=k=>1+G.teams.filter(t=>t.rd[k]>m.rd[k]).length;
const x=n=>'×'+n.toFixed(2);
const fx={mech:'고장 확률 '+x(1.3-m.st.mech*.006),eng:`개발 ${rdTime(m)}경기 · +${rdGain(m).join('~')}`,pu:'마모 '+x(specF(m.st.pu)),ch:'마모 '+x(specF(m.st.ch)),ana:'세팅 개선 '+x(2-specF(m.st.ana)),re0:'피트 실수 '+x(specF(m.st.re0)),re1:'피트 실수 '+x(specF(m.st.re1))};
if(typeof trPS=='function'){fx.tc=`성공 확률 ${Math.round(trPS()*100)}%`;fx.fa=`보너스 확률 ${Math.round(trBS()*100)}%`}
const ic=(k,sp={})=>`<i class="tl-ic">${sp[k]||TLICO[k]||'🔩'}</i>`;
const rdIc=k=>partArt(k,'wic');
const carRow=([k,[n,d]])=>{const q=m.proj.find(q=>q.p==k),v=m.rd[k],rank=`리그 ${rk(k)}위`+(k=='cool'&&typeof coolF=='function'?` · 50℃ 마모 ×${coolF(m,50).toFixed(2)}`:'');
 if(q){const r=rdQ(m,q);return rdItem(rdIc(k)+n,d,v,rank,`<span class="rdx-on">${q.left}경기 남음</span>`,`<div class="rdx-dev"><span class="rdx-pg"><i style="width:${Math.max(6,r.pct)}%"></i></span><span>예상 +${r.lo}~${r.hi} → ${rateTag(Math.min(99,v+r.lo))} ~ ${rateTag(Math.min(99,v+r.hi))}</span></div>`)}
 return rdItem(rdIc(k)+n,d,v,rank,rdBtn('개발',rdCost(m,k),v>=99,devAvail(m),`openDesign('${k}')`,m.proj.length>=rdSlotMax(m)?'슬롯이 가득 참':atrFull(m,k)?'ATR 한도(공력 동시 2건)':''),rdPreview(m,k))};
const car=Object.entries(PART).map(e=>carRow(e)+(e[0]=='aero'&&m.rd.fw!=null?Object.entries(WPART).map(([k,[n,d]])=>carRow([k,['└ '+n,d]])).join(''):'')).join('');
const crew=Object.entries(CREW).map(([k,[n,d]])=>rdItem(ic(k)+n,d,m.pc[k],'',rdBtn('+5',pcCost(m,k),m.pc[k]>=99,m.money,`trainPC('${k}')`))).join('');
const staff=keys=>keys.filter(k=>STAFF[k]).map(k=>{const[n,d]=STAFF[k],v=m.st[k]??40;return rdItem(ic(k,TLSICO)+n,d,v,fx[k]||'',rdBtn('+5',stCost(m,k),v>=99,m.money,`upST('${k}')`))}).join('');
const panel=(title,note,body)=>`<div class="rdx-pn"><div class="rdx-sh"><h2>${title}</h2><p>${note}</p></div>${body}</div>`;
const lv=rdFacLv(m),mxs=rdSlotMax(m);
if(w=='car'){$('#app').innerHTML=`<div class="top"><h1>차량 설계</h1><div>💰 <b>${Math.round(m.money)}</b></div></div>
<div class="rdx">
<div class="rdx-sum"><button onclick="hub()">팀 본부로</button><button onclick="goTab('car','liv')">🎨 리버리</button>
<span>차량 종합 <b style="color:${rateCol(m.car)}">${m.car}</b></span><span>개발 슬롯 <b>${m.proj.length}/${mxs}</b></span><span>개발 기간 <b>${rdTime(m)}경기</b></span><span>예상 성과 <b>+${rdGain(m).join('~')}</b></span>
${rateLegend()}</div>
${panel('🧪 개발 슬롯',`R&D 센터 Lv ${lv}/${RDF.max} · 최대 ${mxs}칸`+(lv<RDF.max?' · <a href="#" onclick="goTab(\'fac\');return false">시설에서 확장 ›</a>':''),rdSlotCards(m))}
<div class="rdx-bt">${panel('🚗 차량 부품 개발',`${rdTime(m)}경기 · +${rdGain(m).join('~')}`,car)}
<div class="card"><h3>🆚 경쟁 팀 비교</h3><table class="rt"><tr><th>팀<th>⚙️ 엔진<th>🌬️ 공력<th>프론트윙<th>리어윙<th>플로어<th>🏎️ 섀시<th>🔋 배터리<th>❄️ 냉각<th>⏱️ 크루</tr>${[m,...ai].map(t=>`<tr class="${t.me?'me':''}"><td><span class="dot" style="background:${t.color}"></span>${tNm(t)}${cmpKeys().map(k=>`<td>${rateTag(rdVal(t,k))}`).join('')}<td>${rateTag(t.crew)}</tr>`).join('')}</table></div></div></div>`;return}
$('#app').innerHTML=`<div class="top"><h1>시설 · 스태프</h1><div>💰 <b>${Math.round(m.money)}</b></div></div>
<div class="rdx">
<div class="rdx-sum"><button onclick="hub()">팀 본부로</button>
<span>R&D 센터 <b>Lv ${lv}/${RDF.max}</b></span><span>기상 레이더 <b>Lv ${radarLv()}/${WXC.radar.max}</b></span><span>피트 정지 <b>${pt0}초</b></span><span>피트 실수 <b>${err}%</b></span>
${rateLegend()}</div>
<div class="rdx-bt">${rdFacCardHTML(m)}${radarCardHTML()}</div>
<div class="rdx-cols">
<div class="rdx-col">${panel('⏱️ 피트 크루',`정지 ${pt0}초`,crew)}</div>
<div class="rdx-col">${panel('👥 기술 스태프','급여 함께 상승',staff(['mech','eng','pu','ch','ana']))}</div>
<div class="rdx-col">${panel('🎓 레이스 · 선수 지원','급여 함께 상승',staff(['re0','re1','sc','tc','fa',...Object.keys(STAFF).filter(k=>!['mech','eng','pu','ch','ana','re0','re1','sc','tc','fa'].includes(k))]))}</div>
</div></div>`;injectNav('fac')}
function prof(d){for(const k of['brk','cor','ovt','def','wet','st','con','cmp','ene','rea'])if(d[k]==null)d[k]=Math.max(25,Math.min(95,Math.round(d.pace+rnd(-12,12))));d.age||=Math.round(rnd(19,33));d.tr||=pick(['공격형','안정형','균형형']);d.sal||=Math.round(d.pace*.4);d.yrs??=2;d.pot||=Math.min(95,Math.round(d.pace+(d.age<27?rnd(5,18):2)));return d}
let market=()=>[...Array(6)].map(()=>prof(mkDrv(rnd(48,76))));
const fee=d=>d.pace*2+(d.age<24?40:0);
function scout(i){const m=ME();if(m.money<15)return;m.money-=15;G.mk[i].seen=true;save();transfer()}
function refresh(){const m=ME();if(m.money<30)return;m.money-=30;G.mk=market();save();transfer()}
function renew(k){const m=ME(),d=m.drivers[k];if(m.money<d.sal*2)return;m.money-=d.sal*2;d.yrs=3;d.sal=Math.round(d.pace*.42);save();transfer()}
function hire(i,k){const m=ME(),n=G.mk[i],o=m.drivers[k],c=fee(n)+(o.yrs>0?o.sal*2:0);if(m.money<c||!confirm(`${o.name} 방출, ${n.name} 영입. 비용 ${c}💰`))return;m.money-=c;n.yrs=2;m.drivers[k]=n;G.mk.splice(i,1);save();transfer()}
function transfer(){const m=ME(),open=G.race==0,info=d=>`<td>${d.name}<div class="mut" style="font-size:12px">${sub(d)}</div><td>${d.age}<td>${d.tr}<td>${d.pace}<td>${d.tm}<td>${d.sal}`;
$('#app').innerHTML=`<div class="top"><h1>선수 · 이적 시장</h1><div>💰 <b>${Math.round(m.money)}</b></div></div><button onclick="hub()">팀 본부로</button><p class="mut">${open?'프리시즌: 영입과 재계약이 가능합니다.':'시즌 중에는 스카우팅만 가능합니다.'}</p>
<div class="card"><h3>내 드라이버</h3><table><tr><th>이름<th>나이<th>성향<th>페이스<th>타이어<th>급여<th>계약</tr>${m.drivers.map((d,k)=>`<tr>${info(d)}<td>${d.yrs}년 <button ${open?'':'disabled'} onclick="renew(${k})">재계약 ${d.sal*2}💰</button></tr>`).join('')}</table></div>
<div class="card"><h3>자유 계약 선수</h3><table><tr><th>이름<th>나이<th>성향<th>페이스<th>타이어<th>급여<th>잠재력<th>영입</tr>${G.mk.map((d,i)=>`<tr>${info(d)}<td>${d.seen?d.pot:`<button onclick="scout(${i})">스카우트 15</button>`}<td>${fee(d)}💰 ${[0,1].map(k=>`<button ${open?'':'disabled'} onclick="hire(${i},${k})">${m.drivers[k].name} 교체</button>`).join('')}</tr>`).join('')}</table><button onclick="refresh()">새 후보 찾기 30💰</button></div>`}
function age(){G.teams.forEach(t=>t.drivers=t.drivers.map(d=>{prof(d);d.age++;d.yrs--;for(const k of['brk','cor','ovt','def','wet','st','con','cmp','ene','rea'])d[k]=Math.max(25,Math.min(99,d[k]+(d.age<27?Math.round(rnd(0,3)):d.age>33?-Math.round(rnd(0,3)):Math.round(rnd(-1,1)))));if(d.age<27){d.pace=Math.min(d.pot,d.pace+Math.round(rnd(1,4)));d.tm=Math.min(95,d.tm+Math.round(rnd(1,3)))}else if(d.age>33)d.pace-=Math.round(rnd(1,4));
if(!t.me&&d.age>=38)return prof({...mkDrv(55),age:19});if(d.yrs<=0){d.yrs=1;d.sal=Math.round(d.sal*ECON.raise)}return d}));G.mk=market()}
const rows=it=>it.map(v=>`<tr><td>${v[0]}<td>${v[1]>0?'+':''}${v[1]}</tr>`).join('');
function results(){const _e=$('#intro');if(_e)_e.remove();cancelAnimationFrame(raf);if(R.ro)R.ro.disconnect();releaseRace();document.body.classList.remove("rc","notw","noside","nost");
const tn=TK().n,o=R.fin.concat([...R.dnf].reverse()),win=R.fin[0],wt=win?win.finT+win.pen/K:0,fl=o.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0];let tp=0,html='';
const rk=(a,f)=>{const m=new Map();[...a].sort((x,y)=>f(y)-f(x)).forEach((x,i)=>m.set(x,i+1));return m},allD=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))),tpt0=new Map(G.teams.map(t=>[t,t.pts])),dpt0=new Map(allD.map(x=>[x.d,x.d.pts])),tr0=rk(G.teams,t=>t.pts),dr0=rk(allD.map(x=>x.d),d=>d.pts);
o.forEach((c,i)=>{const fin=i<R.fin.length,p=fin?(PTS[i]||0):0;c.drv.pts+=p;c.team.pts+=p;if(c.pl)tp+=p;
const gd=fin&&c.gp?c.gp-(i+1):0,gch=!fin||!c.gp?'<span class="mut">–</span>':gd>0?'<span class="up">▲'+gd+'</span>':gd<0?'<span class="dn">▼'+(-gd)+'</span>':'<span class="mut">=</span>',gap=!fin?'<span class="mut">'+(c.dsq?'DSQ':'DNF')+'</span>':i==0?ft(wt):endL(c)<endL(win)?'+'+(endL(win)-endL(c))+'랩':'+'+((c.finT+c.pen/K-wt)*K).toFixed(3);
html+=`<tr class="${c.pl?'me':''}" style="${fin?'':'opacity:.55'}"><td class="pos">${fin?i+1:'–'}<td style="box-shadow:inset 4px 0 0 ${c.team.color}"><b>${c.drv.name}</b><div class="mut" style="font-size:12px">${tNm(c.team)}</div><td class="rpt ${!p?'p0':i<3?'p'+(i+1):p>=8?'pa':'pb'}">${p?'+'+p:'–'}<td class="rgp">${c.gp?"P"+c.gp:"–"} ${gch}<td>${gap}<td class="${c===fl?'fl':''}">${c.best?ft(c.best):'–'}${c===fl?' ⚡':''}<td>${c.pen||c.srv?(c.srv?'<span style="color:#4cc38a" title="피트에서 페널티 이행">이행 '+c.srv+'초</span>':'')+(c.srv&&c.pen?'<br>':'')+(c.pen?'<b style="color:#ff9a4d" title="기록에 가산">가산 +'+c.pen+'초</b>':''):'<span class="mut">–</span>'}</tr>`});
const tr1=rk(G.teams,t=>t.pts),dr1=rk(allD.map(x=>x.d),d=>d.pts),chg=(a,b)=>{const v=a-b;return v>0?`<span style="color:#4cc38a;font-weight:700">▲${v}</span>`:v<0?`<span style="color:#e5604d;font-weight:700">▼${-v}</span>`:'<span class="mut">–</span>'},gain=v=>v?`<span style="color:#4cc38a">+${v}</span>`:'<span class="mut">–</span>';
const stT=[...G.teams].sort((a,b)=>tr1.get(a)-tr1.get(b)).map(t=>`<tr class="${t.me?'me':''}"><td class="pos">${tr1.get(t)}<td>${chg(tr0.get(t),tr1.get(t))}<td style="box-shadow:inset 4px 0 0 ${t.color}"><b>${tNm(t)}</b><td><b>${t.pts}</b><td>${gain(t.pts-tpt0.get(t))}</tr>`).join('');
const stD=[...allD].sort((a,b)=>dr1.get(a.d)-dr1.get(b.d)).map(x=>`<tr class="${x.t.me?'me':''}"><td class="pos">${dr1.get(x.d)}<td>${chg(dr0.get(x.d),dr1.get(x.d))}<td style="box-shadow:inset 4px 0 0 ${x.t.color}"><b>${x.d.name}</b><div class="mut" style="font-size:12px">${tNm(x.t)}</div><td><b>${x.d.pts}</b><td>${gain(x.d.pts-dpt0.get(x.d))}</tr>`).join('');
const stHTML=`<div class="res-st"><div class="card"><h3>컨스트럭터 순위 · 시즌 누적</h3><div style="max-height:340px;overflow:auto"><table class="rt"><tr><th>#<th>변동<th>팀<th>점수<th>획득</tr>${stT}</table></div></div><div class="card"><h3>드라이버 순위 · 시즌 누적</h3><div style="max-height:340px;overflow:auto"><table class="rt"><tr><th>#<th>변동<th>드라이버<th>점수<th>획득</tr>${stD}</table></div></div></div>`;
const tm=G.teams.map(t=>{const ps=R.cars.filter(c=>c.team.name===t.name).flatMap(c=>c.pits.map(x=>({...x,c})));return{t,ps,best:ps.length?Math.min(...ps.map(x=>x.t)):1e9,avg:ps.length?ps.reduce((a,x)=>a+x.t,0)/ps.length:0,err:ps.filter(x=>x.err).length}}).sort((a,b)=>a.best-b.best);
const pitHTML=`<table class="rt"><tr><th>#<th>팀<th>최고<th>평균<th>횟수<th>실수<th>기록</tr>${tm.map((x,i)=>`<tr class="${x.t.me?'me':''}"><td class="pos">${x.ps.length?i+1:'–'}<td style="box-shadow:inset 4px 0 0 ${x.t.color}"><b>${tNm(x.t)}</b><td class="${i==0&&x.ps.length?'fl':''}">${x.ps.length?x.best.toFixed(2)+'s':'–'}<td>${x.ps.length?x.avg.toFixed(2)+'s':'–'}<td>${x.ps.length}<td>${x.err?'<span style="color:#e5604d">'+x.err+'</span>':'–'}<td class="mut" style="font-size:12px">${x.ps.map(q=>q.c.code+' L'+q.l+' '+q.t.toFixed(2)+(q.err?'⚠':'')).join(' · ')||'–'}</tr>`).join('')}</table>`;
const f=settle(tp);G.race++;G.wk=null;delete G.grid;save();
const pn=R.rcl.filter(e=>e.s||e.k).length,wn=R.rcl.length-pn;
$('#app').innerHTML=`<div class="res"><div class="res-hd"><h1>R${G.race} 결과</h1><span class="mut">${tn}</span><button class="big" onclick="hub()">팀 본부로</button></div>
<div class="chips"><div class="chip"><span class="mut">우승</span><b>${win?win.drv.name:'–'}</b><span class="mut">${win?tShort(win.team)+' · '+ft(wt):''}</span></div>
<div class="chip"><span class="mut">최고 랩</span><b class="fl">${fl?ft(fl.best):'–'}</b><span class="mut">${fl?fl.drv.name:''}</span></div>
<div class="chip"><span class="mut">내 팀 득점</span><b>+${tp}</b><span class="mut">${R.pl.map(c=>{const i=o.indexOf(c);return c.code+' '+(i<R.fin.length?'P'+(i+1):'DNF')}).join(' · ')}</span></div>
<div class="chip"><span class="mut">페널티 / 경고</span><b>${pn}건 / ${wn}건</b><span class="mut">피트에서 이행하지 못한 페널티만 기록에 가산</span></div>
<div class="chip"><span class="mut">이번 경기 손익</span><b style="color:${f.sum<0?'#e5604d':'#4cc38a'}">💰 ${f.sum>0?'+':''}${f.sum}</b><span class="mut">보유 ${Math.round(ME().money).toLocaleString()}</span></div></div>
<div class="res-main"><div class="card res-fin"><h3>최종 순위</h3><table class="rt"><tr><th>#<th>드라이버<th>점수<th>출발<th>격차<th>베스트 랩<th>페널티</tr>${html}</table></div>
<div class="res-col">${stHTML}</div>
<div class="res-col"><div class="card"><h3>이번 경기 정산</h3><table class="rt">${rows(f.it)}</table><p><b>이번 경기 손익 💰 ${f.sum>0?'+':''}${f.sum}</b></p></div></div></div>
<div class="res-bot"><div class="card"><h3>피트스톱 순위 · 팀 최고 기록</h3>${pitHTML}</div><div class="card res-rc"><h3>레이스 컨트롤 · 경고/페널티</h3>${R.rcl.length?`<table class="rt"><tr><th>랩<th>드라이버<th>위반<th>조치</tr>${R.rcl.map(e=>`<tr class="${e.c.pl?'me':''}"><td>${e.l}<td>${e.c.drv.name}<td>${e.why}${e.pp?' <span class="mut">· 벌점 '+e.pp+(e.c.drv.reserve?'':' (누적 '+lpSum(e.c.drv)+')')+'</span>':''}<td>${e.k?'<b style="color:#ff5a4d">'+(e.k=='DSQ'?'실격':SANC[e.k])+'</b>':e.s?'<b style="color:#ff9a4d">+'+e.s+'초</b>':'<span style="color:#f5d142">경고</span>'}</tr>`).join('')}</table>`:'<p class="mut">이번 레이스에는 경고나 페널티가 없었습니다.</p>'}</div></div>
<div class="card"><h3>레이스 데이터</h3><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${gtabs('rt','resTab')}</div><div id="rl" class="mut" style="margin-bottom:4px"></div><canvas id="rc" width="900" height="340" style="background:#10151f;width:100%"></canvas><div id="rv" style="min-height:22px;margin-top:6px;font-size:12px"></div><p class="mut" style="font-size:12px;margin:4px 0">그래프 위에 마우스를 올리면 해당 랩의 수치가 표시됩니다. 아래 표에서 전 드라이버의 랩별 수치를 볼 수 있습니다.</p><div id="rtab" style="max-height:440px;overflow:auto;border:1px solid var(--line);border-radius:10px"></div></div></div>`;
{const cv=$('#rc');cv.width=Math.max(600,cv.clientWidth)}resTab('lap')}
/* ======================================================================
   v7 · 메뉴 개편 · 구단 명성 · 기록실 DB · JSON 저장/불러오기
   ====================================================================== */
const E=s=>String(s??'').replace(/[<>&"']/g,''),CL=c=>/^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#888',fmtN=n=>Math.round(n||0).toLocaleString('ko-KR'),sgn=v=>v>0?'+'+v:''+v;
const dotT=(c,n)=>`<span class="dot" style="background:${CL(c)}"></span>${E(n)}`;
const dotTS=(c,n,o)=>`<span class="dot" style="background:${CL(c)}"></span>${tNm(n,o)}`;   /* 팀 이름용: 약칭 + 마우스 올리면 풀네임 */


/* 레이스카 성능 패널: 부품 수치를 주행 특성으로 환산해 리그 순위와 함께 보여 줌 (화면 전용) */
const CARPERF=[['최고 속도',r=>r.eng-.4*((r.rw??r.aero)-r.aero),'엔진 · 리어윙'],['가속',r=>r.eng*.55+r.bat*.25+r.chs*.2,'엔진 · 배터리 · 섀시'],['코너 다운포스',r=>r.fw==null?r.aero:.3*r.fw+.25*r.rw+.45*r.fl,'프론트윙 · 리어윙 · 플로어'],['더티 에어 대응',r=>(r.fl??r.aero)*.75+r.chs*.25,'플로어 · 섀시'],['제동 · 타이어 관리',r=>r.chs,'섀시'],['오버테이크 출력',r=>r.bat,'배터리'],['냉각',r=>r.cool??50,'냉각']];
const perfOf=(rd,f)=>Math.max(0,Math.min(100,Math.round(f(rd))));
function perfCard(){const m=ME(),N=G.teams.length;return`<div class="card pf"><h3>🏎️ 레이스카 성능 <span class="mut">수치 · 리그 평균 대비 · 1위 값 · ${N}팀 중 순위</span></h3>${CARPERF.map(([n,f,s],i)=>{const v=Math.max(0,Math.min(100,Math.round(f(m.rd)+(typeof focRow=='function'?focRow(m)[i]:0)))),all=G.teams.map(t=>t.me?v:perfOf(t.rd,f)),d=v-Math.round(all.reduce((a,x)=>a+x,0)/N),rk=1+all.filter(x=>x>v).length;return`<div class="pf-r"><span>${n}<small class="mut">${s}</small></span><span class="pf-b"><i style="width:${v}%;background:${rateCol(v)}"></i></span><b>${v}</b><em class="${d>0?'up':d<0?'dn':''}">${d>0?'+':''}${d}</em><em>${Math.max(...all)}</em><em>${rk}위</em></div>`}).join('')}</div>`}
/* 개발 완료 시 성능 항목이 얼마나 오르는지 (최소~최대 예상) */
function rdPreview(m,k){const g=rdGain(m),sim=x=>{const rd={...m.rd},ks=k=='aero'&&rd.fw!=null?AERO3:[k];ks.forEach(j=>rd[j]=Math.min(99,rd[j]+x));if(rd.fw!=null&&(k=='aero'||AERO3.includes(k)))rd.aero=Math.round(AERO3.reduce((a,j)=>a+rd[j],0)/3);return rd},lo=sim(g[0]),hi=sim(g[1]);
 const L=CARPERF.map(([n,f])=>{const v=perfOf(m.rd,f),a=perfOf(lo,f)-v,b=perfOf(hi,f)-v,s=x=>(x>0?'+':'')+x;return a||b?`<span class="${b<0?'dn':''}">${n} ${a==b?s(a):s(a)+'~'+s(b)}</span>`:''}).join('');return`<div class="rdx-fx">${L||'<span>주행 성능 항목 변화 없음</span>'}</div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);const s=document.querySelector('#app .rdx-sum');if(s)s.insertAdjacentHTML('afterend',perfCard())}}
