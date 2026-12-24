/* ---------- 시즌 기술 규정 · 누적 데이터 · AI 개발 밸런스 ----------
   새 시즌마다 차 성능이 '기준 성능'(base) 쪽으로 돌아간다. 남는 비율은 그해 규정, 구단 연구(team.res)로 정해진다.
   누적 데이터(team.data 0~100)는 지난 시즌 수준(team.peak)까지의 재개발을 빠르게 한다. 고성능 구간은 성장이 둔해진다.
   세이브(선택 필드): G.reg · G.regNext · G.regIntro · team.data · team.peak · team.tech · news.d */
const RG={base:50,resKeep:.15,resLift:4,resCarry:.5,softAt:75,softMin:.3,reuse:.15,reuseData:.0025,raceData:1.5,era:4,
  ai:{min:2.3,span:4.5,grow:.3,growMax:6,q:[.8,1,1.15]}};
const RGT={
  stable:{n:'안정 규정',keep:.65,cut:[],low:.65,dk:.92,txt:'큰 변화 없이 지난 시즌 규정이 다듬어졌습니다. 작년 차의 설계를 가장 많이 이어 갈 수 있는 해입니다.'},
  aero:{n:'공력 규정 개정',keep:.65,cut:['fw','rw','fl','aero'],low:.35,dk:.85,txt:'다운포스를 제한하는 새 공력 규정이 적용됩니다. 프론트 윙 · 리어 윙 · 플로어는 상당 부분 새로 설계해야 합니다.'},
  pu:{n:'파워유닛 규정 개정',keep:.65,cut:['eng','bat'],low:.35,dk:.85,txt:'연료 유량과 전기 출력 규정이 바뀝니다. 엔진과 배터리의 개발 이득이 크게 줄어듭니다.'},
  chs:{n:'차체 · 안전 규정 개정',keep:.65,cut:['chs','cool'],low:.35,dk:.85,txt:'최소 중량과 충돌 안전 기준이 강화됩니다. 섀시와 냉각 계통을 다시 설계해야 합니다.'},
  era:{n:'대규정 개편',keep:.3,cut:[],low:.3,dk:.65,txt:'차량 규정이 통째로 바뀌는 해입니다. 모든 부품이 기준 성능 가까이에서 다시 출발해 팀 순위가 크게 흔들릴 수 있습니다.'}};
const rgNm=k=>k==='aero'?'공력':(PART[k]||WPART[k]||[k])[0];
const rgKeys=t=>Object.keys(t.rd).filter(k=>typeof t.rd[k]=='number'&&!(k=='aero'&&t.rd.fw!=null));
const rgKind=(type,k)=>RGT[type].cut.includes(k)?RGT[type].low:RGT[type].keep;
const rgPick=s=>(s-1)%RG.era===0?'era':pick(['stable','aero','pu','chs'].filter(k=>k!==(G.reg&&G.reg.type)));
const rgReuse=t=>RG.reuse+RG.reuseData*(t.data||0);
/* 개발 성과 보정: 데이터 재활용 · 고성능 체감. 소수점은 확률로 올림 */
function regGain(t,p,g){const v=t.rd[p];if(v==null||g<=0)return g;let m=1;
  if(t.peak&&v<(t.peak[p]||0))m+=rgReuse(t);
  if(v>=RG.softAt)m*=Math.max(RG.softMin,1-(v-RG.softAt)/30);
  const x=g*m,f=Math.floor(x);return f+(Math.random()<x-f?1:0)}

/* ---- AI 개발: 시즌 목표량을 경기 수로 나눠 올린다 (경기 수가 달라도 시즌 성장량은 같음) ---- */
const aiTech=t=>t.tech??(t.tech=Math.random());
const aiSeasonGain=t=>(RG.ai.min+RG.ai.span*aiTech(t)+Math.min(G.season-1,RG.ai.growMax)*RG.ai.grow)*RG.ai.q[Math.max(0,Math.min(2,AIQ()))];
aiRdTick=function(t){const per=aiSeasonGain(t)/RACES;rgKeys(t).forEach(p=>{if(p==='cool')return;const x=per*rnd(.6,1.4),f=Math.floor(x),g=f+(Math.random()<x-f?1:0);if(g)t.rd[p]=Math.min(99,t.rd[p]+regGain(t,p,g))});rdDerive(t)/* rdAdd 를 거치면 엔진 따라잡기가 경기마다 겹쳐서 직접 더함 */;aiCool(t,1)};
{const f=aiSeasonGrow;aiSeasonGrow=function(t){const rd={...t.rd};f.apply(this,arguments);Object.assign(t.rd,rd)}}/* 크루·스태프·선수 성장만 남기고 부품은 규정 적용에 맡긴다 */

/* ---- 운영 규정 (S4-3 변경 풀): 타이어 마모 · 타이어 세트 수 · 페널티 배율. 모든 팀에 똑같이 적용.
   G.reg.sport / G.regNext.sport (선택 필드, 없으면 'std'). 예고에 없던 시즌은 바꾸지 않는다.
   TIRE · TSET · RULES 를 늘 기본값에서 다시 계산하므로 슬롯을 바꿔도 남지 않는다. 조정값: RGS ---- */
const RGS={wear:1.15,softCut:2,pen:1.5};
const RGSP={std:{n:'운영 규정 유지',txt:'타이어와 페널티 규정은 기본 그대로입니다.'},
  wear:{n:'타이어 마모 강화',txt:`타이어 공급 규격이 바뀌어 모든 마른·젖은 타이어가 ${Math.round((RGS.wear-1)*100)}% 더 빨리 닳습니다.`},
  sets:{n:'타이어 세트 축소',txt:`주말에 받는 소프트 타이어가 ${TSET.S}세트에서 ${TSET.S-RGS.softCut}세트로 줄어듭니다.`},
  pen:{n:'페널티 강화',txt:`주행·피트 위반의 시간 페널티가 ${RGS.pen}배가 됩니다. 의무 피트·타이어 2종 미이행은 그대로입니다.`}};
const RGPEN=[['def','s'],['cut','s'],['sqz','s'],['dive','s'],['brk','s'],['apx','s'],['apx','s2'],['sbs','s'],['blue','s'],['adv','s'],['pitLine','s'],['unsafe','s'],['touch','s'],['dt','late'],['sg','late']];
const RGBASE={w:Object.fromEntries(Object.entries(TIRE).map(([k,v])=>[k,v.w])),soft:TSET.S,pen:RGPEN.map(([a,b])=>RULES[a][b])};
const rgSport=()=>(typeof G!='undefined'&&G&&G.reg&&RGSP[G.reg.sport])?G.reg.sport:'std';
function rgSportApply(){const s=rgSport();
  for(const k in RGBASE.w)TIRE[k].w=RGBASE.w[k]*(s=='wear'?RGS.wear:1);
  TSET.S=RGBASE.soft-(s=='sets'?RGS.softCut:0);
  RGPEN.forEach(([a,b],i)=>RULES[a][b]=Math.round(RGBASE.pen[i]*(s=='pen'?RGS.pen:1)))}
/* 유지 40% · 나머지 셋 중 하나 (직전 시즌과 같은 변경은 연달아 나오지 않음) */
const rgSportPick=prev=>Math.random()<.4?'std':pick(['wear','sets','pen'].filter(k=>k!==prev));
{const f=ensure;ensure=function(){const r=f.apply(this,arguments);rgSportApply();return r}}

/* ---- 새 시즌 규정 적용 + 보고서 ---- */
function regApply(type,sport){const R=RGT[type],me=ME();let rep=null;
  G.teams.forEach(t=>{const res=(t.res||0)/100,keys=rgKeys(t),before={...t.rd},car=t.car;
    t.peak={...t.rd};
    keys.forEach(k=>{const keep=Math.min(.9,rgKind(type,k)+RG.resKeep*res);t.rd[k]=Math.max(1,Math.min(99,Math.round(RG.base+(t.rd[k]-RG.base)*keep+RG.resLift*res)))});
    rdDerive(t);sync(t);
    const data=t.data||0;
    if(t===me)rep={res:Math.round(res*100),data:Math.round(data),reuse:Math.round((RG.reuse+RG.reuseData*data*R.dk)*100),car:[car,t.car],
      parts:keys.map(k=>[rgNm(k),before[k],t.rd[k],Math.round(Math.min(.9,rgKind(type,k)+RG.resKeep*res)*100)])};
    t.data=data*R.dk;t.res=(t.res||0)*RG.resCarry;
    if(!t.me)t.tech=Math.max(0,Math.min(1,aiTech(t)+rnd(-.2,.2)))});
  rep.type=type;rep.order=[...G.teams].sort((a,b)=>b.car-a.car).map(t=>[t.name,Math.round(t.car),!!t.me]);
  rep.sport=RGSP[sport]?sport:'std';G.reg={s:G.season,type,sport:rep.sport};G.regNext=null;rgSportApply();return rep}
function regPost(txt,d){tlNews(txt,true,'reg');G.news[0].d=d}
{const ns=nextSeason;nextSeason=function(){const nx=G.regNext;const r=ns.apply(this,arguments);tlInit();
  const type=nx&&nx.s===G.season?nx.type:rgPick(G.season);
  G.teams.forEach(t=>{if(!t.me)t.res=Math.max(0,Math.min(40,t.st.eng*.3+rnd(-8,10)))});
  const rep=regApply(type,nx&&nx.s===G.season?nx.sport:'std');G.mk.forEach(d=>d.pts=0);G.off=null;
  regPost(`📜 시즌 ${G.season} 기술 규정 발표 — ${RGT[type].n}${rep.sport!='std'?' · '+RGSP[rep.sport].n:''}`,{k:'reg',...rep});save();pre();return r}}
/* 시즌 첫 소개 · 여름에 다음 시즌 규정 예고 */
function regNotices(){if(!G||!G.teams||!ME())return;tlInit();let dirty=false;
  if(!G.regIntro){G.regIntro=1;dirty=true;if(!G.reg)regPost(`📜 시즌 ${G.season} 운영 안내 — 기술 규정과 연구·데이터`,{k:'intro'})}
  if(G.race>=Math.floor(RACES/2)&&!(G.regNext&&G.regNext.s===G.season+1)){const type=rgPick(G.season+1),sport=rgSportPick(rgSport());G.regNext={s:G.season+1,type,sport};dirty=true;
    regPost(`📣 시즌 ${G.season+1} 규정 예고 — ${RGT[type].n}${sport!='std'?' · '+RGSP[sport].n:''}`,{k:'next',type,sport})}
  if(dirty)save()}
{const vs=viewSeason;viewSeason=function(){regNotices();return vs.apply(this,arguments)}}
/* 경기마다 누적 데이터 증가 (내 팀은 데이터 분석가 능력에 따라) */
EV.on('race:settle',function rgData(){G.teams.forEach(t=>{const a=(t.st&&t.st.ana)||50;t.data=Math.min(100,(t.data||0)+RG.raceData*(.5+a/100))})},210,'규정: 누적 데이터');
/* 차량 설계 화면: 이번 규정과 데이터 효과 */
function regCardHTML(){const m=ME(),R=G.reg&&RGT[G.reg.type],N=G.regNext&&RGT[G.regNext.type];
  return`<div class="card"><h3>📜 ${R?R.n:'기본 규정'} <span class="mut">시즌 ${G.season}</span></h3><div class="wtb"><span>누적 데이터</span><i><u style="width:${m.data||0}%"></u></i><b>${Math.round(m.data||0)} / 100</b></div>
  <p>${m.peak?`지난 시즌 수준을 되찾는 개발은 성과 <b>+${Math.round(rgReuse(m)*100)}%</b>. `:'데이터는 경기를 치를수록 쌓이고, 다음 시즌 재개발을 빠르게 합니다. '}성능 ${RG.softAt} 이상은 개발 성과가 점점 줄어듭니다.</p>
  ${rgSport()!='std'?`<p><b>${RGSP[rgSport()].n}</b> — ${RGSP[rgSport()].txt}</p>`:''}
  ${N?`<p class="mut">다음 시즌 예고: <b>${N.n}${G.regNext.sport&&G.regNext.sport!='std'?' · '+RGSP[G.regNext.sport].n:''}</b> (연구 수준을 올려 두면 손실이 줄어요)</p>`:''}</div>`}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);document.querySelector('#app .rdx-sum')?.insertAdjacentHTML('afterend',regCardHTML())}}
