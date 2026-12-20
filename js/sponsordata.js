/* ---------- 스폰서 확장 (2026-12-21): 실제 기업 같은 이름 · 약칭 · 분야, 새 스폰서, 파트너 후원사 ----------
   SP 는 세이브가 번호로 저장하므로 순서를 바꾸지 말고 뒤에만 추가한다. 0~21번은 이름만 바꾸고 숫자는 그대로.
   SPX[i] = [풀네임, 약칭(팀 이름 앞에 붙는 짧은 이름), 분야] — 분야는 파트너 후원사 묶음을 정한다 */
const SPX=[
 ['대한 오토케어','오토케어','auto'],['네오젠 에너지','네오젠','energy'],['웨이브넷 통신','웨이브넷','telecom'],['오로라 에어라인','오로라','travel'],['타이탄 파이낸셜','타이탄','finance'],
 ['메트로 모빌리티','메트로','auto'],['솔라리스 에너지','솔라리스','energy'],['엠파이어 라이프','엠파이어','finance'],['글로벌넷 텔레콤','글로벌넷','telecom'],['아우라 럭셔리 그룹','아우라','luxury'],
 ['한빛 푸드','한빛','food'],['퀵런 로지스틱스','퀵런','logistics'],['스파크 모바일','스파크','telecom'],['하버 마린','하버','logistics'],['픽셀웍스 엔터','픽셀웍스','tech'],
 ['볼트 에너지솔루션','볼트','energy'],['노바 세미컨덕터','노바','tech'],['스카이라인 호스피탈리티','스카이라인','travel'],['아틀라스 중공업','아틀라스','industry'],['크라운 타임피스','크라운','luxury'],
 ['오비탈 에어로스페이스','오비탈','travel'],['크레스트 홀딩스','크레스트','finance'],
 /* 22번~ 새 스폰서 */
 ['다온 타이어','다온','auto'],['한울 정유','한울','energy'],['에이스 스포츠웨어','에이스','consumer'],['세이프가드 손해보험','세이프가드','finance'],['클라우드나인 소프트','클라우드나인','tech'],
 ['프라임 리테일','프라임','consumer'],['에버그린 바이오','에버그린','health'],['마린블루 크루즈','마린블루','travel'],['대원 건설','대원','industry'],['넥서스 AI','넥서스','tech'],
 ['라이프원 헬스케어','라이프원','health'],['시그마 로보틱스','시그마','industry'],['퍼스트캐피탈 증권','퍼스트캐피탈','finance'],['루나 코스메틱','루나','consumer'],['코어스틸 철강','코어스틸','industry'],
 ['비전 디스플레이','비전','tech'],['아크로스 모터스','아크로스','auto'],['소버린 글로벌 뱅크','소버린','finance'],['청솔 마트','청솔','food'],['이든 커피 로스터스','이든','food']];
SPX.slice(0,22).forEach((x,i)=>{SP[i][0]=x[0]});
SP.push(['다온 타이어',48,'top',6,44,0],['한울 정유',68,'pts',8,62,48],['에이스 스포츠웨어',58,'top',6,52,45],['세이프가드 손해보험',100,'pts',20,95,60],['클라우드나인 소프트',112,'top',5,105,62],
 ['프라임 리테일',80,'pts',9,75,54],['에버그린 바이오',128,'top',4,120,66],['마린블루 크루즈',96,'pts',12,88,58],['대원 건설',138,'pts',26,130,68],['넥서스 AI',168,'top',3,170,72],
 ['라이프원 헬스케어',122,'top',5,114,64],['시그마 로보틱스',150,'pts',30,145,70],['퍼스트캐피탈 증권',185,'top',3,190,75],['루나 코스메틱',88,'top',6,82,56],['코어스틸 철강',105,'pts',24,100,61],
 ['비전 디스플레이',132,'top',4,126,67],['아크로스 모터스',205,'pts',32,215,77],['소버린 글로벌 뱅크',245,'top',2,260,80],['청솔 마트',33,'fin',0,24,0],['이든 커피 로스터스',42,'top',8,38,0]);
SPT.push(1,3,2,6,7,4,8,6,9,12,8,11,14,5,7,10,15,17,0,1);
SP.forEach((s,i)=>{if(SPX[i])SP[i][0]=SPX[i][0]});
const spShort=i=>(SPX[i]&&SPX[i][1])||(SP[i]?SP[i][0].split(' ')[0]:'');
/* 파트너 후원사: 메인 스폰서의 계열·협력사. 메인 스폰서로 고르면 그 분야의 파트너 3곳이 열리고, 계약하면 경기마다 메인 스폰서 지원금의 일정 비율을 추가로 받는다 */
const PTG={
 auto:[['드라이브원 정비','드라이브원'],['오토링크 렌터카','오토링크'],['카프라이드 세차','카프라이드'],['휠마스터 타이어샵','휠마스터'],['모터존 부품','모터존'],['페달 모빌리티','페달']],
 energy:[['그린볼트 충전','그린볼트'],['썬플로우 태양광','썬플로우'],['한결 가스','한결'],['파워셀 배터리팩','파워셀'],['이온 솔루션','이온'],['윈드크레스트 에너지','윈드크레스트']],
 telecom:[['링크패스 와이파이','링크패스'],['클리어톤 모바일','클리어톤'],['스카이넷 위성통신','스카이넷'],['보이스웨이브','보이스웨이브'],['데이터포인트 클라우드','데이터포인트'],['핑 네트웍스','핑']],
 travel:[['제트스트림 라운지','제트스트림'],['블루하버 투어','블루하버'],['글로브트레커 여행사','글로브트레커'],['스테이온 호스텔','스테이온'],['에어포트 프리미엄','에어포트'],['시브리즈 리조트','시브리즈']],
 finance:[['세이브온 카드','세이브온'],['머니브릿지 핀테크','머니브릿지'],['트러스트 자산운용','트러스트'],['캐피탈링크 대부','캐피탈링크'],['안심 화재보험','안심'],['코인노트 페이','코인노트']],
 tech:[['바이트랩 소프트','바이트랩'],['퀀텀칩 디자인','퀀텀칩'],['로직게이트','로직게이트'],['픽셀링크 스튜디오','픽셀링크'],['센서웍스','센서웍스'],['뉴럴포지','뉴럴포지']],
 consumer:[['데일리마켓','데일리'],['스타일웨이 패션','스타일웨이'],['모닝글로우 뷰티','모닝글로우'],['홈앤리빙 하우스','홈앤리빙'],['스마트카트 쇼핑','스마트카트'],['선셋 라이프스타일','선셋']],
 industry:[['스틸웍스 공구','스틸웍스'],['빌드맥스 자재','빌드맥스'],['그라닛 엔지니어링','그라닛'],['하이드로 펌프','하이드로'],['볼트앤너트 산업','볼트앤너트'],['크레인원 중장비','크레인원']],
 health:[['메디웨이 클리닉','메디웨이'],['바이탈케어 영양제','바이탈케어'],['퓨어랩 제약','퓨어랩'],['하트비트 헬스','하트비트'],['웰니스 스포츠재활','웰니스'],['바이오넷 진단','바이오넷']],
 logistics:[['스피드박스 배송','스피드박스'],['카고링크','카고링크'],['오션익스프레스','오션익스프레스'],['로드캐리 운수','로드캐리'],['포트라인 물류','포트라인'],['패스트레인 택배','패스트레인']],
 luxury:[['로열 크로노','로열'],['아틀리에 쥬얼리','아틀리에'],['벨벳 라운지','벨벳'],['프레스티지 요트','프레스티지'],['마에스트로 시계','마에스트로'],['엘리트 클럽','엘리트']],
 food:[['모닝브레드','모닝브레드'],['프레시팜 식품','프레시팜'],['바리스타원 커피','바리스타원'],['한상 도시락','한상'],['스파이스로드','스파이스로드'],['쿨드링크 음료','쿨드링크']]};
const PTPCT=[.25,.18,.12];
const ptList=i=>{const g=PTG[(SPX[i]||[])[2]]||PTG.consumer;return[0,2,4].map((o,k)=>({n:g[(i+o)%6][0],s:g[(i+o)%6][1],pct:PTPCT[k]}))};
const ptSlots=()=>repTier(ME().rep||0)>=10?3:2;
const ptAmt=(c,k)=>Math.round(spBase(c)*ptList(c.i)[k].pct);
/* ---------- 3차 (2026-12-21): 메인 스폰서 전용 목표·갱신 조건, 파트너별 조건 ----------
   메인 목표: 시즌 동안 n경기에서 조건 달성 → 마지막 경기에 목표 보너스. 달성하면 다음 시즌 메인 재계약 우대(연속 시즌마다 지원금 +5%, 최대 +15%),
   미달이면 그 스폰서는 다음 시즌 메인이 될 수 없다(일반 계약은 가능). 기록: G.tH[번호]={s,r:'ok'|'fail',n:연속}, 계약 c.tc(달성 경기 수)
   파트너: 지원금(확정) + 파트너별 조건 보너스(경기마다, 메인보다 작은 규모) + 시즌 보너스(컨스트럭터 순위) */
const TTG={fin:['두 대 모두 완주',x=>x.f.length==2,.7],pts:['두 대 모두 득점',x=>x.f.filter(p=>PTS[p-1]>0).length==2,.4],top6:['한 대 이상 6위 이내',x=>x.best<=6,.5],pod:['포디움(3위 이내)',x=>x.best<=3,.25],win:['우승',x=>x.best==1,.1]};
function ttGoal(c){const t=SPT[c.i]||0,L=t<=3?['fin','pts']:t<=9?['pts','top6','pod']:['pod','win','top6'],g=TTG[L[(c.i+G.season)%L.length]];return{n:g[0],f:g[1],need:Math.max(1,Math.min(RACES,Math.round(RACES*g[2])))}}
const ttBonus=c=>Math.round(spSeason(c)*.6);
const ttStreak=i=>{const h=(G.tH||{})[i];return h&&h.s==G.season-1&&h.r=='ok'?(h.n||1):0};
const ttMult=c=>SPC.title+.05*Math.min(3,ttStreak(c.i));
const spTtRefused=i=>{const h=(G.tH||{})[i];return!!(h&&h.s==G.season-1&&h.r=='fail')};
function spTtRace(c,x,it,last){if(!c.t)return 0;spFill(c);const g=ttGoal(c),n=SP[c.i][0];let s=0;if(g.f(x))c.tc=(c.tc||0)+1;
 if(last){const ok=(c.tc||0)>=g.need,h=(G.tH||={})[c.i],st=ok?(h&&h.s==G.season-1&&h.r=='ok'?(h.n||1)+1:1):0;G.tH[c.i]={s:G.season,r:ok?'ok':'fail',n:st};
  if(ok){const b=ttBonus(c);s+=b;it.push([n+' 메인 목표 보너스 ('+g.n+' '+c.tc+'/'+g.need+'경기)',b])}else it.push([n+' 메인 목표 미달 ('+g.n+' '+(c.tc||0)+'/'+g.need+'경기) — 다음 시즌 메인 재계약 불가',0])}
 return s}
const ptHome=(c,k)=>G.cal[(c.i*3+k*2+G.season)%RACES];
const PTC=[{n:'홈 서킷',m:6,d:(c,k)=>trk(ptHome(c,k)).n+'에서 한 대 이상 8위 이내',t:(x,c,k)=>TK().id==ptHome(c,k)&&x.best<=8},
 {n:'예선',m:1.2,d:()=>'예선 6위 이내',t:x=>x.q<=6},
 {n:'완주',m:.8,d:()=>'두 대 모두 완주',t:x=>x.f.length==2}];
const ptSeasonAmt=(c,k)=>Math.round(spSeason(spFill(c))*ptList(c.i)[k].pct*.5),ptSeasonRank=c=>Math.min(G.teams.length,spFill(c).g+2);
function spPtPay(c,it,x,last){let s=0;if(c.t&&c.pt)c.pt.forEach(k=>{const p=ptList(c.i)[k];if(!p)return;const a=ptAmt(c,k),q=PTC[k];s+=a;it.push([p.n+' 파트너 후원 ('+SP[c.i][0]+' 계열)',a]);
 if(x&&q.t(x,c,k)){const b=Math.round(a*q.m);s+=b;it.push([p.n+' '+q.n+' 보너스',b])}
 if(last&&x){const pos=econPos();if(pos<=ptSeasonRank(c)){const b=ptSeasonAmt(c,k);s+=b;it.push([p.n+' 시즌 보너스 (컨스트럭터 '+pos+'위)',b])}}});return s}
function tiPartner(k){const c=G.sp.find(c=>c.t);if(!c||G.race>=RACES)return;c.pt||=[];const j=c.pt.indexOf(k);if(j>=0)c.pt.splice(j,1);else if(c.pt.length<ptSlots())c.pt.push(k);save();viewSpon('ct')}
function ptCard(c,k,on){const p=ptList(c.i)[k],q=PTC[k],a=ptAmt(c,k),end=G.race>=RACES,full=!on&&(c.pt||[]).length>=ptSlots(),qb=Math.round(a*q.m),sb=ptSeasonAmt(c,k);
 if(on)return`<div class="sk on" style="--sc:#7bc96f;--dc:#4cc38a"><div class="skh"><b>🤝 ${brSpN(p.n,20)}${E(p.n)}</b><span class="spb on">파트너</span></div>
  <div class="skn"><span class="g">지원금 +${a}/경기</span><span class="c">${q.n} +${qb}</span><span class="c">시즌 +${sb}</span></div>
  <div class="skl" title="${E(q.d(c,k))}">🎯 ${E(q.d(c,k))}</div><div class="skf"><span class="mut skl">${ptSeasonRank(c)}위 이내 시 시즌 보너스</span><span class="skx"><button class="skb" ${end?'disabled':''} onclick="tiPartner(${k})">해지</button></span></div></div>`;
 return`<div class="sk ${full?'dis':''}" style="--sc:#7bc96f;--dc:#4cc38a"><div class="skh"><b>🤝 ${brSpN(p.n,20)}${E(p.n)}</b><span class="spb ${full?'off':'ok'}">${full?'슬롯 부족':'가능'}</span></div>
  <div class="skd"><span class="mut">${E(SP[c.i][0])} 계열 · ${E(p.s)}</span></div>
  <div class="skq q3"><div class="g"><span>지원금</span><b>${a}</b></div><div class="c"><span>${q.n}</span><b>${qb}</b></div><div class="c"><span>시즌</span><b>${sb}</b></div></div>
  <div class="skl" title="${E(q.d(c,k))}">🎯 ${E(q.d(c,k))} · ${ptSeasonRank(c)}위 이내</div><div class="skf"><span></span><button class="skb big" ${end||full?'disabled':''} onclick="tiPartner(${k})">계약</button></div></div>`}
function tiGoalHTML(c){if(!c.t)return'';const g=ttGoal(c),st=ttStreak(c.i),n=c.tc||0,pc=Math.min(100,Math.round(n/g.need*100));
 return`<div class="skp" title="달성 시 +${ttBonus(c)}💰 · 미달이면 다음 시즌 메인 재계약 불가 · 달성하면 재계약 우대(+5%/연속, 최대 +15%)"><span>👑 ${g.n}</span><i><u style="width:${pc}%"></u></i><b>${n}/${g.need}</b><span class="mut">+${ttBonus(c)} · ×${ttMult(c).toFixed(2)}${st?' ('+st+'연속)':''}</span></div>`}
/* 스폰서 화면 상단: 계약 중인 스폰서 + 파트너를 한곳에 */
function tiMyHTML(on,m,sl){const c=G.sp.find(c=>c.t),ps=c&&c.pt?c.pt:[];
 return`<div class="card"><h3>스폰서 계약 (${G.sp.length}/${sl}, 시즌 단위)</h3><p class="mut">시즌 팀 이름: <b>${E(tDisp(m,2))}</b> · 👑 메인 스폰서는 지원금 +${Math.round((SPC.title-1)*100)}% 이고 팀 이름 앞에 붙어요.</p>
 ${on?`<div class="skg">${on}</div>`:'<p class="mut">계약 중인 스폰서가 없어요. 아래 시장에서 고르세요.</p>'}
 ${ps.length?`<h3 style="margin-top:12px">🤝 계약 중인 파트너 후원사 (${ps.length}/${ptSlots()})</h3><div class="skg">${ps.map(k=>ptCard(c,k,1)).join('')}</div>`:''}</div>`}
function tiPartnerHTML(){const c=G.sp.find(c=>c.t);if(!c)return'<div class="card"><h3>🤝 파트너 후원사</h3><p class="mut">메인 스폰서(👑)를 정하면 그 기업의 계열·협력 파트너 후원사 3곳이 열려요. 파트너마다 지원금 · 조건 보너스(홈 서킷·예선·완주) · 시즌 보너스가 있어요.</p></div>';
 const off=[0,1,2].filter(k=>!(c.pt||[]).includes(k));
 return`<div class="card"><h3>🤝 파트너 후원사 후보 · ${E(SP[c.i][0])} 계열 (${(c.pt||[]).length}/${ptSlots()})</h3><p class="mut" style="font-size:12px">메인 스폰서를 바꾸면 파트너도 새로 정해져요. 메인보다 작은 규모의 경기·시즌 보너스가 붙어요.</p>${off.length?`<div class="skg">${off.map(k=>ptCard(c,k,0)).join('')}</div>`:'<p class="mut">후보를 모두 계약했어요.</p>'}</div>`}
