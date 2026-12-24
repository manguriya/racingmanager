/* S4-2 시설: 풍동 · 시뮬레이터 · 정비고 (R&D 센터는 rd.js). 내 팀만.
   세이브: me.fac.{wt,sim,gar} 레벨 · me.fac.build.{키} 완공까지 남은 경기 (모두 선택 필드)
   조정값: FACS (cost 건설비 · time 건설 경기 수 · up 레벨별 경기당 유지비) */
const FACS={
 wt:{n:'풍동',ic:'🌬️',cost:[400,800,1400,2100,3000],time:[2,3,3,4,4],up:[0,8,16,28,42,60],eff:l=>l?`공력 개발 성과 +${l*3}% · 그 외 +${l*1.5}% · 풍동 런 효과↑ · 상관관계 불량↓${l>=2?' · 공력 개발 1경기 단축':''}`:'효과 없음'},
 sim:{n:'시뮬레이터',ic:'🖥️',cost:[300,600,1000,1500,2200],time:[1,2,2,3,3],up:[0,5,10,18,27,38],eff:l=>l?`프랙티스 세팅 진행 +${l*2}% · 경기마다 트랙 숙련도 +${l*2} · 차량 숙련도 +${l}`:'효과 없음'},
 gar:{n:'정비고',ic:'🔧',cost:[250,500,900,1400,2000],time:[1,2,2,3,3],up:[0,4,9,15,23,32],eff:l=>l?`피트 작업 −${l*1.5}% · 부품 수리·교체 −${l*7}%`:'효과 없음'}};
const facLv=(k,m=ME())=>Math.max(0,Math.min(5,((m.fac&&m.fac[k])|0)));
const facRepK=()=>1-facLv('gar')*.07;
/* 풍동·CFD 를 쓸 수 있는 부품과 효율(성과 배율). 엔진·배터리는 다이노 영역이라 제외 */
const WTE={aero:1,fw:1,rw:1,fl:1,chs:.7,cool:.6},AEROP=Object.keys(WTE);
function facBuy(k){const m=ME(),f=FACS[k],l=facLv(k),c=f.cost[l];if(l>=5||m.money<c||m.fac?.build?.[k])return;m.money-=c;((m.fac||={}).build||={})[k]=f.time[l];save();facView()}
/* 풍동: 개발을 시작할 때 성과(소수는 확률 반올림)와 기간에 반영 */
{const s=startRD;startRD=function(p){const m=ME(),n=m.proj.length;s.apply(this,arguments);const l=facLv('wt'),q=m.proj[n];if(!l||!q)return;const k=1+l*(AEROP.includes(p)?.03:.015);
 q.gain=Math.floor(q.gain*k+Math.random());q.hi=Math.ceil(q.hi*k);if(l>=2&&AEROP.includes(p)&&q.left>1){q.left--;q.t--}save();rdView()}}
{const pp=pitPlan;pitPlan=function(t){const r=pp.apply(this,arguments);if(t&&t.me)r.t*=1-facLv('gar',t)*.015;return r}}
/* 시뮬레이터 */
const simSetK=t=>t.me?1+facLv('sim',t)*.02:1;   /* 프랙티스 '세팅 개선' 진행 폭 (내 팀만, Lv5 = +10%) */
EV.on('race:finish',()=>{const l=facLv('sim');if(!l||!R||!G.wk||G.wk.simDone)return;G.wk.simDone=true;const e=proTrk(TK().id);
 for(const c of R.pl){const v=e.d[c.drv.name]||0;e.d[c.drv.name]=Math.min(100,v+2*l*Math.max(0,1-v/130));famGain(c.di,l)}save()},0,'시뮬레이터');
/* 경기 정산: 유지비를 내고 공사를 한 경기 진행 (이번에 완공된 시설은 다음 경기부터 유지비) */
EV.on('settle:income',e=>{const m=ME(),sum=Object.keys(FACS).reduce((a,k)=>a+FACS[k].up[facLv(k)],0);if(sum)e.add('시설 유지비',-sum,'cost');
 facStep()},0,'시설');
/* 공사 1경기분 진행 (경기 정산 · 휴식기 턴 공용). 완공되면 소식함에 알림 */
function facStep(){const m=ME(),b=m.fac&&m.fac.build;for(const k in b||{})if(--b[k]<=0){m.fac[k]=facLv(k)+1;delete b[k];tlNews(`🏭 시설 완공: ${FACS[k].n} Lv${m.fac[k]}`,true,'fac')}}
const facCardsHTML=()=>{const m=ME();return`<div class="card"><h3>🏭 팩토리 시설 <span class="mut">건설에 몇 경기가 걸리고, 지은 뒤에는 경기마다 유지비를 냅니다</span></h3><div class="facg">${Object.entries(FACS).map(([k,f])=>{const l=facLv(k),left=m.fac?.build?.[k],max=l>=5;
 return`<div class="facc"><div class="fach"><i>${f.ic}</i><b>${f.n}</b><span>Lv ${l}/5</span></div><div class="facp">${[1,2,3,4,5].map(i=>`<u class="${i<=l?'on':left&&i==l+1?'bd':''}"></u>`).join('')}</div>
 <p>지금: ${f.eff(l)}${l?` <span class="mut">(유지비 ${f.up[l]}💰)</span>`:''}</p>${max?'':`<p class="mut">Lv ${l+1}: ${f.eff(l+1)} · 유지비 ${f.up[l+1]}💰</p>`}
 <button ${max||left||m.money<f.cost[l]?'disabled':''} onclick="facBuy('${k}')">${max?'최대 레벨':left?'공사 중 · '+left+'경기 남음':`Lv ${l+1} 건설 ${f.cost[l]}💰 · ${f.time[l]}경기`}</button></div>`}).join('')}</div></div>`};
{const fv=facView;facView=function(){fv.apply(this,arguments);const c=document.querySelector('#app button[onclick^="buyRdFac"]')?.closest('.card'),a=document.querySelector('#app');if(c)c.insertAdjacentHTML('afterend',facCardsHTML());else a.insertAdjacentHTML('beforeend',facCardsHTML())}}

/* ATR 풍동·CFD 운영 (2026 F1 슬라이딩 스케일): 7위 100% = 테스트 기간당 풍동 런 320 · CFD 2000, 한 순위마다 ±5% (1위 70% ~ 10위 이하·신규 115%)
   게임의 테스트 기간 = 3경기. 남은 양은 이월 안 됨. 배분 순위는 시즌 시작·중반에 갱신(rd.js devRank)
   me.wt={k:시즌-기간, run, cfd} 사용량 · 개발 항목 q.wt/q.cf 투입 묶음 수 */
const WT={runs:320,cfd:2000,per:3,rb:32,cb:200,cap:5,hr:.25};
const atrOf=n=>n==null?1.15:Math.min(1.15,.7+.05*n),atrPct=t=>atrOf(devRank(t));
function wtState(){const m=ME(),k=G.season+'-'+Math.floor(G.race/WT.per);if(!m.wt||m.wt.k!==k)m.wt={k,run:0,cfd:0};const p=atrPct(m),run=Math.round(WT.runs*p),cfd=Math.round(WT.cfd*p);
 return{p,run,cfd,left:Math.max(0,run-m.wt.run),cleft:Math.max(0,cfd-m.wt.cfd)}}
const wtRisk=q=>Math.max(.02,.25-.04*facLv('wt')-.01*(q.cf||0));
const wtGain=()=>.3+.04*facLv('wt');
function wtUse(i,t){const m=ME(),q=m.proj[i],s=wtState();if(!q||(q[t]||0)>=WT.cap||(t=='wt'?s.left<WT.rb:s.cleft<WT.cb))return;q[t]=(q[t]||0)+1;if(t=='wt')m.wt.run+=WT.rb;else m.wt.cfd+=WT.cb;save();rdView()}
/* 완료되는 개발에 투입분 반영. 상관관계 불량이면 풍동 몫은 사라지고 CFD 몫만 남음 */
{const tk=tickRD;tickRD=function(all){const bad=[];for(const q of ME().proj){if(!(all||q.left<=1)||!(q.wt||q.cf))continue;const fail=q.wt&&Math.random()<wtRisk(q),v=((q.cf||0)*.15+(fail?0:(q.wt||0)*wtGain()))*(WTE[q.p]||1);q.gain+=Math.floor(v+Math.random());delete q.wt;delete q.cf;if(fail)bad.push(partNm(q.p))}
 const done=tk.apply(this,arguments);bad.forEach(n=>{const i=done.findIndex(d=>d.includes(n));if(i>=0)done[i]+=' (풍동 상관관계 불량)'});return done}}
function wtCardHTML(){const m=ME(),s=wtState(),n=devRank(m),bar=(l,v,t,u)=>`<div class="wtb"><span>${l}</span><i><u style="width:${v/t*100}%"></u></i><b>${v} / ${t}${u}</b></div>`;
 const rows=m.proj.map((q,i)=>!AEROP.includes(q.p)?'':`<div class="wtr"><b>${partNm(q.p)}</b><span class="mut">효율 ${Math.round(WTE[q.p]*100)}% · 남은 ${q.left}경기 · 상관관계 불량 ${Math.round(wtRisk(q)*100)}%</span><button ${(q.wt||0)>=WT.cap||s.left<WT.rb?'disabled':''} onclick="wtUse(${i},'wt')">풍동 ${WT.rb}런 (${q.wt||0}/${WT.cap})</button><button ${(q.cf||0)>=WT.cap||s.cleft<WT.cb?'disabled':''} onclick="wtUse(${i},'cf')">CFD ${WT.cb}개 (${q.cf||0}/${WT.cap})</button></div>`).join('');
 return`<div class="card"><h3>🌬️ 풍동 · CFD 운영 <span class="mut">배분 ${Math.round(s.p*100)}% (${n==null?'신규 팀':(n+1)+'위'}) · ${WT.per}경기마다 새로 지급, 남은 양은 사라짐</span></h3>${bar('풍동 런',s.left,s.run,'')}${bar('바람 가동',s.left*WT.hr,s.run*WT.hr,'시간')}${bar('CFD 형상',s.cleft,s.cfd,'개')}
 ${rows||'<p class="mut">윙·플로어·섀시·냉각 부품을 개발 중일 때 풍동 런과 CFD를 투입할 수 있어요.</p>'}<p class="mut">적용 효율: ${AEROP.filter(k=>k!='aero').map(k=>partNm(k)+' '+Math.round(WTE[k]*100)+'%').join(' · ')}</p><p class="mut">풍동 1묶음 성과 +${wtGain().toFixed(2)} (상관관계가 맞을 때) · CFD 1묶음 +0.15, 불량 확률 −1%p</p></div>`}
const wtTableHTML=()=>{const me=devRank(ME());return`<div class="card"><h3>📊 ATR 순위별 배분</h3><table class="wtt"><tr><th>순위</th><th>비율</th><th>풍동 런</th><th>CFD</th></tr>${G.teams.map((t,i)=>{const p=atrOf(i);return`<tr class="${i==me?'me':''}"><td>${i+1}위</td><td>${Math.round(p*100)}%</td><td>${Math.round(WT.runs*p)}</td><td>${Math.round(WT.cfd*p)}</td></tr>`}).join('')}</table></div>`};
{const rv=rdView;rdView=function(){rv.apply(this,arguments);document.querySelector('#app .rdx-sum')?.insertAdjacentHTML('afterend',wtCardHTML())}}
{const fv=facView;facView=function(){fv.apply(this,arguments);document.querySelector('#app .facg')?.closest('.card').insertAdjacentHTML('afterend',wtTableHTML())}}
