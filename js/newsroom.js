/* ---------- 📰 뉴스함: 소식함(js/inbox.js)의 화면을 바꿔, 제목을 누르면 기사가 펼쳐지게 함 ----------
   news.d(선택 필드) = 소식이 생긴 순간의 기록(정산 내역 · 부품 성능 · 선수 정보 · 규정 보고). 없는 옛 소식은 기본 설명을 보여 줌 */
IBC.reg=['규정 · 기술','#ff8a5c','car','dev','차량 설계'];
const NR={open:null};
const nrP=(...a)=>a.map(x=>`<p>${x}</p>`).join('');
const nrTb=(h,rows)=>`<div class="tw"><table class="rt nrt"><tr>${h.map(x=>`<th>${x}`).join('')}</tr>${rows.map(r=>`<tr class="${r.me?'me':''}">${r.map(x=>`<td>${x}`).join('')}</tr>`).join('')}</table></div>`;
/* 소식이 생길 때 그 순간의 정보를 함께 남김 */
function nrSnap(n){if(n.c==='fin'&&n.txt.startsWith('💰')&&G.log&&G.log[0])return{k:'fin',it:G.log[0].it.slice(0,30),sum:G.log[0].sum};
 if(n.c==='car'&&n.txt.startsWith('📐')){const m=ME();return{k:'car',parts:rgKeys(m).map(k=>[rgNm(k),m.rd[k]])}}
 if(n.c==='mkt'){const L=[...G.teams.flatMap(t=>t.drivers.filter(Boolean).map(d=>[d,t.name])),...(G.mk||[]).map(d=>[d,'자유계약'])].filter(([d])=>n.txt.includes(d.name)).slice(0,3);
  if(L.length)return{k:'drv',list:L.map(([d,t])=>[d.name,t,d.age,d.tr,tlRt(tlShow(d,'pace',d.pace))])}}
 return null}
{const f=tlNews;tlNews=function(){f.apply(this,arguments);try{const n=G.news[0],d=nrSnap(n);if(d)n.d=d}catch(e){console.error(e)}}}
const nrSport=d=>d.sport!='std'&&RGSP[d.sport]?`<h4>${RGSP[d.sport].n}</h4>`+nrP(RGSP[d.sport].txt):'';
function nrReg(d){if(d.k==='tyre')return tspNewsHTML(d);
 if(d.k==='intro')return nrP('새 시즌이 시작될 때마다 기술 규정이 바뀌고, 모든 차의 성능이 <b>기준 성능 '+RG.base+'</b> 쪽으로 돌아갑니다. 기준보다 앞선 만큼 중 일부만 새 차에 이어집니다.',
   `규정은 안정 · 공력 · 파워유닛 · 차체 개정 중 하나이며, ${RG.era}시즌마다(${RG.era+1}, ${RG.era*2+1}시즌…) 대규정 개편이 옵니다. 다음 시즌 규정은 시즌 중반에 예고됩니다.`,
   '쌓은 노력은 남습니다. <b>구단 연구</b>는 이어지는 비율과 기본 성능을 올리고, <b>누적 데이터</b>는 지난 시즌 수준까지의 재개발을 빠르게 합니다. 시설 · 스태프 · 선수 성장은 그대로 유지됩니다.');
 if(d.k==='next'){const R=RGT[d.type],cut=R.cut.filter(k=>k!=='aero').map(rgNm);return nrP(R.txt,cut.length?`영향이 큰 부품: <b>${cut.join(' · ')}</b> — 기준 이상 개발분의 ${Math.round(R.low*100)}%만 남습니다. 그 밖의 부품은 ${Math.round(R.keep*100)}%.`:`모든 부품에서 기준 이상 개발분의 <b>${Math.round(R.keep*100)}%</b>가 남습니다.`,
   `대비 방법: 남은 시즌과 여름휴가에 <b>구단 연구</b>를 올리면 남는 비율이 최대 +${RG.resKeep*100}%p, 성능이 최대 +${RG.resLift} 늘어납니다. ${d.type==='era'?'올해 막판의 대량 개발은 대부분 사라지니 연구에 힘을 싣는 편이 유리합니다.':'영향이 적은 부품의 개발은 다음 시즌에도 더 많이 남습니다.'}`)+nrSport(d)}
 const R=RGT[d.type];return nrP(R.txt,`연구 수준 <b>${d.res}</b>과 누적 데이터 <b>${d.data}</b>가 반영됐습니다. 내 차 종합 성능은 <b>${Math.round(d.car[0])} → ${Math.round(d.car[1])}</b>입니다. 지난 시즌 수준을 되찾는 개발은 성과가 <b>+${d.reuse}%</b>입니다.`)
   +nrSport(d)
  +'<h4>내 차 부품 변화</h4>'+nrTb(['부품','지난 시즌','새 시즌','변화','개발분 유지'],d.parts.map(([n,a,b,k])=>[n,a,b,(b-a>0?'+':'')+(b-a),k+'%']))
  +'<h4>새 차 성능 순서</h4>'+nrTb(['#','팀','종합'],d.order.map(([n,v,me],i)=>Object.assign([i+1,E(n),v],{me})))}
function nrRace(n){const x=G.db&&G.db.races.find(q=>q.s===n.s&&n.txt.includes(q.tn));if(!x)return nrP('이 경기의 상세 기록은 남아 있지 않습니다.');
 const mine=(x.my||[]).map(p=>p?'P'+p:'리타이어').join(' · ');
 return nrP(`${E(x.tn)}에서 <b>${E(x.w)}</b>(${E(x.wt)})이(가) 우승했습니다.${x.pole?` 폴 포지션은 ${E(x.pole)}, ${x.pole===x.w?'선두를 끝까지 지킨 경기였습니다.':'우승자는 예선 순위를 뒤집었습니다.'}`:''}`,
  `${x.fl?`패스트랩 ${E(x.fl)}. `:''}${x.dotd?`오늘의 드라이버 ${E(x.dotd)}. `:''}리타이어 ${x.dn}대. 내 팀은 ${mine}${x.mp?`, ${x.mp}점을 얻었습니다.`:'로 득점하지 못했습니다.'}`)
  +nrTb(['순위','드라이버','팀'],(x.pod||[]).map((d,i)=>[i+1,E(d),E((x.podT||[])[i]||'')]))}
function nrArticle(n){const d=n.d,c=ibCat(n);
 if(c==='fac')return nrP(E(n.txt)+'.','완공된 시설의 효과와 경기당 유지비는 시설 화면에서 확인하세요.');
 if(n.txt.startsWith('🔧'))return nrP('지난 경기에서 내 차에 생긴 고장과 파손입니다. 부품 내구도를 확인하고 다음 경기 전에 교체를 검토하세요.')+`<ul>${n.txt.split(': ').slice(1).join(': ').split(' / ').map(x=>`<li>${E(x)}</li>`).join('')}</ul>`;
 if(n.txt.startsWith('⛔'))return nrP(E(n.txt)+'.','해당 선수의 다음 경기에는 리저브 선수가 맨 뒤에서 출발합니다.');
 if(d&&d.k==='rec')return nrP('이번 경기에서 새로 세운 기록입니다. 항목의 버튼을 누르면 기록실의 해당 카드로 이동합니다.')+nrTb(['기록',''],d.list.map(([t,type,key,me])=>Object.assign([E(t),`<button onclick="rrGo('${E(type)}','${E(key)}')">보기</button>`],{me})));
 if(c==='reg'&&d)return nrReg(d);if(c==='race')return nrRace(n);
 if(d&&d.k==='fin')return nrP(`경기 정산 결과 ${d.sum>=0?'흑자':'적자'} <b>${Math.abs(Math.round(d.sum))}💰</b>입니다. 항목별 내역은 아래와 같습니다.`)+nrTb(['항목','금액'],d.it.map(([a,v])=>[E(a),typeof v=='number'?(v>0?'+':'')+Math.round(v):E(String(v??''))]));
 if(d&&d.k==='car')return nrP('개발한 부품이 차에 적용됐습니다. 적용 직후의 부품 성능입니다. 다음 시즌에는 그해 규정에 따라 일부만 이어집니다.')+nrTb(['부품','성능'],d.parts);
 if(d&&d.k==='drv')return nrP(E(n.txt)+'.','관련 선수의 당시 정보입니다. 페이스는 파악도에 따라 범위로 보일 수 있습니다.')+nrTb(['선수','소속','나이','성향','페이스'],d.list.map(([a,t,g,tr,p])=>[E(a),E(t),g,tr,p]));
 if(/^(📈|📉|🏋|📊)/.test(n.txt)){const [head,...rest]=n.txt.split(': ');return nrP(E(head))+(rest.length?`<ul>${rest.join(': ').split(' · ').map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'')+nrP('선수의 능력치는 나이, 출전, 훈련에 따라 달라집니다. 선수 화면에서 현재 값과 예상 한계를 확인할 수 있습니다.')}
 const s=n.txt.startsWith('🏆')&&G.db.seasons.find(x=>x.s===n.s);
 if(s)return nrP(`시즌 ${s.s}의 ${s.n}경기가 모두 끝났습니다. 컨스트럭터 챔피언은 <b>${E(s.cch.tm)}</b>(${s.cch.pts}점)${s.dch?`, 드라이버 챔피언은 <b>${E(s.dch.n)}</b>`:''}입니다.`,`내 팀은 ${s.my.pos}위, ${s.my.pts}점으로 시즌을 마쳤습니다.`);
 const why={fin:'스폰서와 자금 상황에 관한 소식입니다. 계약 목표와 잔고는 스폰서 · 재정 화면에서 확인하세요.',club:'구단 명성은 스폰서 조건과 팬 수입에 영향을 줍니다. 성적이 좋으면 오르고 부진하면 내려갑니다.',mkt:'이적 시장의 움직임입니다. 영입과 교체는 프리시즌과 여름휴가에 할 수 있습니다.',car:'차량 개발 소식입니다. 차량 설계 화면에서 현재 성능을 확인하세요.',reg:'기술 규정 소식입니다.'}[c]||'';
 return nrP(E(n.txt)+'.',why)}
function nrToggle(id){NR.open=NR.open===id?null:id;ibView();document.getElementById('nr'+id)?.focus({preventScroll:true})}
ibView=function(){ensure();regNotices();const all=ibNews(),seen=G.ibRead||0;
 if(NR.seen==null||G.ibRead!==(G.nid||0))NR.seen=seen;
 if(G.ibRead!==(G.nid||0)){G.ibRead=G.nid||0;save()}
 const L=all.filter(n=>IB.f==='all'||(IB.f==='me'?n.me:ibCat(n)===IB.f)),F=[['all','전체'],['me','내 팀'],...Object.entries(IBC).map(([k,v])=>[k,v[0]])];
 $('#app').innerHTML=`<div class="top"><h1>소식함</h1><div class="mut">제목을 누르면 기사가 펼쳐집니다 · 최근 ${IB.max}건 보관</div></div>
<div class="card nr"><div class="ibf">${F.map(([k,t])=>`<button class="${IB.f===k?'on':''}" onclick="IB.f='${k}';ibView()">${t}</button>`).join('')}</div>
${L.map((n,i)=>{const c=IBC[ibCat(n)],p=L[i-1],head=!p||p.s!==n.s||p.r!==n.r?ibHead(n):'',op=NR.open===n.id,isNew=n.id>NR.seen;
 return`${head}<article class="nrm${op?' op':''}${isNew?' new':''}" style="--c:${c[1]}"><button class="nrh" id="nr${n.id}" aria-expanded="${op}" onclick="nrToggle(${n.id})"><span class="nrc">${c[0]}</span><span class="nrt1">${E(n.txt)}</span>${isNew?'<span class="ibn">NEW</span>':''}<span class="nrv" aria-hidden="true">${op?'▴':'▾'}</span></button>
 ${op?`<div class="nrb" data-nolink>${nrArticle(n)}<button onclick="${/^(📈|📉|🏋|📊)/.test(n.txt)?"goTab('drv')":`goTab('${c[2]}','${c[3]}')`}">${/^(📈|📉|🏋|📊)/.test(n.txt)?'선수':c[4]} 화면 열기</button></div>`:''}</article>`}).join('')||'<p class="mut">아직 소식이 없습니다. 경기를 마치면 쌓이기 시작합니다.</p>'}</div>`;
 injectNav('inbox','')};
