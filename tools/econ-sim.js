/* 헤드리스 경제 시뮬레이터 (Phase 1 ⑤)
   실제 게임 코드(js/*.js)를 그대로 불러와 정산(settle)·재무·명성·스폰서를 돌리고,
   레이스만 '단순 모델'(팀 성능 + 드라이버 + 난수)로 대신한다.
   사용: node tools/econ-sim.js [--noise 7] [--set "ECON.tv.base=16"] [--trace] [--seasons 30] [--runs 20] [--policy all|frugal|avg|spender] [--races 10] [--teams 8] [--diff normal] [--money 300] [--verbose]
   종료 코드: 기준 위반(파산·무한 증식)이 있으면 1 */
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true)};
const OPT={seasons:+arg('seasons',30),runs:+arg('runs',20),policy:arg('policy','all'),races:+arg('races',10),teams:+arg('teams',8),diff:arg('diff','normal'),money:+arg('money',300),verbose:!!arg('verbose',false),trace:!!arg('trace',false),noise:String(arg('noise','7')),check:!!arg('check',false),cats:!!arg('cats',false),items:!!arg('items',false),json:!!arg('json',false),views:!!arg('views',false)}
const SETS=process.argv.reduce((a,v,i,r)=>v=='--set'&&r[i+1]?a.concat(r[i+1]):a,[]);/* 예: --set "ECON.tv.base=16" (여러 번 가능) */;

/* ---------- 화면 없는 환경 ---------- */
const mem={};
const el=new Proxy(function(){},{get:(t,k)=>k==='innerHTML'||k==='textContent'||k==='value'?'':k===Symbol.toPrimitive?()=>'':el,set:()=>true,apply:()=>el});
function makeCtx(){
 const sb={console:{log(){},info(){},warn(){},error:console.error},Math,Date,JSON,Object,Array,Set,Map,Promise,Number,String,RegExp,Symbol,Proxy,Error,isNaN,parseInt,parseFloat,
  setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},requestAnimationFrame:()=>0,cancelAnimationFrame(){},alert(){},confirm:()=>true,prompt:()=>null,
  localStorage:{getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:k=>{delete mem[k]}},
  document:{querySelector:()=>el,querySelectorAll:()=>[],getElementById:()=>el,createElement:()=>el,body:{classList:{add(){},remove(){},toggle(){}},style:{},insertAdjacentHTML(){}},addEventListener(){}},
  location:{protocol:'file:',search:'',hash:''},addEventListener(){},ResizeObserver:function(){this.observe=()=>{}},Blob:function(){},URL:{createObjectURL:()=>''},performance:{now:()=>Date.now()},navigator:{}};
 sb.window=sb;vm.createContext(sb);return sb}
const SCRIPTS=['data/tracks-builtin.js','js/core.js','js/events.js','js/track.js','js/tracks.js','js/trackio.js','js/migrate.js','js/nation.js','js/season.js','js/game.js','js/weekend.js','js/race.js','js/sanction.js','js/render.js','js/meta.js','js/rd.js','js/records.js','js/econ.js','js/sponsor.js','js/sponsordata.js','js/fame.js','js/finance.js','js/weather.js','js/atlas.js','js/parts.js','js/save.js','js/events-wire.js','js/staff.js'];
function loadGame(){const c=makeCtx();for(const f of SCRIPTS)vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),c,{filename:f});
 /* identity.js 는 화면 코드라 통째로 못 읽는다 → 타이틀 스폰서 함수만 꺼내 읽고, 표시용 값은 대신 채운다 */
 for(const l of fs.readFileSync(path.join(ROOT,'js/identity.js'),'utf8').split('\n'))if(/^(const|function) +(tiFix|spTt\w*|TI\w*)\b/.test(l))vm.runInContext(l,c,{filename:'identity.js'});
 vm.runInContext("var TLICO={},TLSICO={};function tDisp(x){return typeof x=='string'?x:(x&&x.name)||''}",c);
 return c}

/* ---------- 시뮬레이션 본체 (게임 컨텍스트 안에서 실행) ---------- */
const SIM=`
(function(){
const NOISE=+SIMOPT.noise,QN=Math.max(3,+SIMOPT.noise*.7),DNF0=.03,DNF1=.05;
/* 단순 레이스: 성능 = 차량×.6 + 드라이버×.4 (recordRace 의 '예상 순위'와 같은 식) + 난수 */
function raceOnce(){
 const cars=[];let n=1;
 G.teams.forEach(t=>t.drivers.forEach(d=>cars.push({team:t,drv:d,num:n++,code:code(d.name),pl:!!t.me,best:0,finT:0,pen:0,pits:[],ps:[]})));
 const rate=c=>c.team.car*.6+(c.drv.pace||50)*.4;
 cars.forEach(c=>{c.q=rate(c)+(Math.random()+Math.random()+Math.random()-1.5)*QN*1.6;c.s=rate(c)+(Math.random()+Math.random()+Math.random()-1.5)*NOISE*1.6;
  c.dnf=Math.random()<DNF0+DNF1*(1-(c.team.st?c.team.st.mech:50)/110);
  if(c.pl){const mn=simPMin(c.team.drivers.indexOf(c.drv));c.s-=Math.max(0,PRT.slow-mn)*PRT.slowK*100;if(!c.dnf&&mn<PRT.fail)c.dnf=Math.random()<SIMP.failDnf*(1+(PRT.fail-mn)*PRT.failK)}});
 const grid=[...cars].sort((a,b)=>b.q-a.q),fin=cars.filter(c=>!c.dnf).sort((a,b)=>b.s-a.s),dnf=cars.filter(c=>c.dnf);
 const top=fin.slice(0,4);fin.forEach((c,i)=>{c.finT=1000+i*1.2;c.best=88+(100-c.s)*.05+Math.random()*.4});
 R={cars:grid,fin,dnf,pl:cars.filter(c=>c.pl),rcl:[],spins:{},msg:'',t:0};
}
/* ---------- 부품 (Phase 3 ②③: 내구도 · 교체 · 스페어 · 엔진 계약) ----------
   실제 게임과 같은 상수·함수(PRT·partRate·partCost·partFix·spMake·spTick·engUse)를 쓰고, 레이스 중 마모만 단순화:
   한 경기 마모 = partRate × 공격 비중(SIMP.push) × 고온(0~+10%) × 메카닉 — partK 와 같은 항. 리타이어 시 섀시 −10.
   25 미만 부품은 경기당 SIMP.failDnf×(1+(25−값)×.12) 확률로 리타이어(고장 단계 요약), 60 미만은 성능 저하. */
const SIMP=window.SIMP={push:.3,failDnf:.12,keep:{frugal:35,avg:50,spender:70},spare:{frugal:0,avg:1,spender:2},sup:{frugal:'std',avg:'std',spender:'wk'}};
const simPMin=i=>Math.min(...Object.values(parts(i)));
function simWear(){const m=ME();R.pl.forEach(c=>{const i=m.drivers.indexOf(c.drv),p=parts(i),k=(1+(PRT.push-1)*SIMP.push)*(1+Math.random()*.1)*(1.3-m.st.mech*.006);
 for(const n in p)p[n]=Math.max(0,p[n]-partRate(m,n)*k);if(c.dnf)p.chs=Math.max(0,p.chs-10)});
 spTick();m.engPen=[0,0]}
/* 정책별 정비: 기준 미만 부품 교체(스페어 우선), 스페어 재고 유지(제작), 엔진 공급 계약 선택. 쓴 돈은 det['부품'] 으로 집계 */
function simParts(pol,det){const m=ME(),m0=m.money;m.sup=SIMP.sup[pol];
 [0,1].forEach(i=>{for(const n in PRT.list){const v=parts(i)[n];if(v<SIMP.keep[pol]&&(v<PRT.fail||spares()[n]>0||partCost(i,n)<=m.money-reserve(1)))partFix(i,n)}});
 const want=SIMP.spare[pol];if(want)for(const n in PRT.list){const sp=spares()[n]+m.build.filter(b=>b.n==n).length;if(sp<want&&m.build.length<PRT.mkMax&&spMkCost(n)<=m.money-reserve(4))spMake(n)}
 const used=m0-m.money;if(used)det['부품']=(det['부품']||0)-used}
/* 결과 반영: results() 가 하는 일(득점)과 같다 */
function applyPoints(){let tp=0;R.fin.forEach((c,i)=>{const p=PTS[i]||0;c.drv.pts+=p;c.team.pts+=p;if(c.pl)tp+=p});return tp}
/* 경기당 고정 지출 + 예상 부품 지출(2대 · 한 경기 마모분 값) — 정책의 '남겨 둘 돈'에 부품을 포함 */
const simPartExp=()=>{const m=ME();let v=0;for(const n in PRT.list)v+=partRate(m,n)*(1+(PRT.push-1)*SIMP.push)*PRT.list[n][2];return 2*v*partScale()*engCost()};
const costNow=()=>costs().reduce((a,v)=>a-v[1],0)+simPartExp();
const reserve=(k)=>costNow()*k;
/* ---------- 운영 정책 ---------- */
function manage(pol){const m=ME();if(G.race>=RACES)return;
 /* 1) 스폰서: 빈 슬롯을 가능한 한 채움 (표준 난이도) */
 const pos=G.race==0?(econPrevPos()||Math.ceil(G.teams.length*.75)):econPos();
 window.spD=pos>G.teams.length*.6?0:pos>G.teams.length*.3?1:2;
 const cand=SP.map((_,i)=>i).filter(i=>!G.sp.some(c=>c.i==i)&&!spRefused(i)&&m.car>=SP[i][5]&&repTier(m.rep||0)>=SPT[i]).sort((a,b)=>spBase(spFill({i:b,d:window.spD,b:spLoyal(b),from:G.race}))-spBase(spFill({i:a,d:window.spD,b:spLoyal(a),from:G.race})));
 for(const i of cand){if(G.sp.length>=slots())break;sign(i)}
 /* 2a) 드라이버 교체: 시즌 첫 경기에 실력이 떨어졌거나 노령이면 시장에서 가장 좋은 선수를 영입 (돈이 되면) */
 if(G.race==0&&pol!='frugal')m.drivers.forEach((d,k)=>{if(d.pace<52||d.age>=36){let b=-1;G.mk.forEach((x,i)=>{if(x.pace>d.pace+4&&fee(x)+(d.yrs>0?d.sal*2:0)<=m.money-reserve(3)&&(b<0||x.pace>G.mk[b].pace))b=i});if(b>=0)hire(b,k)}});
 /* 2) 드라이버 재계약: 계약 만료 직전이면 갱신 (시즌 전 기준) */
 if(G.race==0)m.drivers.forEach((d,k)=>{if(d.yrs<=1&&m.money>=d.sal*2+reserve(2))renew(k)});
 /* 3) 투자 */
 if(pol=='frugal')return;
 const keep=pol=='spender'?20:reserve(3)+60,spend=()=>m.money-keep;
 const tryR=()=>{const ps=[...Object.keys(PART),...Object.keys(WPART)].sort((a,b)=>m.rd[a]-m.rd[b]);for(const p of ps){if(m.proj.length>=2)break;if(m.proj.some(q=>q.p==p)||m.rd[p]>=99)continue;if(rdCost(m,p)<=spend())startRD(p)}};
 tryR();
 const cheap=(o,costF)=>Object.keys(o).sort((a,b)=>o[a]-o[b]);
 for(let n=0;n<3;n++){const k=cheap(m.pc)[0];if(m.pc[k]<99&&pcCost(m,k)<=spend()*.5)trainPC(k)}
 for(let n=0;n<2;n++){const k=['mech','eng','pu','ch'].filter(k=>m.st[k]!=null).sort((a,b)=>m.st[a]-m.st[b])[0];if(m.st[k]<99&&stCost(m,k)<=spend()*.5)upST(k)}
}
function runOne(pol,seasons){
 NU.clear();newGame('시뮬 팀','#2f58b8',{teams:SIMOPT.teams,races:SIMOPT.races,diff:SIMOPT.diff,money:SIMOPT.money,d1:'시뮬A',d2:'시뮬B',pat:1,fin:'gloss',num:true});
 const out=[];let bk=null,minMoney=1e9,det={};
 for(let s=1;s<=seasons&&!bk;s++){
  ensure();const m0=Math.round(ME().money);
  for(let r=0;r<RACES;r++){manage(pol);simParts(pol,det);raceOnce();const tp=applyPoints();settle(tp);simWear();G.race++;G.wk=null;delete G.grid;
   const m=ME().money;minMoney=Math.min(minMoney,m);G.log[0].it.forEach(v=>{const n=v[0],k=/지원금/.test(n)?'지원금':/경기 보너스/.test(n)?'경기보너스':/시즌 보너스/.test(n)?'시즌보너스':/프리미엄/.test(n)?'프리미엄':/득점/.test(n)?'득점보너스':/중계권료/.test(n)?'중계권':/시즌 상금/.test(n)?'상금':/드라이버 팬/.test(n)?'드라이버팬':/^팬/.test(n)?'팬':/굿즈/.test(n)?'굿즈':/급여/.test(n)?'급여':/정비/.test(n)?'정비':/운영비/.test(n)?'운영비':/엔진 공급/.test(n)?'엔진계약':'기타';det[k]=(det[k]||0)+v[1]});if(G.debt>=3){bk={s,r:r+1};break}}
  if(bk)break;
  const rep=(G.reports||[])[0]||{c:{}},me=ME();
  out.push({s,pos:rep.pos,pts:me.pts,m0,m1:Math.round(me.money),rep:Math.round(me.rep||0),car:me.car,crew:me.crew,c:{...rep.c},sp:G.sp.length,sal:me.drivers[0].sal+me.drivers[1].sal,fame:Math.max(...me.drivers.map(d=>dfGet(d))),det});det={};
  if(SIMOPT.views){const er=__views();if(er.length)window.__viewErr=(window.__viewErr||[]).concat(er.map(e=>'S'+s+' '+e))}
  nextSeason();
 }
 return{out,bk,minMoney}}
window.__views=()=>{const er=[];const T=[['스폰서 계약',()=>viewSpon('ct')],['수입·지출',()=>viewSpon('fin')],['시즌 결산',()=>{if((G.reports||[]).length)viewReport(G.reports[0].s)}],['구단 명성',()=>viewTeam('rep')],['선수',()=>viewDrivers()],['개발실',()=>rdView()],['시즌 개요',()=>viewSeason('ov')],['디버그 점검',()=>{if(typeof dbgCheck=='function')dbgCheck()}]];
 for(const[n,f]of T)try{f()}catch(e){er.push(n+': '+e.message)}return er};
window.__runOne=runOne;window.__dump=()=>JSON.stringify({log:G.log.slice(0,12).reverse().map(l=>({s:l.s,r:l.r,sum:l.sum,it:l.it.map(v=>v[0].slice(0,14)+':'+v[1])})),sp:G.sp,spH:G.spH,money:Math.round(ME().money),drv:ME().drivers.map(d=>[d.sal,d.yrs,d.pace,d.age]),car:ME().car,crew:ME().crew,st:ME().st,rd:ME().rd,pc:ME().pc});
})();`;

function aggregate(runs,seasons){
 const rows=[];for(let s=0;s<seasons;s++){const xs=runs.map(r=>r.out[s]).filter(Boolean);if(!xs.length)break;
  const avg=f=>xs.reduce((a,x)=>a+f(x),0)/xs.length,cat={};
  Object.keys(xs[0].c||{}).forEach(k=>cat[k]=avg(x=>x.c[k]||0));const det={};xs.forEach(x=>Object.keys(x.det||{}).forEach(k=>det[k]=(det[k]||0)+x.det[k]/xs.length));
  rows.push({s:s+1,n:xs.length,m1:avg(x=>x.m1),delta:avg(x=>x.m1-x.m0),pos:avg(x=>x.pos),rep:avg(x=>x.rep),car:avg(x=>x.car),sp:avg(x=>x.sp),sal:avg(x=>x.sal),fame:avg(x=>x.fame),cat,det})}
 return rows}

function simulate(pol,OPTx){
 const runs=[];
 for(let i=0;i<OPTx.runs;i++){const c=loadGame();vm.runInContext('var SIMOPT='+JSON.stringify(OPTx),c);vm.runInContext(SIM,c);
  vm.runInContext('loadBaseTracks()',c);
  if(!OPTx.views)vm.runInContext('hub=pre=rdView=viewSpon=viewDrivers=transfer=viewReport=viewParts=fpView=function(){}',c);else vm.runInContext('hub=pre=fpView=function(){}',c);SETS.forEach(x=>vm.runInContext(x,c));
  const r1=c.__runOne(pol,OPTx.seasons);if(OPTx.trace&&r1.bk&&!globalThis.__shown){globalThis.__shown=1;console.log('TRACE',pol,JSON.stringify(r1.bk));console.log(c.__dump())}if(OPTx.views)console.log('화면 점검:',(c.__viewErr&&c.__viewErr.length)?'오류 '+[...new Set(c.__viewErr.map(e=>e.replace(/^S\d+ /,'')))].join(' | '):'모든 화면 오류 없음');runs.push(r1)}
 return runs}
/* 합격 기준 (계획표 Phase 1 ⑤: 평균 운영 5시즌 동안 파산·무한 증식 없음) */
function verdict(pol,rows,runs,OPTx){
 const bk5=runs.filter(r=>r.bk&&r.bk.s<=5).length/runs.length*100,at=i=>rows[Math.min(i,rows.length-1)]||{},fail=[],note=[];
 if(pol=='avg'||pol=='frugal'){if(bk5>10)fail.push('5시즌 내 파산 '+bk5.toFixed(0)+'% (기준 10% 이하)')}
 const m5=at(4).m1,d5=Math.max(0,...rows.slice(0,5).map(r=>r.delta));
 if(m5>3000)fail.push('5시즌 자금 '+Math.round(m5)+' (기준 3000 이하)');
 if(d5>1200)fail.push('5시즌 안 시즌 증가분 '+Math.round(d5)+' (기준 1200 이하)');
 if(rows.length>=25){const a=at(19).delta,b=at(rows.length-1).delta;/* 이미 큰 규모에서 계속 커지는 경우만 '무한 증식'으로 본다 (작은 값끼리의 배율은 의미 없음) */
  if(b>1500&&a>0&&b/a>1.5)fail.push('증가분이 계속 커짐: S20 '+Math.round(a)+' → 마지막 '+Math.round(b)+' (배율 1.5 이하여야 함)');
  if(b>2500)note.push('후반 잉여 시즌 '+Math.round(b)+' — 쓸 곳(Phase 3 부품·스태프·엔진)이 생기면 재검증')}
 return{fail,note,bk5}}
function main(){
 const pols=OPT.policy=='all'?['frugal','avg','spender']:[OPT.policy],noises=OPT.noise.split(',').map(Number);let bad=0;
 for(const nz of noises)for(const pol of pols){
  const OPTx={...OPT,noise:nz},runs=simulate(pol,OPTx),rows=aggregate(runs,OPTx.seasons),v=verdict(pol,rows,runs,OPTx);
  const bks=runs.filter(r=>r.bk),fin=runs.filter(r=>!r.bk).map(r=>r.out[r.out.length-1].m1).sort((a,b)=>a-b),last=rows[rows.length-1]||{delta:0,det:{},cat:{}};/* 전원 첫 시즌 파산(참고용 spender)이면 rows 가 비어 있어도 멈추지 않게 */
  if(OPT.json){const pk=Math.max(0,...rows.map(r=>r.delta)),at=i=>rows[Math.min(i,rows.length-1)]||{};console.log(JSON.stringify({pol,noise:nz,bk5:+v.bk5.toFixed(0),bk:+(bks.length/OPTx.runs*100).toFixed(0),m5:Math.round(at(4).m1),pos5:+(at(4).pos||0).toFixed(1),d5:Math.round(at(4).delta),peak:Math.round(pk),d15:Math.round(at(14).delta),d25:Math.round(at(24).delta),m15:Math.round(at(14).m1),m30:Math.round(at(OPTx.seasons-1).m1),sp5:Math.round(at(4).cat['스폰서']||0),sp10:Math.round(at(9).cat['스폰서']||0)}));continue}
  const gate=pol!='spender';/* spender 는 일부러 무모한 정책이라 참고만 */
  if(gate&&v.fail.length)bad++;
  if(OPT.check){console.log(`${gate?(v.fail.length?'FAIL':'PASS'):'info'}  ${pol.padEnd(8)} 난수 ${String(nz).padStart(2)} · 5시즌 파산 ${v.bk5.toFixed(0).padStart(3)}% · 5시즌 자금 ${String(Math.round((rows[Math.min(4,rows.length-1)]||{m1:0}).m1)).padStart(5)} · 마지막 시즌 증가분 ${String(Math.round(last.delta)).padStart(5)} · 부품 지출 S1~5 ${Math.round(-rows.slice(0,5).reduce((a,r)=>a+(r.det['부품']||0),0)/Math.max(1,Math.min(5,rows.length)))}/시즌 · 마지막 ${Math.round(-(last.det['부품']||0))}${v.fail.length?' · '+v.fail.join(' / '):''}${v.note.length?' · ※ '+v.note.join(' / '):''}`);continue}
  console.log(`\n=== 정책 ${pol} · 난수 ${nz} · ${OPTx.runs}회 × 최대 ${OPTx.seasons}시즌 (${OPTx.teams}팀 · ${OPTx.races}경기 · ${OPTx.diff}) ===`);
  console.log('시즌  생존  끝자금  시즌증감  순위  명성  차량  스폰  드라이버급여  드라이버명성');
  rows.filter((r,i)=>OPT.verbose||i<6||(i+1)%5==0||i==rows.length-1).forEach(r=>console.log(String(r.s).padStart(3),String(r.n).padStart(5),String(Math.round(r.m1)).padStart(8),String(Math.round(r.delta)).padStart(8),r.pos.toFixed(1).padStart(6),String(Math.round(r.rep)).padStart(6),r.car.toFixed(0).padStart(5),r.sp.toFixed(1).padStart(5),String(Math.round(r.sal)).padStart(8),String(Math.round(r.fame)).padStart(10)));
  if(OPT.cats)rows.filter((r,i)=>i<12||(i+1)%5==0).forEach(r=>console.log('  S'+r.s+' 항목:',Object.entries(r.cat).map(([k,v])=>k+' '+Math.round(v)).join(' · ')));
  if(OPT.items)rows.filter((r,i)=>i<12||(i+1)%5==0).forEach(r=>console.log('  S'+r.s+' 세부:',Object.entries(r.det).map(([k,v])=>k+' '+Math.round(v)).join(' · ')));
  if(last)console.log('마지막 시즌 항목별 평균(생존자):',Object.entries(last.cat).map(([k,v])=>k+' '+Math.round(v)).join(' · '));
  console.log(`파산 ${bks.length}/${OPTx.runs} (5시즌 안 ${bks.filter(r=>r.bk.s<=5).length}) ${bks.length?'· 파산 시점 '+bks.map(r=>'S'+r.bk.s+'R'+r.bk.r).join(' '):''}`);
  if(fin.length)console.log(`생존자 마지막 자금: 중앙값 ${Math.round(fin[Math.floor(fin.length/2)])} · 최저 ${Math.round(fin[0])} · 최고 ${Math.round(fin[fin.length-1])}`);
  console.log(gate?(v.fail.length?'판정: ❌ '+v.fail.join(' / '):'판정: ✅ 기준 통과')+(v.note.length?'\n※ '+v.note.join(' / '):''):'판정: (참고용 정책)');
 }
 if(OPT.check)console.log(bad?'\n결과: 기준 미달 '+bad+'건':'\n결과: 모든 기준 통과');
 process.exit(bad?1:0)}
main();
