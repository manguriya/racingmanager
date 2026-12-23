/* ---------- 📨 소식함 (S4-5 1차) ----------
   저장은 기존 시장 소식 G.news 를 함께 씀(항목에 분류 c 추가, 최근 IB.max 건). 읽은 위치는 G.ibRead.
   둘 다 '처음 쓸 때 만드는' 필드라 SAVE_VERSION 은 그대로. c 가 없는 옛 소식은 이적 · 선수로 본다. */
const IB={max:120,f:'all'};
/* 분류: [이름, 색, 바로가기 탭, 하위 탭, 버튼 글자] */
const IBC={race:['경기','#6fd3ff','season','res','경기 결과'],mkt:['이적 · 선수','#4cc38a','drv','mkt','이적 시장'],
  fin:['재정 · 스폰서','#ffb43a','spon','ct','스폰서'],car:['차량 개발','#b58cff','car','dev','차량 설계'],fac:['시설','#9ad36b','fac','','시설'],club:['구단','#ff7aa8','team','ov','구단'],
  rec:['기록','#ffd54a','rec','all','기록실']};
const ibNews=()=>G.news||[],ibCat=n=>IBC[n.c]?n.c:'mkt';
const ibUnread=()=>G&&G.ibRead!=null?ibNews().filter(n=>n.id>G.ibRead).length:0;
{const f=ensure;ensure=function(){const r=f.apply(this,arguments);if(G&&G.teams&&G.ibRead==null)G.ibRead=G.nid||0;return r}}

/* ---- 소식 모으기 ---- */
let ibPre=null;/* 정산 전 상태 (스폰서 계약 · 명성 등급) */
EV.on('race:result',function ibBefore(){ibPre={sp:(G.sp||[]).map(c=>c.i),tier:repTier(ME().rep||0)}},200,'소식함: 정산 전 기록');
EV.on('race:settle',function ibRace(e){
  const pre=ibPre;ibPre=null;
  if(R&&R.pl&&R.fin&&R.fin.length){
    const mine=R.pl.map(c=>{const p=R.fin.indexOf(c);return c.drv.name+' '+(p<0?(c.dsq?'실격':'리타이어'):'P'+(p+1))}).join(' · ');
    tlNews(`🏁 ${TK().n} — 우승 ${R.fin[0].drv.name} · 내 팀 ${mine}`,true,'race')}
  const log=G.log&&G.log[0];
  if(log){const rd=log.it.map(v=>v[0]).filter(n=>n.startsWith('R&D 완료: ')).map(n=>n.slice(8));
    if(rd.length)tlNews(`📐 개발 완료: ${rd.join(', ')}`,true,'car');
    tlNews(`💰 경기 정산 ${log.sum>=0?'+':'−'}${Math.abs(log.sum)} · 잔고 ${Math.round(ME().money)}`,true,'fin')}
  if(G.debt>0)tlNews(`⚠️ 적자 ${G.debt}경기 연속${debtMax()<99?` — ${debtMax()}경기 연속이면 팀 해체`:''}`,true,'fin');
  if(!pre)return;
  const now=new Set((G.sp||[]).map(c=>c.i));
  for(const i of pre.sp)if(!now.has(i))tlNews(`💼 ${SP[i][0]} 스폰서 계약이 끝났습니다`,true,'fin');
  const k=repTier(ME().rep||0);
  if(k!==pre.tier)tlNews(`${k>pre.tier?'⭐ 구단 명성 상승':'📉 구단 명성 하락'} — ${REP_N[pre.tier]} → ${REP_N[k]}`,true,'club');
},200,'소식함: 경기 소식');
EV.on('season:end',function ibSeason(){const s=G.db.seasons[G.db.seasons.length-1];if(!s)return;
  tlNews(`🏆 시즌 ${s.s} 종료 — 챔피언 ${s.cch.tm}${s.dch?' · 드라이버 '+s.dch.n:''} · 내 팀 ${s.my.pos}위 (${s.my.pts}점)`,true,'club')},0,'소식함: 시즌 결산');

/* 시즌 전환 때 남은 개발이 한꺼번에 끝나는 경우 (경기 중 완료는 위의 정산 소식, 휴식기는 offseason.js) */
{const f=tickRD;tickRD=function(all){const done=f.apply(this,arguments);if(all&&done.length)tlNews(`📐 시즌 말 개발 완료: ${done.join(', ')}`,true,'car');return done}}

/* 내 차의 부품 고장 · 파손: 레이스 중에는 모아 두었다가 정산 때 한 번에 올린다. 출전 정지는 바로 알림 */
let ibFail=[];
const ibFailAdd=t=>{if(t&&!ibFail.includes(t))ibFail.push(t)};
EV.on('race:start',()=>{ibFail=[]},0,'소식함: 고장 기록 초기화');
EV.on('race:msg',d=>{if(d.kind==='ban'){tlNews(`⛔ ${d.msg}`,d.me,'mkt');return}
  if(d.kind==='part'&&d.me&&/고장|파손/.test(d.msg||''))ibFailAdd(d.msg.split(' — ')[0])},0,'소식함: 고장 · 출전 정지');
EV.on('race:dnf',d=>{if(d.me&&(d.why==='engine'||d.why==='mech'))ibFailAdd((d.msg||'').split(' — 코스')[0])},0,'소식함: 고장 리타이어');
EV.on('race:settle',()=>{if(ibFail.length)tlNews(`🔧 내 팀 고장 · 파손: ${ibFail.join(' / ')}`,true,'car');ibFail=[]},190,'소식함: 고장 소식');

/* 팀 본부(시즌 개요)의 최신 소식 4건. 여기서 보는 것만으로는 '읽음' 처리하지 않음 */
function ibHubHTML(){const L=ibNews().slice(0,4);if(!L.length)return'';const seen=G.ibRead||0,u=ibUnread();
  return`<div class="card d-full ibhub"><h3>📨 최신 소식 ${u?`<span class="mut">읽지 않음 ${u}건</span>`:''}</h3>${L.map(n=>{const c=IBC[ibCat(n)];
  return`<button class="ibr${n.id>seen?' new':''}" style="border-left-color:${c[1]}" onclick="ibOpen(${n.id})"><span style="color:${c[1]}">${c[0]}</span><b>${E(n.txt)}</b></button>`}).join('')}</div>`}
function ibOpen(id){if(typeof NR=='object')NR.open=id;IB.f='all';goTab('inbox')}
{const f=viewSeason;viewSeason=function(sub){const r=f.apply(this,arguments);
  if((sub||'ov')==='ov')document.querySelector('#app .sdash')?.lastElementChild?.insertAdjacentHTML('beforebegin',ibHubHTML());/* 달력 바로 위 */return r}}

/* ---- 화면 ---- */
/* 경기별 구분선: 서킷 이름은 같은 라운드의 경기 결과 소식에서 가져온다 */
function ibHead(n){const g=ibNews().filter(x=>x.s===n.s&&x.r===n.r),race=g.find(x=>x.c==='race'),tr=race?race.txt.split(' — ')[0].replace('🏁 ',''):'';
  return`<div class="ibd"><b>시즌 ${n.s} · ${n.r>=RACES?'시즌 말':(n.r+1)+'라운드'}</b>${tr?`<span>${E(tr)}</span>`:''}<small>${g.length}건</small></div>`}
function ibView(){ensure();const seen=G.ibRead||0,all=ibNews(),
  L=all.filter(n=>IB.f==='all'||(IB.f==='me'?n.me:ibCat(n)===IB.f)),
  F=[['all','전체'],['me','내 팀'],...Object.entries(IBC).map(([k,v])=>[k,v[0]])];
  if(G.ibRead!==(G.nid||0)){G.ibRead=G.nid||0;save()}
  $('#app').innerHTML=`<div class="top"><h1>소식함</h1><div class="mut">최근 ${IB.max}건까지 보관</div></div>
<div class="card"><div class="ibf">${F.map(([k,t])=>`<button class="${IB.f===k?'on':''}" onclick="IB.f='${k}';ibView()">${t}</button>`).join('')}</div>
${L.map((n,i)=>{const c=IBC[ibCat(n)],p=L[i-1],head=!p||p.s!==n.s||p.r!==n.r?ibHead(n):'';return`${head}<div class="ibm${n.id>seen?' new':''}" style="border-left-color:${c[1]}"><div class="ibh"><b style="color:${c[1]}">${c[0]}</b>${n.id>seen?'<span class="ibn">NEW</span>':''}</div><div class="ibt">${E(n.txt)}</div>${/^(📈|📉|🏋|📊)/.test(n.txt)?`<button onclick="goTab('drv')">선수 ›</button>`:`<button onclick="goTab('${c[2]}','${c[3]}')">${c[4]} ›</button>`}</div>`}).join('')||'<p class="mut">아직 소식이 없습니다. 경기를 마치면 쌓이기 시작합니다.</p>'}</div>`;
  injectNav('inbox','')}

/* ---- 메뉴 · 상태 바 연결 ---- */
NAVT.splice(Math.max(0,NAVT.findIndex(a=>a[0]==='rank'))+1,0,['inbox','📨 소식함']);
{const gt=goTab;goTab=function(t,s){if(t!=='inbox')return gt.apply(this,arguments);
  if(typeof teLeave=='function'&&!teLeave())return;ensure();if(G.debt>=debtMax()){hub();return}ibView();window.scrollTo(0,0)}}
{const nh=navHTML;navHTML=function(t,s){const h=nh.apply(this,arguments),u=t==='inbox'?0:ibUnread();
  return u?h.replace('>📨 소식함<',`>📨 소식함 <em class="ibc">${Math.min(u,99)}</em><`):h}}
{const sb=sbBadges;sbBadges=function(m){const b=sb(m),u=ibUnread();
  if(u)b.push([`📨 새 소식 ${Math.min(u,99)}`,`읽지 않은 소식 ${u}건`,'ok','inbox','']);return b}}
