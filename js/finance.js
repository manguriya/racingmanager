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
const finSign=v=>`<b class="${v>0?'fn-in':v<0?'fn-out':'fn-zero'}">${v>0?'+':v<0?'−':''}${fmtN(Math.abs(v))}</b>`;
/* 분류별 수지: 가운데 기준선에서 지출은 왼쪽(빨강), 수입은 오른쪽(초록) */
function finTable(c){const v=FC.map(k=>c[k]||0),max=Math.max(1,...v.map(Math.abs)),inc=v.reduce((a,x)=>a+Math.max(0,x),0),out=v.reduce((a,x)=>a+Math.min(0,x),0);
 return`<div class="fn-dv"><div class="fn-dr fn-dh"><span>분류</span><span class="fn-axis"><em class="fn-out">◀ 지출</em><em class="fn-in">수입 ▶</em></span><span>금액</span></div>
 ${FC.map((k,i)=>{const x=v[i],w=x?Math.max(1.5,Math.abs(x)/max*100):0;return`<div class="fn-dr${x?'':' fn-off'}"><span>${k}</span><span class="fn-axis"><span class="l">${x<0?`<i style="width:${w}%"></i>`:''}</span><span class="r">${x>0?`<i style="width:${w}%"></i>`:''}</span></span><span>${finSign(x)}</span></div>`}).join('')}</div>
 <div class="fn-sum"><div><small>총수입</small>${finSign(inc)}</div><div><small>총지출</small>${finSign(out)}</div><div class="net"><small>시즌 합계</small>${finSign(inc+out)}</div></div>`}
const finRaces=r=>r.length?`<details class="fn-more"><summary>경기별 수지 · 잔액</summary><div class="fn-rl">${r.map(x=>`<div><span>R${x.r}</span>${finSign(x.sum)}<span class="mut">잔액 ${fmtN(x.money)}</span></div>`).join('')}</div></details>`:'';
/* 재정 탭 본문: 요약 타일 → 수입 | 지출 → (시즌 요약 · 상금 카드가 끼어듦) → 경기별 내역 */
function finBody(){const m=ME(),k=repTier(m.rep||0),sp=G.sp.reduce((a,c)=>a+spBase(spFill(c)),0),mc=MERCH(m.rep||0,0),pp=econPrevPos();
 const items=[['중계권료',tvPay(pp)],['스폰서 후원',sp],['명성 스폰서 프리미엄',Math.round(sp*PREM(k)/100)],['팬 수입',FAN(m.rep||0)],['굿즈',mc],...costs()];
 const In=items.filter((x,i)=>i<5||x[1]>0),Out=items.slice(5).filter(x=>x[1]<=0),
  ti=In.reduce((a,x)=>a+x[1],0),to=-Out.reduce((a,x)=>a+x[1],0),net=ti-to,top=Math.max(1,ti,to),
  max=Math.max(1,...items.map(x=>Math.abs(x[1])));
 const list=(L,cls,sg)=>[...L].sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([n,v])=>{const a=Math.abs(v);return`<div class="fn-it${a?'':' fn-off'}"><span>${E(n)}</span><b>${a?sg:''}${fmtN(a)}</b><span class="fn-bar"><i style="width:${a/max*100}%"></i></span></div>`}).join('');
 const col=(cls,ic,t,sum,sg,L,note)=>`<div class="card fn-col ${cls}"><div class="fn-hd"><b>${ic} ${t}</b><strong>${sg}${fmtN(sum)}</strong></div>${list(L,cls,sg)}${note||''}</div>`;
 const flow=(cls,n,v,sg)=>`<div class="fn-fl ${cls}"><span>${n}</span><span class="fn-bar"><i style="width:${v/top*100}%"></i></span><b>${sg}${fmtN(v)}</b></div>`;
 const logs=(G.log||[]).map((l,i)=>{const a=l.it.reduce((s,v)=>s+Math.max(0,v[1]),0),b=l.it.reduce((s,v)=>s+Math.min(0,v[1]),0);
  return`<details class="fn-log"${i?'':' open'}><summary><span>시즌 ${l.s} · R${l.r}</span><span>수입 ${finSign(a)}</span><span>지출 ${finSign(b)}</span><span class="net ${l.sum<0?'bad':'good'}">${l.sum<0?'적자':'흑자'} ${finSign(l.sum)}</span></summary><div class="fn-lg">${l.it.map(v=>`<div class="${v[1]<0?'out':v[1]>0?'in':''}"><span>${E(v[0])}</span>${finSign(v[1])}</div>`).join('')}</div></details>`}).join('');
 return`<div class="fn-kpi"><div class="card in"><small>▲ 경기당 수입</small><b>+${fmtN(ti)}</b></div><div class="card out"><small>▼ 경기당 지출</small><b>−${fmtN(to)}</b></div>
 <div class="card ${net<0?'out':'in'} net"><small>경기당 예상 수지 · ${net<0?'적자':'흑자'}</small><b>${net>0?'+':net<0?'−':''}${fmtN(Math.abs(net))}</b></div><div class="card"><small>💰 보유 자금</small><b>${fmtN(m.money)}</b></div></div>
 <div class="card fn-cmp">${flow('in','수입',ti,'+')}${flow('out','지출',to,'−')}<p class="mut">득점 보너스(1점당 ${ECON.perf})와 시즌 상금은 성적에 따라 달라져 위 금액에는 넣지 않았어요.</p></div>
 <div class="fn-cols">${col('in','▲','수입',ti,'+',In,'<p class="mut">굿즈는 득점한 경기에 더 들어와요.</p>')}${col('out','▼','지출',to,'−',Out)}</div>
 <div class="card"><h3>경기별 수입 · 지출 내역</h3>${logs||'<p class="mut">첫 레이스를 마치면 내역이 쌓입니다.</p>'}</div>`}
function viewReport(s){ensure();const L=G.reports||[],p=L.find(x=>x.s==s)||L[0];if(!p)return;const h=p.hi;
 $('#app').innerHTML=`<div class="top"><h1>시즌 ${p.s} 결산</h1><div class="cp">${L.map(x=>`<button class="${x.s==p.s?'on':''}" onclick="viewReport(${x.s})">S${x.s}</button>`).join('')}<button onclick="hub()">팀 본부로</button></div></div>
 <div class="chips">${chip('컨스트럭터',p.pos+'위',p.pts+'점')}${chip('자금',fmtN(p.end)+'💰',fmtN(p.start)+' → '+(p.end>=p.start?'+':'')+fmtN(p.end-p.start))}${chip('구단 명성',REP_N[repTier(p.rep1)],fmtN(p.rep0)+' → '+fmtN(p.rep1))}</div>
 <div class="grid2"><div class="card"><h3>재무</h3>${p.partial?'<p class="mut">시즌 중간부터 집계해 일부 지출이 빠져 있을 수 있어요.</p>':''}${finTable(p.c)}${finRaces(p.races)}</div>
 <div class="card"><h3>하이라이트</h3><p>우승 <b>${h.win}</b> · 포디움 <b>${h.pod}</b> · 폴 <b>${h.pole}</b> · 패스티스트 랩 <b>${h.fl}</b> · 리타이어 <b>${h.dnf}</b></p><p>최고 성적 <b>${h.best}</b><br>최다 득점 경기 <b>${h.top}</b></p>
 <h3>드라이버 명성</h3><table class="rt">${p.drv.map(d=>`<tr><td>${d.n}<div class="mut">${d.pos}위 · ${d.pts}점</div><td><span class="rb t${dfTier(d.f1)}">${DF.n[dfTier(d.f1)]}</span><td>${fmtN(d.f0)} → ${fmtN(d.f1)}`).join('')}</table></div></div>`;injectNav('spon','fin')}
{const f=viewSpon;viewSpon=function(sub){f.apply(this,arguments);if(sub!='fin')return;finInit();finSync(ME().money);
 const L=G.reports||[];$('#app').querySelector('.fn-cols').insertAdjacentHTML('afterend',`<div class="card"><h3>시즌 ${G.season} 재무 요약</h3>${G.fin.partial?'<p class="mut">시즌 중간부터 집계해 일부 지출이 빠져 있을 수 있어요.</p>':''}${finTable(G.fin.c)}${finRaces(G.fin.races)}${L.length?`<p><button onclick="viewReport(${L[0].s})">📋 시즌 결산 보기</button></p>`:''}</div>`)}}
{const f=results;results=function(){f.apply(this,arguments);const p=(G.reports||[])[0];if(G.race>=RACES&&p&&p.s==G.season)$('#app').insertAdjacentHTML('afterbegin',`<div class="card"><button class="big" onclick="viewReport(${p.s})">📋 시즌 ${p.s} 결산 보기</button></div>`)}}

/* ---------- 📈 재정 추이 그래프 (S4-7) ----------
   시즌별 = 지난 결산(G.reports) + 이번 시즌 누계 / 경기별 = 이번 시즌 G.fin.races. 새 세이브 필드 없음 */
const FG={mode:null};
function fgData(mode){const F=G.fin;
  if(mode==='race')return{keys:['잔액','수지'],rows:F.races.map(x=>({k:'R'+x.r,v:[x.money,x.sum]}))};
  const row=(k,c,end)=>{const v=FC.map(n=>c[n]||0),inc=v.reduce((a,x)=>a+Math.max(0,x),0),out=v.reduce((a,x)=>a-Math.min(0,x),0);return{k,v:[inc,out,Math.round(end)]}};
  const L=(G.reports||[]).filter(p=>p.s!==G.season).slice().reverse().map(p=>row('S'+p.s,p.c,p.end));
  if(F.races.length||!L.length)L.push(row('S'+G.season+' (진행)',F.c,ME().money));return{keys:['수입','지출','잔고'],rows:L}}
const FGC={'수입':'#4cc38a','지출':'#ff6b6b','잔고':'#6fd3ff','잔액':'#6fd3ff','수지':'#ffb43a'};
function fgSvg(D){const W=720,H=240,L=56,Rg=18,T=12,B=26,n=D.rows.length,all=D.rows.flatMap(r=>r.v);
  let lo=Math.min(0,...all),hi=Math.max(1,...all);const pad=(hi-lo)*.08;hi+=pad;if(lo<0)lo-=pad;
  const X=i=>n<2?(L+W-Rg)/2:L+(W-Rg-L)*i/(n-1),Y=v=>T+(H-T-B)*(hi-v)/(hi-lo),step=Math.max(1,Math.ceil(n/10)),cw=n<2?W-Rg-L:(W-Rg-L)/(n-1);
  let s=`<svg class="fgsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="재정 추이 그래프">`;
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4;s+=`<line x1="${L}" x2="${W-Rg}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2a3555"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${fmtN(v)}</text>`}
  if(lo<0)s+=`<line x1="${L}" x2="${W-Rg}" y1="${Y(0)}" y2="${Y(0)}" stroke="#8a97b0" stroke-dasharray="4 3"/>`;
  D.rows.forEach((r,i)=>{if((n-1-i)%step===0)s+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle">${r.k.split(' ')[0]}</text>`});
  D.keys.forEach((k,j)=>{s+=`<polyline fill="none" stroke="${FGC[k]}" stroke-width="2.5" stroke-linejoin="round" points="${D.rows.map((r,i)=>X(i)+','+Y(r.v[j])).join(' ')}"/>`;
    D.rows.forEach((r,i)=>s+=`<circle cx="${X(i)}" cy="${Y(r.v[j])}" r="3" fill="${FGC[k]}"/>`)});
  s+=`<line class="fgg" x1="${X(n-1)}" x2="${X(n-1)}" y1="${T}" y2="${H-B}" stroke="#f5b942" stroke-dasharray="3 3"/>`;
  D.rows.forEach((r,i)=>s+=`<rect x="${X(i)-cw/2}" y="${T}" width="${cw}" height="${H-T-B}" fill="transparent" data-x="${X(i)}" onpointerenter="fgPick(${i},this)" onpointerdown="fgPick(${i},this)"/>`);
  return s+'</svg>'}
const fgTip=(D,i)=>{const r=D.rows[i];return`<b>${r.k}</b>${D.keys.map((k,j)=>`<span><i style="background:${FGC[k]}"></i>${k} <b>${fmtN(r.v[j])}</b></span>`).join('')}`};
function fgPick(i,el){const g=document.querySelector('#app .fgsvg .fgg');if(g){g.setAttribute('x1',el.dataset.x);g.setAttribute('x2',el.dataset.x)}
  const t=document.querySelector('#app .fg-tip');if(t)t.innerHTML=fgTip(fgData(FG.mode),i)}
function fgSet(m){FG.mode=m;const c=document.querySelector('#app .fg-card');if(c)c.outerHTML=fgCardHTML()}
function fgCardHTML(){const past=(G.reports||[]).some(p=>p.s!==G.season),mode=FG.mode||(past?'season':'race'),D=fgData(mode);FG.mode=mode;
  const btn=(m,t)=>`<button class="${mode===m?'on':''}" onclick="fgSet('${m}')">${t}</button>`;
  return`<div class="card fg-card"><h3>📈 재정 추이</h3><div class="ibf">${btn('season','시즌별')}${btn('race','이번 시즌 경기별')}</div>${D.rows.length?`<div class="fg-tip">${fgTip(D,D.rows.length-1)}</div>${fgSvg(D)}
  <details class="fn-more"><summary>수치표</summary><div class="tw"><table class="rt"><tr><th>구간${D.keys.map(k=>'<th>'+k).join('')}</tr>${D.rows.map(r=>`<tr><td>${r.k}${r.v.map(v=>'<td>'+fmtN(v)).join('')}</tr>`).join('')}</table></div></details>`:'<p class="mut">첫 레이스를 마치면 그래프가 그려집니다.</p>'}</div>`}
/* 재정 탭: 수입 | 지출 목록 바로 아래에 둔다 */
{const f=viewSpon;viewSpon=function(sub){f.apply(this,arguments);if(sub!='fin')return;FG.mode=null;document.querySelector('#app .fn-cols')?.insertAdjacentHTML('afterend',fgCardHTML())}}
