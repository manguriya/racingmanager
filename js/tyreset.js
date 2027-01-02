/* ---------- 주말 타이어 배분 · 반납 (Phase 4 ③ · 실제 F1 스포팅 규정 반영 · AI 팀도 같은 규칙) ----------
   지급(주말 시작): 드라이버마다 마른 타이어 13세트(소프트 8 · 미디엄 3 · 하드 2) + 웨트 7세트(인터 5 · 풀 웨트 2)
   - 소프트 1세트는 Q3 전용(예약): 프랙티스·Q1·Q2 에는 쓸 수 없다
   반납: 프랙티스(FP1·FP2·FP3)가 끝날 때마다 마른 타이어 2세트(종류는 팀이 고름, 쓴 세트 우선) → 예선 전에 총 6세트 반납, 7세트 보유
         · 고르지 않으면 자동 선택(AI 도 자동). 다음 세션이 시작될 때 확정, 예선이 시작되면 남은 반납이 모두 확정
         · 우천 유예: FP1·FP2 가 모두 비(젖은 노면)였다면 FP2 후 반납이 1세트로 줄고, 1세트는 FP3 후에 더해 3세트 반납
         · 인터·웨트는 반납 의무 없음
   예선: Q1·Q2·Q3 출전마다 세트 1개 사용(새 세트가 없으면 쓴 세트 → 예선 점수 -TSC.usedQ)
         예선이 끝나면 Q3 진출자는 Q3 전용 소프트 1세트를 반납(쓰든 안 쓰든) → 6세트, Q1·Q2 탈락자는 그대로 보유(새 소프트) → 7세트
   레이스: 시작 타이어와 피트인마다 보유 세트 1개를 씀. 새 세트는 마모 0, 쓴 세트(프랙티스·예선에서 쓴 것)는 TSC.usedW % 에서 시작
           보유 세트가 없는 종류는 고를 수 없고, 예약된 종류가 떨어지면 같은 계열에서 남은 세트가 많은 것으로 자동 교체
   프랙티스 '세팅 개선' 프로그램은 세트를 쓰지 않음
   [S1-7] 쓴 세트 마모 기록: 세트를 처음 쓸 때(프랙티스 주행·예선 랩) 그 세트의 마모 %(프랙티스는 실제 주행 마모 × TSC.carry, 상한 TSC.maxW)를 v.m[종류]=[마모…] 에 남긴다. 쓴 세트를 다시 쓰면 가장 덜 닳은 세트에 마모가 쌓이고,
           반납은 쓴 세트부터이므로 기록도 함께 줄어든다. 레이스는 새 세트가 없을 때 가장 덜 닳은 쓴 세트를 그 마모에서 시작(기록이 없으면 TSC.usedW)
   [S1-7] Q1 세트 재사용: Q2·Q3 에서 내 드라이버가 '재사용'을 켜면 새 세트 대신 쓴 세트(가장 덜 닳은 것)로 어택 → 새 세트를 아끼는 대신 쓴 세트 감점(마모에 비례). AI 는 새 세트 우선
   [S1-7] 세션당 새 세트 제한(TSC.sessNew, 기본 0 = 꺼짐): 양수면 드라이버가 한 세션(FP1·FP2·FP3·Q1·Q2·Q3 각각)에 열 수 있는 새 세트 수를 제한하고, 넘으면 쓴 세트가 있을 때 쓴 세트로 진행
   저장(추가): v.m = {종류:[세트별 마모%]} · v.sn = {세션:연 새 세트 수} — 둘 다 처음 쓸 때 만들어지고 없으면 따라잡음(m 은 부족분을 TSC.usedW 로 채움)
   저장: G.wk.inv[팀][드라이버] = {h:{종류:보유},n:{종류:그중 새것},q3:1=예약 중} · G.wk.tr(확정한 반납 횟수) · trq(예선 정산) · rp(내 선택) · wf(FP 우천)
         처음 쓸 때 만들어짐(진행 중인 옛 주말은 현재 상태에 맞춰 따라잡음) → 세이브 cv7 그대로. 경기 중 남은 세트는 레이스 차량 c.ts (저장하지 않음) */
const TSET={S:8,M:3,H:2,I:5,W:2};
const TS_DRY=['S','M','H'];
const TS_KEEP={S:2,M:2,H:1};              /* 자동 반납 때 이 수 아래로는 되도록 반납하지 않음 */
const TSC={usedQ:1.2,usedW:8,wQ:5,wF:8,carry:.3,maxW:30,sessNew:0};  /* 쓴 세트: 예선 점수 감점(마모 기준 usedW 에서 1.2) · 마모 기록이 없을 때의 시작 마모 % · 예선 랩 1회 기록 마모 · AI 프랙티스 주행 기록 마모 · 프랙티스 주행 마모 중 세트에 남는 비율(경기 랩 수가 적어 프랙티스 1주행이 소프트 한 세트를 거의 다 닳게 하므로 그대로 옮기지 않음) · 기록 마모 상한 · 세션당 새 세트 제한(0=꺼짐) */
const tsUW=w=>Math.min(1.6,Math.max(.5,(typeof w=='number'&&w>0?w:TSC.usedW)/TSC.usedW));   /* 쓴 세트 감점 배율: 덜 닳았으면 줄고 많이 닳았으면 커짐 */
function tsMk(){const h={},n={};for(const k in TSET){h[k]=TSET[k];n[k]=TSET[k]}return{h,n,q3:1}}
function tsInit(){const w=G.wk;if(!w||w.inv)return;
  w.inv=G.teams.map(t=>t.drivers.map(()=>tsMk()));w.tr=0;w.trq=false;w.rp=[[],[]];
  if(w.tu)[0,1].forEach(di=>{const u=w.tu[di]||{},v=w.inv[0][di];for(const k in u)v.n[k]=Math.max(0,v.n[k]-u[k])});/* 옛(세트 소모 방식) 주말 */
  for(let i=0;i<(w.fp||0);i++)tsDoReturn();
  if(w.q&&w.q.seg>=3)tsQualiEnd()}
const tsInv=(ti,di)=>{const w=G.wk;if(!w)return null;if(!w.inv)tsInit();return(w.inv[ti]&&w.inv[ti][di])||null};
const tsResv=(inv,k)=>(k=='S'&&inv.q3&&G.wk.q&&G.wk.q.seg<2)?1:0;   /* Q3 전용 소프트: Q3 전까지 못 씀 */
const tsLeft=(di,k,ti=0)=>{const v=tsInv(ti,di);return v?Math.max(0,v.h[k]-tsResv(v,k)):(TSET[k]||0)};
const tsNew=(v,k)=>Math.max(0,v.n[k]-tsResv(v,k));
/* ---- 세트별 마모 기록(S1-7) ---- */
function tsM(v,k){const m=(v.m||(v.m={}))[k]||(v.m[k]=[]),u=Math.max(0,v.h[k]-v.n[k]);while(m.length<u)m.push(TSC.usedW);if(m.length>u){m.sort((a,b)=>a-b);m.length=u}return m}
const tsSessK=()=>{const w=G.wk;return w&&w.ph=='q'&&w.q?'Q'+w.q.seg:'F'+((w&&w.fp)||0)};
const tsCap=(v,k)=>TSC.sessNew>0&&tsM(v,k).length>0&&((v.sn||{})[tsSessK()]||0)>=TSC.sessNew;   /* 이번 세션 새 세트 제한에 걸렸고 쓴 세트가 있음 */
const tsIsUsed=(ti,di,k)=>{const v=tsInv(ti,di);return!!v&&!!TSET[k]&&(tsNew(v,k)<=0||tsCap(v,k))};
const tsCanReuse=(ti,di,k)=>{const v=tsInv(ti,di);return!!v&&!!TSET[k]&&tsM(v,k).length>0};
function tsUsedWear(ti,di,k){const v=tsInv(ti,di);if(!v||!TSET[k])return TSC.usedW;const m=tsM(v,k);return m.length?Math.max(1,Math.min(...m)):TSC.usedW}
/* add = 이번 사용으로 늘어난 마모 %. 새 세트면 그 마모로 기록을 만들고, 쓴 세트(재사용·새 세트 없음·세션 제한)면 가장 덜 닳은 세트에 더한다 */
function tsUse(ti,di,k,add,reuse){const v=tsInv(ti,di);if(!v||!TSET[k])return true;const m=tsM(v,k),a=Math.max(1,add==null?TSC.wQ:add);
  if(m.length&&(reuse||tsNew(v,k)<=0||tsCap(v,k))){m.sort((x,y)=>x-y);m[0]=Math.min(TSC.maxW,m[0]+a);return false}
  if(tsNew(v,k)>0){v.n[k]--;m.push(Math.min(TSC.maxW,a));const sn=v.sn||(v.sn={}),sk=tsSessK();sn[sk]=(sn[sk]||0)+1;return true}
  return false}
/* 바로 쓸 마른 타이어: 원하는 종류가 남았으면 그것, 아니면 남은 세트가 가장 많은 종류 */
function tsPickDry(ti,di,want){if(tsLeft(di,want,ti)>0)return want;let b=null,bl=0;for(const k of TS_DRY){const l=tsLeft(di,k,ti);if(l>bl){bl=l;b=k}}return b||want}
/* 프랙티스 프로그램이 실제로 쓰는 타이어 (세팅 개선은 null) */
const tsFpTyre=p=>p=='set'?null:(wetTyre(wx0())||(p=='qs'?'S':p));
const tsFpOut=(di,p)=>{const k=tsFpTyre(p);return!!k&&tsLeft(di,k)<=0};
function tsFpFix(){const w=G.wk;if(!w)return;[0,1].forEach(i=>{if(tsFpOut(i,w.fpp[i]))w.fpp[i]='set'})}
/* ---- 반납 ---- */
function tsRetN(si){const w=G.wk,wet=w.wf&&w.wf[0]&&w.wf[1];return si==1&&wet?1:si==2&&wet?3:2}
function tsGive(v,k){if(v.h[k]-tsResv(v,k)<=0)return;v.h[k]--;if(v.n[k]>v.h[k])v.n[k]=v.h[k]}
function tsAuto(v,plan){const h={...v.h};plan.forEach(k=>h[k]--);let b=null,bs=-9;
  for(const k of TS_DRY){const av=h[k]-(k=='S'&&v.q3?1:0);if(av<=0)continue;const sc=(av-TS_KEEP[k])/TSET[k];if(sc>bs){bs=sc;b=k}}return b}
function tsDoReturn(){const w=G.wk;if(!w||!w.inv||w.tr>=3)return;const si=w.tr,due=tsRetN(si);
  G.teams.forEach((t,ti)=>t.drivers.forEach((d,di)=>{const v=w.inv[ti][di],plan=t.me?[...((w.rp&&w.rp[di])||[])].slice(0,due):[];
    while(plan.length<due){const k=tsAuto(v,plan);if(!k)break;plan.push(k)}
    plan.forEach(k=>tsGive(v,k))}));
  w.tr++;w.rp=[[],[]]}
function tsReturnUpTo(n){const w=G.wk;if(!w)return;tsInit();while(w.tr<Math.min(3,n))tsDoReturn()}
function tsQualiEnd(){const w=G.wk;if(!w||!w.inv||w.trq)return;w.trq=true;
  G.teams.forEach((t,ti)=>t.drivers.forEach((d,di)=>{const v=w.inv[ti][di],x=w.q.e.find(e=>e.ti==ti&&e.di==di);
    if(v.q3){v.q3=0;if(x&&x.out==null)tsGive(v,'S')}}))}   /* Q3 진출자는 전용 소프트 반납, 탈락자는 보유 */
const tsRefresh=()=>{(G.wk.ph=='q'?qView:fpView)()};
function tsRetPick(di,k){const w=G.wk,v=tsInv(0,di);if(!v||w.tr>=w.fp)return;const due=tsRetN(w.tr),pl=(w.rp[di]||(w.rp[di]=[]));if(pl.length>=due)return;
  if(v.h[k]-pl.filter(x=>x==k).length-(k=='S'&&v.q3?1:0)<=0)return;pl.push(k);tsRefresh()}
function tsRetClr(di){G.wk.rp[di]=[];tsRefresh()}
function tsRetAuto(di){const w=G.wk,v=tsInv(0,di),due=tsRetN(w.tr),pl=w.rp[di]=[];while(pl.length<due){const k=tsAuto(v,pl);if(!k)break;pl.push(k)}tsRefresh()}
/* ---- 전략 검사 ---- */
function tsNeed(start,stops){const n={};[start,...stops.map(s=>s.t)].forEach(k=>n[k]=(n[k]||0)+1);return n}
function tsOver(di,start,stops){const n=tsNeed(start,stops);return Object.keys(n).filter(k=>n[k]>tsLeft(di,k)).map(k=>({k,need:n[k],left:tsLeft(di,k)}))}
const tsWarn=(di,start,stops)=>{const o=tsOver(di,start,stops),v=tsInv(0,di),n=tsNeed(start,stops),ut=v?Object.keys(n).filter(k=>TSET[k]&&n[k]<=tsLeft(di,k)&&n[k]>tsNew(v,k)).map(k=>TIRE[k].n+' 쓴 세트 '+(n[k]-tsNew(v,k))+'개(시작 마모 약 '+Math.round(tsUsedWear(0,di,k))+'%)'):[];
  return(o.length?' <span style="color:#ff9a4d">⚠ 세트 부족: '+o.map(x=>TIRE[x.k].n+' 필요 '+x.need+' · 보유 '+x.left).join(', ')+'</span>':'')+(ut.length?' <span class="mut">· 새 세트 모자람: '+ut.join(', ')+'</span>':'')};
const tsAllOK=()=>[0,1].every(i=>!tsOver(i,G.pick[i],G.wk.sp[i]||[]).length);
function tsFixAll(){[0,1].forEach(i=>{if(tsOver(i,G.pick[i],G.wk.sp[i]||[]).length)spPreset(i,null)})}
/* ---- 화면 ---- */
function tsPips(di,k,ti=0){const v=tsInv(ti,di);if(!v)return'';let h='';const um=[...tsM(v,k)].sort((a,b)=>a-b);
  for(let j=0;j<TSET[k];j++){const have=j<v.h[k],nw=j<v.n[k],rs=k=='S'&&v.q3&&j==0&&have&&nw;
    h+=`<i title="${have?(rs?'Q3 전용 새 세트':nw?'새 세트':'쓴 세트 · 마모 '+Math.round(um[j-v.n[k]]??TSC.usedW)+'%'):'없음'}" style="display:inline-block;width:9px;height:12px;margin-right:2px;border-radius:2px;background:${have?TIRE[k].c:'#2a3555'};opacity:${have&&!nw?.45:1};${rs?'outline:1px solid #fff;outline-offset:1px;':''}"></i>`}return h}
function tsCardHTML(){const me=ME(),w=G.wk;tsInit();const dry=i=>TS_DRY.reduce((a,k)=>a+tsInv(0,i).h[k],0);
  return`<h3>타이어 세트 <span class="mut" style="font-size:12px">(보유 · 밝은 칸 = 새 세트, 흐린 칸 = 쓴 세트${me.drivers.some((d,i)=>tsInv(0,i).q3)?', 흰 테두리 = Q3 전용 소프트':''})</span></h3><table><tr><th>타이어${me.drivers.map((d,i)=>`<th>#${i+1} ${E(d.name.split(' ')[0])}`).join('')}</tr>${Object.keys(TIRE).map(k=>`<tr><td><img class="tyre" src="${tyreImg(k)}" alt=""> ${TIRE[k].n}${me.drivers.map((d,i)=>`<td>${tsPips(i,k)} <span class="mut">${tsInv(0,i).h[k]}/${TSET[k]}</span>`).join('')}</tr>`).join('')}<tr><td class="mut">마른 타이어 합계${me.drivers.map((d,i)=>`<td><b>${dry(i)}</b>세트`).join('')}</tr></table><details class="mut" style="font-size:12px;margin:4px 0"><summary>타이어 세트 규칙 보기</summary>마른 타이어 13세트(소프트 8·미디엄 3·하드 2)와 인터 5·웨트 2를 받습니다. 프랙티스가 끝날 때마다 마른 타이어 2세트를 반납하고(${w.tr}/3회 확정), 예선이 끝나면 Q3 진출자는 Q3 전용 소프트를 반납해 6세트, 탈락자는 7세트로 레이스를 시작합니다. 예선은 출전마다 세트를 쓰고(Q2·Q3 에서는 '재사용'으로 쓴 세트를 다시 쓸 수 있음), 레이스는 시작 타이어와 피트인마다 1세트가 필요합니다. 새 세트가 없으면 가장 덜 닳은 쓴 세트를 그 마모(칸에 마우스를 올리면 표시)에서 시작합니다. 인터·웨트는 반납하지 않습니다. AI 팀도 같은 규칙입니다.${TSC.sessNew>0?` 이 게임은 세션당 새 세트 ${TSC.sessNew}개 제한 규칙을 씁니다.`:''}</details>`}
function tsRetHTML(){const w=G.wk,me=ME();tsInit();const si=w.tr;
  if(si>=3||si>=w.fp)return`<p class="mut" style="font-size:12px;margin:0 0 8px">${si>=3?'프랙티스 반납 완료 — 예선이 끝나면 Q3 진출 여부에 따라 전용 소프트가 정산됩니다.':'다음 반납: FP'+(si+1)+' 종료 후 마른 타이어 '+tsRetN(si)+'세트'+(si==2&&tsRetN(2)==3?' (우천 유예분 포함)':'')+' (종류를 고르거나 자동)'}</p>`;
  const due=tsRetN(si),wetNote=(si==1&&due==1)?' · 우천 유예: FP1·FP2 가 젖어 1세트만 반납, 1세트는 FP3 후':'';
  return`<h3>FP${si+1} 종료 — 반납할 타이어 ${due}세트 <span class="mut" style="font-size:12px">(다음 세션 시작 때 확정 · 고르지 않으면 자동${wetNote})</span></h3>${me.drivers.map((d,i)=>{const v=tsInv(0,i),pl=w.rp[i]||[];
    return`<div class="cp"><b>#${i+1} ${E(d.name.split(' ')[0])}</b> ${TS_DRY.map(k=>{const left=v.h[k]-pl.filter(x=>x==k).length-(k=='S'&&v.q3?1:0);return`<button ${pl.length>=due||left<=0?'disabled':''} onclick="tsRetPick(${i},'${k}')">${TIRE[k].n} 반납 <span class="mut">(${Math.max(0,left)})</span></button>`}).join('')}<button onclick="tsRetAuto(${i})">자동</button><button onclick="tsRetClr(${i})">초기화</button> <span class="mut">선택 ${pl.length}/${due}${pl.length?': '+pl.map(k=>TIRE[k].n).join(', '):''}</span></div>`}).join('')}`}
/* ---- 세션 종료 반납 창: 끝난 프랙티스의 반납을 확정해야 다음으로 넘어간다 ---- */
let TSNEXT=null;/* 반납 뒤에 이어서 갈 화면 */
const tsDue=()=>{const w=G.wk;return!!(w&&w.inv&&w.tr<Math.min(3,w.fp))};
const tsRetFull=i=>{const w=G.wk,pl=w.rp[i]||[];return pl.length>=tsRetN(w.tr)||!tsAuto(tsInv(0,i),pl)};
function tsRetOK(){if(!tsDue()||![0,1].every(tsRetFull))return;tsDoReturn();save();
  if(!tsDue()&&TSNEXT){const k=TSNEXT;TSNEXT=null;wkGo(k)}else fpView()}
function tsPopup(){if(!tsDue())return;const w=G.wk,me=ME(),si=w.tr,due=tsRetN(si),ok=[0,1].every(tsRetFull);
  const body=me.drivers.map((d,i)=>{const v=tsInv(0,i),pl=w.rp[i]||[],full=tsRetFull(i);
    return`<div class="tsm-drv${full?' done':''}"><p><b>#${i+1} ${E(d.name)}</b><span>${full?'✔ ':''}선택 ${pl.length}/${due}</span></p><div class="tsm-ty">${TS_DRY.map(k=>{const left=v.h[k]-pl.filter(x=>x==k).length-(k=='S'&&v.q3?1:0),sel=pl.filter(x=>x==k).length;
      return`<button ${pl.length>=due||left<=0?'disabled':''} onclick="tsRetPick(${i},'${k}')"><img src="${tyreImg(k)}" alt=""><b>${TIRE[k].n}</b><small>남음 ${Math.max(0,left)}${sel?' · 반납 '+sel:''}</small></button>`}).join('')}</div><div class="tsm-sub"><button onclick="tsRetAuto(${i})">추천대로 채우기</button><button onclick="tsRetClr(${i})">다시 고르기</button></div></div>`}).join('');
  $('#app').insertAdjacentHTML('beforeend',`<div class="tsm" role="dialog" aria-modal="true" aria-label="타이어 반납"><div class="tsm-box"><h2>FP${si+1} 종료 · 타이어 반납</h2><p class="mut">드라이버마다 마른 타이어 <b>${due}세트</b>를 골라 반납해야 다음으로 넘어갑니다. 같은 종류는 쓴 세트부터 반납됩니다.</p>${body}<button class="big" ${ok?'':'disabled'} onclick="tsRetOK()">${ok?'반납하고 계속 →':'두 드라이버 모두 선택해 주세요'}</button></div></div>`)}
/* ---- 경기 중 ---- */
function tsRaceInit(c){if(!G.wk||!G.wk.inv&&!G.wk.q)return c;const ti=G.teams.indexOf(c.team),v=ti>=0?tsInv(ti,c.di):null;if(!v)return c;
  c.ts={};for(const k in TSET)c.ts[k]={h:v.h[k],n:v.n[k],m:[...tsM(v,k)].sort((a,b)=>a-b)};c.tire=tsAvail(c,c.tire);c.wear=tsTake(c);return c}
const tsHas=(c,k)=>!c.ts||!c.ts[k]||c.ts[k].h>0;
function tsAvail(c,want){if(tsHas(c,want))return want;const pool=(want=='I'||want=='W')?['I','W']:TS_DRY;let b=null,bl=0;for(const k of pool){if(c.ts[k].h>bl){bl=c.ts[k].h;b=k}}return b||want}
function tsPitTyre(c){const w=c.nt,k=tsAvail(c,w);if(k!=w&&c.pl&&typeof pwLog=='function')pwLog('피트 월 → '+c.code,TIRE[w].n+' 세트가 없어 '+TIRE[k].n+'로 바꿉니다.');return k}
/* 세트 1개를 꺼내 장착 → 시작 마모(새 세트 0, 쓴 세트 TSC.usedW) */
function tsTake(c){const s=c.ts&&c.ts[c.tire];if(!s)return 0;let wear=0;if(s.h<=0)return TSC.usedW;if(s.n>0)s.n--;else wear=(s.m&&s.m.length)?s.m.shift():TSC.usedW;s.h--;if(s.n>s.h)s.n=s.h;return wear}
const tsRaceTx=c=>c.ts?(Object.keys(TIRE).filter(k=>c.ts[k].h>0).map(k=>k+c.ts[k].h).join(' ')||'없음'):'-';
