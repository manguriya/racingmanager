/* ---------- UI-6 상단 상태 바 (G) — 왼쪽 메뉴 맨 위에 붙는 읽기 전용 카드 ----------
   시즌 진행 · 다음 경기 · 자금 변화 · 알림 배지(부품 · 엔진 · 스폰서 · 적자).
   세이브·경제·밸런스에 영향 없음(읽기만 함). 이 파일을 index.html 에서 빼면 이전 모양으로 돌아간다.
   배지 기준은 SBC 한 곳. 자료: 부품 me.parts(PRT.slow/fail) · 엔진 me.engN(ENGLIM.n) · 스폰서 G.sp[].miss(SPC.cut) · 적자 G.debt · 자금 G.fin.races */
const SBC={partWarn:()=>PRT.slow,partBad:()=>PRT.fail,spMiss:2};
const sbNum=v=>(v>0?'+':v<0?'−':'')+Math.abs(Math.round(v)).toLocaleString();
function sbBadges(m){const b=[];
 /* [표시, 설명, 색(ok/warn/bad), 이동 탭, 하위 탭] */
 try{const ps=[0,1].flatMap(i=>Object.values((m.parts&&m.parts[i])||{})).filter(v=>typeof v=='number'),lo=ps.filter(v=>v<SBC.partWarn()).length;
  if(lo)b.push([`🔧 부품 ${lo}`,`내구도 ${SBC.partWarn()} 미만 부품 ${lo}개`+(ps.some(v=>v<SBC.partBad())?' (고장 위험 포함)':''),ps.some(v=>v<SBC.partBad())?'bad':'warn','car','parts'])}catch(e){}
 try{const mx=Math.max(0,...(m.engN||[]));if(mx>=ENGLIM.n)b.push([`⚙️ 엔진 ${mx}/${ENGLIM.n}`,mx>ENGLIM.n?'엔진 사용 한도 초과 — 다음 경기 그리드 후퇴':'엔진 사용 한도에 도달 — 새 엔진을 쓰면 그리드 후퇴',mx>ENGLIM.n?'bad':'warn','car','parts'])}catch(e){}
 try{const sp=(G.sp||[]).filter(c=>c.miss>=SBC.spMiss);if(sp.length){const w=Math.max(...sp.map(c=>c.miss));b.push([`💼 미달 ${w}/${SPC.cut}`,`스폰서 경기 목표 미달 누적 ${w}회 — ${SPC.cut}회 연속이면 계약 해지`,w>=SPC.cut-1?'bad':'warn','spon','ct'])}}catch(e){}
 try{if(G.debt>0||m.money<0)b.push([`⚠️ 적자${G.debt?' '+G.debt:''}`,G.debt?`적자 ${G.debt}경기 연속${debtMax()<99?` — ${debtMax()}경기 연속이면 팀 해체`:''}`:'자금이 마이너스예요','bad','spon','fin'])}catch(e){}
 return b}
function sbHTML(){try{ensure();const m=ME(),end=G.race>=RACES,T=end?null:trk(G.cal[G.race%RACES]),f=G.fin&&G.fin.s==G.season?G.fin:null,last=f&&f.races&&f.races.length?f.races[f.races.length-1]:null,
  bd=sbBadges(m),pc=Math.min(100,Math.round(Math.min(G.race,RACES)/RACES*100)),
  ch=(t,v)=>`<span class="sb-d ${v>0?'up':v<0?'dn':''}" title="${t}">${v>0?'▲':v<0?'▼':'■'} ${sbNum(v)}</span>`;
 return`<div class="sbar"><div class="sb-r"><b>시즌 ${G.season}</b><span class="mut">${end?'12월 · 시즌 종료':`${nowTx()} · R${G.race+1} / ${RACES}`}</span></div><div class="sb-bar" title="시즌 진행 ${pc}%"><i style="width:${pc}%"></i></div>
 ${T?`<div class="sb-nx" onclick="goTab('sched')" title="${E(T.n)} · ${T.km}km × ${T.l}랩 · 코너 ${T.t} — 눌러서 일정 보기"><span class="mut">다음 경기</span><b>🏁 ${E(T.n)}</b><span class="mut">${T.km}km · ${T.l}랩${T.st?' · 시가지':''}</span></div>`:`<div class="sb-nx" onclick="goTab('season')"><span class="mut">시즌 결산을 확인하세요</span></div>`}
 <div class="sb-r"><span>💰 <b>${Math.round(m.money).toLocaleString()}</b></span><span class="sb-ch">${last?ch('직전 경기 손익',last.sum):''}${f?ch('이번 시즌 누계 손익',m.money-f.start):''}</span></div>
 <div class="sb-bd">${bd.length?bd.map(([t,d,c,tab,sub])=>`<span class="sb-b ${c}" title="${E(d)}" onclick="goTab('${tab}','${sub}')">${t}</span>`).join(''):'<span class="sb-b ok" title="부품·엔진·스폰서·자금 모두 이상 없음">✔ 이상 없음</span>'}</div></div>`}catch(e){return''}}
