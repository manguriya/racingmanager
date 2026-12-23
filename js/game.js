/* ---------- data ---------- */
/* 에너지 관리(ene): 배터리를 아껴 쓰고 잘 모으는 능력. 예전 세이브처럼 값이 없으면 일관성·타이어 관리·속도 평균으로 대신한다 */
/* 침착함(cmp): 압박 속에서 실수하지 않는 능력. 예전 세이브처럼 값이 없으면 일관성 값을 대신 쓴다 (예전에는 일관성이 이 역할까지 맡았다) */
const cmpOf=d=>d.cmp??d.con??50;
const eneOf=d=>d.ene??Math.round(((d.con??50)+(d.tm??50)+(d.pace??50))/3);
function mkDrv(b,nat){nat||=natRand();const r=w=>Math.max(25,Math.min(95,Math.round(b+rnd(-w,w))));return{name:natNm(nat),nat,pace:Math.round(b+rnd(-6,6)),tm:Math.round(b+rnd(-10,10)),brk:r(12),cor:r(12),ovt:r(14),def:r(14),wet:r(16),st:r(14),con:r(12),cmp:r(12),ene:r(12),rea:r(14),pts:0}}
function newGame(name,color,o={}){const n=o.teams||8;RACES=o.races||10;NU.clear();const d1=mkDrv(58,'KOR'),d2=mkDrv(56);if(o.d1)d1.name=o.d1;if(o.d2)d2.name=o.d2;NU.add(d1.name);NU.add(d2.name);
const me={name,short:(o.short||'').trim()||undefined,color,nat:'KOR',car:48,crew:40,money:o.money||300,drivers:[d1,d2],pts:0,me:true};if(o.pat!=null)me.liv={pat:o.pat,b:color,p:o.p,a:o.a,fin:o.fin,num:o.num};
const ts=[me,...AI.slice(0,n-1).map(a=>{const tn=a[2]||NAT_TEAM[a[0]]||natRand(),hm=()=>Math.random()<NAT_HOME?tn:natRand();return{name:a[0],color:a[1],nat:tn,...(a[3]?{liv:{...a[3],b:a[1],fin:a[3].fin||'gloss',num:true}}:{}),car:Math.round(rnd(42,68)),crew:Math.round(rnd(35,65)),drivers:[mkDrv(rnd(52,72),hm()),mkDrv(rnd(50,70),hm())],pts:0}})];teamColorGuard(ts);natGuard(ts);
G={teams:ts,sp:[],season:1,race:0,races:RACES,diff:o.diff||'normal',natv:1};NU.clear();save();pre()}
const slotKey=i=>i==1?'pwm1':'pwm_s'+i;let CUR=1;
function save(){try{localStorage.setItem(slotKey(CUR),JSON.stringify(G))}catch(e){}}
const ME=()=>G.teams[0];
/* ---------- screens ---------- */
function slotInfo(i){try{const g=JSON.parse(localStorage.getItem(slotKey(i)));if(!g)return null;const m=g.teams[0];return{n:m.name,c:m.color,s:g.season,r:g.race,k:g.races||10,m:Math.round(m.money),new:saveTooNew(g),cv:g.cv}}catch(e){return null}}
const SU={name:'마이 레이싱 팀',short:'',b:'#2f58b8',p:'#f2f2f2',a:'#15181d',pat:1,fin:'gloss',num:true,d1:'',d2:'',teams:8,races:10,diff:'normal',money:300};
const suT=(k,v)=>{SU[k]=v.replace(/[<>&"']/g,'')};
function suSet(k,v){SU[k]=v;if(['b','p','a'].includes(k))suDraw();else setup()}
function suDraw(){drawLiv($('#sup'),SU,12,7);document.querySelectorAll('#spg canvas').forEach((c,i)=>drawLiv(c,{...SU,pat:i,num:false},3))}
function setup(){document.body.classList.remove('rc');const op=(k,vals,f)=>vals.map(v=>`<button class="${SU[k]==v?'on':''}" onclick="suSet('${k}',${typeof v=='string'?`'${v}'`:v})">${f(v)}</button>`).join(''),ci=(k,n)=>`${n} <input type="color" value="${SU[k]}" oninput="suSet('${k}',this.value)">`;
$('#app').innerHTML=`<h1>RACING MANAGER</h1><div class="row"><div class="card"><h3>게임 설정</h3>
<div class="pr"><b>참가 팀 수</b>${op('teams',[6,8,10],v=>v+'팀 · '+v*2+'대')}</div><div class="pr"><b>시즌당 경기 수</b>${op('races',[6,8,10,12,16],v=>v+'경기')}</div>
<div class="pr"><b>난이도</b>${op('diff',['easy','normal','hard'],v=>DIF[v].n)}</div><div class="pr"><b>시작 자금</b>${op('money',[200,300,500],v=>v+'💰')}</div></div>
<div class="card"><h3>팀 커스텀</h3><p>팀 이름(풀네임) <input value="${SU.name}" maxlength="24" oninput="suT('name',this.value)"></p><p>팀 약칭 <input placeholder="비우면 자동" maxlength="8" value="${SU.short}" oninput="suT('short',this.value)"> <span class="mut" style="font-size:12px">표·목록에는 약칭, 소개·시상식에는 풀네임</span></p><p>드라이버 이름 <input placeholder="1번(비우면 랜덤)" maxlength="16" value="${SU.d1}" oninput="suT('d1',this.value)"> <input placeholder="2번(비우면 랜덤)" maxlength="16" value="${SU.d2}" oninput="suT('d2',this.value)"></p>
<div class="cp">${ci('b','바디')} ${ci('p','패턴')} ${ci('a','포인트')} ${[['gloss','광택'],['matte','무광'],['metal','메탈']].map(([k,n])=>`<button class="${SU.fin==k?'on':''}" onclick="suSet('fin','${k}')">${n}</button>`).join('')}<button class="${SU.num?'on':''}" onclick="suSet('num',${!SU.num})">번호 ${SU.num?'표시':'숨김'}</button></div>
<canvas id="sup" width="400" height="150" style="max-width:360px;background:linear-gradient(135deg,#2b3446,#1d2433)"></canvas><div id="spg" class="pgrid" style="margin-top:8px">${PAT.map((n,i)=>`<canvas width="64" height="36" title="${n}" class="${SU.pat==i?'on':''}" onclick="suSet('pat',${i})"></canvas>`).join('')}</div></div></div>
<p class="mut">아래 슬롯의 "새 게임"을 누르면 위 설정으로 그 슬롯에서 시작합니다.</p>
<div class="row">${[1,2,3].map(i=>{const v=slotInfo(i);return`<div class="card"><h3>슬롯 ${i}</h3>${v?`<h2><span class="dot" style="background:${v.c}"></span>${v.n}</h2><p class="mut">시즌 ${v.s} · ${v.r>=v.k?'시즌 종료':'R'+(v.r+1)+'/'+v.k} · 💰 ${v.m}</p>${v.new?`<p style="font-size:12px;color:var(--bad)">더 새 버전(cv${v.cv})의 세이브라 열 수 없어요 (이 게임은 cv${SAVE_VERSION}까지)</p>`:''}<button class="big" ${v.new?'disabled':''} onclick="loadSlot(${i})">이어하기</button> <button onclick="newSlot(${i})">덮어쓰기</button> <button onclick="delSlot(${i})">삭제</button>`:`<p class="mut">비어 있음</p><button class="big" onclick="newSlot(${i})">새 게임</button>`}</div>`}).join('')}</div>`;suDraw()}
function loadSlot(i){let g=null;try{g=JSON.parse(localStorage.getItem(slotKey(i)))}catch(e){}
 if(!g||!Array.isArray(g.teams)){alert('슬롯 '+i+'의 저장 데이터를 읽을 수 없습니다.');return}
 if(saveTooNew(g)){alert(tooNewMsg(g));return}
 CUR=i;G=g;hub()}
function newSlot(i){if(slotInfo(i)&&!confirm('슬롯 '+i+'의 저장 데이터를 덮어쓸까요?'))return;CUR=i;newGame(SU.name||'내 팀',SU.b,SU)}
function delSlot(i){if(confirm('슬롯 '+i+'을 삭제할까요?')){localStorage.removeItem(slotKey(i));setup()}}
function calendar(sel){ensure();if(sel==null)sel=Math.min(G.race,RACES-1);const ti=TI(G.cal[sel]),T=CIRC[ti];buildTrack(ti);
const st=TR.filter((_,i)=>i%4==0),pd='M'+st.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z',pad=70*GS,vb=[BB.x-pad,BB.y-pad,BB.w+pad*2,BB.h+pad*2].map(v=>v.toFixed(0)).join(' ');
const a0=pos(0),a1=pos(6),ang=Math.atan2(a1[1]-a0[1],a1[0]-a0[0]),nx=-Math.sin(ang)*22*GS,ny=Math.cos(ang)*22*GS;
const drs=XZONE.map(z=>{const L=((z.b-z.a)%TL+TL)%TL,n=Math.max(2,Math.round(L/20));return'<polyline fill="none" stroke="#4cc38a" stroke-width="'+7*GS+'" stroke-linecap="round" stroke-linejoin="round" points="'+Array.from({length:n+1},(_,k)=>pos(z.a+L*k/n).map(v=>v.toFixed(1)).join(',')).join(' ')+'"/>'}).join('');
const cn=CORN.map(c=>`<text x="${c.x.toFixed(1)}" y="${c.y.toFixed(1)}" fill="#8a97b0" font-size="${26*GS}" text-anchor="middle" dominant-baseline="middle">${c.t}</text>`).join('');
const svg=`<svg viewBox="${vb}" style="width:100%;max-height:480px;display:block"><path d="${pd}" fill="none" stroke="#e8ecf4" stroke-width="${26*GS}" stroke-linejoin="round"/><path d="${pd}" fill="none" stroke="#2b3552" stroke-width="${19*GS}" stroke-linejoin="round"/>${drs}<line x1="${(a0[0]-nx).toFixed(1)}" y1="${(a0[1]-ny).toFixed(1)}" x2="${(a0[0]+nx).toFixed(1)}" y2="${(a0[1]+ny).toFixed(1)}" stroke="#f5b942" stroke-width="${8*GS}"/>${cn}</svg>`;
const sl=seasonSlots(G.cal.length),mh=t=>`<div class="mut" style="margin:8px 0 4px;font-weight:700">${t}</div>`,h1=Math.floor(G.cal.length/2);
const list=mh('🌱 1·2월 프리시즌')+G.cal.map((c,i)=>{const done=i<G.race,nx=i==G.race;return(i==h1?mh('🏖️ 7월 여름 휴식'):'')+(!i||sl[i].m!=sl[i-1].m?mh(sl[i].m+'월'):'')+`<button class="${i==sel?'on':''}" style="display:block;width:100%;text-align:left;margin-bottom:6px" onclick="calendar(${i})">${done?'✅':nx?'▶':'⬜'} R${i+1} ${trk(c).n} <span class="mut" style="${i==sel?'color:#1a1206':''}">${sl[i].w}주 · ${contName(trk(c))} · ${trk(c).km}km · ${trk(c).l}랩</span></button>`}).join('')+mh('🏆 12월 시즌 종료');
$('#app').innerHTML=`<div class="top"><h1>시즌 ${G.season} 캘린더</h1><div>${G.race>=RACES?'시즌 종료':`R${G.race+1}/${RACES}`}</div></div><button onclick="hub()">팀 본부로</button>
<div class="row" style="margin-top:12px"><div class="card" style="flex:0 0 280px">${list}</div>
<div class="card" style="flex:2;min-width:300px"><h2>R${sel+1} ${T.n}</h2><p class="mut">📅 ${dateTx(sel,G.cal.length)} · ${contName(T)} · 코스 길이 ${T.km}km · 코너 ${CORN.length}개 · ${T.l}랩 (총 ${(T.km*T.l).toFixed(1)}km) · 주요 직선(X-모드) ${XZONE.length}곳</p>${svg}<p class="mut" style="font-size:12px">🟨 스타트/피니시 라인 · 🟩 주요 직선 (X-모드 효과 최대 — 그 밖의 직선도 60%) · T숫자: 코너 번호 (스타트 라인 기준)</p></div></div>`}
function buy(k,i){const m=ME();let c;if(k=='car'){c=80+m.car*2;if(m.money<c)return;m.money-=c;m.car=Math.min(100,m.car+3)}
else if(k=='crew'){c=40+m.crew;if(m.money<c)return;m.money-=c;m.crew=Math.min(100,m.crew+6)}
else{const d=m.drivers[i];c=40+d.pace;if(m.money<c)return;m.money-=c;d.pace=Math.min(100,d.pace+2);d.tm=Math.min(100,d.tm+1)}save();viewDrivers()}
function nextSeason(){G.atrPrev=devOrder();G.teams.forEach(t=>{t.rep=Math.round((t.rep||0)*RP.decay)});const dn=tickRD(true);age();G.season++;G.cal=newCal();G.sp=[];G.race=0;G.teams.forEach(t=>{t.pts=0;t.drivers.forEach(d=>d.pts=0);if(!t.me){aiSeasonGrow(t)}sync(t)});save();pre();if(dn.length)alert('프리시즌 개발 완료: '+dn.join(', '))}
