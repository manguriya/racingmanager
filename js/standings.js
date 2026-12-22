/* ---------- 순위 그래프 (구단·드라이버 누적 점수 / 순위 추이) ----------
   기록: 경기가 끝날 때마다(record:race 사건) 모든 팀·드라이버의 시즌 누적 점수를 G.db.prog 에 한 칸씩 쌓는다.
     G.db.prog[시즌] = { t:{ 팀이름:[R1 뒤 점수, R2 뒤 점수, …] },
                         d:{ 드라이버이름:{ t:팀이름, c:색, k:팀 내 번호(0/1), p:[…] } } }
     - 배열의 n 번째 칸 = n+1 번째 경기가 끝난 직후의 누적 점수 (기록이 없는 경기는 null)
     - 최근 PROG_KEEP 시즌만 보관, 세이브 형식(cv)은 그대로 (없던 필드를 추가만 함)
     - 이 기능이 들어오기 전에 치른 경기는 기록이 없어서 그래프에 빈 칸으로 남는다
   화면: 시즌 › 순위 그래프 (viewStdGraph). 점수/순위 전환, 시즌 선택, 드라이버 범위, 범례 눌러 숨기기, 마우스 올리면 그 경기 순위표 */
const PROG_KEEP=6;

function progSnap(s,rn){
 if(!G||!G.db||!G.teams||rn<1)return;
 const P=(G.db.prog||={}),S=P[s]||(P[s]={t:{},d:{}});
 const put=(arr,v)=>{while(arr.length<rn-1)arr.push(null);arr[rn-1]=v};
 G.teams.forEach(t=>{put(S.t[t.name]||(S.t[t.name]=[]),t.pts||0);
  t.drivers.forEach((d,k)=>{const x=S.d[d.name]||(S.d[d.name]={t:t.name,c:t.color,k,p:[]});x.t=t.name;x.c=t.color;x.k=k;put(x.p,d.pts||0)})});
 const keys=Object.keys(P).map(Number).sort((a,b)=>b-a);keys.slice(PROG_KEEP).forEach(k=>delete P[k]);
}
/* 경기 기록이 끝난 직후 (이때 G.race 는 아직 방금 끝난 경기 번호 -1 → 몇 번째 경기인지는 G.race+1) */
EV.on('record:race',function progOnRace(d){progSnap(d.season,d.round)},0,'순위 그래프 기록 (progSnap)');

/* ---- 화면 상태 ---- */
let STD={s:null,mode:'pts',who:'top',hid:{},sel:{}};
const stdSeasons=()=>Object.keys((G.db&&G.db.prog)||{}).map(Number).sort((a,b)=>a-b);
function stdSet(k,v){STD[k]=v;viewSeason('gra')}
function stdSel(g,n){STD.sel[g]=n;viewSeason('gra')}
function stdHide(g,n){const h=STD.hid[g]||(STD.hid[g]={});h[n]=!h[n];viewSeason('gra')}

/* 시리즈 만들기: vals[i] = i+1 번째 경기 뒤 값, 앞에 0점(시작)을 붙여 x=0 부터 그린다 */
function stdSeries(s,kind){
 const S=(G.db.prog||{})[s];if(!S)return[];
 const mine=new Set(ME().drivers.map(d=>d.name));
 if(kind=='t'){
  return Object.entries(S.t).map(([n,p])=>{const tm=G.teams.find(t=>t.name==n);return{id:n,name:tm?tDisp(tm):n,col:(tm&&tm.color)||'#888',dash:null,me:!!(tm&&tm.me),p}});
 }
 return Object.entries(S.d).map(([n,o])=>{const tm=G.teams.find(t=>t.name==o.t);return{id:n,name:n,sub:o.t,col:o.c||'#888',dash:o.k==1?'6 4':null,me:mine.has(n)||!!(tm&&tm.me),p:o.p}});
}
const stdLast=p=>{for(let i=p.length-1;i>=0;i--)if(p[i]!=null)return p[i];return 0};

/* 순위 계산: 경기마다 점수가 높을수록 위 (동점은 같은 순위) */
function stdRanks(list,n){
 const out={};list.forEach(x=>out[x.id]=Array(n).fill(null));
 for(let i=0;i<n;i++){const v=list.map(x=>x.p[i]);
  v.forEach((a,j)=>{if(a==null)return;out[list[j].id][i]=1+v.filter(b=>b!=null&&b>a).length})}
 return out;
}

function stdChart(g,list,n,mode,all){all=all||list;
 const W=820,H=340,L=46,Rg=50,T=20,B=28,pw=W-L-Rg,ph=H-T-B;
 if(!list.length)return'<p class="mut">표시할 항목이 없어요.</p>';
 const hid=STD.hid[g]||{},vis=list.filter(x=>!hid[x.id]);
 const rk=mode=='pos'?stdRanks(all,n):null,val=(x,i)=>mode=='pos'?rk[x.id][i]:x.p[i];
 let a,b,ticks=[];
 if(mode=='pos'){a=1;b=Math.max(2,...vis.map(x=>Math.max(1,...rk[x.id].filter(v=>v!=null))));for(let v=1;v<=b;v++)ticks.push(v)}
 else{a=0;const mx=Math.max(1,...vis.flatMap(x=>x.p.filter(v=>v!=null)));const step=[5,10,20,25,50,100,200,250,500].find(s=>mx/s<=6)||1000;b=Math.ceil(mx/step)*step;for(let v=0;v<=b;v+=step)ticks.push(v)}
 const X=i=>L+i/Math.max(1,n)*pw,Y=v=>mode=='pos'?T+(v-a)/(b-a)*ph:T+ph-(v-a)/(b-a)*ph;
 let svg=`<svg class="stdsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" data-g="${g}">`;
 ticks.forEach(v=>{svg+=`<line x1="${L}" x2="${W-Rg}" y1="${Y(v)}" y2="${Y(v)}" stroke="#2a3555" stroke-width="1"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end" fill="#8a97b0" font-size="11">${mode=='pos'?v+'위':v}</text>`});
 for(let i=0;i<=n;i++)svg+=`<text x="${X(i)}" y="${H-8}" text-anchor="middle" fill="#8a97b0" font-size="11">${i?'R'+i:'시작'}</text>`;
 /* 내 팀을 맨 위에 그리도록 정렬 */
 const ends=[];
 [...vis].sort((x,y)=>x.hl-y.hl).forEach(x=>{
  const pts=[];if(mode!='pos')pts.push([0,0]);x.p.forEach((_,i)=>{const v=val(x,i);if(v!=null)pts.push([i+1,v])});
  if(!pts.length)return;
  const d=pts.map((q,k)=>(k?'L':'M')+X(q[0]).toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' '),lw=x.hl?4.5:1.5,op=x.hl?1:.35;
  if(x.hl)svg+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="${lw+4}" stroke-opacity=".22" stroke-linejoin="round" stroke-linecap="round"/>`;
  svg+=`<path d="${d}" fill="none" stroke="${x.col}" stroke-width="${lw}" stroke-opacity="${op}" ${x.dash?`stroke-dasharray="${x.dash}"`:''} stroke-linejoin="round" stroke-linecap="round"/>`;
  const e=pts[pts.length-1];svg+=`<circle cx="${X(e[0])}" cy="${Y(e[1])}" r="${x.hl?5.5:2.5}" fill="${x.col}" fill-opacity="${x.hl?1:.5}" stroke="${x.hl?'#fff':'#10151f'}" stroke-width="${x.hl?2:1}"/>`;
   ends.push({x,y:Y(e[1]),v:e[1]});
   if(x.hl)pts.forEach((q,k)=>{if(k&&k<pts.length-1)svg+=`<text x="${X(q[0])}" y="${Y(q[1])-7}" text-anchor="middle" fill="#fff" stroke="#10151f" stroke-width="3" paint-order="stroke" font-size="11" font-weight="700">${q[1]}</text>`});
 });
 ends.sort((a,b)=>a.y-b.y);let ly=-99;ends.forEach(e=>{e.y=Math.max(e.y,ly+12);ly=e.y;svg+=`<text x="${W-Rg+8}" y="${e.y+4}" fill="${e.x.hl?'#fff':e.x.col}" fill-opacity="${e.x.hl?1:.55}" font-size="${e.x.hl?15:11}" font-weight="700">${mode=='pos'?e.v+'위':e.v}</text>`});
 svg+=`<line class="stdg" x1="0" x2="0" y1="${T}" y2="${T+ph}" stroke="#f5b942" stroke-width="1" stroke-dasharray="3 3" style="display:none"/>`;
 svg+=`<rect class="stdhit" x="${L}" y="${T}" width="${pw}" height="${ph}" fill="transparent"/></svg>`;
 return svg;
}

/* 마우스를 올리면 그 경기 직후 순위표를 보여준다 */
function stdBindHover(g,list,n,mode,all){all=all||list;
 const box=document.getElementById('stdbox_'+g);if(!box)return;const svg=box.querySelector('svg'),hit=svg.querySelector('.stdhit'),gl=svg.querySelector('.stdg'),tip=document.getElementById('stdtip_'+g);
 const W=820,L=46,Rg=50,pw=W-L-Rg,hid=STD.hid[g]||{},rk=stdRanks(all,n),ids=new Set(list.map(x=>x.id));
 const move=e=>{const px=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;let i=Math.round((px-L)/pw*n);i=Math.max(0,Math.min(n,i));
  const x=L+i/Math.max(1,n)*pw;gl.setAttribute('x1',x);gl.setAttribute('x2',x);gl.style.display='';
  if(i==0){tip.innerHTML='<b>시작</b> · 모두 0점';return}
  const rows=all.filter(q=>ids.has(q.id)).map(q=>({q,v:q.p[i-1],r:rk[q.id][i-1]})).filter(o=>o.v!=null&&!hid[o.q.id]).sort((a,b)=>b.v-a.v||a.r-b.r).slice(0,10);
  tip.innerHTML=`<b>R${i} 종료 후</b> ${rows.map(o=>`<span class="stdtp${o.q.hl?' me':''}"><i style="background:${o.q.col}"></i>${o.r}위 ${E(o.q.name)} <b>${o.v}</b></span>`).join('')}`};
 hit.addEventListener('pointermove',move);hit.addEventListener('pointerdown',move);
 hit.addEventListener('pointerleave',()=>{gl.style.display='none';tip.innerHTML='<span class="mut">그래프 위에 마우스를 올리면 그 경기 직후 순위가 표시돼요</span>'});
}

function stdCard(g,title,list,n,mode,extra,all){
 const hid=STD.hid[g]||{};
 /* 강조 대상: 고른 항목, 없으면 내 팀 */
 const sel=STD.sel[g],picked=list.some(x=>x.id===sel);list.forEach(x=>x.hl=picked?x.id===sel:x.me);
 const q=v=>JSON.stringify(v).replace(/"/g,'&quot;');
 const leg=list.map((x,i)=>`<div class="stdrow${x.hl?' hl':''}${hid[x.id]?' off':''}" style="--c:${x.col}"><button onclick="stdSel('${g}',${q(x.id)})" title="눌러서 강조"><span>${i+1}</span><i></i>${g=='t'?brTeam(x.id,18):brFace(x.id,17)}<em>${E(x.name)}</em><b>${stdLast(x.p)}</b></button><button onclick="stdHide('${g}',${q(x.id)})" title="그래프에서 숨기기/보이기">${hid[x.id]?'＋':'✕'}</button></div>`).join('');
 const rk2=mode=='pos'?stdRanks(all||list,n):null,vis=list.filter(x=>!hid[x.id]),cell=(x,i)=>{const v=mode=='pos'?rk2[x.id][i]:x.p[i];return v==null?'<span class="mut">–</span>':mode=='pos'?v+'위':v},
   tbl=`<details class="rr" open><summary>📋 수치표 · 경기별 ${mode=='pos'?'순위':'누적 점수'}</summary><div class="tw"><table class="rt rt2"><tr><th>${g=='t'?'구단':'드라이버'}${Array.from({length:n},(_,i)=>`<th style="text-align:right">R${i+1}`).join('')}</tr>${vis.map(x=>`<tr class="${x.hl?'me':''}"><td style="position:sticky;left:0;background:#131b2e;box-shadow:inset 4px 0 0 ${x.col}"><b>${g=='t'?tNm(x.id,x.name):`<span class="nl" data-k="d" data-n="${tEsc(x.id)}">${E(x.name)}</span>`}</b>${x.sub?` <span class="mut" style="font-size:12px">${tNm(x.sub)}</span>`:''}${Array.from({length:n},(_,i)=>`<td style="text-align:right">${cell(x,i)}`).join('')}</tr>`).join('')}</table></div></details>`;
 return`<div class="card"><div class="top"><h3>${title}</h3>${extra||''}</div><div class="stdwrap"><div><div id="stdbox_${g}" class="stdbox">${stdChart(g,list,n,mode,all)}</div><div id="stdtip_${g}" class="stdtip"><span class="mut">그래프 위에 마우스를 올리면 그 경기 직후 순위가 표시돼요</span></div></div><div class="stdside">${leg}</div></div>${tbl}</div>`;
}

function viewStdGraph(){
 ensure();const ss=stdSeasons(),cur=G.season;
 if(STD.s==null||(STD.s!=cur&&!ss.includes(STD.s)))STD.s=cur;
 const s=STD.s,S=(G.db.prog||{})[s],doneNow=s==cur?Math.min(G.race,RACES):null;
 const n=Math.max(RACES,...(S?Object.values(S.t).map(a=>a.length):[0])),tabs=[...new Set([...ss,cur])].sort((a,b)=>a-b);
 const bar=`<div class="msub">${tabs.map(k=>`<button class="${k==s?'on':''}" onclick="stdSet('s',${k})">시즌 ${k}</button>`).join('')}<span style="flex:1"></span><button class="${STD.mode=='pts'?'on':''}" onclick="stdSet('mode','pts')">누적 점수</button><button class="${STD.mode=='pos'?'on':''}" onclick="stdSet('mode','pos')">순위 변화</button></div>`;
 let body;
 if(!S){body=`<div class="card"><p class="mut">${s==cur?'아직 이번 시즌에 기록된 경기가 없어요. 첫 레이스가 끝나면 그래프가 그려지기 시작해요.':'이 시즌은 기록이 없어요.'}</p></div>`}
 else{
  const miss=s==cur&&doneNow>0?Array.from({length:doneNow},(_,i)=>i).filter(i=>Object.values(S.t).every(a=>a[i]==null)).length:0;
  const T=stdSeries(s,'t').sort((a,b)=>stdLast(b.p)-stdLast(a.p));
  let D=stdSeries(s,'d').sort((a,b)=>stdLast(b.p)-stdLast(a.p));
  const top=new Set(D.slice(0,8).map(x=>x.id));D.forEach(x=>{if(x.me)top.add(x.id)});
  const Dshow=STD.who=='all'?D:STD.who=='mine'?D.filter(x=>x.me):D.filter(x=>top.has(x.id));
  const who=`<span class="stdwho"><button class="${STD.who=='top'?'on':''}" onclick="stdSet('who','top')">TOP 8 + 내 팀</button><button class="${STD.who=='mine'?'on':''}" onclick="stdSet('who','mine')">내 팀</button><button class="${STD.who=='all'?'on':''}" onclick="stdSet('who','all')">전체</button></span>`;
  body=(miss?`<div class="card"><p class="mut" style="margin:0">⚠ 이 기능이 들어오기 전에 치른 ${miss}경기는 기록이 없어 그래프에서 비어 있어요. 이후 경기부터 쌓여요.</p></div>`:'')
   +stdCard('t','컨스트럭터 순위 추이',T,n,STD.mode)+stdCard('d','드라이버 순위 추이',Dshow,n,STD.mode,who,D);
 }
 $('#app').innerHTML=`<div class="top"><h1>순위 그래프</h1><div class="mut">시즌 ${s} · ${s==cur?(G.race>=RACES?'시즌 종료':`R${G.race}/${RACES} 완료`):'지난 시즌'} · 실선 = 첫 번째 드라이버, 점선 = 두 번째 드라이버</div></div>`+bar+body;
 injectNav('season','gra');
 if(S){const T=stdSeries(s,'t'),D=stdSeries(s,'d'),o=[...D].sort((a,b)=>stdLast(b.p)-stdLast(a.p)),tp=new Set(o.slice(0,8).map(x=>x.id));D.forEach(x=>{if(x.me)tp.add(x.id)});
  const D2=STD.who=='all'?D:STD.who=='mine'?D.filter(x=>x.me):D.filter(x=>tp.has(x.id));
  stdBindHover('t',T,n,STD.mode);stdBindHover('d',D2,n,STD.mode,D)}
}
