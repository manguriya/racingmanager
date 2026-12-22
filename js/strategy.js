/* UI-4 전략 화면 (참고 20): [내 플랜] 경기 중 피트 계획 편집 · 마모 예측  /  [피트·배틀·스틴트] 피트 윈도우 · 간격과 배틀 · 전 차량 스틴트(읽기 전용) */
const STG={loss:20,col:{S:'#e5484d',M:'#f5d142',H:'#d8dee9',I:'#3fbf6a',W:'#3b82f6'},timer:0,tab:'plan',h:''};
/* 실제 피트 손실(초): 인·아웃랩 − 직전 랩×2 의 중앙값. 표본이 없으면 기본 추정값 */
function stPitLoss(){const a=[];R.cars.forEach(c=>(c.pits||[]).forEach(p=>{const t=l=>{const h=c.hist.find(h=>h.l==l);return h&&h.t},x=t(p.l-1),y=t(p.l),z=t(p.l+1);
  if(x&&y&&z){const v=(y+z-2*x)*K;if(v>3&&v<60)a.push(v)}}));a.sort((m,n)=>m-n);return a.length?{s:a[a.length>>1],n:a.length}:{s:(()=>{try{const P=pitG(),T=TK();return pitEst(P.a,P.z,P.c,TL,GS,K,Number(T.km)||5,pitKmh(T),2.7,P.la,P.lz).loss}catch(e){return STG.loss}})(),n:0}}
/* 뒤차 b 가 앞차 a 를 따라가는 데 걸리는 시간(초) */
const secGap=(a,b)=>(a.d-b.d)*(b.last?b.last/TL:1/Math.max(80,b.v))*K;
function stPit(o){const L=stPitLoss();return R.pl.map(c=>{if(c.dnf||c.fin)return`<p><b>${c.code}</b> ${c.dnf?'리타이어':'완주'}</p>`;if(c.ps)return`<p><b>${c.code}</b> 피트 작업 중</p>`;
  const rest=o.filter(a=>a!==c&&!a.dnf),p=o.indexOf(c),pos=p+rest.filter((a,i)=>i>=p&&secGap(c,a)<L.s).length,f=rest[pos-1],b=rest[pos];
  return`<div class="box pw" style="border-left:3px solid ${c.team.color}"><b>${c.code}</b><span class="big">P${p+1} → P${pos+1}</span><span class="mut">앞 ${f?f.code+' +'+Math.max(0,secGap(f,c)+L.s).toFixed(1):'없음'}<br>뒤 ${b?b.code+' '+Math.max(0,secGap(c,b)-L.s).toFixed(1):'없음'}</span></div>`}).join('')+`<p class="mut">피트 손실 ${L.s.toFixed(1)}초 (${L.n?'실측 '+L.n+'회':'추정'})</p>`}
function stBattle(o){const run=o.filter(c=>!c.dnf&&!c.fin&&!c.ps);return run.slice(1).map((c,i)=>{const a=run[i],s=Math.max(0,secGap(a,c));
  const h=c.hist.slice(-2).map(x=>{const y=a.hist.find(y=>y.l==x.l);return y?(x.at-y.at)*K:null}),d=h.length==2&&h[0]!=null&&h[1]!=null?h[1]-h[0]:0;
  const col=s<1?'#e5604d':s<2?'#ff9a4d':'#5a6a90';
  return`<tr class="${c.pl?'me':''}"><td>P${o.indexOf(c)+1} <b>${c.code}</b><td style="width:55%"><span style="display:block;height:8px;width:${Math.min(100,s*20)}%;background:${col}"></span><td style="text-align:right">${s.toFixed(1)}s<td title="직전 랩 대비">${d<-.05?'<b style="color:#4cc38a" title="접근">▲</b>':d>.05?'<span class="mut" title="벌어짐">▼</span>':''}<td>${s<1?'OT권':s<2?'접전':''}</tr>`}).join('')}
function stStint(o){return o.map(c=>{let from=0;const seg=(t,to)=>{const w=Math.max(0,to-from)/LAPS*100;const r=`<i title="${TIRE[t].n} ${from+1}~${to}랩" style="width:${w}%;background:${STG.col[t]||'#888'}"></i>`;from=to;return r};
  const s=(c.pits||[]).map(p=>seg(p.a,p.l)).join('')+seg(c.tire,Math.min(LAPS,c.fin?c.endL:c.lap));
  return`<tr class="${c.pl?'me':''}"><td><b>${c.code}</b><td style="width:100%"><span style="display:flex;height:10px;background:#1c2740">${s}</span><td>${c.dnf?'DNF':c.stops+'회'}</tr>`}).join('')}
/* ---- 내 플랜: 경기 중 피트 계획 편집 ----
   내 차의 남은 피트 계획 = R.pl[i].sp ({l:피트 랩, t:갈아 끼울 타이어, done}) — race.js 가 랩마다 이 목록을 보고 피트인을 건다.
   그래서 여기서 바꾸면 바로 다음 판단부터 적용된다. 끝난 피트(done)와 지난 랩은 건드리지 않고, 피트 랩은 '현재 랩+1 ~ 마지막 랩-1' 에서만 고른다. */
const slCur=c=>c.d<0?1:Math.floor(c.d/TL)+1;
const slLeft=c=>(c.sp||[]).filter(s=>!s.done);
const slCmp=(c,tires)=>cmpValid([...cmpUsed(c),...tires]);
function slFree(c,l,skip){return l>=slCur(c)+1&&l<=LAPS-1&&!(c.sp||[]).some((y,q)=>q!=skip&&Math.abs(y.l-l)<2)}
/* 새 피트에 기본으로 넣을 타이어: 비가 오면 인터·웨트, 아니면 컴파운드 규정을 채우는 것 */
function slTire(c,extra){const w=wetTyre(R.rain);if(w)return w;const have=[...slLeft(c).map(s=>s.t),...(extra||[])];
 return['M','H','S'].find(t=>slCmp(c,[...have,t])&&(!c.ts||c.ts[t].h>0))||['M','H','S'].find(t=>slCmp(c,[...have,t]))||'M'}
function slEdit(i,k,op,v){const c=R.pl[i];if(!c||c.dnf||c.fin)return;const s=c.sp[k];if(!s||s.done)return;
 slSnap(c);if(op=='lap'){const l=s.l+v;if(slFree(c,l,k))s.l=l}else if(op=='tire')s.t=v;else if(op=='mode')s.m=v;else if(op=='del')c.sp.splice(k,1);
 c.sp.sort((a,b)=>a.l-b.l);stDraw(true)}
function slAdd(i){const c=R.pl[i];if(!c||c.dnf||c.fin||slLeft(c).length>=3)return;slSnap(c);const lo=slCur(c)+1,hi=LAPS-1,mid=Math.round((lo+hi)/2);
 for(let d=0;d<=hi-lo;d++)for(const l of[mid+d,mid-d])if(l>=lo&&l<=hi&&slFree(c,l)){c.sp.push({l,t:slTire(c),m:c.mode,done:false});c.sp.sort((a,b)=>a.l-b.l);stDraw(true);return}}
function slPreset(i,n){const c=R.pl[i];if(!c||c.dnf||c.fin)return;slSnap(c);c.sp=c.sp.filter(s=>s.done);const lo=slCur(c)+1,hi=LAPS-1;
 if(hi>=lo)for(let j=1;j<=n;j++){const l=Math.round(lo+(hi-lo+1)*j/(n+1)-.5);if(slFree(c,l))c.sp.push({l,t:slTire(c),m:c.mode,done:false})}
 c.sp.sort((a,b)=>a.l-b.l);stDraw(true)}
function stTab(t){STG.tab=t;STG.h='';stDraw(true)}
/* 마모 예측 그래프: 잔량(%). 흰 선 = 지금까지 실제, 파란 선 = 현재 전략 예상, 회색 점선 = 처음 전략(수정했을 때만).
   첫 랩 기록이 없으면 전략 화면과 같은 랩당 마모 추정(wplB)으로 그려 항상 보이게 한다 */
function slPts(c,list){const fc=tireForecast({...c,sp:list});/* 피트 직후엔 기록상 마모가 0 이라 예측선이 평평해지므로 추정식을 쓴다 */
 let pts=fc&&fc.pts.length>1&&fc.pts[0][1]-fc.pts[1][1]>.5?fc.pts:null;
 if(!pts){const last=c.hist[c.hist.length-1],l0=last?last.l:1;let t=c.tire,md=c.mode,w=last?last.w:c.wear||0;pts=[[l0,Math.max(0,100-w)]];const q=list.filter(s=>!s.done&&s.l>=l0).sort((a,b)=>a.l-b.l);let j=0;
  for(let l=l0+1;l<=LAPS;l++){if(q[j]&&q[j].l<l){md=q[j].m||md;t=q[j++].t;w=0}w=Math.min(100,w+wplB(c.drv,c.team,t,t=='W'?.9:t=='I'?.4:0,wxForeAvg())*mdOf({drv:c.drv,mode:md}).w);pts.push([l,100-w])}}
 /* 피트 랩에서는 수직으로 올라가게 */
 const out=[];pts.forEach((p,i)=>{if(i&&p[1]>pts[i-1][1])out.push([pts[i-1][0],100]);out.push(p)});return out}
const slKey=L=>L.map(s=>s.l+s.t+(s.m||'')).join();
const slSnap=c=>{if(!c.sp0)c.sp0=slLeft(c).map(s=>({...s}))};
function slGraph(c){const W=330,H=96,x=l=>6+(l-1)/Math.max(1,LAPS-1)*(W-12),y=v=>4+(100-v)/100*(H-18);
 const line=(pts,col,w,dash='')=>`<polyline fill="none" stroke="${col}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''} points="${pts.map(p=>x(p[0]).toFixed(1)+','+y(Math.max(0,p[1])).toFixed(1)).join(' ')}"/>`;
 const cur=slLeft(c),base=c.sp0&&c.sp0.filter(s=>s.l>=slCur(c)),changed=!!base&&slKey(base)!=slKey(cur);
 let g=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;background:#0d1426;display:block"><line x1="6" x2="${W-6}" y1="${y(PRD.limit)}" y2="${y(PRD.limit)}" stroke="#e5484d" stroke-dasharray="3 3" opacity=".6"/>`;
 for(let l=1;l<=LAPS;l+=Math.ceil(LAPS/12))g+=`<text x="${x(l)}" y="${H-3}" font-size="9" fill="#8a9ac0" text-anchor="middle">${l}</text>`;
 cur.forEach(s=>{g+=`<line x1="${x(s.l)}" x2="${x(s.l)}" y1="4" y2="${H-14}" stroke="${STG.col[s.t]||'#888'}" stroke-width="2" opacity=".7"/>`});
 if(c.hist.length){const past=[[1,100]];c.hist.forEach((h,i)=>{if(i&&h.w<c.hist[i-1].w)past.push([c.hist[i-1].l,100]);past.push([h.l,100-h.w])});g+=line(past,'#fff',2)}
 if(changed)g+=line(slPts(c,base),'#9aa6bd',1.5,'5 3');
 g+=line(slPts(c,cur),'#7fb4ff',2.5);
 return g+`</svg><small class="mut">흰 선 실제 · <b style="color:#7fb4ff">파란 선 ${changed?'수정한':'현재'} 전략 예상</b>${changed?' · 회색 점선 처음 전략':''}</small>`}
const slBtn='style="padding:2px 7px"';
/* 타이어 세트: 장착 중(잔량·마모) + 남은 세트 한 칸씩. 숫자 = 잔량 % */
function slSets(c,life){if(!c.ts)return'';
 const chip=(k,l,on)=>`<span class="ty ${l>=100?'new':l>=85?'ok':l>=65?'mid':'low'}${on?' on':''}" style="--l:${l}%;--c:${TIRE[k].c}" title="${TIRE[k].n} ${on?'장착 중':l>=100?'새 세트':'쓴 세트'} · 잔량 ${l}% · 마모 ${100-l}%"><b>${l}</b></span>`;
 const now=life==null?Math.max(0,Math.round(100-(c.wear||0))):Math.max(0,life);
 const rows=Object.keys(TIRE).map(k=>{const s=c.ts[k],L=s&&s.h>0?[...Array(s.n).fill(100),...[...Array(s.h-s.n)].map((_,j)=>Math.round(100-((s.m||[])[j]??TSC.usedW)))]:[];
  return`<div class="slset"><span><img class="tyre" src="${tyreImg(k)}" alt="${k}"><b>${L.length}</b></span><div class="tys">${c.tire==k?chip(k,now,1):''}${L.map(l=>chip(k,l)).join('')||(c.tire==k?'':'<span class="ty none">없음</span>')}</div></div>`}).join('');
 return`<div style="margin:4px 0"><small class="mut">타이어 세트 · 흰 테두리 = 장착 중(마모 ${100-now}%) · 왼쪽 숫자 = 남은 수</small>${rows}</div>`}
function slRow(i,c){if(c.dnf||c.fin)return`<div class="box"><b>${c.code}</b> ${c.dnf?'리타이어':'완주'}</div>`;
 const fc=typeof tireForecast=='function'?tireForecast(c):null,life=fc?Math.round(fc.pts[0][1]):null,cur=slCur(c),left=slLeft(c);
 const rows=left.map(s=>{const k=c.sp.indexOf(s),tb=['S','M','H','I','W'].map(t=>`<button ${slBtn} title="${TIRE[t].n}" onclick="slEdit(${i},${k},'tire','${t}')" style="padding:2px 7px;${s.t==t?'outline:2px solid #fff;':''}background:${STG.col[t]};color:#111;font-weight:700">${t}</button>`).join('');
  return`<tr><td>랩 <b>${s.l}</b><td><button ${slBtn} onclick="slEdit(${i},${k},'lap',-1)">◀</button><button ${slBtn} onclick="slEdit(${i},${k},'lap',1)">▶</button><td>${tb}<td><select onchange="slEdit(${i},${k},'mode',this.value)" title="교체 후 주행">${Object.keys(MODE).map(m=>`<option value="${m}" ${(s.m||c.mode)==m?'selected':''}>${MODE[m].n}</option>`).join('')}</select><td><button ${slBtn} onclick="slEdit(${i},${k},'del')" title="삭제">✕</button></tr>`}).join('');
 const bad=slCmp(c,left.map(s=>s.t))?'':'<p style="color:#ff9a4d;margin:4px 0">⚠ 컴파운드 규정: 마른 타이어 2종 이상 필요</p>',need=c.stops<RULES.pit.min&&!left.length?'<p style="color:#ff9a4d;margin:4px 0">⚠ 의무 피트스톱 필요</p>':'';
 const sets=slSets(c,life);
 return`<div class="box" style="border-left:3px solid ${c.team.color};margin-bottom:8px"><div class="cp"><b>${c.code}</b><span>랩 ${cur}/${LAPS}</span><span><i style="display:inline-block;width:10px;height:10px;background:${STG.col[c.tire]}"></i> ${TIRE[c.tire].n} ${life==null?'':'잔량 '+life+'%'}</span><span class="mut">${fc&&fc.lim?'한계 예상 랩 '+fc.lim:''}</span></div>
 <div class="cp"><small class="mut">지금 주행</small>${Object.keys(MODE).map(m=>`<button ${slBtn} class="${c.mode==m?'on':''}" onclick="pwCmd(${i},'mode','${m}');stDraw(true)">${MODE[m].n}</button>`).join('')}</div>
 ${slGraph(c)}${sets}
 <table class="rt" style="width:100%">${rows||'<tr><td class="mut">남은 계획 피트 없음</tr>'}</table>${bad}${need}
 <div class="cp" style="margin-top:4px"><button ${slBtn} onclick="slAdd(${i})" ${left.length>=3||cur+1>LAPS-1?'disabled':''}>＋ 피트 추가</button>${[0,1,2].map(n=>`<button ${slBtn} onclick="slPreset(${i},${n})">${n}스톱</button>`).join('')}</div></div>`}
function stPlan(){return R.pl.map((c,i)=>slRow(i,c)).join('')+'<p class="mut">변경은 바로 적용돼요. 피트 랩은 현재 랩 다음부터 마지막 랩 전까지, 피트 사이는 2랩 이상 띄워야 해요.</p>'}
function stDraw(force){const el=$('#stg');if(!el)return;if(!$('#stgb')){stClose();return}const o=order(),box=(t,h)=>`<div style="width:100%"><h3>${t}</h3>${h}</div>`;
  const tb=$('#stgtab');if(tb)tb.innerHTML=[['plan','내 플랜'],['view','피트·배틀·스틴트']].map(([k,n])=>`<button class="${STG.tab==k?'on':''}" onclick="stTab('${k}')">${n}</button>`).join('');
  const h=STG.tab=='plan'?stPlan():box('지금 피트인하면',stPit(o))+box('간격 · 배틀',`<table class="rt" style="width:100%">${stBattle(o)}</table>`)+box('타이어 스틴트',`<table class="rt" style="width:100%">${stStint(o)}</table>`);
  /* 같은 내용이면 다시 그리지 않아 버튼을 누르는 중에 깜빡이지 않는다 */
  if(!force&&h===STG.h)return;STG.h=h;$('#stgc').innerHTML=h}
function stClose(){clearInterval(STG.timer);const el=$('#stg');if(el)el.remove()}
function stToggle(){if($('#stg'))return stClose();if(typeof cdClose=='function')cdClose();const el=document.createElement('div');el.id='stg';
  el.style.cssText='position:fixed;left:3%;right:3%;top:56px;max-height:75vh;overflow:auto;background:#131b2ef5;border:1px solid #2a3555;padding:12px;z-index:50';
  el.innerHTML='<div class="dkh"><b>🧭 전략</b><span style="flex:1"></span><button onclick="stClose()">✕</button></div><div class="dkb" id="stgtab"></div><div id="stgc" style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start"></div>';
  document.body.appendChild(el);STG.h='';stDraw(true);STG.timer=setInterval(stDraw,500)}
