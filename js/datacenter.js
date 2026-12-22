/* 데이터센터: 경기 기록(G.dc.races)을 모으고 데이터 분석가(ana) 능력에 따라 리포트(G.dc.rep)를 만든다. 둘 다 세이브에 남는다. */
const DC_ST=[['pace','속도'],['cor','코너'],['brk','제동'],['tm','타이어 관리'],['con','일관성'],['ovt','추월']],DC_CAR={eng:'엔진',aero:'에어로',chs:'섀시',fw:'앞날개',cool:'냉각',bat:'배터리'};
const dcG=()=>G.dc||(G.dc={races:[],rep:[]}),dcAvg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,dcTrk=()=>CIRC[TI(G.cal[G.race%RACES])];
function dcCollect(e){if(typeof R=='undefined'||!R||!R.pl)return;const T=dcTrk(),w=G.wk||{};
 const d=R.pl.map((c,di)=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const p=h[i-1],dw=x.w-(p?p.w:x.w);let s=st[st.length-1];if(!s||s.k!=x.k||dw<0)st.push(s={k:x.k,n:0,sum:0,m:0});s.n++;if(dw>0){s.sum+=dw;s.m++}});
  return{n:c.drv.name,laps:h.map(x=>[x.l,+x.t.toFixed(3),+x.w.toFixed(1),x.k,x.p]),q:((w.q&&w.q.res)||[]).filter(x=>x.ti==0&&x.di==di).map(x=>x.t)[0]||0,pos:h.length?h[h.length-1].p:0,dnf:!!c.dnf,best:c.best||0,avg:av,sd:Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))),st:st.map(s=>({k:s.k,n:s.n,r:s.m?s.sum/s.m:0})),
   su:(w.suLog||[]).filter(l=>l.di==di).map(l=>({sat:l.sat,t:l.t,su:l.su}))}});
 const g=dcG();g.races.push({s:e.season,r:e.round,id:T.id,trk:T.n||T.id,laps:T.l,kn:{...(w.kn||{})},d});if(g.races.length>60)g.races.shift();g.races.slice(0,-20).forEach(x=>x.d.forEach(z=>delete z.laps))}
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
const DC={tab:'dash',rep:0,ri:0},DC_C=['#ff6b5e','#4c9bff'],dcTy=k=>TIRE[k]?TIRE[k].n:'–',dcF=(v,n=2)=>v?v.toFixed(n):'–';
const DC_CSS=`<style>.dc{padding:12px 16px}.dc h2{margin:0}.dc-hd{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:10px}.dc-hd .r{margin-left:auto}
.dc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:10px;margin-bottom:10px;align-items:start}
.dc-b{border:1px solid var(--line,#8884);border-radius:8px;padding:10px 12px;overflow:auto;background:#ffffff08;min-width:0}.dc-b h3{margin:0 0 8px;font-size:14px}
.dc table{width:100%;border-collapse:collapse;font-size:13px;text-align:right;font-variant-numeric:tabular-nums}.dc td,.dc th{padding:3px 6px;border-bottom:1px solid #8882;white-space:nowrap}.dc th{color:var(--mut);position:sticky;top:-10px;background:var(--bg,#10151f)}.dc td:first-child,.dc th:first-child{text-align:left}
.dc-sc{max-height:380px}.dc-win{font-weight:800;font-size:15px;background:#ffffff12}.dc-r{display:grid;grid-template-columns:96px 1fr 48px;gap:8px;align-items:center;font-size:13px;margin:3px 0}.dc-r em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
.dc-t{display:block;position:relative;height:9px;background:#8882;border-radius:2px}.dc-t i{position:absolute;top:0;bottom:0;border-radius:2px}
.dc-k{border-left:4px solid var(--ac)}.dc-k b{display:block;font-size:18px;margin:2px 0}
.dc-f{display:inline-block;min-width:26px;padding:1px 3px;margin:1px;border-radius:3px;text-align:center;background:#8883;font-size:12px}.dc-f.p{background:#f5b942;color:#111;font-weight:700}.dc-f.x{background:#c0392b;color:#fff}</style>`;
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
 const ab=dcBox('능력치 비교 '+names.map(dcName).join(' '),DC_ST.map(([k,t])=>m.drivers.slice(0,2).map((d,i)=>dcBar(i?'':t,0,Math.min(100,dcStat(d,k)),DC_C[i],dcStat(d,k))).join('')).join('<hr style="border:0;border-top:1px solid #8882">'));
 const car=dcCar(m),key=(t,b,s)=>`<div class="dc-b dc-k"><span class="mut">${t}</span><b>${b}</b><span class="mut">${s}</span></div>`;
 const tips=lv<40?[key('핵심 결론','분석가 능력 40 필요',`현재 ${lv}. 개발·훈련 방향을 알려줍니다.`)]:[
  car.a.length?key('먼저 개발할 부품',car.a[car.a.length-1][0],`가장 강한 부분은 ${car.a[0][0]}`):'',
  ...m.drivers.slice(0,2).map((d,i)=>{const v=DC_ST.map(([k,t])=>[t,dcStat(d,k)]).sort((p,q)=>p[1]-q[1]);return key(dcName(d.name,i)+' 훈련 우선',`${v[0][0]} ${v[0][1]}`,`강점 ${v[5][0]} ${v[5][1]}`)})];
 const S=f=>names.map(n=>({n,v:R_.map(r=>f(of(r,n))||0)}));
 return`<div class="dc-g" style="grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr))">${tips.join('')}</div>`+dcGrid([vs,ab,car.h])
  +dcGrid([dcLine('경기별 순위 (위가 상위)',S(d=>d.dnf?0:d.pos),lab,true),dcLine('랩타임 편차 % (낮을수록 안정)',S(d=>d.avg?d.sd/d.avg*100:0),lab)])
  +dcBox('트랙별 기록',dcTable(['트랙','드라이버','경기','평균 순위','베스트 랩'],[...new Set(R_.map(r=>r.trk))].flatMap(t=>names.map((n,i)=>{const a=R_.filter(r=>r.trk==t).map(r=>of(r,n)).filter(d=>d.n),b=a.map(d=>d.best).filter(v=>v>0),f=a.filter(d=>!d.dnf&&d.pos);return[t,dcName(n,i),a.length,dcF(dcAvg(f.map(d=>d.pos)),1),dcF(b.length?Math.min(...b):0)]}))),'dc-sc')}
function dcRep(p){if(!p)return dcBox('분석 리포트','<p>새 분석 실행을 누르면 리포트가 저장됩니다.</p>');
 const line=l=>{const i=l.indexOf(': ');if(i<0)return`<p>${l}</p>`;const k=l.slice(0,i),c=/강점/.test(k)?'#3ecf8e':/약점/.test(k)?'#ff6b5e':'var(--ac)';return`<p style="border-left:3px solid ${c};padding-left:8px;margin:8px 0"><b>${k}</b><br>${l.slice(i+2).split(' · ').join('<br>')}</p>`};
 return`<p class="mut">${p.trk} 전 분석 · 분석가 ${p.lv} · 신뢰도 ${p.conf}% · 표본 ${p.n}경기</p>`+dcGrid(p.sec.map(s=>dcBox(s[0],s[1].map(line).join(''))))}
function dcGo(k,v){DC[k]=v;viewData()}
function viewData(i){ensure();if(i!=null){DC.rep=i;DC.tab='rep'}const g=dcG(),m=ME(),lv=stLv(m,'ana'),R_=g.races,names=m.drivers.map(d=>d.name),lab=R_.map(x=>'S'+x.s+' R'+x.r),of=(x,n)=>x.d.find(d=>d.n==n)||{},btn=(on,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}">${t}</button>`;
 DC.ri=Math.min(DC.ri,Math.max(0,R_.length-1));const x=R_[R_.length-1-DC.ri];let h='';
 const pick=()=>`<p>${R_.slice().reverse().slice(0,20).map((r,j)=>btn(j==DC.ri,`dcGo('ri',${j})`,'S'+r.s+' R'+r.r)).join(' ')}</p><h3>${x.trk}</h3>`;
 if(DC.tab=='dash')h=dcDash(m,lv,R_,names,lab,of);
 else if(DC.tab=='rep')h=`<p><button onclick="dcAnalyze()">🔍 새 분석 실행</button> ${g.rep.map((r,j)=>btn(j==DC.rep,`dcGo('rep',${j})`,'S'+r.s+' R'+r.r)).join(' ')}</p>`+dcRep(g.rep[DC.rep]);
 else if(!x)h=dcBox('기록','<p>경기를 마치면 기록이 쌓입니다.</p>');
 else if(DC.tab=='lap'){const L=n=>of(x,n).laps||[],len=Math.max(0,...names.map(n=>L(n).length)),xl=[...Array(len)].map((_,j)=>(j+1)+'랩'),S=c=>names.map(n=>({n,v:L(n).map(l=>l[c])}));
  h=pick()+dcGrid([dcLine('랩타임 (초)',S(1),xl),dcLine('타이어 마모 %',S(2),xl),dcLine('랩별 순위',S(4),xl,true)])+dcGrid(names.map((n,i)=>{const best=Math.min(...L(n).map(l=>l[1]));return dcBox(dcName(n,i)+' 랩 기록',dcTable(['랩','랩타임','타이어','마모','순위'],L(n).map(l=>[l[0],l[1]==best?`<span class="dc-win">${l[1].toFixed(2)}</span>`:l[1].toFixed(2),dcTy(l[3]),l[2]+'%',l[4]])),'dc-sc')}))}
 else if(DC.tab=='tyre'){const rate={};R_.forEach(r=>r.d.forEach(d=>d.st.forEach(s=>{if(s.r>0)(rate[s.k]||(rate[s.k]=[])).push(s.r)})));
  h=dcGrid([dcBars('컴파운드별 평균 랩당 마모 % (전체 누적)',Object.keys(rate).map(k=>[dcTy(k),dcAvg(rate[k]),'#f5b942'])),dcBox('스틴트 기록',dcTable(['경기','트랙','드라이버','스틴트','타이어','랩 수','랩당 마모'],R_.slice().reverse().flatMap(r=>r.d.flatMap(d=>d.st.map((s,j)=>['S'+r.s+' R'+r.r,r.trk,d.n,j+1,dcTy(s.k),s.n,dcF(s.r,1)+'%'])))),'dc-sc')])}
 else h=pick()+dcGrid([dcBox('예선 · 결승 비교',dcTable(['드라이버','예선 기록','결승 베스트','결승 평균','순위'],x.d.map(d=>[d.n,dcF(d.q),dcF(d.best),dcF(d.avg),d.dnf?'리타이어':d.pos]))),
  dcBox('타이어 데이터 확보량',dcTable(['타이어','데이터'],Object.entries(x.kn).map(([k,v])=>[dcTy(k),typeof v=='number'?+v.toFixed(1):'–'])))])
  +dcGrid(x.d.map(d=>dcBox(d.n+' 프랙티스 세팅 기록',dcTable(['회차','만족도','기록',...CS.map(c=>c[1])],d.su.map((l,j)=>[j+1,Math.round(l.sat),dcF(l.t),...CS.map(c=>Math.round(l.su[c[0]]))])),'dc-sc')));
 $('#app').innerHTML=`${DC_CSS}<div class="dc"><div class="dc-hd"><h2>📊 데이터센터</h2><span>${[['dash','한눈에 보기'],['rep','분석 리포트'],['lap','랩 기록'],['tyre','타이어'],['prac','예선·세팅']].map(([k,n])=>btn(k==DC.tab,`dcGo('tab','${k}')`,n)).join(' ')}</span><span class="mut r">분석가 능력 ${lv} · 저장된 경기 ${R_.length}</span></div>${h}</div>`;
 injectNav('fac','data')}
