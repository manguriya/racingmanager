/* S4-4 ① 제조사 화면 · AI 팀 공급 관계. 차량 → '제조사' 탭.
   공급사 목록·성능·비용은 parts.js 의 ENGS 를 그대로 읽는다. 내 팀 계약은 me.sup (부품 생산 화면에서 변경).
   AI 팀: t.mkr (선택 필드, 처음 쓸 때 차 성능 순으로 배정). 아직 AI 차 성능·경제에는 영향 없음. */
const MKORD=['zen','wk','hay','alb','dur','eco','std'];
function mkEnsure(){let dirty=false;
  [...G.teams].filter(t=>!t.me).sort((a,b)=>(b.car||0)-(a.car||0)).forEach((t,i)=>{if(!ENGS[t.mkr]){t.mkr=MKORD[i%MKORD.length];dirty=true}});
  if(dirty)save()}
const mkOf=t=>t.me?engSup():t.mkr;
function mkHTML(){const cur=engSup();
  return`<div class="engg">${Object.keys(ENGS).map(k=>{const e=ENGS[k],L=G.teams.filter(t=>mkOf(t)==k),on=k==cur;
    return`<div class="esup${on?' on':''}" style="--sc:${e.c}"><div class="esh"><i>${e.m}</i><span><b>${e.n}</b><small>${e.t}${on?' · ✓ 계약 중':''}</small></span></div><p>${e.d}</p>
  <dl><dt>출력</dt><dd>${e.p>0?'+':''}${e.p}</dd><dt>마모</dt><dd>×${e.w}</dd><dt>1시즌 (경기당)</dt><dd>${e.fee?e.fee+'💰':'무료'}</dd><dt>2시즌 (경기당)</dt><dd>${e.fee?Math.round(e.fee*ENGC.k[2])+'💰':'–'}</dd><dt>공급 팀</dt><dd>${L.length}곳</dd></dl>
  <div>${L.map(t=>`<div style="font-size:12px">${dotTS(t.color,t.name)}</div>`).join('')||'<span class="mut" style="font-size:12px">공급 팀 없음</span>'}</div></div>`}).join('')}</div>
  <p><button onclick="goTab('parts')">계약 변경은 부품 생산 화면에서</button></p>
  <p class="mut" style="font-size:12px">다른 팀의 공급 관계는 지금은 정보 표시용이며 그 팀의 차 성능에는 영향을 주지 않습니다. 계약 중 변경하면 남은 경기 비용의 ${ENGC.brk*100}%가 해지금입니다.</p>`}
function viewMaker(){ensure();mkEnsure();$('#app').innerHTML=`<div class="top"><h1>차량 · 제조사</h1><div>💰 <b>${Math.round(ME().money)}</b></div></div>`+mkHTML();injectNav('car','maker')}
SUBT.car.push(['maker','제조사']);
{const f=goTab;goTab=function(t,s){if(t=='car'&&s=='maker'){ensure();if(G.debt>=debtMax()){hub();return}viewMaker();window.scrollTo(0,0);return}return f.apply(this,arguments)}}
if(typeof TIP_TX!='undefined')TIP_TX['제조사']='엔진 공급사별 성능·비용과 공급 팀';
