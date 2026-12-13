/* ---------- UI-7 메뉴 · 레이스 상단 바 · 그래프 수치 (uiplus.js) ----------
   세이브·경제·밸런스에는 영향 없음(화면만 바꿈). index.html 에서 이 파일을 빼면 이전 모양에 가깝게 돌아간다
   (단, race.js 의 상단 바 마크업과 meta.js/standings.js 의 그래프 수치 코드는 파일 자체에 들어 있음).
   1) 상단 메뉴: 상태 바를 탭 줄에서 분리(스크롤하면 사라지고 탭 줄만 고정) · 탭을 3묶음으로 구분 · 저장/불러오기/슬롯은 '💾 저장' 하나로 합침
   2) 레이스 상단 바: 패널 3개 토글 → '👁 패널' 드롭다운, 인터벌/리더 → 현재 기준을 글자로 표시, 그래프 버튼 상태 표시
   3) 레이스 그래프: 점마다/끝값 수치(🔢) · 커서를 올리면 그 랩의 수치 · 랩별 수치표(📋)  */

/* ---- 드롭다운(<details class="dd">) 바깥을 누르면 닫는다. 패널 메뉴(#pnm)는 여러 개를 연달아 켜고 끌 수 있게 열어 둔다 ---- */
document.addEventListener('click',e=>{document.querySelectorAll('details.dd[open]').forEach(d=>{
 if(!d.contains(e.target)||(e.target.closest('.ddm button')&&d.id!='pnm'))d.removeAttribute('open')})});

/* ---- 1) 상단 메뉴 ---- */
const NAV_SEP=['sched','spon'];   /* 이 탭 뒤에 구분선: 시즌·일정 | 구단 운영 | 기록·도감 */
navHTML=function(t,s){NS={tab:t,sub:s||(SUBT[t]?SUBT[t][0][0]:'')};const m=ME(),tr=repTier(m.rep||0);
 let sb='';try{sb=typeof sbHTML=='function'?sbHTML():''}catch(e){}
 const tabs=NAVT.map(([k,n])=>`<button class="${k==t?'on':''}" onclick="goTab('${k}')">${n}</button>${NAV_SEP.includes(k)?'<i class="sep"></i>':''}`).join('');
 return`${CUR==99?'<div class="mn-st"><div class="sbar" style="color:#ffd166">🧪 임시 모드 — 트랙 편집기용 임시 게임이라 진행 내용은 저장되지 않아요 (트랙은 따로 저장됩니다)</div></div>':''}${sb?`<div class="mn-st">${sb}</div>`:''}<div class="mnav"><div class="mt">${tabs}</div><div class="ms">${sb?'':`<span class="mut">💰 <b style="color:var(--tx)">${Math.round(m.money)}</b></span>`}<span class="rb t${tr}" title="구단 명성">${REP_N[tr]} · ${fmtN(m.rep||0)}</span><details class="dd" id="svm"><summary title="저장 · 불러오기 · 슬롯">💾 저장</summary><div class="ddm"><button onclick="home()" title="시작 화면으로 (자동 저장됨)">🏠 시작 화면</button><button onclick="loadView()" title="슬롯 선택 · JSON 불러오기">📂 슬롯 · 불러오기</button><button onclick="exportJSON()" title="현재 저장을 JSON 파일로 내려받기">📤 JSON 저장</button><button onclick="importPick(CUR)" title="JSON 파일에서 불러오기">📥 JSON 불러오기</button></div></details></div></div>${SUBT[t]?`<div class="msub">${SUBT[t].map(([k,n])=>`<button class="${k==NS.sub?'on':''}" onclick="goTab('${t}','${k}')">${n}</button>`).join('')}</div>`:''}`};

/* ---- 2) 레이스 상단 바 ---- */
function uiHud(){if(typeof R==='undefined'||!R)return;
 const g=$('#gmb');if(g){g.textContent=R.gm?'⏱ 선두 간격':'⏱ 앞차 간격';g.title=R.gm?'순위표 격차 기준: 선두 (누르면 앞차 기준)':'순위표 격차 기준: 바로 앞차 (누르면 선두 기준)'}
 const b=$('#grb');if(b)b.className=R.grOn?'on':'';
 const n=$('#grn');if(n)n.textContent='🔢 수치: '+CHN[chNumIdx()][1];
 const t=$('#grtb');if(t)t.className=R.grTab?'on':''}
{const tg=toggleGr;toggleGr=function(){tg();grBind();uiHud();grTable(true)}}

/* ---- 3) 그래프 수치 ---- */
const CHN=[[null,'자동'],[true,'전체'],[false,'끝값']],chNumIdx=()=>Math.max(0,CHN.findIndex(a=>a[0]===CHV.all));
function chNum(){CHV.all=CHN[(chNumIdx()+1)%3][0];uiHud();refreshGr()}
function chTable(){R.grTab=!R.grTab;uiHud();grTable(true)}
/* 차트를 그릴 때마다 화면을 저장해 두고(커서 표시용), 표도 새 랩이 생겼을 때만 다시 만든다 */
{const rg=refreshGr;refreshGr=function(){rg();if(!R||!R.grOn)return;const cv=$('#grc');if(!cv)return;
 try{cv._img=cv.getContext('2d').getImageData(0,0,cv.width,cv.height)}catch(e){cv._img=null}grTable()}}
function grTable(force){const el=$('#grt');if(!el||!R)return;
 if(!R.grOn||!R.grTab){el.innerHTML='';R._gtk='';return}
 const t=R.gtab,cars=grCars(),k=[t,R.lead,cars.map(c=>c.code+c.hist.length).join()].join('|');if(k==R._gtk&&!force)return;R._gtk=k;
 if(!RK[t]){el.innerHTML='<div id="rtab"></div>';try{resTable(t)}catch(e){el.innerHTML=''}return}   /* 날씨·노면·에볼루션·앞뒤 간격은 기존 표 재사용 */
 const f=resFm(t),key=RK[t],n=Math.max(1,...cars.map(c=>c.hist.length)),n2=Math.min(LAPS,n),th='position:sticky;top:0;background:#172138;z-index:2;text-align:right',sl='position:sticky;left:0;background:#131b2e;z-index:1';
 const best=Array.from({length:n2},(_,i)=>Math.min(...cars.map(c=>{const h=c.hist.find(h=>h.l==i+1);return h?h.t:1e9})));
 el.innerHTML=`<table class="rt rt2"><tr><th style="position:sticky;left:0;top:0;background:#172138;z-index:3">드라이버${Array.from({length:n2},(_,i)=>`<th style="${th}">L${i+1}`).join('')}${t=='lap'?`<th style="${th}">평균`:''}</tr>${cars.map(c=>{const av=t=='lap'&&c.hist.length?c.hist.reduce((a,h)=>a+h.t,0)/c.hist.length:0;
  return`<tr class="${c.pl?'me':''}"><td style="${sl};box-shadow:inset 4px 0 0 ${c.team.color}"><b>${c.code}</b> <span class="mut" style="font-size:11px">${c.drv.name}${c.dnf?' · DNF':''}</span>${Array.from({length:n2},(_,i)=>{const h=c.hist.find(h=>h.l==i+1);return`<td style="text-align:right;${h&&t=='lap'&&h.t==best[i]?'color:#b266ff;font-weight:700':''}">${h?f(h[key]):'<span class="mut">–</span>'}`}).join('')}${t=='lap'?`<td style="text-align:right">${av?ft(av):'–'}`:''}</tr>`}).join('')}</table>`}
/* 커서를 올리면 그 랩의 수치: 세로선 + 점 + 아래 한 줄 */
function grBind(){const cv=$('#grc');if(!cv||cv._hb)return;cv._hb=1;
 cv.onpointermove=e=>{const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)*cv.width/r.width,w=(cv.width-CHR.L-CHR.R)/Math.max(1,LAPS-1);grHover(Math.max(1,Math.min(LAPS,Math.round((px-CHR.L)/w)+1)))};
 cv.onpointerleave=()=>grHover(0)}
function grHover(l){const cv=$('#grc'),out=$('#grv');if(!cv||!out)return;const x=cv.getContext('2d');
 if(cv._img)x.putImageData(cv._img,0,0);
 if(!l){out.innerHTML='그래프 위에 커서를 올리면 그 랩의 수치가 표시됩니다';return}
 const C=cv._ch;if(!C)return;const px=C.X(l);
 x.save();x.strokeStyle='#f5b942';x.lineWidth=1;x.setLineDash([3,3]);x.beginPath();x.moveTo(px,C.T);x.lineTo(px,C.H-C.B);x.stroke();x.setLineDash([]);
 const f=C.o.fmt||(v=>v.toFixed(0)),raw=p=>p[2]!=null?p[2]:p[1],parts=[];
 C.series.forEach(s=>{const p=s.pts.find(p=>p[0]==l);if(!p)return;x.fillStyle=s.col;x.strokeStyle='#10151f';x.beginPath();x.arc(px,C.Y(p[1]),4,0,7);x.fill();x.stroke();
  parts.push(`<span><i style="background:${s.col}"></i>${s.name} <b>${f(raw(p))}</b></span>`)});
 x.restore();
 let tx='';if(!RK[R.gtab]&&R.gtab!='int'){try{tx=resVal(R.gtab,l)}catch(e){}}
 out.innerHTML=tx||(`<b>랩 ${l}</b> `+(parts.join('')||'<span class="mut">데이터 없음</span>'))}
