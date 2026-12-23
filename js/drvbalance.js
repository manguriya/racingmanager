/* ---------- 차량 대 드라이버 균형 ----------
   빠르기는 차가 정하고, 드라이버는 그 차를 얼마나 끌어내는지를 정한다.
   속도에 직접 쓰는 능력(페이스·코너·제동·타이어 온도)만 mid 쪽으로 압축. 추월·방어·침착함·타이어 관리 등 레이스 운영 능력은 그대로.
   월드클래스는 가끔 '인생 경기'로 차 이상의 속도를 낸다. 시즌·라운드·이름으로 정해져 예선과 결승이 같고, 다시 불러도 바뀌지 않는다(저장 불필요). */
const DRB={mid:65,k:.25,wet:.25,elite:85,base:.08,per:.012,max:.22,rare:.01,boost:4};
const drvRating=d=>(d.pace??70)*.5+(d.cor??d.pace??70)*.2+(d.brk??d.pace??70)*.15+(d.tm??70)*.15;
const zoneP=d=>{const r=drvRating(d);return r>=DRB.elite?Math.min(DRB.max,DRB.base+(r-DRB.elite)*DRB.per):DRB.rare};
function inZone(d){if(!G||!d||!d.name)return false;let h=2166136261;for(const ch of`${G.season}/${G.race}/${d.name}`)h=Math.imul(h^ch.charCodeAt(0),16777619);
  h=Math.imul(h^(h>>>15),2246822507);h^=h>>>13;return(h>>>0)/4294967296<zoneP(d)}
/* 주행 계산에 쓰는 능력치. 비가 올수록 드라이버 차이가 커진다 */
function drvSpd(d,key,rain,zone=true){const v=d[key]??d.pace??70,k=DRB.k+DRB.wet*Math.min(1,rain||0);
  return DRB.mid+(v-DRB.mid)*k+(zone&&inZone(d)?DRB.boost:0)+(typeof homeBonus=='function'?homeBonus(d):0)}
/* 결과 화면 직후 소식함에 '인생 경기'를 남긴다 (6위 안) */
let zoneLog=[];
EV.on('race:result',function zbSeen(){zoneLog=((R&&R.fin)||[]).map((c,i)=>({c,p:i+1})).filter(x=>x.p<=6&&inZone(x.c.drv)).map(x=>[x.c.drv.name,x.p,!!x.c.pl,TK().n])},210,'균형: 인생 경기 기록');
EV.on('race:settle',function zbNews(){zoneLog.forEach(([n,p,me,tr])=>tlNews(`🔥 ${tr} — ${n}, 차의 한계를 넘은 주행으로 P${p}`,me,'race'));zoneLog=[]},220,'균형: 인생 경기 소식');
