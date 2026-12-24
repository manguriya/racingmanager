/* 데이터센터: 경기 기록(G.dc.races)을 모으고 데이터 분석가(ana) 능력에 따라 리포트(G.dc.rep)를 만든다. 둘 다 세이브에 남는다. */
const DC_ST=[['pace','속도'],['cor','코너'],['brk','제동'],['tm','타이어 관리'],['con','일관성'],['ovt','추월']],DC_CAR={eng:'엔진',aero:'에어로',chs:'섀시',fw:'앞날개',cool:'냉각',bat:'배터리'};
const dcG=()=>{const g=G.dc||(G.dc={races:[],rep:[]});g.races.forEach(dcFix);return g},dcAvg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,dcTrk=()=>CIRC[TI(G.cal[G.race%RACES])];
/* 팀 번호 없이 저장된 옛 기록: 우리 선수는 우리 팀, 나머지는 현재 소속으로 복구 */
function dcFix(r){(r.all||[]).forEach(c=>{if(c.t>=0&&c.t!=null)return;const i=r.d.some(d=>d.n==c.n)?G.teams.indexOf(ME()):G.teams.findIndex(t=>t.drivers.some(d=>d.name==c.n));if(i>=0)c.t=i})}
function dcCollect(e){if(typeof R=='undefined'||!R||!R.pl)return;const T=dcTrk(),w=G.wk||{};
 const d=R.pl.map((c,di)=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const p=h[i-1],dw=x.w-(p?p.w:x.w);let s=st[st.length-1];if(!s||s.k!=x.k||dw<0)st.push(s={k:x.k,n:0,sum:0,m:0});s.n++;if(dw>0){s.sum+=dw;s.m++}});
  return{n:c.drv.name,laps:h.map(x=>[x.l,+x.t.toFixed(3),+x.w.toFixed(1),x.k,x.p,+(x.g||0).toFixed(2)]),q:((w.q&&w.q.res)||[]).filter(x=>x.ti==0&&x.di==di).map(x=>x.t)[0]||0,pos:h.length?h[h.length-1].p:0,dnf:!!c.dnf,best:c.best||0,avg:av,sd:Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))),st:st.map(s=>({k:s.k,n:s.n,r:s.m?s.sum/s.m:0})),
   su:(w.suLog||[]).filter(l=>l.di==di).map(l=>({sat:l.sat,t:l.t,su:l.su}))}});
 const Q=(w.q&&w.q.res)||[];
 const all=(R.cars||[]).map(c=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const q=h[i-1],dw=x.w-(q?q.w:x.w);let z=st[st.length-1];if(!z||z[0]!=x.k||dw<0)st.push(z=[x.k,0,0,0]);z[1]++;if(dw>0){z[2]+=dw;z[3]++}});
  const ti=G.teams.indexOf(c.team);return{t:ti,n:c.drv.name,p:h.length?h[h.length-1].p:0,q:Q.findIndex(x=>x.ti==ti&&x.di==c.di)+1,x:c.dnf?1:0,b:+(c.best||0).toFixed(3),a:+av.toFixed(3),sd:+Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))).toFixed(3),st:st.map(z=>[z[0],z[1],z[3]?+(z[2]/z[3]).toFixed(2):0])}});
 const g=dcG();g.races.push({all,s:e.season,r:e.round,id:T.id,trk:T.n||T.id,laps:T.l,kn:{...(w.kn||{})},rd:{...(ME().rd||{})},d});if(g.races.length>60)g.races.shift();g.races.slice(0,-20).forEach(x=>x.d.forEach(z=>delete z.laps))}
EV.on('race:result',dcCollect,50,'데이터센터 주행 기록 저장');
function dcAnalyze(){const g=dcG(),m=ME(),lv=stLv(m,'ana'),err=(100-lv)*.0025;let seed=G.season*97+G.race*13+g.races.length*7+lv;
 const nz=v=>{seed=(seed*9301+49297)%233280;return v*(1+(seed/233280*2-1)*err)},sec=[],add=(t,l)=>l.length&&sec.push([t,l]),rs=g.races.slice(-10),all=rs.flatMap(x=>x.d);
 const car=Object.keys(DC_CAR).filter(k=>m.rd&&typeof m.rd[k]=='number').map(k=>[DC_CAR[k],nz(m.rd[k]-dcAvg(G.teams.map(t=>t.rd[k]||0)))]).sort((a,b)=>b[1]-a[1]);
 const sg=v=>(v>=0?'+':'')+v.toFixed(1);
 if(car.length)add('차량 장단점 (전체 팀 평균 대비)',[`상대적 강점: ${car.slice(0,2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`,`상대적 약점: ${car.slice(-2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`]);
 if(lv>=40){if(car.length)add('차량 개발 방향',[`${car[car.length-1][0]} 개선 우선. 다음 순위는 ${(car[car.length-2]||car[0])[0]}.`]);
  add('선수 육성 방향',m.drivers.map(d=>{const v=DC_ST.map(([k,n])=>[n,d[k]??d.pace]).sort((a,b)=>a[1]-b[1]);return`${d.name}: ${v[0][0]}${lv>=60?', '+v[1][0]:''} 훈련 우선`}))}
 if(lv>=50){const T=dcTrk(),here=g.races.filter(x=>x.id==T.id),src=here.length?here:rs,rate={};
  src.forEach(x=>x.d.forEach(d=>d.st.forEach(s=>{if(s.r>0&&TIRE[s.k])(rate[s.k]||(rate[s.k]=[])).push(s.r*(here.length?1:T.l/x.laps||1))})));
  const l=Object.keys(rate).map(k=>{const r=nz(dcAvg(rate[k])),n=Math.max(1,Math.floor(70/r));return`${TIRE[k].n}: 랩당 마모 ${r.toFixed(1)}% · 권장 ${n}랩 이내 · ${T.l}랩 기준 최소 ${Math.max(0,Math.ceil(T.l/n)-1)}회 교체`});
  add(`타이어 전략 — ${T.n||T.id} (${here.length?'이 트랙 기록':'다른 트랙 기록에서 추정'})`,l)}
 if(lv>=80){const T=dcTrk();add('세팅 기록 분석',m.drivers.map(d=>{const a=g.races.filter(x=>x.id==T.id).flatMap(x=>x.d).filter(x=>x.n==d.name).flatMap(x=>x.su).sort((a,b)=>b.sat-a.sat)[0];
   return a?`${d.name}: 이 트랙 최고 만족도 세팅 — ${CS.map(c=>c[1]+' '+Math.round(a.su[c[0]])).join(', ')}`:null}).filter(Boolean))}
 g.rep.unshift({s:G.season,r:G.race+1,trk:dcTrk().n||dcTrk().id,lv,conf:Math.round(100-err*100),n:rs.length,sec});g.rep[0].key=dcKey();g.rep.length=1;save()}
const dcKey=()=>{const a=dcG().races,l=a[a.length-1]||{};return[a.length,l.s,l.r,G.race,stLv(ME(),'ana')].join()};
const DC={tab:'ov',ri:0,sn:'all',sort:'pos',open:{}},DC_C=['#ff6b5e','#4c9bff'],dcTy=k=>TIRE[k]?TIRE[k].n:'–',dcF=(v,n=2)=>v?v.toFixed(n):'–';
const DC_CSS=`<style>.dc{padding:12px 16px}.dc h2{margin:0}.dc-hd{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:10px}.dc-hd .r{margin-left:auto}
.dc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:10px;margin-bottom:10px;align-items:start}
.dc-b{border:1px solid var(--line,#8884);border-radius:8px;padding:10px 12px;overflow:auto;background:#ffffff08;min-width:0}.dc-b h3{margin:0 0 8px;font-size:14px}
.dc table{width:100%;border-collapse:collapse;font-size:13px;text-align:right;font-variant-numeric:tabular-nums}.dc td,.dc th{padding:3px 6px;border-bottom:1px solid #8882;white-space:nowrap}.dc th{color:var(--mut);position:sticky;top:-10px;background:var(--bg,#10151f)}.dc td:first-child,.dc th:first-child{text-align:left}
.dc-sc{max-height:380px}.dc-win{font-weight:800;font-size:15px;background:#ffffff12}.dc-r{display:grid;grid-template-columns:96px 1fr 48px;gap:8px;align-items:center;font-size:13px;margin:3px 0}.dc-r em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
.dc-t{display:block;position:relative;height:9px;background:#8882;border-radius:2px}.dc-t i{position:absolute;top:0;bottom:0;border-radius:2px}
.dc-k{border-left:4px solid var(--ac)}.dc-k b{display:block;font-size:18px;margin:2px 0}
.dc-f{display:inline-block;min-width:26px;padding:1px 3px;margin:1px;border-radius:3px;text-align:center;background:#8883;font-size:12px}.dc-f.p{background:#f5b942;color:#111;font-weight:700}.dc-f.x{background:#c0392b;color:#fff}
.dc-nav{display:flex;flex-wrap:wrap;gap:6px}.dc-desc{color:var(--mut);margin:8px 0 14px}.dc h4{margin:16px 0 8px;font-size:15px}
.dc-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:10px;margin-bottom:10px}.dc-kpi .dc-k b{font-size:22px}
.dc-s{display:grid;grid-template-columns:minmax(110px,1.4fr) 1fr 1fr 80px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #8882;font-size:14px}.dc-s small{display:block;color:var(--mut)}
.dc details{margin-top:16px;border-top:2px solid #8883;padding-top:10px}.dc summary{cursor:pointer;font-weight:700;color:var(--mut);margin-bottom:10px}.dc tr.me{background:#f5b94222}</style>`;
const dcBox=(t,b,c='')=>`<div class="dc-b ${c}"><h3>${t}</h3>${b}</div>`,dcGrid=a=>`<div class="dc-g">${a.join('')}</div>`,dcNone='<p class="mut">기록 없음</p>';
const dcTable=(hd,rows)=>rows.length?`<table><tr>${hd.map(h=>'<th>'+h+'</th>').join('')}</tr>${rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</table>`:dcNone;
const dcName=(n,i)=>`<span style="color:${DC_C[i%2]}">● ${n}</span>`;
/* 꺾은선: S=[{n,v:[]}], inv=true 면 작은 값이 위(순위) */
function dcLine(t,S,x,inv){const all=S.flatMap(s=>s.v).filter(v=>v>0);if(!all.length)return dcBox(t,dcNone);
 const lo=Math.min(...all),hi=Math.max(...all),n=Math.max(2,...S.map(s=>s.v.length)),X=i=>42+i*548/(n-1),Y=v=>{const r=hi>lo?(v-lo)/(hi-lo):.5;return 14+150*(inv?r:1-r)},tx=(a,b,v,an)=>`<text x="${a}" y="${b}" font-size="12" fill="currentColor" text-anchor="${an||'start'}">${v}</text>`;
 const grid=[...new Set([lo,(lo+hi)/2,hi])].map(v=>`<line x1="42" x2="590" y1="${Y(v)}" y2="${Y(v)}" stroke="currentColor" opacity=".15"/>`+tx(36,Y(v)+4,+v.toFixed(1),'end')).join('');
 return dcBox(t,`<svg viewBox="0 0 600 190" style="width:100%;display:block">${grid}${tx(42,186,x[0]||'')}${tx(590,186,x[x.length-1]||'','end')}${S.map((s,j)=>`<polyline fill="none" stroke="${DC_C[j%2]}" stroke-width="2.5" points="${s.v.map((v,i)=>v>0?X(i)+','+Y(v):'').join(' ')}"/>`+s.v.map((v,i)=>v>0?`<circle cx="${X(i)}" cy="${Y(v)}" r="3" fill="${DC_C[j%2]}"><title>${x[i]||''} ${s.n}: ${+v.toFixed(2)}</title></circle>`:'').join('')).join('')}</svg>${S.map((s,i)=>dcName(s.n,i)).join(' &nbsp; ')}`)}
const dcBar=(l,pos,w,col,v)=>`<div class="dc-r"><span>${l}</span><span class="dc-t"><i style="left:${pos}%;width:${w}%;background:${col}"></i></span><em>${v}</em></div>`;
function dcBars(t,rows){const max=Math.max(1,...rows.map(r=>r[1]));return dcBox(t,rows.length?rows.map(r=>dcBar(r[0],0,r[1]/max*100,r[2],+r[1].toFixed(1))).join(''):dcNone)}
/* 평균 대비: 가운데가 0, 오른쪽 초록 = 강점, 왼쪽 빨강 = 약점 */
function dcCar(m){const a=Object.keys(DC_CAR).filter(k=>m.rd&&typeof m.rd[k]=='number').map(k=>[DC_CAR[k],m.rd[k]-dcAvg(G.teams.map(t=>t.rd[k]||0))]).sort((p,q)=>q[1]-p[1]),max=Math.max(1,...a.map(r=>Math.abs(r[1])));
 return{a,h:dcBox('차량 성능 (전체 팀 평균 대비)',a.map(([n,v])=>{const w=Math.abs(v)/max*50;return dcBar(n,v<0?50-w:50,w,v<0?'#ff6b5e':'#3ecf8e',(v>=0?'+':'')+v.toFixed(1))}).join('')||dcNone)}}
const dcStat=(d,k)=>Math.round(d[k]??d.pace);
function dcDash(m,lv,R_,names,lab,of){
 const st=names.map(n=>{const a=R_.map(r=>of(r,n)).filter(d=>d.n),f=a.filter(d=>!d.dnf&&d.pos),sd=a.filter(d=>d.avg);return{a,v:[a.length||null,f.length?dcAvg(f.map(d=>d.pos)):null,f.length?Math.min(...f.map(d=>d.pos)):null,a.length?f.filter(d=>d.pos==1).length:null,a.length?f.filter(d=>d.pos<=3).length:null,a.length?a.filter(d=>d.dnf).length:null,sd.length?dcAvg(sd.map(d=>d.sd/d.avg*100)):null]}});
 /* [항목, 좋은 방향(1 큰 값, -1 작은 값), 소수 자리] */
 const M=[['경기',0,0],['평균 순위',-1,1],['최고 순위',-1,0],['우승',1,0],['시상대',1,0],['리타이어',-1,0],['랩타임 편차 %',-1,2]];
 const vs=dcBox('드라이버 맞비교',dcTable(['항목',...names.map(dcName)],M.map(([t,dir,dg],i)=>{const v=st.map(s=>s.v[i]);return[t,...v.map((x,j)=>x==null?'–':`<span class="${dir&&v[1-j]!=null&&(x-v[1-j])*dir>0?'dc-win':''}">${x.toFixed(dg)}</span>`)]}))
  +`<p class="mut">최근 결과 (오른쪽이 최신)</p>`+st.map((s,i)=>`<div>${dcName(names[i],i)} ${s.a.slice(-10).map(d=>`<span class="dc-f ${d.dnf?'x':d.pos<=3?'p':''}">${d.dnf?'R':d.pos}</span>`).join('')}</div>`).join(''));
 const car=dcCar(m),key=(t,b,s)=>`<div class="dc-b dc-k"><span class="mut">${t}</span><b>${b}</b><span class="mut">${s}</span></div>`;
 const tips=lv<40?[key('핵심 결론','분석가 능력 40 필요',`현재 ${lv}. 개발·훈련 방향을 알려줍니다.`)]:[
  car.a.length?key('먼저 개발할 부품',car.a[car.a.length-1][0],`가장 강한 부분은 ${car.a[0][0]}`):'',
  ...m.drivers.slice(0,2).map((d,i)=>{const v=DC_ST.map(([k,t])=>[t,dcStat(d,k)]).sort((p,q)=>p[1]-q[1]);return key(dcName(d.name,i)+' 훈련 우선',`${v[0][0]} ${v[0][1]}`,`강점 ${v[5][0]} ${v[5][1]}`)})];
 return{tips:`<div class="dc-kpi">${tips.join('')}</div>`,vs,rank:dcLine('경기별 순위 (위가 상위)',names.map(n=>({n,v:R_.map(r=>{const d=of(r,n);return d.dnf?0:d.pos||0})})),lab,true),
  tracks:dcBox('트랙별 기록',dcTable(['트랙','드라이버','경기','평균 순위','베스트 랩'],[...new Set(R_.map(r=>r.trk))].flatMap(t=>names.map((n,i)=>{const a=R_.filter(r=>r.trk==t).map(r=>of(r,n)).filter(d=>d.n),b=a.map(d=>d.best).filter(v=>v>0),f=a.filter(d=>!d.dnf&&d.pos);return[t,dcName(n,i),a.length,dcF(dcAvg(f.map(d=>d.pos)),1),dcF(b.length?Math.min(...b):0)]}))),'dc-sc')}}
/* 최신 분석 리포트에서 해당 영역 항목만 */
function dcIns(p,re){const a=p?p.sec.filter(s=>re.test(s[0])):[];return a.map(s=>dcBox('🔍 '+s[0],s[1].map(l=>`<p style="border-left:3px solid var(--ac);padding-left:8px;margin:6px 0">${l}</p>`).join('')+`<span class="mut">${p.trk} 전 분석 · 신뢰도 ${p.conf}%</span>`,'dc-k'))}
function dcGo(k,v){DC[k]=v;viewData()}
function viewData(){ensure();if(dcG().rep[0]?.key!=dcKey())dcAnalyze();const g=dcG(),m=ME(),lv=stLv(m,'ana'),SS=[...new Set(g.races.map(r=>r.s))],R_=g.races.filter(r=>DC.sn=='all'||r.s==DC.sn),names=m.drivers.map(d=>d.name),lab=R_.map(x=>'S'+x.s+' R'+x.r),of=(x,n)=>x.d.find(d=>d.n==n)||{},btn=(on,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}">${t}</button>`,p=g.rep[0];
 DC.ri=Math.min(DC.ri,Math.max(0,R_.length-1));const x=R_[R_.length-1-DC.ri];let h='';
 const pick=()=>x?`<p>${R_.slice().reverse().slice(0,12).map((r,j)=>btn(j==DC.ri,`dcGo('ri',${j})`,'S'+r.s+' R'+r.r)).join(' ')} <b>${x.trk}</b></p>`:dcBox('주행 기록','<p>경기를 마치면 기록이 쌓입니다.</p>');
 const L=n=>x&&of(x,n).laps||[],len=Math.max(0,...names.map(n=>L(n).length)),xl=[...Array(len)].map((_,j)=>(j+1)+'랩'),S=c=>names.map(n=>({n,v:L(n).map(l=>l[c]||0)}));
 const D=dcDash(m,lv,R_,names,lab,of),more=(a)=>a?`<details ${DC.open[DC.tab]?'open':''} ontoggle="DC.open['${DC.tab}']=this.open"><summary>📂 상세 자료 보기</summary>${a}</details>`:'';
 const card=(t,b,s)=>`<div class="dc-b dc-k"><span class="mut">${t}</span><b>${b}</b><span class="mut">${s}</span></div>`;
 if(DC.tab=='ov'){const T=dcTeams(R_),me=T.find(t=>t.i==dcMy(m)),a=dcRank(T,me,'pos'),gp=dcRank(T,me,'gap');
  h=(me?`<div class="dc-kpi">${card('평균 결승 순위',a?a.v.toFixed(1):'–',a?`${a.n}팀 중 ${a.r}위`:'')}${card('우승 / 시상대',`${me.win} / ${me.pod}`,'두 드라이버 합계')}${card('차 속도',gp?`${gp.r}위`:'–',gp?`최속 랩보다 ${gp.v.toFixed(2)}% 느림`:'')}${card('리타이어율',me.dnf==null?'–':me.dnf.toFixed(0)+'%','낮을수록 좋음')}</div>`:'')
   +'<h4>🎯 지금 할 일</h4>'+D.tips+dcGrid(dcIns(p,/타이어/))+'<h4>📈 현재 상태</h4>'+dcGrid([dcStand(R_,m),D.rank])+more(D.tracks)}
 else if(DC.tab=='team'){const t=dcTeamTab(R_,m);h=t.main+more(t.more)}
 else if(DC.tab=='str'){const rate={};R_.forEach(r=>r.d.forEach(d=>d.st.forEach(s=>{if(s.r>0)(rate[s.k]||(rate[s.k]=[])).push(s.r)})));
  h=dcGrid([...dcIns(p,/타이어/),dcBars('타이어별 랩당 마모 % (우리 팀)',Object.keys(rate).map(k=>[dcTy(k),dcAvg(rate[k]),'#f5b942']))])+dcStrAll(R_)
   +more(pick()+(x?dcGrid([dcLine('타이어 마모 %',S(2),xl),dcLine('랩별 순위',S(4),xl,true),dcLine('간격 (초)',S(5),xl),
   dcBox('스틴트 · 피트 전략',dcTable(['드라이버','스틴트','타이어','랩 수','랩당 마모'],x.d.flatMap(d=>d.st.map((s,j)=>[d.n,j+1,dcTy(s.k),s.n,dcF(s.r,1)+'%']))),'dc-sc')]):''))}
 else if(DC.tab=='drv'){const ab=dcBox('능력치 비교 '+names.map(dcName).join(' '),DC_ST.map(([k,t])=>m.drivers.slice(0,2).map((d,j)=>dcBar(j?'':t,0,Math.min(100,dcStat(d,k)),DC_C[j],dcStat(d,k))).join('')).join('<hr style="border:0;border-top:1px solid #8882">'));
  let lap='';if(x){const A=L(names[0]),B=L(names[1]),gap=A.map((l,j)=>B[j]?[l[0],l[1]-B[j][1]]:null).filter(Boolean),max=Math.max(.5,...gap.map(v=>Math.min(3,Math.abs(v[1]))));
   lap=dcGrid([dcBox('예선 · 결승',dcTable(['드라이버','예선','결승 베스트','결승 평균','순위'],x.d.map(d=>[d.n,dcF(d.q),dcF(d.best),dcF(d.avg),d.dnf?'리타이어':d.pos]))),dcLine('랩타임 (초)',S(1),xl),
    dcBox('팀 동료 랩 비교 <span class="mut">막대 색 = 그 랩에서 빠른 선수</span>',gap.map(([l,v])=>{const w=Math.min(50,Math.abs(v)/max*50);return dcBar(l+'랩',v<0?50-w:50,w,DC_C[v<0?0:1],Math.abs(v).toFixed(2))}).join('')||dcNone,'dc-sc')])}
  h=dcGrid([D.vs,ab,...dcIns(p,/육성/)])+more(dcLine('랩타임 편차 % (낮을수록 안정)',names.map(n=>({n,v:R_.map(r=>{const d=of(r,n);return d.avg?d.sd/d.avg*100:0})})),lab)+pick()+lap)}
 else{const K=Object.keys(DC_CAR),H=R_.filter(r=>r.rd).slice(-10);
  h=dcGrid([dcCar(m).h,...dcIns(p,/장단점|개발|세팅/)])
  +more(dcBox('업데이트 효과 검증 (경기 시점의 부품 수치와 결과)',dcTable(['경기','트랙',...K.map(k=>DC_CAR[k]),'평균 순위','베스트 랩'],H.map((r,j)=>{const f=r.d.filter(d=>!d.dnf&&d.pos),b=r.d.map(d=>d.best).filter(v=>v>0);
   return['S'+r.s+' R'+r.r,r.trk,...K.map(k=>{const v=r.rd[k];if(v==null)return'–';const df=j&&H[j-1].rd[k]!=null?v-H[j-1].rd[k]:0;return Math.round(v)+(df?` <b style="color:${df>0?'#3ecf8e':'#ff6b5e'}">${df>0?'▲':'▼'}${+Math.abs(df).toFixed(1)}</b>`:'')}),dcF(dcAvg(f.map(d=>d.pos)),1),dcF(b.length?Math.min(...b):0)]}).reverse()),'dc-sc')
   +pick()+(x?dcGrid([dcBox('타이어 데이터 확보량',dcTable(['타이어','데이터'],Object.entries(x.kn).map(([k,v])=>[dcTy(k),typeof v=='number'?+v.toFixed(1):'–']))),...x.d.map(d=>dcBox(d.n+' 프랙티스 세팅',dcTable(['회차','만족도','기록',...CS.map(c=>c[1])],d.su.map((l,j)=>[j+1,Math.round(l.sat),dcF(l.t),...CS.map(c=>Math.round(l.su[c[0]]))])),'dc-sc'))]):''))}
 const TABS=[['ov','요약','우리 팀의 현재 위치와 다음에 할 일'],['team','팀 비교','다른 팀과 성적 · 속도 비교'],['drv','드라이버','두 선수의 성적과 능력 비교'],['str','레이스 전략','타이어 수명과 피트 횟수 판단'],['car','차량','차의 강점·약점과 개발 방향']];
 $('#app').innerHTML=`${DC_CSS}<div class="dc"><div class="dc-hd"><h2>📊 데이터센터</h2><span class="mut">분석가 ${lv} · ${R_.length}경기 기록</span><span class="r dc-nav">${['all',...SS].map(v=>btn(v==DC.sn,`dcGo('sn',${v=='all'?"'all'":v})`,v=='all'?'전체':'시즌 '+v)).join('')}</span><button onclick="dcCsv()">📤 CSV 내보내기</button></div><div class="dc-nav">${TABS.map(([k,n])=>btn(k==DC.tab,`dcGo('tab','${k}')`,n)).join('')}</div><p class="dc-desc">${(TABS.find(t=>t[0]==DC.tab)||TABS[0])[2]}</p>${h}</div>`;
 injectNav('fac','data')}

/* ---- 전 팀 누적 통계 ---- */
const dcMy=m=>G.teams.indexOf(m),dcTn=i=>{const t=G.teams[i]||{};return t.name||t.n||'팀 '+(i+1)};
function dcTeams(rs){const T={};rs.forEach(r=>{const a=r.all||[],fb=Math.min(...a.map(c=>c.b).filter(v=>v>0));a.forEach(c=>{if(c.t==null||c.t<0)return;const t=T[c.t]||(T[c.t]={i:c.t,pos:[],q:[],gap:[],sd:[],stop:[],dnf:0,n:0,last:{}});t.n++;if(c.x)t.dnf++;else if(c.p){t.pos.push(c.p);t.stop.push(Math.max(0,c.st.length-1))}if(c.q)t.q.push(c.q);if(c.b&&fb>0)t.gap.push((c.b/fb-1)*100);if(c.a)t.sd.push(c.sd/c.a*100);const k=r.s+'-'+r.r;t.last[k]=Math.min(t.last[k]||99,c.x?99:c.p||99)})});
 const av=a=>a.length?dcAvg(a):null;return Object.values(T).map(t=>({i:t.i,pos:av(t.pos),min:t.pos.length?Math.min(...t.pos):null,max:t.pos.length?Math.max(...t.pos):null,q:av(t.q),gap:av(t.gap),sd:av(t.sd),stop:av(t.stop),win:t.pos.filter(v=>v==1).length,pod:t.pos.filter(v=>v<=3).length,dnf:t.n?t.dnf/t.n*100:null,last:Object.values(t.last).slice(-8)}))}
const DC_M=[['pos','평균 순위',1],['q','평균 예선',1],['gap','최속 랩 대비 %',2],['sd','랩 편차 %',2],['stop','평균 피트 횟수',1],['dnf','리타이어율 %',0]];
const dcNeed='<p class="mut">전 팀 기록은 다음 경기부터 쌓입니다.</p>';
/* 리그 안 우리 팀 위치: 항목마다 순위와 평가를 글로 보여준다 */
function dcRank(T,me,k){const v=T.map(t=>t[k]).filter(v=>v!=null);return me&&me[k]!=null?{v:me[k],avg:dcAvg(v),r:v.filter(z=>z<me[k]).length+1,n:v.length}:null}
function dcStand(rs,m){const T=dcTeams(rs),me=T.find(t=>t.i==dcMy(m));if(!me)return dcBox('리그 안 우리 팀 위치',dcNeed);
 return dcBox('리그 안 우리 팀 위치',DC_M.filter(x=>x[0]!='stop').map(([k,n,d])=>{const q=dcRank(T,me,k);if(!q)return'';const p=q.n>1?(q.r-1)/(q.n-1):0,[tx,col]=p<=.33?['▲ 강점','#3ecf8e']:p<=.66?['● 보통','#f5b942']:['▼ 보완','#ff6b5e'];
  return`<div class="dc-s"><span>${n}<small>낮을수록 좋음</small></span><span><b>${q.v.toFixed(d)}</b><small>리그 평균 ${q.avg.toFixed(d)}</small></span><span><b>${q.r}위</b> / ${q.n}팀</span><b style="color:${col}">${tx}</b></div>`}).join(''))}
function dcTeamTab(rs,m){const T=dcTeams(rs);if(!T.length)return{main:dcBox('전 팀 비교',dcNeed),more:''};const k=DC.sort,my=dcMy(m),f=(v,d)=>v==null?'–':v.toFixed(d),nm=t=>t.i==my?`<b style="color:var(--ac)">★ ${dcTn(t.i)}</b>`:dcTn(t.i);
 T.sort((a,b)=>(a[k]??999)-(b[k]??999));const g=T.filter(t=>t.gap!=null).sort((a,b)=>a.gap-b.gap),mx=Math.max(.1,...g.map(t=>t.gap));
 const main=`<div class="dc-nav" style="margin-bottom:8px"><span class="mut">정렬</span>${DC_M.filter(x=>!['sd','stop'].includes(x[0])).map(([z,n])=>`<button class="${z==k?'on':''}" onclick="dcGo('sort','${z}')">${n}</button>`).join('')}</div>`
  +dcBox('팀 성적표 <span class="mut">★ 우리 팀</span>',dcTable(['#','팀','우승','시상대',...[0,1,2,5].map(i=>DC_M[i][1])],T.map((t,j)=>[j+1,nm(t),t.win,t.pod,...[0,1,2,5].map(i=>f(t[DC_M[i][0]],DC_M[i][2]))])))+'<br>'
  +dcBox('차 속도 비교 <span class="mut">가장 빠른 랩과의 차이 % · 막대가 짧을수록 빠름</span>',g.map(t=>dcBar(nm(t),0,t.gap/mx*100,t.i==my?'#f5b942':'#4c9bff',t.gap.toFixed(2))).join(''));
 return{main,more:dcBox('세부 지표',dcTable(['팀','랩 편차 %','평균 피트','최고','최저','최근 경기 팀 최고 순위'],T.map(t=>[nm(t),f(t.sd,2),f(t.stop,1),t.min??'–',t.max??'–',t.last.map(v=>`<span class="dc-f ${v==99?'x':v<=3?'p':''}">${v==99?'R':v}</span>`).join('')])))}}
/* 전 팀 운영: 컴파운드별 스틴트, 피트 횟수별 결과 */
function dcStrAll(rs){const C={},S={};rs.forEach(r=>(r.all||[]).forEach(c=>{c.st.forEach(([k,n,w])=>{const z=C[k]||(C[k]={n:[],w:[]});z.n.push(n);if(w)z.w.push(w)});if(!c.x&&c.p)(S[Math.max(0,c.st.length-1)]||(S[Math.max(0,c.st.length-1)]=[])).push(c.p)}));
 return dcGrid([dcBox('전 팀 타이어 운영',dcTable(['타이어','스틴트 수','평균 랩','최소','최대','랩당 마모'],Object.entries(C).map(([k,z])=>[dcTy(k),z.n.length,dcAvg(z.n).toFixed(1),Math.min(...z.n),Math.max(...z.n),dcF(dcAvg(z.w),1)+'%']))),
  dcBox('피트 횟수별 결승 순위',dcTable(['피트','사례','평균 순위','최고','최저'],Object.entries(S).map(([k,a])=>[k+'회',a.length,dcAvg(a).toFixed(1),Math.min(...a),Math.max(...a)])))])}
function dcCsv(){const rows=[['시즌','라운드','트랙','팀','드라이버','예선','순위','리타이어','베스트랩','평균랩','랩편차','스틴트(타이어:랩)']];dcG().races.forEach(r=>(r.all||[]).forEach(c=>rows.push([r.s,r.r,r.trk,c.t>=0?dcTn(c.t):'',c.n,c.q||'',c.p,c.x,c.b,c.a,c.sd,c.st.map(z=>dcTy(z[0])+':'+z[1]).join(' ')])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));a.download='datacenter.csv';a.click();URL.revokeObjectURL(a.href)}
