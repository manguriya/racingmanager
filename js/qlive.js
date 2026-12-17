/* ---------- 예선 관전 · 라이브 타이밍 (Phase 4 ②) ----------
   결과는 qRun()(weekend.js)이 먼저 정해 저장하고, 여기서는 그 기록을 재생만 한다.
   → 재생 중에 본부로 나가거나 새로고침해도 결과는 바뀌지 않는다. 세이브 변경 없음. */
const QLC={rate:10,tick:100,spread:1.2,sec:[.31,.37,.32],errW:.03};/* rate: 1배속에서 실제 1초 = 세션 몇 초 */
let QL=null;
/* 같은 입력이면 같은 값 (화면 연출 전용 난수) */
const qlRnd=(...a)=>{let h=2166136261;for(const c of a.join('|'))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>15),2246822507);return((h^(h>>>13))>>>0)/4294967296};
/* 랩타임을 3개 섹터로 나눔. 합은 항상 원래 기록과 같다. 실수한 랩은 한 섹터가 느려짐 */
function qlSplit(x,s){const w=QLC.sec.map((v,i)=>v*(1+(qlRnd(G.season,G.race,x.ti,x.di,s,i)-.5)*.012));
 if(x.er[s])w[Math.floor(qlRnd(G.race,x.ti,x.di,s,'e')*3)]+=QLC.errW;
 const sum=w[0]+w[1]+w[2],a=x.t[s]*w[0]/sum,b=x.t[s]*w[1]/sum;return[a,b,x.t[s]-a-b]}
function qlStop(){if(QL&&QL.id)clearInterval(QL.id);if(QL)QL.id=0}
function qlWatch(){const q=G.wk.q,s=q.seg;if(s>2)return;qlStop();qRun();save();
 const part=q.e.filter(x=>x.t[s]!=null),base=Math.min(...part.map(x=>x.t[s]));
 const order=part.map(x=>[qlRnd(G.season,G.race,s,x.ti,x.di,'o'),x]).sort((a,b)=>a[0]-b[0]);
 const cars=order.map(([,x],i)=>({x,start:i/Math.max(1,order.length-1)*base*QLC.spread,sp:qlSplit(x,s),prev:s>0?qlSplit(x,s-1):null}));
 QL={s,cars,t:0,speed:QL?QL.speed:1,cut:s<2?qCut()[s]:0,end:Math.max(...cars.map(c=>c.start+c.x.t[s])),id:0,last:performance.now()};
 qlView();QL.id=setInterval(qlTick,QLC.tick)}
function qlTick(){if(!document.getElementById('qlv')){qlStop();return}/* 다른 화면으로 나감 */
 const now=performance.now();QL.t=Math.min(QL.end,QL.t+(now-QL.last)/1000*QLC.rate*QL.speed);QL.last=now;qlDraw();if(QL.t>=QL.end)qlStop()}
function qlSpeed(v){QL.speed=v;qlDraw()}
function qlSkip(){QL.t=QL.end;qlStop();qlDraw()}
function qlExit(){qlStop();qView()}
/* 지금 시각의 상태: 끝난 섹터 수, 주행 거리 비율 */
function qlState(c){const e=QL.t-c.start,tot=c.x.t[QL.s];if(e<0)return{st:0,n:0,f:0,e:0};if(e>=tot)return{st:2,n:3,f:1,e:tot};
 let acc=0,f=0,n=0;for(let i=0;i<3;i++){if(e>=acc+c.sp[i]){acc+=c.sp[i];f+=QLC.sec[i];n++}else{f+=QLC.sec[i]*(e-acc)/c.sp[i];break}}return{st:1,n,f,e}}
function qlView(){const n=TR.length,pts=TR.map(p=>p[0].toFixed(0)+','+p[1].toFixed(0)).join(' '),p0=pos(0),m=140*GS;
 $('#app').innerHTML=`<div id="qlv">${wkHead('예선 관전 · Q'+(QL.s+1))}
 <div class="card"><div class="cp"><b id="qlst"></b><span class="bar" style="width:160px"><i id="qlpg" style="background:#f5b942"></i></span><span id="qlbt" class="cp" style="margin:0"></span></div><div id="qlmsg" class="mut"></div></div>
 <div class="row"><div class="card" style="flex:2;min-width:340px;overflow-x:auto"><h3>라이브 타이밍</h3><div id="qltb"></div><p class="mut" style="font-size:12px">섹터 색: <b style="color:#c77dff">보라</b> 현재 최고 · <b style="color:#4cc38a">초록</b> 직전 세션의 자기 기록보다 빠름 · <b style="color:#f5c542">노랑</b> 그 밖</p></div>
 <div class="card" style="flex:1;min-width:260px"><h3>코스</h3><svg viewBox="${BB.x-m} ${BB.y-m} ${BB.w+m*2} ${BB.h+m*2}" style="width:100%;max-height:420px"><polygon points="${pts}" fill="none" stroke="#6b7794" stroke-width="${44*GS}" stroke-linejoin="round"/><circle cx="${p0[0]}" cy="${p0[1]}" r="${26*GS}" fill="none" stroke="#fff" stroke-width="${12*GS}"/>${QL.cars.map((c,i)=>{const t=G.teams[c.x.ti];return`<circle id="qld${i}" r="${(t.me?52:34)*GS}" fill="${t.color}" stroke="${t.me?'#fff':'#111'}" stroke-width="${(t.me?16:8)*GS}" display="none"/>`}).join('')}</svg></div></div></div>`;
 qlDraw()}
function qlDraw(){if(!document.getElementById('qlv'))return;const s=QL.s,done=QL.t>=QL.end,rows=QL.cars.map((c,i)=>({c,i,...qlState(c)}));
 const best=[0,1,2].map(k=>Math.min(Infinity,...rows.filter(r=>r.n>k).map(r=>r.c.sp[k])));
 rows.sort((a,b)=>(b.st==2)-(a.st==2)||(a.st==2?a.c.x.t[s]-b.c.x.t[s]:b.st-a.st||a.c.start-b.c.start));
 const fin=rows.filter(r=>r.st==2),lead=fin.length?fin[0].c.x.t[s]:0,safe=rows.length-QL.cut;
 $('#qltb').innerHTML=`<table><tr><th>#<th>드라이버<th>팀<th>S1<th>S2<th>S3<th>기록<th>격차<th></tr>${rows.map((r,i)=>{const{t,d}=entTag(r.c.x),tm=r.c.x.t[s];
  const sec=k=>{if(r.n<=k)return'<td class="mut">–';const v=r.c.sp[k],col=v<=best[k]?'#c77dff':r.c.prev&&v<r.c.prev[k]?'#4cc38a':'#f5c542';return`<td style="color:${col}">${v.toFixed(3)}`};
  const out=QL.cut&&r.st==2&&i>=safe;
  return`<tr class="${t.me?'me':''}" style="${QL.cut&&i==safe?'border-top:2px dashed #e5604d':''}"><td>${r.st==2?i+1:''}<td>${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}${sec(0)}${sec(1)}${sec(2)}<td>${r.st==2?FQ(tm):r.st==1?'<span class="mut">'+FQ(r.e)+'</span>':'<span class="mut">대기</span>'}<td>${r.st==2&&i?'+'+(tm-lead).toFixed(3):''}<td style="color:#e5604d">${r.st==2&&r.c.x.er[s]?'⚠ 실수 ':''}${r.st==2&&r.c.x.tl&&r.c.x.tl[s]?'⛔ 랩 삭제 ':''}${out?(done?'탈락':'탈락권'):''}</tr>`}).join('')}</table>`;
 for(const r of rows){const el=document.getElementById('qld'+r.i);if(r.st!=1){el.setAttribute('display','none');continue}const p=pos(r.f*TL);el.removeAttribute('display');el.setAttribute('cx',p[0]);el.setAttribute('cy',p[1])}
 $('#qlst').textContent=done?`Q${s+1} 종료`:`Q${s+1} 진행 중 · 기록 ${fin.length}/${rows.length}`;
 $('#qlpg').style.width=(QL.t/QL.end*100)+'%';
 $('#qlmsg').textContent=fin.length?`${done&&s==2?'폴 포지션':'현재 1위'}: ${entTag(fin[0].c.x).d.name} ${FQ(lead)}`:'첫 기록을 기다리는 중';
 /* 버튼은 상태가 바뀔 때만 다시 그림 (매번 그리면 클릭이 씹힘) */
 const key=done+'|'+QL.speed,bt=$('#qlbt');if(bt.dataset.k!==key){bt.dataset.k=key;bt.innerHTML=done?`<button class="big" onclick="qlExit()">결과 확인 →</button>`:[1,2,4].map(v=>`<button class="${QL.speed==v?'on':''}" onclick="qlSpeed(${v})">×${v}</button>`).join('')+` <button onclick="qlSkip()">끝까지 건너뛰기</button>`}}
