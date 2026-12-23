/* S4-2 시설: 풍동 · 시뮬레이터 · 정비고 (R&D 센터는 rd.js). 내 팀만.
   세이브: me.fac.{wt,sim,gar} 레벨 · me.fac.build.{키} 완공까지 남은 경기 (모두 선택 필드)
   조정값: FACS (cost 건설비 · time 건설 경기 수 · up 레벨별 경기당 유지비) */
const FACS={
 wt:{n:'풍동',ic:'🌬️',cost:[400,800,1400],time:[2,3,3],up:[0,8,16,28],eff:l=>l?`공력 개발 성과 +${l*4}% · 그 외 +${l*2}%${l>=2?' · 공력 개발 1경기 단축':''}`:'효과 없음'},
 sim:{n:'시뮬레이터',ic:'🖥️',cost:[300,600,1000],time:[1,2,2],up:[0,5,10,18],eff:l=>l?`경기마다 트랙 숙련도 +${l*2} · 차량 숙련도 +${l}`:'효과 없음'},
 gar:{n:'정비고',ic:'🔧',cost:[250,500,900],time:[1,2,2],up:[0,4,9,15],eff:l=>l?`피트 작업 −${l*2}% · 부품 수리·교체 −${l*8}%`:'효과 없음'}};
const facLv=(k,m=ME())=>Math.max(0,Math.min(3,((m.fac&&m.fac[k])|0)));
const facRepK=()=>1-facLv('gar')*.08;
const AEROP=['aero','fw','rw','fl'];
function facBuy(k){const m=ME(),f=FACS[k],l=facLv(k),c=f.cost[l];if(l>=3||m.money<c||m.fac?.build?.[k])return;m.money-=c;((m.fac||={}).build||={})[k]=f.time[l];save();facView()}
/* 풍동: 개발을 시작할 때 성과(소수는 확률 반올림)와 기간에 반영 */
{const s=startRD;startRD=function(p){const m=ME(),n=m.proj.length;s.apply(this,arguments);const l=facLv('wt'),q=m.proj[n];if(!l||!q)return;const k=1+l*(AEROP.includes(p)?.04:.02);
 q.gain=Math.floor(q.gain*k+Math.random());q.hi=Math.ceil(q.hi*k);if(l>=2&&AEROP.includes(p)&&q.left>1){q.left--;q.t--}save();rdView()}}
{const pp=pitPlan;pitPlan=function(t){const r=pp.apply(this,arguments);if(t&&t.me)r.t*=1-facLv('gar',t)*.02;return r}}
/* 시뮬레이터 */
EV.on('race:finish',()=>{const l=facLv('sim');if(!l||!R||!G.wk||G.wk.simDone)return;G.wk.simDone=true;const e=proTrk(TK().id);
 for(const c of R.pl){const v=e.d[c.drv.name]||0;e.d[c.drv.name]=Math.min(100,v+2*l*Math.max(0,1-v/130));famGain(c.di,l)}save()},0,'시뮬레이터');
/* 경기 정산: 유지비를 내고 공사를 한 경기 진행 (이번에 완공된 시설은 다음 경기부터 유지비) */
EV.on('settle:income',e=>{const m=ME(),sum=Object.keys(FACS).reduce((a,k)=>a+FACS[k].up[facLv(k)],0);if(sum)e.add('시설 유지비',-sum,'cost');
 const b=m.fac&&m.fac.build;for(const k in b||{})if(--b[k]<=0){m.fac[k]=facLv(k)+1;delete b[k]}},0,'시설');
const facCardsHTML=()=>{const m=ME();return`<div class="card"><h3>🏭 팩토리 시설 <span class="mut">건설에 몇 경기가 걸리고, 지은 뒤에는 경기마다 유지비를 냅니다</span></h3><div class="facg">${Object.entries(FACS).map(([k,f])=>{const l=facLv(k),left=m.fac?.build?.[k],max=l>=3;
 return`<div class="facc"><div class="fach"><i>${f.ic}</i><b>${f.n}</b><span>Lv ${l}/3</span></div><div class="facp">${[1,2,3].map(i=>`<u class="${i<=l?'on':left&&i==l+1?'bd':''}"></u>`).join('')}</div>
 <p>지금: ${f.eff(l)}${l?` <span class="mut">(유지비 ${f.up[l]}💰)</span>`:''}</p>${max?'':`<p class="mut">Lv ${l+1}: ${f.eff(l+1)} · 유지비 ${f.up[l+1]}💰</p>`}
 <button ${max||left||m.money<f.cost[l]?'disabled':''} onclick="facBuy('${k}')">${max?'최대 레벨':left?'공사 중 · '+left+'경기 남음':`Lv ${l+1} 건설 ${f.cost[l]}💰 · ${f.time[l]}경기`}</button></div>`}).join('')}</div></div>`};
{const fv=facView;facView=function(){fv.apply(this,arguments);const c=document.querySelector('#app button[onclick^="buyRdFac"]')?.closest('.card'),a=document.querySelector('#app');if(c)c.insertAdjacentHTML('afterend',facCardsHTML());else a.insertAdjacentHTML('beforeend',facCardsHTML())}}
