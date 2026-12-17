/* ---------- stage 5: R&D · staff · pit crew ---------- */
const PART={eng:['엔진','최고 속도·가속 (내연기관 + 전기모터 50:50)'],aero:['공력','코너 속도·X-모드 효과'],chs:['섀시','제동·타이어 마모'],bat:['배터리','오버테이크 출력·충전']};
const CREW={gun:['타이어 건맨','휠 교체 시간 (가장 큰 비중)'],jack:['잭맨','차체 들기·내리기'],rel:['릴리스 담당','출발 신호·실수 방지']};
const STAFF={mech:['정비 스태프','기계 고장 ↓ · 피트 수리·교체 시간 ↓'],eng:['R&D 엔지니어','개발 성과 ↑·기간 ↓ · 부품 교체비 ↓'],pu:['파워유닛 엔지니어','엔진·배터리 마모 ↓ · 배터리 회생 ↑'],ch:['섀시 엔지니어','섀시·기어박스 마모·파손 ↓ · 타이어 마모 ↓'],ana:['데이터 분석가','세팅 개선 폭 ↑ · 타이어 데이터 추가 확보'],re0:['엔지니어 (1번 차)','전담 무전 · 세팅 · 피트 실수 ↓'],re1:['엔지니어 (2번 차)','전담 무전 · 세팅 · 피트 실수 ↓'],sc:['스카우터','선수 능력치·잠재력 정보가 더 정확해지고 스카우트 효율 ↑']};
const avg=o=>Object.values(o).reduce((a,b)=>a+b,0)/Object.keys(o).length;
function sync(t){t.car=Math.round(avg(t.rd));t.crew=Math.round(avg(t.pc))}
const rdCost=(t,p)=>Math.round(55+t.rd[p]*1.6);
const rdTime=t=>t.st.eng>=70?1:2;
const rdGain=t=>[Math.round(1+t.st.eng/40),Math.round(3+t.st.eng/30)];
const pcCost=(t,k)=>Math.round(30+t.pc[k]*.8),stCost=(t,k)=>Math.round(45+t.st[k]*1.1);
function pitPlan(t,di=0){const p=t.pc,base=1.3+(100-p.gun)*.016+(100-p.jack)*.006+(100-p.rel)*.004,err=Math.random()<(.02+.14*(1-avg(p)/100))*specF(t.st&&t.st['re'+di]);return{t:base+(err?rnd(1,2.6):0)+rnd(0,.25),err}}
function startRD(p){const m=ME(),c=rdCost(m,p);if(m.money<c||m.proj.length>=2||m.proj.some(q=>q.p==p)||m.rd[p]>=99)return;m.money-=c;const[a,b]=rdGain(m);m.proj.push({p,left:rdTime(m),t:rdTime(m),lo:a,hi:b,gain:Math.round(rnd(a,b+.99))});save();rdView()}
function trainPC(k){const m=ME(),c=pcCost(m,k);if(m.money<c||m.pc[k]>=99)return;m.money-=c;m.pc[k]=Math.min(99,m.pc[k]+5);sync(m);save();rdView()}
function upST(k){const m=ME(),c=stCost(m,k);if(m.money<c||m.st[k]>=99)return;m.money-=c;m.st[k]=Math.min(99,m.st[k]+5);save();rdView()}
/* UI-5 ③ R&D 진행 표시 (화면만): q.t=시작 때 기간 · q.lo~q.hi=시작 때 예상 성과(옛 세이브엔 없어 현재 값으로 대체). 실제 성과 q.gain 은 화면에 쓰지 않음 */
const rdQ=(m,q)=>{const g=rdGain(m),t=Math.max(q.t||rdTime(m),q.left),lo=q.lo??g[0],hi=q.hi??g[1];return{t,done:t-q.left,pct:Math.round((t-q.left)/t*100),lo,hi}};
const rdSlots=m=>`<div class="rdq">${[0,1].map(i=>{const q=m.proj[i];if(!q)return`<div class="rdqs emp"><b>개발 슬롯 ${i+1}</b><span class="mut">비어 있음</span></div>`;const r=rdQ(m,q);return`<div class="rdqs"><b>${PART[q.p][0]}</b><span class="rdp"><i style="width:${Math.max(6,r.pct)}%"></i></span><span>${r.done}/${r.t}경기 · <b>${q.left}경기 남음</b></span><span class="mut">예상 +${r.lo}~${r.hi} → ${rateTag(Math.min(99,m.rd[q.p]+r.lo))}~${rateTag(Math.min(99,m.rd[q.p]+r.hi))}</span></div>`}).join('')}</div>`;
/* 개발 중인 부품 막대: 현재 값 + 예상 성과 구간(옅은 띠: 최소~최대) */
const rdBarQ=(m,q,k)=>{const v=m.rd[k],r=rdQ(m,q),a=Math.min(99-v,r.lo),b=Math.min(99-v,r.hi);return`<span class="bar" style="position:relative"><i style="width:${v}%;background:${rateCol(v)}"></i><i class="rdgh" style="left:${v}%;width:${a}%"></i><i class="rdgh x" style="left:${v+a}%;width:${Math.max(0,b-a)}%"></i></span>`};
function tickRD(all){const done=[];G.teams.forEach(t=>{if(t.me){t.proj=t.proj.filter(q=>{if(all||--q.left<=0){const g=Math.min(99-t.rd[q.p],q.gain);t.rd[q.p]+=g;done.push(`${PART[q.p][0]} +${g}`);return false}return true})}
else aiRdTick(t);sync(t)});return done}
/* 개발실 아이템 카드: 등급 색(core.js RATE)으로 업그레이드 단계를 보여 줌 */
const RDICO={eng:'⚙️',aero:'🌬️',chs:'🏎️',bat:'🔋',gun:'🔫',jack:'🏗️',rel:'🚦',mech:'🔧',pu:'⚡',ch:'🛠️',ana:'📊',re0:'🎧',re1:'🎧',sc:'🔍',tc:'🏋️',fa:'🏟️'};
/* 7칸 = F~S. 지난 등급은 꽉 채우고, 현재 등급 칸은 그 구간 안의 진행률만큼 채움 */
function rdSteps(v){const g=[...RATE].reverse(),cur=g.findIndex(r=>r===rateT(v));
 return`<div class="rdx-st">${g.map((r,i)=>{const hi=g[i+1]?g[i+1][0]:100,f=i<cur?100:i>cur?0:Math.max(12,Math.round((v-r[0])/(hi-r[0])*100));
 return`<span class="${i==cur?'on':''}" style="--sc:${r[2]}"><i style="width:${f}%"></i><em>${r[1]}</em></span>`}).join('')}</div>`}
const rdNext=v=>{const r=[...RATE].reverse().find(r=>r[0]>v);return r?`${r[1]}등급까지 ${r[0]-v}`:'최고 등급'};
const rdBtn=(label,cost,max,money,fn,blocked)=>{const off=max||blocked||money<cost;
 return`<button class="rdx-btn" ${off?'disabled':''} onclick="${fn}"><span>${max?'최대치':label}</span>${max?'':`<span class="rdx-cost">${blocked?blocked:money<cost?'💰'+cost+' · '+Math.ceil(cost-money)+' 부족':'💰'+cost}</span>`}</button>`};
function rdItem(k,name,desc,v,info,foot,cls){const t=rateT(v);
 return`<div class="rdx-it ${cls||''}" style="--rc:${t[2]}">
 <div class="rdx-hd"><span class="rdx-ic">${RDICO[k]||'🔩'}</span><div class="rdx-nm"><b>${name}</b><span>${t[1]}등급 · ${t[3]}</span></div><span class="rdx-v" title="${t[1]}등급 · ${t[3]}">${v}</span></div>
 ${rdSteps(v)}<div class="rdx-nx"><span>${rdNext(v)}</span>${info?`<b>${info}</b>`:''}</div>
 <p class="rdx-ds">${desc}</p>${foot}</div>`}
function rdView(){const m=ME();
const pt0=(1.3+(100-m.pc.gun)*.016+(100-m.pc.jack)*.006+(100-m.pc.rel)*.004).toFixed(2),err=Math.round((.02+.14*(1-avg(m.pc)/100))*100);
const ai=G.teams.filter(t=>!t.me),rk=k=>1+G.teams.filter(t=>t.rd[k]>m.rd[k]).length;
const x=n=>'×'+n.toFixed(2);
const fx={mech:'고장 확률 '+x(1.3-m.st.mech*.006),eng:`개발 ${rdTime(m)}경기 · +${rdGain(m).join('~')}`,pu:'마모 '+x(specF(m.st.pu)),ch:'마모 '+x(specF(m.st.ch)),ana:'세팅 개선 '+x(2-specF(m.st.ana)),re0:'피트 실수 '+x(specF(m.st.re0)),re1:'피트 실수 '+x(specF(m.st.re1))};
if(typeof trPS=='function'){fx.tc=`성공 확률 ${Math.round(trPS()*100)}%`;fx.fa=`보너스 확률 ${Math.round(trBS()*100)}%`}
const car=Object.entries(PART).map(([k,[n,d]])=>{const q=m.proj.find(q=>q.p==k),c=rdCost(m,k),v=m.rd[k];let foot;
 if(q){const r=rdQ(m,q);foot=`<div class="rdx-dev"><div><b>개발 중</b><span>${q.left}경기 남음</span></div><span class="rdx-pg"><i style="width:${Math.max(6,r.pct)}%"></i></span><div><span>예상 +${r.lo}~${r.hi}</span><span>${rateTag(Math.min(99,v+r.lo))} ~ ${rateTag(Math.min(99,v+r.hi))}</span></div></div>`}
 else foot=rdBtn('개발 시작',c,v>=99,m.money,`startRD('${k}')`,m.proj.length>=2?'슬롯이 가득 참':'');
 return rdItem(k,n,d,v,`리그 ${rk(k)}위 / ${G.teams.length}`,foot,q?'dev':'')}).join('');
const crew=Object.entries(CREW).map(([k,[n,d]])=>rdItem(k,n,d,m.pc[k],'',rdBtn('피트 훈련 +5',pcCost(m,k),m.pc[k]>=99,m.money,`trainPC('${k}')`))).join('');
const staff=Object.entries(STAFF).map(([k,[n,d]])=>{const v=m.st[k]??40;return rdItem(k,n,d,v,fx[k]||'',rdBtn('보강 +5',stCost(m,k),v>=99,m.money,`upST('${k}')`))}).join('');
const slots=[0,1].map(i=>{const q=m.proj[i];return`<div class="rdx-kpi"><span>개발 슬롯 ${i+1}</span><b class="${q?'':'mut'}">${q?PART[q.p][0]:'비어 있음'}</b><span>${q?q.left+'경기 남음':'부품을 골라 개발하세요'}</span></div>`}).join('');
$('#app').innerHTML=`<div class="top"><h1>R&D · 스태프</h1><div>💰 <b>${Math.round(m.money)}</b></div></div>
<div class="rdx">
<div class="rdx-sum"><button onclick="hub()">팀 본부로</button>
<div class="rdx-kpi"><span>차량 종합</span><b style="color:${rateCol(m.car)}">${m.car}</b><span>${rdNext(m.car)}</span></div>${slots}
<div class="rdx-kpi"><span>예상 피트 정지</span><b>${pt0}초</b><span>실수 확률 ${err}%</span></div></div>
${rateLegend()}
<section><div class="rdx-sh"><h2>차량 개발</h2><p>동시에 2개까지 · 완료까지 ${rdTime(m)}경기 · 예상 성과 +${rdGain(m).join('~')} · 시즌이 끝나면 즉시 완료</p></div><div class="rdx-g car">${car}</div></section>
<section><div class="rdx-sh"><h2>피트 크루</h2><p>타이어 건맨의 영향이 가장 큽니다. 크루 평균이 낮으면 휠 너트 실수로 1~2.6초가 더 걸릴 수 있습니다.</p></div><div class="rdx-g crew">${crew}</div></section>
<section><div class="rdx-sh"><h2>스태프 · 시설</h2><p>수준을 올리면 경기당 급여도 오릅니다. 색 옆의 수치는 지금 적용되는 효과입니다.</p></div><div class="rdx-g staff">${staff}</div></section>
<div class="rdx-bt">${radarCardHTML()}
<div class="card"><h3>경쟁 팀 비교</h3><table class="rt"><tr><th>팀<th>엔진<th>공력<th>섀시<th>배터리<th>크루</tr>${[m,...ai].map(t=>`<tr class="${t.me?'me':''}"><td><span class="dot" style="background:${t.color}"></span>${tNm(t)}${Object.keys(PART).map(k=>`<td>${rateTag(t.rd[k])}`).join('')}<td>${rateTag(t.crew)}</tr>`).join('')}</table></div></div></div>`}
function prof(d){for(const k of['brk','cor','ovt','def','wet','st','con','cmp','ene'])if(d[k]==null)d[k]=Math.max(25,Math.min(95,Math.round(d.pace+rnd(-12,12))));d.age||=Math.round(rnd(19,33));d.tr||=pick(['공격형','안정형','균형형']);d.sal||=Math.round(d.pace*.4);d.yrs??=2;d.pot||=Math.min(95,Math.round(d.pace+(d.age<27?rnd(5,18):2)));return d}
let market=()=>[...Array(6)].map(()=>prof(mkDrv(rnd(48,76))));
const fee=d=>d.pace*2+(d.age<24?40:0);
function scout(i){const m=ME();if(m.money<15)return;m.money-=15;G.mk[i].seen=true;save();transfer()}
function refresh(){const m=ME();if(m.money<30)return;m.money-=30;G.mk=market();save();transfer()}
function renew(k){const m=ME(),d=m.drivers[k];if(m.money<d.sal*2)return;m.money-=d.sal*2;d.yrs=3;d.sal=Math.round(d.pace*.42);save();transfer()}
function hire(i,k){const m=ME(),n=G.mk[i],o=m.drivers[k],c=fee(n)+(o.yrs>0?o.sal*2:0);if(m.money<c||!confirm(`${o.name} 방출, ${n.name} 영입. 비용 ${c}💰`))return;m.money-=c;n.yrs=2;m.drivers[k]=n;G.mk.splice(i,1);save();transfer()}
function transfer(){const m=ME(),open=G.race==0,info=d=>`<td>${d.name}<div class="mut" style="font-size:11px">${sub(d)}</div><td>${d.age}<td>${d.tr}<td>${d.pace}<td>${d.tm}<td>${d.sal}`;
$('#app').innerHTML=`<div class="top"><h1>선수 · 이적 시장</h1><div>💰 <b>${Math.round(m.money)}</b></div></div><button onclick="hub()">팀 본부로</button><p class="mut">${open?'프리시즌: 영입과 재계약이 가능합니다.':'시즌 중에는 스카우팅만 가능합니다.'}</p>
<div class="card"><h3>내 드라이버</h3><table><tr><th>이름<th>나이<th>성향<th>페이스<th>타이어<th>급여<th>계약</tr>${m.drivers.map((d,k)=>`<tr>${info(d)}<td>${d.yrs}년 <button ${open?'':'disabled'} onclick="renew(${k})">재계약 ${d.sal*2}💰</button></tr>`).join('')}</table></div>
<div class="card"><h3>자유 계약 선수</h3><table><tr><th>이름<th>나이<th>성향<th>페이스<th>타이어<th>급여<th>잠재력<th>영입</tr>${G.mk.map((d,i)=>`<tr>${info(d)}<td>${d.seen?d.pot:`<button onclick="scout(${i})">스카우트 15</button>`}<td>${fee(d)}💰 ${[0,1].map(k=>`<button ${open?'':'disabled'} onclick="hire(${i},${k})">${m.drivers[k].name} 교체</button>`).join('')}</tr>`).join('')}</table><button onclick="refresh()">새 후보 찾기 30💰</button></div>`}
function age(){G.teams.forEach(t=>t.drivers=t.drivers.map(d=>{prof(d);d.age++;d.yrs--;for(const k of['brk','cor','ovt','def','wet','st','con','cmp','ene'])d[k]=Math.max(25,Math.min(99,d[k]+(d.age<27?Math.round(rnd(0,3)):d.age>33?-Math.round(rnd(0,3)):Math.round(rnd(-1,1)))));if(d.age<27){d.pace=Math.min(d.pot,d.pace+Math.round(rnd(1,4)));d.tm=Math.min(95,d.tm+Math.round(rnd(1,3)))}else if(d.age>33)d.pace-=Math.round(rnd(1,4));
if(!t.me&&d.age>=38)return prof({...mkDrv(55),age:19});if(d.yrs<=0){d.yrs=1;d.sal=Math.round(d.sal*ECON.raise)}return d}));G.mk=market()}
const rows=it=>it.map(v=>`<tr><td>${v[0]}<td>${v[1]>0?'+':''}${v[1]}</tr>`).join('');
function results(){const _e=$('#intro');if(_e)_e.remove();cancelAnimationFrame(raf);if(R.ro)R.ro.disconnect();releaseRace();document.body.classList.remove("rc","notw","noside","nost");
const tn=TK().n,o=R.fin.concat([...R.dnf].reverse()),win=R.fin[0],wt=win?win.finT+win.pen/K:0,fl=o.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0];let tp=0,html='';
const rk=(a,f)=>{const m=new Map();[...a].sort((x,y)=>f(y)-f(x)).forEach((x,i)=>m.set(x,i+1));return m},allD=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))),tpt0=new Map(G.teams.map(t=>[t,t.pts])),dpt0=new Map(allD.map(x=>[x.d,x.d.pts])),tr0=rk(G.teams,t=>t.pts),dr0=rk(allD.map(x=>x.d),d=>d.pts);
o.forEach((c,i)=>{const fin=i<R.fin.length,p=fin?(PTS[i]||0):0;c.drv.pts+=p;c.team.pts+=p;if(c.pl)tp+=p;
const gd=fin&&c.gp?c.gp-(i+1):0,gch=!fin||!c.gp?'<span class="mut">–</span>':gd>0?'<span class="up">▲'+gd+'</span>':gd<0?'<span class="dn">▼'+(-gd)+'</span>':'<span class="mut">=</span>',pb=c.pits.length?Math.min(...c.pits.map(x=>x.t)):0,gap=!fin?'<span class="mut">'+(c.dsq?'DSQ':'DNF')+'</span>':i==0?ft(wt):endL(c)<endL(win)?'+'+(endL(win)-endL(c))+'랩':'+'+((c.finT+c.pen/K-wt)*K).toFixed(3);
html+=`<tr class="${c.pl?'me':''}" style="${fin?'':'opacity:.55'}"><td class="pos">${fin?i+1:'–'}<td style="box-shadow:inset 4px 0 0 ${c.team.color}"><b>${c.drv.name}</b><div class="mut" style="font-size:11px">${tNm(c.team)}</div><td>${c.gp?"P"+c.gp:"–"}<td>${gch}<td>${gap}<td class="${c===fl?'fl':''}">${c.best?ft(c.best):'–'}${c===fl?' ⚡':''}<td>${c.pits.length?c.pits.length+'회 · 최고 '+pb.toFixed(2)+'s':'<span class="mut">–</span>'}<td>${c.pen||c.srv?(c.srv?'<span style="color:#4cc38a">피트 이행 '+c.srv+'초</span>':'')+(c.srv&&c.pen?'<br>':'')+(c.pen?'<b style="color:#ff9a4d">기록 가산 +'+c.pen+'초</b>':''):'<span class="mut">–</span>'}<td><b>${p||'–'}</b></tr>`});
const tr1=rk(G.teams,t=>t.pts),dr1=rk(allD.map(x=>x.d),d=>d.pts),chg=(a,b)=>{const v=a-b;return v>0?`<span style="color:#4cc38a;font-weight:700">▲${v}</span>`:v<0?`<span style="color:#e5604d;font-weight:700">▼${-v}</span>`:'<span class="mut">–</span>'},gain=v=>v?`<span style="color:#4cc38a">+${v}</span>`:'<span class="mut">–</span>';
const stT=[...G.teams].sort((a,b)=>tr1.get(a)-tr1.get(b)).map(t=>`<tr class="${t.me?'me':''}"><td class="pos">${tr1.get(t)}<td>${chg(tr0.get(t),tr1.get(t))}<td style="box-shadow:inset 4px 0 0 ${t.color}"><b>${tNm(t)}</b><td><b>${t.pts}</b><td>${gain(t.pts-tpt0.get(t))}</tr>`).join('');
const stD=[...allD].sort((a,b)=>dr1.get(a.d)-dr1.get(b.d)).map(x=>`<tr class="${x.t.me?'me':''}"><td class="pos">${dr1.get(x.d)}<td>${chg(dr0.get(x.d),dr1.get(x.d))}<td style="box-shadow:inset 4px 0 0 ${x.t.color}"><b>${x.d.name}</b><div class="mut" style="font-size:11px">${tNm(x.t)}</div><td><b>${x.d.pts}</b><td>${gain(x.d.pts-dpt0.get(x.d))}</tr>`).join('');
const stHTML=`<div class="res-st"><div class="card"><h3>컨스트럭터 순위 · 시즌 누적</h3><div style="max-height:340px;overflow:auto"><table class="rt"><tr><th>#<th>변동<th>팀<th>점수<th>이번 경기</tr>${stT}</table></div></div><div class="card"><h3>드라이버 순위 · 시즌 누적</h3><div style="max-height:340px;overflow:auto"><table class="rt"><tr><th>#<th>변동<th>드라이버<th>점수<th>이번 경기</tr>${stD}</table></div></div></div>`;
const tm=G.teams.map(t=>{const ps=R.cars.filter(c=>c.team.name===t.name).flatMap(c=>c.pits.map(x=>({...x,c})));return{t,ps,best:ps.length?Math.min(...ps.map(x=>x.t)):1e9,avg:ps.length?ps.reduce((a,x)=>a+x.t,0)/ps.length:0,err:ps.filter(x=>x.err).length}}).sort((a,b)=>a.best-b.best);
const pitHTML=`<table class="rt"><tr><th>#<th>팀<th>최고<th>평균<th>횟수<th>실수<th>기록</tr>${tm.map((x,i)=>`<tr class="${x.t.me?'me':''}"><td class="pos">${x.ps.length?i+1:'–'}<td style="box-shadow:inset 4px 0 0 ${x.t.color}"><b>${tNm(x.t)}</b><td class="${i==0&&x.ps.length?'fl':''}">${x.ps.length?x.best.toFixed(2)+'s':'–'}<td>${x.ps.length?x.avg.toFixed(2)+'s':'–'}<td>${x.ps.length}<td>${x.err?'<span style="color:#e5604d">'+x.err+'</span>':'–'}<td class="mut" style="font-size:11px">${x.ps.map(q=>q.c.code+' L'+q.l+' '+q.t.toFixed(2)+(q.err?'⚠':'')).join(' · ')||'–'}</tr>`).join('')}</table>`;
const f=settle(tp);G.race++;G.wk=null;delete G.grid;save();
const pn=R.rcl.filter(e=>e.s||e.k).length,wn=R.rcl.length-pn;
$('#app').innerHTML=`<div class="res"><div class="res-hd"><h1>R${G.race} 결과</h1><span class="mut">${tn}</span><button class="big" onclick="hub()">팀 본부로</button></div>
<div class="chips"><div class="chip"><span class="mut">우승</span><b>${win?win.drv.name:'–'}</b><span class="mut">${win?tShort(win.team)+' · '+ft(wt):''}</span></div>
<div class="chip"><span class="mut">최고 랩</span><b class="fl">${fl?ft(fl.best):'–'}</b><span class="mut">${fl?fl.drv.name:''}</span></div>
<div class="chip"><span class="mut">내 팀 득점</span><b>+${tp}</b><span class="mut">${R.pl.map(c=>{const i=o.indexOf(c);return c.code+' '+(i<R.fin.length?'P'+(i+1):'DNF')}).join(' · ')}</span></div>
<div class="chip"><span class="mut">페널티 / 경고</span><b>${pn}건 / ${wn}건</b><span class="mut">피트에서 이행하지 못한 페널티만 기록에 가산</span></div>
<div class="chip"><span class="mut">이번 경기 손익</span><b style="color:${f.sum<0?'#e5604d':'#4cc38a'}">💰 ${f.sum>0?'+':''}${f.sum}</b><span class="mut">보유 ${Math.round(ME().money).toLocaleString()}</span></div></div>
<div class="res-main"><div class="card"><h3>최종 순위</h3><table class="rt"><tr><th>#<th>드라이버<th>출발<th>변동<th>격차<th>베스트 랩<th>피트<th>페널티<th>점수</tr>${html}</table></div>
<div class="res-col">${stHTML}</div>
<div class="res-col"><div class="card"><h3>이번 경기 정산</h3><table class="rt">${rows(f.it)}</table><p><b>이번 경기 손익 💰 ${f.sum>0?'+':''}${f.sum}</b></p></div><div class="card"><h3>레이스 컨트롤 · 경고/페널티</h3>${R.rcl.length?`<table class="rt"><tr><th>랩<th>드라이버<th>위반<th>조치</tr>${R.rcl.map(e=>`<tr class="${e.c.pl?'me':''}"><td>${e.l}<td>${e.c.drv.name}<td>${e.why}${e.pp?' <span class="mut">· 벌점 '+e.pp+(e.c.drv.reserve?'':' (누적 '+lpSum(e.c.drv)+')')+'</span>':''}<td>${e.k?'<b style="color:#ff5a4d">'+(e.k=='DSQ'?'실격':SANC[e.k])+'</b>':e.s?'<b style="color:#ff9a4d">+'+e.s+'초</b>':'<span style="color:#f5d142">경고</span>'}</tr>`).join('')}</table>`:'<p class="mut">이번 레이스에는 경고나 페널티가 없었습니다.</p>'}</div></div></div>
<div class="card"><h3>피트스톱 순위 · 팀 최고 기록</h3>${pitHTML}</div>
<div class="card"><h3>레이스 데이터</h3><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${gtabs('rt','resTab')}</div><div id="rl" class="mut" style="margin-bottom:4px"></div><canvas id="rc" width="900" height="340" style="background:#10151f;width:100%"></canvas><div id="rv" style="min-height:22px;margin-top:6px;font-size:12px"></div><p class="mut" style="font-size:12px;margin:4px 0">그래프 위에 마우스를 올리면 해당 랩의 수치가 표시됩니다. 아래 표에서 전 드라이버의 랩별 수치를 볼 수 있습니다.</p><div id="rtab" style="max-height:440px;overflow:auto;border:1px solid var(--line);border-radius:10px"></div></div></div>`;
{const cv=$('#rc');cv.width=Math.max(600,cv.clientWidth)}resTab('lap')}
/* ======================================================================
   v7 · 메뉴 개편 · 구단 명성 · 기록실 DB · JSON 저장/불러오기
   ====================================================================== */
const E=s=>String(s??'').replace(/[<>&"']/g,''),CL=c=>/^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#888',fmtN=n=>Math.round(n||0).toLocaleString('ko-KR'),sgn=v=>v>0?'+'+v:''+v;
const dotT=(c,n)=>`<span class="dot" style="background:${CL(c)}"></span>${E(n)}`;
const dotTS=(c,n)=>`<span class="dot" style="background:${CL(c)}"></span>${tNm(n)}`;   /* 팀 이름용: 약칭 + 마우스 올리면 풀네임 */

