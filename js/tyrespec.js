/* ---------- 타이어 컴파운드 C1~C6 · 시즌별 내구도 ----------
   C1(가장 단단)~C6(가장 무름) 중 연속 3종을 서킷마다 골라 하드·미디움·소프트로 쓴다. TIRE.S/M/H 를 지정 3종 값으로 바꿔 끼움(모든 팀 동일).
   내구도는 팀 차량 평균 성능(t.car)으로만 정해짐(무작위 없음).
   · 하중: 지금 평균이 높을수록 빨리 닳음  · 보강: 공급사는 시즌 중반 평균에 맞춰 다음 시즌 구조를 설계
   · 마모 배율 = 하중(지금 평균) / 보강(설계 평균). 조정값: TSPV
   시즌 1 = C1~C5, 시즌 2부터 C6 추가. 세이브(선택 필드): G.tyre · G.tyreNext = {s,max,avg} */
const TSPC={1:{w:2.5,opt:[37,52]},2:{w:3.4,opt:[34,49]},3:{w:4.6,opt:[31,46]},4:{w:6.2,opt:[28,42]},5:{w:8.4,opt:[25,38]},6:{w:11.2,opt:[22,34]}};
const TSPV={grip:.001,ref:56,k:.01,lo:.85,hi:1.18};
/* 가장 무른 컴파운드 번호(2026 지정 기준). 표에 없는 서킷은 트랙 마모 계수로 정함 */
const TSP_NOM={'albert-park':5,shanghai:4,suzuka:3,miami:5,montreal:5,monaco:5,'barcelona-catalunya':4,'red-bull-ring':5,silverstone:3,'spa-francorchamps':4,hungaroring:5,zandvoort:4,monza:5,madrid:4,baku:5,bahrain:4,singapore:5,austin:4,'mexico-city':5,interlagos:5,'las-vegas':5,lusail:3,'yas-marina':5,jeddah:5,imola:5};
const TSP_C6=['imola','monaco','montreal','baku'];   /* C6 가 있는 시즌에 C4·C5·C6 */
const TSP_BASE={S:{g:TIRE.S.g},M:{g:TIRE.M.g},H:{g:TIRE.H.g},I:{w:TIRE.I.w},W:{w:TIRE.W.w}};
const tspAvg=()=>typeof G!='undefined'&&G&&G.teams?G.teams.reduce((a,t)=>a+t.car,0)/G.teams.length:TSPV.ref;
const tspSpec=()=>(typeof G!='undefined'&&G&&G.tyre)||{s:1,max:5,avg:TSPV.ref};
const tspGen=s=>({s,max:6,avg:+tspAvg().toFixed(1)});
const tspF=v=>1+TSPV.k*((v??TSPV.ref)-TSPV.ref);   /* 하중·보강 계수 */
const tspNet=(sp=tspSpec())=>Math.max(TSPV.lo,Math.min(TSPV.hi,tspF(tspAvg())/tspF(sp.avg)));
const tspWear=(c,sp=tspSpec())=>TSPC[c].w*tspNet(sp);
/* 지정 3종 [하드, 미디움, 소프트] */
function tspNom(id,sp=tspSpec()){let c=TSP_NOM[id];
  if(!c){let w=1;try{w=trackWear(trk(id)).w}catch(e){}c=w>=1.12?3:w>=.98?4:5}
  if(sp.max>=6&&TSP_C6.includes(id))c=6;
  return[c-2,c-1,c]}
function tspApply(){if(typeof G=='undefined'||!G||!G.cal)return;const T=TK();if(!T)return;
  const sp=tspSpec(),n=tspNom(T.id,sp);
  const mid=tspWear(n[1],sp)*TYW.mid;
  ['H','M','S'].forEach((r,i)=>{TIRE[r].w=mid*TYW[r];TIRE[r].opt=TSPC[n[i]].opt;TIRE[r].g=+(TSP_BASE[r].g+(n[2]-5)*TSPV.grip).toFixed(3)});
  TIRE.I.w=TSP_BASE.I.w*tspNet(sp);TIRE.W.w=TSP_BASE.W.w*tspNet(sp)}
{const f=prep;prep=function(){tspApply();return f.apply(this,arguments)}}
{const f=startRace;startRace=function(){tspApply();return f.apply(this,arguments)}}

/* ---- 표시 ---- */
const tspLife=(c,sp)=>Math.round(TSPC[c].w/tspWear(c,sp)*100);   /* 수명 지수: 기본 = 100 */
const tspLabel=id=>tspNom(id).map(c=>'C'+c).join('·');
function tspCardHTML(){tspApply();const sp=tspSpec(),n=tspNom(TK().id,sp),m=ME();
  return`<div class="tsp"><p><b>이번 서킷 지정 컴파운드</b> <span class="mut">C1~C${sp.max} 중 3종</span></p><table class="rt"><tr><th>구분<th>컴파운드<th title="100 = 설계대로. 차가 설계 기준보다 빨라지면 내려감">수명 지수<th title="1번 드라이버 · 노면 34℃ 예상">랩당 마모<th>적정 온도</tr>${['H','M','S'].map((r,i)=>`<tr><td><span class="dot" style="background:${TIRE[r].c}"></span>${TIRE[r].n}<td><b>C${n[i]}</b><td>${tspLife(n[i],sp)}<td>${wpl(m.drivers[0],m,r,0,34).toFixed(1)}%<td>${TIRE[r].opt.join('~')}°</tr>`).join('')}</table></div>`}
{const f=tsCardHTML;tsCardHTML=function(){return tspCardHTML()+f.apply(this,arguments)}}
const tspSeasonLine=()=>{const sp=tspSpec(),N=G.tyreNext&&G.tyreNext.s===G.season+1?G.tyreNext:null;
  return`<p><b>타이어 사양</b> C1~C${sp.max} · 설계 기준 성능 ${Math.round(sp.avg??TSPV.ref)} · 현재 팀 평균 ${Math.round(tspAvg())} · 수명 지수 ${Math.round(100/tspNet(sp))}${N?` <span class="mut">· 다음 시즌 예고: C1~C${N.max}, 설계 기준 ${Math.round(N.avg)}</span>`:''}</p>`};
/* 소식 기사: d={k:'tyre',next,spec,prev} */
function tspNewsHTML(d){const sp=d.spec,pv=d.prev,a=pv.avg??TSPV.ref,b=sp.avg??TSPV.ref,x=Math.round((tspF(b)/tspF(a)-1)*100);
  return nrP(`${d.next?'타이어 공급사가 다음 시즌 사양을 예고했습니다.':'타이어 공급사의 새 사양이 적용됩니다.'} 팀 차량 평균 성능 <b>${Math.round(b)}</b>에 맞춰 설계하며, 구조 강도는 지난 사양보다 <b>${x>0?'+':''}${x}%</b>입니다.`,
    `슬릭은 C1~C${sp.max} 이며 서킷마다 연속한 3종을 씁니다. 차량이 설계 기준보다 빠르면 더 빨리 닳고, 느리면 더 오래 갑니다.`)}
function tspPost(next,spec,prev){regPost(`🛞 시즌 ${spec.s} 타이어 사양 ${next?'예고':'적용'} — C1~C${spec.max}`,{k:'tyre',next,spec,prev})}
{const f=regNotices;regNotices=function(){f.apply(this,arguments);if(!G||!G.teams||!ME())return;
  if(G.race>=Math.floor(RACES/2)&&!(G.tyreNext&&G.tyreNext.s===G.season+1&&G.tyreNext.avg!=null)){G.tyreNext=tspGen(G.season+1);tspPost(true,G.tyreNext,{...tspSpec()});save()}}}
/* 새 시즌: 예고한 사양 적용. 예고가 없었으면 지난 사양 유지 */
{const f=nextSeason;nextSeason=function(){const nx=G.tyreNext,prev={...tspSpec()};const r=f.apply(this,arguments);
  const told=nx&&nx.s===G.season;G.tyre=told?nx:{...prev,s:G.season};delete G.tyreNext;tspApply();if(told)tspPost(false,G.tyre,prev);save();return r}}
