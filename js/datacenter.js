/* 데이터센터: 경기 기록(G.dc.races)을 모으고 데이터 분석가(ana) 능력에 따라 리포트(G.dc.rep)를 만든다. 둘 다 세이브에 남는다. */
const DC_ST=[['pace','속도'],['cor','코너'],['brk','제동'],['tm','타이어 관리'],['con','일관성'],['ovt','추월']],DC_CAR={eng:'엔진',aero:'에어로',chs:'섀시',fw:'앞날개',cool:'냉각',bat:'배터리'};
const dcG=()=>G.dc||(G.dc={races:[],rep:[]}),dcAvg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,dcTrk=()=>CIRC[TI(G.cal[G.race%RACES])];
function dcCollect(e){if(typeof R=='undefined'||!R||!R.pl)return;const T=dcTrk(),w=G.wk||{};
 const d=R.pl.map((c,di)=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const p=h[i-1],dw=x.w-(p?p.w:x.w);let s=st[st.length-1];if(!s||s.k!=x.k||dw<0)st.push(s={k:x.k,n:0,sum:0,m:0});s.n++;if(dw>0){s.sum+=dw;s.m++}});
  return{n:c.drv.name,pos:h.length?h[h.length-1].p:0,dnf:!!c.dnf,best:c.best||0,avg:av,sd:Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))),st:st.map(s=>({k:s.k,n:s.n,r:s.m?s.sum/s.m:0})),
   su:(w.suLog||[]).filter(l=>l.di==di).map(l=>({sat:l.sat,t:l.t,su:l.su}))}});
 const g=dcG();g.races.push({s:e.season,r:e.round,id:T.id,trk:T.n||T.id,laps:T.l,kn:{...(w.kn||{})},d});if(g.races.length>60)g.races.shift()}
EV.on('race:result',dcCollect,50,'데이터센터 주행 기록 저장');
function dcAnalyze(){const g=dcG(),m=ME(),lv=stLv(m,'ana'),err=(100-lv)*.0025;let seed=G.season*97+G.race*13+g.races.length*7+lv;
 const nz=v=>{seed=(seed*9301+49297)%233280;return v*(1+(seed/233280*2-1)*err)},sec=[],add=(t,l)=>l.length&&sec.push([t,l]),rs=g.races.slice(-10),all=rs.flatMap(x=>x.d);
 const car=Object.keys(DC_CAR).filter(k=>m.rd&&typeof m.rd[k]=='number').map(k=>[DC_CAR[k],nz(m.rd[k]-dcAvg(G.teams.map(t=>t.rd[k]||0)))]).sort((a,b)=>b[1]-a[1]);
 const sg=v=>(v>=0?'+':'')+v.toFixed(1);
 if(car.length)add('차량 장단점 (전체 팀 평균 대비)',[`상대적 강점: ${car.slice(0,2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`,`상대적 약점: ${car.slice(-2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`]);
 add('드라이버 장단점',m.drivers.map(d=>{const v=DC_ST.map(([k,n])=>[n,nz(d[k]??d.pace)]).sort((a,b)=>b[1]-a[1]);return`${d.name}: 강점 ${v[0][0]} ${Math.round(v[0][1])} · 약점 ${v[5][0]} ${Math.round(v[5][1])}`}));
 if(all.length){const fin=all.filter(x=>!x.dnf&&x.pos);add('팀 성적 흐름',[`최근 ${rs.length}경기 평균 순위 ${dcAvg(fin.map(x=>x.pos)).toFixed(1)}위 · 리타이어 ${all.filter(x=>x.dnf).length}회`])}
 if(lv>=40){if(car.length)add('차량 개발 방향',[`${car[car.length-1][0]} 개선 우선. 다음 순위는 ${(car[car.length-2]||car[0])[0]}.`]);
  add('선수 육성 방향',m.drivers.map(d=>{const v=DC_ST.map(([k,n])=>[n,d[k]??d.pace]).sort((a,b)=>a[1]-b[1]);return`${d.name}: ${v[0][0]}${lv>=60?', '+v[1][0]:''} 훈련 우선`}))}
 if(lv>=50){const T=dcTrk(),here=g.races.filter(x=>x.id==T.id),src=here.length?here:rs,rate={};
  src.forEach(x=>x.d.forEach(d=>d.st.forEach(s=>{if(s.r>0&&TIRE[s.k])(rate[s.k]||(rate[s.k]=[])).push(s.r*(here.length?1:T.l/x.laps||1))})));
  const l=Object.keys(rate).map(k=>{const r=nz(dcAvg(rate[k])),n=Math.max(1,Math.floor(70/r));return`${TIRE[k].n}: 랩당 마모 ${r.toFixed(1)}% · 권장 ${n}랩 이내 · ${T.l}랩 기준 최소 ${Math.max(0,Math.ceil(T.l/n)-1)}회 교체`});
  add(`타이어 전략 — ${T.n||T.id} (${here.length?'이 트랙 기록':'다른 트랙 기록에서 추정'})`,l)}
 if(lv>=65&&all.length)add('주행 안정성',m.drivers.map(d=>{const a=all.filter(x=>x.n==d.name&&x.avg);return a.length?`${d.name}: 랩타임 편차 ${nz(dcAvg(a.map(x=>x.sd/x.avg*100))).toFixed(2)}% · 평균 ${nz(dcAvg(a.map(x=>x.pos))).toFixed(1)}위`:null}).filter(Boolean));
 if(lv>=80){const T=dcTrk();add('세팅 기록 분석',m.drivers.map(d=>{const a=g.races.filter(x=>x.id==T.id).flatMap(x=>x.d).filter(x=>x.n==d.name).flatMap(x=>x.su).sort((a,b)=>b.sat-a.sat)[0];
   return a?`${d.name}: 이 트랙 최고 만족도 세팅 — ${CS.map(c=>c[1]+' '+Math.round(a.su[c[0]])).join(', ')}`:null}).filter(Boolean))}
 g.rep.unshift({s:G.season,r:G.race+1,trk:dcTrk().n||dcTrk().id,lv,conf:Math.round(100-err*100),n:rs.length,sec});g.rep.length=Math.min(g.rep.length,12);save();viewData(0)}
function viewData(i){ensure();const g=dcG(),lv=stLv(ME(),'ana'),p=g.rep[i||0],box=(t,b)=>`<div style="border:1px solid #8884;border-radius:10px;padding:12px;margin:10px 0"><b>${t}</b>${b}</div>`,li=a=>`<ul>${a.map(x=>'<li>'+x+'</li>').join('')}</ul>`;
 $('#app').innerHTML=`<div style="max-width:900px;margin:0 auto;padding:12px"><h2>📊 데이터센터</h2><p class="mut">데이터 분석가 능력 ${lv} · 저장된 경기 ${g.races.length} · 40: 육성·개발 방향 / 50: 타이어 전략 / 65: 안정성 / 80: 세팅</p><button onclick="dcAnalyze()">🔍 새 분석 실행</button> ${g.rep.map((r,j)=>`<button class="${j==(i||0)?'on':''}" onclick="viewData(${j})">S${r.s} R${r.r}</button>`).join(' ')}
 ${p?`<p class="mut">S${p.s} R${p.r} ${p.trk} 전 분석 · 분석가 ${p.lv} · 신뢰도 ${p.conf}% · 표본 ${p.n}경기</p>`+p.sec.map(s=>box(s[0],li(s[1]))).join(''):box('분석 리포트','<p>새 분석 실행을 누르면 리포트가 저장됩니다.</p>')}
 ${box('최근 주행 · 타이어 기록',g.races.length?li(g.races.slice(-8).reverse().map(x=>`S${x.s} R${x.r} ${x.trk} — `+x.d.map(d=>`${d.n} ${d.dnf?'리타이어':d.pos+'위'} (${d.st.map(s=>(TIRE[s.k]?TIRE[s.k].n:'?')+' '+s.n+'랩').join(' → ')})`).join(' / '))):'<p>경기를 마치면 기록이 쌓입니다.</p>')}</div>`;
 injectNav('data');window.scrollTo(0,0)}
