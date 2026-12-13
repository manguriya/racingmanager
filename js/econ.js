/* ---------- 경제: 중계권료 · 시즌 상금 (Phase 1 ①) ----------
   경제 숫자는 이 ECON 한 곳에서 조정한다. (스폰서·팬 수입·지출은 다음 단계에서 이리로 옮긴다)
   정산(settle)이 'settle:income' 사건을 알리면 여기서 수입 항목을 넣는다. 세이브 형식 변화 없음.
   - 중계권료: 경기마다 지급. 기본액 + 지난 시즌 컨스트럭터 순위 가중치. 첫 시즌은 가운데 값.
   - 득점 보너스: 이번 경기 내 팀 득점 1점당.
   - 시즌 상금: 마지막 경기 정산 때 이번 시즌 컨스트럭터 순위로 한 번에 지급. 1위가 꼴찌의 ratio 배.
     경기 수가 ref(10)와 다르면 경기 수에 비례해 늘고 준다. */
const ECON={
 tv:{base:18,rank:12},        /* 중계권료 = base + rank × (팀 수 − 순위) / (팀 수 − 1)  → 8팀 기준 18~30 (⑤에서 12→18: 초반 안전판) */
 perf:3,                      /* 득점 보너스: 1점당 */
 prize:{top:130,ratio:4.5,ref:10},  /* 시즌 상금: 1위 130, 꼴찌 약 29 (10경기 기준) */
 /* Phase 1 ⑤ : 흩어져 있던 경제 숫자를 이리로 모으고 tools/econ-sim.js 로 조정. 스폰서 숫자는 sponsor.js 의 SPC (knee·slope·bonus 등) */
 cost:{mech:.1,eng:.15,pu:.05,ch:.05,ana:.05,re:.025,sc:.05,crew:.2,car:.25,ops:0,opsTier:18,opsFrom:4},  /* 경기당 지출: 스태프(정비·R&D)·피트 크루·차량 정비는 능력치 × 계수, 구단 운영비 = ops + opsTier × (명성 등급 − opsFrom, 0 미만은 0) */
 fan:{base:3,tier:2.6},      /* 경기당 팬 수입 = base + 명성 등급 × tier */
 merch:{tier:1,tp:.6},       /* 굿즈 = 명성 등급 × tier + 득점 × tp */
 prem:30,                    /* 최고 등급 스폰서 지원금 프리미엄(%) — 등급별로 비례 */
 debt:.1,                    /* 적자일 때 경기마다 붙는 이자율 */
 raise:1.2                   /* 계약이 끝났는데 재계약하지 않으면 시즌마다 오르는 급여 배수 */
};
const econN=()=>G.teams.length;
/* 지난 시즌 내 팀 최종 순위 (없으면 null = 첫 시즌) */
function econPrevPos(){const s=G.db&&G.db.seasons&&G.db.seasons.find(x=>x.s==G.season-1);return s&&s.my?s.my.pos:null}
/* 이번 시즌 내 팀 컨스트럭터 순위 (동점이면 지금 표 순서) */
const econPos=()=>[...G.teams].sort((a,b)=>b.pts-a.pts).indexOf(ME())+1;
function tvPay(pos,n){n=n||econN();const r=pos==null?.5:(n-pos)/Math.max(1,n-1);return Math.round(ECON.tv.base+ECON.tv.rank*r)}
function prizeOf(pos,n,races){n=n||econN();races=races||RACES;const P=ECON.prize,f=(pos-1)/Math.max(1,n-1);
 return Math.round(P.top*(1-f*(1-1/P.ratio))*races/P.ref)}
const prizeTable=()=>Array.from({length:econN()},(_,i)=>prizeOf(i+1));

EV.on('settle:income',function econIncome(d){const pp=econPrevPos();
 d.add('중계권료 ('+(pp?'지난 시즌 '+pp+'위 기준':'첫 시즌 기본')+')',tvPay(pp),'tv');
 if(d.tp)d.add('득점 보너스 ('+d.tp+'점 × '+ECON.perf+')',d.tp*ECON.perf,'perf');
 if(d.last){const p=econPos();d.add('🏆 시즌 상금 (컨스트럭터 '+p+'위)',prizeOf(p),'prize')}},100,'중계권료·득점 보너스·시즌 상금');

/* 스폰서·재정 > 수입·지출 화면에 '중계권료 · 시즌 상금' 카드 */
function econCard(){const a=$('#app');if(!a||NS.tab!='spon'||NS.sub!='fin')return;
 const pp=econPrevPos(),n=econN(),pos=econPos(),end=G.race>=RACES,T=prizeTable();
 const cells=T.map((v,i)=>`<td style="text-align:center${i+1==pos?';background:#2a3350;font-weight:700':''}">${v}</td>`).join('');
 const cs=a.querySelectorAll('.card'),at=cs[cs.length-1];/* 수입·지출 내역 카드 바로 앞에 */
 (at||a).insertAdjacentHTML(at?'beforebegin':'beforeend',`<div class="card"><h3>중계권료 · 시즌 상금</h3>
 <p>경기당 중계권료 <b>${tvPay(pp)}</b> <span class="mut">(${pp?'지난 시즌 '+pp+'위 기준 · 1위 '+tvPay(1)+' ~ 최하위 '+tvPay(n):'첫 시즌은 가운데 값 · 다음 시즌부터 이번 시즌 순위로 '+tvPay(n)+'~'+tvPay(1)})</span> · 득점 보너스 1점당 <b>${ECON.perf}</b></p>
 <p>시즌 상금은 마지막 경기 정산 때 컨스트럭터 순위로 한 번에 지급돼요 (${RACES}경기 시즌 기준). ${end?'이번 시즌은 지급이 끝났어요.':`지금 <b>${pos}위</b> → 예상 <b>${T[pos-1]}</b>`}</p>
 <div style="overflow:auto"><table class="rt rt2"><tr>${T.map((_,i)=>`<th style="text-align:center">${i+1}위</th>`).join('')}</tr><tr>${cells}</tr></table></div></div>`)}
{const _v=viewSpon;viewSpon=function(sub){_v.apply(this,arguments);try{econCard()}catch(e){console.error(e)}}}
