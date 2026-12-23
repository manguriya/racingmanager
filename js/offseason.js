/* 프리시즌(4턴)·여름휴가(2턴) · 구단 연구 · 시즌 평균 회귀
   세이브(선택 필드): G.off={s,k,left} · G.offDone={pre,sum}(마친 시즌) · team.res 연구 0~100 · me.resAt 마지막 연구 라운드 */
const OFF={pre:{n:'프리시즌',t:4},sum:{n:'여름휴가',t:2}};
const REG={keep:.7,keepR:.2,lift:5,cost:40,pt:8,turnPt:12,carry:.4,dev:40};
function offState(){if(!G||(window.TEST_START&&!window.OFFTEST))return null;const k=G.race==0?'pre':G.race==Math.floor(RACES/2)?'sum':null;if(!k)return null;G.offDone||={};if(G.offDone[k]===G.season)return null;
 if(!G.off||G.off.s!==G.season||G.off.k!==k)G.off={s:G.season,k,left:OFF[k].t};return G.off}
const resOf=t=>Math.round(t.res||0),regKeep=r=>REG.keep+REG.keepR*r/100,regLift=r=>REG.lift*r/100;
const resAdd=(t,n)=>{t.res=Math.min(100,(t.res||0)+n*(1-(t.res||0)/150))};
const canDev=m=>m.proj.length<rdSlotMax(m)&&[...Object.keys(PART),...Object.keys(WPART)].some(k=>m.rd[k]!=null&&!(k=='aero'&&m.rd.fw!=null)&&m.rd[k]<99&&!m.proj.some(q=>q.p==k)&&!atrFull(m,k)&&devLeft(m)>=rdCost(m,k));
const resKey=()=>G.season+'-'+G.race;
function doResearch(){const m=ME();if(canDev(m)||m.money<REG.cost||m.resAt===resKey())return;m.money-=REG.cost;m.resAt=resKey();resAdd(m,REG.pt);save();rdView()}
function resCardHTML(){const m=ME(),r=resOf(m),can=canDev(m),done=m.resAt===resKey();return`<div class="card"><h3>🔬 구단 연구 <span class="mut">다음 시즌 평균 회귀 때 성능을 지켜 줍니다</span></h3><div class="wtb"><span>연구 수준</span><i><u style="width:${r}%"></u></i><b>${r} / 100</b></div>
 <p>다음 시즌: 평균과의 차이 <b>${Math.round(regKeep(r)*100)}%</b> 유지 · 모든 부품 <b>+${regLift(r).toFixed(1)}</b></p><button ${can||done||m.money<REG.cost?'disabled':''} onclick="doResearch()">${can?'지금은 개발할 수 있어 연구 대기':done?'이번 라운드 연구 완료':`연구 진행 ${REG.cost}💰`}</button></div>`}
/* 휴식기 한 턴: 개발·스페어 제작·공사가 1칸 진행되고, 고른 집중 분야의 보너스를 받음 */
function offTurn(f){const o=offState();if(!o)return;const m=ME();
 if(f=='dev'){m.proj.forEach(q=>q.gain++);devLeft(m);m.devBud+=REG.dev}
 else if(f=='res')resAdd(m,REG.turnPt);
 else{for(const k in m.pc)m.pc[k]=Math.min(99,m.pc[k]+2);[0,1].forEach(i=>{const p=parts(i);for(const n in PRT.list)p[n]=Math.min(100,p[n]+25)});sync(m)}
 const done=tickRD(false);spTick();const b=m.fac&&m.fac.build;for(const k in b||{})if(--b[k]<=0){m.fac[k]=facLv(k)+1;delete b[k]}
 if(--o.left<=0){G.offDone[o.k]=G.season;G.off=null}save();hub();if(done.length)alert('개발 완료: '+done.join(', '))}
function offCardHTML(o){const m=ME(),n=OFF[o.k].t,b=(f,t,d)=>`<button class="offb" onclick="offTurn('${f}')"><b>${t}</b><small>${d}</small></button>`;
 return`<div class="card offc"><h2>${o.k=='pre'?'🌱':'🏖️'} ${OFF[o.k].n} ${n-o.left+1} / ${n}턴</h2><p class="mut">지금만 선수 이적이 가능합니다. 개발·시설·선수 화면에서 준비한 뒤, 이번 턴에 집중할 분야를 고르세요. 턴마다 개발과 제작·공사가 한 경기만큼 진행됩니다.</p>
 <div class="offg">${b('dev','🛠 개발 집중',`진행 중인 개발 성과 +1 · 개발 예산 +${REG.dev}`)}${b('res','🔬 연구 집중',`연구 수준 상승 (지금 ${resOf(m)})`)}${b('team','🔧 크루 · 정비 집중','피트 크루 +2 · 부품 내구도 +25')}</div>
 <div class="offn"><button onclick="goTab('drv','mkt')">🔁 이적 시장</button><button onclick="goTab('rd')">📐 차량 설계</button><button onclick="goTab('fac')">🏭 시설</button></div></div>`}
{const f=prep;prep=function(){if(offState()){hub();return}return f.apply(this,arguments)}}
{const vs=viewSeason;viewSeason=function(){vs.apply(this,arguments);const o=offState();if(!o)return;const d=document.querySelector('#app .sdash'),t=document.querySelector('#app .top');if(!d&&!t)return;document.querySelectorAll('#app button[onclick="prep()"]').forEach(x=>x.remove());
 if(d)d.insertAdjacentHTML('afterbegin',`<div class="d-full">${offCardHTML(o)}</div>`);else t.insertAdjacentHTML('afterend',offCardHTML(o))}}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);document.querySelector('#app .rdx-sum')?.insertAdjacentHTML('afterend',resCardHTML())}}
/* 새 시즌: 부품 성능이 전체 평균 쪽으로 돌아감. 연구가 높을수록 덜 돌아가고 기본값이 올라감 (AI 는 엔지니어 능력만큼 연구) */
{const ns=nextSeason;nextSeason=function(){const r=ns.apply(this,arguments);G.teams.forEach(t=>{if(!t.me)t.res=Math.max(0,Math.min(80,t.st.eng*.6+rnd(-10,15)))});
 const keys=Object.keys(G.teams[0].rd).filter(k=>typeof G.teams[0].rd[k]=='number'),avg=Object.fromEntries(keys.map(k=>[k,G.teams.reduce((a,t)=>a+(t.rd[k]||0),0)/G.teams.length]));
 G.teams.forEach(t=>{const v=t.res||0;keys.forEach(k=>{if(t.rd[k]!=null)t.rd[k]=Math.max(1,Math.min(99,Math.round(avg[k]+(t.rd[k]-avg[k])*regKeep(v)+regLift(v))))});rdDerive(t);sync(t);t.res=v*REG.carry});G.mk.forEach(d=>d.pts=0);G.off=null;save();pre();return r}}
