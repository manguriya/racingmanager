/* 데이터센터: 경기 기록(G.dc.races)을 모으고 데이터 분석가(ana) 능력에 따라 리포트(G.dc.rep)를 만든다. 둘 다 세이브에 남는다. */
const DC_ST=[['pace','속도'],['cor','코너'],['brk','제동'],['tm','타이어 관리'],['con','일관성'],['ovt','추월']],DC_CAR={eng:'엔진',aero:'에어로',chs:'섀시',fw:'앞날개',cool:'냉각',bat:'배터리'};
const dcG=()=>{const g=G.dc||(G.dc={races:[],rep:[]});g.races.forEach(dcFix);return g},dcAvg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0,dcTrk=()=>CIRC[TI(G.cal[G.race%RACES])];
/* 팀 번호 없이 저장된 옛 기록: 우리 선수는 우리 팀, 나머지는 현재 소속으로 복구 */
function dcFix(r){(r.all||[]).forEach(c=>{if(c.t>=0&&c.t!=null)return;const i=r.d.some(d=>d.n==c.n)?G.teams.indexOf(ME()):G.teams.findIndex(t=>t.drivers.some(d=>d.name==c.n));if(i>=0)c.t=i})}
/* 랩이 지날수록 느려지는 정도(초/랩): 최소자승 기울기 */
function dcSlope(a){const n=a.length;if(n<4)return null;const mx=(n-1)/2,my=dcAvg(a);return+(a.reduce((q,v,i)=>q+(i-mx)*(v-my),0)/a.reduce((q,v,i)=>q+(i-mx)**2,0)).toFixed(3)}
/* 지정 컴파운드 [H,M,S] 번호. 옛 기록은 서킷·시즌으로 환산 */
const dcCp=(id,sn)=>tspNom(id,{s:sn,max:sn>1?6:5}),dcC=(r,k)=>{const i='HMS'.indexOf(k);return i<0?dcTy(k):'C'+(r.cp||dcCp(r.id,r.s))[i]};
function dcCollect(e){if(typeof R=='undefined'||!R||!R.pl)return;const T=dcTrk(),w=G.wk||{};
 /* 예선 결과는 w.q.e 에 있다. qGrid() 순서 = 예선 순위 */
 const Q=w.q&&w.q.seg>=3?qGrid():[];
 const d=R.pl.map((c,di)=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const p=h[i-1],dw=x.w-(p?p.w:x.w);let s=st[st.length-1];if(!s||s.k!=x.k||dw<0)st.push(s={k:x.k,n:0,sum:0,m:0});s.n++;if(dw>0){s.sum+=dw;s.m++}});
  return{n:c.drv.name,laps:h.map(x=>[x.l,+x.t.toFixed(3),+x.w.toFixed(1),x.k,x.p,+(x.g||0).toFixed(2)]),q:Q.filter(x=>x.ti==0&&x.di==di).map(x=>x.t.filter(v=>v!=null).pop())[0]||0,pos:h.length?h[h.length-1].p:0,dnf:!!c.dnf,best:c.best||0,avg:av,sd:Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))),st:st.map(s=>({k:s.k,n:s.n,r:s.m?s.sum/s.m:0})),
   su:(w.suLog||[]).filter(l=>l.di==di).map(l=>({sat:l.sat,t:l.t,su:l.su}))}});
 const all=(R.cars||[]).map(c=>{const h=c.hist||[],ts=h.map(x=>x.t).sort((a,b)=>a-b),med=ts[ts.length>>1]||0,ok=ts.filter(t=>t<med*1.07),av=dcAvg(ok),st=[];
  h.forEach((x,i)=>{const q=h[i-1],dw=x.w-(q?q.w:x.w);let z=st[st.length-1];if(!z||z[0]!=x.k||dw<0)st.push(z=[x.k,0,0,0,[]]);z[1]++;if(i&&x.t<med*1.07)z[4].push(x.t);if(dw>0){z[2]+=dw;z[3]++}});
  const ti=G.teams.indexOf(c.team);return{t:ti,n:c.drv.name,p:h.length?h[h.length-1].p:0,q:Q.findIndex(x=>x.ti==ti&&x.di==c.di)+1,x:c.dnf?1:0,b:+(c.best||0).toFixed(3),a:+av.toFixed(3),sd:+Math.sqrt(dcAvg(ok.map(t=>(t-av)**2))).toFixed(3),g:c.gp||0,pt:(c.pits||[]).map(y=>+y.t.toFixed(2)),pe:(c.pits||[]).filter(y=>y.err).length,pn:c.pen||0,sc:(c.sb||[]).map(v=>v<1e8?+v.toFixed(3):0),
   st:st.map(z=>[z[0],z[1],z[3]?+(z[2]/z[3]).toFixed(2):0,dcSlope(z[4]),z[4].length&&c.best?+((dcAvg(z[4])/c.best-1)*100).toFixed(2):null])}});
 const g=dcG();g.races.push({all,cp:dcCp(T.id,e.season),tt:Math.round(R.tt||0),wet:(R.plan||[]).some(v=>v>.3)?1:0,s:e.season,r:e.round,id:T.id,trk:T.n||T.id,laps:T.l,kn:{...(w.kn||{})},rd:{...(ME().rd||{})},d});if(g.races.length>60)g.races.shift();g.races.slice(0,-20).forEach(x=>x.d.forEach(z=>delete z.laps))}
EV.on('race:result',dcCollect,50,'데이터센터 주행 기록 저장');
function dcAnalyze(){const g=dcG(),m=ME(),lv=stLv(m,'ana'),err=(100-lv)*.0025;let seed=G.season*97+G.race*13+g.races.length*7+lv;
 const nz=v=>{seed=(seed*9301+49297)%233280;return v*(1+(seed/233280*2-1)*err)},sec=[],add=(t,l)=>l.length&&sec.push([t,l]),rs=g.races.slice(-10),all=rs.flatMap(x=>x.d);
 const car=Object.keys(DC_CAR).filter(k=>m.rd&&typeof m.rd[k]=='number').map(k=>[DC_CAR[k],nz(m.rd[k]-dcAvg(G.teams.map(t=>t.rd[k]||0)))]).sort((a,b)=>b[1]-a[1]);
 const sg=v=>(v>=0?'+':'')+v.toFixed(1);
 if(car.length)add('차량 장단점 (전체 팀 평균 대비)',[`상대적 강점: ${car.slice(0,2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`,`상대적 약점: ${car.slice(-2).map(c=>c[0]+' '+sg(c[1])).join(', ')}`]);
 if(lv>=40){if(car.length)add('차량 개발 방향',[`${car[car.length-1][0]} 개선 우선. 다음 순위는 ${(car[car.length-2]||car[0])[0]}.`]);
  add('선수 육성 방향',m.drivers.map(d=>{const v=DC_ST.map(([k,n])=>[n,d[k]??d.pace]).sort((a,b)=>a[1]-b[1]);return`${d.name}: ${v[0][0]}${lv>=60?', '+v[1][0]:''} 훈련 우선`}))}
 if(lv>=50){const T=dcTrk(),cp=dcCp(T.id,G.season),C=dcTyre(g.races);
  add(`다음 경기 타이어 — ${T.n||T.id}`,['S','M','H'].map(k=>{const id='C'+cp['HMS'.indexOf(k)],z=C[id];if(!z||!z.w.length)return`${id} (${TIRE[k].n}): 아직 주행 기록 없음`;const w=nz(dcAvg(z.w)),n=Math.max(1,Math.floor(70/w));return`${id} (${TIRE[k].n}): 랩당 마모 ${w.toFixed(1)}% · ${n}랩 이내 권장`}))}
 if(lv>=80){const T=dcTrk();add('세팅 기록 분석',m.drivers.map(d=>{const a=g.races.filter(x=>x.id==T.id).flatMap(x=>x.d).filter(x=>x.n==d.name).flatMap(x=>x.su).sort((a,b)=>b.sat-a.sat)[0];
   return a?`${d.name}: 이 트랙 최고 만족도 세팅 — ${CS.map(c=>c[1]+' '+Math.round(a.su[c[0]])).join(', ')}`:null}).filter(Boolean))}
 g.rep.unshift({s:G.season,r:G.race+1,trk:dcTrk().n||dcTrk().id,lv,conf:Math.round(100-err*100),n:rs.length,sec});g.rep[0].key=dcKey();g.rep.length=1;save()}
const dcKey=()=>{/*v2*/const a=dcG().races,l=a[a.length-1]||{};return[a.length,l.s,l.r,G.race,stLv(ME(),'ana'),'v2'].join()};
const DC={tab:'ov',ri:0,sn:null,sort:'pos',open:{}},DC_C=['#ff6b5e','#4c9bff'],dcTy=k=>TIRE[k]?TIRE[k].n:'–',dcF=(v,n=2)=>v?v.toFixed(n):'–';
const DC_CSS=`<style>.dc{padding:12px 16px}.dc h2{margin:0}.dc-hd{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-bottom:10px}.dc-hd .r{margin-left:auto}
.dc-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr));gap:10px;margin-bottom:10px;align-items:start}
.dc-b{border:1px solid var(--line,#8884);border-radius:8px;padding:10px 12px;overflow:auto;background:#ffffff08;min-width:0}.dc-b h3{margin:0 0 8px;font-size:14px}
.dc table{width:100%;border-collapse:collapse;font-size:13px;text-align:right;font-variant-numeric:tabular-nums}.dc td,.dc th{padding:3px 6px;border-bottom:1px solid #8882;white-space:nowrap}.dc th{color:var(--mut);position:sticky;top:-10px;background:var(--bg,#10151f)}.dc td:first-child,.dc th:first-child{text-align:left}
.dc-sc{max-height:380px}.dc-nar td,.dc-nar th{padding:3px 3px}.dc-win{font-weight:800;font-size:15px;background:#ffffff12}.dc-r{display:grid;grid-template-columns:96px 1fr 48px;gap:8px;align-items:center;font-size:13px;margin:3px 0}.dc-r em{font-style:normal;text-align:right;font-variant-numeric:tabular-nums}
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
/* ---- 전 팀 누적 통계 ---- */
const dcMy=m=>G.teams.indexOf(m),dcTn=i=>{const t=G.teams[i]||{};return t.name||t.n||'팀 '+(i+1)};
function dcTeams(rs){const T={};rs.forEach(r=>{const a=r.all||[],fb=Math.min(...a.map(c=>c.b).filter(v=>v>0));a.forEach(c=>{if(c.t==null||c.t<0)return;const t=T[c.t]||(T[c.t]={i:c.t,pos:[],q:[],gap:[],sd:[],stop:[],dnf:0,n:0,last:{},up:[],pit:[]});t.n++;if(c.g&&c.p&&!c.x)t.up.push(c.g-c.p);if(c.pt)t.pit.push(...c.pt);if(c.x)t.dnf++;else if(c.p){t.pos.push(c.p);t.stop.push(Math.max(0,c.st.length-1))}if(c.q)t.q.push(c.q);if(c.b&&fb>0)t.gap.push((c.b/fb-1)*100);if(c.a)t.sd.push(c.sd/c.a*100);const k=r.s+'-'+r.r;t.last[k]=Math.min(t.last[k]||99,c.x?99:c.p||99)})});
 const av=a=>a.length?dcAvg(a):null;return Object.values(T).map(t=>({i:t.i,pos:av(t.pos),min:t.pos.length?Math.min(...t.pos):null,max:t.pos.length?Math.max(...t.pos):null,q:av(t.q),up:av(t.up),pit:av(t.pit),gap:av(t.gap),sd:av(t.sd),stop:av(t.stop),win:t.pos.filter(v=>v==1).length,pod:t.pos.filter(v=>v<=3).length,dnf:t.n?t.dnf/t.n*100:null,last:Object.values(t.last).slice(-8)}))}
const DC_M=[['pos','평균 순위',1],['q','평균 예선',1],['gap','최속 랩 대비 %',2],['sd','랩 편차 %',2],['stop','평균 피트 횟수',1],['dnf','리타이어율 %',0]];
const dcNeed='<p class="mut">전 팀 기록은 다음 경기부터 쌓입니다.</p>';
/* 리그 안 우리 팀 위치: 항목마다 순위와 평가를 글로 보여준다 */
function dcRank(T,me,k){const v=T.map(t=>t[k]).filter(v=>v!=null);return me&&me[k]!=null?{v:me[k],avg:dcAvg(v),r:v.filter(z=>z<me[k]).length+1,n:v.length}:null}
function dcStand(rs,m){const T=dcTeams(rs),me=T.find(t=>t.i==dcMy(m));if(!me)return dcBox('리그 안 우리 팀 위치',dcNeed);
 return dcBox('리그 안 우리 팀 위치',DC_M.filter(x=>x[0]!='stop').map(([k,n,d])=>{const q=dcRank(T,me,k);if(!q)return'';const p=q.n>1?(q.r-1)/(q.n-1):0,[tx,col]=p<=.33?['▲ 강점','#3ecf8e']:p<=.66?['● 보통','#f5b942']:['▼ 보완','#ff6b5e'];
  return`<div class="dc-s"><span>${n}<small>낮을수록 좋음</small></span><span><b>${q.v.toFixed(d)}</b><small>리그 평균 ${q.avg.toFixed(d)}</small></span><span><b>${q.r}위</b> / ${q.n}팀</span><b style="color:${col}">${tx}</b></div>`}).join(''))}
/* 컴파운드별 누적: who 를 주면 그 팀만 */
function dcTyre(rs,who){const C={};rs.forEach(r=>(r.all||[]).forEach(c=>{if(who!=null&&c.t!=who)return;c.st.forEach(([k,n,w,dg,pc])=>{const id=dcC(r,k),z=C[id]||(C[id]={n:[],w:[],d:[],p:[]});z.n.push(n);if(w)z.w.push(w);if(dg!=null)z.d.push(dg);if(pc!=null)z.p.push(pc)})}));return C}
const dcAv=(a,d)=>a.length?dcAvg(a).toFixed(d):'–';
function dcTyreTable(C){return dcTable(['컴파운드','스틴트','평균 랩','최장 랩','랩당 마모 %','랩당 저하(초)','베스트 대비 %'],Object.keys(C).sort().map(k=>{const z=C[k];return[`<b>${k}</b>`,z.n.length,dcAv(z.n,1),Math.max(...z.n),dcAv(z.w,1),dcAv(z.d,3),dcAv(z.p,2)]}))}
/* 섹터별: 경기마다 전체 최고 섹터와의 차이 % */
function dcSec(rs){const T={};rs.forEach(r=>{const a=r.all||[];[0,1,2].forEach(i=>{const best=Math.min(...a.map(c=>c.sc&&c.sc[i]).filter(v=>v>0));a.forEach(c=>{if(c.t>=0&&c.sc&&c.sc[i]>0)((T[c.t]||(T[c.t]=[[],[],[]]))[i]).push((c.sc[i]/best-1)*100)})})});return T}
/* 다음 시즌 과제: 누적 평균에서 리그보다 뒤처진 것 */
function dcTodo(rs,m){const T=dcTeams(rs),me=T.find(t=>t.i==dcMy(m)),o=[];if(!me)return o;
 const av=k=>dcAvg(T.map(t=>t[k]).filter(v=>v!=null)),bad=(k,t,d,u,act)=>{if(me[k]!=null&&me[k]>av(k)*1.03)o.push([t,`우리 ${me[k].toFixed(d)}${u} / 리그 평균 ${av(k).toFixed(d)}${u}`,act])};
 bad('gap','차 속도 부족',2,'%','부품 개발 예산 우선 배정');bad('q','예선 약세',1,'위','예선 세팅·드라이버 속도 훈련');bad('dnf','리타이어 과다',0,'%','부품 내구도·교체 주기 점검');bad('pit','피트 작업 느림',2,'초','피트 크루 훈련');bad('sd','랩 기복 큼',2,'%','일관성 훈련');
 if(me.up!=null&&me.up<0)o.push(['레이스에서 순위 하락',`출발 대비 평균 ${(-me.up).toFixed(1)}계단 하락`,'타이어 관리·피트 전략 점검']);
 const sc=dcSec(rs)[dcMy(m)];if(sc&&sc[0].length){const v=sc.map(dcAvg),i=v.indexOf(Math.max(...v));o.push([`약한 구간: 섹터 ${i+1}`,`최고 기록과 ${v[i].toFixed(2)}% 차이`,'해당 구간에 맞는 에어로·코너/제동 능력 보강'])}
 const car=dcCar(m).a;if(car.length&&car[car.length-1][1]<0)o.push([`차량 약점: ${car[car.length-1][0]}`,`리그 평균 ${car[car.length-1][1].toFixed(1)}`,'다음 설계 대상으로 지정']);
 return o}
function dcViewSum(rs,m,prev,pn){const get=a=>dcTeams(a).find(t=>t.i==dcMy(m)),me=get(rs),old=prev.length?get(prev):null;if(!me)return dcBox('시즌 요약',dcNeed);
 const M=[['평균 결승 순위','pos',1,-1],['평균 예선 순위','q',1,-1],['최속 랩 대비 %','gap',2,-1],['출발 대비 순위 상승','up',1,1],['평균 피트 시간(초)','pit',2,-1],['리타이어율 %','dnf',0,-1],['우승','win',0,1],['시상대','pod',0,1]];
 const rows=M.map(([n,k,d,dir])=>{const v=me[k],b=old&&old[k],df=v!=null&&b!=null?v-b:null;return[n,v==null?'–':v.toFixed(d),...(old?[b==null?'–':b.toFixed(d),df?`<b style="color:${df*dir>0?'#3ecf8e':'#ff6b5e'}">${df*dir>0?'개선':'악화'} ${Math.abs(df).toFixed(d)}</b>`:'–']:[])]});
 const todo=dcTodo(rs,m);
 return dcBox('🎯 다음 시즌 준비 과제',dcTable(['과제','근거','대응'],todo),'dc-k')+'<br>'+dcGrid([dcBox('누적 평균'+(old?` <span class="mut">시즌 ${pn}과 비교</span>`:''),dcTable(['지표','현재',...(old?['이전','변화']:[])],rows)),dcStand(rs,m)])}
function dcViewRound(rs,m,names){const my=dcMy(m);return dcBox('라운드별 지표 <span class="mut">출발→결승 · 두 드라이버</span>',dcTable(['경기','트랙','컴파운드 H·M·S','날씨',...names.map(dcName),'차 속도 격차 %','평균 피트(초)'],rs.slice().reverse().map(r=>{const a=r.all||[],mine=a.filter(c=>c.t==my),fb=Math.min(...a.map(c=>c.b).filter(v=>v>0)),mb=Math.min(...mine.map(c=>c.b).filter(v=>v>0));
 return['S'+r.s+' R'+r.r,r.trk,(r.cp||dcCp(r.id,r.s)).map(c=>'C'+c).join('·'),r.tt==null?'–':(r.wet?'비 ':'건조 ')+r.tt+'°',...names.map(n=>{const c=mine.find(c=>c.n==n);return c?`${c.g||c.q||'–'} → ${c.x?'R':c.p}`:'–'}),mb<1e9&&fb>0?((mb/fb-1)*100).toFixed(2):'–',dcAv(mine.flatMap(c=>c.pt||[]),2)]})))}
function dcViewTyre(rs,m,p){return dcGrid(dcIns(p,/타이어/))+dcBox('C1~C6 누적 · 우리 팀 <span class="mut">C1 가장 단단 ~ C6 가장 무름</span>',dcTyreTable(dcTyre(rs,dcMy(m))))+'<br>'+dcBox('C1~C6 누적 · 전체 팀',dcTyreTable(dcTyre(rs)))}
function dcViewTeam(rs,m){const T=dcTeams(rs);if(!T.length)return dcBox('팀 비교',dcNeed);const k=DC.sort,my=dcMy(m),nm=i=>i==my?`<b style="color:var(--ac)">★ ${dcTn(i)}</b>`:dcTn(i),f=(v,d)=>v==null?'–':v.toFixed(d),S=dcSec(rs);
 const M=[['pos','평균 순위',1,1],['q','평균 예선',1,1],['gap','속도 격차 %',2,1],['up','순위 상승',1,-1],['pit','피트(초)',2,1],['stop','피트 횟수',1,1],['sd','랩 편차 %',2,1],['dnf','리타이어 %',0,1]],dir=(M.find(x=>x[0]==k)||M[0])[3];
 T.sort((a,b)=>((a[k]??999*dir)-(b[k]??999*dir))*dir);
 return`<div class="dc-nav" style="margin-bottom:8px"><span class="mut">정렬</span>${M.map(([z,n])=>`<button class="${z==k?'on':''}" onclick="dcGo('sort','${z}')">${n}</button>`).join('')}</div>`
  +dcBox('팀 누적 성적표',dcTable(['#','팀','우승','시상대',...M.map(x=>x[1])],T.map((t,j)=>[j+1,nm(t.i),t.win,t.pod,...M.map(x=>f(t[x[0]],x[2]))])))+'<br>'
  +dcBox('섹터별 격차 % <span class="mut">낮을수록 빠름</span>',dcTable(['팀','섹터 1','섹터 2','섹터 3'],T.filter(t=>S[t.i]).map(t=>[nm(t.i),...S[t.i].map(a=>dcAv(a,2))])))}
function dcViewCar(rs,m,p){const my=dcMy(m),K=Object.keys(DC_CAR),H=rs.filter(r=>r.rd).slice(-10);
 const rel=m.drivers.map((d,i)=>{const a=rs.flatMap(r=>(r.all||[]).filter(c=>c.t==my&&c.n==d.name));return[dcName(d.name,i),a.length,a.filter(c=>c.x).length,a.length?Math.round((1-a.filter(c=>c.x).length/a.length)*100)+'%':'–',a.reduce((q,c)=>q+(c.pe||0),0),a.reduce((q,c)=>q+(c.pn||0),0)]});
 return dcGrid([dcCar(m).h,dcBox('신뢰성 · 실수',dcTable(['드라이버','출전','DNF','완주율','피트 실수','벌칙(초)'],rel),'dc-nar'),...dcIns(p,/장단점|개발|세팅/)])
  +dcBox('업데이트 효과 검증',dcTable(['경기','트랙',...K.map(k=>DC_CAR[k]),'평균 순위'],H.map((r,j)=>['S'+r.s+' R'+r.r,r.trk,...K.map(k=>{const v=r.rd[k];if(v==null)return'–';const df=j&&H[j-1].rd[k]!=null?v-H[j-1].rd[k]:0;return Math.round(v)+(df?` <b style="color:${df>0?'#3ecf8e':'#ff6b5e'}">${df>0?'▲':'▼'}${+Math.abs(df).toFixed(1)}</b>`:'')}),dcAv(r.d.filter(d=>!d.dnf&&d.pos).map(d=>d.pos),1)]).reverse()),'dc-sc')}
function dcGo(k,v){DC[k]=v;if(k=='sn')DC.ri=0;viewData()}
function viewData(){ensure();if(dcG().rep[0]?.key!=dcKey())dcAnalyze();const g=dcG(),m=ME(),lv=stLv(m,'ana'),SS=[...new Set(g.races.map(r=>r.s))],p=g.rep[0];
 if(DC.sn==null||(DC.sn!='all'&&!SS.includes(DC.sn)))DC.sn=SS.length?SS[SS.length-1]:'all';
 const R_=g.races.filter(r=>DC.sn=='all'||r.s==DC.sn),names=m.drivers.map(d=>d.name),lab=R_.map(x=>'S'+x.s+' R'+x.r),of=(x,n)=>x.d.find(d=>d.n==n)||{},btn=(on,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}">${t}</button>`;
 const D=dcDash(m,lv,R_,names,lab,of),more=a=>`<details ${DC.open[DC.tab]?'open':''} ontoggle="DC.open['${DC.tab}']=this.open"><summary>📂 상세 자료 보기</summary>${a}</details>`;
 DC.ri=Math.min(DC.ri,Math.max(0,R_.length-1));const x=R_[R_.length-1-DC.ri];let h='';
 if(DC.tab=='rnd'){let det='';if(x){const L=n=>of(x,n).laps||[],len=Math.max(0,...names.map(n=>L(n).length)),xl=[...Array(len)].map((_,j)=>(j+1)+'랩'),S=c=>names.map(n=>({n,v:L(n).map(l=>l[c]||0)}));
    det=`<div class="dc-nav" style="margin-bottom:10px">${R_.slice().reverse().slice(0,12).map((r,j)=>btn(j==DC.ri,`dcGo('ri',${j})`,'S'+r.s+' R'+r.r)).join('')}<b>${x.trk}</b></div>`+dcGrid([dcLine('랩타임 (초)',S(1),xl),dcLine('타이어 마모 %',S(2),xl),dcLine('랩별 순위',S(4),xl,true),
    dcBox('스틴트',dcTable(['드라이버','#','컴파운드','랩 수','랩당 마모'],x.d.flatMap(d=>(d.st||[]).map((s,j)=>[d.n,j+1,dcC(x,s.k),s.n,dcF(s.r,1)+'%']))),'dc-sc'),...x.d.map(d=>dcBox(d.n+' 프랙티스 세팅',dcTable(['회차','만족도','기록',...CS.map(c=>c[1])],(d.su||[]).map((l,j)=>[j+1,Math.round(l.sat),dcF(l.t),...CS.map(c=>Math.round(l.su[c[0]]))])),'dc-sc'))])}
   h=dcViewRound(R_,m,names)+'<br>'+D.rank+more(det)}
 else if(DC.tab=='tyre')h=dcViewTyre(R_,m,p);
 else if(DC.tab=='team')h=dcViewTeam(R_,m);
 else if(DC.tab=='drv'){const ab=dcBox('능력치 비교 '+names.map(dcName).join(' '),DC_ST.map(([k,t])=>m.drivers.slice(0,2).map((d,j)=>dcBar(j?'':t,0,Math.min(100,dcStat(d,k)),DC_C[j],dcStat(d,k))).join('')).join(''));
   h=D.tips+dcGrid([D.vs,ab])+D.tracks}
 else if(DC.tab=='car')h=dcViewCar(R_,m,p);
 else{const pn=DC.sn=='all'?null:SS[SS.indexOf(DC.sn)-1];h=dcViewSum(R_,m,pn?g.races.filter(r=>r.s==pn):[],pn)}
 const TABS=[['ov','시즌 분석','누적 평균과 다음 시즌 준비 과제'],['rnd','라운드 기록','경기별 지표 검증'],['tyre','타이어','C1~C6 컴파운드별 누적 성능'],['team','팀 비교','전 팀 성적 · 속도 · 섹터'],['drv','드라이버','두 선수의 누적 성적과 능력'],['car','차량·신뢰성','강점·약점, 고장, 업데이트 효과']];
 $('#app').innerHTML=`${DC_CSS}<div class="dc"><div class="dc-hd"><h2>📊 데이터센터</h2><span class="mut">분석가 ${lv} · ${R_.length}경기 기록</span><span class="r dc-nav">${['all',...SS].map(v=>btn(v==DC.sn,`dcGo('sn',${v=='all'?"'all'":v})`,v=='all'?'전체':'시즌 '+v)).join('')}</span><button onclick="dcCsv()">📤 CSV 내보내기</button></div><div class="dc-nav">${TABS.map(([k,n])=>btn(k==DC.tab,`dcGo('tab','${k}')`,n)).join('')}</div><p class="dc-desc">${(TABS.find(t=>t[0]==DC.tab)||TABS[0])[2]}</p>${h}</div>`;
 injectNav('fac','data')}

function dcCsv(){const rows=[['시즌','라운드','트랙','팀','드라이버','예선','순위','리타이어','베스트랩','평균랩','랩편차','스틴트(타이어:랩)']];dcG().races.forEach(r=>(r.all||[]).forEach(c=>rows.push([r.s,r.r,r.trk,c.t>=0?dcTn(c.t):'',c.n,c.q||'',c.p,c.x,c.b,c.a,c.sd,c.st.map(z=>dcC(r,z[0])+':'+z[1]).join(' ')])));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}));a.download='datacenter.csv';a.click();URL.revokeObjectURL(a.href)}
