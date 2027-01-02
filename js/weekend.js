/* ---------- prep ---------- */
/* ---------- race weekend: practice · qualifying · strategy ---------- */
const life=c=>Math.max(0,Math.min(100,100-c.wear));
const lifeCol=v=>`hsl(${Math.round(Math.max(0,Math.min(100,v))*1.25)},80%,${v<25?58:52}%)`;
const lifeBar=(v,w=60)=>`<span class="bar" style="width:${w}px"><i style="width:${Math.max(0,Math.min(100,v))}%;background:${lifeCol(v)}"></i></span>`;
const lifeTx=(v,p=1)=>`<b style="color:${lifeCol(v)}">${v<15?'⚠':''}${Math.round(v)}${p?'%':''}</b>`;
const FQ=s=>Math.floor(s/60)+':'+(s%60).toFixed(3).padStart(6,'0');
const wx0=()=>G.plan[0]||0,qRef=()=>realRec().pl*1.0;
const PUSH={safe:['안전',-1.5,.015,2.2],norm:['보통',0,.05,3.2],att:['공격',2.2,.13,4.6]};
const entTag=x=>{const t=G.teams[x.ti];return{t,d:t.drivers[x.di],num:x.ti*2+x.di+1}};
function qCalc(t,d,o){const wt=wetTyre(o.rain),wet=!!wt,tire=wt||o.tire,con=(d.con??50)/100,cm=cmpOf(d)/100,P=PUSH[o.push];
const sc=t.car*.6+drvSpd(d,'pace',o.rain)+drvSpd(d,'cor',o.rain)*.08+drvSpd(d,'brk',o.rain)*.04+(o.set||0)*.1+(o.qb||0)*.8-famQ(t,d)+P[1]-(o.used?TSC.usedQ*tsUW(o.used):0)+({S:2.5,M:0,H:-2.5,I:0,W:0}[tire])+(wet?((d.wet??50)-50)*.06:0)+proEff(t,d)*PRO.quali+rnd(-1,1)*(1.5-con)*P[3];
const err=Math.random()<P[2]*(1-PRO.err*proEff(t,d)/100)*(1.5-cm)*(1-(o.qb||0)*.12),e=err?rnd(5,12):0;
const lap=qRef()*(1+(118-(sc-e))*.0011)*(1+o.rain*.1)/Math.pow((1-tyrePen(tire,o.rain,d.wet))*(tire=='I'||tire=='W'?TIRE[tire].g:1),LEXP)/Math.pow(1-tempPen(tire,wxFore(1)),LEXP)*qTempNorm();return{...qLimit(d,o.push,lap,o.rain),err,tire}}
function newWk(){const n=TK().l;wxNew(TK(),n);
const q={seg:0,ps:[['S','norm'],['S','norm']],e:[]};G.teams.forEach((t,ti)=>t.drivers.forEach((d,di)=>q.e.push({ti,di,t:[null,null,null],er:[false,false,false],tr:['','','']})));
const b=()=>rnd(-.25,.25);G.wk={lapx:LAPX,race:G.race,ph:'fp',fp:0,fpp:['set','set'],fpRes:null,set:[0,0],qb:[0,0],kn:proStartKn(),bias:{S:b(),M:b(),H:b(),I:b(),W:b()},sp:[[],[]],spInit:false,q};G.pick=['M','M'];save()}
/* 랩 수 배율 적용 전에 시작해 둔 주말: 날씨·피트 계획을 새 랩 수에 맞춘다 */
function lapFix(){const w=G.wk;if(!w)return;{const m=TK().l-1;(w.sp||[]).forEach(s=>s.forEach(x=>{if(x.l>m)x.l=m}))}/* 2027 거리 단축: 옛 전략의 피트 랩이 경기 밖이면 당긴다 */if(w.lapx===LAPX)return;const n=TK().l,f=a=>a&&a.length&&a.length<n?lapStretch(a,n):a;
  G.plan=f(G.plan);G.wl=f(G.wl);if(G.wx){G.wx.act=f(G.wx.act);G.wx.al=f(G.wx.al)}(w.sp||[]).forEach(s=>s.forEach(x=>x.l*=LAPX));delete w.aip;w.lapx=LAPX;save()}
function prep(){if(!G.wk||G.wk.race!=G.race)newWk();wkGo()}
function wkGo(k){lapFix();const w=G.wk;k=k||w.ph;if(k=='fp'&&(w.q.seg>0||w.q.ai!=null))k='q';if(k=='st'&&w.q.seg<3)k='q';if(k!='fp'){fpClose();if(tsDue()){TSNEXT=k;k='fp'}}else TSNEXT=null;w.ph=k;buildTrack(TI(G.cal[G.race%RACES]));({fp:fpView,q:qView,st:prepView})[k]()}
const wkHead=t=>`<div class="top"><h1>R${G.race+1} ${TK().n} · ${t}</h1><div>${WX(wx0(),wxCloudF(1))}${wx0()?' '+mmFmt(wxMM(wx0())):''} · 노면 ${Math.round(wxFore(1))}° <button onclick="hub()">← 본부</button></div></div>`;
const wkTabs=cur=>{const w=G.wk,ok={fp:w.q.seg==0&&w.q.ai==null,q:true,st:w.q.seg>=3};return`<div class="cp" style="margin-bottom:10px">${[['fp','① 프랙티스'],['q','② 예선'],['st','③ 전략 · 레이스']].map(([k,n])=>`<button class="${cur==k?'on':''}" ${ok[k]?'':'disabled'} onclick="wkGo('${k}')">${n}</button>`).join('')}</div>`};
/* --- practice --- */
const FPP=[['set','세팅 개선','차량 세팅 진행도 24랩당 약 +10~16 (예선·경기 속도 보너스) · 드라이버 피드백이 가장 정확'],['qs','예선 시뮬','예선 실수 위험 감소 + 예선 기록 보너스 (최대 3단계)'],['S','소프트 테스트','소프트 마모 데이터 +1'],['M','미디움 테스트','미디움 마모 데이터 +1'],['H','하드 테스트','하드 마모 데이터 +1'],['I','인터 테스트','인터 마모 데이터 +1'],['W','웨트 테스트','웨트 마모 데이터 +1']];
function fpPick(i,k){G.wk.fpp[i]=k;fpView()}
/* 세션마다 드라이버당 랩 한도 안에서 여러 번 주행. 효과는 랩 수에 비례(ref 랩 = 예전 1회분) */
const FPS={laps:20,ref:24,runs:[3,5,8]};
const fpSS=()=>G.wk.ss||(G.wk.ss={laps:[0,0],runs:[],res:null});
const fpN=di=>Math.min((G.wk.fpn||[5,5])[di],FPS.laps-fpSS().laps[di]);
function fpLen(di,n){(G.wk.fpn||(G.wk.fpn=[5,5]))[di]=n;fpView()}
/* 상대 팀은 세션 첫 주행 때 한 번에 기록을 정함 */
function fpOpen(){const w=G.wk,S=fpSS(),rain=wx0();if(S.res)return;tsReturnUpTo(w.fp);S.res=[];(w.wf||(w.wf=[]))[w.fp]=!!wetTyre(rain);
G.teams.forEach((t,ti)=>{if(t.me)return;t.drivers.forEach((d,di)=>{const tire=tsPickDry(ti,di,pick(['S','M','M','H'])),used=tsIsUsed(ti,di,wetTyre(rain)||tire)?tsUsedWear(ti,di,wetTyre(rain)||tire):0;let r=null;for(let k=0;k<3;k++){const c=qCalc(t,d,{rain,tire,push:'norm',used});if(!r||c.t<r.t)r=c}S.res.push({ti,di,t:r.t*(1+rnd(0,.008)),tire:r.tire,tl:r.tl});tsUse(ti,di,r.tire,TSC.wF)})})}
/* 프랙티스 '쓴 세트 재사용': 켜면 새 세트 대신 가장 덜 닳은 쓴 세트로 주행 (세팅 개선은 세트를 쓰지 않음) */
const fpRk=di=>{const p=G.wk.fpp[di];return p=='set'?null:wetTyre(wx0())||(p=='qs'?'S':p)};
const fpReuse=di=>{const k=fpRk(di);return!!k&&!!(G.wk.fru&&G.wk.fru[di])&&tsCanReuse(0,di,k)};
function fpRu(di){const w=G.wk;(w.fru||(w.fru=[false,false]))[di]=!w.fru[di];fpView()}
function fpRuBtn(di){const k=fpRk(di);if(!k)return'';const ok=tsCanReuse(0,di,k),on=fpReuse(di);
 return`<div class="fpb-seg"><button class="${on?'on':''}" ${ok?'':'disabled'} onclick="fpRu(${di})">♻ 쓴 세트 재사용 ${on?'켬':'끔'} · ${ok?TIRE[k].n+' 마모 '+Math.round(tsUsedWear(0,di,k))+'%':'쓴 '+TIRE[k].n+' 없음'}</button></div>`}
function fpRun(di){const w=G.wk,S=fpSS(),n=fpN(di),rain=wx0();if(w.fp>=3||n<FPS.runs[0])return;tsFpFix();fpOpen();
const t=ME(),d=t.drivers[di],p=w.fpp[di],tire=p=='set'?'M':p=='qs'?'S':p,reuse=fpReuse(di),used=p!='set'&&(reuse||tsIsUsed(0,di,wetTyre(rain)||tire))?tsUsedWear(0,di,wetTyre(rain)||tire):0,tt=wxFore(1);
const r=qCalc(t,d,{rain,tire,push:p=='qs'?'att':'norm',set:csEff(di),qb:w.qb[di],used});
const w0=used||0;let wear=w0,best=1e9,sum=0;
for(let l=0;l<n;l++){const lt=r.t*(1+rnd(0,.012))*Math.pow(gripE(r.tire,w0,rain,d,tt)/gripE(r.tire,wear,rain,d,tt),PEXP);best=Math.min(best,lt);sum+=lt;wear=Math.min(100,wear+wplB(d,t,r.tire,rain,tt)*rnd(.9,1.1))}
if(p!='set')tsUse(0,di,r.tire,Math.max(1,(wear-w0)*TSC.carry),reuse);
const k=n/FPS.ref,up=Math.min(100,w.set[di]+k*(p=='set'?(rnd(11,16)*(2-specF(t.st.ana))+proOf(d.name)*PRO.set+(stLv(t,'re'+di)-50)*.04)*(typeof simSetK=='function'?simSetK(t):1)*(1-w.set[di]/160):3));
w.set[di]=Math.round(up*10)/10;
const add=(v,x)=>Math.min(3,Math.round((v+x)*100)/100);
if(p=='qs')w.qb[di]=add(w.qb[di],k);else if(p!='set')w.kn[p]=add(w.kn[p]||0,k*(1+Math.max(0,stLv(t,'ana')-50)/100));
famGain(di,CF.fp*k);S.laps[di]+=n;
S.runs.push({di,p,n,tire:r.tire,best,avg:sum/n,wear:Math.round(wear),per:(wear-w0)/n});
const mine=S.res.find(x=>x.ti==0&&x.di==di);if(!mine)S.res.push({ti:0,di,t:best,tire:r.tire,tl:r.tl});else if(best<mine.t)Object.assign(mine,{t:best,tire:r.tire,tl:r.tl});
S.res.sort((a,b)=>a.t-b.t);csFpDone(S.res,di);w.fpRes=S.res;
if([0,1].every(i=>FPS.laps-S.laps[i]<FPS.runs[0]))fpClose();save();fpView()}
/* 주행이 있었던 세션만 마감 */
function fpClose(){const w=G.wk;if(!w.ss||!w.ss.res)return;w.lastRuns=w.ss.runs;w.ss=null;w.fp++}
function fpEnd(){fpClose();save();fpView()}
const fpRunsHTML=L=>L.length?`<table class="fpx-rt"><tr><th>드라이버<th>프로그램<th>랩<th>최고 / 평균<th>마모 랩당 / 종료</tr>${L.map(x=>`<tr><td>${E(ME().drivers[x.di].name.split(' ')[0])}<td>${tg({tire:x.tire})} ${FPP.find(f=>f[0]==x.p)[1].replace(' 테스트','')}<td>${x.n}<td><b>${FQ(x.best)}</b><br><span class="mut">${FQ(x.avg)}</span><td>${x.per.toFixed(1)}% / ${x.wear}%</tr>`).join('')}</table>`:'';
function fpTable(res){const b=res[0].t;return`<table><tr><th>#<th>드라이버<th>팀<th>기록<th>격차<th>타이어</tr>${res.map((x,i)=>{const{t,d}=entTag(x);return`<tr class="${t.me?'me':''}"><td>${i+1}<td style="box-shadow:inset 4px 0 0 ${t.color}">${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}<td>${FQ(x.t)}<td>${i?'+'+(x.t-b).toFixed(3):''}<td>${tg({tire:x.tire})}${x.tl?` <span class="mut" title="${tlMark(x.tl)}">⛔</span>`:''}</tr>`}).join('')}</table>`}
function fpView(){const w=G.wk,me=ME(),n=w.fp,done=n>=3,S=w.ss||{laps:[0,0],runs:[],res:null},bar=(v,c)=>`<span class="bar" style="width:80px"><i style="width:${v}%;background:${c}"></i></span>`;
$('#app').innerHTML=`${wkHead('프랙티스')}${wkTabs('fp')}
<div class="fpx"><div id="fp-set"></div><div class="card fpx-run"><h3>${done?'프랙티스 종료 (3/3)':'② 주행 · FP'+(n+1)+' 진행 중 ('+n+'/3 완료)'}</h3>
${done?'':me.drivers.map((d,i)=>{const left=FPS.laps-S.laps[i],pb=([k,nm,ds])=>{const tk=tsFpTyre(k),sel=w.fpp[i]==k;return`<button class="${sel?'on':''}" aria-pressed="${sel}" title="${nm} · ${ds}${tk?' · 주행마다 세트 1개 (새 세트 '+tsLeft(i,tk)+')':' · 세트를 쓰지 않음'}" ${tsFpOut(i,k)?'disabled':''} onclick="fpPick(${i},'${k}')">${k=='qs'?`${nm}${tk?` <small>${tsLeft(i,tk)}세트</small>`:''}`:tk?`<img src="${tyreImg(tk)}" alt=""><span>${nm.replace(' 테스트','')}</span><small>${tsLeft(i,tk)}세트</small>`:nm}</button>`};return`<div class="fpb"><p class="fpb-hd"><b>#${i+1} ${d.name}</b><span class="mut">남은 랩 ${left}/${FPS.laps}</span></p><div class="fpb-main">${FPP.filter(p=>p[0]=='set'||p[0]=='qs').map(pb).join('')}</div><span class="fpb-lb">타이어 테스트</span><div class="fpb-ty">${FPP.filter(p=>p[0]!='set'&&p[0]!='qs').map(pb).join('')}</div>${fpRuBtn(i)}<div class="fpb-go"><div class="fpb-seg">${FPS.runs.map(v=>`<button class="${(w.fpn||[5,5])[i]==v?'on':''}" onclick="fpLen(${i},${v})">${v}랩</button>`).join('')}</div><button class="fpb-run" ${left<FPS.runs[0]?'disabled':''} onclick="fpRun(${i})">▶ ${Math.max(0,fpN(i))}랩 주행</button></div></div>`}).join('')}
<h3>누적 준비도</h3>${me.drivers.map((d,i)=>`<div class="pr"><b>${d.name.split(' ')[0]}</b><span class="mut">세팅</span>${bar(w.set[i],'#f5b942')}<span>${Math.round(w.set[i])}%</span><span class="mut">예선 연습</span><span>${+w.qb[i].toFixed(1)}/3</span></div>`).join('')}
</div><div class="fpx-out"><div class="card fpx-log"><h3>③ 결과 확인 · 주행 기록</h3>${S.runs.length||w.lastRuns?'':'<p class="mut">주행하면 기록이 쌓입니다.</p>'}${S.runs.length?'<h3>이번 세션 주행 기록</h3>'+fpRunsHTML(S.runs):w.lastRuns?'<h3>지난 세션 주행 기록</h3>'+fpRunsHTML(w.lastRuns):''}</div><div class="card fpx-rank"><h3>${w.fpRes?'FP'+(S.res?n+1:n)+' 순위':'기록 없음'}</h3>${w.fpRes?fpTable(w.fpRes):'<p class="mut">주행하면 전 팀의 기록이 표시됩니다.</p>'}</div></div><div class="card fpx-more"><h3>타이어 · 부품 · 데이터</h3><div><section>${tsCardHTML()}</section>
<section>${partsCard()}
<p class="mut" style="font-size:12px">세션마다 드라이버당 ${FPS.laps}랩을 나눠 씁니다. 주행 효과는 랩 수에 비례하며, 주행 사이에 차량 세팅을 바꿔 다시 확인할 수 있습니다.</p></section></div></div><div class="card fpx-end"><h3>④ 세션 마무리</h3>${tsRetHTML()}<p><button class="big" ${S.res?'':'disabled'} onclick="fpEnd()">FP${Math.min(3,n+1)} 종료</button> <button onclick="wkGo('q')">${done?'예선으로 →':'예선으로 넘어가기 →'}</button></p></div>
</div>`;tsPopup()}
/* --- qualifying --- */
const qCut=()=>{const c=Math.round(G.teams.length*2/4);return[c,c]};
/* 세션(Q1~Q3)마다 여러 번 시도, 가장 빠른 랩을 채택 */
const QTRY=[3,3,2];
function qSetLap(x,s,r){x.t[s]=r.t;x.er[s]=r.err;(x.tl||(x.tl=[]))[s]=r.tl;x.tr[s]=r.tire}
function qLap(x,tire,push,reuse){const w=G.wk,t=G.teams[x.ti],rain=wx0(),tk=wetTyre(rain)||tire,used=(reuse||tsIsUsed(x.ti,x.di,tk))?tsUsedWear(x.ti,x.di,tk):0,r=qCalc(t,t.drivers[x.di],{rain,tire,push,set:t.me?csEff(x.di):aiSet(t,x.di),qb:t.me?w.qb[x.di]:0,used});return{...r,used}}
const qIn=(x,s)=>x.out==null||x.out>=s;
/* 세션 시작: 상대 기록을 먼저 정함 (2회 중 빠른 랩, 타이어는 1세트) */
function qPrep(){const w=G.wk,q=w.q,s=q.seg,rain=wx0();if(q.ai===s)return;fpClose();if(s==0)tsReturnUpTo(3);q.ai=s;q.att=[[],[]];
q.e.filter(x=>qIn(x,s)&&!G.teams[x.ti].me).forEach(x=>{let tire=AIQ()>=2?(wetTyre(rain)||'S'):(Math.random()<.8?'S':'M');if(!wetTyre(rain))tire=tsPickDry(x.ti,x.di,tire);const push=pick(['norm','norm','norm','att','att','safe']),a=qLap(x,tire,push),b=qLap(x,tire,push),r=a.t<b.t?a:b;tsUse(x.ti,x.di,r.tire);qSetLap(x,s,r)})}
function qAttempt(di){const q=G.wk.q,s=q.seg;if(s>2)return;const x=q.e.find(e=>e.ti==0&&e.di==di);if(!x||!qIn(x,s))return;qPrep();const L=q.att[di];if(L.length>=QTRY[s])return;
let[tire,push]=q.ps[di];if(!wetTyre(wx0())){tire=tsPickDry(0,di,tire);q.ps[di][0]=tire}
const rk=wetTyre(wx0())||tire,reuse=s>=1&&!!(q.ru&&q.ru[di])&&tsCanReuse(0,di,rk),r=qLap(x,tire,push,reuse);tsUse(0,di,r.tire,TSC.wQ,reuse);L.push({t:r.t,err:r.err,tl:r.tl,tire:r.tire,used:r.used});if(x.t[s]==null||r.t<x.t[s])qSetLap(x,s,r)}
function qTry(di){qAttempt(di);save();qView()}
/* 세션 마감: 아직 안 달린 내 드라이버는 1회 주행 후 탈락 결정 */
function qRun(){const q=G.wk.q,s=q.seg;if(s>2)return;qPrep();const part=q.e.filter(x=>qIn(x,s));
part.filter(x=>x.ti==0&&!q.att[x.di].length).forEach(x=>qAttempt(x.di));
if(s<2)[...part].sort((a,b)=>b.t[s]-a.t[s]).slice(0,qCut()[s]).forEach(x=>x.out=s);q.seg++;if(q.seg>=3)tsQualiEnd()}
function qGrid(){const key=x=>x.out==null?[0,x.t[2]]:[x.out==1?1:2,x.t[x.out]];return[...G.wk.q.e].sort((a,b)=>{const A=key(a),B=key(b);return A[0]-B[0]||A[1]-B[1]})}
const buildGrid=()=>{let g=qGrid().map(x=>{const t=G.teams[x.ti];return{team:t,drv:t.drivers[x.di],num:x.ti*2+x.di+1,str:0,pl:!!t.me,di:x.di}});
 /* 엔진 사용 횟수 초과 → 그리드 페널티: 내 드라이버를 엔진 초과 수만큼 뒤로 (parts.js engPenalty) */
 for(const x of g.filter(c=>gridPen(c)>0)){const n=gridPen(x),k=g.indexOf(x);g.splice(k,1);x.pn=Math.min(n,g.length-k);g.splice(Math.min(g.length,k+n),0,x)}
 /* 파크 페르메 위반(윙 사양 변경): 맨 뒤 출발 */
 for(const di of [0,1]){const k=g.findIndex(c=>c.pl&&c.di==di);if(k>=0&&typeof wgPit=='function'&&wgPit(di))g.push(...g.splice(k,1))}
 return banGrid(g)};
function qSet(i,j,v){G.wk.q.ps[i][j]=v;qView()}
function qRu(i){const q=G.wk.q;(q.ru||(q.ru=[false,false]))[i]=!q.ru[i];qView()}
function qGo(){qRun();save();qView()}
function qAuto(){const q=G.wk.q;while(q.seg<3)qRun();save();qView()}
function qView(){const w=G.wk,q=w.q,s=q.seg,wet=!!wetTyre(wx0()),SN=['Q1','Q2','Q3'],last=s-1,me=ME(),N=G.teams.length*2,cut=qCut(),live=s<3&&q.ai===s,shown=live?s:last;
let tbl='<p class="mut">아직 기록이 없습니다.</p>';
if(shown>=0){const l=q.e.filter(x=>x.t[shown]!=null).sort((a,b)=>a.t[shown]-b.t[shown]),ct=last<2?cut[shown]:0,b=l[0].t[shown];
tbl=`<table><tr><th>#<th>드라이버<th>팀<th>기록<th>격차<th>타이어<th></tr>${l.map((x,i)=>{const{t,d}=entTag(x),el=!live&&x.out===shown;return`<tr class="${t.me?'me':''}" style="${el?'color:#e5604d;':''}${ct&&i==l.length-ct?'border-top:2px dashed #e5604d;':''}"><td>${i+1}<td style="box-shadow:inset 4px 0 0 ${t.color}">${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}<td>${FQ(x.t[shown])}<td>${i?'+'+(x.t[shown]-b).toFixed(3):''}<td>${tg({tire:x.tr[shown]})}<td>${x.er[shown]?'⚠ 실수 ':''}${x.tl&&x.tl[shown]?tlMark(x.tl[shown])+' ':''}${el?'탈락':''}</tr>`}).join('')}</table>`}
let ctl,end;
if(s<3){ctl=`<p class="mut" style="font-size:12px">Q1 ${N}대 → ${cut[0]}대 탈락 · Q2 ${N-cut[0]}대 → ${cut[1]}대 탈락 · Q3 ${N-cut[0]-cut[1]}대 폴 결정</p>`+me.drivers.map((d,i)=>{const x=q.e.find(e=>e.ti==0&&e.di==i);if(!(x.out==null||x.out>=s))return`<div class="fpb"><p class="fpb-hd"><b>#${i+1} ${d.name}</b><span class="mut">${SN[x.out]} 탈락 · 그리드 확정</span></p></div>`;
const ps=q.ps[i],P=PUSH[ps[1]],risk=Math.round(P[2]*(1.5-cmpOf(d)/100)*(1-w.qb[i]*.12)*100);
const L=live?q.att[i]:[];return`<div class="fpb"><p class="fpb-hd"><b>#${i+1} ${d.name}</b><span class="mut">시도 ${L.length}/${QTRY[s]}</span></p><span class="fpb-lb">타이어 (남은 새 세트)</span><div class="qx-ty">${wet?`<span>🌧 우천 — ${TIRE[wetTyre(wx0())].n} 자동 장착</span>`:['S','M'].map(k=>`<button class="${ps[0]==k?'on':''}" ${tsLeft(i,k)<=0?'disabled':''} onclick="qSet(${i},0,'${k}')"><img src="${tyreImg(k)}" alt="" style="width:22px;height:22px;vertical-align:middle;margin-right:4px">${TIRE[k].n} <span class="mut">${tsLeft(i,k)}</span></button>`).join('')}${s>=1&&!wet?` <button class="${q.ru&&q.ru[i]?'on':''}" ${tsCanReuse(0,i,ps[0])?'':'disabled'} title="새 세트 대신 쓴 세트(가장 덜 닳은 것)로 어택합니다. 새 세트는 아끼지만 쓴 세트 감점이 있습니다." onclick="qRu(${i})">쓴 세트 재사용${tsCanReuse(0,i,ps[0])?` <span class=\"mut\">마모 ${Math.round(tsUsedWear(0,i,ps[0]))}%</span>`:''}</button>`:''}</div><span class="fpb-lb">주행 강도 · 실수 위험 약 <b>${risk}%</b></span><div class="fpb-seg qx-push">${Object.keys(PUSH).map(k=>`<button class="${ps[1]==k?'on':''}" onclick="qSet(${i},1,'${k}')">${PUSH[k][0]}</button>`).join('')}</div><div class="fpb-go"><button class="fpb-run" ${L.length>=QTRY[s]?'disabled':''} onclick="qTry(${i})">⏱ ${L.length?'재시도':'어택 랩'}</button></div><div class="qx-laps">${L.map((a,k)=>`<span style="font-size:12px">${k+1}차 ${a.t==x.t[s]?'<b>':''}${FQ(a.t)}${a.t==x.t[s]?'</b>':''}${a.used?' (쓴 세트)':''}${a.err?' ⚠':''}${a.tl?' ⛔':''}</span>`).join('')}</div></div>`}).join('');end=(s==0?tsRetHTML():'')+`<p><button class="big" onclick="qlWatch()">📺 ${SN[s]} 마감 · 관전</button> <button onclick="qGo()">▶ ${SN[s]} 마감</button> <button onclick="qAuto()">나머지 자동 진행</button></p>`}
else{const g=qGrid().map(entTag);ctl=`<h3>예선 종료</h3><p>🏁 폴 포지션: <b>${g[0].d.name}</b> (${g[0].t.name})</p>${me.drivers.map((d,i)=>`<div class="fpb qx-fin"><span>#${i+1} <b>${d.name}</b></span><strong>P${qGrid().findIndex(x=>x.ti==0&&x.di==i)+1}</strong></div>`).join('')}`;
 tbl=`<table><tr><th>그리드<th>드라이버<th>팀<th>기록<th>구간</tr>${qGrid().map((x,i)=>{const{t,d}=entTag(x),k=x.t.reduce((a,v,j)=>v!=null?j:a,-1);return`<tr class="${t.me?'me':''}"><td>${i+1}<td style="box-shadow:inset 4px 0 0 ${t.color}">${d.name}<td><span class="dot" style="background:${t.color}"></span>${tNm(t)}<td>${k<0?'–':FQ(x.t[k])}<td>${k<0?'–':SN[k]}</tr>`}).join('')}</table>`;end=`<p><button class="big" onclick="wkGo('st')">③ 전략 설정 →</button></p>`}
$('#app').innerHTML=`${wkHead('예선')}${wkTabs('q')}<div class="fpx qx"><div id="fp-set"></div><div class="card fpx-run"><h3>② ${s<3?SN[s]+' 어택':'예선 결과'}</h3>${ctl}</div><div class="fpx-out"><div class="card fpx-rank"><h3>③ ${s>=3?'최종 그리드':live?SN[s]+' 임시 순위':s>0?SN[last]+' 결과':'예선 순위'}</h3>${tbl}</div></div><div class="card fpx-more"><h3>타이어 · 남은 세트</h3><div><section>${tsCardHTML()}</section></div></div><div class="card fpx-end"><h3>④ ${s<3?SN[s]+' 마감':'다음 단계'}</h3>${end}</div></div>`}
/* --- strategy: wear/lap-time estimate --- */
const LAPREF=()=>TL/135,LEXP=2;
const pitBase=t=>1.3+(100-t.pc.gun)*.016+(100-t.pc.jack)*.006+(100-t.pc.rel)*.004+(.02+.14*(1-avg(t.pc)/100))*1.8;
/* 피트 손실(게임 초): 레인 길이·제한속도·정차 시간으로 실제 레이스와 같은 규칙으로 계산(pitEst, race.js). 같은 조건이면 값을 재사용 */
let _plC={k:'',v:0};
const pitLoss=t=>{const P=pitG(),T=TK(),b=pitBase(t),k=[TL,GS,K,P.a,P.z,P.c,T.id,b.toFixed(2)].join();if(_plC.k!==k)_plC={k,v:pitEst(P.a,P.z,P.c,TL,GS,K,Number(T.km)||5,pitKmh(T),b,P.la,P.lz).loss/K};return _plC.v};
const wpl=(d,t,tire,rain,tt)=>twFactor(tt)*(d.tr=='공격형'?1.1:d.tr=='안정형'?.9:1)*(TL/1900)*WK*TW.w*TIRE[tire].w*tyreWearK(tire,rain)*1.06*(1.25-d.tm*.005)*(1.1-t.rd.chs*.002);
const wplB=(d,t,tire,rain,tt)=>wpl(d,t,tire,rain,tt)*(1+(G.wk.bias[tire]||0)*(1-(G.wk.kn[tire]||0)/3));
const gripE=(tire,wear,rain,d,tt)=>{const u=wear/100,pen=tyrePen(tire,rain,d.wet);return TIRE[tire].g*(1-tempPen(tire,tt))*(1-pen)*(1-tyreFall(wear))};
function simPlan(di,start,stops,sm){const t=ME(),d=t.drivers[di],n=TK().l,sup=1+csEff(di)*.00012,st=[...stops].sort((a,b)=>a.l-b.l);let tire=start,md=sm||'norm',wear=0,tm=0;const rows=[];
for(let l=1;l<=n;l++){const rain=G.plan[l-1]||0;tm+=LAPREF()/Math.pow(gripE(tire,wear,rain,d,wxFore(l))*sup,PEXP)/mdOf({drv:d,mode:md}).s;wear=Math.min(100,wear+wplB(d,t,tire,rain,wxFore(l))*mdOf({drv:d,mode:md}).w);const s=l<n?st.find(s=>s.l==l):null;rows.push({l,tire,life:100-wear,pit:!!s});if(s){tm+=pitLoss(t);tire=s.t;md=s.m||'norm';wear=0}}
return{rows,tm}}
function bestPlan(di,k,free){const n=TK().l,T=Object.keys(TIRE),sets=[];if(k==0)sets.push([]);
for(let a=2;a<n;a++){if(k==null||k==1)sets.push([a]);if(k==null||k==2)for(let b=a+2;b<n;b++)sets.push([a,b])}
let best={tm:1e12};for(const ls of sets)for(let m=0;m<Math.pow(T.length,ls.length+1);m++){const tr=[];let z=m;for(let j=0;j<=ls.length;j++){tr.push(T[z%T.length]);z=Math.floor(z/T.length)}
if(k==null&&ls.length<RULES.pit.min)continue;if(ls.length&&!cmpValid(tr))continue;const stops=ls.map((l,j)=>({l,t:tr[j+1]}));if(!free&&tsOver(di,tr[0],stops).length)continue;const r=simPlan(di,tr[0],stops);if(r.tm<best.tm)best={tm:r.tm,start:tr[0],stops}}
if(best.tm>=1e12&&!free)return bestPlan(di,k,true);return best}
function spDone(){G.wk.sp.forEach(s=>s.sort((a,b)=>a.l-b.l));stSync();save();prepView()}
function spAdd(i){const s=G.wk.sp[i],n=TK().l;if(s.length>=3)return;const t0=Math.round(n*(s.length+1)/(s.length+2)),ok=l=>l>=2&&l<n&&!s.some(y=>Math.abs(y.l-l)<2);let l=-1;for(let k=0;k<n&&l<0;k++){if(ok(t0-k))l=t0-k;else if(ok(t0+k))l=t0+k}if(l>0)s.push({l,t:'M',m:'norm'});spDone()}
function spEdit(i,k,op,v){const s=G.wk.sp[i],n=TK().l;if(op=='del')s.splice(k,1);else if(op=='tire')s[k].t=v;else if(op=='mode')s[k].m=v;else{const nl=Math.max(2,Math.min(n-1,s[k].l+v));if(!s.some((y,j)=>j!=k&&Math.abs(y.l-nl)<2))s[k].l=nl}spDone()}
function spPreset(i,k){const b=bestPlan(i,k);if(!b.start)return;G.pick[i]=b.start;G.wk.sp[i]=b.stops.map((s,j)=>({...s,m:G.wk.sp[i][j]?.m||'norm'}));spDone()}
const stripH=r=>`<div style="display:flex;gap:2px;margin:6px 0">${r.rows.map((x,i)=>{const first=!i||r.rows[i-1].pit;return`<div style="flex:1;min-width:0;text-align:center;font-size:12px" title="랩 ${x.l} 종료 시 잔량 ${Math.round(x.life)}%"><div style="height:16px">${first?tg({tire:x.tire}):''}</div><div style="height:20px;border-radius:3px;background:${lifeCol(x.life)};border-top:3px solid ${TIRE[x.tire].c};${x.pit?'border-right:3px solid #fff;':''}color:#111;line-height:17px;font-weight:700">${Math.round(x.life)}</div><div class="mut">${x.l}</div></div>`}).join('')}</div>`;
function prepView(){const w=G.wk,me=ME(),K0=K;G.grid=buildGrid();const g=G.grid,gq=qGrid();
if(!w.spInit){w.spInit=true;[0,1].forEach(i=>{const b=bestPlan(i,null);if(b.start){G.pick[i]=b.start;w.sp[i]=b.stops.map(s=>({...s}))}});save()}
const tp=stTyres();
stEnsure();
const B=[0,1].map(i=>bestPlan(i,null)),pred=stPredict(B),of=(t,d)=>pred.find(x=>x.c.team===t&&x.c.drv===d),
 pl=me.drivers.map((d,i)=>stCard(i,g.findIndex(c=>c.pl&&c.di==i)+1,B[i],pred.find(x=>x.c.pl&&x.c.di==i))).join('');
const ok=tsAllOK(),rows=gq.map((x,i)=>{const{t,d,num}=entTag(x);return`<tr class="${t.me?'me':''}" title="${E(t.name)}"><td class="sgp">${i+1}<td class="sgd"><span class="dot" style="background:${t.color}"></span><span class="mut sgn">${num}</span>${d.name}<td class="sgq">${FQ(x.t[x.out==null?2:x.out])}<td class="sge">${(p=>p?p.pos:'–')(of(t,d))}<td class="sgm">${(p=>p?stMove(g.indexOf(p.c)+1-p.pos):'')(of(t,d))}</tr>`}).join('');
$('#app').innerHTML=`${wkHead('전략 · 스타팅 그리드')}${wkTabs('st')}
<div class="stv2"><div class="card st-grid"><h3>① 스타팅 그리드</h3><table class="stg"><tr><th class="sgp">P<th class="sgd">드라이버<th class="sgq">예선<th class="sge">예상<th class="sgm">±</tr>${rows}</table><p class="mut st-note">예상 = 능력·출발 순위·전략으로 어림한 완주 순위(±는 출발 대비). 사고·세이프티카에 따라 달라져요.</p></div>
${g.filter(c=>c.banned).map(c=>`<div class="card" style="color:#ff9a4d">⛔ ${E(c.banned)} — 벌점 누적으로 이번 경기 출전 정지. ${E(c.drv.name)} 선수가 맨 뒤에서 출발합니다.</div>`).join('')}<div class="card st-ty"><h3>② 타이어 · 남은 세트 <span class="mut st-leg">칸 = 남은 1세트 · 숫자 = 잔량 % (100 = 새 타이어)</span></h3>${tp}<p class="mut" style="font-size:12px;margin:4px 0 0">${TK().l}랩 · 타이어 마모 <b>×${TW.w.toFixed(2)}</b> (급코너 ${Math.round(TW.hi*100)}% · 코너 ${TW.cn}개 · 노면 ×${TW.ab}) · 노면 평균 ${Math.round(wxForeAvg())}° → 온도 마모 <b>×${twFactor(wxForeAvg()).toFixed(2)}</b> · 세트: 예선 출전·타이어 테스트마다 1개, 레이스는 시작·피트인마다 1개</p></div>
<div class="card st-wx"><h3>③ 랩별 날씨 예보</h3>${fcHTML(1)}</div>
<div class="card st-plan"><h3>④ 드라이버별 목표 · 피트스톱 전략 <span class="mut" style="font-size:12px">(경기 중에도 수동 변경 가능)</span></h3><div class="sp2">${pl}</div></div>
<div class="card st-end"><details class="stv-rule"><summary><b>레이스 규정</b> <span class="mut" style="font-size:12px">(펼치기)</span></summary>${rulesHTML().replace('<h3>레이스 규정</h3>','')}</details>
<div class="st-go"><b>⑤ 출발</b>${ok?'<span class="mut">목표와 전략을 확인했으면 시작하세요</span>':'<span style="color:#ff9a4d">세트가 부족한 전략이 있어요</span> <button onclick="tsFixAll()">⚙ 남은 세트에 맞게 자동 보정</button>'}<button class="big" ${ok?'':'disabled'} onclick="startRace()">🏁 레이스 시작</button></div></div></div>`}


/* 타이어 표: 드라이버별로 남은 세트를 한 칸씩. 칸이 차 있는 높이·색·숫자 = 잔량 % */
function stTyres(){const w=G.wk,me=ME(),d0=me.drivers[0];tsInit();
 const chips=(i,k)=>{const v=tsInv(0,i);if(!v)return'';const L=[...Array(tsNew(v,k)).fill(100),...[...tsM(v,k)].sort((a,b)=>a-b).map(x=>Math.round(100-x))],used=L.filter(x=>x<100).length;
  return`<div class="tys">${L.map(l=>`<span class="ty ${l>=100?'new':l>=85?'ok':l>=65?'mid':'low'}" style="--l:${l}%;--c:${TIRE[k].c}" title="${TIRE[k].n} ${l>=100?'새 세트':'쓴 세트 · 잔량 '+l+'%'}"><b>${l}</b></span>`).join('')||'<span class="ty none">없음</span>'}</div><small>${L.length}세트${used?` · <b class="tyu">쓴 것 ${used}</b>`:''}</small>`};
 return`<div class="tyt"><div class="tyr tyh"><span>타이어</span>${me.drivers.map((d,i)=>`<span>#${i+1} ${E(d.name)}</span>`).join('')}<span>랩당 마모 · 수명</span></div>${Object.keys(TIRE).map(k=>{const v=wplB(d0,me,k,k=='W'?.9:k=='I'?.4:0,wxForeAvg()),kn=w.kn[k]||0;
  return`<div class="tyr"><span class="tyn" title="그립 ${TIRE[k].g.toFixed(3)} · 데이터 ${Math.round(kn/3*100)}%"><img class="tyre" src="${tyreImg(k)}" alt=""> <b>${TIRE[k].n}</b><small>${TIRE[k].opt?TIRE[k].opt.join('~')+'°':'비'} · 그립 ${TIRE[k].g.toFixed(3)}</small></span>${me.drivers.map((d,i)=>`<span>${chips(i,k)}</span>`).join('')}<span class="tyw"><b>${v.toFixed(1)}%</b> · 약 ${Math.floor(100/v)}랩<small>오차 ±${Math.round(25*(1-kn/3))}% · 데이터 ${Math.round(kn/3*100)}%</small></span></div>`}).join('')}</div>`}

/* ================= AI 지능 (난이도 iq: 0 쉬움 · 1 보통 = 예전과 같은 동작 · 2 어려움) =================
   난이도는 AI의 '속도'가 아니라 '판단'을 바꾼다. iq 1 은 예전 코드와 똑같이 움직인다.
   - 출발 타이어·피트 랩: iq 2 는 내 전략 추천(bestPlan)과 같은 예측 모델로 AI 팀·드라이버마다 최적 전략을 계산한다
   - 세팅: iq 2 는 분석가·엔지니어 수준에 따른 세팅 보너스(csEff 와 같은 단위)를 받고, iq 1(보통)은 그 30%만 받는다(S1-6 B안)
   - 개발: 경기 중 개발 · 시즌 사이 투자(부품·크루·스태프·드라이버)를 iq 에 따라 다르게 한다 */
const AIQ=()=>{try{return DM().iq??1}catch(e){return 1}};
function aiSet(t,di){const q=AIQ();if(q<1||!G.wk||!t||!t.st)return 0;
 const a=G.wk.ais||(G.wk.ais={}),k=t.name+di;
 if(a[k]==null){const sk=((t.st['re'+di]??50)+(t.st.ana??50))/2;a[k]=Math.round(Math.max(0,Math.min(90,18+sk*.5+rnd(-10,10))))}
 return q>=2?a[k]:Math.round(a[k]*.3)}
function aiSim(t,d,sup,start,stops){const n=TK().l,st=[...stops].sort((a,b)=>a.l-b.l);let tire=start,wear=0,tm=0;
 for(let l=1;l<=n;l++){const rain=G.plan[l-1]||0,tt=wxFore(l);tm+=LAPREF()/Math.pow(gripE(tire,wear,rain,d,tt)*sup,PEXP);
  wear=Math.min(100,wear+wpl(d,t,tire,rain,tt));const s=l<n?st.find(s=>s.l==l):null;if(s){tm+=pitLoss(t);tire=s.t;wear=0}}
 return tm}
function aiBest(t,d,di){const n=TK().l,sup=1+aiSet(t,di)*.00012,wet=Math.max(0,...(G.plan||[0]))>.15,T=wet?Object.keys(TIRE):['S','M','H'],
 kmin=Math.max(0,RULES.pit.min),step=Math.max(1,Math.round(n/12)),sets=[];
 if(kmin==0)sets.push([]);
 for(let a=2;a<n;a+=step){if(kmin<=1)sets.push([a]);if(n>=8||kmin>=2)for(let b=a+2*step;b<n;b+=step)sets.push([a,b])}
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
const aiRate=c=>c.age>0?c.wear/c.age:(TIRE[c.tire]?TIRE[c.tire].w:6)*EVK;
/* 남은 랩을 버틸 수 있는 가장 빠른 마른 타이어 */
function aiNextTyre(c,rem){const base=(TIRE[c.tire]?TIRE[c.tire].w:6)*EVK,k=aiRate(c)/base,used=cmpUsed(c);
 for(const t of['S','M','H'])if(k*TIRE[t].w*EVK*rem<=88&&cmpValid([...used,t]))return t;
 return cmpValid([...used,'H'])?'H':cmpPick(c,rem)}
/* AI 우천 대응. 이슬비(AIWX.drizzle)는 2랩 이상 이어질 때만 인터 */
const AIWX={drizzle:.1};
/* AI 팀 기상 레이더. 저장값이 없으면 차 성능 순위로 정한다(상위 3 → 하위 0) */
function aiRadar(t){if(t.radar!=null)return clampN(t.radar|0,0,WXC.radar.max);
 const a=G.teams.filter(x=>!x.me).sort((x,y)=>(y.car||0)-(x.car||0)),i=Math.max(0,a.indexOf(t));
 return Math.max(0,3-Math.floor(i*4/(a.length||1))-(AIQ()<=0?1:0))}
/* 팀별 랩 예보(강우 세기): 플레이어 예보와 같은 방식으로 레이더 레벨만큼 틀린다. 경기마다 새로 뽑음 */
const AIFC=new WeakMap();
function aiFc(t,plan){let m=AIFC.get(plan);if(!m)AIFC.set(plan,m=new Map());let f=m.get(t);
 if(!f){const e=wxErr(aiRadar(t)),al=G.wx&&G.wx.al;
  f=plan.map((r,i)=>{let v=al&&al.length==plan.length?al[i]:lvOf(r,.5);if(Math.random()<e)v=clampN(v+(Math.random()<.5?-1:1)*(Math.random()<.25?2:1),0,WXN);return WXL[v].r});m.set(t,f)}
 return f}
function aiWetStart(t,plan){const r=plan[0]||0;return wetTyre(r)||(r>=AIWX.drizzle&&(aiFc(t,plan)[1]||0)>=AIWX.drizzle?'I':null)}
function aiWx(c){const now=R.rt,f=aiFc(c.team,R.plan),i=Math.min(LAPS,R.lead+1)-1,nx=f[i]||0,
 soon=Math.min(nx,f[Math.min(LAPS-1,i+1)]||0),/* 미리 바꾸는 것은 2랩 연속 비 예보일 때만 */
 w=wetTyre(c.aiq>=1?Math.max(now,soon):now);
 if(w)return w;
 if(now>=AIWX.drizzle){if(c.tire=='I'||c.tire=='W')return'I';if(nx>=AIWX.drizzle)return'I'}
 return null}
/* 날씨에 맞지 않으면 피트 콜. 가진 세트로 바꿀 것이 없으면 부르지 않는다 */
function aiWetCall(c){const want=aiWx(c),onWet=c.tire=='I'||c.tire=='W',to=want||(onWet?'M':null);
 if(to&&tsAvail(c,to)!=c.tire){c.pit=true;c.nt=to}}
/* 피트에서 끼울 타이어: 다른 이유(손상·펑크·계획)로 들어와도 날씨를 따른다 */
function aiPitTyre(c){const want=aiWx(c);if(want)c.nt=want;else if(c.nt=='I'||c.nt=='W')c.nt='M'}
/* 이번 랩 끝에 피트로 들어갈까 (계획된 피트는 race.js 가 따로 처리) */
function aiPitNow(c,rem,sc){const TH={S:50,M:58,H:66,I:60,W:65}[c.tire]||58,q=c.aiq??1;
 if(q<=0)return c.wear>TH+rnd(0,16)||(sc&&c.wear>45);
 if(q==1)return c.wear>TH+rnd(0,8)||(sc&&c.wear>35);
 if(sc&&c.wear>25&&c.age>3*LAPX&&c.stops<3)return true;/* 세이프티카: 싸게 갈아탄다 */
 if(c.wear>86)return true;/* 계획과 달리 너무 닳았다 */
 if(c.aiSp&&c.aiSp.some(s=>!s.done))return false;/* 계획이 남아 있으면 계획대로 */
 return c.wear>45&&c.wear+aiRate(c)*rem>97}/* 계획이 없으면 '완주 못 할 것 같을 때' 들어간다 */
/* 경기 중 개발: iq 1 = 예전과 같음 */
function aiRdTick(t){const q=AIQ(),pr=(.35+t.st.eng/250)*(q<=0?.75:q>=2?1.15:1);if(Math.random()>=pr)return;
 const P=Object.keys(PART).filter(k=>k!='cool'),p=q>=2?P.map(k=>[k,99-t.rd[k]+rnd(0,6)]).sort((a,b)=>b[1]-a[1])[0][0]:pick(P);
 aiAdd(t,p,devN(t,q>=2&&Math.random()<.4?2:1));aiCool(t,1)}
/* 시즌 사이 성장: iq 1 = 예전과 같음 (부품 2개 무작위 +1~4 · 크루 1개 +3) */
function aiSeasonGrow(t){const q=AIQ();t.radar=Math.min(WXC.radar.max,aiRadar(t)+(Math.random()<(q<=0?.2:q>=2?.5:.35)?1:0));const P=Object.keys(PART).filter(k=>k!='cool'),C=Object.keys(CREW);aiCool(t,2);
 if(q<2){for(let k=0;k<(q<=0?1:2);k++){const p=pick(P);aiAdd(t,p,devN(t,Math.round(rnd(1,4))))}const c=pick(C);t.pc[c]=Math.min(99,t.pc[c]+3);return}
 const low=(o,ks)=>ks.slice().sort((a,b)=>o[a]-o[b]);
 low(t.rd,P).slice(0,2).forEach(p=>{aiAdd(t,p,devN(t,Math.round(rnd(1,4))))});
 {const c=low(t.pc,C)[0];t.pc[c]=Math.min(99,t.pc[c]+3)}
 if(t.st){const ks=['eng','mech','pu','ch','ana'].filter(k=>typeof t.st[k]=='number');if(ks.length){const k=low(t.st,ks)[0];t.st[k]=Math.min(99,t.st[k]+3)}}
 (t.drivers||[]).forEach(d=>{if(!d)return;const ks=['brk','cor','ovt','def','wet','st','con','cmp','ene'].filter(k=>typeof d[k]=='number');low(d,ks).slice(0,2).forEach(k=>{d[k]=Math.min(95,d[k]+1)})})}
