/* 시즌 전환 설정 (D-2): '다음 시즌' 전에 경기 수·일정·레이스 규정을 다시 고른다. 기본값은 지난 시즌 그대로.
   저장 필드는 기존 G.races · G.rules 를 그대로 쓴다 (세이브 형식 변화 없음). */
let SS_=null;
const SS_ROWS=[['pit','의무 피트스톱',[[0,'없음'],[1,'1회'],[2,'2회']]],['cmp','타이어 2종 사용',[[1,'자유'],[2,'필수']]],
 ['pen','페널티 강도',[[0,'경고만'],[.5,'관대'],[1,'표준'],[2,'엄격']]],['cutf','트랙 리미트 경고',[[1,'1회'],[2,'2회'],[3,'3회']]],
 ['eng','엔진 사용 한도',[[2,'2기'],[3,'3기'],[4,'4기'],[99,'무제한']]],['engPen','한도 초과 시 그리드 후퇴',[[3,'−3'],[5,'−5'],[10,'−10']]],
 ['fail','부품 고장',[[0,'없음'],[.5,'낮음'],[1,'보통'],[1.5,'높음']]],['spCut','스폰서 해지 기준',[[3,'3회'],[4,'4회'],[5,'5회']]],
 ['debt','파산 기준',[[2,'2경기'],[3,'3경기'],[5,'5경기'],[99,'없음']]],['rain','비 오는 빈도',[[.5,'적게'],[1,'보통'],[1.5,'많이']]]];
function seasonSetup(){const r=Object.assign({},RDEF,G.rules||{});SS_={races:RACES,circ:r.circ||'any',fixed:!!r.fixed,r};ssView()}
function ssSet(k,v){if(k in SS_)SS_[k]=v;else SS_.r[k]=v;const y=scrollY;ssView();scrollTo(0,y)}
function ssView(){const row=(l,k,vals,cur)=>`<div class="ng-r"><div class="ng-l"><b>${l}</b></div><div class="ng-o">${vals.map(([v,n])=>`<button class="${cur===v?'on':''}" onclick="ssSet('${k}',${typeof v=='string'?`'${v}'`:v})">${n}</button>`).join('')}</div></div>`;
 const n=SS_.races,P=ECON.prize,pct=Math.round(n/RACES*100);
 $('#app').innerHTML=`<div class="top"><h1>시즌 ${G.season+1} 설정</h1><button onclick="hub()">← 돌아가기</button></div>
<div class="card"><h3>일정</h3>${row('경기 수','races',[...new Set([6,8,10,12,16,20,24,RACES])].sort((a,b)=>a-b).map(v=>[v,v]),n)}
${row('서킷 구성','circ',[['any','랜덤'],['nost','시가지 제외'],['st','시가지 위주']],SS_.circ)}${row('지난 일정 유지','fixed',[[false,'매 시즌 새로'],[true,'고정']],SS_.fixed)}
<p class="mut">경기 수에 따른 금액 (지난 시즌 대비 ${pct}%): 1위 시즌 상금 <b>${prizeOf(1,G.teams.length,n)}</b> (꼴찌 ${prizeOf(G.teams.length,G.teams.length,n)}) · 스폰서 계약금과 시즌 보너스 ${pct}% · 개발 예산 상한도 함께 조정<br>중계권료·지원금·팬 수입·운영비는 경기마다 정산되어 시즌 합계가 경기 수를 따라갑니다. 메인 스폰서 목표 경기 수도 비례합니다.</p></div>
<div class="card"><h3>레이스 규정</h3>${SS_ROWS.map(([k,l,v])=>row(l,k,v,SS_.r[k])).join('')}
${n>=16&&SS_.r.eng<4?'<p style="color:#ff9a4d">⚠ 경기 수가 많습니다. 엔진 한도 4기 이상을 권장합니다.</p>':''}</div>
<div class="card"><button class="big" onclick="ssStart()">이 설정으로 시즌 ${G.season+1} 시작</button></div>`}
function ssStart(){const s=SS_;if(!s||G.race<RACES)return;SS_=null;
 G.rules=Object.assign({},G.rules||{},s.r,{circ:s.circ,fixed:s.fixed});G.races=RACES=s.races;
 /* 경기 수를 줄이면 지난 일정에서 고르게 솎아낸다 (앞쪽 서킷만 남지 않게) */
 const c=G.cal||[];if(c.length>RACES)G.cal=Array.from({length:RACES},(_,i)=>c[Math.floor(i*c.length/RACES)]);
 rulesApply();nextSeason()}
/* 고정 일정: 늘어난 경기만 새 서킷을 덧붙인다 */
const ssFixedCal=old=>old.concat(tourCal((G.rules||{}).circ||'any',[]).filter(id=>!old.includes(id))).slice(0,RACES);
