/* 스태프 효과 확장 · 차량 전담 레이스 엔지니어(st.re0 / st.re1). 수준 50 = 중립 */
const stLv=(t,k)=>(t&&t.st&&t.st[k])??50;
const chTyre=c=>1-(stLv(c.team,'ch')-50)*.001;   /* 섀시: 타이어 마모 ±5% */
const puRegen=c=>1+(stLv(c.team,'pu')-50)*.002;  /* 파워유닛: 배터리 회생 ±10% */
const engCost=()=>1-(stLv(ME(),'eng')-50)*.003;  /* R&D: 부품 교체비 ∓15% */
/* 무전: 랩이 바뀔 때 한 번 점검. 수준이 높을수록 일찍, 더 많이 알려 준다 */
function radio(c){const lv=stLv(c.team,'re'+c.di),left=LAPS-c.lap+1,say=t=>rEv('race:msg',c,{kind:'radio'},'📻 #'+c.num+' '+c.code+' '+t,6);
  if(left<2)return;c.rd||={};
  const warn=20+lv*.2;
  if(life(c)<warn&&c.rd.tyre!=c.stops){c.rd.tyre=c.stops;say('타이어 수명 '+Math.round(life(c))+'%, 피트를 검토하세요')}
  if(lv>=40){const w=wetTyre(G.plan[c.lap]||0);if(w&&c.tire!=w&&c.rd.wet!=w){c.rd.wet=w;say('곧 비 예보, '+TIRE[w].n+' 준비')}}
  if(!cmpOK(c)&&left<=Math.ceil(LAPS*(.2+lv*.003))&&!c.rd.cmp){c.rd.cmp=1;say('다른 컴파운드로 피트해야 합니다')}
  if(lv>=60){const o=order(),b=o[o.indexOf(c)+1],s=b&&!b.dnf&&!b.ps?secGap(c,b):9;if(s<1&&c.rd.def!=b.code){c.rd.def=b.code;say('뒤 '+b.code+' '+Math.max(0,s).toFixed(1)+'초, 방어 준비')}}}
{const f=step;step=function(dt){const r=f.apply(this,arguments);
  if(R&&!R.done&&R.pl)for(const c of R.pl)if(!c.dnf&&!c.fin&&!c.ps&&c.lap!==c.rl){c.rl=c.lap;radio(c)}return r}}
