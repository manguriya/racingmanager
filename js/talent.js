/* ---------- 선수 성장 · 계약 · 이적 · 은퇴 · 스카우팅 · 이름/팀 정보창 (talent.js) ----------
   드라이버 객체에 붙는 값 (예전 세이브는 prof() 가 불러올 때 채운다)
     age 나이 · pot 잠재력(속도 한계) · mx 능력치별 성장 한계 · gr 성장 재능(×0.7~1.35) · ra 은퇴 나이
     yrs 남은 계약(1 = 이번 시즌이 마지막) · sal 경기당 급여 · k 내 팀의 파악 정도(0~100, 내 선수는 항상 100)
     tmp 임시 계약 · xc 우선 협상(내 팀에서 계약이 끝난 선수, 첫 경기 후 풀림) · fy 자유계약 기간(시즌)
   G.mk = 자유계약 선수 풀 · G.ret = 은퇴 명단 · G.news = 시장 소식
   숫자는 TL 와 아래 함수 한 곳씩에서 조정한다. rd.js 의 prof · age · transfer · renew · hire · scout · refresh,
   render.js 의 statPanel · trainStat 는 이 파일이 뒤에서 덮어쓴다 (이 파일은 fame.js · events-wire.js 뒤에 불러온다). */
const TLT={ST:['pace','tm','brk','cor','ovt','def','wet','st','con','cmp','ene','rea'],EXP:['ovt','def','con','cmp','wet','brk','rea'],
  AM:[1.7,1.55,1.4,1.25,1.1,1,.85,.7,.55,.4,.3,.2,.1,0],/* 19세~32세 나이별 성장 배율 (32세 이상 0) */
  scout:15,pool:16,newCost:30};
const tlCl=(v,a,b)=>Math.max(a,Math.min(b,v));
const tlAM=a=>a<19?1.7:a>=32?0:TLT.AM[a-19];
const tlCurve=a=>a<26?1-(26-a)*.028:a>32?1-(a-32)*.025:1;/* 어린 선수는 기본 능력치가 낮다 */
const tlStage=a=>a<=21?'유망주':a<=25?'성장기':a<=30?'전성기':a<=33?'베테랑':'노장';
const tlOwn=d=>!!G&&ME().drivers.includes(d);
const tlK=d=>tlOwn(d)?100:tlCl(Math.round(d.k||0),0,100);
const tlH=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return((h>>>0)%10007)/10007};
const tlNl=(n,k)=>`<span class="nl" data-k="${k||'d'}" data-n="${E(n)}"${k=='t'?` title="${E(n)}"`:''}>${E(k=='t'?tShort(n):n)}</span>`;

/* ---------- 몸값 · 계약금 ---------- */
function tlSal(d){const t=typeof dfTier=='function'?dfTier(dfGet(d)):0,pr=d.age<26?Math.max(0,(d.pot||d.pace)-d.pace)*.006:0;
  return Math.max(8,Math.round(d.pace*.4*(1+t*.035)*(1+pr)))}/* 성적(명성 등급)과 어린 잠재력이 몸값을 올린다 */
const tlFee=d=>Math.round(tlSal(d)*2)+(d.age<24?20:0);
const tlBonus=(d,n)=>Math.round(tlSal(d)*(.8+.4*n));

/* ---------- 스카우팅 ----------
   파악도(k)가 낮으면 능력치 1~2개만 보이고 나머지는 '??–??'(미공개). 파악도가 오를수록 확인되는 능력치가 하나씩 늘어나
   (k 0~10 → 1개, 11~21 → 2개, … 99 이상 → 10개), 보이는 능력치는 '50–55' 같은 범위로 나오며 그 범위도 점점 좁아진다.
   어떤 능력치부터 보일지는 선수마다 정해져 있고(이름으로 고정), 속도(pace)는 늘 두 번째 안에 든다. 그 능력치의 상한도 함께 가려진다. */
const TLO=new Map();
function tlOrd(d){let a=TLO.get(d.name);if(!a){a=TLT.ST.slice().sort((x,y)=>tlH(d.name+x+'ord')-tlH(d.name+y+'ord'));
  const i=a.indexOf('pace');if(i>1){a.splice(i,1);a.splice(1,0,'pace')}TLO.set(d.name,a)}return a}
const tlNRev=d=>{const k=tlK(d);return k>=100?TLT.ST.length:Math.min(TLT.ST.length,1+Math.floor(k/11))};
const tlRev=(d,key)=>tlOwn(d)||tlK(d)>=100||tlOrd(d).indexOf(key)<tlNRev(d);
/* ---------- 스카우팅: 파악 정도가 낮으면 '50–55' 같은 범위로만 보인다 (실제 값은 항상 범위 안) ---------- */
function tlShow(d,key,v,wk){wk=wk||.11;const k=tlK(d),w=Math.round((100-k)*wk);
  if(k>=100)return{lo:v,hi:v,mid:v,t:String(v),ex:true};
  if(TLT.ST.includes(key)&&!tlRev(d,key))return{lo:0,hi:99,mid:0,t:'??–??',ex:false,unk:true};/* 아직 확인되지 않은 능력치: 미공개 */
  if(w<=0)return{lo:v,hi:v,mid:v,t:String(v),ex:true};
  const lo=tlCl(v-Math.round(2*w*tlH(d.name+key)),0,99),hi=Math.min(99,lo+2*w);return{lo,hi,mid:(lo+hi)/2,t:lo+'–'+hi,ex:false}}
const tlBar=(s,c)=>s.unk?`<span class="bar"><i style="width:100%;background:repeating-linear-gradient(90deg,rgba(255,255,255,.14) 0 6px,transparent 6px 10px)"></i></span>`:`<span class="bar"><i style="width:${s.ex?s.lo:s.hi}%;background:${s.ex?c:`linear-gradient(90deg,${c} ${Math.round(s.lo/Math.max(1,s.hi)*100)}%,rgba(255,255,255,.3) 0)`}"></i></span>`;
/* ---------- 성장 한계(상한) 예상: 정확한 값은 보이지 않고 범위로만 보인다 ----------
   내 선수는 스카우터 수준, 다른 선수는 파악도(스카우팅)가 높을수록 범위가 좁아진다.
   정보가 적으면 '75–??'(하한만 알 수 있음), 거의 없으면 '??–??'. 현재 능력치가 한계에 닿으면 그 값이 확정된다. */
const tlCapK=d=>{if(!tlOwn(d))return Math.min(92,tlK(d));const sc=(ME().st&&ME().st.sc)||50;return tlCl(Math.round(25+sc*.5),0,92)};
function tlCap(d,key,mx,cur){const k=tlCapK(d),lo0=Math.max(0,cur||0);
  if(cur>=mx)return{lo:mx,hi:mx,mid:mx,t:String(mx),ex:true};
  if(!tlRev(d,key))return{lo:0,hi:null,mid:0,t:'??–??',ex:false,unk:true};
  if(k<45){const lo=tlCl(Math.max(lo0,mx-2-Math.round((100-k)*.12*tlH(d.name+key+'c1'))),0,mx);return{lo,hi:null,mid:lo,t:lo+'–??',ex:false,open:true}}
  const w=Math.max(2,Math.round((100-k)*.3)),lo=tlCl(Math.max(lo0,mx-Math.round(w*tlH(d.name+key+'c2'))),0,mx),hi=Math.min(99,Math.max(mx,lo+w));
  return{lo,hi,mid:(lo+hi)/2,t:lo+'–'+hi,ex:false}}
const tlCapOf=(d,key)=>{prof(d);return tlCap(d,key,d.mx[key],tlShow(d,key,d[key]??50).lo)};
/* UI-5 능력치 색상표: tlShow·tlCap 결과(정확한 값 · 범위 · 미공개)를 색 칩으로. 범위는 중간값 색 */
const tlRt=s=>s.unk?`<span class="mut">${s.t}</span>`:rateTag(Math.round(s.mid==null?s.lo:s.mid),s.t);
const tlCapMark=c=>c.ex?`<span class="cap" style="left:${c.lo}%"></span>`:c.unk?'':`<span class="capb${c.hi==null?' o':''}" style="left:${c.lo}%;width:${(c.hi==null?99:c.hi)-c.lo}%"></span>`;
const tlCol=v=>rateCol(v);
const tlGrow=d=>tlK(d)>=55?(d.gr>=1.2?'급성장형':d.gr<=.85?'완만형':'표준형'):'???';
const tlRetTxt=d=>tlK(d)>=70?(d.ra-1)+'~'+(d.ra+1)+'세':'?';

/* ---------- 이름 ---------- */
function nmx(nat){const seen=new Set(),cs=new Set();
  G.teams.forEach(t=>t.drivers.forEach(d=>{if(d){seen.add(d.name);cs.add(code(d.name))}}));
  (G.mk||[]).forEach(d=>{seen.add(d.name);cs.add(code(d.name))});(G.ret||[]).forEach(r=>seen.add(r.name));
  Object.keys((G.db&&G.db.drv)||{}).forEach(n=>seen.add(n));
  return natNm(nat||natRand(),n=>!seen.has(n)&&!cs.has(code(n)))}

/* ---------- 선수 생성 (G.teams 를 건드리지 않으므로 자리가 비어 있는 중에도 안전) ---------- */
function tlMk(age,pot){const b=Math.max(30,pot*tlCurve(age)),r=w=>tlCl(Math.round(b+rnd(-w,w)),25,95);
  const nat=natRand(),d={name:nmx(nat),nat,pace:Math.round(b+rnd(-6,6)),tm:Math.round(b+rnd(-10,10)),brk:r(12),cor:r(12),ovt:r(14),def:r(14),wet:r(16),st:r(14),con:r(12),cmp:r(12),ene:r(12),rea:r(14),pts:0};
  d.age=age;d.pot=age>=27?Math.min(97,d.pace+Math.round(rnd(0,2))):Math.max(Math.round(pot),d.pace);d.tr=pick(['공격형','안정형','균형형']);d.k=Math.round(rnd(0,35));d.fy=0;return prof(d)}
const tlRookie=()=>tlMk(Math.round(rnd(17,21)),Math.round(50+36*Math.pow(Math.random(),1.8)));
const tlPool=n=>{const a=[18,19,21,24,27,31,29,23],o=[];for(let i=0;i<n;i++)o.push(tlMk(a[i%a.length]+Math.round(rnd(-1,1)),Math.round(rnd(54,80))));return o};
market=()=>tlPool(6);

/* ---------- prof: 드라이버 기본값 보정. 새로 만든 선수는 나이에 맞춰 능력치를 낮추고, 예전 세이브는 값만 채운다 ---------- */
/* 반응속도가 비어 있는 선수(반응속도 추가 전 세이브)의 값: 관련 능력(속도·제동·추월·출발)의 평균 ±5. 이름으로 정해져 다시 불러도 같다 */
const reaFix=d=>{let h=2166136261;for(const c of String(d.name))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>15),2246822507);h^=h>>>13;
  const v=['pace','brk','ovt','st'].map(k=>Number.isFinite(d[k])?d[k]:d.pace);return tlCl(Math.round((v[0]+v[1]+v[2]+v[3])/4+(h>>>0)%11-5),25,95)};
function prof(d){const fresh=d.age==null&&!d.tl,s0=d.pace;
  if(!Number.isFinite(d.rea)){d.rea=reaFix(d);if(d.mx)delete d.mx.rea}/* 비어 있거나 NaN(저장하면 null) */
  for(const k of['brk','cor','ovt','def','wet','st','con','ene'])if(d[k]==null)d[k]=Math.max(25,Math.min(95,Math.round(d.pace+rnd(-12,12))));
  if(d.cmp==null)d.cmp=Math.max(25,Math.min(95,Math.round((d.con??d.pace)+rnd(-5,5))));/* 예전 세이브: 침착함은 일관성 근처에서 시작 */
  d.age||=Math.round(rnd(19,33));d.tr||=pick(['공격형','안정형','균형형']);
  if(fresh){const f=tlCurve(d.age);if(f<1)TLT.ST.forEach(k=>{d[k]=tlCl(Math.round(d[k]*f),25,95)});
    d.pot=Math.min(97,Math.round(s0+(d.age<26?rnd(0,6):rnd(0,2))))}
  if(d.pot==null)d.pot=Math.min(97,Math.round(d.pace+(d.age<27?rnd(3,4+(27-d.age)*2.2):rnd(0,3))));
  if(d.pot<d.pace)d.pot=d.pace;
  d.sal||=Math.max(8,Math.round(d.pace*.4));d.yrs??=1+Math.floor(Math.random()*3);
  d.gr??=Math.round(rnd(.7,1.35)*100)/100;d.ra??=Math.round(rnd(34,40));if(d.k==null)d.k=Math.round(rnd(0,35));
  if(d.ene==null)d.ene=eneOf(d);
  if(!d.mx){d.mx={};TLT.ST.forEach(k=>{d.mx[k]=k=='pace'?d.pot:tlCl(Math.max(d[k],Math.round(d.pot+(d[k]-d.pace)*.7+rnd(-3,5))),d[k],99)})}
  TLT.ST.forEach(k=>{if(d.mx[k]==null)d.mx[k]=tlCl(Math.max(d[k],Math.round((d.pot||d.pace)+(d[k]-d.pace)*.7+rnd(-3,5))),d[k],99)});/* 새 능력치(침착함)의 성장 한계 */
  TLT.ST.forEach(k=>{if(d.mx[k]==null||d.mx[k]<d[k])d.mx[k]=Math.min(99,Math.max(d[k],d.mx[k]||0))});d.pot=d.mx.pace;d.tl=1;return d}

/* ---------- 초기화 (ensure 가 불릴 때마다) ---------- */
function tlInit(){if(!G||!G.teams)return;G.news||=[];G.news=G.news.filter(n=>!/^🏋 .+ 훈련 — /.test(n.txt));/* 훈련 결과는 소식에 남기지 않음 (예전 저장분도 지움) */G.ret||=[];G.nid||=0;G.nseen||=0;
  G.teams.forEach(t=>{if(t.st)t.st.sc??=Math.round(t.crew||50);t.drivers.forEach(d=>d&&prof(d))});
  if(!G.mk)G.mk=market();G.mk.forEach(prof)}
{const f=ensure;ensure=function(){if(G&&G.teams)G.teams[0].drivers.forEach(d=>{if(d.age==null&&!d.tl)d.age=Math.round(rnd(22,29))});
  const r=f.apply(this,arguments);try{tlInit()}catch(e){console.error(e)}return r}}
if(typeof ECON!='undefined'&&ECON.cost&&ECON.cost.sc==null)ECON.cost.sc=.05;

/* ---------- 성장 ---------- */
function tlGain(d,k,a,tr){const o=d[k]??50,mx=(d.mx&&d.mx[k])||99;d[k]=a>=0?Math.max(o,Math.min(o+a,mx)):Math.max(25,o+a);if(k=='pace')d.pot=d.mx.pace;if(G&&d.name&&typeof tlLog=='function')tlLog(d,k,d[k]-o,tr);return d[k]-o}
function tlTrainGain(d,k){prof(d);const am=tlAM(d.age)*(d.gr||1),room=(d.mx[k]||99)-(d[k]??50);if(am<=0||room<=0)return 0;return Math.min(room,Math.max(1,Math.round(2*am)))}
/* 경기를 치를 때마다: 어리면 성장(완주·어릴수록 확률↑), 31세부터는 가끔 하락(속도·출발 먼저, 경험 능력은 3년 늦게).
   변화는 d.lg 에 최근 8개까지 남겨 선수 화면에 보여 주고, 내 선수는 소식으로 알린다 */
const TLN={pace:'속도',tm:'타이어 관리',brk:'브레이킹',cor:'코너링',ovt:'추월',def:'수비',wet:'웨트 주행',st:'출발 반응',con:'일관성',cmp:'침착함',ene:'에너지 관리',rea:'반응속도'};
/* 성장 합계: n = 마지막 경기 이후(경기 성장 + 훈련), t = 이번 시즌 누적, tn · tt = 그중 훈련으로 오른 몫. 예전 저장은 남아 있는 d.lg 로 채운다 */
function tlSg(d){if(d.sg&&d.sg.s==G.season)return d.sg;const g={s:G.season,n:{},t:{},tn:{},tt:{}},L=d.lg||[],h=L[0];
 L.forEach(x=>{if(x.s!=G.season)return;g.t[x.k]=(g.t[x.k]||0)+x.v;if(x.r==h.r)g.n[x.k]=(g.n[x.k]||0)+x.v;
    if(x.tr){g.tt[x.k]=(g.tt[x.k]||0)+x.v;if(x.r==h.r)g.tn[x.k]=(g.tn[x.k]||0)+x.v}});return d.sg=g}
function tlLog(d,k,v,tr){if(!v)return;const g=tlSg(d);if(tr){g.tn||={};g.tt||={};g.tn[k]=(g.tn[k]||0)+v;g.tt[k]=(g.tt[k]||0)+v}g.n[k]=(g.n[k]||0)+v;g.t[k]=(g.t[k]||0)+v;d.lg=[{s:G.season,r:G.race,k,v,tr:tr?1:0},...(d.lg||[])].slice(0,24)}
const tlChTx=(d,ch)=>ch.map(([k,v])=>`${TLN[k]} ${v>0?'+':''}${v} (${d[k]-v} → ${d[k]})`).join(' · ');
/* 능력치 값 옆 표시. [경기 성장 ▲▼] [훈련 ✦] 두 칸으로 나눠 그리고, 라운드 · 시즌 값은 body.sg-season 으로 바꿔 보여 준다 */
function tlRise(d,k){const g=tlSg(d),one=(all,tr,c)=>{const nat=(all||0)-(tr||0);
    return(nat?`<em class="sgv nat ${c} ${nat>0?'up':'down'}" title="경기·비시즌 변화">${nat>0?'▲':'▼'}${Math.abs(nat)}</em>`:'')+(tr?`<em class="sgv trn ${c}" title="훈련으로 오른 수치">✦${tr}</em>`:'')};
  return one(g.n[k],(g.tn||{})[k],'sgn1')+one(g.t[k],(g.tt||{})[k],'sgt1')}
function tlSgMode(on){document.body.classList.toggle('sg-season',on)}
function tlRaceXp(d,fin){const am=tlAM(d.age),ch=[];
  const up=()=>{const ks=TLT.ST.filter(k=>d[k]<(d.mx[k]||99));if(ks.length){const k=pick(ks),v=tlGain(d,k,1);if(v)ch.push([k,v])}};
  if(am>0&&Math.random()<.28*am*(d.gr||1)*(fin?1.1:.7))up();
  const ks=TLT.ST.filter(k=>(TLT.EXP.includes(k)?d.age-3:d.age)>=31&&d[k]>25);
  if(ks.length&&Math.random()<Math.min(.4,.06*(d.age-30))){const k=pick(ks),v=tlGain(d,k,-1);if(v)ch.push([k,v])}
  if(ch.length&&tlOwn(d))tlNews(`${ch[0][1]>0?'📈':'📉'} ${d.name} (${d.age}세) 경기 후 ${tlChTx(d,ch)}`,1)}
/* 시즌이 바뀔 때 (나이를 먹은 뒤 불린다): 어릴수록·재능이 클수록·한계에 멀수록 크게 오르고, 31세부터 내려간다 */
function tlYear(d){const a=d.age;
  for(const k of TLT.ST){const ea=TLT.EXP.includes(k)?a-3:a,room=Math.max(0,(d.mx[k]||99)-d[k]);let g;
    if(ea>=31){const e=(ea-30)*.55*(k=='pace'||k=='st'?1.2:1);g=-rnd(0,2*e)}else g=tlAM(ea)*(d.gr||1)*(.6+room*.14)*rnd(.6,1.4);
    tlGain(d,k,Math.round(g))}
  if(a>=31)TLT.ST.forEach(k=>{d.mx[k]=Math.max(d[k],d.mx[k]-1)});d.pot=d.mx.pace}
const tlRetire=d=>d.age>=d.ra||(d.age>=33&&d.pace<46)||(d.age>=d.ra-2&&Math.random()<.2);

/* ---------- 소식 ---------- */
function tlNews(txt,me,c){G.news.unshift({id:++G.nid,s:G.season,r:G.race,txt,me:!!me,c:c||'mkt'});G.news.length=Math.min(G.news.length,120)}

/* ---------- 시즌이 바뀔 때: 성장 · 은퇴 · 계약 만료 · 빈자리 채우기 (rd.js 의 age 를 대체) ---------- */
const tlV=d=>d.pace+(d.age<25?Math.max(0,d.pot-d.pace)*.4:0);
function tlFillAi(t,i,from){const sc=new Map(G.mk.filter(x=>!x.xc).map(x=>[x,tlV(x)-tlSal(x)*.12+rnd(-4,4)])),c=[...sc.keys()].sort((a,b)=>sc.get(b)-sc.get(a))[0]||tlMk(Math.round(rnd(20,26)),rnd(55,75));
  G.mk=G.mk.filter(x=>x!==c);c.pts||=0;c.yrs=Math.round(rnd(1,3));c.sal=tlSal(c);c.xc=0;c.fy=0;c.tmp=0;t.drivers[i]=c;
  if(c.from&&c.from!==t.name)tlNews(`🔁 ${c.name} 이적 — ${c.from} → ${tDisp(t,1)}`);else if(c.age<=21&&!c.from)tlNews(`🌱 신인 ${c.name} (${c.age}세) ${tDisp(t,1)} 입단`);c.from=t.name;return c}
function age(){tlInit();const S=G.season;
  G.teams.forEach(t=>t.drivers.forEach(d=>{prof(d);d.age++;d.yrs--;const b={...d};tlYear(d);
    if(tlOwn(d)){const ch=TLT.ST.filter(k=>d[k]!=b[k]).map(k=>[k,d[k]-b[k]]);if(ch.length)tlNews(`📊 ${d.name} (${d.age}세) 비시즌 능력치 변화: ${tlChTx(d,ch)}`,1)}}));
  G.mk.forEach(d=>{prof(d);d.age++;tlYear(d);d.fy=(d.fy||0)+1});
  const ret=(d,t)=>{const r=G.db&&G.db.drv&&G.db.drv[d.name];G.ret.push({name:d.name,age:d.age,s:S,team:t?t.name:''});G.ret=G.ret.slice(-120);
    tlNews(`🎖 ${d.name} (${d.age}세) 은퇴${t?' · '+tDisp(t,1):''}${r&&r.w?' · 통산 '+r.w+'승':''}`,t&&t.me)};
  G.teams.forEach(t=>t.drivers.forEach((d,i)=>{if(d&&tlRetire(d)){ret(d,t);t.drivers[i]=null}}));
  G.mk=G.mk.filter(d=>{if(tlRetire(d)||(d.fy>=3&&d.age>=30)){ret(d,null);return false}return true});
  G.teams.forEach(t=>t.drivers.forEach((d,i)=>{if(!d||d.yrs>0)return;
    if(!t.me&&Math.random()<.68){d.yrs=Math.round(rnd(1,3));d.sal=tlSal(d);return}
    t.drivers[i]=null;d.fy=0;d.xc=t.me?1:0;d.from=t.name;d.tmp=0;G.mk.push(d);
    tlNews(t.me?`📄 ${d.name} 계약 만료 — 자유계약선수가 되었습니다 (우선 협상 가능)`:`📄 ${d.name} (${tDisp(t,1)}) 계약 만료 — 자유계약선수`,t.me)}));
  for(let i=0;i<4;i++)G.mk.push(tlRookie());
  const ts=G.teams.filter(t=>!t.me).sort(()=>Math.random()-.5);
  ts.forEach(t=>t.drivers.forEach((d,i)=>{if(!d)tlFillAi(t,i)}));
  const m=ME();m.drivers.forEach((d,i)=>{if(d)return;
    const ok=G.mk.filter(x=>!x.xc),aff=ok.filter(x=>tlSal(x)<=Math.max(20,m.money/10)),L=(aff.length?aff:ok).sort((a,b)=>tlV(b)-tlSal(b)*.25-(tlV(a)-tlSal(a)*.25)),c=L[0]||tlMk(Math.round(rnd(20,26)),rnd(55,75));
    G.mk=G.mk.filter(x=>x!==c);c.yrs=1;c.tmp=1;c.xc=0;c.sal=tlSal(c);c.from=m.name;m.drivers[i]=c;
    tlNews(`👤 ${c.name} (${c.age}세) 임시 1년 계약 — 이적 시장에서 위약금 없이 교체할 수 있습니다`,true)});
  while(G.mk.length<6)G.mk.push(tlMk(Math.round(rnd(21,32)),rnd(52,76)));
  if(G.mk.length>TLT.pool){const keep=G.mk.filter(x=>x.xc),rest=G.mk.filter(x=>!x.xc).sort((a,b)=>tlV(b)-tlV(a)).slice(0,Math.max(6,TLT.pool-keep.length));G.mk=[...keep,...rest]}}
/* 첫 경기 뒤: 우선 협상이 풀리고, AI 팀이 자유계약 선수와 자기 약한 선수를 맞바꾸기도 한다 */
function tlAiMove(){G.mk.forEach(d=>d.xc=0);
  G.teams.filter(t=>!t.me).forEach(t=>{if(Math.random()>.35)return;const i=t.drivers.indexOf(t.drivers.slice().sort((a,b)=>tlV(a)-tlV(b))[0]),w=t.drivers[i],c=G.mk.slice().sort((a,b)=>tlV(b)-tlV(a))[0];
    if(c&&w&&tlV(c)>tlV(w)+4){G.mk=G.mk.filter(x=>x!==c);c.yrs=2;c.sal=tlSal(c);const f=c.from;c.from=t.name;t.drivers[i]=c;w.fy=0;w.xc=0;w.from=t.name;G.mk.push(w);
      tlNews(`🔁 ${c.name} → ${tDisp(t,1)} 이적${f&&f!==t.name?' (전 소속 '+f+')':' (자유계약)'} · ${w.name} 방출`)}})}
EV.on('race:settle',function tlOnRace(e){tlInit();const sc=ME().st.sc||50,fin=new Set(((R&&R.fin)||[]).map(c=>c.drv));
  G.teams.forEach(t=>t.drivers.forEach(d=>{if(!d)return;Object.assign(tlSg(d),{n:{},tn:{}});tlRaceXp(d,fin.has(d));if(!tlOwn(d))d.k=Math.min(100,(d.k||0)+Math.round(1+sc*.04))}));
  G.mk.forEach(d=>{d.k=Math.min(100,(d.k||0)+(sc>=60?1:0))});if(e.round==1)tlAiMove();save()},45,'선수 성장 · 스카우트 · 이적');

/* ---------- 계약 · 영입 · 스카우트 (rd.js 대체) ---------- */
function renew(k,n){tlInit();const m=ME(),d=m.drivers[k];if(!d||d.yrs>1)return;const c=tlBonus(d,n);if(m.money<c){alert('자금이 부족합니다 ('+c+'💰 필요)');return}
  m.money-=c;d.sal=tlSal(d);d.yrs=Math.max(d.yrs,0)+n;d.tmp=0;tlNews(`✍ ${d.name} 재계약 — ${n}년 · 급여 ${d.sal}`,true);save();tlRefresh()}
function tlScout(name){tlInit();const m=ME(),d=tlFindD(name);if(!d||tlOwn(d)||tlK(d)>=100||m.money<TLT.scout)return;
  m.money-=TLT.scout;d.k=Math.min(100,(d.k||0)+Math.round(14+(m.st.sc||50)*.4));save();tlRefresh()}
function scout(i){const d=G.mk[i];if(d)tlScout(d.name)}
function refresh(){const m=ME();if(m.money<TLT.newCost)return;m.money-=TLT.newCost;for(let i=0;i<3;i++)G.mk.push(tlMk(Math.round(rnd(18,31)),Math.round(rnd(54,82))));
  if(G.mk.length>TLT.pool+3){const keep=G.mk.filter(x=>x.xc),rest=G.mk.filter(x=>!x.xc).sort((a,b)=>tlV(b)-tlV(a)).slice(0,TLT.pool+3-keep.length);G.mk=[...keep,...rest]}save();tlRefresh()}
function hire(name,k){tlInit();const m=ME(),n=G.mk.find(x=>x.name===name);if(!n||!offState())return;const o=m.drivers[k],pen=(o.yrs>1&&!o.tmp)?o.sal*2:0,c=tlFee(n)+pen;
  if(m.money<c){alert('자금이 부족합니다 ('+c+'💰 필요)');return}
  if(!confirm(`${o.name} ${pen?'방출(위약금 '+pen+'💰)':'교체'}, ${n.name} (${n.age}세) 영입.\n계약금 ${tlFee(n)}💰 · 급여 ${tlSal(n)} · 2년 계약\n총 비용 ${c}💰`))return;
  m.money-=c;G.mk=G.mk.filter(x=>x!==n);o.fy=0;o.xc=0;o.tmp=0;G.mk.push(o);n.yrs=2;n.sal=tlSal(n);n.pts||=0;n.xc=0;n.tmp=0;n.from=m.name;m.drivers[k]=n;
  tlNews(`🆕 ${n.name} 영입 (자유계약) · ${o.name} 방출`,true);save();tlRefresh()}
function poach(name,k){tlInit();const m=ME();if(!offState())return;let t,i=-1;G.teams.forEach(x=>{if(!x.me){const j=x.drivers.findIndex(d=>d&&d.name===name);if(j>=0){t=x;i=j}}});if(!t)return;
  const n=t.drivers[i],o=m.drivers[k],pen=(o.yrs>1&&!o.tmp)?o.sal*2:0,c=Math.round(tlFee(n)*(1+n.yrs*.4))+pen;
  if(m.money<c){alert('자금이 부족합니다 ('+c+'💰 필요)');return}
  if(!confirm(`${tDisp(t,1)} 소속 ${n.name} (${n.age}세, 계약 ${n.yrs}년 남음) 영입 제의.\n${o.name} ${pen?'방출(위약금 '+pen+'💰)':'교체'} · 이적료 포함 총 ${c}💰 · 급여 ${tlSal(n)} · 2년 계약`))return;
  m.money-=c;o.fy=0;o.xc=0;o.tmp=0;G.mk.push(o);n.yrs=2;n.sal=tlSal(n);n.from=m.name;m.drivers[k]=n;t.drivers[i]=null;tlFillAi(t,i);
  tlNews(`🆕 ${n.name} 이적 영입 (${tDisp(t,1)} → 내 팀) · ${o.name} 방출`,true);save();tlRefresh()}

/* ---------- 찾기 · 새로 그리기 ---------- */
function tlFindD(name){for(const t of G.teams){const d=t.drivers.find(x=>x&&x.name===name);if(d)return d}return(G.mk||[]).find(x=>x.name===name)||null}
function tlTeamOf(d){return G.teams.find(t=>t.drivers.includes(d))||null}
const TLX={open:null,q:0,rx:null,sig:''};
function tlRefresh(){const y=window.scrollY;
  if(typeof NS!='undefined'&&NS.tab=='drv'){if(NS.sub=='mkt')transfer();else viewDrivers();window.scrollTo(0,y)}
  if(TLX.open)tlModal(TLX.open.k,TLX.open.n,true)}

/* ---------- 이적 시장 화면 ---------- */
function transfer(){tlInit();const m=ME(),open=!!offState(),prow=(d,sel)=>{const p=tlShow(d,'pace',d.pace),o=tlCapOf(d,'pace');return{p,o,s:tlShow(d,'sal',tlSal(d),.08),f:tlShow(d,'fee',tlFee(d),.08)}};
  const kb=d=>`<span class="bar" style="width:46px"><i style="width:${tlK(d)}%;background:#6fd3ff"></i></span> <span class="mut">${tlK(d)}%</span>`;
  const mine=m.drivers.map((d,k)=>{const fin=d.yrs<=1;return`<tr><td>${tlNl(d.name)}${natTag(natOf(d))}${d.tmp?' <span class="rb">임시</span>':''}<td>${d.age} <span class="mut">${tlStage(d.age)}</span><td>${d.tr}<td>${rateTag(d.pace)}<td>${tlRt(tlCapOf(d,'pace'))}<td>${d.sal}<td>${fin?'<b style="color:var(--bad)">이번 시즌 만료</b>':d.yrs+'년'}<td>${tlSal(d)}<td><div class="acts">${[1,2,3].map(n=>`<button ${fin&&m.money>=tlBonus(d,n)?'':'disabled'} onclick="renew(${k},${n})">${n}년 ${tlBonus(d,n)}💰</button>`).join('')}</div></tr>`}).join('');
  const swap=(fn,nm,cost)=>m.drivers.map((x,k)=>{const c=cost+((x.yrs>1&&!x.tmp)?x.sal*2:0);return`<button ${open&&m.money>=c?'':'disabled'} title="${E(x.name)} 교체" onclick="${fn}('${E(nm)}',${k})">⇄ ${E(x.name)}</button>`}).join(' ');
  const fa=[...G.mk].map(d=>({d,x:prow(d)})).sort((a,b)=>b.x.p.mid-a.x.p.mid).map(({d,x})=>`<tr><td>${tlNl(d.name)}${natTag(natOf(d))}${d.xc?' <span class="rb t3" title="내 팀에서 계약이 끝난 선수 — 첫 경기까지 우선 협상">우선협상</span>':''}${d.age<=21?' <span class="rb t2">신인</span>':''}<td>${d.age}<td>${d.tr}<td>${tlRt(x.p)}<td>${tlRt(x.o)}<td>${kb(d)}<td>${x.s.t}<td>${tlK(d)<100?`<button ${m.money<TLT.scout?'disabled':''} onclick="tlScout('${E(d.name)}')">스카우트 ${TLT.scout}</button>`:'<span class="mut">완료</span>'}<td><span class="mut">${x.f.t}💰</span><td><div class="acts">${swap('hire',d.name,tlFee(d))}</div></tr>`).join('');
  const oth=G.teams.filter(t=>!t.me).flatMap(t=>t.drivers.filter(Boolean).map(d=>({d,t,x:prow(d)}))).sort((a,b)=>b.x.p.mid-a.x.p.mid).map(({d,t,x})=>{const c=Math.round(tlFee(d)*(1+d.yrs*.4));return`<tr><td>${tlNl(d.name)}${natTag(natOf(d))}<td>${tlNl(t.name,'t')}${natTag(natOfT(t))}<td>${d.age}<td>${tlRt(x.p)}<td>${tlRt(x.o)}<td>${kb(d)}<td>${d.yrs}년<td>${tlK(d)<100?`<button ${m.money<TLT.scout?'disabled':''} onclick="tlScout('${E(d.name)}')">스카우트 ${TLT.scout}</button>`:'<span class="mut">완료</span>'}<td><span class="mut">~${Math.round(c*.9)}–${Math.round(c*1.1)}💰</span><td><div class="acts">${swap('poach',d.name,c)}</div></tr>`}).join('');
  const nw=G.news.filter(n=>!n.c||n.c=='mkt').slice(0,14).map(n=>`<tr class="${n.me?'me':''}"><td class="mut">S${n.s}<td>${E(n.txt)}</tr>`).join('');
  $('#app').innerHTML=`<div class="top"><h1>선수 · 이적 시장</h1><div>💰 <b>${Math.round(m.money)}</b> · 스카우터 ${m.st.sc||0}</div></div>
<p class="mut">${open?'프리시즌·여름휴가: 영입·교체가 가능합니다.':'시즌 중에는 재계약(계약 마지막 해)과 스카우팅만 가능합니다.'} 이름이나 팀 이름을 누르면 상세 정보창이 열립니다. 파악도가 낮으면 능력치 1~2개만 범위로 보이고 나머지는 ??–?? 로 가려지며, 파악도가 오를수록 확인되는 능력치가 늘어나고 범위도 좁아집니다. 성장 한계(잠재력)는 파악도가 100%여도 예상 범위로만 보이며, 정보가 적으면 75–?? 처럼 하한만 알 수 있습니다. 스카우터 수준이 높을수록 스카우트와 경기당 자동 파악이 빨라집니다. 표의 제목 칸(이름·팀·능력치 등)을 누르면 그 기준으로 정렬됩니다.</p>
<div class="card"><h3>내 드라이버</h3><button data-cmp="">⚖ 드라이버 비교</button><div class="tw"><table class="rt rt2 mkt mkt-me"><tr><th>이름<th>나이<th>성향<th>페이스<th>잠재력<th>급여<th>계약<th>몸값<th>재계약 (계약금)</tr>${mine}</table></div>
<p class="mut" style="font-size:12px">계약이 끝나는 시즌(‘이번 시즌 만료’)에 재계약하지 않으면 시즌 종료 때 자유계약선수가 되어 떠납니다. 재계약 급여는 현재 몸값(성적 · 명성 등급 · 잠재력 반영) 기준입니다.</p></div>
<div class="card"><h3>자유 계약 선수 <span class="mut">${G.mk.length}명</span></h3><div class="tw"><table class="rt rt2 mkt mkt-fa"><tr><th>이름<th>나이<th>성향<th>페이스<th>잠재력<th>파악도<th>몸값<th>스카우트<th>계약금<th>영입 (교체할 선수)</tr>${fa}</table></div><button ${m.money<TLT.newCost?'disabled':''} onclick="refresh()">새 후보 찾기 ${TLT.newCost}💰</button></div>
<div class="card"><h3>다른 팀 선수 (이적 제의)</h3><div class="tw"><table class="rt rt2 mkt mkt-ot"><tr><th>이름<th>소속<th>나이<th>페이스<th>잠재력<th>파악도<th>계약<th>스카우트<th>이적료<th>영입 (교체할 선수)</tr>${oth}</table></div><p class="mut" style="font-size:12px">이적료 = 계약금 × (1 + 남은 계약 × 0.4). 소속 팀은 빈자리를 자유계약 선수·신인으로 채웁니다.</p></div>
<div class="card"><h3>시장 소식</h3>${nw?`<table class="rt rt2">${nw}</table>`:'<p class="mut">아직 소식이 없습니다.</p>'}</div>`;
  injectNav('drv','mkt')}

/* ---------- 내 선수 화면: 능력치 한계 · 훈련 효율 ---------- */
/* 나이에 따른 자연 변화 안내 + 최근 변화 */
function tlTrend(d){const t=d.age<31?(tlAM(d.age)>0?'📈 경기를 치르며 자연 성장하는 나이':'➖ 능력이 유지되는 나이'):'📉 경기를 치를수록 서서히 하락할 수 있는 나이';
 return t}
function statPanel(d,i){tlInit();prof(d);return`<div style="margin:4px 0 10px"><h3>📈 세부 능력치 <span class="mut" style="font-size:12px">${tlStage(d.age)} · 성장 속도 ×${(tlAM(d.age)*d.gr).toFixed(2)} · 흰 띠 = 예상 성장 한계 (스카우터가 좋을수록 좁아짐)</span></h3>${rateLegend()}<div class="sgbar"><span>${tlTrend(d)}</span><span class="sgkey"><em class="sgv nat up">▲</em> 경기 성장 <em class="sgv trn">✦</em> 훈련</span><span class="sgsw"><button class="sgb-r" onclick="tlSgMode(false)">이번 라운드</button><button class="sgb-s" onclick="tlSgMode(true)">시즌 ${G.season} 누적</button></span></div><div class="stg">${statGrouped(([k,n])=>{const v=d[k]??50,mx=d.mx[k],g=tlTrainGain(d,k),c=25+Math.round(v/2),cp=tlCap(d,k,mx,v);
  return`<div class="pr"${statAttr(k)}><b>${n}${typeof trStar=='function'?trStar(d,k):''}</b><span class="bar" style="position:relative"><i style="width:${v}%;background:${tlCol(v)}"></i>${tlCapMark(cp)}</span><span class="sgval">${rateTag(v)} <span class="mut">/ ${cp.t}</span>${tlRise(d,k)}</span><button ${ME().money<c||g<=0?'disabled':''} ${g>0&&typeof trTip=='function'?'title="'+trTip(d,k,g)+'"':''} onclick="trainStat(${i},'${k}')">${g>0?(typeof trLabel=='function'?trLabel(d,k,g):'+'+g)+' · '+c+'💰':'한계'}</button></div>`})}</div></div>`}
function trainStat(i,k){const m=ME(),d=m.drivers[i];prof(d);const g=tlTrainGain(d,k),c=25+Math.round((d[k]??50)/2);if(g<=0||m.money<c)return;m.money-=c;tlGain(d,k,g,1);window.dOpen=i;save();viewDrivers()}
{const f=buy;buy=function(k,i){if(k!='tr')return f.apply(this,arguments);const m=ME(),d=m.drivers[i];prof(d);const c=40+d.pace,g=tlTrainGain(d,'pace');if(g<=0||m.money<c)return;
  m.money-=c;tlGain(d,'pace',g,1);if(tlTrainGain(d,'tm')>0)tlGain(d,'tm',1,1);save();viewDrivers()}}
{const f=viewDrivers;viewDrivers=function(){const r=f.apply(this,arguments);try{tlDrvCard()}catch(e){console.error(e)}return r}}
function tlDrvCard(){const a=$('#app');if(!a)return;const m=ME();
  a.insertAdjacentHTML('beforeend',`<div class="card"><h3>🌱 성장 · 계약 현황</h3><table class="rt rt2"><tr><th>선수<th>나이 · 단계<th>성장 속도<th>성장 타입<th>예상 잠재력(한계)<th>은퇴 예상<th>계약<th>몸값</tr>${m.drivers.map(d=>`<tr><td>${tlNl(d.name)}<td>${d.age}세 · ${tlStage(d.age)}<td>×${(tlAM(d.age)*d.gr).toFixed(2)}<td>${tlGrow(d)}<td>${tlRt(tlCapOf(d,'pace'))}<td>${tlRetTxt(d)}<td>${d.yrs<=1?'<b style="color:var(--bad)">이번 시즌 만료</b>':d.yrs+'년'}<td>${tlSal(d)}</tr>`).join('')}</table>
  <p class="mut" style="font-size:12px">어릴수록 기본 능력치는 낮지만 훈련과 경기로 오르는 폭이 큽니다. 성장 속도는 나이(어릴수록 ↑) × 성장 재능이며, 능력치마다 한계가 있어 한계에 가까울수록 오름폭이 줄어듭니다. 31세부터 서서히 하락하고 은퇴 나이(보통 34~40세)가 되면 은퇴합니다. 신체 능력(속도·출발)이 경험 능력(추월·수비·침착함·일관성·웨트·제동)보다 먼저 떨어집니다.</p>
  <button onclick="goTab('drv','mkt')">🧑‍✈️ 이적 시장 · 재계약</button> <button data-cmp="">⚖ 드라이버 비교</button></div>`)}

/* ---------- 정보창 (이름 · 팀 이름을 누르면) ---------- */
function tlModal(k,n,keep){let el=document.getElementById('tlm');if(!el){el=document.createElement('div');el.id='tlm';el.className='tlm';document.body.appendChild(el);
    el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))tlClose()})}
  TLX.open={k,n};let h;try{h=k=='t'?tlTeamHTML(n):k=='news'?tlNewsHTML():k=='cmp'?cmpHTML(n):tlDrvHTML(n)}catch(e){console.error(e);h='<p>정보를 표시하지 못했습니다.</p>'}
  el.innerHTML=`<div class="tlb"><button class="tlx" data-x="1">✕</button>${h}</div>`;el.style.display='flex';if(!keep)el.scrollTop=0;try{tlLivDraw()}catch(e){console.error(e)}}
function tlClose(){const el=document.getElementById('tlm');if(el)el.style.display='none';TLX.open=null}
document.addEventListener('keydown',e=>{if(e.key=='Escape')tlClose()});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.nl');if(!a||!G)return;e.preventDefault();e.stopPropagation();tlModal(a.dataset.k,a.dataset.n)},true);
function tlNewsHTML(){const L=G.news.filter(n=>n.me&&(!n.c||n.c=='mkt')&&n.id>(G.nseen0||0)).slice(0,12);
  return`<h2>📰 선수단 소식</h2>${L.length?`<table class="rt rt2">${L.map(n=>`<tr><td>${E(n.txt)}</tr>`).join('')}</table>`:'<p class="mut">새 소식이 없습니다.</p>'}<p><button onclick="tlClose();goTab('drv','mkt')">🧑‍✈️ 이적 시장으로</button></p>`}
/* 팀 정보창 리버리: 차량 그림 + 패턴 · 마감 · 색상 (AI 팀은 자동 리버리 autoLiv, 저장하지 않고 계산만) */
const TLFIN={gloss:'광택',matte:'무광',metal:'메탈'};
function tlLivOf(t){return t.liv||autoLiv(t)}
function tlLivHTML(t){const L=tlLivOf(t),sw=(n,c)=>`<span class="lvs1"><i style="background:${CL(c)}"></i>${n}</span>`;
 return`<div class="tmliv"><canvas id="tlLiv" width="300" height="130" data-i="${G.teams.indexOf(t)}"></canvas><div class="lvbar"><div class="lvi"><b>${PAT[L.pat]||'단색'}</b> <span class="mut">· ${TLFIN[L.fin]||'광택'} · 번호 ${L.num?'표시':'숨김'}</span></div><div class="lvs">${sw('바디',L.b)}${sw('패턴',L.p)}${sw('포인트',L.a)}</div></div></div>`}
function tlLivDraw(){const cv=document.getElementById('tlLiv');if(!cv)return;const t=G.teams[+cv.dataset.i];if(t){const d=t.drivers&&t.drivers[0];let hm=null;try{hm=d&&typeof brHelmOf=='function'?brHelmOf(d):null}catch(e){}drawLiv(cv,hm?{...tlLivOf(t),hm}:tlLivOf(t),10,1)}}
const TLICO={eng:'⚙️',aero:'🌬️',chs:'🏎️',bat:'🔋',cool:'❄️',gun:'🔫',jack:'🏗️',rel:'🚦',mech:'🔧',pu:'⚡',ch:'🛠️',ana:'📊',re0:'🎧',re1:'🎧',sc:'🔍',tc:'🏋️',fa:'🏟️'};
const TLSICO={eng:'🧠'};/* 스태프의 eng(R&D 엔지니어)는 차량의 eng(엔진)와 아이콘을 구분 */
/* 팀 창: 피트 크루·스태프·시설 수준 (등급 배지). 기상 레이더는 내 팀에만 있는 시설 */
function tlLvHTML(t){const it=(n,v,tip,ic)=>{const r=rateT(v);return`<div class="tl-lv" style="--rc:${r[2]}" title="${tip} · ${r[1]}등급 (${r[3]})"><span class="tl-g">${r[1]}</span><span><i class="tl-ic">${ic}</i>${n}</span><b>${v}</b></div>`},
  sec=(h,note,body)=>`<h3>${h}${note?` <span class="mut">${note}</span>`:''}</h3><div class="tl-lvs">${body}</div>`,list=(def,o,sp={})=>Object.entries(def).filter(([k])=>o&&o[k]!=null).map(([k,[n,d]])=>it(n,o[k],d,sp[k]||TLICO[k]||'🔩')).join('');
  return sec('⏱️ 피트 크루','평균 '+t.crew,list(CREW,t.pc))+sec('👥 스태프 · 시설',t.me?`기상 레이더 Lv ${radarLv()}/${WXC.radar.max}`:'',list(STAFF,t.st,TLSICO))}
function tlTeamHTML(name){const t=G.teams.find(x=>x.name===name);if(!t)return'<p>팀 정보를 찾을 수 없습니다.</p>';
  const ts=[...G.teams].sort((a,b)=>b.pts-a.pts),tm=(G.db&&G.db.team&&G.db.team[t.name])||{w:0,p:0,ch:0,dch:0,best:99,sea:{}},rt=typeof repTier=='function'?repTier(t.rep||0):0,
  bar=v=>`<span class="bar" style="width:120px"><i style="width:${v}%;background:${rateCol(v)}"></i></span>`,sea=Object.entries(tm.sea||{}).sort((a,b)=>b[0]-a[0]).slice(0,6);
  return`<h2>${dotT(t.color,typeof tDisp=='function'?tDisp(t):t.name)} ${t.me?'<span class="rb t3">내 팀</span>':''} ${natTag(natOfT(t))} <span class="mut" style="font-size:13px;font-weight:400">${natName(natOfT(t))}</span></h2>
<div class="chips">${chip('시즌 순위',(ts.indexOf(t)+1)+'위/'+G.teams.length,t.pts+'점')}${chip('명성',typeof REP_N!='undefined'?REP_N[rt]:rt,fmtN(t.rep||0)+'점 · 팬 '+(typeof FANS=='function'?fmtN(FANS(t.rep||0)):'-')+'명')}${chip('차량 종합',rateTag(t.car),'크루 '+t.crew)}${chip('통산 우승',tm.w||0,'포디움 '+(tm.p||0)+' · 타이틀 '+(tm.ch||0))}</div>
<h3>🧑‍✈️ 드라이버</h3><table class="rt rt2"><tr><th>이름<th>나이<th>페이스<th>잠재력<th>계약<th>득점</tr>${t.drivers.filter(Boolean).map(d=>{const p=tlShow(d,'pace',d.pace),o=tlCapOf(d,'pace');return`<tr><td>${tlNl(d.name)}${natTag(natOf(d))}<td>${d.age}<td>${tlRt(p)}<td>${tlRt(o)}<td>${d.yrs}년<td>${d.pts}</tr>`}).join('')}</table>
<h3>🚗 차량</h3><div class="tmcar"><div class="tmparts">${cmpKeys().map(k=>{const n=(WPART[k]?'└ ':'')+partNm(k),v=rdVal(t,k),r=rateT(v);return`<div class="tl-pt" style="--rc:${r[2]}" title="${n} ${v} · ${r[1]}등급 (${r[3]})"><span class="tl-g">${r[1]}</span><div><span><i class="tl-ic">${TLICO[k]||TLICO.aero}</i>${n}</span><span class="tl-ln"><i style="width:${v}%"></i></span></div><b>${v}</b></div>`}).join('')}</div>${tlLivHTML(t)}</div>
${tlLvHTML(t)}
<h3>시즌 성적</h3>${sea.length?`<table class="rt rt2"><tr><th>시즌<th>순위<th>점수<th>우승<th>포디움</tr>${sea.map(([s,x])=>`<tr><td>S${s}<td>${x.pos}<td>${x.pts}<td>${x.w}<td>${x.p}</tr>`).join('')}</table>`:'<p class="mut">아직 시즌 기록이 없습니다.</p>'}`}
function tlDrvHTML(name){const d=tlFindD(name),db=G.db&&G.db.drv&&G.db.drv[name],ret=(G.ret||[]).find(x=>x.name===name);
  const car=r=>r?`<h3>📚 통산 기록</h3><div class="chips">${chip('출전',r.r,'리타이어 '+r.dnf)}${chip('우승',r.w,'포디움 '+r.p)}${chip('폴',r.pl,'패스트랩 '+r.fl)}${chip('득점',r.pts,'최고 '+(r.best<99?r.best+'위':'–'))}${chip('챔피언',r.ch,'소속 '+(r.teams||[]).length+'팀')}</div>${r.aw&&r.aw.length?`<p>${r.aw.map(a=>`<span class="aw">${AWI[a.k]} S${a.s} ${AWN[a.k]}</span>`).join('')}</p>`:''}`:'<p class="mut">아직 출전 기록이 없습니다.</p>';
  if(!d){if(!ret&&!db)return'<p>선수 정보를 찾을 수 없습니다.</p>';return`<h2>${E(name)} <span class="rb">은퇴</span></h2><p class="mut">${ret?`S${ret.s} ${ret.age}세에 은퇴${ret.team?' · '+E(ret.team):''}`:'기록상 은퇴한 선수'}</p>${car(db)}`}
  prof(d);const t=tlTeamOf(d),own=tlOwn(d),tier=typeof dfTier=='function'?dfTier(dfGet(d)):0,open=!!offState(),k=tlK(d),pot=tlCapOf(d,'pace'),sal=tlShow(d,'sal',tlSal(d),.08);
  const row=([key,n])=>{const s=tlShow(d,key,d[key]??50),mx=tlCap(d,key,d.mx[key],s.lo);
    return`<div class="pr"${statAttr(key)}><b>${n}</b>${tlBar(s,tlCol(s.ex?d[key]??50:s.mid))}<span>${tlRt(s)}</span><span class="tl-mx">${tlRt(mx)}</span></div>`};
  const rows=`<div class="tl-ab">${STAT_GROUPS.map(g=>`<div class="tl-gp"><div class="sgh" title="${g} — ${STAT_GTIP[g]}"><span><i class="tl-ic">${STGICO[g]||''}</i>${g}</span><span>현재 · 예상 한계</span></div>${STATS.filter(x=>x[2]==g).map(x=>row([x[0],stIco(x[0])+x[1]])).join('')}</div>`).join('')}</div>`;
  return`<h2>${E(d.name)} <span class="rb t${Math.min(tier,6)}">${typeof DF!='undefined'?DF.n[tier]:''}</span></h2>
<p class="mut">${natTag(natOf(d))} ${natName(natOf(d))} · ${d.age}세 · ${tlStage(d.age)} · ${d.tr} · ${t?'소속 '+tlNl(t.name,'t'):'<b>자유계약선수</b>'}${d.xc?' · 우선 협상 대상':''}${d.tmp?' · 임시 계약':''}</p>
<div class="chips">${chip('예상 잠재력(속도 한계)',tlRt(pot),'성장 타입 '+tlGrow(d))}${chip('몸값 (경기당)',sal.t,t?'현재 급여 '+(k>=100||own?d.sal:'?'):'')}${chip('계약',t?d.yrs+'년':'없음',t&&d.yrs<=1?'이번 시즌 만료':'')}${chip('은퇴 예상',tlRetTxt(d),'명성 '+fmtN(dfGet(d))+'점')}</div>
<p class="mut" style="margin:0 0 8px">경기당 팬 수입 효과 +${typeof dfFan=='function'?dfFan(d):0}💰 · 드라이버 명성이 높을수록 몸값과 스폰서·팬 수입이 함께 오릅니다.</p>
<div class="pr"><b>정보 파악도</b><span class="bar" style="width:140px"><i style="width:${k}%;background:#6fd3ff"></i></span><span>${k}%${k<100?` <span class="mut">· 능력치 ${tlNRev(d)}/${TLT.ST.length} 확인</span>`:''}</span>${!own&&k<100?`<button ${ME().money<TLT.scout?'disabled':''} onclick="tlScout('${E(d.name)}')">스카우트 ${TLT.scout}💰</button>`:''}</div>
<h3>📈 능력치 ${k<100?'<span class="mut" style="font-size:12px">· 범위로 표시 (파악도 100%에서 정확한 값)</span>':''}</h3>${rateLegend()}${rows}${car(db)}
<p><button data-cmp="${E(d.name)}">⚖ 다른 선수와 비교</button> ${!t&&open?`<button onclick="tlClose();goTab('drv','mkt')">이적 시장에서 영입하기</button>`:t&&!own?`<button onclick="tlClose();goTab('drv','mkt')">이적 시장 (이적 제의)</button>`:''}</p>`}

/* ---------- 화면의 선수·팀 이름을 눌러 볼 수 있게 (#app 안 글자를 찾아 링크로 감싼다) ---------- */
function tlRx(){const ns=new Set();G.teams.forEach(t=>{ns.add(t.name);t.drivers.forEach(d=>d&&ns.add(d.name))});(G.mk||[]).forEach(d=>ns.add(d.name));(G.ret||[]).forEach(r=>ns.add(r.name));Object.keys((G.db&&G.db.drv)||{}).forEach(n=>ns.add(n));
  const sig=[...ns].join('|');if(sig===TLX.sig)return TLX.rx;TLX.sig=sig;
  const a=[...ns].filter(n=>n&&n.length>=2).sort((x,y)=>y.length-x.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));return TLX.rx=a.length?new RegExp(a.join('|'),'g'):null}
function tlLink(root){if(!G||!G.teams||document.body.classList.contains('rc'))return;const rx=tlRx();if(!rx)return;const tn=new Set(G.teams.map(t=>t.name));
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){const p=n.parentElement;if(!p||!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
    if(p.closest('button,a,select,option,script,style,textarea,input,canvas,svg,.nl,[data-nolink]'))return NodeFilter.FILTER_REJECT;rx.lastIndex=0;return rx.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}}),L=[];
  while(w.nextNode())L.push(w.currentNode);
  L.forEach(n=>{const s=n.nodeValue,fr=document.createDocumentFragment();let last=0,m;rx.lastIndex=0;
    while((m=rx.exec(s))){if(m.index>last)fr.appendChild(document.createTextNode(s.slice(last,m.index)));const sp=document.createElement('span');sp.className='nl';sp.dataset.k=tn.has(m[0])?'t':'d';sp.dataset.n=m[0];sp.textContent=m[0];fr.appendChild(sp);last=m.index+m[0].length;if(m[0].length==0)rx.lastIndex++}
    if(last<s.length)fr.appendChild(document.createTextNode(s.slice(last)));n.parentNode.replaceChild(fr,n)})}
{const app=document.getElementById('app');if(app&&window.MutationObserver){const run=()=>{TLX.q=0;obs.disconnect();try{tlLink(app)}catch(e){console.error(e)}finally{obs.observe(app,{childList:true,subtree:true})}},
  obs=new MutationObserver(()=>{if(!TLX.q)TLX.q=requestAnimationFrame(run)});obs.observe(app,{childList:true,subtree:true})}}

/* ---------- 시즌 넘기기: 계약 만료 경고 · 선수단 소식 ---------- */
{const f=nextSeason;nextSeason=function(){tlInit();const ex=ME().drivers.filter(d=>d.yrs<=1);
  if(ex.length&&!confirm(`계약이 이번 시즌에 끝나는 드라이버: ${ex.map(d=>d.name).join(', ')}\n재계약하지 않으면 자유계약선수가 되어 팀을 떠납니다.\n\n[확인] 그대로 다음 시즌으로\n[취소] 이적 시장에서 재계약`)){goTab('drv','mkt');return}
  G.nseen0=G.nseen||0;const r=f.apply(this,arguments);try{tlInit();if(G.news.some(n=>n.me&&(!n.c||n.c=='mkt')&&n.id>G.nseen0))tlModal('news','');G.nseen=G.nid}catch(e){console.error(e)}return r}}
