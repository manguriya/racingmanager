/* ---------- 팀 아이덴티티 (2026-12-20): 시즌별 리버리 · 타이틀(메인) 스폰서 · 표시 이름 ----------
   실제 F1 처럼 팀 대표 컬러(t.color = 바디색)는 그대로 두고, 시즌마다 패턴·보조색·포인트색을 새로 정해 새 디자인을 선보인다.
   t.name 은 저장·기록의 키라서 절대 바꾸지 않는다. 메인 스폰서 이름이 붙은 이름은 화면 표시용 tDisp(t) 로만 만든다.
   저장 필드(모두 추가형이라 SAVE_VERSION 은 그대로): t.lb(기본 보조색) · t.lh({시즌:리버리}) · t.livS(AI 리버리 시즌) · t.tt/t.ttS(AI 타이틀 스폰서/시즌) · 계약 c.t(내 팀 메인 스폰서 표시) */
const TI_POOL=['펠릭스 오일','아크 로보틱스','쿠로 전기','베가 파이낸셜','모노리스 건설','헬릭스 바이오','리오 에어라인','스톰 에너지','프리즘 소프트','노던 스틸','카이로스 보험','다이아 쥬얼리','에코 모터스','루멘 조명'];
const tiH=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0};
const tiTeam=x=>typeof x=='string'?(G&&G.teams&&G.teams.find(t=>t.name==x))||null:x;
/* 시즌 리버리: 같은 (팀, 시즌)이면 항상 같은 결과. 바디색은 유지, 패턴은 지난 시즌과 다르게 */
function seasonLiv(t,s){const base=t.liv||autoLiv(t),lb=t.lb||{p:base.p,a:base.a,fin:base.fin||'gloss'},h=tiH(t.name+':'+s),
  ps=[lb.p,lb.a,'#f4f4f4','#15181d'],as=[lb.a,lb.p,'#ffcc00','#f4f4f4','#15181d'];
 let pat=1+h%17;const prev=(t.lh&&t.lh[s-1])||base;if(pat==prev.pat)pat=pat%17+1;
 let p=ps[(h>>>3)%ps.length],a=as[(h>>>6)%as.length];if(p==a)a=a==lb.a?'#15181d':lb.a;
 return{pat,b:base.b,p,a,fin:(h%5==0?(lb.fin=='gloss'?'matte':'gloss'):lb.fin),num:base.num!==false}}
function tiHist(t,s,L){const h=t.lh||(t.lh={});h[s]={...L};const k=Object.keys(h).map(Number).sort((a,b)=>b-a);k.slice(8).forEach(x=>delete h[x])}
/* 메인 스폰서: 내 팀은 계약 중 c.t 표시된 것, AI 는 시즌마다 배정 (없는 팀도 있음) */
function tiTitleOf(x){const t=tiTeam(x);if(!t)return'';if(t.me){const c=(G.sp||[]).find(c=>c.t);return c&&SP[c.i]?SP[c.i][0]:''}return t.tt||''}
function tDisp(x){const t=tiTeam(x),n=typeof x=='string'?x:x&&x.name;if(!t)return n||'';const tt=tiTitleOf(t);return tt?tt+' '+t.name:t.name}
function tiFix(){const a=G.sp||[];let seen=false;a.forEach(c=>{if(c.t){if(seen)delete c.t;else seen=true}});if(a.length&&!seen)a[0].t=1}
function tiSetTitle(i){const c=G.sp.find(c=>c.i==i);if(!c)return;G.sp.forEach(x=>delete x.t);c.t=1;save();viewSpon('ct')}
function tiSeason(){if(!G||!G.teams)return;const used=new Set(),me=ME();
 G.teams.forEach(t=>{if(t.me)return;if(t.ttS==G.season){if(t.tt)used.add(t.tt);return}
  const h=tiH(t.name+'#'+G.season);t.tt='';if(h%10<7){for(let k=0;k<TI_POOL.length;k++){const n=TI_POOL[(h+k)%TI_POOL.length];if(!used.has(n)){t.tt=n;used.add(n);break}}}t.ttS=G.season});
 G.teams.forEach(t=>{if(t.me){tiHist(t,G.season,t.liv||autoLiv(t));return}
  if(t.livS==null){t.livS=G.season;const L=t.liv||autoLiv(t);t.lb={p:L.p,a:L.a,fin:L.fin||'gloss'};tiHist(t,G.season,L);return}
  if(t.livS!==G.season){t.liv=seasonLiv(t,G.season);t.livS=G.season}
  if(!t.lh||!t.lh[G.season])tiHist(t,G.season,t.liv||autoLiv(t))})}
{const e=ensure;ensure=function(){const v=e.apply(this,arguments);try{tiSeason()}catch(x){console.error(x)}return v}}
/* 내 팀: 리버리 디자이너에서 '이번 시즌 추천' (바디색 유지, 패턴·보조색만 새로) */
function tiSuggest(){const m=ME();if(!m.lb){const L=m.liv||autoLiv(m);m.lb={p:L.p,a:L.a,fin:L.fin||'gloss'}}
 const cur=LV||m.liv||autoLiv(m);LV={...seasonLiv({...m,liv:{...cur,b:cur.b}},G.season+((G.tiN=(G.tiN||0)+1)))};lvUI()}
/* 프리시즌: 시즌 이름·메인 스폰서 안내 */
{const p=pre;pre=function(){ensure();const r=p.apply(this,arguments);try{const m=ME(),tt=tiTitleOf(m),none=!G.sp.length;
 const h=`<div class="card"><h3>🏷 시즌 ${G.season} 팀 이름</h3><p><b>${E(tDisp(m))}</b></p>
 <p class="mut" style="font-size:12px">${tt?'메인 스폰서: '+E(tt)+' (스폰서 계약 화면에서 바꿀 수 있어요)':'메인 스폰서가 없어요. 스폰서 계약에서 계약하면 첫 계약이 메인이 되고, 👑 버튼으로 바꿀 수 있어요.'}${G.season==1&&none?' 첫 시즌도 직접 스폰서를 고르세요.':''}</p>
 <div class="cp"><button onclick="finance()">💼 스폰서 계약</button><button onclick="livery()">🎨 리버리 변경</button></div></div>`;
 $('#app').insertAdjacentHTML('beforeend',h)}catch(e){console.error(e)}return r}}
/* 팀 정보창: 시즌별 리버리 갤러리 */
{const f=tlLivHTML;tlLivHTML=function(t){let h=f.apply(this,arguments);try{const ks=Object.keys(t.lh||{}).map(Number).sort((a,b)=>b-a);
 if(ks.length>1)h+=`<div class="mut" style="font-size:12px;margin:6px 0 2px">시즌별 리버리</div><div class="pgrid">${ks.map(s=>`<canvas class="tiG" width="64" height="36" title="시즌 ${s} · ${PAT[t.lh[s].pat]||'단색'}" data-i="${G.teams.indexOf(t)}" data-s="${s}"></canvas>`).join('')}</div>`}catch(e){}return h}}
{const f=tlLivDraw;tlLivDraw=function(){f.apply(this,arguments);try{document.querySelectorAll('canvas.tiG').forEach(c=>{const t=G.teams[+c.dataset.i],L=t&&t.lh&&t.lh[+c.dataset.s];if(L)drawLiv(c,{...L,num:false},3)})}catch(e){}}}
