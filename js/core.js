/* 랩 수 배율(2026-12-30): 트랙 파일의 기준 랩 수 × LAPX 로 경기한다. 랩당 마모·시간당 실수 확률에는 EVK(=1/LAPX)를 곱해 경기 전체의 총량은 유지 */
const LAPX=2,EVK=1/LAPX;
/* 2027 F1 규정 (2026-06 합의 · 10월 확정). 출력(kW): 내연 400→420, MGU-K 350→300 (오버테이크는 350 유지), 회생 350→375.
   dist = 레이스 거리 305→290km (모나코 제외). boostK = 부스트 배치(0.7) × 300/350. regen = 회생 배율.
   연료는 유량 +5% 와 거리 −5% 가 상쇄돼 FUEL.max 는 그대로다. */
const REG27={ice:420e3,ers:300e3,ersOt:350e3,boostK:.7*300/350,regen:375/350,dist:290/305};
const raceLaps=(id,base)=>Math.round(base*LAPX*(id==='monaco'?1:REG27.dist));
let LAPS=12,RACES=10;let K=3;const BASE=165,PTS=[25,18,15,12,10,8,6,4,2,1];
/* ---------- 레이스 규정 (값만 바꾸면 조정됨) ---------- */
const RULES={
 def:{free:1,s:5},          /* 방어 진로 변경: 1회까지 허용, 반복 시 위반마다 +5초 */
 cmp:{min:2,s:30},          /* 마른 타이어 2종 이상 (인터·웨트 사용 시 면제), 미이행 +30초 */
 pit:{min:1,s:30},          /* 의무 피트스톱 1회, 미이행 시 +30초 */
 cut:{free:3,s:5},          /* 트랙 리미트·숏컷: 경고 3회(3회째 흑백기), 4회째부터 매번 +5초 */
 sqz:{s:10,pp:1},           /* 공간의 의무 위반(상대를 트랙 밖으로 압박) / 시케인 양보 위반 */
 dive:{s:10,pp:1},          /* 다이브봄: +10초, 상대와 거의 접촉하는 위험 주행은 10초 스톱 앤 고 */
 brk:{s:5},                 /* 브레이킹 구간에서 방어 진로 변경 */
 apx:{s:5,s2:10,pp:2},      /* 코너 우선권을 어긴 접촉(방어 실패·무리한 진입·서로 양보 안 함): 책임 차량 +5초, 상대가 스핀하면 +10초 */
 sbs:{s:5},                 /* 직선에서 나란히 달리는 중 진로 침범 */
 blue:{free:1,s:5,sec:1.2}, /* 블루플래그: 양보 안 하면 경고 1회, 이후 +5초 (sec=양보 허용 시간, 시뮬 초) */
 adv:{s:5},                 /* 트랙 밖 주행으로 얻은 이득을 돌려주지 않음 */
 pitLine:{s:5},             /* 피트 진입선 침범 */
 unsafe:{s:5},              /* 언세이프 릴리스 */
 touch:{s:5},               /* 시간 페널티 대기 중 미캐닉 조기 접촉 */
 dt:{laps:3,late:20},       /* 드라이브 스루: 3랩 이내 이행, 막판·경기 후에는 +20초 */
 sg:{stop:10,late:30},      /* 스톱 앤 고: 10초 정지(작업 금지), 막판·경기 후에는 +30초 */
 lp:{max:12,yellow:2,severe:3} /* 슈퍼라이선스 벌점 */
};
/* 페널티·경고 기록. 화면 메시지는 사건(race:penalty)으로 알린다 (rEv 는 race.js) */
function rcEv(c,why,s,pp){if(s)c.pen+=s;R.rcl.push({l:Math.min(LAPS,c.lap),c,why,s,pp:pp||0});rEv('race:penalty',c,{why,s:s||0,lap:Math.min(LAPS,c.lap)},'#'+c.num+' '+c.code+(s?' +'+s+'초 페널티':' 경고')+' · '+why,7)}
const rulesHTML=()=>`<h3>레이스 규정</h3><ul class="mut" style="margin:0 0 8px 18px;padding:0;font-size:12px"><li>시간 페널티는 피트스톱 때 그 초만큼 정지해 이행하면 해소 — 피트 후 받았거나 이행하지 못한 페널티는 최종 기록에 가산</li><li>방어 진로 변경은 1회까지 — 반복 시 +${RULES.def.s}초</li><li>의무 피트스톱 ${RULES.pit.min}회 — 미이행 시 +${RULES.pit.s}초</li><li>마른 타이어 ${RULES.cmp.min}종 이상 사용 (인터·웨트 사용 시 면제) — 미이행 시 +${RULES.cmp.s}초</li><li>트랙 리미트 — 네 바퀴가 모두 흰 선 밖으로 나갔을 때만(휠락·한계 코너링으로 밀려난 경우 포함). 경고 ${RULES.cut.free}회(마지막 경고는 흑백기) 후 위반마다 +${RULES.cut.s}초. 밀려남·충돌 회피는 면제. 연습·예선은 해당 랩 삭제</li><li>트랙 밖에서 추월하면 순위를 돌려줘야 함 — 유지하면 +${RULES.adv.s}초</li><li>코너에서 안쪽 차(오버랩)에게 차 한 대 폭의 공간 확보 — 상대를 실제로 트랙 밖으로 밀어내면 +${RULES.sqz.s}초, 시케인은 양쪽 모두 양보</li><li>다이브봄으로 상대를 밀어내면 +${RULES.dive.s}초, 접촉 수준의 위험 주행은 10초 스톱 앤 고</li><li>황색기 구간은 감속·추월 금지 (위반 시 드라이브 스루). SC·VSC 중 추월 금지, 해제 뒤에는 결승선을 지나야 추월 가능</li><li>피트: 진입선 침범 +${RULES.pitLine.s}초 · 과속 드라이브 스루 · 언세이프 릴리스 +${RULES.unsafe.s}초 · 점프 스타트 드라이브 스루</li><li>드라이브 스루·스톱 앤 고는 ${RULES.dt.laps}랩 이내 이행(SC·VSC 중 불가, 미이행 시 실격). 남은 랩이 ${RULES.dt.laps} 이하면 +${RULES.dt.late}초 / +${RULES.sg.late}초로 대체</li><li>위험한 반칙은 벌점 — 최근 ${RACES}경기 누적 ${RULES.lp.max}점이면 다음 1경기 출전 정지</li><li>브레이킹 구간 진입 후 방어 진로 변경 금지 — 위반 시 +${RULES.brk.s}초</li><li>직선에서 나란히 달릴 때 옆 차 쪽으로 움직이면 +${RULES.sbs.s}초 (원무브 룰: 방어는 1회, 코너 준비 이동은 허용)</li><li>코너: 안쪽 후행차가 차체 절반 이상 걸치면 선행차가, 절반 미만이면 후행차가 양보 — 어기고 접촉하면 책임 차량 +${RULES.apx.s}초 (상대 스핀 시 +${RULES.apx.s2}초). 헤어핀은 선행차 라인 우선</li><li>1랩 뒤처지면 선두 차량에 양보(블루플래그) — 무시 시 경고 ${RULES.blue.free}회 후 +${RULES.blue.s}초</li></ul>`;
const TIRE={S:{n:'소프트',c:'#e5604d',g:1.0055,w:11,opt:[22,34]},M:{n:'미디움',c:'#f5d142',g:1,w:7.2,opt:[28,42]},H:{n:'하드',c:'#e8ecf4',g:.995,w:4.6,opt:[35,50]},I:{n:'인터',c:'#43b862',g:.95,w:4.5},W:{n:'웨트',c:'#4aa3ff',g:.93,w:4}};
/* 비 세기(0 맑음 · .4 약한 비 · .9 폭우)별 접지 손실. 값 사이는 직선 보간 */
const RAINX=[0,.2,.4,.65,.9],RAINP={D:[0,.09,.2,.3,.4],I:[.07,.01,0,.07,.18],W:[.17,.11,.07,.01,0]};
function tyrePen(t,r,wet){const a=RAINP[t]||RAINP.D;r=Math.max(0,Math.min(.9,r||0));let i=1;while(r>RAINX[i])i++;
 const v=a[i-1]+(a[i]-a[i-1])*(r-RAINX[i-1])/(RAINX[i]-RAINX[i-1]);
 return Math.min(.6,v*(t=='S'?1.15:t=='H'?1.1:1)*(1.25-.005*(wet??50)))}
/* 타이어 마모에 따른 접지 손실(레이스·전략 계산 공용). 완만히 떨어지다가 마모 75% 뒤 급격히(절벽) */
const tyreFall=w=>{const u=w/100;return Math.min(.45,.015*u+.04*u*u*u+(w>75?(w-75)*.004:0))};
const PEXP=1.2;/* 전략 계산의 접지 → 랩타임 지수 (레이스 측정: 접지 1% ≈ 랩타임 1.2%) */
/* 지정 컴파운드의 마모 배율: 미디움 = 서킷 지정 가운데 컴파운드 × mid, 소프트·하드는 미디움의 배수 */
const TYW={mid:1.2,S:1.55,M:1,H:.65};
const wetTyre=r=>r>.65?'W':r>.15?'I':null;
const tyreWearK=(t,r)=>t=='W'?1+2*Math.max(0,.65-r):t=='I'?1+3*Math.max(0,.4-r):1;
/* 타이어 그림: 고무 · 트레드 · 컴파운드 띠 · 휠 (SVG 이미지로 한 번만 만든다) */
const TYIMG={};
function tyreImg(k){if(TYIMG[k])return TYIMG[k];const c=TIRE[k].c,ring=(r,w,col,x='')=>`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" ${x}/>`,
 rot=(n,s)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n} 50 50)">${s}</g>`).join('');
 const tread=k=='I'?rot(24,'<path d="M50 2q5 4 3 10" fill="none" stroke="#555d6b" stroke-width="1.8"/>'):k=='W'?rot(30,'<path d="M46 1l7 6-4 7" fill="none" stroke="#6b7484" stroke-width="3"/>'):ring(47,.6,'#3a404c')+ring(44.5,.6,'#2c313b');
 const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="112" height="112"><circle cx="50" cy="50" r="49" fill="#15171c"/>${tread}${ring(41,1,'#333945')}${ring(36,5,c,'stroke-dasharray="46 10.5"')}${ring(31,.8,'#444b58')}<circle cx="50" cy="50" r="27" fill="#aeb6c4"/><circle cx="50" cy="50" r="23" fill="#232833"/>${rot(10,'<path d="M48 44L46.5 27h7L52 44z" fill="#9aa3b3"/>')}<circle cx="50" cy="50" r="10" fill="${c}"/><text x="50" y="55" font-family="Arial" font-size="15" font-weight="700" text-anchor="middle" fill="#111">${k}</text></svg>`;
 return TYIMG[k]='data:image/svg+xml,'+encodeURIComponent(s)}
/* 경기 화면용 작은 타이어 배지: 15~18px 로 줄여도 컴파운드 색이 한눈에 보이도록 두꺼운 색 링 + 가운데 글자 */
const TYFLAT={};
function tyreFlat(k){if(TYFLAT[k])return TYFLAT[k];const c=TIRE[k].c;
 const s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="64" height="64"><circle cx="50" cy="50" r="49" fill="#06080c"/><circle cx="50" cy="50" r="46" fill="${c}"/><circle cx="50" cy="50" r="36" fill="#10131a"/><text x="50" y="70" font-family="Arial,Helvetica,sans-serif" font-size="56" font-weight="700" text-anchor="middle" fill="${c}">${k}</text></svg>`;
 return TYFLAT[k]='data:image/svg+xml,'+encodeURIComponent(s)}
const MODE={push:{n:'공격',s:1.03,w:1.38,lat:1.02,brk:1.07,pw:1.03},norm:{n:'균형',s:1,w:1,lat:1,brk:1,pw:1},def:{n:'방어',s:.988,w:1.12,lat:.995,brk:1.04,pw:1},save:{n:'절약',s:.975,w:.73,lat:.985,brk:.92,pw:.97}};
/* 주행 방식 × 능력치: 공격=추월·코너·제동 / 균형=꾸준함 / 방어=수비·침착 / 절약=타이어 관리·꾸준함. 70 이 기준 */
const mdSt=(d,k)=>d[k]??d.pace??70;
const mdQ=(d,m)=>((m=='push'?mdSt(d,'ovt')*.5+mdSt(d,'cor')*.2+mdSt(d,'brk')*.3:m=='def'?mdSt(d,'def')*.5+mdSt(d,'cmp')*.3+mdSt(d,'rea')*.2:m=='save'?mdSt(d,'tm')*.6+mdSt(d,'con')*.4:mdSt(d,'con'))-70)/100;
function mdOf(c){const k=c.mode||'norm',m=MODE[k],q=mdQ(c.drv,k),o={...m};
 if(k=='push'){o.s+=.02*q;o.w-=.3*q}else if(k=='save'){o.s+=.012*q;o.w-=.2*q}else if(k=='def'){o.s+=.01*q;o.w-=.15*q}else{o.s+=.003*q;o.w-=.05*q}return o}
/* 추월 시도 배율: 공격은 추월 능력만큼 늘고, 앞차가 방어 중이면 그 수비 능력만큼 줄어든다 */
/* 반응속도: 70 기준 ±. 돌발 상황·빈틈·방어에 대응하는 빠르기 */
const reaQ=d=>((d?.rea??d?.pace??70)-70)/100;
const passX=(a,b)=>(a.mode=='push'?1.25+.8*mdQ(a.drv,'push'):a.mode=='save'?.7:a.mode=='def'?.7:1)*(b&&b.mode=='def'?Math.max(.2,.55-mdQ(b.drv,'def')):1);
/* 타이어를 갈면 플랜에 정해 둔 주행 방식으로 */
function mdPit(c){if(!c.pl)return;const m=c.nm||((c.sp||[]).find(s=>!s.done&&s.t==c.tire)||{}).m;if(m){c.mode=m;if(c.nuSv)c.nuSv.mode=m}c.nm=null}
const smOf=i=>(G.wk.sm||=['norm','norm'])[i]||'norm';
const NAMES=['마크 토마스', '레오 반스', '미카 타나카', '라비 라오', '이네스 두아르테', '토마스 베르그', '콜 머서', '아이코 사토', '니코 페로', '샘 오코예', '루카 마린', '에바 홀트', '제인 크루즈', '휴고 렌츠', '오토 브란트', '다라 퀸', '알렉스 모건', '다니엘 로시', '펠릭스 한센', '막스 슈미트', '올리버 클라크', '에릭 요한슨', '마테오 로메로', '이반 페트로프', '카를로스 메디나', '앙리 뒤퐁', '줄리안 베르네', '소피아 마르코', '한나 리히터', '빅터 노바크', '라파엘 코스타', '에단 브룩스', '노아 윌리스', '리암 오닐', '제이든 파커', '크리스 델가도', '안드레 실바', '타카시 야마다', '켄지 하야시', '하루토 이토', '리오 가토', '한서진', '유가온', '박도윤', '김태오', '이서준', '정하람', '최은우', '강지후', '윤시우', '오도현', '서이안', '문하준', '장민호', '조예린'];
const NU=new Set();
function nm(seen,cs){if(!seen){seen=new Set(NU);cs=new Set([...NU].map(code));if(G)G.teams.forEach(t=>t.drivers.forEach(d=>{seen.add(d.name);cs.add(code(d.name))}))}
let f=NAMES.filter(n=>!seen.has(n)&&!cs.has(code(n)));if(!f.length){NU.clear();f=NAMES.filter(n=>!seen.has(n)&&!cs.has(code(n)))}
const n=f.length?pick(f):pick(NAMES)+' 주니어';NU.add(n);return n}
/* AI 팀: [이름, 차 색, 국적, 리버리(패턴 번호는 meta.js PAT)]. 실제 팀 이름을 어레인지하고 나라 대표색을 리버리에 반영. 앞에서부터 쓰므로 6팀=5개, 8팀=7개, 10팀=9개 */
const AI=[['스쿠데리아 로사 코르사','#d02a22','ITA',{pat:16,p:'#f4f4f4',a:'#1a1a1a'}],
 ['유니언 실버 GP','#9aa3b2','GBR',{pat:14,p:'#c8102e',a:'#12285a',fin:'metal'}],
 ['에투알 블뢰 레이싱','#1f4fc4','FRA',{pat:10,p:'#f2f2f2',a:'#e23b72'}],
 ['알펜 불 레이싱','#6a2fc0','AUT',{pat:13,p:'#e5242b',a:'#ffcc00'}],
 ['사쿠라 모터스포츠','#f2f2f2','JPN',{pat:15,p:'#c8102e',a:'#1a1a1a'}],
 ['오라녀 레이싱','#f28a1f','NED',{pat:12,p:'#1b2f6e',a:'#f2f2f2'}],
 ['스타 스트라이프 레이싱','#12a5b8','USA',{pat:2,p:'#f4f4f4',a:'#c8102e'}],
 ['로호 이베리아 팀','#ffd60a','ESP',{pat:3,p:'#c60b1e',a:'#1a1a1a'}],
 ['브리티시 레이싱 그린','#0b6b4f','GBR',{pat:9,p:'#c9e265',a:'#f2f2f2'}]];
/* ---------- 팀 대표색 중복 방지 ----------
   모든 팀의 차 색(t.color)은 서로 확실히 다른 색이어야 한다(순위표·지도·그리드 카드에서 구분). 색 거리는 Lab ΔE.
   앞 팀(내 팀 → AI 순서)과 너무 비슷한 AI 팀은 예비 색 중 지금 있는 색들과 가장 먼 색으로 바꾸고, 리버리(바탕 b)도 같이 바꾼다. */
const TEAM_PAL=['#d02a22','#f4701a','#ffd60a','#2fb34a','#0b6b4f','#12a5b8','#1f4fc4','#6a2fc0','#d94f8a','#8a4b2a','#f2f2f2','#9aa3b2','#15181d','#b5e61d','#8a1f2f','#4fc3f7'];
function colLab(h){const m=/^#?([0-9a-f]{6})$/i.exec(h||'');if(!m)return[50,0,0];const n=parseInt(m[1],16),c=[(n>>16)&255,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}),
 X=(c[0]*.4124+c[1]*.3576+c[2]*.1805)/.95047,Y=c[0]*.2126+c[1]*.7152+c[2]*.0722,Z=(c[0]*.0193+c[1]*.1192+c[2]*.9505)/1.08883,f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 return[116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))]}
function colDist(a,b){const p=colLab(a),q=colLab(b);return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])}
const TEAM_MIN_DE=30;
function teamColorGuard(ts){const used=[];ts.forEach((t,i)=>{if(!t)return;let c=t.color;
  if(i>0&&used.some(u=>colDist(u,c)<TEAM_MIN_DE)){let best=null,bd=-1;for(const q of TEAM_PAL){const d=Math.min(...used.map(u=>colDist(u,q)));if(d>bd){bd=d;best=q}}
   if(best){c=best;t.color=c;if(t.liv){t.liv.b=c;const bad=h=>colDist(h,c)<TEAM_MIN_DE;if(bad(t.liv.p))t.liv.p=colDist('#f2f2f2',c)>=TEAM_MIN_DE?'#f2f2f2':'#15181d';if(bad(t.liv.a))t.liv.a=colDist('#15181d',c)>=TEAM_MIN_DE?'#15181d':'#f2f2f2'}}}
  used.push(c)})}
/* 팀 풀네임(t.name)과 짧게 부르는 이름. 실제 F1 의 'Scuderia Ferrari HP' → 'Ferrari' 같은 관계.
   표·목록처럼 좁은 곳은 tShort(팀 또는 이름), 팀 소개·시상식처럼 넓은 곳은 풀네임을 쓴다.
   내 팀은 t.short(시작 화면에서 입력, 비우면 자동), AI 팀은 아래 표. 표에 없는 이름은 첫 단어로 자동 생성 */
const TEAM_SHORT={'스쿠데리아 로사 코르사':'로사 코르사','유니언 실버 GP':'실버 GP','에투알 블뢰 레이싱':'에투알 블뢰','알펜 불 레이싱':'알펜 불','사쿠라 모터스포츠':'사쿠라 모터스','오라녀 레이싱':'오라녀','스타 스트라이프 레이싱':'스타 스트라이프','로호 이베리아 팀':'로호 이베리아','브리티시 레이싱 그린':'브리티시 그린'};
function tShort(x){const n=typeof x=='string'?x:x&&x.name;if(!n)return'';const t=typeof x=='string'?(typeof G!='undefined'&&G&&G.teams?G.teams.find(t=>t.name==n):null):x;
 if(t&&t.short)return t.short;if(TEAM_SHORT[n])return TEAM_SHORT[n];const w=n.trim().split(/\s+/);while(w.length>1&&/^(레이싱|팀|모터스포츠|Racing|Team)$/i.test(w[w.length-1]))w.pop();return w.slice(0,3).join(' ')}
const tFull=t=>typeof t=='string'?t:(t&&t.name)||'';
const tEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
/* 현재 리그에 있는 팀이면 풀네임을 data-n 에 담은 .nl 로 그려서 눌러 팀 정보창을 열 수 있게 한다 (js/talent.js 클릭 처리). 약칭만 보이면 글자 검색 링크가 안 걸리기 때문 */
const tNm=(x,o)=>{const f=tFull(x),live=typeof G!='undefined'&&G&&G.teams&&G.teams.some(t=>t.name==f);return `<span class="${live?'nl ':''}tn"${live?` data-k="t" data-n="${tEsc(f)}"`:''} title="${tEsc(typeof tDisp=='function'?tDisp(f,2):f)}">${tEsc(o||(typeof tDisp=='function'?tDisp(x,1):tShort(x)))}</span>`};
const $=s=>document.querySelector(s),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
let G=null,R=null,raf=0,ctx=null;
/* UI-5 능력치 색상표 (0~100): 모든 능력치 표시가 같은 7단계 색을 씀. 값→색은 여기 RATE 한 곳에서만 고친다 */
const RATE=[[90,'S','#2fd6e6','최상'],[80,'A','#4cc38a','우수'],[70,'B','#9bd45a','좋음'],[60,'C','#f5d142','보통'],[50,'D','#f5a142','부족'],[40,'E','#ef7a4a','낮음'],[0,'F','#e5604d','매우 낮음']],
 rateT=v=>RATE.find(r=>v>=r[0])||RATE[RATE.length-1],rateCol=v=>rateT(v)[2],
 rateTag=(v,txt)=>{const t=rateT(v);return`<span class="rv" style="--rc:${t[2]}" title="${t[1]}등급 · ${t[3]}">${txt==null?v:txt}</span>`},
 rateLegend=()=>`<div class="rvl"><span class="mut">색상표</span>${RATE.map(r=>`<span class="rv" style="--rc:${r[2]}" title="${r[3]}">${r[1]} ${r[0]?r[0]+'+':'~39'}</span>`).join('')}</div>`;
