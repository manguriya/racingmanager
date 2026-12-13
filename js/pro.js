/* Phase 2 ⑥ 트랙 숙련도 · 누적 타이어 데이터 (G.pro, 상수는 PRO) */
const PRO={race:12,fp:3,decay:.85,carry:.6,gen:.1,genMax:1.2,maxStart:2.4,spin:.3,quali:.015,err:.2,set:.04};
const proData=()=>(G.pro||={g:{},t:{}});
const proTrk=id=>(proData().t[id]||={s:G.season,d:{},k:{}});
/* 트랙 숙련도 0~100. 시즌이 지날 때마다 15% 감소 */
function proOf(name,id=TK().id){const e=proData().t[id];return e?(e.d[name]||0)*Math.pow(PRO.decay,Math.max(0,G.season-e.s)):0}
/* 상대 팀은 시즌에 따라 정해진 수준 */
const proEff=(t,d)=>t&&t.me?proOf(d.name):Math.min(60,15+10*(G.season-1));
/* 새 주말의 시작 타이어 데이터 = 이 트랙의 지난 기록 60% + 팀 공통 데이터 */
function proStartKn(){const g=proData().g,e=proData().t[TK().id],o={};for(const k in TIRE)o[k]=Math.min(PRO.maxStart,((e&&e.k[k])||0)*PRO.carry+(g[k]||0));return o}
function proFinish(){const w=G.wk;if(!R||!w||w.proDone)return;w.proDone=true;
 const id=TK().id,e=proTrk(id),g=proData().g,used={};
 const names=ME().drivers.map(d=>[d.name,proOf(d.name,id)]);
 for(const n in e.d)e.d[n]=proOf(n,id);e.s=G.season;
 for(const c of R.pl){const done=Math.min(1,Math.max(0,c.d/TL/LAPS)),p=(names.find(x=>x[0]==c.drv.name)||[0,0])[1];
  e.d[c.drv.name]=Math.min(100,p+(PRO.race*done+PRO.fp*w.fp)*(1-p/130));
  let from=0;for(const s of c.pits||[]){const t=s.from||null;if(t)used[t]=(used[t]||0)+(s.l-from)/LAPS;from=s.l}
  used[c.tire]=(used[c.tire]||0)+Math.max(0,done*LAPS-from)/LAPS}
 for(const k in TIRE){const u=Math.min(1,used[k]||0),v=Math.min(3,(w.kn[k]||0)+u);e.k[k]=Math.max(e.k[k]||0,v);
  if(v>0)g[k]=Math.min(PRO.genMax,(g[k]||0)+PRO.gen*Math.min(1,v))}
 save()}
EV.on('race:finish',proFinish,0,'트랙 숙련도 · 타이어 데이터');
