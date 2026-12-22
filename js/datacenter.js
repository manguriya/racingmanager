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
const DC={tab:'rep',rep:0,ri:0},DC_C=['#e8554e','#3d8bfd'],dcTy=k=>TIRE[k]?TIRE[k].n:'–',dcF=(v,n=2)=>v?v.toFixed(n):'–';
const dcBox=(t,b)=>`<div style="border:1px solid #8884;border-radius:10px;padding:12px;margin:10px 0;overflow-x:auto"><b>${t}</b>${b}</div>`,dcLi=a=>`<ul>${a.map(x=>'<li>'+x+'</li>').join('')}</ul>`;
const dcTable=(hd,rows)=>`<table style="width:100%;border-collapse:collapse;text-align:right;font-size:13px"><tr>${hd.map(h=>'<th style="padding:4px 8px">'+h+'</th>').join('')}</tr>${rows.map(r=>'<tr style="border-top:1px solid #8883">'+r.map(c=>'<td style="padding:4px 8px">'+c+'</td>').join('')+'</tr>').join('')}</table>`;
const dcLegend=S=>S.map((s,i)=>`<span style="color:${DC_C[i%2]};margin-right:10px">● ${s.n}</span>`).join('');
/* 꺾은선: S=[{n,v:[]}], inv=true 면 작은 값이 위(순위) */
function dcLine(t,S,x,inv){const all=S.flatMap(s=>s.v).filter(v=>v>0);if(!all.length)return dcBox(t,'<p class="mut">기록 없음</p>');
 const lo=Math.min(...all),hi=Math.max(...all),n=Math.max(2,...S.map(s=>s.v.length)),X=i=>50+i*540/(n-1),Y=v=>{const r=hi>lo?(v-lo)/(hi-lo):.5;return 15+150*(inv?r:1-r)},tx=(a,b,v,an)=>`<text x="${a}" y="${b}" font-size="11" fill="currentColor" text-anchor="${an||'start'}">${v}</text>`;
 return dcBox(t,`<svg viewBox="0 0 600 190" style="width:100%;display:block">${tx(2,Y(hi)+4,+hi.toFixed(2))}${tx(2,Y(lo)+4,+lo.toFixed(2))}${tx(50,186,x[0]||'')}${tx(590,186,x[x.length-1]||'','end')}${S.map((s,j)=>`<polyline fill="none" stroke="${DC_C[j%2]}" stroke-width="2" points="${s.v.map((v,i)=>v>0?X(i)+','+Y(v):'').join(' ')}"/>`+s.v.map((v,i)=>v>0?`<circle cx="${X(i)}" cy="${Y(v)}" r="2.5" fill="${DC_C[j%2]}"><title>${x[i]||''} ${s.n}: ${+v.toFixed(2)}</title></circle>`:'').join('')).join('')}</svg>${dcLegend(S)}`)}
function dcBars(t,rows){const max=Math.max(1,...rows.map(r=>Math.abs(r[1])));return dcBox(t,rows.length?rows.map(r=>`<div style="display:flex;gap:8px;align-items:center;margin:4px 0;font-size:13px"><span style="width:130px">${r[0]}</span><span style="flex:1"><i style="display:block;height:10px;border-radius:5px;width:${Math.abs(r[1])/max*100}%;background:${r[2]||(r[1]<0?DC_C[0]:DC_C[1])}"></i></span><span style="width:52px;text-align:right">${+r[1].toFixed(1)}</span></div>`).join(''):'<p class="mut">기록 없음</p>')}
function dcGo(k,v){DC[k]=v;viewData()}
function viewData(i){ensure();if(i!=null){DC.rep=i;DC.tab='rep'}const g=dcG(),m=ME(),lv=stLv(m,'ana'),R_=g.races,names=m.drivers.map(d=>d.name),lab=R_.map(x=>'S'+x.s+' R'+x.r),of=(x,n)=>x.d.find(d=>d.n==n)||{},btn=(on,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}">${t}</button>`;
 DC.ri=Math.min(DC.ri,Math.max(0,R_.length-1));const x=R_[R_.length-1-DC.ri];let h='';
 const pick=()=>`<p>${R_.slice().reverse().slice(0,20).map((r,j)=>btn(j==DC.ri,`dcGo('ri',${j})`,'S'+r.s+' R'+r.r)).join(' ')}</p>`;
 if(DC.tab=='rep'){const p=g.rep[DC.rep];h=`<button onclick="dcAnalyze()">🔍 새 분석 실행</button> ${g.rep.map((r,j)=>btn(j==DC.rep,`dcGo('rep',${j})`,'S'+r.s+' R'+r.r)).join(' ')}`+(p?`<p class="mut">${p.trk} 전 분석 · 분석가 ${p.lv} · 신뢰도 ${p.conf}% · 표본 ${p.n}경기</p>`+p.sec.map(s=>dcBox(s[0],dcLi(s[1]))).join(''):dcBox('분석 리포트','<p>새 분석 실행을 누르면 리포트가 저장됩니다.</p>'))}
 else if(DC.tab=='gra'){const S=f=>names.map(n=>({n,v:R_.map(r=>f(of(r,n))||0)}));
  h=dcLine('경기별 순위 (위가 상위)',S(d=>d.dnf?0:d.pos),lab,true)+dcLine('경기별 랩타임 편차 % (낮을수록 안정)',S(d=>d.avg?d.sd/d.avg*100:0),lab)
   +names.map(n=>dcBars(n+' 능력치',DC_ST.map(([k,t])=>{const d=m.drivers.find(z=>z.name==n);return[t,d[k]??d.pace,DC_C[1]]}))).join('')
   +dcBars('차량 성능 (전체 팀 평균 대비)',Object.keys(DC_CAR).filter(k=>m.rd&&typeof m.rd[k]=='number').map(k=>[DC_CAR[k],m.rd[k]-dcAvg(G.teams.map(t=>t.rd[k]||0))]))}
 else if(DC.tab=='sum'){h=dcBox('드라이버 누적 기록',dcTable(['드라이버','경기','우승','시상대','평균 순위','최고','리타이어','총 랩'],names.map(n=>{const a=R_.map(r=>of(r,n)).filter(d=>d.n),f=a.filter(d=>!d.dnf&&d.pos);return[n,a.length,f.filter(d=>d.pos==1).length,f.filter(d=>d.pos<=3).length,dcF(dcAvg(f.map(d=>d.pos)),1),f.length?Math.min(...f.map(d=>d.pos)):'–',a.filter(d=>d.dnf).length,a.reduce((s,d)=>s+d.st.reduce((q,z)=>q+z.n,0),0)]})))
  +dcBox('트랙별 기록',dcTable(['트랙','드라이버','경기','평균 순위','베스트 랩'],[...new Set(R_.map(r=>r.trk))].flatMap(t=>names.map(n=>{const a=R_.filter(r=>r.trk==t).map(r=>of(r,n)).filter(d=>d.n),b=a.map(d=>d.best).filter(v=>v>0),f=a.filter(d=>!d.dnf&&d.pos);return[t,n,a.length,dcF(dcAvg(f.map(d=>d.pos)),1),b.length?Math.min(...b).toFixed(2):'–']}))))}
 else if(!x)h=dcBox('기록','<p>경기를 마치면 기록이 쌓입니다.</p>');
 else if(DC.tab=='lap'){const L=n=>of(x,n).laps||[],len=Math.max(0,...names.map(n=>L(n).length)),xl=[...Array(len)].map((_,j)=>(j+1)+'랩'),S=c=>names.map(n=>({n,v:L(n).map(l=>l[c])}));
  h=pick()+`<h3>${x.trk}</h3>`+dcLine('랩타임 (초)',S(1),xl)+dcLine('타이어 마모 %',S(2),xl)+dcLine('랩별 순위',S(4),xl,true)+names.map(n=>dcBox(n+' 랩 기록',dcTable(['랩','랩타임','타이어','마모','순위'],L(n).map(l=>[l[0],l[1].toFixed(2),dcTy(l[3]),l[2]+'%',l[4]])))).join('')}
 else if(DC.tab=='tyre'){const rate={};R_.forEach(r=>r.d.forEach(d=>d.st.forEach(s=>{if(s.r>0)(rate[s.k]||(rate[s.k]=[])).push(s.r)})));
  h=dcBars('컴파운드별 평균 랩당 마모 % (전체 누적)',Object.keys(rate).map(k=>[dcTy(k),dcAvg(rate[k]),DC_C[0]]))+dcBox('스틴트 기록',dcTable(['경기','트랙','드라이버','스틴트','타이어','랩 수','랩당 마모'],R_.slice().reverse().flatMap(r=>r.d.flatMap(d=>d.st.map((s,j)=>['S'+r.s+' R'+r.r,r.trk,d.n,j+1,dcTy(s.k),s.n,dcF(s.r,1)+'%'])))))}
 else h=pick()+`<h3>${x.trk}</h3>`+dcBox('예선 · 결승 비교',dcTable(['드라이버','예선 기록','결승 베스트','결승 평균','순위'],x.d.map(d=>[d.n,dcF(d.q),dcF(d.best),dcF(d.avg),d.dnf?'리타이어':d.pos])))
  +dcBox('타이어 데이터 확보량',Object.keys(x.kn).length?dcTable(['타이어','데이터'],Object.entries(x.kn).map(([k,v])=>[dcTy(k),typeof v=='number'?+v.toFixed(1):'–'])):'<p class="mut">기록 없음</p>')
  +x.d.map(d=>dcBox(d.n+' 프랙티스 세팅 기록',d.su.length?dcTable(['회차','만족도','기록',...CS.map(c=>c[1])],d.su.map((l,j)=>[j+1,Math.round(l.sat),dcF(l.t),...CS.map(c=>Math.round(l.su[c[0]]))])):'<p class="mut">기록 없음</p>')).join('');
 $('#app').innerHTML=`<div style="max-width:900px;margin:0 auto;padding:12px"><h2>📊 데이터센터</h2><p class="mut">데이터 분석가 능력 ${lv} · 저장된 경기 ${R_.length}</p><p>${[['rep','분석 리포트'],['sum','누적 통계'],['gra','그래프'],['lap','랩 기록'],['tyre','타이어'],['prac','예선·세팅']].map(([k,n])=>btn(k==DC.tab,`dcGo('tab','${k}')`,n)).join(' ')}</p>${h}</div>`;
 injectNav('fac','data')}
