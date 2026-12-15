/* ---------- 재무 요약 · 시즌 결산 (Phase 1 ④) ----------
   G.fin = 이번 시즌 누계 {s, start, last(직전 정산 뒤 자금), c:{분류:금액}, races:[{r,sum,money}], rep0, fame0, partial}
   G.reports = 지난 시즌 결산 (최근 20개). 세이브 형식 버전은 그대로 */
const FC=['스폰서','중계권료·상금','팬·굿즈','급여·운영','부채 이자','계약금·위약금','구매·개발·훈련'];
function finCat(n,k){if(['tv','perf','prize'].includes(k))return FC[1];if(k=='fan'||/^팬 수입|^굿즈/.test(n))return FC[2];
 if(/급여|차량 정비|운영비/.test(n))return FC[3];if(n=='부채 이자')return FC[4];return FC[0]}
const finPut=(c,v)=>{if(v)G.fin.c[c]=(G.fin.c[c]||0)+v};
function finInit(){if(G.fin&&G.fin.s==G.season)return;
 const m=ME(),logs=(G.log||[]).filter(l=>l.s==G.season).reverse(),money=Math.round(m.money);
 G.fin={s:G.season,start:money-logs.reduce((a,l)=>a+l.sum,0),last:money,c:{},races:[],rep0:m.rep||0,fame0:{},partial:logs.length>0};
 m.drivers.forEach(d=>G.fin.fame0[d.name]=dfGet(d));
 let x=G.fin.start;logs.forEach(l=>{l.it.forEach(v=>finPut(finCat(v[0],v[2]),v[1]));x+=l.sum;G.fin.races.push({r:l.r,sum:l.sum,money:Math.round(x)})})}
/* 경기 사이에 쓴 돈(구매·개발·훈련)은 자금 차이로 계산 */
function finSync(before){finPut(FC[6],Math.round(before-G.fin.last));G.fin.last=before}
{const f=settle;settle=function(){ensure();finInit();finSync(ME().money);const r=f.apply(this,arguments),m=ME().money;
 r.it.forEach(v=>finPut(finCat(v[0],v[2]),v[1]));G.fin.last=m;G.fin.races.push({r:G.race+1,sum:Math.round(r.sum),money:Math.round(m)});
 if(G.race+1>=RACES)finReport();return r}}
{const f=sign;sign=function(){finInit();const a=ME().money;f.apply(this,arguments);const d=ME().money-a;if(d){finPut(FC[5],d);G.fin.last+=d;save()}}}
{const f=nextSeason;nextSeason=function(){finInit();const m=ME(),a=m.money;const r=f.apply(this,arguments);finSync(a);G.fin=null;finInit();save();return r}}
function finReport(){const m=ME(),s=G.season,rs=G.db.races.filter(x=>x.s==s),F=G.fin;
 const mine=rs.flatMap(x=>(x.my||[]).filter(p=>p>0).map(p=>({p,tn:x.tn})));
 const best=[...mine].sort((a,b)=>a.p-b.p)[0],top=[...rs].sort((a,b)=>b.mp-a.mp)[0];
 const all=G.teams.flatMap(t=>t.drivers).sort((a,b)=>b.pts-a.pts);
 const rep={s,pos:econPos(),pts:m.pts,start:F.start,end:Math.round(m.money),c:{...F.c},races:F.races,partial:F.partial,rep0:F.rep0,rep1:m.rep||0,
  drv:m.drivers.map(d=>({n:d.name,pos:all.indexOf(d)+1,pts:d.pts,f0:F.fame0[d.name]??dfGet(d),f1:dfGet(d)})),
  hi:{win:mine.filter(x=>x.p==1).length,pod:mine.filter(x=>x.p<=3).length,pole:rs.filter(x=>m.drivers.some(d=>d.name==x.pole)).length,fl:rs.filter(x=>x.flT==m.name).length,
   dnf:rs.reduce((a,x)=>a+(x.my||[]).filter(p=>!p).length,0),best:best?best.tn+' '+best.p+'위':'완주 없음',top:top?top.tn+' '+top.mp+'점':'–'}};
 G.reports=(G.reports||[]).filter(x=>x.s!=s);G.reports.unshift(rep);G.reports.length=Math.min(G.reports.length,20)}
const finSign=v=>`<b style="color:${v<0?'#e5604d':'#4cc38a'}">${v>0?'+':''}${fmtN(v)}</b>`;
function finTable(c){const max=Math.max(1,...FC.map(k=>Math.abs(c[k]||0)));
 return`<table class="rt">${FC.map(k=>{const v=c[k]||0;return`<tr><td>${k}<td style="width:45%"><span class="bar" style="width:100%"><i style="width:${Math.abs(v)/max*100}%;background:${v<0?'#e5604d':'#4cc38a'}"></i></span><td style="text-align:right">${finSign(v)}`}).join('')}<tr><td><b>합계</b><td><td style="text-align:right">${finSign(FC.reduce((a,k)=>a+(c[k]||0),0))}</table>`}
const finRaces=r=>`<details><summary>경기별 수지 · 잔액</summary><table class="rt">${r.map(x=>`<tr><td>R${x.r}<td>${finSign(x.sum)}<td>잔액 ${fmtN(x.money)}`).join('')}</table></details>`;
function viewReport(s){ensure();const L=G.reports||[],p=L.find(x=>x.s==s)||L[0];if(!p)return;const h=p.hi;
 $('#app').innerHTML=`<div class="top"><h1>시즌 ${p.s} 결산</h1><div class="cp">${L.map(x=>`<button class="${x.s==p.s?'on':''}" onclick="viewReport(${x.s})">S${x.s}</button>`).join('')}<button onclick="hub()">팀 본부로</button></div></div>
 <div class="chips">${chip('컨스트럭터',p.pos+'위',p.pts+'점')}${chip('자금',fmtN(p.end)+'💰',fmtN(p.start)+' → '+(p.end>=p.start?'+':'')+fmtN(p.end-p.start))}${chip('구단 명성',REP_N[repTier(p.rep1)],fmtN(p.rep0)+' → '+fmtN(p.rep1))}</div>
 <div class="grid2"><div class="card"><h3>재무</h3>${p.partial?'<p class="mut">시즌 중간부터 집계해 일부 지출이 빠져 있을 수 있어요.</p>':''}${finTable(p.c)}${finRaces(p.races)}</div>
 <div class="card"><h3>하이라이트</h3><p>우승 <b>${h.win}</b> · 포디움 <b>${h.pod}</b> · 폴 <b>${h.pole}</b> · 패스티스트 랩 <b>${h.fl}</b> · 리타이어 <b>${h.dnf}</b></p><p>최고 성적 <b>${h.best}</b><br>최다 득점 경기 <b>${h.top}</b></p>
 <h3>드라이버 명성</h3><table class="rt">${p.drv.map(d=>`<tr><td>${d.n}<div class="mut">${d.pos}위 · ${d.pts}점</div><td><span class="rb t${dfTier(d.f1)}">${DF.n[dfTier(d.f1)]}</span><td>${fmtN(d.f0)} → ${fmtN(d.f1)}`).join('')}</table></div></div>`;injectNav('spon','fin')}
{const f=viewSpon;viewSpon=function(sub){f.apply(this,arguments);if(sub!='fin')return;finInit();finSync(ME().money);
 const L=G.reports||[];$('#app').insertAdjacentHTML('beforeend',`<div class="card"><h3>시즌 ${G.season} 재무 요약</h3>${G.fin.partial?'<p class="mut">시즌 중간부터 집계해 일부 지출이 빠져 있을 수 있어요.</p>':''}${finTable(G.fin.c)}${finRaces(G.fin.races)}${L.length?`<p><button onclick="viewReport(${L[0].s})">📋 시즌 결산 보기</button></p>`:''}</div>`)}}
{const f=results;results=function(){f.apply(this,arguments);const p=(G.reports||[])[0];if(G.race>=RACES&&p&&p.s==G.season)$('#app').insertAdjacentHTML('afterbegin',`<div class="card"><button class="big" onclick="viewReport(${p.s})">📋 시즌 ${p.s} 결산 보기</button></div>`)}}
