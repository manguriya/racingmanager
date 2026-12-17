/* ---------- prep ---------- */
/* ---------- race weekend: practice · qualifying · strategy ---------- */
const life=c=>Math.max(0,Math.min(100,100-c.wear));
const lifeCol=v=>`hsl(${Math.round(Math.max(0,Math.min(100,v))*1.25)},80%,${v<25?58:52}%)`;
const lifeBar=(v,w=60)=>`<span class="bar" style="width:${w}px"><i style="width:${Math.max(0,Math.min(100,v))}%;background:${lifeCol(v)}"></i></span>`;
const lifeTx=(v,p=1)=>`<b style="color:${lifeCol(v)}">${v<15?'⚠':''}${Math.round(v)}${p?'%':''}</b>`;
const FQ=s=>Math.floor(s/60)+':'+(s%60).toFixed(3).padStart(6,'0');
const wx0=()=>G.plan[0]||0,qRef=()=>TK().km*25.5;
const PUSH={safe:['안전',-1.5,.015,2.2],norm:['보통',0,.05,3.2],att:['공격',2.2,.13,4.6]};
const entTag=x=>{const t=G.teams[x.ti];return{t,d:t.drivers[x.di],num:x.ti*2+x.di+1}};
function qCalc(t,d,o){const wt=wetTyre(o.rain),wet=!!wt,tire=wt||o.tire,con=(d.con??50)/100,cm=cmpOf(d)/100,P=PUSH[o.push];
const sc=t.car*.6+d.pace+(d.cor??d.pace)*.08+(d.brk??d.pace)*.04+(o.set||0)*.1+(o.qb||0)*.8-famQ(t,d)+P[1]-(o.used?TSC.usedQ:0)+({S:2.5,M:0,H:-2.5,I:0,W:0}[tire])+(wet?((d.wet??50)-50)*.12:0)+proEff(t,d)*PRO.quali+rnd(-1,1)*(1.5-con)*P[3];
const err=Math.random()<P[2]*(1-PRO.err*proEff(t,d)/100)*(1.5-cm)*(1-(o.qb||0)*.12),e=err?rnd(5,12):0;
return{t:qRef()*(1+(118-(sc-e))*.0011)*(1+o.rain*.1)/Math.pow((1-tyrePen(tire,o.rain,d.wet))*(tire=='I'||tire=='W'?TIRE[tire].g:1),LEXP)/Math.pow(1-tempPen(tire,wxFore(1)),LEXP),err,tire}}
function newWk(){const n=TK().l;wxNew(TK(),n);
const q={seg:0,ps:[['S','norm'],['S','norm']],e:[]};G.teams.forEach((t,ti)=>t.drivers.forEach((d,di)=>q.e.push({ti,di,t:[null,null,null],er:[false,false,false],tr:['','','']})));
const b=()=>rnd(-.25,.25);G.wk={race:G.race,ph:'fp',fp:0,fpp:['set','set'],fpRes:null,set:[0,0],qb:[0,0],kn:proStartKn(),bias:{S:b(),M:b(),H:b(),I:b(),W:b()},sp:[[],[]],spInit:false,q};G.pick=['M','M'];save()}
function prep(){if(!G.wk||G.wk.race!=G.race)newWk();wkGo()}
function wkGo(k){const w=G.wk;k=k||w.ph;if(k=='fp'&&w.q.seg>0)k='q';if(k=='st'&&w.q.seg<3)k='q';w.ph=k;buildTrack(TI(G.cal[G.race%RACES]));({fp:fpView,q:qView,st:prepView})[k]()}
const wkHead=t=>`<div class="top"><h1>R${G.race+1} ${TK().n} · ${t}</h1><div>${WX(wx0(),wxCloudF(1))}${wx0()?' '+mmFmt(wxMM(wx0())):''} · 노면 ${Math.round(wxFore(1))}° <button onclick="hub()">← 본부</button></div></div>`;
const wkTabs=cur=>{const w=G.wk,ok={fp:w.q.seg==0,q:true,st:w.q.seg>=3};return`<div class="cp" style="margin-bottom:10px">${[['fp','① 프랙티스'],['q','② 예선'],['st','③ 전략 · 레이스']].map(([k,n])=>`<button class="${cur==k?'on':''}" ${ok[k]?'':'disabled'} onclick="wkGo('${k}')">${n}</button>`).join('')}</div>`};
/* --- practice --- */
const FPP=[['set','세팅 개선','차량 세팅 진행도 +10~16 (예선·경기 속도 보너스) · 드라이버 피드백이 가장 정확'],['qs','예선 시뮬','예선 실수 위험 감소 + 예선 기록 보너스 (최대 3단계)'],['S','소프트 테스트','소프트 마모 데이터 +1'],['M','미디움 테스트','미디움 마모 데이터 +1'],['H','하드 테스트','하드 마모 데이터 +1'],['I','인터 테스트','인터 마모 데이터 +1'],['W','웨트 테스트','웨트 마모 데이터 +1']];
function fpPick(i,k){G.wk.fpp[i]=k;fpView()}
function fpRun(){const w=G.wk,rain=wx0();if(w.fp>=3)return;tsReturnUpTo(w.fp);tsFpFix();const res=[];
G.teams.forEach((t,ti)=>t.drivers.forEach((d,di)=>{let tire,push='norm',set=0,qb=0,prog='';const p=t.me?w.fpp[di]:null;
if(t.me){prog=p;set=csEff(di);qb=w.qb[di];tire=p=='set'?'M':p=='qs'?'S':p;if(p=='qs')push='att'}else tire=tsPickDry(ti,di,pick(['S','M','M','H']));
const used=!(t.me&&p=='set')&&tsIsUsed(ti,di,wetTyre(rain)||tire),r=qCalc(t,d,{rain,tire,push,set,qb,used});res.push({ti,di,t:r.t*(1+rnd(0,.012)),tire:r.tire,prog});
if(!(t.me&&p=='set'))tsUse(ti,di,r.tire);if(t.me){famGain(di,CF.fp);if(p=='set')w.set[di]=Math.min(100,w.set[di]+Math.round((rnd(11,16)*(2-specF(t.st.ana))+proOf(d.name)*PRO.set+(stLv(t,'re'+di)-50)*.04)*(1-w.set[di]/160)));else{w.set[di]=Math.min(100,w.set[di]+3);if(p=='qs')w.qb[di]=Math.min(3,w.qb[di]+1);else w.kn[p]=Math.min(3,(w.kn[p]||0)+1+(Math.random()<(stLv(t,'ana')-50)/100?1:0))}}}));
res.sort((a,b)=>a.t-b.t);csFpDone(res);w.fpRes=res;(w.wf||(w.wf=[]))[w.fp]=!!wetTyre(rain);w.fp++;save();fpView()}
function fpTable(res){const b=res[0].t;return`<table><tr><th>#<th>드라이버<th>팀<th>기록<th>격차<th>타이어</tr>${res.map((x,i)=>{const{t,d}=entTag(x);return`<tr class="${t.me?'me':''}"><td>${i+1}<td>${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}<td>${FQ(x.t)}<td>${i?'+'+(x.t-b).toFixed(3):''}<td>${tg({tire:x.tire})}</tr>`}).join('')}</table>`}
function fpView(){const w=G.wk,me=ME(),n=w.fp,done=n>=3,bar=(v,c)=>`<span class="bar" style="width:80px"><i style="width:${v}%;background:${c}"></i></span>`;
$('#app').innerHTML=`${wkHead('프랙티스')}${wkTabs('fp')}
<div class="row"><div class="card"><h3>${done?'프랙티스 종료 (3/3)':'FP'+(n+1)+' 프로그램 선택 ('+n+'/3 완료)'}</h3>
${me.drivers.map((d,i)=>`<p style="margin:6px 0 4px"><b>#${i+1} ${d.name}</b></p><div class="cp">${FPP.map(([k,nm,ds])=>{const tk=tsFpTyre(k);return`<button class="${w.fpp[i]==k?'on':''}" title="${ds}${tk?' · 새 세트 1개 사용 (남음 '+tsLeft(i,tk)+')':' · 세트를 쓰지 않음'}" ${done||tsFpOut(i,k)?'disabled':''} onclick="fpPick(${i},'${k}')">${nm}${tk?` <span class="mut">${tsLeft(i,tk)}</span>`:''}</button>`}).join('')}</div><p class="mut" style="font-size:12px;margin:0 0 6px">${FPP.find(p=>p[0]==w.fpp[i])[2]}</p>`).join('')}
<button class="big" ${done?'disabled':''} onclick="fpRun()">▶ FP${Math.min(3,n+1)} 진행</button> <button onclick="wkGo('q')">${done?'예선으로 →':'건너뛰고 예선으로 →'}</button>
<h3>누적 준비도</h3>${me.drivers.map((d,i)=>`<div class="pr"><b>${d.name.split(' ')[0]}</b><span class="mut">세팅</span>${bar(w.set[i],'#f5b942')}<span>${w.set[i]}%</span><span class="mut">예선 연습</span><span>${w.qb[i]}/3</span></div>`).join('')}
${tsCardHTML()}${tsRetHTML()}
${partsCard()}
<div class="pr"><b>트랙 숙련도</b>${ME().drivers.map(d=>`<span>${d.name} ${bar(Math.round(proOf(d.name)),'#4cc38a')}</span>`).join('')}</div>
<div class="pr"><b>타이어 데이터</b>${Object.keys(TIRE).map(k=>`<span>${tg({tire:k})} ${bar(Math.round((w.kn[k]||0)/3*100),'#6fd3ff')}</span>`).join('')}</div>
<p class="mut" style="font-size:12px">세팅 개선 진행도와 아래 '차량 세팅'의 완성도(숨은 이상값과의 차이)가 합쳐져 경기 중 그립(최대 약 +1.5%)과 예선 기록에, 타이어 데이터는 전략 설정의 마모 예측 정확도에 반영됩니다. 세션은 총 3번이라 무엇에 집중할지 선택해야 합니다.</p></div>
<div class="card"><h3>${w.fpRes?'FP'+n+' 기록':'기록 없음'}</h3>${w.fpRes?fpTable(w.fpRes):'<p class="mut">세션을 진행하면 전 팀의 기록이 표시됩니다.</p>'}</div></div>`}
/* --- qualifying --- */
const qCut=()=>{const c=Math.round(G.teams.length*2/4);return[c,c]};
function qRun(){const w=G.wk,q=w.q,s=q.seg;if(s>2)return;if(s==0)tsReturnUpTo(3);const part=q.e.filter(x=>x.out==null||x.out>=s),rain=wx0();
part.forEach(x=>{const t=G.teams[x.ti],d=t.drivers[x.di];let tire,push;if(t.me){tire=q.ps[x.di][0];push=q.ps[x.di][1];if(!wetTyre(rain)){tire=tsPickDry(x.ti,x.di,tire);q.ps[x.di][0]=tire}}else{tire=AIQ()>=2?(wetTyre(rain)||'S'):(Math.random()<.8?'S':'M');if(!wetTyre(rain))tire=tsPickDry(x.ti,x.di,tire);push=pick(['norm','norm','norm','att','att','safe'])}
const used=tsIsUsed(x.ti,x.di,wetTyre(rain)||tire),r=qCalc(t,d,{rain,tire,push,set:t.me?csEff(x.di):aiSet(t,x.di),qb:t.me?w.qb[x.di]:0,used});tsUse(x.ti,x.di,r.tire);x.t[s]=r.t;x.er[s]=r.err;x.tr[s]=r.tire});
if(s<2)[...part].sort((a,b)=>b.t[s]-a.t[s]).slice(0,qCut()[s]).forEach(x=>x.out=s);q.seg++;if(q.seg>=3)tsQualiEnd()}
function qGrid(){const key=x=>x.out==null?[0,x.t[2]]:[x.out==1?1:2,x.t[x.out]];return[...G.wk.q.e].sort((a,b)=>{const A=key(a),B=key(b);return A[0]-B[0]||A[1]-B[1]})}
const buildGrid=()=>{const g=qGrid().map(x=>{const t=G.teams[x.ti];return{team:t,drv:t.drivers[x.di],num:x.ti*2+x.di+1,str:0,pl:!!t.me,di:x.di}});
 /* 엔진 사용 횟수 초과 → 그리드 페널티: 내 드라이버를 엔진 초과 수만큼 뒤로 (parts.js engPenalty) */
 for(const di of [0,1]){const n=engPenalty(di),k=g.findIndex(c=>c.pl&&c.di==di);if(n>0&&k>=0){const [c]=g.splice(k,1);c.gp=Math.min(n,g.length-k);g.splice(Math.min(g.length,k+n),0,c)}}
 return g};
function qSet(i,j,v){G.wk.q.ps[i][j]=v;qView()}
function qGo(){qRun();save();qView()}
function qAuto(){const q=G.wk.q;while(q.seg<3)qRun();save();qView()}
function qView(){const w=G.wk,q=w.q,s=q.seg,wet=!!wetTyre(wx0()),SN=['Q1','Q2','Q3'],last=s-1,me=ME(),N=G.teams.length*2,cut=qCut();
let tbl='<p class="mut">아직 기록이 없습니다.</p>';
if(s>0){const l=q.e.filter(x=>x.t[last]!=null).sort((a,b)=>a.t[last]-b.t[last]),ct=last<2?cut[last]:0,b=l[0].t[last];
tbl=`<table><tr><th>#<th>드라이버<th>팀<th>기록<th>격차<th>타이어<th></tr>${l.map((x,i)=>{const{t,d}=entTag(x),el=x.out===last;return`<tr class="${t.me?'me':''}" style="${el?'color:#e5604d;':''}${ct&&i==l.length-ct?'border-top:2px dashed #e5604d;':''}"><td>${i+1}<td>${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}<td>${FQ(x.t[last])}<td>${i?'+'+(x.t[last]-b).toFixed(3):''}<td>${tg({tire:x.tr[last]})}<td>${x.er[last]?'⚠ 실수 ':''}${el?'탈락':''}</tr>`}).join('')}</table>`}
let ctl;
if(s<3){ctl=`<h3>${SN[s]} 설정</h3><p class="mut" style="font-size:12px">Q1 ${N}대 → ${cut[0]}대 탈락 · Q2 ${N-cut[0]}대 → ${cut[1]}대 탈락 · Q3 ${N-cut[0]-cut[1]}대 폴 결정</p>`+tsCardHTML()+(s==0?tsRetHTML():'')+me.drivers.map((d,i)=>{const x=q.e.find(e=>e.ti==0&&e.di==i);if(!(x.out==null||x.out>=s))return`<p><b>#${i+1} ${d.name}</b> <span class="mut">${SN[x.out]} 탈락 · 그리드 확정</span></p>`;
const ps=q.ps[i],P=PUSH[ps[1]],risk=Math.round(P[2]*(1.5-cmpOf(d)/100)*(1-w.qb[i]*.12)*100);
return`<p style="margin:6px 0 4px"><b>#${i+1} ${d.name}</b></p><div class="cp"><span class="mut">타이어</span>${wet?`<span>🌧 우천 — ${TIRE[wetTyre(wx0())].n} 자동 장착</span>`:['S','M'].map(k=>`<button class="${ps[0]==k?'on':''}" ${tsLeft(i,k)<=0?'disabled':''} onclick="qSet(${i},0,'${k}')">${TIRE[k].n} <span class="mut">${tsLeft(i,k)}</span></button>`).join('')}</div><div class="cp"><span class="mut">주행</span>${Object.keys(PUSH).map(k=>`<button class="${ps[1]==k?'on':''}" onclick="qSet(${i},1,'${k}')">${PUSH[k][0]}</button>`).join('')} <span class="mut">실수 위험 약 ${risk}%</span></div>`}).join('')+`<p><button class="big" onclick="qlWatch()">📺 ${SN[s]} 관전</button> <button onclick="qGo()">▶ 바로 결과</button> <button onclick="qAuto()">나머지 자동 진행</button></p>`}
else{const g=qGrid().map(entTag);ctl=`<h3>예선 종료</h3><p>🏁 폴 포지션: <b>${g[0].d.name}</b> (${g[0].t.name})</p><p class="mut">내 드라이버: ${me.drivers.map((d,i)=>'P'+(qGrid().findIndex(x=>x.ti==0&&x.di==i)+1)).join(' · ')}</p><button class="big" onclick="wkGo('st')">③ 전략 설정 →</button>`}
$('#app').innerHTML=`${wkHead('예선')}${wkTabs('q')}<div class="row"><div class="card"><h3>${s>0?SN[last]+' 결과':'예선 결과'}</h3>${tbl}</div><div class="card">${ctl}</div></div>`}
/* --- strategy: wear/lap-time estimate --- */
const LAPREF=()=>TL/135,LEXP=2;
const pitBase=t=>1.3+(100-t.pc.gun)*.016+(100-t.pc.jack)*.006+(100-t.pc.rel)*.004+(.02+.14*(1-avg(t.pc)/100))*1.8;
const pitLoss=t=>TL*.0048+pitBase(t)-1;
const wpl=(d,t,tire,rain,tt)=>twFactor(tt)*(d.tr=='공격형'?1.1:d.tr=='안정형'?.9:1)*(TL/1900)*TW.w*TIRE[tire].w*tyreWearK(tire,rain)*1.06*(1.25-d.tm*.005)*(1.1-t.rd.chs*.002);
const wplB=(d,t,tire,rain,tt)=>wpl(d,t,tire,rain,tt)*(1+(G.wk.bias[tire]||0)*(1-(G.wk.kn[tire]||0)/3));
const gripE=(tire,wear,rain,d,tt)=>{const u=wear/100,pen=tyrePen(tire,rain,d.wet);return TIRE[tire].g*(1-tempPen(tire,tt))*(1-pen)*(1-Math.min(.45,.06*u+.22*u*u*u+(wear>75?(wear-75)*.006:0)))};
function simPlan(di,start,stops){const t=ME(),d=t.drivers[di],n=TK().l,sup=1+csEff(di)*.00012,st=[...stops].sort((a,b)=>a.l-b.l);let tire=start,wear=0,tm=0;const rows=[];
for(let l=1;l<=n;l++){const rain=G.plan[l-1]||0;tm+=LAPREF()/Math.pow(gripE(tire,wear,rain,d,wxFore(l))*sup,LEXP);wear=Math.min(100,wear+wplB(d,t,tire,rain,wxFore(l)));const s=l<n?st.find(s=>s.l==l):null;rows.push({l,tire,life:100-wear,pit:!!s});if(s){tm+=pitLoss(t);tire=s.t;wear=0}}
return{rows,tm}}
function bestPlan(di,k,free){const n=TK().l,T=Object.keys(TIRE),sets=[];if(k==0)sets.push([]);
for(let a=2;a<n;a++){if(k==null||k==1)sets.push([a]);if(k==null||k==2)for(let b=a+2;b<n;b++)sets.push([a,b])}
let best={tm:1e12};for(const ls of sets)for(let m=0;m<Math.pow(T.length,ls.length+1);m++){const tr=[];let z=m;for(let j=0;j<=ls.length;j++){tr.push(T[z%T.length]);z=Math.floor(z/T.length)}
if(ls.length&&!cmpValid(tr))continue;const stops=ls.map((l,j)=>({l,t:tr[j+1]}));if(!free&&tsOver(di,tr[0],stops).length)continue;const r=simPlan(di,tr[0],stops);if(r.tm<best.tm)best={tm:r.tm,start:tr[0],stops}}
if(best.tm>=1e12&&!free)return bestPlan(di,k,true);return best}
function spDone(){G.wk.sp.forEach(s=>s.sort((a,b)=>a.l-b.l));save();prepView()}
function spAdd(i){const s=G.wk.sp[i],n=TK().l;if(s.length>=3)return;const t0=Math.round(n*(s.length+1)/(s.length+2)),ok=l=>l>=2&&l<n&&!s.some(y=>Math.abs(y.l-l)<2);let l=-1;for(let k=0;k<n&&l<0;k++){if(ok(t0-k))l=t0-k;else if(ok(t0+k))l=t0+k}if(l>0)s.push({l,t:'M'});spDone()}
function spEdit(i,k,op,v){const s=G.wk.sp[i],n=TK().l;if(op=='del')s.splice(k,1);else if(op=='tire')s[k].t=v;else{const nl=Math.max(2,Math.min(n-1,s[k].l+v));if(!s.some((y,j)=>j!=k&&Math.abs(y.l-nl)<2))s[k].l=nl}spDone()}
function spPreset(i,k){const b=bestPlan(i,k);if(!b.start)return;G.pick[i]=b.start;G.wk.sp[i]=b.stops.map(s=>({...s}));spDone()}
const stripH=r=>`<div style="display:flex;gap:2px;margin:6px 0">${r.rows.map((x,i)=>{const first=!i||r.rows[i-1].pit;return`<div style="flex:1;min-width:0;text-align:center;font-size:10px" title="랩 ${x.l} 종료 시 잔량 ${Math.round(x.life)}%"><div style="height:16px">${first?tg({tire:x.tire}):''}</div><div style="height:20px;border-radius:3px;background:${lifeCol(x.life)};border-top:3px solid ${TIRE[x.tire].c};${x.pit?'border-right:3px solid #fff;':''}color:#111;line-height:17px;font-weight:700">${Math.round(x.life)}</div><div class="mut">${x.l}</div></div>`}).join('')}</div>`;
function prepView(){const w=G.wk,me=ME(),K0=K;G.grid=buildGrid();const g=G.grid,gq=qGrid();
if(!w.spInit){w.spInit=true;[0,1].forEach(i=>{const b=bestPlan(i,null);if(b.start){G.pick[i]=b.start;w.sp[i]=b.stops.map(s=>({...s}))}});save()}
const d0=me.drivers[0],tp=`<table class="stt"><tr><th>타이어<th>그립 · 적정 온도<th>랩당 마모(예측)<th>수명<th>데이터${me.drivers.map((d,i)=>`<th title="${E(d.name)} 남은 새 세트">#${i+1} 세트`).join('')}</tr>${Object.keys(TIRE).map(k=>{const v=wplB(d0,me,k,k=='W'?.9:k=='I'?.4:0,wxForeAvg()),kn=w.kn[k]||0;return`<tr><td><img class="tyre" src="${tyreImg(k)}" alt=""> ${TIRE[k].n}<td>${TIRE[k].g.toFixed(2)} <span class="mut">· ${TIRE[k].opt?TIRE[k].opt.join('~')+'°':'비'}</span><td>${v.toFixed(1)}% <span class="mut">(±${Math.round(25*(1-kn/3))}%)</span><td>약 ${Math.floor(100/v)}랩<td>${Math.round(kn/3*100)}%${me.drivers.map((d,i)=>`<td>${tsPips(i,k)} <span class="mut">${tsLeft(i,k)}/${TSET[k]}</span>`).join('')}</tr>`}).join('')}</table>`;
const pl=me.drivers.map((d,i)=>{const gi=g.findIndex(c=>c.pl&&c.di==i),sp=w.sp[i],r=simPlan(i,G.pick[i],sp),b=bestPlan(i,null),low=Math.min(...r.rows.map(x=>x.life)),dl=(r.tm-b.tm)*K0+(sp.length<RULES.pit.min?RULES.pit.s:0)+(cmpValid([G.pick[i],...sp.map(s=>s.t)])?0:RULES.cmp.s);
return`<div class="card" style="background:#0f1628;margin-bottom:10px"><div class="top" style="padding-bottom:6px;margin-bottom:6px"><b>#${i+1} ${d.name} <span class="mut">그리드 P${gi+1}</span>${cmpValid([G.pick[i],...sp.map(s=>s.t)])?'':' <span style="color:#ff9a4d">⚠ 컴파운드 2종 필요</span>'}${tsWarn(i,G.pick[i],sp)}</b><span>${dl<.05?'<b style="color:#4cc38a">추천 전략</b>':'추천 대비 <b style="color:#e5604d">+'+dl.toFixed(1)+'s</b>'}</span></div>
<div class="cp"><span class="mut">시작 타이어</span>${Object.keys(TIRE).map(k=>`<button class="${G.pick[i]==k?'on':''}" onclick="G.pick[${i}]='${k}';spDone()">${TIRE[k].n} <span class="mut">${tsLeft(i,k)}</span></button>`).join('')}</div>
${sp.map((s,k)=>`<div class="cp"><span class="mut">피트 ${k+1}</span> 랩 <button onclick="spEdit(${i},${k},'lap',-1)">−</button><b>${s.l}</b><button onclick="spEdit(${i},${k},'lap',1)">＋</button> 종료 시 → ${Object.keys(TIRE).map(t=>`<button class="${s.t==t?'on':''}" onclick="spEdit(${i},${k},'tire','${t}')">${t}</button>`).join('')}<button onclick="spEdit(${i},${k},'del')">✕</button></div>`).join('')||'<p style="margin:4px 0;color:#e5604d">피트스톱 없음 — 의무 피트 미이행 시 +${RULES.pit.s}초</p>'}
<div class="cp"><button ${sp.length>=3?'disabled':''} onclick="spAdd(${i})">＋ 피트 추가</button><span class="mut">프리셋</span><button onclick="spPreset(${i},null)">자동 추천</button><button onclick="spPreset(${i},0)">노스톱</button><button onclick="spPreset(${i},1)">1스톱</button><button onclick="spPreset(${i},2)">2스톱</button></div>
${stripH(r)}<p class="mut" style="font-size:12px;margin:0">타이어 잔량 예측 (낮을수록 붉게) · 최저 ${lifeTx(low)}${low<15?' <span style="color:#e5604d">— 한계 근접, 피트 시점을 앞당기세요</span>':''}</p></div>`}).join('');
const ok=tsAllOK(),rows=gq.map((x,i)=>{const{t,d,num}=entTag(x);return`<tr class="${t.me?'me':''}" title="${E(t.name)}"><td>${i+1}<td><span class="dot" style="background:${t.color}"></span> <span class="mut">${num}</span> ${d.name}<td>${FQ(x.t[x.out==null?2:x.out])}</tr>`}).join('');
$('#app').innerHTML=`${wkHead('전략 · 스타팅 그리드')}${wkTabs('st')}
<div class="stv"><div class="stv-l"><div class="card"><h3>스타팅 그리드</h3><table class="stg"><tr><th>P<th>드라이버<th>예선</tr>${rows}</table></div></div>
<div class="stv-r"><div class="stv-i"><div class="card"><h3>타이어 · 남은 세트</h3>${tp}<p class="mut" style="font-size:11px;margin:4px 0 0">${TK().l}랩 · 타이어 마모 <b>×${TW.w.toFixed(2)}</b> (급코너 ${Math.round(TW.hi*100)}% · 코너 ${TW.cn}개 · 노면 ×${TW.ab}) · 노면 평균 ${Math.round(wxForeAvg())}° → 온도 마모 <b>×${twFactor(wxForeAvg()).toFixed(2)}</b> · 세트: 예선 출전·타이어 테스트마다 1개, 레이스는 시작·피트인마다 1개</p></div>
<div class="card"><h3>랩별 날씨 예보</h3>${fcHTML(1)}</div></div>
<div class="card"><div class="stv-h"><h3>피트스톱 전략 <span class="mut" style="font-size:12px">(경기 중에도 수동 변경 가능)</span></h3><span class="sp"></span>${ok?'':'<span style="color:#ff9a4d;font-size:12px">세트가 부족한 전략이 있어요</span> <button onclick="tsFixAll()">⚙ 남은 세트에 맞게 자동 보정</button>'}<button class="big" ${ok?'':'disabled'} onclick="startRace()">🏁 레이스 시작</button></div><div class="sp2">${pl}</div></div>
<details class="card stv-rule"><summary><b>레이스 규정</b> <span class="mut" style="font-size:12px">(펼치기)</span></summary>${rulesHTML().replace('<h3>레이스 규정</h3>','')}</details></div></div>`}


/* ================= AI 지능 (난이도 iq: 0 쉬움 · 1 보통 = 예전과 같은 동작 · 2 어려움) =================
   난이도는 AI의 '속도'가 아니라 '판단'을 바꾼다. iq 1 은 예전 코드와 똑같이 움직인다.
   - 출발 타이어·피트 랩: iq 2 는 내 전략 추천(bestPlan)과 같은 예측 모델로 AI 팀·드라이버마다 최적 전략을 계산한다
   - 세팅: iq 2 는 분석가·엔지니어 수준에 따른 세팅 보너스(csEff 와 같은 단위)를 받는다
   - 개발: 경기 중 개발 · 시즌 사이 투자(부품·크루·스태프·드라이버)를 iq 에 따라 다르게 한다 */
const AIQ=()=>{try{return DM().iq??1}catch(e){return 1}};
function aiSet(t,di){const q=AIQ();if(q<2||!G.wk||!t||!t.st)return 0;
 const a=G.wk.ais||(G.wk.ais={}),k=t.name+di;
 if(a[k]==null){const sk=((t.st['re'+di]??50)+(t.st.ana??50))/2;a[k]=Math.round(Math.max(0,Math.min(90,18+sk*.5+rnd(-10,10))))}
 return a[k]}
function aiSim(t,d,sup,start,stops){const n=TK().l,st=[...stops].sort((a,b)=>a.l-b.l);let tire=start,wear=0,tm=0;
 for(let l=1;l<=n;l++){const rain=G.plan[l-1]||0,tt=wxFore(l);tm+=LAPREF()/Math.pow(gripE(tire,wear,rain,d,tt)*sup,LEXP);
  wear=Math.min(100,wear+wpl(d,t,tire,rain,tt));const s=l<n?st.find(s=>s.l==l):null;if(s){tm+=pitLoss(t);tire=s.t;wear=0}}
 return tm}
function aiBest(t,d,di){const n=TK().l,sup=1+aiSet(t,di)*.00012,wet=Math.max(0,...(G.plan||[0]))>.15,T=wet?Object.keys(TIRE):['S','M','H'],
 kmin=Math.max(0,RULES.pit.min),step=Math.max(1,Math.round(n/12)),sets=[];
 if(kmin==0)sets.push([]);
 for(let a=2;a<n;a+=step){if(kmin<=1)sets.push([a]);if(n>=8)for(let b=a+2*step;b<n;b+=step)sets.push([a,b])}
 let best={tm:1e12,start:'M',stops:[]};
 for(const ls of sets)for(let m=0;m<Math.pow(T.length,ls.length+1);m++){const tr=[];let z=m;for(let j=0;j<=ls.length;j++){tr.push(T[z%T.length]);z=Math.floor(z/T.length)}
  if(!cmpValid(tr))continue;const stops=ls.map((l,j)=>({l,t:tr[j+1]})),tm=aiSim(t,d,sup,tr[0],stops);if(tm<best.tm)best={tm,start:tr[0],stops}}
 if(best.tm>=1e12)return null;
 /* 모든 AI 가 같은 랩에 몰리지 않도록 ±1랩 흔든다 (피트 간격 2랩 이상 유지) */
 const out=[];best.stops.slice().sort((a,b)=>a.l-b.l).forEach(s=>{let l=Math.max(2,Math.min(n-1,s.l+Math.round(rnd(-1,1))));
  const prev=out.length?out[out.length-1].l:-9;if(l-prev<2)l=prev+2;if(l<=n-1)out.push({...s,l})});
 best.stops=out;return best}
function aiInit(c,plan){if(AIQ()<2||!G||!G.wk||!G.plan)return null;
 try{if(wetTyre(plan[0]))return null;const C=G.wk.aip||(G.wk.aip={}),key=c.team.name+'|'+c.di;
  if(C[key]!==undefined)return C[key];return C[key]=aiBest(c.team,c.drv,c.di)}catch(e){return null}}
/* 지금까지의 랩당 마모 */
const aiRate=c=>c.age>0?c.wear/c.age:(TIRE[c.tire]?TIRE[c.tire].w:6);
/* 남은 랩을 버틸 수 있는 가장 빠른 마른 타이어 */
function aiNextTyre(c,rem){const base=TIRE[c.tire]?TIRE[c.tire].w:6,k=aiRate(c)/base,used=cmpUsed(c);
 for(const t of['S','M','H'])if(k*TIRE[t].w*rem<=88&&cmpValid([...used,t]))return t;
 return cmpValid([...used,'H'])?'H':cmpPick(c,rem)}
/* 이번 랩 끝에 피트로 들어갈까 (계획된 피트는 race.js 가 따로 처리) */
function aiPitNow(c,rem,sc){const TH={S:50,M:58,H:66,I:60,W:65}[c.tire]||58,q=c.aiq??1;
 if(q<=0)return c.wear>TH+rnd(0,16)||(sc&&c.wear>45);
 if(q==1)return c.wear>TH+rnd(0,8)||(sc&&c.wear>35);
 if(sc&&c.wear>25&&c.age>3&&c.stops<3)return true;/* 세이프티카: 싸게 갈아탄다 */
 if(c.wear>86)return true;/* 계획과 달리 너무 닳았다 */
 if(c.aiSp&&c.aiSp.some(s=>!s.done))return false;/* 계획이 남아 있으면 계획대로 */
 return c.wear>45&&c.wear+aiRate(c)*rem>97}/* 계획이 없으면 '완주 못 할 것 같을 때' 들어간다 */
/* 경기 중 개발: iq 1 = 예전과 같음 */
function aiRdTick(t){const q=AIQ(),pr=(.35+t.st.eng/250)*(q<=0?.75:q>=2?1.15:1);if(Math.random()>=pr)return;
 const P=Object.keys(PART),p=q>=2?P.map(k=>[k,99-t.rd[k]+rnd(0,6)]).sort((a,b)=>b[1]-a[1])[0][0]:pick(P);
 t.rd[p]=Math.min(99,t.rd[p]+(q>=2&&Math.random()<.4?2:1))}
/* 시즌 사이 성장: iq 1 = 예전과 같음 (부품 2개 무작위 +1~4 · 크루 1개 +3) */
function aiSeasonGrow(t){const q=AIQ(),P=Object.keys(PART),C=Object.keys(CREW);
 if(q<2){for(let k=0;k<(q<=0?1:2);k++){const p=pick(P);t.rd[p]=Math.min(99,t.rd[p]+Math.round(rnd(1,4)))}const c=pick(C);t.pc[c]=Math.min(99,t.pc[c]+3);return}
 const low=(o,ks)=>ks.slice().sort((a,b)=>o[a]-o[b]);
 low(t.rd,P).slice(0,2).forEach(p=>{t.rd[p]=Math.min(99,t.rd[p]+Math.round(rnd(1,4)))});
 {const c=low(t.pc,C)[0];t.pc[c]=Math.min(99,t.pc[c]+3)}
 if(t.st){const ks=['eng','mech','pu','ch','ana'].filter(k=>typeof t.st[k]=='number');if(ks.length){const k=low(t.st,ks)[0];t.st[k]=Math.min(99,t.st[k]+3)}}
 (t.drivers||[]).forEach(d=>{if(!d)return;const ks=['brk','cor','ovt','def','wet','st','con','cmp','ene'].filter(k=>typeof d[k]=='number');low(d,ks).slice(0,2).forEach(k=>{d[k]=Math.min(95,d[k]+1)})})}
