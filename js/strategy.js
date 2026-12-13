/* UI-4 전략 화면 (참고 20): 피트 윈도우 · 간격과 배틀 · 전 차량 스틴트. 읽기 전용 */
const STG={loss:20,col:{S:'#e5484d',M:'#f5d142',H:'#d8dee9',I:'#3fbf6a',W:'#3b82f6'},timer:0};
/* 실제 피트 손실(초): 인·아웃랩 − 직전 랩×2 의 중앙값. 표본이 없으면 기본 추정값 */
function stPitLoss(){const a=[];R.cars.forEach(c=>(c.pits||[]).forEach(p=>{const t=l=>{const h=c.hist.find(h=>h.l==l);return h&&h.t},x=t(p.l-1),y=t(p.l),z=t(p.l+1);
  if(x&&y&&z){const v=(y+z-2*x)*K;if(v>3&&v<60)a.push(v)}}));a.sort((m,n)=>m-n);return a.length?{s:a[a.length>>1],n:a.length}:{s:STG.loss,n:0}}
/* 뒤차 b 가 앞차 a 를 따라가는 데 걸리는 시간(초) */
const secGap=(a,b)=>(a.d-b.d)*(b.last?b.last/TL:1/Math.max(80,b.v))*K;
function stPit(o){const L=stPitLoss();return R.pl.map(c=>{if(c.dnf||c.fin)return`<p><b>${c.code}</b> ${c.dnf?'리타이어':'완주'}</p>`;if(c.ps)return`<p><b>${c.code}</b> 피트 작업 중</p>`;
  const rest=o.filter(a=>a!==c&&!a.dnf),p=o.indexOf(c),pos=p+rest.filter((a,i)=>i>=p&&secGap(c,a)<L.s).length,f=rest[pos-1],b=rest[pos];
  return`<p><b>${c.code}</b> 지금 피트인하면 약 <b style="color:#f5d142">${L.s.toFixed(1)}초</b> 손실 · P${p+1} → <b>P${pos+1}</b> 복귀<br><span class="mut">앞 ${f?f.code+' +'+Math.max(0,secGap(f,c)+L.s).toFixed(1)+'s':'없음'} · 뒤 ${b?b.code+' '+Math.max(0,secGap(c,b)-L.s).toFixed(1)+'s':'없음'}</span></p>`}).join('')+`<p class="mut">${L.n?'이번 경기 피트 '+L.n+'회 실측':'아직 실측이 없어 기본 추정값'}</p>`}
function stBattle(o){const run=o.filter(c=>!c.dnf&&!c.fin&&!c.ps);return run.slice(1).map((c,i)=>{const a=run[i],s=Math.max(0,secGap(a,c));
  const h=c.hist.slice(-2).map(x=>{const y=a.hist.find(y=>y.l==x.l);return y?(x.at-y.at)*K:null}),d=h.length==2&&h[0]!=null&&h[1]!=null?h[1]-h[0]:0;
  const col=s<1?'#e5604d':s<2?'#ff9a4d':'#5a6a90';
  return`<tr class="${c.pl?'me':''}"><td>P${o.indexOf(c)+1} <b>${c.code}</b><td style="width:55%"><span style="display:block;height:8px;width:${Math.min(100,s*20)}%;background:${col}"></span><td style="text-align:right">${s.toFixed(1)}s<td title="직전 랩 대비">${d<-.05?'<b style="color:#4cc38a">▲ 접근</b>':d>.05?'<span class="mut">▼ 벌어짐</span>':''}<td>${s<1?'OT권':s<2?'접전':''}<td class="mut">→ ${a.code}</tr>`}).join('')}
function stStint(o){return o.map(c=>{let from=0;const seg=(t,to)=>{const w=Math.max(0,to-from)/LAPS*100;const r=`<i title="${TIRE[t].n} ${from+1}~${to}랩" style="width:${w}%;background:${STG.col[t]||'#888'}"></i>`;from=to;return r};
  const s=(c.pits||[]).map(p=>seg(p.a,p.l)).join('')+seg(c.tire,Math.min(LAPS,c.fin?c.endL:c.lap));
  return`<tr class="${c.pl?'me':''}"><td><b>${c.code}</b><td style="width:100%"><span style="display:flex;height:10px;background:#1c2740">${s}</span><td>${c.dnf?'DNF':c.stops+'회'}</tr>`}).join('')}
function stDraw(){const el=$('#stg');if(!el)return;if(!$('#stgb')){stClose();return}const o=order(),box=(t,h)=>`<div style="flex:1;min-width:300px"><h3>${t}</h3>${h}</div>`;
  $('#stgc').innerHTML=box('피트 윈도우',stPit(o))+box('간격 · 배틀',`<table class="rt" style="width:100%">${stBattle(o)}</table>`)+box('타이어 스틴트',`<table class="rt" style="width:100%">${stStint(o)}</table>`)}
function stClose(){clearInterval(STG.timer);const el=$('#stg');if(el)el.remove()}
function stToggle(){if($('#stg'))return stClose();if(typeof cdClose=='function')cdClose();const el=document.createElement('div');el.id='stg';
  el.style.cssText='position:fixed;left:3%;right:3%;top:56px;max-height:75vh;overflow:auto;background:#131b2ef5;border:1px solid #2a3555;padding:12px;z-index:50';
  el.innerHTML='<div style="display:flex;justify-content:space-between"><b>전략</b><button onclick="stClose()">✕</button></div><div id="stgc" style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"></div>';
  document.body.appendChild(el);stDraw();STG.timer=setInterval(stDraw,500)}
