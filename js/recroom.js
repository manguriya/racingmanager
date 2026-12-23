/* 기록실 개편: 기록판(시즌·통산 최다) · 서킷 카드 · 기록 갱신 알림. files.js 에서 빼면 예전 화면 */
(()=>{
const tm=t=>{const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=(t%60).toFixed(3).padStart(6,'0');return h?h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s};
const TK4=[['bl','랩 레코드','결승'],['pt','폴 레코드','예선'],['tr','트랙 레코드','전 세션'],['bw','최단 레이스','총 시간']];
const F=[['w','우승'],['pts','승점'],['p','포디움'],['pl','폴 포지션'],['fl','패스트랩']];
const CAT={d:{s:[...F,['pw','폴투윈'],['ht','해트트릭 (폴·우승·패스트랩)']],c:[...F,['pw','폴투윈'],['ht','해트트릭'],['ch','챔피언'],['r','출전']],
  x:[['sw','연속 우승'],['sp','연속 포디움'],['spt','연속 득점'],['sf','연속 완주'],['spl','연속 폴'],['up','한 경기 최다 순위 상승'],['low','가장 뒤 출발 우승 (그리드)']]},
 t:{s:[...F,['ot','원투 피니시'],['dp','더블 포디움']],c:[...F,['ot','원투 피니시'],['dp','더블 포디움'],['ch','타이틀']],x:[['sw','연속 우승'],['sp','연속 포디움 경기']]}};
/* 드라이버별 전 경기 [시즌,경기,출발,결과(0=리타이어)] — rs(최근 12경기)를 계속 옮겨 담는다 */
function hist(){const H=G.db.hist||(G.db.hist={});Object.values(G.db.drv).forEach(d=>{const h=H[d.n]||(H[d.n]=[]);(d.rs||[]).forEach(x=>{if(!h.some(y=>y[0]==x.s&&y[1]==x.r))h.push([x.s,x.r,x.g,x.p])})});return H}
const streak=(a,f)=>a.reduce((o,x)=>{o.c=f(x)?o.c+1:0;o.m=Math.max(o.m,o.c);return o},{c:0,m:0}).m;
/* 순위 목록: {키:[{who,v,s,me}]} (큰 값부터) */
function ranks(){const db=G.db,L={},my=ME().name,H=hist(),T={},D={};
 const put=(k,who,v,s,me)=>{if(v>0)(L[k]||(L[k]=[])).push({who,v,s,me})};
 const at=(M,s,n)=>M[s+'|'+n]||(M[s+'|'+n]={s:+s,n,w:0,pts:0,p:0,pl:0,fl:0,pw:0,ht:0,ot:0,dp:0});
 db.races.forEach(r=>{const tOf=n=>db.drv[n]?.sea[r.s]?.t,pt=tOf(r.pole);
  if(r.wt)at(T,r.s,r.wt).w++;(r.podT||[]).forEach(n=>at(T,r.s,n).p++);if(pt)at(T,r.s,pt).pl++;if(r.flT)at(T,r.s,r.flT).fl++;
  if(r.wt&&r.podT?.[1]==r.wt)at(T,r.s,r.wt).ot++;new Set((r.podT||[]).filter((n,i,a)=>a.indexOf(n)!=i)).forEach(n=>at(T,r.s,n).dp++);
  if(r.w&&r.w==r.pole){at(D,r.s,r.w).pw++;if(r.fl==r.w)at(D,r.s,r.w).ht++}});
 Object.values(db.drv).forEach(d=>{const me=d.team==my,h=(H[d.n]||[]).slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  Object.entries(d.sea).forEach(([s,x])=>{const e={...x,...(({pw,ht})=>({pw,ht}))(at(D,s,d.n))};CAT.d.s.forEach(([f])=>put('ds'+f,d.n,e[f],+s,x.t==my));at(T,s,x.t).pts+=x.pts});
  const sum=f=>Object.values(D).filter(x=>x.n==d.n).reduce((a,x)=>a+x[f],0),c={...d,pw:sum('pw'),ht:sum('ht')};CAT.d.c.forEach(([f])=>put('dc'+f,d.n,c[f],0,me));
  Object.entries({sw:x=>x[3]==1,sp:x=>x[3]>0&&x[3]<4,spt:x=>x[3]>0&&x[3]<=PTS.length,sf:x=>x[3]>0,spl:x=>x[2]==1}).forEach(([k,f])=>put('dx'+k,d.n,streak(h,f),0,me));
  put('dxup',d.n,Math.max(0,...h.map(x=>x[3]?x[2]-x[3]:0)),0,me);put('dxlow',d.n,Math.max(0,...h.filter(x=>x[3]==1).map(x=>x[2])),0,me)});
 Object.values(T).forEach(x=>CAT.t.s.forEach(([f])=>put('ts'+f,x.n,x[f],x.s,x.n==my)));
 Object.values(db.team).forEach(t=>{const sum=f=>Object.values(T).filter(x=>x.n==t.n).reduce((a,x)=>a+x[f],0),c={...t,ot:sum('ot'),dp:sum('dp')};CAT.t.c.forEach(([f])=>put('tc'+f,t.n,c[f],0,t.n==my));
  put('txsw',t.n,streak(db.races,r=>r.wt==t.n),0,t.n==my);put('txsp',t.n,streak(db.races,r=>r.podT?.includes(t.n)),0,t.n==my)});
 Object.values(L).forEach(a=>a.sort((x,y)=>y.v-x.v));return L}
const book=()=>Object.fromEntries(Object.entries(ranks()).map(([k,a])=>[k,a[0]]));
const label=k=>(k[0]=='d'?'드라이버 ':'구단 ')+({s:'한 시즌 ',c:'통산 ',x:''})[k[1]]+CAT[k[0]][k[1]].find(c=>c[0]==k.slice(2))[1];
function toast(title,lines,ms){if(!lines.length)return;document.getElementById('rrToast')?.remove();
 const d=document.createElement('div');d.id='rrToast';d.innerHTML='<b>'+title+'</b>'+lines.map(x=>'<div>'+x+'</div>').join('');d.onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>d.remove(),ms)}
const _settle=settle;
settle=function(tp){dbInit();const id=TK().id,a=book(),ta={...(G.db.trk[id]||{})},done=G.db.seasons.length>0,s=G.season,rn=G.race+1;
 const out=_settle.apply(this,arguments);
 try{const b=book(),tb=G.db.trk[id]||{},log=G.db.recLog||(G.db.recLog=[]),msg=[],L=[];/* L: 소식함용 [글, 't'서킷|'b'기록판, 위치, 내 팀] */
  TK4.forEach(([k,l])=>{const o=ta[k],n=tb[k];if(o&&n&&n.t<o.t){const raw=`${TK().n} ${l} ${tm(n.t)} · ${n.d} (−${(o.t-n.t).toFixed(3)}초)`,x=E(raw);L.push([raw,'t',id,!!n.me]);msg.push(x);log.unshift({s,r:rn,x})}});
  if(done)Object.keys(b).forEach(k=>{const o=a[k],n=b[k];if(o&&n.v>o.v&&(n.who!=o.who||n.s!=o.s)){const raw=`${label(k)} ${n.v} · ${n.who} (이전 ${o.who} ${o.v})`,x=E(raw);L.push([raw,'b',k,!!n.me]);msg.push(x);log.unshift({s,r:rn,x})}});
  log.length=Math.min(log.length,200);
  if(L.length){L.sort((p,q)=>q[3]-p[3]);/* 내 팀 기록 먼저 */
   tlNews(`🏆 기록 경신${L.length>1?` ${L.length}건`:''} — ${L[0][0]}${L.length>1?' 외':''}`,L.some(v=>v[3]),'rec');G.news[0].d={k:'rec',list:L}}
  save();toast('🏆 기록 갱신',msg,12000)}catch(e){console.warn(e)}
 return out};
/* 레이스 중 랩 레코드 경신 알림 */
let key='',best=0;
setInterval(()=>{try{if(!document.body.classList.contains('rc')||TSIM||!R?.cars){key='';return}
 const rec=G.db?.trk?.[TK().id]?.bl;if(!rec)return;const k=TK().id+G.season+'/'+G.race;if(k!=key){key=k;best=rec.t}
 R.cars.forEach(c=>{const t=c.best*K;if(c.best&&t<best){best=t;toast('⏱ 랩 레코드 경신',[`${E(c.drv.name)} ${tm(t)}`],6000)}})}catch(e){}},1000);
const RR={k:'d',c:'s',open:{}};
window.rrMore=k=>{const y=scrollY;RR.open[k]=!RR.open[k];viewRec('all');scrollTo(0,y)};
window.rrSet=(a,v)=>{RR[a]=v;viewRec('all')};
function board(){const L=ranks(),log=(G.db.recLog||[]).filter(x=>x.s==G.season),{k,c}=RR;
 const seg=(a,o)=>`<div class="rrseg">${o.map(([v,n])=>`<button class="${RR[a]==v?'on':''}" onclick="rrSet('${a}','${v}')">${n}</button>`).join('')}</div>`;
 const name=x=>k=='d'?E(x.who):tNm(x.who);
 return`<div class="rrbar">${seg('k',[['d','드라이버'],['t','구단']])}${seg('c',[['s','한 시즌 최다'],['c','통산 누적'],['x','연속·진기록']])}</div>
 <div class="rrcards">${CAT[k][c].map(([f,l])=>{const id=k+c+f,all=L[id]||[],a=RR.open[id]?all:all.slice(0,3);return`<div class="card rrc" data-rk="${id}"><h3>${l}</h3>${a.length?a.map((x,i)=>`<div class="rrow${i?'':' first'}${x.me?' mine':''}"><i>${i+1}</i><span>${name(x)}${x.me?' <u>내 팀</u>':''}${x.s?` <small>S${x.s}</small>`:''}</span><b>${x.v}</b></div>`).join(''):'<p class="mut">아직 기록 없음</p>'}${all.length>3?`<button class="rrmore" onclick="rrMore('${id}')">${RR.open[id]?'접기':`더보기 (${all.length-3}명 더)`.replace('명',k=='t'?'팀':'명')}</button>`:''}</div>`}).join('')}</div>
 <div class="card"><h3>시즌 ${G.season}에 갱신된 기록 (${log.length})</h3>${log.length?`<div class="rrlog">${log.map(x=>`<div><small>R${x.r}</small> ${x.x}</div>`).join('')}</div>`:'<p class="mut">서킷 기록은 바로, 최다 기록은 첫 시즌 이후부터 쌓입니다.</p>'}</div>`}
/* 드라이버 탭: 최고 옆에 최저·평균 순위 (리타이어 제외) */
function addRanks(){const H=hist(),th=[...document.querySelectorAll('#app th')].find(e=>e.textContent.trim().startsWith('최고'));if(!th)return;
 const i=th.cellIndex,t=th.closest('table');
 [...t.rows].forEach(tr=>{const head=tr.cells[0].tagName=='TH',n=tr.cells[1]?.textContent.trim(),p=(H[n]||[]).map(x=>x[3]).filter(x=>x>0);
  (head?['최저','평균']:p.length?[Math.max(...p)+'위',(p.reduce((a,b)=>a+b,0)/p.length).toFixed(1)+'위']:['–','–']).forEach((v,j)=>{const e=document.createElement(head?'th':'td');e.textContent=v;tr.insertBefore(e,tr.cells[i+1+j]||null)})})}
function tracks(){const L=CIRC.map(c=>({c,r:G.db.trk[c.id]})).filter(x=>x.r),log=G.db.recLog||[];
 if(!L.length)return'<div class="card"><p class="mut">레이스를 치르면 서킷 기록이 쌓입니다.</p></div>';
 return`<div class="rrgrid">${L.map(({c,r})=>{const n={};r.w.forEach(x=>n[x.d]=(n[x.d]||0)+1);const king=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];
  return`<div class="card" data-rk="${c.id}"><h3>${c.n} <small class="mut">${c.km}km · ${r.g}회</small></h3><table class="rt rt2">${TK4.map(([k,l,sub])=>{const x=r[k];return`<tr><th>${l}<br><small>${sub}</small>${x?`<td><b class="${x.me?'up':''}">${tm(x.t)}</b><td>${dotT(x.c,x.d)} <small>S${x.s}</small>${x.s==G.season?' <em>이번 시즌</em>':''}`:'<td colspan=2 class="mut">–'}</tr>`}).join('')}</table>
  ${king?`<p>최다 우승 <b>${E(king[0])}</b> ${king[1]}승</p>`:''}<details><summary>역대 우승자</summary>${r.w.slice().reverse().map(x=>`<div>S${x.s} R${x.r} · ${dotT(x.c,x.d)}</div>`).join('')}</details></div>`}).join('')}</div>`}
SUBT.rec.unshift(['all','기록판']);
/* 소식함 → 해당 기록 카드로 이동해 강조 */
window.rrGo=(type,key)=>{if(type=='b'){RR.k=key[0];RR.c=key[1];RR.open[key]=false}
 goTab('rec',type=='t'?'trk':'all');
 const el=[...document.querySelectorAll('#app [data-rk]')].find(e=>e.dataset.rk===key);
 if(el){el.classList.add('rrhl');el.scrollIntoView({block:'center'})}};
const _view=viewRec;
viewRec=function(sub){sub=sub||'all';if(sub=='all'||sub=='trk'){ensure();$('#app').innerHTML=`<div class="top"><h1>기록실</h1><div class="mut">레이스 ${G.db.races.length}회 · 완료 시즌 ${G.db.seasons.length}회</div></div><div class="rr2">${sub=='all'?board():tracks()}</div>`;injectNav('rec',sub)}
 else{_view(sub);$('#app').classList.add('rrx');if(sub=='drv')addRanks()}};
const st=document.createElement('style');st.textContent=`
.rrbar{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:12px}.rrseg{display:flex;gap:4px}.rrseg button.on{background:var(--ac);color:#111}
.rrcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:10px;margin-bottom:10px;align-items:start}.rrc{margin:0!important;max-height:460px;overflow:auto}.rrmore{width:100%;margin-top:6px}
.rrow{display:flex;align-items:center;gap:8px;padding:6px 4px;border-top:1px solid var(--line);color:#e9eefb}.rrow span{flex:1}
.rrow i{font-style:normal;color:var(--mut);width:14px}.rrow b{font-size:17px;font-variant-numeric:tabular-nums}
.rrow.first b{font-size:30px;color:var(--ac)}.rrow.first{font-size:15px;font-weight:700}
.rrow.mine{box-shadow:inset 3px 0 #5aa9ff;background:#5aa9ff14}.rrow u{text-decoration:none;font-size:10px;border:1px solid #5aa9ff;color:#9ccbff;border-radius:3px;padding:0 3px}
.rrow span *{color:inherit!important}
.rrhl{outline:2px solid var(--ac);outline-offset:-2px}
.rrgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:10px;align-items:start}
.rr2 .card{overflow-x:auto;margin-bottom:10px}.rr2 table{width:100%}.rr2 td,.rr2 th{text-align:left;padding:7px 8px}
.rr2 td b,.rrx .rt td{font-variant-numeric:tabular-nums}.rr2 em{font-style:normal;font-size:11px;color:var(--ac)}
.rrlog{max-height:180px;overflow:auto}.rrlog div{padding:4px 0;border-bottom:1px solid var(--line)}
.rrx .rt tr:nth-child(even){background:#ffffff08}.rrx .rt td{padding:7px 8px}
#rrToast{position:fixed;z-index:9999;right:10px;top:calc(56px + env(safe-area-inset-top,0px));max-width:min(340px,90vw);max-height:40vh;overflow:auto;background:#161d2e;color:#e9eefb;border:1px solid #ffb43a;border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.5}
#rrToast b{color:#ffb43a}`;document.head.appendChild(st);
})();
