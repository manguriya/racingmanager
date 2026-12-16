/* ---------- 주말 타이어 세트 제한 (Phase 4 ③ · 내 팀만) ----------
   드라이버 1명이 한 주말에 쓸 수 있는 새 타이어 세트 수는 TSET 으로 정해져 있다.
   - 소모: 프랙티스 '예선 시뮬'·타이어 테스트 1회 = 그 타이어 1세트 / 예선 Q1·Q2·Q3 출전 1회 = 1세트 (우천이면 인터·웨트)
           '세팅 개선' 프로그램은 쓰던 타이어로 달려 세트를 쓰지 않음
   - 레이스: 시작 타이어 1세트 + 피트인마다 1세트. 남은 세트보다 많이 쓰는 전략은 시작 불가(자동 보정 버튼)
   - 경기 중 다음 타이어를 세트가 없는 종류로 고르면 거절, 이미 예약된 종류가 떨어졌으면 남은 세트가 가장 많은 같은 계열로 교체
   - AI 팀은 제한 없음(기존과 동일)
   저장: G.wk.tu = [{S:n,…},{…}] (드라이버별 사용 수). 처음 쓸 때 만들어지고, 없으면 0 → 세이브 cv7 그대로.
   경기 중 남은 세트는 레이스 차량 c.ts (저장하지 않음) */
const TSET={S:4,M:4,H:3,I:4,W:2};
const TS_DRY=['S','M','H'];
const tsUsed=(di,k)=>{const u=G.wk&&G.wk.tu&&G.wk.tu[di];return(u&&u[k])||0};
const tsLeft=(di,k)=>Math.max(0,(TSET[k]||0)-tsUsed(di,k));
function tsUse(di,k){const w=G.wk;if(!w||!TSET[k])return;if(!w.tu)w.tu=[{},{}];const u=w.tu[di]||(w.tu[di]={});u[k]=(u[k]||0)+1}
/* 바로 쓸 마른 타이어: 원하는 종류가 남았으면 그것, 아니면 남은 세트가 가장 많은 종류 */
function tsPickDry(di,want){if(tsLeft(di,want)>0)return want;let b=null,bl=0;for(const k of TS_DRY){const l=tsLeft(di,k);if(l>bl){bl=l;b=k}}return b||want}
/* 프랙티스 프로그램이 실제로 쓰는 타이어 (세팅 개선은 null) */
const tsFpTyre=p=>p=='set'?null:(wetTyre(wx0())||(p=='qs'?'S':p));
const tsFpOut=(di,p)=>{const k=tsFpTyre(p);return!!k&&tsLeft(di,k)<=0};
function tsFpFix(){const w=G.wk;if(!w)return;[0,1].forEach(i=>{if(tsFpOut(i,w.fpp[i]))w.fpp[i]='set'})}
/* 전략 검사 */
function tsNeed(start,stops){const n={};[start,...stops.map(s=>s.t)].forEach(k=>n[k]=(n[k]||0)+1);return n}
function tsOver(di,start,stops){const n=tsNeed(start,stops);return Object.keys(n).filter(k=>n[k]>tsLeft(di,k)).map(k=>({k,need:n[k],left:tsLeft(di,k)}))}
const tsWarn=(di,start,stops)=>{const o=tsOver(di,start,stops);return o.length?' <span style="color:#ff9a4d">⚠ 세트 부족: '+o.map(x=>TIRE[x.k].n+' 필요 '+x.need+' · 남음 '+x.left).join(', ')+'</span>':''};
const tsAllOK=()=>[0,1].every(i=>!tsOver(i,G.pick[i],G.wk.sp[i]||[]).length);
function tsFixAll(){[0,1].forEach(i=>{if(tsOver(i,G.pick[i],G.wk.sp[i]||[]).length)spPreset(i,null)})}
/* 화면: 타이어 종류 × 드라이버 칸 표시 */
function tsPips(di,k){let h='';for(let j=0;j<TSET[k];j++)h+=`<i style="display:inline-block;width:9px;height:12px;margin-right:2px;border-radius:2px;background:${j<tsLeft(di,k)?TIRE[k].c:'#2a3555'}"></i>`;return h}
function tsCardHTML(){const me=ME();return`<h3>타이어 세트 <span class="mut" style="font-size:12px">(남은 새 세트 · 주말 배정 ${Object.keys(TSET).map(k=>k+TSET[k]).join(' ')})</span></h3><table><tr><th>타이어${me.drivers.map((d,i)=>`<th>#${i+1} ${E(d.name.split(' ')[0])}`).join('')}</tr>${Object.keys(TIRE).map(k=>`<tr><td><img class="tyre" src="${tyreImg(k)}" alt=""> ${TIRE[k].n}${me.drivers.map((d,i)=>`<td>${tsPips(i,k)} <span class="mut">${tsLeft(i,k)}/${TSET[k]}</span>`).join('')}</tr>`).join('')}</table><p class="mut" style="font-size:12px;margin:4px 0 8px">예선은 출전할 때마다, 프랙티스는 예선 시뮬·타이어 테스트를 할 때마다 새 세트를 씁니다. 레이스는 시작 타이어와 피트인마다 1세트가 필요해서, 앞에서 쓴 만큼 레이스 전략이 제한됩니다.</p>`}
/* 경기 중 */
function tsRace(di){const o={};for(const k in TSET)o[k]=tsLeft(di,k);const s=G.pick&&G.pick[di];if(s&&o[s]>0)o[s]--;return o}
function tsAvail(c,want){if(!c.ts||c.ts[want]>0)return want;const pool=(want=='I'||want=='W')?['I','W']:TS_DRY;let b=null,bl=0;for(const k of pool){if(c.ts[k]>bl){bl=c.ts[k];b=k}}return b||want}
function tsPitTyre(c){const w=c.nt,k=tsAvail(c,w);if(k!=w&&typeof pwLog=='function')pwLog('피트 월 → '+c.code,TIRE[w].n+' 세트가 없어 '+TIRE[k].n+'로 바꿉니다.');return k}
function tsRaceUse(c){if(c.ts&&c.ts[c.tire]>0)c.ts[c.tire]--}
const tsRaceTx=c=>c.ts?(Object.keys(TIRE).filter(k=>c.ts[k]>0).map(k=>k+c.ts[k]).join(' ')||'없음'):'-';
