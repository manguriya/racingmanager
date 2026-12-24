/* S4-6 ③ 구단 '부서' 화면 · 라이벌 팀 비교(구단 랭킹 아래). 읽기 전용: 저장·경제·밸런스에는 영향 없음.
   급여·유지비는 정산과 같은 값(ECON.cost · costs() · FACS.up)을 읽어 보여 주기만 한다.
   AI 팀에는 자금이 없으므로 '예산'은 정비 예산(t.svc) · PU 사용 수 · 풍동 배분을 비교한다. */
const DEPTS=[
 {n:'📐 차량 개발',st:['eng'],rd:1,fac:['wt'],go:[['rd','차량 설계'],['fac','시설 · 스태프']]},
 {n:'⚙️ 파워유닛 · 섀시',st:['pu','ch'],go:[['fac','시설 · 스태프'],['parts','부품']]},
 {n:'📡 레이스 운영',st:['re0','re1','ana'],fac:['sim'],radar:1,go:[['fac','시설 · 스태프'],['data','데이터센터']]},
 {n:'🔧 피트 · 정비',st:['mech'],crew:1,fac:['gar'],go:[['fac','시설 · 스태프'],['parts','부품']]},
 {n:'🧑‍✈️ 선수 · 육성',st:['sc','tc','fa'],drv:1,go:[['drv','선수'],['mkt','이적 시장']]},
 {n:'🏢 구단 운영',ops:1,go:[['fin','재정'],['spon','스폰서']]}];
const dpSalK=k=>k=='re0'||k=='re1'?'re':k;
const dpNum=v=>String(Math.round(v*10)/10);
/* 부서 하나의 [이름, 수치, 경기당 지출] 줄. 지출이 없는 줄은 null */
function deptRows(d,m){const L=[],cost=costs(),of=p=>-((cost.find(c=>c[0].startsWith(p))||[0,0])[1]);
 for(const k of d.st||[])if(STAFF[k])L.push([STAFF[k][0],m.st[k]==null?'–':rateTag(m.st[k]),(m.st[k]||0)*(ECON.cost[dpSalK(k)]||0)]);
 if(d.crew)L.push(['피트 크루',rateTag(m.crew),of('피트 크루')],['차량 정비','종합 '+rateTag(m.car),of('차량 정비')]);
 if(d.rd)L.push(['R&D 센터','Lv '+rdFacLv(m),null]);
 for(const k of d.fac||[])L.push([FACS[k].n,'Lv '+facLv(k)+(m.fac?.build?.[k]?' · 공사 '+m.fac.build[k]+'경기':''),FACS[k].up[facLv(k)]]);
 if(d.radar)L.push(['기상 레이더','Lv '+radarLv(),null]);
 if(d.drv){for(const x of m.drivers.filter(Boolean))L.push([E(x.name),'계약 '+x.yrs+'년',x.sal])}
 if(d.ops){if(cost.some(c=>c[0].startsWith('구단 운영비')))L.push(['구단 운영비',REP_N[repTier(m.rep||0)],of('구단 운영비')]);
  if(cost.some(c=>c[0].startsWith('엔진 공급')))L.push(['엔진 공급 계약',E(ENGS[m.sup].n),of('엔진 공급')])}
 return L}
function deptHTML(){const m=ME(),D=DEPTS.map(d=>{const rows=deptRows(d,m);return{d,rows,sum:rows.reduce((a,r)=>a+(r[2]||0),0)}}),
  total=-costs().reduce((a,c)=>a+c[1],0)+Object.keys(FACS).reduce((a,k)=>a+FACS[k].up[facLv(k)],0),max=Math.max(1,...D.map(x=>x.sum));
 return`<div class="chips">${chip('경기당 고정 지출',total+'💰','급여 · 계약 · 정비 · 유지비')}${chip('보유 자금',Math.round(m.money)+'💰',total>0?'고정 지출 약 '+Math.max(0,Math.floor(m.money/total))+'경기분':'')}${chip('개발 예산',devLeft(m)+' / '+capOf(m),'이번 시즌 남은 양')}${chip('개발 슬롯',m.proj.length+' / '+rdSlotMax(m),'진행 중')}</div>
 <div class="dpg">${D.map(({d,rows,sum})=>`<div class="card dpc"><h3>${d.n} <span class="mut">경기당 ${dpNum(sum)}💰</span></h3><div class="dpbar"><i style="width:${sum/max*100}%"></i></div>
 <div class="dpl">${rows.map(([n,v,c])=>`<div class="dpr"><span>${n}</span><span>${v}</span><b>${c?dpNum(c)+'💰':'–'}</b></div>`).join('')||'<p class="mut">경기당 지출 항목이 없습니다.</p>'}</div>
 <p>${d.go.map(([t,n])=>`<button onclick="goTab('${t}')">${n}</button>`).join(' ')}</p></div>`).join('')}</div>
 <p class="mut" style="font-size:12px">부서별 값은 소수 첫째 자리까지 표시합니다. 합계는 정산처럼 항목별로 반올림해 부서 값의 합과 조금 다를 수 있습니다. 적자 이자·부품 교체비·개발비는 포함하지 않습니다.</p>`}

/* 라이벌 팀 비교 */
function rivWorth(t){let lo=0,hi=0;for(const d of t.drivers.filter(Boolean)){const v=tlSal(d),s=t.me?{lo:v,hi:v}:tlShow(d,'sal',v,.08);lo+=s.lo;hi+=s.hi}return lo==hi?String(lo):lo+'–'+hi}
function rivPU(t){const m=ME();let e=[1,1],b=[1,1];
 if(t.me){engN();e=m.engN;b=m.batN}else if(t.puS===G.season){e=t.puN.map(x=>x.eng);b=t.puN.map(x=>x.bat)}
 const f=(a,n)=>a.map(v=>v>puLim(n)?`<b style="color:var(--bad)">${v}</b>`:v).join('·');return`${f(e,'eng')} <span class="mut">/</span> ${f(b,'bat')}`}
function rivHTML(){const m=ME(),my=m.rep||0,L=[...G.teams].sort((a,b)=>b.pts-a.pts||(b.rep||0)-(a.rep||0));
 const gap=t=>{if(t.me)return'–';const d=Math.round((t.rep||0)-my);return`<span class="${d>0?'dn':d<0?'up':''}">${d>0?'+':''}${fmtN(d)}</span>`};
 return`<div class="card"><h3>라이벌 팀 비교 <span class="mut">이번 시즌 점수순</span></h3><div class="rivx"><table class="rt rt2"><tr><th>구단<th>점수<th>차량<th>크루<th title="내 팀과의 명성 차이">명성 차이<th>자금<th title="AI 팀이 부품 정비에 쓸 수 있는 남은 예산">정비 예산<th title="1번·2번 차의 시즌 사용 수">엔진 / 배터리<th>풍동 배분<th title="두 드라이버의 몸값 합">드라이버 몸값</tr>${L.map(t=>`<tr class="${t.me?'me':''}"><td>${dotTS(t.color,t.name)}<td>${t.pts}<td>${rateTag(t.car)}<td>${rateTag(t.crew)}<td>${gap(t)}<td>${t.me?Math.round(t.money)+'💰':'<span class="mut">비공개</span>'}<td>${t.me?'<span class="mut">자금 사용</span>':Math.round(t.svc??AIPART.start)+'💰'}<td>${rivPU(t)}<td>${Math.round(atrPct(t)*100)}%<td>${rivWorth(t)}</tr>`).join('')}</table></div>
 <p class="mut" style="font-size:12px">다른 팀 몸값은 선수 파악도에 따라 범위로 보입니다. 빨간 숫자는 시즌 할당을 넘긴 사용 수입니다.</p></div>`}

SUBT.team.push(['dept','부서']);
{const f=viewTeam;viewTeam=function(sub){
 if(sub=='dept'){ensure();$('#app').innerHTML=`<div class="top"><h1>구단 · 부서</h1><div>💰 <b>${Math.round(ME().money)}</b></div></div>`+deptHTML();injectNav('team','dept');return}
 const r=f.apply(this,arguments);if(sub=='rank')$('#app').insertAdjacentHTML('beforeend',rivHTML());return r}}
