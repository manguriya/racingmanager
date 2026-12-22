/* 기록실 개편: 기록판(시즌·통산 최다) · 서킷 카드 · 기록 갱신 알림. files.js 에서 빼면 예전 화면 */
(()=>{
const tm=t=>{const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=(t%60).toFixed(3).padStart(6,'0');return h?h+':'+String(m).padStart(2,'0')+':'+s:m+':'+s};
const TK4=[['bl','랩 레코드','결승'],['pt','폴 레코드','예선'],['tr','트랙 레코드','전 세션'],['bw','최단 레이스','총 시간']];
const F=[['w','우승'],['pts','승점'],['p','포디움'],['pl','폴'],['fl','패스트랩']];
/* 모든 최다 기록: {키:{n:이름, who, v, s, me}} */
function book(){const db=G.db,B={},my=ME().name;
 const put=(k,n,who,v,s,me)=>{if(v>0&&(!B[k]||v>B[k].v))B[k]={n,who,v,s,me}};
 const T={},tt=(s,n)=>T[s+'|'+n]||(T[s+'|'+n]={s,n,w:0,pts:0,p:0});
 Object.values(db.drv).forEach(d=>{const me=d.team==my;
  [...F,['ch','챔피언'],['r','출전']].forEach(([f,l])=>put('dc'+f,'통산 최다 '+l,d.n,d[f],0,me));
  Object.entries(d.sea).forEach(([s,x])=>{F.forEach(([f,l])=>put('ds'+f,'한 시즌 최다 '+l,d.n,x[f],+s,x.t==my));tt(s,x.t).pts+=x.pts})});
 const run={};let last='',c=0;
 db.races.forEach(r=>{if(r.wt)tt(r.s,r.wt).w++;(r.podT||[]).forEach(n=>tt(r.s,n).p++);
  c=r.w&&r.w==last?c+1:1;last=r.w;if(r.w)put('dcrun','최다 연속 우승',r.w,c,0,r.wt==my)});
 Object.values(T).forEach(x=>[['w','우승'],['pts','승점'],['p','포디움']].forEach(([f,l])=>put('ts'+f,'한 시즌 최다 '+l,x.n,x[f],+x.s,x.n==my)));
 Object.values(db.team).forEach(t=>[...F,['ch','타이틀']].forEach(([f,l])=>put('tc'+f,'통산 최다 '+l,t.n,t[f],0,t.n==my)));
 return B}
function toast(title,lines,ms){if(!lines.length)return;document.getElementById('rrToast')?.remove();
 const d=document.createElement('div');d.id='rrToast';d.innerHTML='<b>'+title+'</b>'+lines.map(x=>'<div>'+x+'</div>').join('');d.onclick=()=>d.remove();document.body.appendChild(d);setTimeout(()=>d.remove(),ms)}
const _settle=settle;
settle=function(tp){dbInit();const id=TK().id,a=book(),ta={...(G.db.trk[id]||{})},done=G.db.seasons.length>0,s=G.season,rn=G.race+1;
 const out=_settle.apply(this,arguments);
 try{const b=book(),tb=G.db.trk[id]||{},log=G.db.recLog||(G.db.recLog=[]),msg=[];
  TK4.forEach(([k,l])=>{const o=ta[k],n=tb[k];if(o&&n&&n.t<o.t){const x=`${E(TK().n)} ${l} ${tm(n.t)} · ${E(n.d)} (−${(o.t-n.t).toFixed(3)}초)`;msg.push(x);log.unshift({s,r:rn,x})}});
  if(done)Object.keys(b).forEach(k=>{const o=a[k],n=b[k];if(o&&n.v>o.v&&(n.who!=o.who||n.s!=o.s)){const x=`${k[0]=='d'?'드라이버':'구단'} ${n.n} ${n.v} · ${E(n.who)} (이전 ${E(o.who)} ${o.v})`;msg.push(x);log.unshift({s,r:rn,x})}});
  log.length=Math.min(log.length,200);save();toast('🏆 기록 갱신',msg,12000)}catch(e){console.warn(e)}
 return out};
/* 레이스 중 랩 레코드 경신 알림 */
let key='',best=0;
setInterval(()=>{try{if(!document.body.classList.contains('rc')||TSIM||!R?.cars){key='';return}
 const rec=G.db?.trk?.[TK().id]?.bl;if(!rec)return;const k=TK().id+G.season+'/'+G.race;if(k!=key){key=k;best=rec.t}
 R.cars.forEach(c=>{const t=c.best*K;if(c.best&&t<best){best=t;toast('⏱ 랩 레코드 경신',[`${E(c.drv.name)} ${tm(t)}`],6000)}})}catch(e){}},1000);
const who=(x,c)=>x?`<td class="${x.me?'up':''}"><b>${x.v}</b> ${E(x.who)}${x.s?` <small>S${x.s}</small>`:''}${x.s==G.season?' <em>이번 시즌</em>':''}`:'<td class="mut">–';
function board(){const B=book(),log=G.db.recLog||[];
 const tbl=(p,title,rows)=>`<div class="card"><h3>${title}</h3><table class="rt rt2"><tr><th>항목<th>한 시즌 최다<th>통산 최다</tr>${rows.map(([f,l])=>`<tr><th>${l}${who(B[p+'s'+f])}${who(B[p+'c'+f])}</tr>`).join('')}</table></div>`;
 const cur=log.filter(x=>x.s==G.season);
 return`<div class="card"><h3>시즌 ${G.season}에 갱신된 기록 (${cur.length})</h3>${cur.length?`<div class="rrlog">${cur.map(x=>`<div><small>R${x.r}</small> ${x.x}</div>`).join('')}</div>`:'<p class="mut">아직 없습니다. 서킷 기록은 바로, 최다 기록은 첫 시즌을 마친 뒤부터 갱신 내역이 쌓입니다.</p>'}</div>
 <div class="rrgrid">${tbl('d','드라이버',[...F,['run','연속 우승'],['ch','챔피언'],['r','출전']])}${tbl('t','구단',[...F,['ch','타이틀']])}</div>`}
function tracks(){const L=CIRC.map(c=>({c,r:G.db.trk[c.id]})).filter(x=>x.r),log=G.db.recLog||[];
 if(!L.length)return'<div class="card"><p class="mut">레이스를 치르면 서킷 기록이 쌓입니다.</p></div>';
 return`<div class="rrgrid">${L.map(({c,r})=>{const n={};r.w.forEach(x=>n[x.d]=(n[x.d]||0)+1);const king=Object.entries(n).sort((a,b)=>b[1]-a[1])[0];
  return`<div class="card"><h3>${c.n} <small class="mut">${c.km}km · ${r.g}회</small></h3><table class="rt rt2">${TK4.map(([k,l,sub])=>{const x=r[k];return`<tr><th>${l}<br><small>${sub}</small>${x?`<td><b class="${x.me?'up':''}">${tm(x.t)}</b><td>${dotT(x.c,x.d)} <small>S${x.s}</small>${x.s==G.season?' <em>이번 시즌</em>':''}`:'<td colspan=2 class="mut">–'}</tr>`}).join('')}</table>
  ${king?`<p>최다 우승 <b>${E(king[0])}</b> ${king[1]}승</p>`:''}<details><summary>역대 우승자</summary>${r.w.slice().reverse().map(x=>`<div>S${x.s} R${x.r} · ${dotT(x.c,x.d)}</div>`).join('')}</details></div>`}).join('')}</div>`}
SUBT.rec.unshift(['all','기록판']);
const _view=viewRec;
viewRec=function(sub){sub=sub||'all';if(sub=='all'||sub=='trk'){ensure();$('#app').innerHTML=`<div class="top"><h1>기록실</h1><div class="mut">레이스 ${G.db.races.length}회 · 완료 시즌 ${G.db.seasons.length}회</div></div><div class="rr2">${sub=='all'?board():tracks()}</div>`;injectNav('rec',sub)}
 else{_view(sub);$('#app').classList.add('rrx')}};
const st=document.createElement('style');st.textContent=`
.rrgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:10px;align-items:start}
.rr2 .card{overflow-x:auto;margin-bottom:10px}.rr2 table{width:100%}.rr2 td,.rr2 th{text-align:left;padding:7px 8px}
.rr2 td b,.rrx .rt td{font-variant-numeric:tabular-nums}.rr2 em{font-style:normal;font-size:11px;color:var(--ac)}
.rrlog{max-height:180px;overflow:auto}.rrlog div{padding:4px 0;border-bottom:1px solid var(--line)}
.rrx .rt tr:nth-child(even){background:#ffffff08}.rrx .rt td{padding:7px 8px}
#rrToast{position:fixed;z-index:9999;right:10px;top:calc(56px + env(safe-area-inset-top,0px));max-width:min(340px,90vw);max-height:40vh;overflow:auto;background:#161d2e;color:#e9eefb;border:1px solid #ffb43a;border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.5}
#rrToast b{color:#ffb43a}`;document.head.appendChild(st);
})();
