/* ---------- 훈련 결과를 확률로 (트레이닝 코치 · 훈련 시설) ----------
   예전: 훈련하면 항상 정해진 폭(+g)만큼 오름.
   지금: 최소 +1 은 보장, 나머지(g-1)점은 점마다 '성공 확률'로 판정, 그리고 시설 덕분에 보너스 +1 이 붙을 수도 있다.
     오름 = 1 + (성공한 점수) + (시설 보너스)       단, 선수의 성장 한계(mx)를 넘지 못한다
     성공 확률  p  = 0.75 + (트레이닝 코치 − 50) × 0.005   (0.50 ~ 0.99)
     보너스 확률 pb = 0.10 + (훈련 시설 − 50) × 0.005       (0.02 ~ 0.45) · 시설 75 이상이면 두 번째 보너스(확률 pb/2)도 판정
   트레이닝 코치(tc)·훈련 시설(fa)은 R&D · 스태프 화면의 스태프 목록에서 보강하고, 경기당 급여가 조금 늘어난다.
   숫자는 아래 TRX 한 곳에서 조정한다. 이 파일을 index.html 에서 빼면 예전처럼 항상 정해진 폭만큼 오른다. */
const TRX={pBase:.75,pCoach:.005,pMin:.5,pMax:.99,bBase:.10,bFac:.005,bMin:.02,bMax:.45,bis2:75,sal:.05,def:50};
const trPS=()=>trCl(TRX.pBase+((ME().st.tc??TRX.def)-50)*TRX.pCoach,TRX.pMin,TRX.pMax);
const trBS=()=>trCl(TRX.bBase+((ME().st.fa??TRX.def)-50)*TRX.bFac,TRX.bMin,TRX.bMax);
const trRoom=(d,k)=>(d.mx[k]||99)-(d[k]??50);

/* 스태프 목록에 두 칸 추가 (R&D · 스태프 화면이 STAFF 를 그대로 돌려서 보여 준다) */
STAFF.tc=['트레이닝 코치','선수 훈련 성공 확률 ↑ (오르는 폭이 덜 깎임)'];
STAFF.fa=['훈련 시설','훈련 때 보너스 성장 +1 이 붙을 확률 ↑'];
if(typeof ECON!='undefined'&&ECON.cost){ECON.cost.tc??=TRX.sal;ECON.cost.fa??=TRX.sal}

/* 새 스태프 값 채우기 (예전 세이브 포함) */
{const f=ensure;ensure=function(){const r=f.apply(this,arguments);try{if(G&&G.teams)G.teams.forEach(t=>{if(t.st){t.st.tc??=Math.round(t.crew||TRX.def);t.st.fa??=Math.round(t.crew||TRX.def)}})}catch(e){console.error(e)}return r}}

/* 한 번 훈련했을 때 나올 수 있는 값 */
function trRoll(d,k,g){const p=trPS(),pb=trBS(),fa=ME().st.fa??TRX.def;let base=1;
  for(let j=1;j<g;j++)if(Math.random()<p)base++;
  let bonus=0;if(Math.random()<pb)bonus++;if(fa>=TRX.bis2&&Math.random()<pb/2)bonus++;
  return{base,bonus}}
/* 기대값 (추천 훈련 점수에 쓴다) */
function trExp(d,k,g){const p=trPS(),pb=trBS(),fa=ME().st.fa??TRX.def,e=1+(g-1)*p+pb+(fa>=TRX.bis2?pb/2:0);return Math.max(0,Math.min(trRoom(d,k),e))}
/* 능력치 줄 버튼 글자 '+1~3✦' (✦ = 시설 보너스가 더 붙을 수 있음) */
function trLabel(d,k,g){return(g>1?'+1~'+g:'+1')+(trRoom(d,k)>g?'✦':'')}
function trTip(d,k,g){const p=Math.round(trPS()*100),pb=Math.round(trBS()*100);
  return`최소 +1 보장${g>1?' · 나머지 '+(g-1)+'점은 점마다 '+p+'% 확률':''} · 시설 보너스 +1 확률 ${pb}% (트레이닝 코치 ${ME().st.tc} · 훈련 시설 ${ME().st.fa})`}

/* 훈련 실행: 확률로 판정하고 결과를 화면에 남긴다 */
var TRL=null;
{const f=trainStat;trainStat=function(i,k){const m=ME(),d=m.drivers[i];prof(d);const g=tlTrainGain(d,k),c=25+Math.round((d[k]??50)/2);
  if(g<=0||m.money<c)return;
  m.money-=c;const r=trRoll(d,k,g),got=tlGain(d,k,r.base+r.bonus),bonus=Math.max(0,got-Math.min(got,r.base));
  const nm=(DST.find(x=>x[0]==k)||[0,k])[1];
  TRL={i,k,n:nm,got,max:g,bonus,t:Date.now()};
  save();viewDrivers()}}

/* R&D · 스태프 화면 : 코치·시설 효과 한 줄 */
{const f=rdView;rdView=function(){const r=f.apply(this,arguments);try{const m=ME(),h=[...document.querySelectorAll('#app .card h3')].find(e=>e.textContent.trim()=='스태프');
  if(h)h.parentElement.insertAdjacentHTML('beforeend',`<p class="mut">훈련 : 트레이닝 코치 ${m.st.tc} → 점마다 성공 확률 ${Math.round(trPS()*100)}% (최소 +1 보장) · 훈련 시설 ${m.st.fa} → 보너스 +1 확률 ${Math.round(trBS()*100)}%${(m.st.fa??0)>=TRX.bis2?' (두 번째 보너스도 판정)':' (75 이상이면 두 번째 보너스도 판정)'}</p>`)}catch(e){console.error(e)}return r}}
