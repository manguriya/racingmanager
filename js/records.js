/* ---------- 명성 시스템 (숫자만 바꾸면 조정됨) ---------- */
const REP_T=[0,60,140,240,360,500,670,870,1100,1370,1680,2040,2460,2950,3520,4180,4950,6000],
 REP_N=['무명','동네 팀','신생','도전자','다크호스','지역 강호','유망 구단','중견','상위권 단골','강호','우승 후보','신흥 명문','명문','최강','왕조','전설','불멸의 전설','신화'],
 REP_SL=[2,2,2,2,2,3,3,3,3,3,4,4,4,4,5,5,5,5],REP_MAX=8000;
const RP={win:30,p2:20,p3:14,pts:3,exc:2,excMax:14,under:-3,dnf:-2,pole:5,fl:4,dbl:10,cch:[120,70,40,20],dch:50,dru:25,sx:12,sxMax:40,sxu:6,sxuMax:20,decay:.96};
const FAN=v=>Math.round(ECON.fan.base+repTier(v)*ECON.fan.tier),MERCH=(v,tp)=>Math.round(repTier(v)*ECON.merch.tier+tp*ECON.merch.tp),PREM=k=>Math.round(k*ECON.prem/(REP_T.length-1)),FANS=v=>Math.round(v*150);/* 숫자는 econ.js 의 ECON 에서 조정 */
const repTier=v=>REP_T.reduce((k,t,i)=>v>=t?i:k,0);
const repNext=v=>{const k=repTier(v);return k>=REP_T.length-1?null:REP_T[k+1]};
const slots=()=>REP_SL[repTier(ME().rep||0)];
/* 명성 등급이 높을수록 열리는 스폰서 (기존 0~4번은 그대로, 5번 이후 추가) */
SP.push(['메트로 모빌리티',70,'top',6,65,50],['솔라리스 에너지',95,'pts',18,90,58],['엠파이어 보험',125,'top',4,120,65],['글로벌 텔레콤',150,'pts',30,140,70],['오메가 럭셔리',190,'top',3,200,75]);
/* 2026-12-17 확장 12곳 (10~21번). 세이브가 번호로 저장하므로 순서를 바꾸지 말고 뒤에만 추가 */
SP.push(['한빛 베이커리',35,'fin',0,28,0],['퀵런 택배',40,'top',10,36,0],['스파크 모바일',52,'pts',5,45,40],['하버 해운',65,'top',7,60,52],['픽셀 게임즈',72,'pts',10,72,53],['볼트 배터리',88,'top',5,85,57],
 ['노바 반도체',118,'pts',22,110,63],['스카이라인 호텔',135,'top',4,128,67],['아틀라스 중공업',142,'pts',28,135,68],['크라운 워치',165,'top',3,165,72],['오비탈 우주항공',178,'pts',35,180,74],['갤럭시 홀딩스',215,'top',2,230,78]);
const SPT=[0,0,2,5,7,5,7,9,12,15, 0,0,1,3,4,6,8,10,11,13,14,17];

function dbInit(){G.db||={v:1};const d=G.db;['trk','drv','team'].forEach(k=>d[k]||={});['seasons','races','awards'].forEach(k=>d[k]||=[]);G.repLog||=[];Object.values(d.trk).forEach(x=>{if(x.v!==2){x.v=2;x.bl=x.pt=x.bw=null;x.tr=null;(x.w||[]).forEach(q=>q.t=null)}if(x.tr===undefined)x.tr=null;recFix(x)})}
/* 랩 수 배율이 바뀌면 최단 레이스 시간을 새로 세운다. 적기 버그로 남은 말도 안 되게 짧은 랩 기록도 지운다 (우승자 명단은 유지) */
function recFix(x){if(x.lx===LAPX)return;x.lx=LAPX;x.bw=null;const T=CIRC.find(t=>t.id===x.id);if(!T)return;const min=realRec(T).pl*.7;for(const k of['bl','tr'])if(x[k]&&x[k].t<min)x[k]=null}
function repInit(){G.teams.forEach(t=>{if(t.rep==null)t.rep=Math.round(t.me?40+t.pts*1.5+(G.season-1)*50:30+Math.max(0,(t.car||50)-40)*4+t.pts*1.5+(G.season-1)*20);t.rep=Math.max(0,Math.min(REP_MAX,t.rep))})}
const _ensure=ensure;ensure=function(){_ensure();dbInit();repInit()};
function repAdd(t,v,why){const o=t.rep||0;if(v>0)v=Math.max(1,Math.round(v*Math.max(.5,1-.03*repTier(o))));t.rep=Math.max(0,Math.min(REP_MAX,o+v));if(t.me&&v&&why){G.repLog.unshift({s:G.season,r:G.race+1,d:Math.round(v),why});G.repLog.length=Math.min(G.repLog.length,80)}return t.rep-o}

/* ---------- 기록 DB ---------- */
function getDrv(d,t){const db=G.db.drv,x=db[d.name]||(db[d.name]={n:d.name,team:t.name,teams:[t.name],deb:G.season,age:d.age||0,r:0,w:0,p:0,pl:0,fl:0,pts:0,dnf:0,ch:0,dotd:0,best:99,aw:[],sea:{}});if(x.team!==t.name){x.team=t.name;if(!x.teams.includes(t.name))x.teams.push(t.name)}x.age=d.age||x.age;return x}
function getTeam(t){const db=G.db.team,x=db[t.name]||(db[t.name]={n:t.name,c:t.color,me:!!t.me,gp:0,w:0,p:0,pl:0,fl:0,pts:0,ch:0,dch:0,best:99,sea:{}});x.c=t.color;x.me=!!t.me;return x}
/* 서킷 기록은 트랙 id 가 키 (cv6~). n 은 마지막으로 본 표시 이름 */
/* 기록 v2: 모든 시간은 '표시 초'(실제 시간 환산) — 공식 랩 레코드(bl, 결승 패스티스트 랩만) · 폴 레코드(pt, 예선 1위 랩) · 트랙 레코드(tr, 연습·예선·결승 통틀어 최속) · 최단 레이스 시간(bw, 우승자의 총 레이스 시간 — 랩타임이 아님) */
function getTrk(T){const db=G.db.trk,x=db[T.id]||(db[T.id]={id:T.id,v:2,n:T.n,g:0,lx:LAPX,bl:null,pt:null,tr:null,bw:null,w:[]});x.n=T.n;
 if(x.v!==2){/* 예전 세이브: 이전 시간 배율로 저장된 기록은 지금 기준과 맞지 않아 초기화 (우승자 명단은 유지) */x.v=2;x.bl=x.pt=x.bw=null;x.tr=null;(x.w||[]).forEach(q=>q.t=null)}
 if(x.tr===undefined)x.tr=null;return x}

/* 레이스 1회가 끝날 때 호출 (settle 안) — 기록 저장 + 명성 변동 */
function recordRace(tp){
 dbInit();repInit();
 const db=G.db,T=TK(),tn=T.n,s=G.season,rn=G.race+1,nf=R.fin.length,o=R.fin.concat([...R.dnf].reverse()),all=R.cars;
 const rate=c=>(c.team.car||50)*.6+(c.drv.pace||50)*.4,exp=new Map([...all].sort((a,b)=>rate(b)-rate(a)).map((c,i)=>[c,i+1]));
 const pole=all[0],fl=o.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0],win=R.fin[0],wt=win?(win.finT+win.pen/K)*K:0,flD=fl?fl.best*K:null;/* 표시 초 */
 const trk=getTrk(T);trk.g++;
 const info=(c,t)=>({t,d:c.drv.name,tm:c.team.name,td:tDisp(c.team,1),c:c.team.color,s,me:!!c.team.me});
 if(fl&&(!trk.bl||flD<trk.bl.t))trk.bl=info(fl,flD);/* 공식 랩 레코드: 결승 중 기록만 */
 let pt=null;try{const e=qGrid()[0];if(e&&e.t&&e.t[2]!=null)pt=e.t[2]}catch(x){}
 if(pt!=null&&pole&&(!trk.pt||pt<trk.pt.t))trk.pt=info(pole,pt);
 if(win&&(!trk.bw||wt<trk.bw.t))trk.bw=info(win,wt);
  /* 트랙 레코드: 연습·예선(모든 세그먼트)·결승 중 가장 빠른 랩 */
  try{const cand=[];if(fl)cand.push({...info(fl,flD),src:'결승'});
   const eInfo=(ti,di,tm,src)=>{const T0=G.teams[ti],D0=T0&&T0.drivers[di];return D0?{t:tm,d:D0.name,tm:T0.name,c:T0.color,s,me:!!T0.me,src}:null};
   ((G.wk&&G.wk.q&&G.wk.q.e)||[]).forEach(x=>(x.t||[]).forEach(v=>{if(v!=null){const q=eInfo(x.ti,x.di,v,'예선');if(q)cand.push(q)}}));
   ((G.wk&&G.wk.fpRes)||[]).forEach(x=>{if(x&&x.t!=null){const q=eInfo(x.ti,x.di,x.t,'연습');if(q)cand.push(q)}});
   const bt=cand.sort((a,b)=>a.t-b.t)[0];if(bt&&(!trk.tr||bt.t<trk.tr.t))trk.tr=bt}catch(x){}
 if(win)trk.w.push({s,r:rn,d:win.drv.name,tm:win.team.name,td:tDisp(win.team,1),c:win.team.color,me:!!win.team.me,t:wt,pole:pole?pole.drv.name:''});
 let star=null,bx=-99;
 o.forEach((c,i)=>{
  const fin=i<nf,P=i+1,p=fin?(PTS[i]||0):0,dr=getDrv(c.drv,c.team),tm=getTeam(c.team),ss=dr.sea[s]||(dr.sea[s]={t:c.team.name,pts:0,w:0,p:0,pl:0,fl:0,r:0,x:0,dnf:0}),nm=c.code||c.drv.name,ex=exp.get(c),df=fin?ex-P:0;
  dr.r++;ss.r++;ss.t=c.team.name;(dr.rs||(dr.rs=[])).push({s,r:rn,tn,t:c.team.name,g:all.indexOf(c)+1,p:fin?P:0});if(dr.rs.length>12)dr.rs.shift();dr.pts+=p;ss.pts+=p;tm.pts+=p;
  if(fin){if(P<dr.best)dr.best=P;if(P==1){dr.w++;ss.w++;tm.w++}if(P<=3){dr.p++;ss.p++;tm.p++}ss.x+=df}else{dr.dnf++;ss.dnf++}
  if(c===pole){dr.pl++;ss.pl++;tm.pl++}
  if(c===fl){dr.fl++;ss.fl++;tm.fl++}
  if(fin){
   if(P==1)repAdd(c.team,RP.win,nm+' 우승');else if(P==2)repAdd(c.team,RP.p2,nm+' 2위 (포디움)');else if(P==3)repAdd(c.team,RP.p3,nm+' 3위 (포디움)');else if(P<=10)repAdd(c.team,RP.pts,nm+' 포인트 피니시');
   if(df>=2)repAdd(c.team,Math.min(RP.excMax,df*RP.exc),nm+' 예상 '+ex+'위 → '+P+'위 (예상 초과)');
   else if(df<=-5)repAdd(c.team,RP.under,nm+' 예상 '+ex+'위 → '+P+'위 (기대 이하)');
  }else repAdd(c.team,RP.dnf,nm+' 리타이어');
  const sc=fin?df+(P==1?3:0)+(c===fl?1:0):-99;if(sc>bx){bx=sc;star=c}
 });
 G.teams.forEach(t=>{const tm=getTeam(t);tm.gp++;if(o.filter((c,i)=>i<3&&i<nf&&c.team===t).length>=2)repAdd(t,RP.dbl,'더블 포디움')});
 if(pole)repAdd(pole.team,RP.pole,pole.drv.name+' 폴 포지션');
 if(fl)repAdd(fl.team,RP.fl,fl.drv.name+' 패스트 랩');
 if(star)getDrv(star.drv,star.team).dotd++;
 db.races.push({s,r:rn,tn,tid:T.id,w:win?win.drv.name:'',wt:win?win.team.name:'',wd:win?tDisp(win.team,1):'',wc:win?win.team.color:'#888',wtm:wt,u:1,pod:R.fin.slice(0,3).map(c=>c.drv.name),podT:R.fin.slice(0,3).map(c=>c.team.name),pole:pole?pole.drv.name:'',pt,fl:fl?fl.drv.name:'',flt:fl?flD:null,flT:fl?fl.team.name:'',dotd:star?star.drv.name:'',dn:R.dnf.length,my:R.pl.map(c=>{const i=o.indexOf(c);return i<nf?i+1:0}),mp:tp});
 if(db.races.length>400)db.races.splice(0,db.races.length-400);
}

const AWN={CCH:'컨스트럭터 챔피언',DCH:'드라이버 챔피언',DRU:'드라이버 준우승',D3:'드라이버 3위',WIN:'시즌 최다승',POL:'폴 포지션 왕',FLP:'패스트랩 왕',MVP:'시즌 MVP',ROK:'신인상'},AWI={CCH:'🏅',DCH:'🏆',DRU:'🥈',D3:'🥉',WIN:'🥇',POL:'⏱',FLP:'⚡',MVP:'⭐',ROK:'🌱'},AWO=['CCH','DCH','DRU','D3','WIN','POL','FLP','MVP','ROK'];

/* 시즌 마지막 레이스 정산 직후: 시즌 결산 · 수상 · 명성 보너스 */
function finalizeSeason(){
 dbInit();const db=G.db,s=G.season;if(db.seasons.some(x=>x.s==s))return;
 const me=ME(),ts=[...G.teams].sort((a,b)=>b.pts-a.pts),all=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))).sort((a,b)=>b.d.pts-a.d.pts),rs=db.races.filter(x=>x.s==s);
 const rt=t=>(t.car||50)*.6+avg(t.drivers.map(d=>d.pace||50))*.4,ex=new Map([...G.teams].sort((a,b)=>rt(b)-rt(a)).map((t,i)=>[t,i+1]));
 ts.forEach((t,i)=>{const P=i+1,tm=getTeam(t);tm.sea[s]={pos:P,pts:t.pts,w:rs.filter(x=>x.wt==t.name).length,p:rs.reduce((a,x)=>a+x.podT.filter(n=>n==t.name).length,0)};if(P<tm.best)tm.best=P;
  if(P<=RP.cch.length)repAdd(t,RP.cch[P-1],P==1?'컨스트럭터 챔피언':'컨스트럭터 '+P+'위');
  if(P==1){tm.ch++;db.awards.push({s,k:'CCH',d:'',tm:t.name,td:tDisp(t,1),c:t.color,me:!!t.me})}
  const df=ex.get(t)-P;
  if(df>=1)repAdd(t,Math.min(RP.sxMax,df*RP.sx),'시즌 예상 '+ex.get(t)+'위 → '+P+'위 (예상 초과)');
  else if(df<=-2)repAdd(t,-Math.min(RP.sxuMax,(-df-1)*RP.sxu),'시즌 예상 '+ex.get(t)+'위 → '+P+'위 (기대 이하)')});
 all.forEach((x,i)=>{const dr=getDrv(x.d,x.t),ss=dr.sea[s]||(dr.sea[s]={t:x.t.name,pts:0,w:0,p:0,pl:0,fl:0,r:0,x:0,dnf:0});ss.pos=i+1;ss.pts=x.d.pts;ss.t=x.t.name});
 const giveD=(k,x)=>{const dr=db.drv[x.d.name];db.awards.push({s,k,d:x.d.name,tm:x.t.name,td:tDisp(x.t,1),c:x.t.color,me:!!x.t.me});if(dr)dr.aw.push({s,k})};
 if(all[0]){giveD('DCH',all[0]);getDrv(all[0].d,all[0].t).ch++;getTeam(all[0].t).dch++;repAdd(all[0].t,RP.dch,'드라이버 챔피언 배출 ('+all[0].d.name+')')}
 if(all[1]){giveD('DRU',all[1]);repAdd(all[1].t,RP.dru,'드라이버 준우승 배출 ('+all[1].d.name+')')}
 if(all[2])giveD('D3',all[2]);
 const best=(f,min)=>{let b=null,bv=min-1;all.forEach(x=>{const dr=db.drv[x.d.name],ss=dr&&dr.sea[s];if(!ss)return;const v=f(ss,dr);if(v>bv){bv=v;b=x}});return b};
 [['WIN',ss=>ss.w,2],['POL',ss=>ss.pl,2],['FLP',ss=>ss.fl,2],['MVP',ss=>ss.x+ss.w*3,8]].forEach(([k,f,m])=>{const b=best(f,m);if(b)giveD(k,b)});
 const rk=best((ss,dr)=>dr.deb==s&&(dr.age||99)<=24?ss.pts+1:-1,0);if(rk)giveD('ROK',rk);
 const my=ts.indexOf(me)+1,md=all.findIndex(x=>x.t===me)+1,pk=x=>x?{n:x.d.name,tm:x.t.name,td:tDisp(x.t,1),c:x.t.color,pts:x.d.pts}:null;
 db.seasons.push({s,dch:pk(all[0]),dru:pk(all[1]),cch:{tm:ts[0].name,td:tDisp(ts[0],1),c:ts[0].color,pts:ts[0].pts},my:{pos:my,pts:me.pts,dpos:md,rep:me.rep},n:rs.length});
}

/* 경기 정산 (기존 settle 대체) — 기록 저장, 명성 반영, 팬·굿즈 수입, 스폰서 슬롯
   0-D ③ : 기록 저장(recordRace)과 시즌 결산(finalizeSeason)은 직접 부르지 않고 사건으로 알린다.
     race:result  (수입 계산 전) → recordRace 가 구독 (명성이 먼저 바뀌어야 팬 수입이 맞음)
     race:settle  (정산 끝)       → 마지막 경기면 finalizeSeason 이 구독
   구독자가 없거나 실패해도 경기가 진행되도록 안전장치를 둔다. */
function settle(tp){
 dbInit();repInit();
 const best=Math.min(99,...R.pl.map(c=>R.fin.indexOf(c)).filter(i=>i>=0).map(i=>i+1)),both=R.pl.every(c=>R.fin.includes(c)),it=[],last=G.race+1>=RACES;
 if(EV.count('race:result'))EV.emit('race:result',{season:G.season,round:G.race+1,tp,last});else recordRace(tp);
 /* Phase 1 ① : 중계권료·득점 보너스·시즌 상금은 econ.js 가 이 사건을 받아 넣는다 (예전 '성적 상금' 대체). add(이름, 금액, 분류) */
 EV.emit('settle:income',{season:G.season,round:G.race+1,tp,last,add:(n,v,k)=>{it.push([n,Math.round(v)||0,k||''])}});
 const spay=spSettle(it,last);
 const m=ME(),k=repTier(m.rep||0);
 if(spay&&k>0)it.push(['명성 스폰서 프리미엄 (+'+PREM(k)+'%)',Math.round(spay*PREM(k)/100)]);
 it.push(['팬 수입 (팬 '+fmtN(FANS(m.rep))+'명)',FAN(m.rep)]);
 it.push(['굿즈 · 머천다이징',MERCH(m.rep,tp)]);
 it.push(...costs());const dn=tickRD(false);dn.forEach(v=>it.push(['R&D 완료: '+v,0]));if(m.money<0)it.push(['부채 이자',Math.round(m.money*ECON.debt)]);
 const sum=it.reduce((a,v)=>a+v[1],0);m.money+=sum;G.debt=m.money<0?G.debt+1:0;G.log.unshift({s:G.season,r:G.race+1,it,sum});G.log.length=Math.min(G.log.length,20);
 EV.emit('race:settle',{season:G.season,round:G.race+1,tp,sum,last});
 if(last)finalizeSeason();/* 안전장치: 구독자가 이미 결산했으면 아무것도 하지 않는다 (시즌당 한 번) */
 return{it,sum}}
EV.on('race:result',function recordOnResult(d){recordRace(d.tp)},100,'경기 기록·명성 저장 (recordRace)');
EV.on('race:settle',function finalizeOnSettle(d){if(d.last)finalizeSeason()},100,'시즌 결산 (finalizeSeason)');
function finance(){viewSpon('ct')}

/* ---------- 상단 메뉴 ---------- */
const NAVT=[['season','🏁 시즌'],['sched','📅 일정'],['team','🏢 구단'],['drv','🧑‍✈️ 선수'],['car','🚗 차량'],['fac','🏭 시설'],['spon','💼 스폰서'],['rec','📚 기록실'],['atlas','🗺️ 트랙 도감']];
const SUBT={fac:[['bld','시설'],['data','📊 데이터센터']],season:[['ov','개요'],['std','순위표'],['gra','순위 그래프'],['res','경기 결과']],team:[['ov','구단 개요'],['rep','명성 시스템'],['rank','구단 랭킹']],drv:[['my','내 선수'],['mkt','이적 시장']],car:[['dev','설계'],['parts','부품'],['liv','리버리']],spon:[['ct','스폰서 계약'],['fin','수입 · 지출']],rec:[['trk','트랙 기록'],['drv','드라이버'],['team','구단'],['awd','수상'],['his','시즌 역사']]};
let NS={tab:'season',sub:'ov'};
function navHTML(t,s){NS={tab:t,sub:s||(SUBT[t]?SUBT[t][0][0]:'')};const m=ME(),tr=repTier(m.rep||0);
 return`<div class="mnav"><div class="mt">${typeof sbHTML=='function'?sbHTML():''}${NAVT.map(([k,n])=>`<button class="${k==t?'on':''}" onclick="goTab('${k}')">${n}</button>`).join('')}</div><div class="ms"><span class="mut">💰 <b style="color:var(--tx)">${Math.round(m.money)}</b></span><span class="rb t${tr}" title="구단 명성">${REP_N[tr]} · ${fmtN(m.rep||0)}</span><button onclick="exportJSON()" title="현재 저장을 JSON 파일로 내려받기">📤 JSON 저장</button><button onclick="importPick(CUR)" title="JSON 파일에서 불러오기">📥 불러오기</button><button onclick="setup()">💾 슬롯</button></div></div>${SUBT[t]?`<div class="msub">${SUBT[t].map(([k,n])=>`<button class="${k==NS.sub?'on':''}" onclick="goTab('${t}','${k}')">${n}</button>`).join('')}</div>`:''}`}
function injectNav(t,s){const a=$('#app');if(a)a.insertAdjacentHTML('afterbegin',navHTML(t,s))}
function goTab(t,s){ensure();if(G.debt>=debtMax()){hub();return}
 const f={season:()=>viewSeason(s),sched:()=>calendar(),team:()=>viewTeam(s),drv:()=>s=='mkt'?transfer():viewDrivers(),car:()=>s=='liv'?livery():s=='parts'?viewParts():rdView(),rd:()=>rdView(),fac:()=>s=='data'?viewData():facView(),spon:()=>viewSpon(s),rec:()=>viewRec(s),atlas:()=>viewAtlas()};
 f[t]();window.scrollTo(0,0)}

const debtMax=()=>(typeof G!=="undefined"&&G&&G.rules&&G.rules.debt)||3;
function hub(){ensure();
 if(G.debt>=debtMax()){$('#app').innerHTML=`<div class="card"><h2>파산</h2><p>${debtMax()}경기 연속 적자 상태가 이어져 팀이 해체됐습니다.</p><button class="big" onclick="localStorage.removeItem(slotKey(CUR));location.reload()">새 팀 창설</button></div>`;return}
 viewSeason('ov')}

/* 공용 표 조각 */
const raceTable=L=>L.length?`<table class="rt rt2"><tr><th>R<th>서킷<th>우승<th>포디움<th>폴<th>패스트랩<th>MVP<th>내 결과</tr>${L.map(x=>`<tr><td class="pos">${x.r}<td>${E(x.tn)}<td style="box-shadow:inset 4px 0 0 ${CL(x.wc)}"><b>${E(x.w)}</b><div class="mut" style="font-size:12px">${tNm(x.wt,x.wd)}</div><td class="mut" style="font-size:12px">${x.pod.map((n,i)=>(i+1)+' '+E(n)).join('<br>')}<td>${E(x.pole)}<td>${E(x.fl)}${x.flt?`<div class="mut" style="font-size:12px">${FQ(x.u?x.flt:x.flt*3)}</div>`:''}<td>${E(x.dotd)}<td>${(x.my||[]).map(p=>p?'P'+p:'DNF').join(' · ')}${x.mp?` <b>+${x.mp}</b>`:''}</tr>`).join('')}</table>`:'<p class="mut">아직 기록된 레이스가 없습니다. 첫 레이스를 마치면 쌓이기 시작합니다.</p>';
const chip=(a,b,c)=>`<div class="chip"><span class="mut">${a}</span><b>${b}</b><span class="mut">${c||''}</span></div>`;

/* 순위 변동: 직전 경기 전 누적 점수(G.db.prog, standings.js)로 낸 순위와 지금 순위를 비교.
   base 는 정렬 전 목록 (동점 순서를 지금 순위표와 똑같이 맞추기 위해). 비교할 기록이 없으면 표시하지 않음 */
function rkMove(base,sorted,kind,name,rounds){
  const S=((G.db.prog||{})[G.season]||{})[kind],prev=x=>{const e=S&&S[name(x)],p=e&&(kind=='d'?e.p:e);return p?p[rounds-2]:null};
  const ok=rounds>1&&base.some(x=>prev(x)!=null),old=ok?[...base].sort((a,b)=>(prev(b)||0)-(prev(a)||0)):null;
  return(x,i)=>{let m='';
    if(ok&&prev(x)!=null){const d=old.indexOf(x)-sorted.indexOf(x);
      m=`<i class="mv ${d>0?'u':d<0?'d':''}" title="${d?`지난 경기 후 ${Math.abs(d)}계단 ${d>0?'상승':'하락'}`:'순위 변동 없음'}">${d>0?'▲'+d:d<0?'▼'+-d:'–'}</i>`}
    return`<td class="pos rkc" data-sv="${i+1}">${i+1}${m}`}}

/* ---------- 시즌 ---------- */
function viewSeason(sub){sub=sub||'ov';ensure();if(sub=='gra')return viewStdGraph();
 const me=ME(),end=G.race>=RACES,db=G.db,rs=db.races.filter(x=>x.s==G.season),ts=[...G.teams].sort((a,b)=>b.pts-a.pts),dr=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))).sort((a,b)=>b.d.pts-a.d.pts),sd=db.seasons.find(x=>x.s==G.season),k=repTier(me.rep||0),pos=ts.indexOf(me)+1;
 const head=`<div class="top"><h1>${E(me.name)}</h1><div>💰 <b>${Math.round(me.money)}</b> · 시즌 ${G.season} · ${end?'시즌 종료':`R${G.race+1}/${RACES}`}</div></div>`;
 const act=end?`<div class="card"><h2>🏆 시즌 ${G.season} 종료 — 컨스트럭터 챔피언: ${E(ts[0].name)}</h2>${sd&&sd.dch?`<p>드라이버 챔피언 <b>${E(sd.dch.n)}</b> (${E(sd.dch.tm)}) · 내 팀 ${sd.my.pos}위 · ${sd.my.pts}점</p>`:''}<button class="big" onclick="seasonSetup()">다음 시즌 설정</button> <button onclick="goTab('rec','awd')">🏅 시즌 수상 보기</button></div>`
  :`<div class="card"><button class="big" onclick="prep()">▶ 레이스 위크엔드 (프랙티스·예선·전략) — R${G.race+1} ${TK().n}, ${TK().l}랩</button> <button onclick="cycDiff()" title="${difLines(G.diff||'normal').join(' / ').replace(/"/g,'')}">⚖ 난이도: ${DIF[G.diff||'normal'].n}</button>${G.debt?`<p>⚠ 적자 ${G.debt}경기 연속.${debtMax()<99?` ${debtMax()}경기 연속이면 파산합니다.`:''}</p>`:''}</div>`;
 let body='';
 const dBase=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))),dOld=dBase.map(x=>dr.find(y=>y.d===x.d)),
  tMv=rkMove(G.teams,ts,'t',t=>t.name,rs.length),dMv=rkMove(dOld,dr,'d',x=>x.d.name,rs.length);
 if(sub=='ov'){
  const last=rs[rs.length-1],top=dr.slice(0,10).map((x,i)=>[x,i]).concat(dr.map((x,i)=>[x,i]).slice(10).filter(([x])=>x.t.me));
  const cta=end?'':`<div class="sgo"><button class="big" onclick="prep()" title="프랙티스 · 예선 · 전략">▶ 레이스 위크엔드</button><button onclick="cycDiff()" title="${difLines(G.diff||'normal').join(' / ').replace(/"/g,'')}">⚖ 난이도: ${DIF[G.diff||'normal'].n}</button></div>${G.debt?`<p class="swarn">⚠ 적자 ${G.debt}경기 연속.${debtMax()<99?` ${debtMax()}경기 연속이면 파산합니다.`:''}</p>`:''}`;
  body=`<div class="dash sdash"><div class="d-full">${end?act:''}${seaSum(me,pos,ts.length,k)}</div>
  ${end?'':`<div class="d-col">${nxCard(TK()).replace(/<\/div>$/,()=>cta+'</div>')}</div>`}
  <div class="card"><h3>팀 순위</h3><table class="trk"><tr><th>#<th>팀<th>점수</tr>${ts.map((t,i)=>`<tr class="${t.me?'me':''}">${tMv(t,i)}<td>${dotTS(t.color,t.name)}<td>${t.pts}</tr>`).join('')}</table></div>
  <div class="card"><h3>드라이버 순위 <span class="mut">TOP10</span></h3><table class="drk"><tr><th>#<th>드라이버<th>팀<th>점수</tr>${top.map(([x,i])=>`<tr class="${x.t.me?'me':''}">${dMv(x,i)}<td>${E(x.d.name)}<td>${tNm(x.t)}<td>${x.d.pts}</tr>`).join('')}</table></div>
  ${last?`<div class="d-full slast"><b>지난 경기 R${last.r} ${E(last.tn)}</b>${(last.my||[]).length?`<span class="smy">내 팀 ${last.my.map(p=>p?'P'+p:'DNF').join(' · ')}${last.mp?` (+${last.mp}점)`:''}</span>`:''}<span class="mut">우승 ${E(last.w)} · 폴 ${E(last.pole)} · 패스트랩 ${E(last.fl)} · MVP ${E(last.dotd)}</span></div>`:''}
  <div class="d-full">${calStrip(rs)}</div></div>`;
 }else if(sub=='std'){
  const sg=n=>{const x=db.drv[n],s=x&&x.sea[G.season];return s||{w:0,p:0,pl:0,fl:0}};
  body=act+`<div class="card"><button onclick="goTab('season','gra')">📈 순위 그래프 보기 (구단 · 드라이버 점수 추이)</button></div><div class="grid2"><div class="card"><h3>컨스트럭터 순위</h3><table class="rt"><tr><th>#<th>팀<th>점수<th>승<th>포디움<th>명성</tr>${ts.map((t,i)=>{const w=rs.filter(x=>x.wt==t.name).length,p=rs.reduce((a,x)=>a+x.podT.filter(n=>n==t.name).length,0);return`<tr class="${t.me?'me':''}">${tMv(t,i)}<td>${dotTS(t.color,t.name)}<td><b>${t.pts}</b><td>${w}<td>${p}<td><span class="rb t${repTier(t.rep||0)}">${REP_N[repTier(t.rep||0)]}</span></tr>`}).join('')}</table></div>
  <div class="card"><h3>드라이버 순위</h3><div style="max-height:560px;overflow:auto"><table class="rt"><tr><th>#<th>드라이버<th>점수<th>승<th>포디움<th>폴<th>FL</tr>${dr.map((x,i)=>{const s=sg(x.d.name);return`<tr class="${x.t.me?'me':''}">${dMv(x,i)}<td style="box-shadow:inset 4px 0 0 ${CL(x.t.color)}"><b>${E(x.d.name)}</b><div class="mut" style="font-size:12px">${tNm(x.t)}</div><td><b>${x.d.pts}</b><td>${s.w}<td>${s.p}<td>${s.pl}<td>${s.fl}</tr>`}).join('')}</table></div></div></div>`;
 }else{
  const upc=G.cal.slice(rs.length).map((c,i)=>`<tr><td class="pos">${rs.length+i+1}<td>${trk(c).n}<td class="mut" colspan="6">${dateTx(rs.length+i)} · ${contName(trk(c))} · ${trk(c).km}km · ${trk(c).l}랩 · 예정</tr>`).join('');
  body=`<div class="card"><h3>시즌 ${G.season} 경기 결과</h3>${raceTable(rs)}${upc?`<table class="rt rt2" style="margin-top:8px">${upc}</table>`:''}</div>`;
 }
 $('#app').innerHTML=(sub=='ov'?'':head)+body;injectNav('season',sub)}


/* UI-3 본부 대시보드 조각 */
/* 시즌 요약: 순위·자금(이사회 목표 포함)은 크게, 명성·보상은 작게 */
function seaSum(me,pos,n,k){const b=bdNow(),r=b&&b.res,money=r?r.money:Math.round(me.money),p=r?r.pos:pos;
 const st=(ok,t)=>`<em class="${ok?'ok':'no'}">${t}</em>`,box=(c,l,v,s)=>`<div class="sk ${c}"><span class="mut">${l}</span><b>${v}</b><span>${s}</span></div>`;
 return`<div class="ssum"><div class="sk sname"><div>${dotT(me.color,me.name)}</div><span class="mut">시즌 ${G.season}</span></div>
 ${box('','컨스트럭터 순위',`${p}위<small> / ${n} · ${me.pts}점</small>`,b?(G.race||r?st(p<=b.exp,`목표 ${b.exp}위 이내 ${p<=b.exp?'달성':'미달'}`):`목표 ${b.exp}위 이내`):'')}
 ${box('',r?'평가 시 자금':'자금',money+'💰',b?st(money>=b.cash,`시즌 말 목표 ${b.cash} · ${money>=b.cash?'달성':(b.cash-money)+' 부족'}`):'')}
 ${box('sub','구단 명성',`${REP_N[k]}<small> ${fmtN(me.rep||0)}점</small>`,`<span class="mut">스폰서 ${G.sp.length}/${REP_SL[k]} · 팬 수입 +${FAN(me.rep||0)}/경기</span>`)}
 ${b?box('sub',r?'이사회 평가':'순위 목표 보상',r?(r.ok?r.pay+'💰 지급':'경고'):`약 ${bdMoney(b.exp,b.exp)}💰<small> · 명성 +${BD.rep}</small>`,b.warn?`<em class="no">경고 ${b.warn}회 · 새 스폰서 계약금 −${Math.round((1-bdSpon())*100)}%</em>`:''):''}</div>`}
function nxCard(T){const c=T.cl||(T.climate?{a:T.climate.air,s:T.climate.sun,r:T.climate.rain}:null),r=G.db.trk[T.id];
 const tile=(l,v,u)=>`<div class="nxt"><span class="mut">${l}</span><b>${v}${u?`<small>${u}</small>`:''}</b></div>`;
 const rain=c?Math.round(c.r*100):null,wi=rain==null?'':rain<15?'☀️':rain<35?'⛅':'🌧',ab=T.ab!=null?(T.ab>=1.1?['높음','hi']:T.ab<=.9?['낮음','lo']:['보통','md']):null;
 const chips=[`<span class="nxp">${T.dir==1?'↻ 시계':'↺ 반시계'}</span>`,
  c?`<span class="nxp">🌡 ${c.a}℃</span>`:'',
  c?`<span class="nxp nxrain" title="비 올 확률">${wi} 비 ${rain}%<i style="--w:${rain}%"></i></span>`:'',
  ab?`<span class="nxp ab-${ab[1]}" title="노면 마모">🏎️ 노면 마모 ${ab[0]}</span>`:'',typeof homeChip=='function'?homeChip(T):''].join('');
 return`<div class="card nxc"><h3>다음 경기 · R${G.race+1} / ${G.cal.length} · ${dateTx(G.race)}</h3>
 <div class="nxn"><b>${E(T.n)}</b><span class="nxb">${contName(T)}</span><span class="nxb${T.st?' st':''}">${T.st?'시가지':'상설'}</span>${nightTag(T)?'<span class="nxb nt">🌙 야간</span>':''}</div>
 <div class="nxmap">${atlMap(T,280,160,14)}</div>
 <div class="nxg">${tile('코스 길이',T.km,'km')}${tile('랩 수',T.l,'랩')}${typeof tspLabel=='function'?tile('타이어',tspLabel(T.id),''):''}${tile('코너',T.t,'개')}</div>
 <div class="nxcs">${chips}</div>
 ${r&&r.bl?`<div class="nxbl"><span class="mut">🏆 베스트 랩</span><b>${FQ(r.bl.t)}</b><span class="mut">${E(r.bl.d)}</span></div>`:''}</div>`}
function calStrip(rs){return seasonBoard(rs)}

/* ---------- 구단 (명성) ---------- */
function viewTeam(sub){sub=sub||'ov';ensure();
 const me=ME(),k=repTier(me.rep||0),nx=repNext(me.rep||0),db=G.db,tm=db.team[me.name]||{gp:0,w:0,p:0,pl:0,fl:0,pts:0,ch:0,dch:0,best:99,sea:{}};
 const head=`<div class="card"><div class="top"><h2>${dotT(me.color,me.name)}</h2><span class="rb t${k}">${REP_N[k]}</span></div><p>명성 <b>${fmtN(me.rep)}</b>${nx?` · 다음 등급 <b>${REP_N[k+1]}</b>까지 ${fmtN(nx-me.rep)}점`:' · 최고 등급'}</p><div class="rbar"><i style="width:${nx?Math.round((me.rep-REP_T[k])/(nx-REP_T[k])*100):100}%"></i></div><p class="mut">팬 ${fmtN(FANS(me.rep))}명 · 경기당 팬 수입 ${FAN(me.rep)}💰 · 스폰서 슬롯 ${G.sp.length}/${REP_SL[k]}${k>0?' · 스폰서 수입 +'+PREM(k)+'%':''}</p></div>`;
 let body='';
 if(sub=='ov'){
  const se=Object.entries(tm.sea).sort((a,b)=>b[0]-a[0]);
  body=head+`<div class="chips">${chip('통산 우승',tm.w,'포디움 '+tm.p)}${chip('폴 포지션',tm.pl,'패스트랩 '+tm.fl)}${chip('컨스트럭터 타이틀',tm.ch,'드라이버 타이틀 '+tm.dch)}${chip('통산 득점',tm.pts,'출전 '+tm.gp+'경기')}${chip('최고 시즌 순위',tm.best<99?tm.best+'위':'–','')}</div>
  <div class="card"><h3>시즌별 성적</h3>${se.length?`<table class="rt rt2"><tr><th>시즌<th>순위<th>점수<th>우승<th>포디움</tr>${se.map(([s,x])=>`<tr><td>S${s}<td class="pos">${x.pos}<td>${x.pts}<td>${x.w}<td>${x.p}</tr>`).join('')}</table>`:'<p class="mut">첫 시즌을 마치면 시즌별 성적이 쌓입니다.</p>'}</div>
  <div class="card"><button onclick="goTab('car','liv')">🎨 리버리 디자이너</button> <button onclick="goTab('spon','ct')">💼 스폰서 계약</button> <button onclick="goTab('rec','team')">📚 구단 기록 비교</button></div>`;
 }else if(sub=='rep'){
  const lg=G.repLog.slice(0,30);
  body=head+`<div class="grid2"><div class="card"><h3>명성 등급 혜택</h3><table class="rt rt2"><tr><th>등급<th>필요 명성<th>스폰서 슬롯<th>스폰서 수입<th>팬 수입(경기당)</tr>${REP_N.map((n,i)=>`<tr class="${i==k?'me':''}"><td><span class="rb t${i}">${n}</span><td>${REP_T[i]}<td>${REP_SL[i]}<td>+${PREM(i)}%<td>${FAN(REP_T[i])}💰</tr>`).join('')}</table><p class="mut" style="font-size:12px">등급이 오르면 계약할 수 있는 스폰서 종류도 늘어납니다. (스폰서 메뉴에서 확인)</p></div>
  <div class="card"><h3>명성을 얻는 방법</h3><table class="rt rt2"><tr><th>활동<th>명성</tr>
  <tr><td>레이스 우승 / 2위 / 3위<td>+${RP.win} / +${RP.p2} / +${RP.p3}</tr><tr><td>포인트 피니시 (4~10위)<td>+${RP.pts}</tr><tr><td>예상 순위보다 높게 완주 (1계단당 +${RP.exc}, 2계단 이상부터)<td>최대 +${RP.excMax}</tr><tr><td>예상 순위보다 5계단 이상 낮게 완주<td>${RP.under}</tr><tr><td>리타이어<td>${RP.dnf}</tr><tr><td>폴 포지션 / 패스트 랩<td>+${RP.pole} / +${RP.fl}</tr><tr><td>더블 포디움 (두 대 모두 3위 이내)<td>+${RP.dbl}</tr>
  <tr><td>컨스트럭터 1~4위 (시즌 종료)<td>+${RP.cch.join(' / +')}</tr><tr><td>드라이버 챔피언 / 준우승 배출<td>+${RP.dch} / +${RP.dru}</tr><tr><td>시즌 순위가 예상보다 높음 (1계단당 +${RP.sx})<td>최대 +${RP.sxMax}</tr><tr><td>시즌 순위가 예상보다 2계단 이상 낮음<td>-${RP.sxu} ~ -${RP.sxuMax}</tr><tr><td>새 시즌 시작 (자연 감소)<td>-${Math.round((1-RP.decay)*100)}%</tr></table>
  <p class="mut" style="font-size:12px">예상 순위 = 차량 종합 60% + 드라이버 페이스 40%를 합산한 능력 순위입니다. 약한 차로 좋은 성적을 내면 보너스가 큽니다.</p></div></div>
  <div class="card"><h3>최근 명성 변동</h3>${lg.length?`<table class="rt rt2"><tr><th>시즌/경기<th>내용<th>변동</tr>${lg.map(x=>`<tr><td>S${x.s} R${x.r}<td>${E(x.why)}<td class="${x.d>0?'up':'dn'}">${sgn(x.d)}</tr>`).join('')}</table>`:'<p class="mut">아직 변동 내역이 없습니다. 레이스를 치르면 여기에 쌓입니다.</p>'}</div>`;
 }else{
  const L=[...G.teams].sort((a,b)=>(b.rep||0)-(a.rep||0));
  body=`<div class="card"><h3>구단 랭킹 (명성순)</h3><table class="rt rt2"><tr><th>#<th>구단<th>등급<th>명성<th>팬<th>통산 우승<th>포디움<th>타이틀</tr>${L.map((t,i)=>{const x=db.team[t.name]||{w:0,p:0,ch:0};return`<tr class="${t.me?'me':''}"><td class="pos">${i+1}<td>${dotTS(t.color,t.name)}<td><span class="rb t${repTier(t.rep||0)}">${REP_N[repTier(t.rep||0)]}</span><td><b>${fmtN(t.rep)}</b><td>${fmtN(FANS(t.rep))}<td>${x.w}<td>${x.p}<td>${x.ch}</tr>`}).join('')}</table></div>`;
 }
 $('#app').innerHTML=`<div class="top"><h1>구단</h1><div>💰 <b>${Math.round(me.money)}</b></div></div>`+body;injectNav('team',sub)}

/* ---------- 선수 ---------- */
function viewDrivers(){ensure();const me=ME(),db=G.db,up=(l,c,f,d)=>`<button ${me.money<c?'disabled':''} onclick="${f}">${l} <span class="mut">(${d}) ${c}💰</span></button>`;
 $('#app').innerHTML=`<div class="top"><h1>선수</h1><div>💰 <b>${Math.round(me.money)}</b> · 계약·영입은 <a href="#" style="color:var(--ac)" onclick="goTab('drv','mkt');return false">이적 시장</a></div></div>
 <div class="dgw"><div class="grid2 dg2">${me.drivers.map((d,i)=>{const r=db.drv[d.name],ss=r&&r.sea[G.season];return`<div class="card"><div class="dh"><div><h2>${E(d.name)} ${natTag(natOf(d))}</h2><p class="mut">${natName(natOf(d))} · ${d.age}세 · ${d.tr} · 급여 ${d.sal} · 계약 ${d.yrs<=1?'<b style="color:var(--bad)">이번 시즌 만료</b>':d.yrs+'년'} · 예상 잠재력 ${tlRt(tlCapOf(d,'pace'))} · ${tlStage(d.age)}</p></div><div>${typeof trRecHTML=='function'?trRecHTML(d,i):up('훈련 +'+Math.max(0,tlTrainGain(d,'pace')),40+d.pace,`buy('tr',${i})`,'페이스 '+d.pace+' · 타이어관리 '+d.tm)}</div></div>${statPanel(d,i)}
 <h3>📚 통산 기록</h3>${r?`<div class="chips" style="margin:0 0 8px">${chip('출전',r.r,'리타이어 '+r.dnf)}${chip('우승',r.w,'포디움 '+r.p)}${chip('폴',r.pl,'패스트랩 '+r.fl)}${chip('득점',r.pts,'최고 '+(r.best<99?r.best+'위':'–'))}${chip('챔피언',r.ch,'레이스 MVP '+r.dotd)}</div>
 ${r.aw.length?`<p>${r.aw.map(a=>`<span class="aw">${AWI[a.k]} S${a.s} ${AWN[a.k]}</span>`).join('')}</p>`:'<p class="mut">아직 수상 기록이 없습니다.</p>'}${ss?`<p class="mut">이번 시즌 ${ss.r}경기 · ${ss.pts}점 · 우승 ${ss.w} · 포디움 ${ss.p}</p>`:''}`:'<p class="mut">아직 출전 기록이 없습니다.</p>'}${typeof rpDrv=='function'?rpDrv(d.name,5,4):''}</div>`}).join('')}</div></div>`;
 injectNav('drv','my')}

/* ---------- 차량 ---------- */
function viewCar(sub){ensure();const m=ME(),bar=(v,c)=>`<span class="bar" style="width:140px"><i style="width:${v}%;background:${c}"></i></span>`,rk=k=>1+G.teams.filter(t=>t.rd[k]>m.rd[k]).length,ai=G.teams.filter(t=>!t.me);
 $('#app').innerHTML=`<div class="top"><h1>차량</h1><div>💰 <b>${Math.round(m.money)}</b> · 종합 ${m.car}</div></div>
 <div class="grid2"><div class="card"><h3>차량 현황</h3>${Object.entries(PART).map(([k,[n,d]])=>`<div class="pi"><div class="pr"><b>${n}</b>${bar(m.rd[k],rateCol(m.rd[k]))}<span>${rateTag(m.rd[k])} <span class="mut">(${rk(k)}위/${G.teams.length})</span></span></div><div class="pd">${d}</div></div>`).join('')}
 ${m.proj.length?`<p>🔧 개발 중: ${m.proj.map(q=>partNm(q.p)+' '+q.left+'경기 남음').join(', ')}</p>`:'<p class="mut">진행 중인 개발이 없습니다.</p>'}<button onclick="goTab('rd')">🔧 차량 개발로 이동</button></div>
 <div class="card"><h3>리버리</h3><canvas id="carliv" width="400" height="150" style="max-width:360px;background:linear-gradient(135deg,#2b3446,#1d2433)"></canvas><p><button onclick="goTab('car','liv')">🎨 리버리 디자이너</button></p></div></div>
 <div class="card"><h3>경쟁 팀 비교</h3>${rateLegend()}<table><tr><th>팀<th>엔진<th>공력<th>섀시<th>배터리<th>냉각<th>종합<th>크루</tr>${[m,...ai].sort((a,b)=>b.car-a.car).map(t=>`<tr class="${t.me?'me':''}"><td>${dotTS(t.color,t.name)}${Object.keys(PART).map(k=>`<td>${rateTag(t.rd[k])}`).join('')}<td>${rateTag(t.car)}<td>${rateTag(t.crew)}</tr>`).join('')}</table></div>`;
 try{drawLiv($('#carliv'),{...(m.liv||autoLiv(m)),hm:typeof brHelmOf=='function'&&m.drivers[0]?brHelmOf(m.drivers[0]):null},12,1)}catch(e){}
 injectNav('car','spec')}

/* ---------- 스폰서 ---------- */
function viewSpon(sub){sub=sub||'ct';ensure();const m=ME(),k=repTier(m.rep||0),sl=REP_SL[k],nx=repNext(m.rep||0);let body='';
 if(sub=='ct'){
  body=spView();
 }else{
  body=finBody();
 }
 $('#app').innerHTML=`<div class="top"><h1>${sub=='fin'?'재정':'스폰서'}</h1><div>💰 <b>${Math.round(m.money)}</b></div></div>`+body;injectNav('spon',sub)}

/* ---------- 기록실 ---------- */
let REC={f:'all',sd:null,st:null,hs:null,dl:[],tl:[]};
function viewRec(sub){sub=sub||'trk';ensure();const db=G.db,fn={trk:recTrk,drv:recDrv,team:recTeam,awd:recAwd,his:recHis}[sub]||recTrk;
 $('#app').innerHTML=`<div class="top"><h1>기록실</h1><div class="mut">레이스 ${db.races.length}회 · 완료 시즌 ${db.seasons.length}회 · 드라이버 ${Object.keys(db.drv).length}명 기록</div></div>`+fn();injectNav('rec',sub)}
const recLine=(x,f)=>x?`<span class="${x.me?'up':''}">${f(x.t)}</span><div class="mut" style="font-size:12px">${dotT(x.c,x.d)} · ${tNm(x.tm,x.td)} · S${x.s}</div>`:'<span class="mut">–</span>';
function recTrk(){const db=G.db,L=CIRC.map(c=>({c,r:db.trk[c.id]})),done=L.filter(x=>x.r).sort((a,b)=>b.r.g-a.r.g||a.c.n.localeCompare(b.c.n,'ko')),none=L.filter(x=>!x.r);
 const king=r=>{const m={};r.w.forEach(x=>m[x.d]=(m[x.d]||0)+1);const e=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];return e?E(e[0])+' <span class="mut">('+e[1]+'승)</span>':'–'};
 if(!done.length)return`<div class="card"><p class="mut">아직 서킷 기록이 없습니다. 레이스를 치르면 서킷별 베스트 랩·폴 기록·우승 기록이 자동으로 저장됩니다. (⭐ 초록색 기록 = 내 팀)</p></div>`+`<div class="card"><h3>시즌 일정 서킷</h3><p class="mut">${G.cal.map(c=>trk(c).n).join(', ')}</p></div>`;
 return`<div class="card"><h3>서킷별 베스트 기록</h3><div style="overflow:auto"><table class="rt rt2"><tr><th>서킷<th>개최<th>공식 랩 레코드 (결승)<th>폴 레코드 (예선)<th>트랙 레코드 (전 세션)<th>최단 레이스 시간 (우승)<th>최다 우승자</tr>${done.map(({c,r})=>`<tr><td><b>${c.n}</b><div class="mut" style="font-size:12px">${c.km}km · ${c.l}랩</div><div class="mut" style="font-size:11px">${realLine(c)}</div><td>${r.g}회<td>${recLine(r.bl,FQ)}<td>${recLine(r.pt,FQ)}<td>${r.tr?recLine(r.tr,FQ).replace('</div>',' · '+r.tr.src+'</div>'):'<span class="mut">–</span>'}<td>${recLine(r.bw,FR)}<td>${king(r)}</tr>`).join('')}</table></div>${none.length?`<p class="mut" style="font-size:12px">미개최 서킷 ${none.length}곳: ${none.map(x=>x.c.n).join(', ')}</p>`:''}</div>
 <div class="card"><h3>서킷별 역대 우승자</h3>${done.map(({c,r})=>`<details class="rr"><summary><b>${c.n}</b> <span class="mut">— ${r.w.length}회 개최</span></summary><table class="rt rt2"><tr><th>시즌<th>R<th>우승<th>팀<th>레이스 시간<th>폴</tr>${[...r.w].reverse().map(x=>`<tr class="${x.me?'me':''}"><td>S${x.s}<td>${x.r}<td><b>${E(x.d)}</b><td>${dotTS(x.c,x.tm,x.td)}<td>${x.t?FR(x.t):'<span class="mut">–</span>'}<td>${E(x.pole)}</tr>`).join('')}</table></details>`).join('')}</div>`}
function recPick(k,i){REC[k]=(k=='sd'?REC.dl:REC.tl)[i];viewRec(k=='sd'?'drv':'team')}
function recDrv(){const db=G.db,me=ME();let L=Object.values(db.drv).sort((a,b)=>b.ch-a.ch||b.w-a.w||b.p-a.p||b.pts-a.pts);if(REC.f=='me')L=L.filter(x=>x.teams.includes(me.name));REC.dl=L.map(x=>x.n);
 const bt=`<div class="msub"><button class="${REC.f=='all'?'on':''}" onclick="REC.f='all';viewRec('drv')">전체 드라이버</button><button class="${REC.f=='me'?'on':''}" onclick="REC.f='me';viewRec('drv')">내 팀 출신</button></div>`;
 if(!L.length)return bt+'<div class="card"><p class="mut">아직 드라이버 기록이 없습니다. 레이스를 치르면 출전·우승·포디움·폴·패스트랩·득점이 기록됩니다.</p></div>';
 const d=db.drv[REC.sd]||null,sea=d?Object.entries(d.sea).sort((a,b)=>b[0]-a[0]):[];
 const det=d?`<div class="card"><h2>${E(d.n)}</h2><p class="mut">현 소속 ${tNm(d.team)} · 데뷔 S${d.deb} · 거친 팀: ${d.teams.map(E).join(' → ')}</p><div class="chips" style="margin:0 0 8px">${chip('출전',d.r,'리타이어 '+d.dnf)}${chip('우승',d.w,'포디움 '+d.p)}${chip('폴',d.pl,'패스트랩 '+d.fl)}${chip('득점',d.pts,'최고 '+(d.best<99?d.best+'위':'–'))}${chip('챔피언',d.ch,'MVP(레이스) '+d.dotd)}</div>${d.aw.length?`<p>${d.aw.map(a=>`<span class="aw">${AWI[a.k]} S${a.s} ${AWN[a.k]}</span>`).join('')}</p>`:'<p class="mut">수상 기록 없음</p>'}
 <table class="rt rt2"><tr><th>시즌<th>팀<th>순위<th>점수<th>출전<th>승<th>포디움<th>폴<th>FL<th>예상 대비</tr>${sea.map(([s,x])=>`<tr><td>S${s}<td>${tNm(x.t)}<td>${x.pos?x.pos+'위':'<span class="mut">진행 중</span>'}<td>${x.pts}<td>${x.r}<td>${x.w}<td>${x.p}<td>${x.pl}<td>${x.fl}<td class="${x.x>0?'up':x.x<0?'dn':''}">${sgn(x.x)}</tr>`).join('')}</table></div>`:'';
 return bt+det+`<div class="card"><h3>드라이버 통산 기록 <span class="mut" style="font-size:12px;text-transform:none">(행을 누르면 시즌별 기록)</span></h3><div style="overflow:auto"><table class="rt rt2"><tr><th>#<th>드라이버<th>소속<th>출전<th>우승<th>포디움<th>폴<th>FL<th>득점<th>타이틀<th>최고<th>DNF<th>수상</tr>${L.map((x,i)=>{const mine=me.drivers.some(y=>y.name==x.n);return`<tr class="pk ${mine?'me':''} ${x.n==REC.sd?'sel2':''}" onclick="recPick('sd',${i})"><td class="pos">${i+1}<td><b>${E(x.n)}</b><td>${tNm(x.team)}<td>${x.r}<td>${x.w}<td>${x.p}<td>${x.pl}<td>${x.fl}<td><b>${x.pts}</b><td>${x.ch?'🏆'+x.ch:'–'}<td>${x.best<99?x.best+'위':'–'}<td>${x.dnf}<td>${x.aw.length||'–'}</tr>`}).join('')}</table></div></div>`}
function recTeam(){const db=G.db,L=Object.values(db.team).sort((a,b)=>b.ch-a.ch||b.w-a.w||b.p-a.p||b.pts-a.pts);REC.tl=L.map(x=>x.n);
 if(!L.length)return'<div class="card"><p class="mut">아직 구단 기록이 없습니다.</p></div>';
 const t=db.team[REC.st]||db.team[ME().name],sea=t?Object.entries(t.sea).sort((a,b)=>b[0]-a[0]):[];
 const det=t?`<div class="card"><h2>${dotT(t.c,t.n)}</h2><div class="chips" style="margin:0 0 8px">${chip('출전',t.gp+'경기','득점 '+t.pts)}${chip('우승',t.w,'포디움 '+t.p)}${chip('폴',t.pl,'패스트랩 '+t.fl)}${chip('컨스트럭터 타이틀',t.ch,'드라이버 타이틀 '+t.dch)}${chip('최고 시즌 순위',t.best<99?t.best+'위':'–','')}</div>${sea.length?`<table class="rt rt2"><tr><th>시즌<th>순위<th>점수<th>우승<th>포디움</tr>${sea.map(([s,x])=>`<tr><td>S${s}<td class="pos">${x.pos}<td>${x.pts}<td>${x.w}<td>${x.p}</tr>`).join('')}</table>`:'<p class="mut">시즌을 마치면 시즌별 성적이 표시됩니다.</p>'}</div>`:'';
 return det+`<div class="card"><h3>구단 통산 기록 <span class="mut" style="font-size:12px;text-transform:none">(행을 누르면 시즌별 기록)</span></h3><div style="overflow:auto"><table class="rt rt2"><tr><th>#<th>구단<th>명성<th>출전<th>우승<th>포디움<th>폴<th>FL<th>득점<th>컨스트럭터<th>드라이버<th>최고순위</tr>${L.map((x,i)=>{const tt=G.teams.find(y=>y.name==x.n);return`<tr class="pk ${x.me?'me':''} ${(REC.st||ME().name)==x.n?'sel2':''}" onclick="recPick('st',${i})"><td class="pos">${i+1}<td>${dotT(x.c,x.n)}<td>${tt?`<span class="rb t${repTier(tt.rep||0)}">${REP_N[repTier(tt.rep||0)]}</span>`:'–'}<td>${x.gp}<td>${x.w}<td>${x.p}<td>${x.pl}<td>${x.fl}<td><b>${x.pts}</b><td>${x.ch||'–'}<td>${x.dch||'–'}<td>${x.best<99?x.best+'위':'–'}</tr>`}).join('')}</table></div></div>`}
function recAwd(){const db=G.db;if(!db.awards.length)return`<div class="card"><p class="mut">아직 수상 기록이 없습니다. 시즌이 끝나면 챔피언·준우승·최다승·폴 왕·패스트랩 왕·시즌 MVP·신인상이 기록됩니다.</p></div>`;
 const ss=[...new Set(db.awards.map(a=>a.s))].sort((a,b)=>b-a),cnt={};db.awards.filter(a=>a.d).forEach(a=>{const c=cnt[a.d]||(cnt[a.d]={n:a.d,tm:a.tm,all:0,t:0});c.all++;if(a.k=='DCH')c.t++;c.tm=a.tm});
 const rk=Object.values(cnt).sort((a,b)=>b.t-a.t||b.all-a.all).slice(0,12);
 return`<div class="grid2"><div class="card"><h3>시즌별 수상</h3>${ss.map(s=>`<details class="rr" ${s==ss[0]?'open':''}><summary><b>시즌 ${s}</b></summary><table class="rt rt2">${AWO.map(k=>db.awards.filter(a=>a.s==s&&a.k==k).map(a=>`<tr class="${a.me?'me':''}"><td>${AWI[k]} ${AWN[k]}<td>${a.d?`<b>${E(a.d)}</b>`:''}<td>${dotTS(a.c,a.tm,a.td)}</tr>`).join('')).join('')}</table></details>`).join('')}</div>
 <div class="card"><h3>드라이버 수상 랭킹</h3><table class="rt rt2"><tr><th>#<th>드라이버<th>소속<th>챔피언<th>총 수상</tr>${rk.map((x,i)=>`<tr><td class="pos">${i+1}<td><b>${E(x.n)}</b><td>${tNm(x.tm)}<td>${x.t?'🏆'+x.t:'–'}<td>${x.all}</tr>`).join('')}</table></div></div>`}
function recHis(){const db=G.db,ss=[...new Set([...db.races.map(x=>x.s),...db.seasons.map(x=>x.s)])].sort((a,b)=>a-b);
 if(!ss.length)return'<div class="card"><p class="mut">아직 시즌 기록이 없습니다.</p></div>';
 const cur=ss.includes(REC.hs)?REC.hs:ss[ss.length-1],rs=db.races.filter(x=>x.s==cur);
 return`<div class="card"><h3>시즌 역사</h3>${db.seasons.length?`<table class="rt rt2"><tr><th>시즌<th>컨스트럭터 챔피언<th>드라이버 챔피언<th>준우승<th>내 팀<th>레이스</tr>${[...db.seasons].reverse().map(x=>`<tr><td>S${x.s}<td>${dotTS(x.cch.c,x.cch.tm,x.cch.td)} <span class="mut">${x.cch.pts}점</span><td>${x.dch?'<b>'+E(x.dch.n)+'</b> <span class="mut">'+tNm(x.dch.tm,x.dch.td)+'</span>':'–'}<td>${x.dru?E(x.dru.n):'–'}<td class="${x.my.pos==1?'up':''}">${x.my.pos}위 · ${x.my.pts}점<td>${x.n}</tr>`).join('')}</table>`:'<p class="mut">완료된 시즌이 없습니다.</p>'}</div>
 <div class="card"><h3>경기 결과 기록</h3><div class="msub">${ss.map(s=>`<button class="${s==cur?'on':''}" onclick="REC.hs=${s};viewRec('his')">시즌 ${s}</button>`).join('')}</div>${raceTable(rs)}</div>`}

/* ---------- 일정 화면에 서킷 기록 추가 ---------- */
function trkCard(sel){sel=sel==null?Math.min(G.race,RACES-1):sel;const T=trk(G.cal[sel]),r=G.db.trk[T.id];
 const h=r?`<div class="card"><h3>${T.n} · 서킷 기록 <span class="mut" style="font-size:12px;text-transform:none">${r.g}회 개최</span></h3><div class="chips" style="margin:0 0 8px">${recChips(r)}</div><p class="mut" style="font-size:12px;margin:0 0 6px">${realLine(T)}</p><p class="mut" style="font-size:12px">역대 우승: ${[...r.w].reverse().slice(0,8).map(x=>'S'+x.s+' '+E(x.d)).join(' · ')}</p></div>`
  :`<div class="card"><h3>${T.n} · 서킷 기록</h3><p class="mut">아직 이 서킷에서 치른 레이스가 없습니다. 첫 레이스가 끝나면 베스트 랩·폴·우승 기록이 저장됩니다.</p></div>`;
 const a=$('#app');if(a)a.insertAdjacentHTML('beforeend',h)}


/* UI-3 일정 2단: 왼쪽 목록 · 오른쪽 서킷 상세(지도 + 기후 + 기록) */
function schedLayout(sel){sel=sel==null?Math.min(G.race,RACES-1):sel;const a=$('#app'),row=a&&a.querySelector('.row');if(!row||row.children.length<2)return;
 const T=trk(G.cal[sel]),c=T.cl,det=row.children[1],rec=a.lastElementChild,col=document.createElement('div');
 a.classList.add('sched');row.classList.add('sc2');col.className='sc-col';row.insertBefore(col,det);col.appendChild(det);
 det.insertAdjacentHTML('beforeend',`<div class="chips" style="margin:8px 0 0">${chip('상태',sel<G.race?'완료':sel==G.race?'다음 경기':'예정',sel==G.race?'':'R'+(sel+1))}${chip('노면 마모',T.ab>=1.1?'높음':T.ab<=.9?'낮음':'보통','계수 '+(T.ab??1))}${c?chip('평균 기온',c.a+'℃','일사량 '+Math.round(c.s*100)+'%')+chip('비 올 확률',Math.round(c.r*100)+'%',c.r>=.4?'다습':c.r<=.05?'건조':''):''}</div>`);
 if(rec&&rec!==row)col.appendChild(rec)}

/* ---------- 레이스 결과 화면에 명성 변동 카드 ---------- */
function repCard(){const m=ME(),L=G.repLog.filter(x=>x.s==G.season&&x.r==G.race).reverse(),a=$('#app');if(!a||!a.lastElementChild)return;
 const tot=L.reduce((s,x)=>s+x.d,0),k1=repTier(m.rep||0),k0=repTier((m.rep||0)-tot),sl1=REP_SL[k1],sl0=REP_SL[k0];
 const h=`<div class="card"><h3>구단 명성 변동 <span class="rb t${k1}" style="margin-left:6px">${REP_N[k1]}</span></h3>${L.length?`<table class="rt rt2">${L.map(x=>`<tr><td>${E(x.why)}<td class="${x.d>0?'up':'dn'}">${sgn(x.d)}</tr>`).join('')}<tr><td><b>합계 → 현재 ${fmtN(m.rep)}점</b><td class="${tot>=0?'up':'dn'}"><b>${sgn(tot)}</b></tr></table>`:'<p class="mut">이번 경기에는 명성 변동이 없습니다.</p>'}${k1>k0?`<p class="up">🎉 명성 등급 상승: ${REP_N[k0]} → ${REP_N[k1]}${sl1>sl0?' · 스폰서 슬롯 '+sl0+' → '+sl1:''} · 새 스폰서가 열렸을 수 있습니다.</p>`:k1<k0?`<p class="dn">명성 등급 하락: ${REP_N[k0]} → ${REP_N[k1]}</p>`:''}</div>`;
 a.lastElementChild.insertAdjacentHTML('beforebegin',h)}

