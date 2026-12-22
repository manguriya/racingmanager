/* ---------- 🏛️ 이사회 · 시즌 목표 (S4-1) ----------
   G.board = {s, exp(기대 순위), cash(시즌 말 자금 목표), warn(경고 누적), res(시즌 평가)}
   처음 쓸 때 만드는 필드라 SAVE_VERSION 은 그대로. 시즌 첫 경기 전에만 새로 만들므로
   시즌 중간의 옛 세이브는 다음 시즌부터 시작한다. 스폰서의 시즌 목표(sponsor.js)와는 별개. 해임은 없음. */
/* 조정값 (임시) */
const BD={money:60,per:20,over:1.5,rep:20,repMiss:-10,cashRep:8,cashMiss:-5,cashRate:.5,cashMin:100,sp:.1,spMax:2};
const bdNow=()=>G&&G.board&&G.board.s===G.season?G.board:null;
const bdPos=()=>[...G.teams].sort((a,b)=>b.pts-a.pts).indexOf(ME())+1;
/* 스폰서 협상력: 경고 1회마다 새 계약금 −10% (최대 2회) */
const bdSpon=()=>1-Math.min((G&&G.board&&G.board.warn)||0,BD.spMax)*BD.sp;
const bdMoney=(exp,pos)=>Math.round((BD.money+BD.per*(G.teams.length-exp))*(pos<=exp-2?BD.over:1));
function bdInit(){if(!G||!G.teams||G.race!==0||bdNow())return;
  const str=t=>t.car+t.drivers.reduce((a,d)=>a+(d?d.pace:0),0)/2;
  const rank=[...G.teams].sort((a,b)=>str(b)-str(a)||(a.me?-1:b.me?1:0)).indexOf(ME())+1,
    exp=Math.max(1,Math.min(G.teams.length-1,rank)),
    cash=Math.max(BD.cashMin,Math.round(ME().money*BD.cashRate/50)*50);
  G.board={s:G.season,exp,cash,warn:(G.board&&G.board.warn)||0,res:null};
  tlNews(`🏛️ 이사회 시즌 목표 — 컨스트럭터 ${exp}위 이내 · 시즌 말 자금 ${cash} 이상`,true,'club')}
{const f=ensure;ensure=function(){const r=f.apply(this,arguments);try{bdInit()}catch(e){console.error(e)}return r}}

/* ---- 평가 ---- */
/* 순위 보상금은 마지막 경기 정산 항목으로 넣어 재무 요약에도 잡히게 한다 */
EV.on('settle:income',function bdPay(e){const b=bdNow();if(!b||!e.last)return;const pos=bdPos();
  if(pos<=b.exp)e.add('이사회 목표 달성 보상',bdMoney(b.exp,pos),'prize')},10,'이사회: 시즌 보상');
EV.on('race:settle',function bdJudge(e){const b=bdNow();if(!b)return;const pos=bdPos();
  if(!e.last){if(e.round===Math.ceil(RACES/2))tlNews(`🏛️ 이사회 중간 평가 — 현재 ${pos}위 / 목표 ${b.exp}위 · ${pos<=b.exp?'순조롭습니다':'분발이 필요합니다'}`,true,'club');return}
  if(b.res)return;
  const ok=pos<=b.exp,money=Math.round(ME().money),cashOk=money>=b.cash,
    rep=(ok?Math.round(BD.rep*(pos<=b.exp-2?BD.over:1)):BD.repMiss)+(cashOk?BD.cashRep:BD.cashMiss);
  b.warn=Math.max(0,b.warn+(ok?-1:1));
  repAdd(ME(),rep,'이사회 시즌 평가');
  b.res={pos,ok,money,cashOk,pay:ok?bdMoney(b.exp,pos):0};
  tlNews(`🏛️ 이사회 시즌 평가 — 순위 ${pos}위 (${ok?'달성':'미달 · 경고'}) · 자금 ${money} (${cashOk?'달성':'미달'})`,true,'club')},150,'이사회: 시즌 평가');

/* ---- 화면 ---- */
function bdLine(label,goal,now,ok){return`<tr><td>${label}<td>${goal}<td>${now}<td><b style="color:${ok?'#4cc38a':'#e5604d'}">${ok?'달성':'미달'}</b></tr>`}
function bdCard(b){const r=b.res,pos=r?r.pos:bdPos(),money=r?r.money:Math.round(ME().money),
  started=r||G.race>0;
  return`<div class="card"><h3>🏛️ 이사회 시즌 목표 <span class="mut">시즌 ${b.s}${r?' · 평가 완료':''}</span></h3>
<div class="tw"><table class="rt rt2"><tr><th>항목<th>목표<th>${r?'결과':'현재'}<th>${r?'평가':'상태'}</tr>
${started?bdLine('컨스트럭터 순위',b.exp+'위 이내',pos+'위',pos<=b.exp):`<tr><td>컨스트럭터 순위<td>${b.exp}위 이내<td>–<td class="mut">시즌 전</tr>`}
${bdLine('시즌 말 자금',b.cash+' 이상',money,money>=b.cash)}</table></div>
<p class="mut" style="font-size:12px;margin:6px 0 0">${r?(r.ok?`달성 보상 ${r.pay}💰 지급`:'순위 목표 미달 — 경고'):`순위 달성 보상 약 ${bdMoney(b.exp,b.exp)}💰 · 명성 +${BD.rep}`}${b.warn?` · <b style="color:var(--bad)">경고 ${b.warn}회 — 새 스폰서 계약금 −${Math.round((1-bdSpon())*100)}%</b>`:''}</p></div>`}
{const f=viewSeason;viewSeason=function(sub){const r=f.apply(this,arguments);const b=bdNow(),t=document.querySelector('#app>.top');
  if((!sub||sub==='ov')&&b&&t)t.insertAdjacentHTML('afterend',bdCard(b));return r}}
{const f=viewTeam;viewTeam=function(sub){const r=f.apply(this,arguments);const b=bdNow();
  if((!sub||sub==='ov')&&b)$('#app').insertAdjacentHTML('beforeend',bdCard(b));return r}}

/* ---- 시즌 결산(G.reports)에 남기기 ---- */
{const f=settle;settle=function(){const last=G.race+1>=RACES,r=f.apply(this,arguments),p=(G.reports||[])[0],b=bdNow();
  if(last&&p&&p.s===G.season&&b&&b.res){p.bd={exp:b.exp,cash:b.cash,...b.res};save()}return r}}
{const f=viewReport;viewReport=function(s){const r=f.apply(this,arguments),L=G.reports||[],p=L.find(x=>x.s==s)||L[0],d=p&&p.bd;
  if(d)$('#app').insertAdjacentHTML('beforeend',`<div class="card"><h3>🏛️ 이사회 평가</h3><div class="tw"><table class="rt rt2"><tr><th>항목<th>목표<th>결과<th>평가</tr>${bdLine('컨스트럭터 순위',d.exp+'위 이내',d.pos+'위',d.ok)}${bdLine('시즌 말 자금',d.cash+' 이상',d.money,d.cashOk)}</table></div></div>`);return r}}

/* ---------- 🎯 경기별 드라이버 개인 목표 (5단계) ----------
   전략 화면에서 드라이버마다 고르고, 레이스 시작 때 R.bdg 로 고정. 선택은 G.wk.goal (lazy, 주말과 함께 지워짐).
   기대 순위 = (전력 순위 + 출발 순위) / 2. 여기서 +4 · +2 · 0 · −2 · −4 가 1~5단계 목표. 리타이어·실격은 실패. */
/* 조정값 (임시): [이름, 성공 보너스, 실패 벌금, 성공 명성, 실패 명성] */
const BDG=[['안정',10,20,1,-3],['무난',18,18,1,-2],['표준',30,15,2,-2],['도전',48,12,3,-1],['극한',75,10,5,-1]];
const bdStr=c=>c.team.car+c.drv.pace;
function bdTargets(c,g){const n=g.length,rank=[...g].sort((a,b)=>bdStr(b)-bdStr(a)||(a.pl?-1:b.pl?1:0)).indexOf(c)+1,
  e=Math.round((rank+g.indexOf(c)+1)/2),t=[4,2,0,-2,-4].map(d=>e+d);
  /* 5단계가 모두 다른 순위가 되게: 1 ≤ 목표 ≤ 출전 수−1, 단계가 오를수록 엄격 */
  t[0]=Math.min(t[0],n-1);for(let i=1;i<5;i++)t[i]=Math.min(t[i],t[i-1]-1);
  for(let i=4;i>=0;i--)t[i]=Math.max(t[i],i<4?t[i+1]+1:1);return t}
const bdLv=di=>(G.wk&&G.wk.goal&&G.wk.goal[di])||3;
function bdPick(di,lv){if(!G.wk)return;(G.wk.goal||(G.wk.goal=[3,3]))[di]=lv;save();bdDraw()}
function bdPickHTML(){const g=G.grid||[];
  return g.filter(c=>c.pl).sort((a,b)=>a.di-b.di).map(c=>{const t=bdTargets(c,g),lv=bdLv(c.di),L=BDG[lv-1];
    return`<div class="bdg"><div><b>${E(c.drv.name)}</b> <span class="mut">출발 P${g.indexOf(c)+1}</span></div>
<div class="bdg-b">${BDG.map((x,i)=>`<button class="${lv===i+1?'on':''}" onclick="bdPick(${c.di},${i+1})"><b>${x[0]}</b><span>P${t[i]} 이내</span></button>`).join('')}</div>
<div class="bdg-r">성공 <b style="color:#4cc38a">+${L[1]}💰 · 명성 +${L[3]}</b> / 실패 <b style="color:#e5604d">−${L[2]}💰 · 명성 ${L[4]}</b></div></div>`}).join('')}
function bdDraw(){const el=$('#bdg');if(el)el.innerHTML=bdPickHTML()}
{const f=prepView;prepView=function(){const r=f.apply(this,arguments),el=document.querySelector('#app .stv-r');
  if(el){el.insertAdjacentHTML('afterbegin',`<div class="card"><h3>🎯 이사회 경기 목표 <span class="mut" style="font-size:12px">드라이버별 선택 · 레이스를 시작하면 고정</span></h3><div id="bdg"></div></div>`);bdDraw()}return r}}
{const f=startRace;startRace=function(){const old=typeof R!=='undefined'?R:null,g=(G.grid||[]).slice(),
  picks=g.filter(c=>c.pl).map(c=>({di:c.di,lv:bdLv(c.di),pos:bdTargets(c,g)[bdLv(c.di)-1]})),r=f.apply(this,arguments);
  if(typeof R!=='undefined'&&R&&R!==old)R.bdg=picks;return r}}
/* 결과: R.bdg 마다 성공 여부 */
const bdResults=()=>((typeof R!=='undefined'&&R&&R.bdg)||[]).map(p=>{const c=R.pl.find(x=>x.di===p.di);if(!c)return null;
  const at=R.fin.indexOf(c)+1,ok=at>0&&at<=p.pos,L=BDG[p.lv-1];
  return{name:c.drv.name,lv:L[0],pos:p.pos,at,ok,money:ok?L[1]:-L[2],rep:ok?L[3]:L[4]}}).filter(Boolean);
EV.on('settle:income',function bdRacePay(e){for(const x of bdResults())
  e.add(`경기 목표 ${x.ok?'성공':'실패'} (${x.name} · ${x.lv} P${x.pos} 이내)`,x.money,'prize')},5,'이사회: 경기 목표 정산');
EV.on('race:settle',function bdRaceRep(){for(const x of bdResults()){repAdd(ME(),x.rep,`경기 목표 ${x.ok?'성공':'실패'} (${x.name})`);
  tlNews(`🎯 ${x.name} 경기 목표 ${x.ok?'성공':'실패'} — ${x.lv} P${x.pos} 이내 → ${x.at?'P'+x.at:'리타이어'} (${x.money>0?'+':'−'}${Math.abs(x.money)})`,true,'club')}
  if(R)R.bdg=null},160,'이사회: 경기 목표 평가');
