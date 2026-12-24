/* 프리시즌(4턴)·여름휴가(2턴) · 구단 연구 (새 시즌 규정은 js/regulation.js)
   세이브(선택 필드): G.off={s,k,left} · G.offDone={pre,sum}(마친 시즌) · team.res 연구 0~100 · me.resAt 마지막 연구 라운드 */
const OFF={pre:{n:'프리시즌',t:4},sum:{n:'여름휴가',t:2}};
const REG={cost:40,pt:8,turnPt:12,dev:40};
function offState(){if(!G||(window.TEST_START&&!window.OFFTEST))return null;const k=G.race==0?'pre':G.race==Math.floor(RACES/2)?'sum':null;if(!k)return null;G.offDone||={};if(G.offDone[k]===G.season)return null;
 if(!G.off||G.off.s!==G.season||G.off.k!==k)G.off={s:G.season,k,left:OFF[k].t};return G.off}
const resOf=t=>Math.round(t.res||0);
const resAdd=(t,n)=>{t.res=Math.min(100,(t.res||0)+n*(1-(t.res||0)/150))};
const canDev=m=>m.proj.length<rdSlotMax(m)&&[...Object.keys(PART),...Object.keys(WPART)].some(k=>m.rd[k]!=null&&!(k=='aero'&&m.rd.fw!=null)&&m.rd[k]<99&&!m.proj.some(q=>q.p==k)&&!atrFull(m,k)&&devLeft(m)>=rdCost(m,k));
const resKey=()=>G.season+'-'+G.race;
function doResearch(){const m=ME();if(canDev(m)||m.money<REG.cost||m.resAt===resKey())return;m.money-=REG.cost;m.resAt=resKey();resAdd(m,REG.pt);save();rdView()}
function resCardHTML(){const m=ME(),r=resOf(m),can=canDev(m),done=m.resAt===resKey();return`<div class="card"><h3>🔬 구단 연구 <span class="mut">새 규정에서도 개발 성과를 지켜 줍니다</span></h3><div class="wtb"><span>연구 수준</span><i><u style="width:${r}%"></u></i><b>${r} / 100</b></div>
 <p>새 규정 적용 때: 남는 개발분 <b>+${Math.round(RG.resKeep*r)}%p</b>, 모든 부품 <b>+${(RG.resLift*r/100).toFixed(1)}</b></p><button ${can||done||m.money<REG.cost?'disabled':''} onclick="doResearch()">${can?'지금은 개발할 수 있어 연구 대기':done?'이번 라운드 연구 완료':`연구 진행 ${REG.cost}💰`}</button></div>`}
/* 휴식기 한 턴: 개발·스페어 제작·공사가 1칸 진행되고, 고른 집중 분야의 보너스를 받음 */
function offTurn(f){const o=offState();if(!o)return;const m=ME();
 if(f=='dev'){m.proj.forEach(q=>q.gain++);devLeft(m);m.devBud+=REG.dev;m.devCap=capOf(m)+REG.dev}
 else if(f=='res')resAdd(m,REG.turnPt);
 else{for(const k in m.pc)m.pc[k]=Math.min(99,m.pc[k]+2);[0,1].forEach(i=>{const p=parts(i);for(const n in PRT.list)p[n]=Math.min(100,p[n]+25)});sync(m)}
 const done=tickRD(false);spTick();facStep();if(done.length)tlNews(`📐 ${OFF[o.k].n} 개발 완료: ${done.join(', ')}`,true,'car');
 if(--o.left<=0){G.offDone[o.k]=G.season;G.off=null}save();hub();if(done.length)alert('개발 완료: '+done.join(', '))}
function offCardHTML(o){const m=ME(),n=OFF[o.k].t,b=(f,t,d)=>`<button class="offb" onclick="offTurn('${f}')"><b>${t}</b><small>${d}</small></button>`;
 return`<div class="card offc"><h2>${o.k=='pre'?'🌱':'🏖️'} ${OFF[o.k].n} ${n-o.left+1} / ${n}턴 <span class="mut">${nowTx()}</span></h2><p class="mut">지금만 선수 이적이 가능합니다. 개발·시설·선수 화면에서 준비한 뒤, 이번 턴에 집중할 분야를 고르세요. 턴마다 개발과 제작·공사가 한 경기만큼 진행됩니다.</p>
 <div class="offg">${b('dev','🛠 개발 집중',`진행 중인 개발 성과 +1 · 개발 예산 +${REG.dev}`)}${b('res','🔬 연구 집중',`연구 수준 상승 (지금 ${resOf(m)})`)}${b('team','🔧 크루 · 정비 집중','피트 크루 +2 · 부품 내구도 +25')}</div>
 <div class="offn"><button onclick="goTab('drv','mkt')">🔁 이적 시장</button><button onclick="goTab('rd')">📐 차량 설계</button><button onclick="goTab('fac')">🏭 시설</button></div></div>`}
{const f=prep;prep=function(){if(offState()){hub();return}return f.apply(this,arguments)}}
{const vs=viewSeason;viewSeason=function(){vs.apply(this,arguments);const o=offState();if(!o)return;const d=document.querySelector('#app .sdash'),t=document.querySelector('#app .top');if(!d&&!t)return;document.querySelectorAll('#app button[onclick="prep()"]').forEach(x=>x.remove());
 if(d)d.insertAdjacentHTML('afterbegin',`<div class="d-full">${offCardHTML(o)}</div>`);else t.insertAdjacentHTML('afterend',offCardHTML(o))}}
{const rv=rdView;rdView=function(){rv.apply(this,arguments);document.querySelector('#app .rdx-sum')?.insertAdjacentHTML('afterend',resCardHTML())}}
