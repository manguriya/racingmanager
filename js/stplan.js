/* ---------- 전략 플랜 A·B·C · 타이어 마모 그래프 · 피트 윈도우 (Phase 4 ③ UI) ----------
   드라이버마다 플랜 3개를 저장해 두고(A 추천 · B·C 다른 스톱 수의 대안) 하나를 골라 편집·사용한다.
   고른 플랜의 값이 G.pick[i](시작 타이어) · G.wk.sp[i](피트 목록)에 그대로 들어가므로 레이스 쪽 코드는 그대로다.
   저장: G.wk.pls[i] = {A:{p:시작타이어,s:[{l,t}]},B:…,C:…} · G.wk.pa[i] = 선택한 플랜 (처음 열 때 만들어짐 → 세이브 cv7 그대로)
   그래프: 타이어 잔량(simPlan 예측) · 랩별 날씨(아이콘+mm/h) · 피트 윈도우 = 그 피트를 옮겨도 손실이 STP.thr 초 이하인 랩 범위 */
const STP={ids:['A','B','C'],thr:.8,tip:{A:'추천',B:'대안 1 (다른 스톱 수)',C:'대안 2 (다른 스톱 수)'}};
const stCopy=p=>({p:p.p,m:p.m,s:p.s.map(x=>({...x}))});
/* 플랜 만들기: A = 추천 · B/C = 다른 플랜과 스톱 수(안 되면 타이어 조합)가 다른 것 중 가장 빠른 전략 */
const stSig=p=>p.p+'>'+p.s.map(x=>x.t).join('');
function stBest(i,ok){const n=TK().l,T=Object.keys(TIRE),sets=[[]];for(let a=2;a<n;a++){sets.push([a]);for(let b=a+2;b<n;b++)sets.push([a,b])}
  let best=null;for(const ls of sets){if(ls.length<RULES.pit.min)continue;for(let m=0;m<Math.pow(T.length,ls.length+1);m++){const tr=[];let z=m;for(let j=0;j<=ls.length;j++){tr.push(T[z%T.length]);z=Math.floor(z/T.length)}
    if(!cmpValid(tr))continue;const p={p:tr[0],s:ls.map((l,j)=>({l,t:tr[j+1]}))};if(tsOver(i,p.p,p.s).length||!ok(p))continue;const tm=simPlan(i,p.p,p.s).tm;if(!best||tm<best.tm)best={tm,p}}}
  return best&&best.p}
function stMake(i,id,others){if(id=='A'){const b=bestPlan(i,null);return b.start?{p:b.start,s:b.stops.map(x=>({...x}))}:null}
  const o=others||[],cnt=o.map(x=>x.s.length),sg=o.map(stSig);
  return stBest(i,p=>!cnt.includes(p.s.length))||stBest(i,p=>!sg.includes(stSig(p)))||null}
function stEnsure(){const w=G.wk;if(w.pls&&w.pa&&w.pls[0]&&w.pls[1])return;
  w.pa=['A','A'];w.pls=[0,1].map(i=>{const cur={p:G.pick[i],m:smOf(i),s:(w.sp[i]||[]).map(x=>({...x}))},B=stMake(i,'B',[cur])||stCopy(cur),C=stMake(i,'C',[cur,B])||stCopy(cur);return{A:cur,B,C}})}
function stSync(){const w=G.wk;if(!w||!w.pls)return;[0,1].forEach(i=>{if(w.pls[i]&&w.pa[i])w.pls[i][w.pa[i]]={p:G.pick[i],m:smOf(i),s:(w.sp[i]||[]).map(x=>({...x}))}})}
function stSelect(i,id){const w=G.wk;stSync();w.pa[i]=id;const p=w.pls[i][id];G.pick[i]=p.p;smOf(i);w.sm[i]=p.m||'norm';w.sp[i]=p.s.map(x=>({...x}));spDone()}
function stReset(i,id){const w=G.wk,p=stMake(i,id,STP.ids.filter(x=>x!=id).map(x=>x==w.pa[i]?{p:G.pick[i],m:smOf(i),s:w.sp[i]}:w.pls[i][x]));if(!p)return;w.pls[i][id]=p;if(w.pa[i]==id){G.pick[i]=p.p;smOf(i);w.sm[i]=p.m||'norm';w.sp[i]=p.s.map(x=>({...x}))}spDone()}
/* 추천 대비 손실(초) + 규정 미이행 가산 */
const stDelta=(i,p,b)=>(simPlan(i,p.p,p.s,p.m).tm-b.tm)*K+(p.s.length<RULES.pit.min?RULES.pit.s:0)+(cmpValid([p.p,...p.s.map(s=>s.t)])?0:RULES.cmp.s);
/* 피트 윈도우: 각 피트를 앞뒤로 옮겨 봐서 손실이 STP.thr 초 이하인 연속 구간 */
function stWindows(i,p){const n=TK().l,s=[...p.s].sort((a,b)=>a.l-b.l),base=simPlan(i,p.p,s,p.m).tm;
  return s.map((x,j)=>{const ok=l=>l>=2&&l<n&&!s.some((y,q)=>q!=j&&Math.abs(y.l-l)<2),
    dt=l=>(simPlan(i,p.p,s.map((y,q)=>q==j?{...y,l}:y),p.m).tm-base)*K;let lo=x.l,hi=x.l;
    while(ok(lo-1)&&dt(lo-1)<=STP.thr)lo--;while(ok(hi+1)&&dt(hi+1)<=STP.thr)hi++;return{l:x.l,lo,hi}})}
/* 스틴트 목록: [{t,a,b}] a~b 랩 (b = 피트 랩 또는 마지막 랩) */
function stStints(p){const n=TK().l,s=[...p.s].sort((a,b)=>a.l-b.l),o=[];let t=p.p,a=1;s.forEach(x=>{o.push({t,a,b:x.l});t=x.t;a=x.l+1});o.push({t,a,b:n});return o}
/* 스틴트마다 어떤 세트를 쓰게 되는지: 새 세트 먼저, 다음은 덜 닳은 쓴 세트 (tsTake 와 같은 순서). 값 = 시작 잔량 %, 없으면 null */
function stSetLife(i,list){const v=tsInv(0,i),q={};return list.map(x=>{if(!v||!TSET[x.t])return 100;
  const a=q[x.t]||(q[x.t]=[...Array(tsNew(v,x.t)).fill(100),...[...tsM(v,x.t)].sort((m,n)=>m-n).map(w=>Math.round(100-w))]);return a.length?a.shift():null})}
/* 타이머라인 막대: 컴파운드 색 구간 + 타이어 아이콘 + 랩 수 + 새 세트/쓴 세트 + 피트 랩 */
function stBar(i,p){const n=TK().l,st=stStints(p),life=stSetLife(i,st);
  return`<div class="stl">${st.map((x,j)=>{const l=life[j],tag=l==null?'없음':l>=100?'새':'쓴 '+l+'%';
    return`<div style="flex:${x.b-x.a+1};background:${TIRE[x.t].c}38;border-bottom:3px solid ${TIRE[x.t].c}" title="${TIRE[x.t].n} · 랩 ${x.a}~${x.b} (${x.b-x.a+1}랩) · ${l==null?'남은 세트 없음':l>=100?'새 세트':'쓴 세트(시작 잔량 '+l+'%)'}"><img class="tyre" src="${tyreImg(x.t)}" alt="${x.t}"><span>${x.b-x.a+1}랩</span><i class="${l==null?'no':l>=100?'new':'used'}">${tag}</i>${x.b<n?`<em>피트 ${x.b}</em>`:''}</div>`}).join('')}<div class="stf">🏁</div></div>`}
/* 타이어 잔량 + 날씨 + 피트 윈도우 그래프 (SVG) */
function stGraph(i,p){const n=TK().l,r=simPlan(i,p.p,p.s,p.m),W=560,H=128,L=24,R=6,T=28,B=13,pw=W-L-R,ph=H-T-B,X=x=>(L+pw*x/n).toFixed(1),Y=v=>(T+ph*(1-v/100)).toFixed(1),
  win=stWindows(i,p),st=stStints(p),band=(a,b,c,o)=>`<rect x="${L}" y="${Y(b)}" width="${pw}" height="${(Y(a)-Y(b)).toFixed(1)}" fill="${c}" opacity="${o}"/>`;
  let g=band(50,100,'#4cc38a',.07)+band(25,50,'#f5d142',.08)+band(0,25,'#e5604d',.13);
  [25,50,75].forEach(v=>g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2a3555" stroke-dasharray="3 3"/>`);
  [0,25,50,75,100].forEach(v=>g+=`<text x="${L-4}" y="${(+Y(v)+3).toFixed(1)}" text-anchor="end" fill="#8fa0c4" font-size="9">${v}</text>`);
  win.forEach(x=>g+=`<rect x="${X(x.lo-1)}" y="${T}" width="${(pw*(x.hi-x.lo+1)/n).toFixed(1)}" height="${ph}" fill="#20d6c9" opacity=".2"><title>피트 윈도우 랩 ${x.lo}~${x.hi} (이 범위면 손실 ${STP.thr}초 이하)</title></rect>`);
  st.forEach(x=>{const c=TIRE[x.t].c,pts=[[x.a-1,100]];for(let l=x.a;l<=x.b;l++)pts.push([l,r.rows[l-1].life]);
    const line=pts.map(q=>X(q[0])+','+Y(q[1])).join(' ');
    g+=`<polygon points="${line} ${X(x.b)},${Y(0)} ${X(x.a-1)},${Y(0)}" fill="${c}" opacity=".26"/><polyline points="${line}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`+
       `<circle cx="${(+X(x.a-1)+11).toFixed(1)}" cy="${(T+11)}" r="7.5" fill="${c}" stroke="#0b101d"/><text x="${(+X(x.a-1)+11).toFixed(1)}" y="${T+14.5}" text-anchor="middle" fill="#111" font-size="10" font-weight="700">${x.t}</text>`});
  win.forEach(x=>g+=`<line x1="${X(x.l)}" x2="${X(x.l)}" y1="${T}" y2="${T+ph}" stroke="#20d6c9" stroke-width="2"/>`);
  const step=n>24?2:1;
  for(let l=1;l<=n;l++){const cx=(+X(l-.5)).toFixed(1),row=r.rows[l-1],mm=wxMM(G.plan[l-1]||0);
    if(l%step==0||l==1){g+=`<text x="${cx}" y="${H-3}" text-anchor="middle" fill="#8fa0c4" font-size="9">${l}</text>`;
      g+=`<text x="${cx}" y="11" text-anchor="middle" font-size="10">${WXL[wxLvF(l)].ic}</text><text x="${cx}" y="23" text-anchor="middle" fill="${mm?'#7fb8ff':'#4a587d'}" font-size="9">${mm?(mm<10?mm.toFixed(1):Math.round(mm)):'·'}</text>`}
    g+=`<rect x="${X(l-1)}" y="${T}" width="${(pw/n).toFixed(1)}" height="${ph}" fill="transparent"><title>랩 ${l} · ${TIRE[row.tire].n} · ${MODE[[...p.s].sort((a,b)=>b.l-a.l).find(s=>s.l<l)?.m||(p.s.some(s=>s.l<l)?'norm':p.m||'norm')].n} · 종료 시 잔량 ${Math.round(row.life)}% · ${WXL[wxLvF(l)].n}${mm?' '+mmFmt(mm):''} · 노면 ${Math.round(wxFore(l))}°</title></rect>`}
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;max-height:150px;display:block">${g}</svg>`}
const stFmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
/* 플랜 A·B·C 목록 */
function stPlans(i,b){const w=G.wk;return STP.ids.map(id=>{const act=id==w.pa[i],p=act?{p:G.pick[i],m:smOf(i),s:w.sp[i]}:w.pls[i][id],r=simPlan(i,p.p,p.s,p.m),dl=stDelta(i,p,b),low=Math.min(...r.rows.map(x=>x.life)),
    wn=(cmpValid([p.p,...p.s.map(s=>s.t)])?'':' <span style="color:#ff9a4d" title="마른 타이어 2종 필요">⚠2종</span>')+(tsOver(i,p.p,p.s).length?' <span style="color:#ff9a4d" title="보유 세트 부족">⚠세트</span>':'')+(low<15?' <span style="color:#e5604d" title="타이어 한계 근접">⚠마모</span>':'');
    return`<div class="stp${act?' on':''}" onclick="stSelect(${i},'${id}')" title="${STP.tip[id]} 플랜"><b class="stpn">${id}</b><div class="stpb">${stBar(i,p)}</div><div class="stpi"><span><b>${p.s.length}스톱</b> <b style="color:${dl<.05?'#4cc38a':'#e5604d'}">${dl<-.05?dl.toFixed(1)+'s':dl<.05?'추천':'+'+dl.toFixed(1)+'s'}</b></span><span class="mut">최저 ${Math.round(low)}%${wn}</span></div><button title="${STP.tip[id]}으로 다시 만들기" onclick="event.stopPropagation();stReset(${i},'${id}')">↺</button></div>`}).join('')}
/* ---------- 예상 순위 ----------
   전 차량의 레이스 시간을 어림잡아(차량·드라이버 능력, 출발 순위, 내 차는 고른 전략의 손실) 변수를 섞어 600번 순위를 매긴다.
   게임 난수는 쓰지 않는다(고정 시드 → 같은 조건이면 같은 값). 리타이어·세이프티카는 넣지 않은 추정치. */
const STX={n:600,grid:.7,sd:2.2};
function stPredict(B){const g=G.grid||[],n=TK().l,rain=wx0(),ref=qRef();
  const cars=g.map((c,k)=>{const t=c.team,d=c.drv,set=c.pl?csEff(c.di):((G.wk.ais||{})[t.name+c.di]||0),
    sc=t.car*.6+drvSpd(d,'pace',rain,false)+drvSpd(d,'cor',rain,false)*.08+drvSpd(d,'brk',rain,false)*.04+set*.1-famQ(t,d)+(drvSpd(d,'tm',rain,false)-70)*.08+(rain?((d.wet??50)-50)*.06:0),
    loss=c.pl&&B[c.di]&&B[c.di].start?(stDelta(c.di,{p:G.pick[c.di],m:smOf(c.di),s:G.wk.sp[c.di]},B[c.di])):0;
    return{c,tm:n*ref*(1+(118-sc)*.0011)+k*STX.grid+loss,sd:STX.sd*(1.9-(d.con??50)/100)*Math.sqrt(n/11)*(1+rain),h:Array(g.length).fill(0)}});
  let s=(G.season*97+G.race*13+7)>>>0;const rn=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296,gauss=()=>Math.sqrt(-2*Math.log(rn()+1e-12))*Math.cos(6.2831853*rn());
  for(let j=0;j<STX.n;j++)cars.map(x=>[x,x.tm+gauss()*x.sd]).sort((a,b)=>a[1]-b[1]).forEach((q,pos)=>q[0].h[pos]++);
  cars.forEach(x=>{x.avg=x.h.reduce((a,v,p)=>a+v*(p+1),0)/STX.n;const at=r=>{let a=0;for(let p=0;p<x.h.length;p++){a+=x.h[p];if(a>=STX.n*r)return p+1}return x.h.length},top=k=>Math.round(x.h.slice(0,k).reduce((a,v)=>a+v,0)/STX.n*100);
    x.lo=at(.2);x.hi=at(.8);x.pod=top(3);x.pt=top(10)});
  [...cars].sort((a,b)=>a.avg-b.avg).forEach((x,k)=>x.pos=k+1);return cars}
/* 순위 변화 표시 (출발 대비) */
const stMove=d=>d>0?`<span style="color:#4cc38a">▲${d}</span>`:d<0?`<span style="color:#ff6b5e">▼${-d}</span>`:'<span class="mut">–</span>';
/* 주행 모드: 타이어 버튼과 헷갈리지 않게 별도 줄·별도 색으로 */
const stMd=(cur,fn)=>`<div class="stmd"><span>🏎 주행 모드</span><div>${Object.keys(MODE).map(m=>`<button class="${cur==m?'on':''}" onclick="${fn(m)}">${MODE[m].n}</button>`).join('')}</div></div>`;
/* 드라이버 카드 */
function stCard(i,gp,b,x){const w=G.wk,d=ME().drivers[i],sp=w.sp[i],p={p:G.pick[i],m:smOf(i),s:sp},r=simPlan(i,p.p,sp,p.m),dl=stDelta(i,p,b),id=w.pa[i];
  const warn=(sp.length<RULES.pit.min?` <span style="color:#ff9a4d">⚠ 의무 피트 ${RULES.pit.min}회 필요</span>`:'')+(cmpValid([p.p,...sp.map(s=>s.t)])?'':' <span style="color:#ff9a4d">⚠ 컴파운드 2종 필요</span>')+tsWarn(i,p.p,sp);
  return`<div class="card stc"><div class="sth"><b class="stn2">#${i+1} ${E(d.name)}</b><span class="mut">예상 레이스 ${stFmt(r.tm*K)} · ${dl<-.05?'추천보다 <b style="color:#4cc38a">'+dl.toFixed(1)+'s</b>':dl<.05?'<b style="color:#4cc38a">추천 전략</b>':'추천 대비 <b style="color:#e5604d">+'+dl.toFixed(1)+'s</b>'}</span></div>${warn?`<div class="stwarn">${warn}</div>`:''}
<div class="stx"><div><small>출발</small><b>P${gp}</b></div><div class="main"><small>예상 순위</small><b>${x?'P'+x.pos:'–'} ${x?stMove(gp-x.pos):''}</b></div><div><small>예상 범위</small><b>${x?'P'+x.lo+'~'+x.hi:'–'}</b></div><div><small>포디움</small><b>${x?x.pod+'%':'–'}</b></div><div><small>10위 안</small><b>${x?x.pt+'%':'–'}</b></div></div>
<div class="bdg" data-di="${i}"></div>
<div class="stgr">${stGraph(i,p)}<div class="mut stlg"><i style="background:#20d6c9"></i>피트 윈도우 · 세로선 = 피트 · 붉은 구간 = 마모 한계</div></div>
<div class="stpl">${stPlans(i,b)}</div>
<div class="stedit"><div class="cp"><span class="mut">플랜 ${id} 시작 타이어</span>${Object.keys(TIRE).map(k=>`<button class="${G.pick[i]==k?'on':''}" onclick="G.pick[${i}]='${k}';spDone()">${TIRE[k].n} <span class="mut">${tsLeft(i,k)}</span></button>`).join('')}${stMd(smOf(i),m=>`smOf(${i});G.wk.sm[${i}]='${m}';spDone()`)}</div>
${sp.map((s,k)=>`<div class="cp"><span class="mut">피트 ${k+1}</span> 랩 <button onclick="spEdit(${i},${k},'lap',-1)">−</button><b>${s.l}</b><button onclick="spEdit(${i},${k},'lap',1)">＋</button> 종료 시 → ${Object.keys(TIRE).map(t=>`<button class="${s.t==t?'on':''}" onclick="spEdit(${i},${k},'tire','${t}')">${t}</button>`).join('')}<button class="stdel" title="이 피트 삭제" onclick="spEdit(${i},${k},'del')">✕</button>${stMd(s.m||'norm',m=>`spEdit(${i},${k},'mode','${m}')`)}</div>`).join('')||`<p style="margin:4px 0;color:#e5604d">피트스톱 없음 — 의무 피트 미이행 시 +${RULES.pit.s}초</p>`}
<div class="cp"><button ${sp.length>=3?'disabled':''} onclick="spAdd(${i})">＋ 피트 추가</button><span class="mut">프리셋</span><button onclick="spPreset(${i},null)">자동 추천</button><button onclick="spPreset(${i},0)">노스톱</button><button onclick="spPreset(${i},1)">1스톱</button><button onclick="spPreset(${i},2)">2스톱</button></div></div></div>`}
