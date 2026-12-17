/* ---------- 선수·팀 정보창 / 내 선수 카드에 '기록' 보여 주기 ----------
   선수 : 데뷔·거친 팀 · 최근 경기(출발 → 결과) · 시즌별 기록
   팀   : 통산 칩(출전·폴·패스트랩·타이틀) · 최근 경기(두 드라이버 결과 + 득점) · 시즌별 성적(진행 중 시즌 포함) · 역대 드라이버
   자료 : G.db.drv[이름].rs (최근 12경기, 레이스가 끝날 때 records.js 가 쌓는다) · .sea (시즌별) · G.db.team[팀].sea · G.db.races
   읽기만 한다. 예전 세이브는 rs 가 비어 있어서 '이번 경기부터 쌓여요' 안내가 나온다. 이 파일을 index.html 에서 빼면 예전 정보창으로 돌아간다. */
const rpRes=p=>p<=0?'<span class="rp-dnf">리타이어</span>':`<span class="rp-p ${p==1?'rp1':p<=3?'rp3':p<=10?'rp10':''}">${p}위</span>`;
const rpDelta=(g,p)=>!g||p<=0?'':p<g?`<span class="rp-up">▲${g-p}</span>`:p>g?`<span class="rp-dn">▼${p-g}</span>`:'<span class="mut">–</span>';
const rpScroll=(h,mh)=>`<div class="rpw" style="max-height:${mh||240}px">${h}</div>`;

/* 선수 기록 블록. nRace = 최근 경기 줄 수, nSea = 시즌 줄 수(생략하면 전부) */
function rpDrv(name,nRace,nSea){const r=G.db&&G.db.drv&&G.db.drv[name];if(!r||!r.r)return'';nRace=nRace||8;
  const rs=(r.rs||[]).slice(-nRace).reverse(),sea=Object.entries(r.sea||{}).sort((a,b)=>b[0]-a[0]),shown=nSea?sea.slice(0,nSea):sea;
  const ln=`<p class="mut" style="margin:6px 0">데뷔 S${r.deb} · 거친 팀 ${(r.teams||[]).map(E).join(' → ')}</p>`;
  const rec=rs.length?`<h3>최근 경기 <span class="mut" style="font-size:12px">· 출발 → 결과</span></h3><table class="rt rt2"><tr><th>경기<th>서킷<th>소속<th>출발<th>결과<th></tr>${rs.map(x=>`<tr><td>S${x.s} R${x.r}<td>${E(x.tn)}<td>${tNm(x.t)}<td>${x.g||'–'}위<td>${rpRes(x.p)}<td>${rpDelta(x.g,x.p)}</tr>`).join('')}</table>`
    :'<p class="mut">경기별 결과는 이번 경기부터 쌓여요.</p>';
  const se=shown.length?`<h3>시즌별 기록</h3>${(nSea?(h=>h):(h=>rpScroll(h,230)))(`<table class="rt rt2"><tr><th>시즌<th>팀<th>순위<th>점수<th>출전<th>승<th>포디움<th>폴<th>FL<th>DNF<th>예상 대비</tr>${shown.map(([s,x])=>`<tr><td>S${s}<td>${tNm(x.t)}<td>${x.pos?x.pos+'위':'<span class="mut">진행 중</span>'}<td>${x.pts}<td>${x.r}<td>${x.w}<td>${x.p}<td>${x.pl}<td>${x.fl}<td>${x.dnf}<td class="${x.x>0?'up':x.x<0?'dn':''}">${typeof sgn=='function'?sgn(x.x):x.x}</tr>`).join('')}</table>`)}`:'';
  return`<div class="rpb">${ln}${rec}${se}</div>`}

/* 팀 기록 블록 */
function rpTeam(name){const db=G.db;if(!db)return'';const t=G.teams.find(x=>x.name===name),tm=(db.team&&db.team[name])||{gp:0,w:0,p:0,pl:0,fl:0,pts:0,ch:0,dch:0,best:99,sea:{}};
  const chips=`<h3>📚 통산 기록</h3><div class="chips">${chip('출전',tm.gp+'경기','득점 '+tm.pts)}${chip('우승',tm.w,'포디움 '+tm.p)}${chip('폴',tm.pl,'패스트랩 '+tm.fl)}${chip('컨스트럭터 타이틀',tm.ch,'드라이버 타이틀 '+tm.dch)}${chip('최고 시즌 순위',tm.best<99?tm.best+'위':'–','')}</div>`;
  /* 최근 경기 : 이 팀 이름으로 달린 드라이버들의 rs 를 (시즌, 경기)별로 묶는다 */
  const g=new Map();Object.values(db.drv||{}).forEach(d=>(d.rs||[]).forEach(x=>{if(x.t!==name)return;const k=x.s*1000+x.r;(g.get(k)||g.set(k,{s:x.s,r:x.r,tn:x.tn,a:[]}).get(k)).a.push({n:d.n,p:x.p,g:x.g})}));
  const L=[...g.values()].sort((a,b)=>(b.s-a.s)||(b.r-a.r)).slice(0,8);
  const rec=L.length?`<h3>최근 경기</h3><table class="rt rt2"><tr><th>경기<th>서킷<th>드라이버 결과<th>득점</tr>${L.map(x=>`<tr><td>S${x.s} R${x.r}<td>${E(x.tn)}<td>${x.a.map(y=>`${tlNl(y.n)} ${rpRes(y.p)}`).join(' · ')}<td><b>${x.a.reduce((s,y)=>s+(y.p>0?(PTS[y.p-1]||0):0),0)}</b></tr>`).join('')}</table>`:'<p class="mut">경기별 결과는 이번 경기부터 쌓여요.</p>';
  /* 시즌별 : 끝난 시즌 + 진행 중 시즌(현재 표 기준) */
  const rows=Object.entries(tm.sea||{}).map(([s,x])=>({s:+s,pos:x.pos,pts:x.pts,w:x.w,p:x.p,live:false}));
  if(t&&!rows.some(x=>x.s==G.season)&&(G.race>0||t.pts>0)){const rs=db.races.filter(x=>x.s==G.season),ts=[...G.teams].sort((a,b)=>b.pts-a.pts);
    rows.push({s:G.season,pos:ts.indexOf(t)+1,pts:t.pts,w:rs.filter(x=>x.wt==name).length,p:rs.reduce((a,x)=>a+(x.podT||[]).filter(n=>n==name).length,0),live:true})}
  rows.sort((a,b)=>b.s-a.s);
  const se=rows.length?`<h3>시즌별 성적</h3>${rpScroll(`<table class="rt rt2"><tr><th>시즌<th>순위<th>점수<th>우승<th>포디움</tr>${rows.map(x=>`<tr><td>S${x.s}${x.live?' <span class="mut">(진행 중)</span>':''}<td>${x.pos}위${x.pos==1&&!x.live?' 🏅':''}<td>${x.pts}<td>${x.w}<td>${x.p}</tr>`).join('')}</table>`,200)}`:'<p class="mut">아직 시즌 기록이 없습니다.</p>';
  /* 역대 드라이버 : 이 팀에서 달린 시즌 기록 합계 */
  const a=new Map();Object.values(db.drv||{}).forEach(d=>Object.entries(d.sea||{}).forEach(([s,x])=>{if(x.t!==name)return;const o=a.get(d.n)||a.set(d.n,{n:d.n,s:0,r:0,pts:0,w:0,p:0,cur:t&&t.drivers.some(y=>y&&y.name==d.n)}).get(d.n);o.s++;o.r+=x.r;o.pts+=x.pts;o.w+=x.w;o.p+=x.p}));
  const D=[...a.values()].sort((x,y)=>y.pts-x.pts||y.w-x.w).slice(0,10);
  const dv=D.length?`<h3>이 팀의 드라이버 기록</h3><table class="rt rt2"><tr><th>드라이버<th>시즌<th>출전<th>우승<th>포디움<th>득점</tr>${D.map(x=>`<tr><td>${tlNl(x.n)}${x.cur?' <span class="mut">(현역)</span>':''}<td>${x.s}<td>${x.r}<td>${x.w}<td>${x.p}<td><b>${x.pts}</b></tr>`).join('')}</table>`:'';
  return chips+rec+se+dv}

/* 정보창에 끼워 넣기 */
{const f=tlDrvHTML;tlDrvHTML=function(name){let h=f.apply(this,arguments);try{const add=rpDrv(name);if(!add)return h;const i=h.lastIndexOf('<p><button');return i>=0?h.slice(0,i)+add+h.slice(i):h+add}catch(e){console.error(e);return h}}}
{const f=tlTeamHTML;tlTeamHTML=function(name){let h=f.apply(this,arguments);try{if(!G.teams.find(x=>x.name===name))return h;h=h.replace(/<h3>시즌 성적<\/h3>[\s\S]*$/,'');return h+rpTeam(name)}catch(e){console.error(e);return h}}}
