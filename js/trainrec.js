/* ---------- 추천 훈련 (내 선수 화면) ----------
   능력치마다 점수를 매겨 가장 좋은 훈련 1개(+차선 1개)를 추천한다. 읽기만 하고 세이브·경제에는 영향 없음.
   이 파일을 index.html 에서 빼면 예전 '훈련 +N' 버튼으로 돌아간다 (records.js 가 trRecHTML 이 있을 때만 쓴다).
   점수 = (오름폭 ÷ 비용) × (1 + 보정 합) × 자금 여유 계수
     · 오름폭·비용 : talent.js 의 tlTrainGain · 훈련 비용(25 + 능력치/2) 과 같은 값
     · 보정 : 약점 보강 · 다음 트랙 특성(시가지·비·급코너·마모·긴 코스) · 차량 수준(상위/하위) · 한계까지 남은 폭 · 계약 만료
     · 자금 : 지금 돈에서 '안전 보유액'(경기당 적자의 2경기분 · 아직 기록이 없으면 고정 지출 1경기분 · 부채)을 뺀 여유로 살 수 있어야 추천,
              비용이 여유의 큰 몫을 차지할수록 점수를 깎는다 */
const TRC={bonus:{road:.2,rain:.7,sharp:.2,wear:.8,long:.12,fast:.1,car:.15,carW:.12,weak:40,paceB:.12,exp:.85}};
const trCl=(v,a,b)=>Math.max(a,Math.min(b,v));

/* 팀 재정 : 안전 보유액과 쓸 수 있는 돈 */
function trFin(){const m=ME();let fix=0;try{fix=-costs().reduce((a,v)=>a+(v[1]||0),0)}catch(e){}
  const L=(G.log||[]).filter(l=>typeof l.sum=='number').sort((a,b)=>(b.s-a.s)||(b.r-a.r)).slice(0,3);
  const net=L.length?L.reduce((a,l)=>a+l.sum,0)/L.length:null;
  const debt=Math.max(0,G.debt||0);
  const reserve=Math.round((net==null?Math.max(0,fix):Math.max(0,-net*2))+debt);
  return{money:Math.round(m.money),net:net==null?null:Math.round(net),fix:Math.round(fix),reserve,spend:Math.max(0,Math.round(m.money)-reserve),debt}}

/* 다음 경기 트랙이 요구하는 능력치 가산 {키:[값,이유]} */
function trTrack(){const w={},add=(k,v,t)=>{if(v<=0)return;(w[k]||=[]).push([v,t])};
  try{if(G.race>=RACES)return w;const T=TK(),B=TRC.bonus,r=(T.cl&&T.cl.r)||0,sh=T.sh||0,ab=T.ab||1;
    if(T.st)['brk','cor','def','cmp','con'].forEach(k=>add(k,B.road,'다음 경기가 시가지 코스('+T.n.replace(/\s*\(.*\)/,'')+')라 실수가 치명적이에요'));
    if(r>=.2)add('wet',Math.min(.4,r*B.rain),'다음 경기 코스는 비가 올 가능성이 높아요');
    if(sh>=.6){add('cor',sh*B.sharp,'다음 경기는 급코너가 많은 코스예요');add('brk',sh*B.sharp,'다음 경기는 급코너가 많은 코스예요')}
    if(sh<=.35){add('pace',B.fast,'다음 경기는 고속 코스라 속도가 중요해요');add('ovt',B.fast,'다음 경기는 고속 코스라 추월 기회가 많아요')}
    if(ab>=1.1)add('tm',(ab-1)*B.wear,'다음 경기 노면이 타이어를 많이 갉아먹어요');
    if(T.km>=5.6)add('ene',B.long,'다음 경기는 코스가 길어 에너지 관리가 중요해요')}catch(e){}
  return w}

/* 차량 수준 : 다른 팀 평균 대비 -1(약함) ~ +1(강함) */
function trCar(){const m=ME(),o=G.teams.filter(t=>!t.me),avg=o.reduce((a,t)=>a+(t.car||50),0)/Math.max(1,o.length);return trCl(((m.car||50)-avg)/15,-1,1)}

/* 한 선수의 훈련 후보 계산 → {list(점수순), fin} */
function trRec(d,i){prof(d);const F=trFin(),tk=trTrack(),car=trCar(),B=TRC.bonus,ks=DST.map(x=>x[0]);
  const avg=ks.reduce((a,k)=>a+(d[k]??50),0)/ks.length,list=[];
  for(const[k,n]of DST){const v=d[k]??50,g=tlTrainGain(d,k);if(g<=0)continue;
    const c=25+Math.round(v/2),room=(d.mx[k]||99)-v,why=[];let bo=0;
    const gE=typeof trExp=='function'?trExp(d,k,g):g,lbl=typeof trLabel=='function'?trLabel(d,k,g):'+'+g,eff=gE/c*100;why.push([0,'평균 약 '+gE.toFixed(1)+'점 오르는 데 '+c+'💰이라 효율이 '+(eff>=3?'좋아요':'무난해요')]);
    const weak=trCl((avg-v)/B.weak,-.15,.2);bo+=weak;if(weak>=.08)why.push([weak,'평균보다 낮은 약점이에요']);
    if(k=='pace'){bo+=B.paceB;why.push([B.paceB,'속도는 기록과 직결돼요'])}
    (tk[k]||[]).forEach(([a,t])=>{bo+=a;why.push([a,t])});
    if(car>.25&&['cmp','con','tm','ene'].includes(k)){const a=B.car*car;bo+=a;why.push([a,'차량이 상위권이라 실수를 줄이는 게 중요해요'])}
    if(car<-.25&&['ovt','st','def'].includes(k)){const a=B.carW*-car;bo+=a;why.push([a,'차량이 약해 추월·출발·수비로 만회해야 해요'])}
    const rf=.85+Math.min(room,12)/40;if(room>=10)why.push([.02,'성장 한계까지 여유가 커요']);
    let sc=eff*(1+bo)*rf;
    if(d.yrs<=1){sc*=B.exp}
    const ok=c<=F.money,afford=c<=F.spend;
    const fk=afford?1-.5*(c/Math.max(1,F.spend)):0;
    list.push({k,n,g,gE,lbl,c,v,sc:sc*fk,raw:sc,ok,afford,why:why.sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1])})}
  list.sort((a,b)=>b.sc-a.sc);
  const good=list.filter(x=>x.afford&&x.sc>0),raw=list.filter(x=>x.ok).sort((a,b)=>b.raw-a.raw);
  return{list,fin:F,best:good[0]||null,alt:good[1]||null,push:raw[0]||null}}

/* 능력치 이름 옆 ★ (추천) · ☆ (차선) */
function trStar(d,k){try{const i=ME().drivers.indexOf(d);if(i<0)return'';const r=trRec(d,i);
  if(r.best&&r.best.k==k)return' <span class="trstar" title="추천 훈련">★</span>';
  if(r.alt&&r.alt.k==k)return' <span class="trstar alt" title="차선 추천">☆</span>'}catch(e){}return''}

/* 선수 카드 머리말 : 추천 훈련 버튼 + 이유 + 재정 메모 */
function trRecHTML(d,i){try{const r=trRec(d,i),F=r.fin,btn=(x,pre,cls)=>`<button class="${cls||'trb'}" onclick="trainStat(${i},'${x.k}')">${pre}${x.n} ${x.lbl} · ${x.c}💰</button>`;
  const nt=F.net==null?'아직 경기 기록이 없어 고정 지출 1경기분('+F.fix+'💰)을 남겨 둬요':'최근 경기당 수지 '+(F.net>0?'+':'')+F.net+'💰 · 안전 보유액 '+F.reserve+'💰';
  let h='<div class="trrec">';
  if(typeof TRL!='undefined'&&TRL&&TRL.i==i&&Date.now()-TRL.t<30000)h+=`<div class="trlast">방금 훈련 : ${TRL.n} <b>+${TRL.got}</b>${TRL.bonus>0?` <span class="trbonus">✦ 시설 보너스 +${TRL.bonus}!</span>`:''}${TRL.got<TRL.max?` <span class="mut">(최대 +${TRL.max} 중)</span>`:''}</div>`;
  if(!r.list.length)h+='<span class="mut">모든 능력치가 성장 한계예요 · 추가 훈련 효과 없음</span>';
  else if(r.best){h+=btn(r.best,'★ 추천 훈련 · ')+`<div class="mut trwhy">${r.best.why.join(' · ')}</div>`;
    if(r.alt)h+=`<div class="mut trwhy">차선 ☆ ${r.alt.n} ${r.alt.lbl} · ${r.alt.c}💰</div>`;
    h+=`<div class="mut trwhy">쓸 수 있는 자금 ${F.spend}💰 (${nt})</div>`}
  else if(r.push){h+=`<span class="trwait">⏸ 지금은 훈련을 미루는 걸 권해요</span><div class="mut trwhy">자금 ${F.money}💰 중 ${F.reserve}💰은 남겨 두는 게 안전해요 (${nt})</div>`+btn(r.push,'그래도 훈련 · ','trb2')}
  else{const mn=r.list.reduce((a,x)=>Math.min(a,x.c),999);h+=`<span class="trwait">💸 자금 부족</span><div class="mut trwhy">가장 싼 훈련에 ${mn}💰이 필요해요 (지금 ${F.money}💰)</div>`}
  return h+'</div>'}catch(e){console.error(e);return''}}
