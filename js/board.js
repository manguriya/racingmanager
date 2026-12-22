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
