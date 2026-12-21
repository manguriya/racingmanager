/* ---------- 💬 레이스 코멘트 (S3-1) ----------
   레이스 사건(RACE_EV)을 구독해 시간순으로 보여 준다(최신이 위). 필터: 전체 · 내 팀 · 사고 · 전략. 세이브에는 넣지 않는다. */
const CM={f:'all',max:150,un:0,cool:30};
const CMF=[['all','전체'],['mine','내 팀'],['inc','사고'],['str','전략']];
const CMC={inc:['사고','#e5604d'],str:['전략','#ffb43a'],etc:['중계','#6fd3ff']};
function cmCat(n,d){if(n==='race:pit'||['order','radio','part'].includes(d.kind))return'str';
  if(n!=='race:msg'||['off','dmg','punct','fire','sweep'].includes(d.kind))return'inc';return'etc'}
function cmAdd(d,n){if(!R||!d||!d.msg)return;
  if(!R.cmL){R.cmL=[];CM.un=0}
  const key=['battle','blue'].includes(d.kind)?d.kind+d.code:d.msg,gap=key===d.msg?8:CM.cool;
  if(R.cmL.some(m=>m.key===key&&R.t-m.t<gap))return;/* 중복·쿨다운 */
  R.cmL.unshift({key,t:R.t,lap:Math.max(1,Math.min(LAPS,R.lead)),cat:cmCat(n,d),mine:!!(d.me||d.mine),msg:d.msg.replace('📻 ','')});
  if(R.cmL.length>CM.max)R.cmL.pop();
  if($('#cmp'))cmDraw();else CM.un++;cmBadge()}
for(const n of RACE_EV)EV.on(n,cmAdd,0,'레이스 코멘트');
function cmBadge(){const b=$('#cmb');if(b)b.textContent='💬 코멘트'+(CM.un&&!$('#cmp')?' '+Math.min(99,CM.un):'')}
function cmDraw(){const el=$('#cml');if(!el)return;
  for(const[k]of CMF)$('#cmf_'+k).classList.toggle('on',CM.f===k);
  const L=((R&&R.cmL)||[]).filter(m=>CM.f==='all'||(CM.f==='mine'?m.mine:m.cat===CM.f));
  el.innerHTML=L.map(m=>`<div class="pwm" style="border-color:${CMC[m.cat][1]}${m.mine?';background:rgba(255,180,58,.14)':''}"><span class="mut">L${m.lap}</span> <b style="color:${CMC[m.cat][1]}">${CMC[m.cat][0]}</b> ${E(m.msg)}</div>`).join('')||'<p class="mut">아직 소식이 없어요</p>'}
function cmClose(){const el=$('#cmp');if(el)el.remove()}
function cmToggle(){if($('#cmp'))return cmClose();const el=document.createElement('div');el.id='cmp';
  el.style.cssText='position:fixed;right:8px;top:var(--ht,56px);width:340px;overflow:auto;box-sizing:border-box;background:#131b2ef5;border:1px solid #2a3555;border-radius:10px;padding:10px;z-index:40;font-size:12px';
  el.innerHTML=`<div class="dkh"><b>💬 레이스 코멘트</b><span style="flex:1"></span><button onclick="cmClose()">✕</button></div><div class="dkb">${CMF.map(([k,t])=>`<button id="cmf_${k}" onclick="CM.f='${k}';cmDraw()">${t}</button>`).join('')}</div><div id="cml"></div>`;
  document.body.appendChild(el);CM.un=0;cmDraw();cmBadge()}
