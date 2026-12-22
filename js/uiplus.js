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
const NAV_CAT={season:'레이스',team:'팀 · 선수',car:'차량 개발',fac:'시설 · 스태프',spon:'경영',rec:'기록 · 도감'};   /* 이 탭 앞에 구분선과 카테고리 이름 */
const navLogo=()=>`<div class="mlogo"><div class="ml-r"><img src="icons/icon-192.png" alt=""><b>RACING<br>MANAGER</b></div>${typeof APP_VER=='string'?`<small>v${APP_VER}</small>`:''}</div>`;
navHTML=function(t,s){NS={tab:t,sub:s||(SUBT[t]?SUBT[t][0][0]:'')};const m=ME(),tr=repTier(m.rep||0);
 let sb='';try{sb=typeof sbHTML=='function'?sbHTML():''}catch(e){}
 const tabs=NAVT.map(([k,n])=>`${NAV_CAT[k]?`<i class="sep" data-l="${NAV_CAT[k]}"></i>`:''}<button class="${k==t?'on':''}" onclick="goTab('${k}')">${n}</button>`).join('');
 return`${CUR==99?'<div class="mn-st"><div class="sbar" style="color:#ffd166">🧪 임시 모드 — 트랙 편집기용 임시 게임이라 진행 내용은 저장되지 않아요 (트랙은 따로 저장됩니다)</div></div>':''}${sb?`<div class="mn-st">${sb}</div>`:''}<div class="mnav">${navLogo()}<div class="mt">${tabs}</div><div class="ms">${sb?'':`<span class="mut">💰 <b style="color:var(--tx)">${Math.round(m.money)}</b></span>`}<span class="rb t${tr}" title="구단 명성">${REP_N[tr]} · ${fmtN(m.rep||0)}</span><details class="dd" id="svm"><summary title="저장 · 불러오기 · 슬롯">💾 저장</summary><div class="ddm"><button onclick="home()" title="시작 화면으로 (자동 저장됨)">🏠 시작 화면</button><button onclick="loadView()" title="슬롯 선택 · JSON 불러오기">📂 슬롯 · 불러오기</button><button onclick="exportJSON()" title="현재 저장을 JSON 파일로 내려받기">📤 JSON 저장</button><button onclick="importPick(CUR)" title="JSON 파일에서 불러오기">📥 JSON 불러오기</button></div></details></div></div>${SUBT[t]?`<div class="msub">${SUBT[t].map(([k,n])=>`<button class="${k==NS.sub?'on':''}" onclick="goTab('${t}','${k}')">${n}</button>`).join('')}</div>`:''}`};

/* ---- 1-2) 하위 탭을 왼쪽 메뉴로 분리 (순위 · 이적 시장 · 부품 · 재정). 기존 goTab('drv','mkt') 같은 호출은 그대로 동작 ---- */
const NAV_OUT={rank:['season','std'],mkt:['drv','mkt'],parts:['car','parts'],fin:['spon','fin'],data:['fac','data']};
{const add=(after,k,n)=>NAVT.splice(NAVT.findIndex(a=>a[0]==after)+1,0,[k,n]);
 add('season','rank','🏆 순위');add('drv','mkt','🔁 이적 시장');add('car','parts','🔩 부품 생산');NAVT.find(a=>a[0]=='car')[1]='📐 차량 설계';add('spon','fin','💰 재정');add('rank','data','📊 데이터센터');delete SUBT.fac;
 SUBT.season=SUBT.season.filter(a=>a[0]!='std'&&a[0]!='gra');SUBT.rank=[['std','순위표'],['gra','순위 그래프']];
 SUBT.car=SUBT.car.filter(a=>a[0]!='parts');delete SUBT.drv;delete SUBT.spon;
 const top=(t,s)=>{for(const k in NAV_OUT){const[pt,ps]=NAV_OUT[k];if(t==pt&&(s==ps||(k=='rank'&&s=='gra')))return[k,k=='rank'?s:'']}return[t,s]};
 const nh=navHTML;navHTML=function(t,s){const h=nh(...top(t,s));NS={tab:t,sub:s||(t=="drv"?"my":NS.sub)};return h};/* NS 는 원래 이름 유지 (econ·parts·talent 가 사용) */
 const gt=goTab;goTab=function(t,s){const o=NAV_OUT[t];o?gt(o[0],t=='rank'?s||o[1]:o[1]):gt(t,s)}}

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
 try{cv._img=cv.getContext('2d').getImageData(0,0,cv.width,cv.height)}catch(e){cv._img=null}gpBuild();grTable()}}
/* 세로 표: 랩이 위→아래, 선수(차량)가 가로. 열 수를 제한해 가로 스크롤을 막는다 */
function grTable(force){const el=$('#grt');if(!el||!R)return;
 if(!R.grOn||!R.grTab){el.innerHTML='';R._gtk='';return}
 const t=R.gtab,cars=grCars(),k=[t,R.lead,cars.map(c=>c.code+c.hist.length).join()].join('|');if(k==R._gtk&&!force)return;R._gtk=k;
 const cur=Math.min(LAPS,Math.max(1,R.lead)),laps=Array.from({length:LAPS},(_,i)=>i+1),
  tbl=(heads,rows,cls)=>`<table class="rt rt3 ${cls||''}"><tr><th>랩${heads.map(h=>`<th>${h}`).join('')}</tr>${rows.join('')}</table>`,
  row=(l,cells)=>`<tr class="${l==cur&&!R.done?'cur':''}"><td>L${l}${cells.map(v=>`<td>${v}`).join('')}</tr>`,
  nm=c=>`<span class="tcd" style="background:${c.team.color}"></span><span title="${c.drv.name}">${c.code}${c.pl?'★':''}${c.dnf?' ✕':''}</span>`,dash='<span class="mut">–</span>';
 let h='';
 if(RK[t]){const f=resFm(t),key=RK[t],n=Math.min(LAPS,Math.max(1,...cars.map(c=>c.hist.length))),at=(c,l)=>c.hist.find(x=>x.l==l);
  const rows=laps.slice(0,n).map(l=>{const best=Math.min(...cars.map(c=>at(c,l)?at(c,l).t:1e9));return row(l,cars.map(c=>{const x=at(c,l);return x?(t=='lap'&&x.t==best?`<b style="color:#b266ff">${f(x[key])}</b>`:f(x[key])):dash}))});
  if(t=='lap')rows.unshift(`<tr class="sum"><td>평균${cars.map(c=>`<td>${c.hist.length?ft(c.hist.reduce((a,x)=>a+x.t,0)/c.hist.length):'–'}`).join('')}</tr>`);
  h=tbl(cars.map(nm),rows,cars.length>4?'sm':'')}
 else if(t=='tmp')h=tbl(['예보','실제'],laps.map(l=>row(l,[Math.round(wxFore(l))+'°',R.tth[l-1]==null?dash:Math.round(R.tth[l-1])+'°'])));
 else if(t=='wx'){const ic=(L,v)=>{const mm=wxMM(v||0);return`<span title="${L.n}">${L.ic}</span>${mm?' '+tmFmt(mm):''}`};
  h=tbl(['예보(mm/h)','실제(mm/h)','랩 강수(mm)'],laps.map(l=>row(l,[ic(WXL[wxLvF(l)],G.plan[l-1]),R.plan[l-1]==null?dash:ic(WXL[R.lv[l-1]],R.plan[l-1]),R.mmL[l-1]==null?dash:R.mmL[l-1]<.005?'·':R.mmL[l-1].toFixed(2)])))
   +`<p class="mut" style="font-size:12px;margin:4px 0 0">경기 중 강수량 합계 <b>${tmFmt(R.mmL.reduce((a,b)=>a+(b||0),0))}mm</b></p>`}
 else if(t=='evo'){const fm=Object.fromEntries((evoForecast()||[]).map(p=>[p[0],p[1]]));
  h=tbl(['트랙 고무','마른 접지','예측'],laps.map(l=>{const v=R.rubH[l-1];return row(l,[v==null?dash:Math.round(v*100)+'%',v==null?dash:'+'+evoGrip(v).toFixed(1)+'%',v!=null||fm[l]==null?'':Math.round(fm[l])+'%'])}))}
 else if(t=='int'){const cs=intCars(),cl=(c,l,d)=>{const g=intAt(c,l,d);return g?g.c.code+' '+g.s.toFixed(1)+'s':dash};
  h=tbl(cs.flatMap(c=>[c.code+' 앞',c.code+' 뒤']),laps.map(l=>row(l,cs.flatMap(c=>[cl(c,l,-1),cl(c,l,1)]))),'sm')}
 const top=el.scrollTop,end=top>0&&top+el.clientHeight>=el.scrollHeight-4;el.innerHTML=h;el.scrollTop=end?el.scrollHeight:top}
/* 그래프·표에 보일 선수 고르기 (기본: 내 팀 + 선택한 선수 + 선두) */
const GPMAX=6,GRH=170;/* 최대 선택 인원, 그래프 세로 크기(px) */
const gpIdx=()=>grCars().map(c=>R.cars.indexOf(c));
function gpBuild(){const g=$('#gr');if(!R||!R.grOn||!g||!g.children[0])return;let w=$('#gpk');
 if(!w){w=document.createElement('details');w.id='gpk';g.children[0].insertAdjacentElement('afterend',w);
  w.innerHTML=`<summary></summary><div class="gph"><button onclick="gpReset()">기본 (내 팀·선택·선두)</button><button onclick="gpTop()">상위 ${GPMAX}명</button></div><div class="gpl">${[...R.cars.filter(c=>c.pl),...R.cars.filter(c=>!c.pl)].map(c=>`<label class="gpi"><input type="checkbox" data-i="${R.cars.indexOf(c)}" onchange="gpSet(${R.cars.indexOf(c)},this.checked)"><i style="background:${c.team.color}"></i><b>${c.code}</b><span class="mut">${c.drv.name}</span></label>`).join('')}</div>`}
 const ix=gpIdx(),full=ix.length>=GPMAX;
 w.querySelectorAll('input[data-i]').forEach(b=>{const on=ix.includes(+b.dataset.i);b.checked=on;b.disabled=full&&!on;b.parentNode.classList.toggle('off',b.disabled)});
 const sm=w.firstElementChild,tx='👥 선수 선택 · '+ix.length+'명'+(R.gpick?'':' (기본)');if(sm.textContent!==tx)sm.textContent=tx}
function gpApply(){R._gtk='';refreshGr()}
function gpSet(i,on){let a=gpIdx();if(on){if(a.length<GPMAX)a.push(i)}else if(a.length>1)a=a.filter(x=>x!=i);R.gpick=a;gpApply()}
function gpReset(){R.gpick=null;gpApply()}
function gpTop(){R.gpick=order().slice(0,GPMAX).map(c=>R.cars.indexOf(c));gpApply()}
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

/* ---- 4) 우측 도킹 패널: 그래프·피트월·전략·차량은 한 번에 하나만, 트랙은 남은 폭에 맞춤 ---- */
function dkSync(){if(!document.body.classList.contains('rc'))return;
 for(const[b,p]of[['#pwb','#pwp'],['#cmb','#cmp'],['#stgb','#stg'],['#cdb','#cdp']]){const e=$(b);if(e)e.className=$(p)?'on':''}
 document.body.classList.toggle('dk',!!($('#pwp')||$('#cmp')||$('#stg')||$('#cdp')||R.grOn));fit()}
function dkClose(){if($('#pwp'))pwClose();if($('#cmp'))cmClose();if($('#stg'))stClose();if($('#cdp'))cdClose();if(R&&R.grOn)toggleGr()}
for(const[n,isOpen]of[['pwToggle',()=>$('#pwp')],['cmToggle',()=>$('#cmp')],['stToggle',()=>$('#stg')],['cdToggle',()=>$('#cdp')],['toggleGr',()=>R&&R.grOn]]){const f=window[n];window[n]=function(){if(!isOpen()){dkClose();$('#rpd')?.removeAttribute('open')}f();dkSync();if(n==='toggleGr')refreshGr()}}
for(const n of['pwClose','cmClose','stClose','cdClose']){const f=window[n];window[n]=function(){const had=$('#pwp')||$('#cmp')||$('#stg')||$('#cdp');f();if(had)dkSync()}}
{const f=refreshGr;refreshGr=function(){const cv=$('#grc');if(R&&R.grOn&&cv){const w=cv.clientWidth;if(w&&(cv.width!==w||cv.height!==GRH)){cv.width=w;cv.height=GRH}}f()}}
