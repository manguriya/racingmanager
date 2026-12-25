/* ---------- 스폰서 3단계 계약 (Phase 1 ②) : 계약금 · 경기 보너스 · 시즌 보너스 ----------
   계약 {i, miss, d(난이도 0~2), fee(받은 계약금), from(계약한 경기), b(갱신 우대 배수), g(시즌 목표 순위)}
   G.spH[i] = {s:시즌, r:'ok'|'fail'|'quit'} */
const SPC={fee:1.5,base:.8,season:1.5,loyal:1.1,mult:[.8,1,1.35],name:['안전','표준','도전'],rank:[1,0,-2],
 knee:40,slope:.25,bonus:.6,cut:4,title:1.25};/* 큰 스폰서 금액 압축: 금액이 knee 를 넘으면 넘는 부분은 slope 배만 반영 (knee 9999 = 끔). bonus = 경기 보너스 전체 배수 *//* Phase 1 ⑤ 밸런스 조정값 */
const spV=v=>v<=SPC.knee?v:Math.round(SPC.knee+(v-SPC.knee)*SPC.slope);
/* 경기 목표 [이름, 달성, 근접] — 근접(아깝게 미달)이면 보너스는 없지만 미달 누적도 늘지 않음 (2026-12-11 목표 완화) */
const SPG=[
 [['두 대 모두 완주',x=>x.f.length==2,x=>x.f.length>=1],['한 대 이상 10위 이내',x=>x.best<=10,x=>x.best<=12],['예선 10위 이내 (Q3)',x=>x.q<=10,x=>x.q<=12]],
 [['한 대 이상 6위 이내',x=>x.best<=6,x=>x.best<=8],['두 대 완주 + 득점',x=>x.f.length==2&&x.tp>0,x=>x.f.length==2||x.tp>0],['예선 6위 이내',x=>x.q<=6,x=>x.q<=8]],
 [['포디움 (3위 이내)',x=>x.best<=3,x=>x.best<=5],['두 대 모두 10위 이내',x=>x.f.filter(p=>p<=10).length==2,x=>x.best<=10],['예선 3위 이내',x=>x.q<=3,x=>x.q<=5]]];
const spGoal=(i,d)=>SPG[d][(i+G.season*2+G.race)%3];
const spTarget=(i,d,n)=>Math.max(1,Math.min(n,Math.round(n*(1-SPT[i]/20))+SPC.rank[d]));
function spFill(c,g){g=g||G;c.d??=1;c.fee??=0;c.from??=0;c.b??=1;c.g??=spTarget(c.i,c.d,g.teams.length);return c}
const spBase=c=>Math.round(spV(SP[c.i][1])*SPC.base*c.b*(c.t?ttMult(c):1));
const spBonus=c=>Math.round(spV(SP[c.i][4])*SPC.mult[c.d]*SPC.bonus*c.b);
const spSeason=c=>Math.round(spV(SP[c.i][1])*SPC.season*SPC.mult[c.d]*c.b*(RACES-c.from)/10);
const spFee=(i,d,b)=>Math.round(spV(SP[i][1])*SPC.fee*SPC.mult[d]*b*dfSpon()*(typeof bdSpon=='function'?bdSpon():1)*Math.max(0,RACES-G.race)/10);/* 10경기 = 1.0, 경기 수에 비례 */
const spRefund=c=>Math.round(c.fee*Math.max(0,RACES-G.race)/Math.max(1,RACES-c.from));
const spLoyal=i=>{const h=(G.spH||{})[i];return h&&h.s==G.season-1&&h.r=='ok'?SPC.loyal:1};
function spRefused(i){const h=(G.spH||{})[i];if(!h)return'';if(h.s==G.season)return h.r=='cut'?'올 시즌 해지됨 ('+SPC.cut+'연속 미달)':'올 시즌 재계약 불가';return h.s==G.season-1&&h.r=='fail'?'지난 시즌 목표 미달로 거절':''}
const spMark=(i,r)=>{(G.spH||={})[i]={s:G.season,r}};
function spSettle(it,last){let pay=0;
 const x={f:R.pl.map(c=>R.fin.indexOf(c)+1).filter(p=>p>0),q:Math.min(...R.pl.map(c=>R.cars.indexOf(c)+1)),tp:R.pl.reduce((a,c)=>a+(PTS[R.fin.indexOf(c)]||0),0)};
 x.best=Math.min(99,...x.f);
 G.sp=G.sp.filter(c=>{spFill(c);const n=SP[c.i][0],gl=spGoal(c.i,c.d),ok=gl[1](x),base=spBase(c);pay+=base;it.push([n+' 지원금',base]);pay+=spTtRace(c,x,it,last)+spPtPay(c,it,x,last);
  const near=!ok&&gl[2]&&gl[2](x);if(ok)it.push([n+' 경기 보너스 ('+gl[0]+')',spBonus(c)]);else if(near)it.push([n+' 목표 근접 (미달 누적 '+c.miss+'/'+SPC.cut+' 유지)',0]);c.miss=ok?0:near?c.miss:c.miss+1;
  if(c.miss>=SPC.cut){it.push([n+' 계약 해지('+SPC.cut+'연속 미달)',0]);spMark(c.i,'cut');return false}
  if(last){const p=econPos(),win=p<=c.g;if(win)it.push([n+' 시즌 보너스 (컨스트럭터 '+p+'위)',spSeason(c)]);spMark(c.i,win?'ok':'fail')}
  return true});
 return pay}
function sign(i){const m=ME(),k=G.sp.findIndex(c=>c.i==i);
 if(k>=0){const c=G.sp[k],cost=spV(SP[i][1])+spRefund(c);if(G.race>=RACES||m.money<cost||!confirm('위약금 '+spV(SP[i][1])+' + 계약금 반환 '+spRefund(c)+' = '+cost+'💰을 내고 해지할까요?'))return;m.money-=cost;G.sp.splice(k,1);spMark(i,'quit')}
 else{if(G.race>=RACES||spRefused(i)||G.sp.length>=slots()||m.car<SP[i][5]||repTier(m.rep||0)<SPT[i])return;
  const d=window.spD??1,b=spLoyal(i),fee=spFee(i,d,b);m.money+=fee;G.sp.push({i,miss:0,d,fee,from:G.race,b,g:spTarget(i,d,G.teams.length)})}
 tiFix();save();viewSpon('ct')}
/* UI-5 스폰서 시장 (2026-12-15~16): 표 → 스폰서 카드. 계약 규칙·금액·sign() 은 그대로, 화면만 바뀜
   색: 스폰서마다 카드 색(SPCOL, 번호 순환) · 난이도 색(DCOL 안전 초록·표준 파랑·도전 보라) · 금액 막대(그 난이도에서 가장 큰 스폰서 대비) · 확정(계약금·지원금) / 조건부(보너스) 구분 */
const SPCOL=['#e8a33d','#3db5d8','#e0566b','#7bc96f','#9a7cf0','#f08a4b','#4fc3a1','#d86fb0','#5c8df0','#c9b037',
 '#c98a5e','#e8d25a','#ff6f91','#3fa7a0','#c36bf0','#9bd13c','#6fd3f5','#f2a1c0','#7f8cff','#d9d9e3','#ff9f68','#b388ff'],DCOL=['#3fbf8f','#4f9cf5','#b57bf0'];
function spView(){const m=ME(),k=repTier(m.rep||0),sl=REP_SL[k],nx=repNext(m.rep||0),D=window.spD??1,end=G.race>=RACES,left=Math.max(0,RACES-G.race);
 const val=i=>{const c=G.sp.find(c=>c.i==i);if(c)spFill(c);const v=c||{i,d:D,b:spLoyal(i),from:G.race,g:spTarget(i,D,G.teams.length)};return{c,v,fee:c?c.fee:spFee(i,D,v.b),base:spBase(v),bonus:spBonus(v),season:spSeason(v)}};
 const all=SP.map((_,i)=>val(i)),mx=f=>Math.max(1,...all.map(x=>x[f]));const MX={fee:mx('fee'),base:mx('base'),bonus:mx('bonus'),season:mx('season')};
 const heat=r=>r>=.85?3:r>=.6?2:r>=.35?1:0;
 const tile=(a,b,sub,f,x,kind)=>{const r=x[f]/MX[f];return`<div class="spt ${kind} h${heat(r)}"><span class="mut">${a}<em>${kind=='g'?'확정':'조건부'}</em></span><b>${b}</b>${sub?`<span class="mut">${sub}</span>`:''}<i style="width:${Math.max(4,Math.round(r*100))}%"></i></div>`};
 const ON=[],OFF=[];SP.map((_,i)=>i).sort((a,b)=>SPT[a]-SPT[b]||SP[a][1]-SP[b][1]).map(i=>{const s=SP[i],x=all[i],c=x.c,v=x.v,col=SPCOL[i%SPCOL.length],dc=DCOL[v.d];
  const why=c?'':end?'시즌 종료':spRefused(i)||(k<SPT[i]?REP_N[SPT[i]]+' 필요':m.car<s[5]?'차량 '+s[5]+' 필요':G.sp.length>=sl?'슬롯 부족':'');
  const need=[SPT[i]>0?'명성 '+REP_N[SPT[i]]:'',s[5]>0?'차량 '+s[5]:''].filter(Boolean).join(' · ')||'조건 없음';
  const sure=(c?0:x.fee)+x.base*left,cond=x.bonus*left+x.season,gl=end?'–':spGoal(i,v.d)[0];
  const dn=`<span class="spd"><span class="dot"></span>${SPC.name[v.d]}</span>`;
  if(c){/* 계약 중: 요약 카드 (지원금 · 조건부 합계 · 목표 · 해지) */
   const pips=`<span class="pips" title="경기 목표 미달 누적 ${c.miss}/${SPC.cut}">${Array.from({length:SPC.cut},(_,j)=>`<i class="${j<c.miss?'x':''}"></i>`).join('')}</span>`;
   return ON.push(`<div class="sk on" style="--sc:${col};--dc:${dc}"><div class="skh"><b>${c.t?'👑 ':''}${brSp(i,22)}${s[0]}${v.b>1?' ⭐':''}</b>${dn}</div>
   <div class="skn"><span class="g">지원금 +${x.base}/경기</span><span class="c">조건부 최대 +${cond}</span></div>
   <div class="skl" title="경기 목표 · 시즌 목표">🎯 ${gl} · 시즌 ${v.g}위 이내</div>${c.t?tiGoalHTML(c):''}
   <div class="skf">${pips}<span class="skx">${!c.t&&!end?`<button class="skb" onclick="tiSetTitle(${i})" title="메인 스폰서로 지정">👑 메인</button>`:''}<button class="skb" ${end?'disabled':''} onclick="sign(${i})">해지</button></span></div></div>`)}
  return OFF.push(`<div class="sk ${why?'dis':''}" style="--sc:${col};--dc:${dc}"><div class="skh"><b>${brSp(i,22)}${s[0]}</b>${why?'<span class="spb off">🔒</span>':'<span class="spb ok">가능</span>'}</div>
   <div class="skd">${dn}<span class="mut">${need}${why?' · <span class="spw">'+why+'</span>':''}</span></div>
   <div class="skq"><div class="g"><span>계약금</span><b>${x.fee}</b></div><div class="g"><span>지원금</span><b>${x.base}</b></div><div class="c"><span>경기 보너스</span><b>${x.bonus}</b></div><div class="c"><span>시즌 보너스</span><b>${x.season}</b></div></div>
   <div class="skl" title="경기 목표 · 시즌 목표">🎯 ${gl} · 시즌 ${v.g}위 이내</div>
   <div class="skf"><span class="skn"><span class="g">확정 ${sure}</span><span class="c">+${cond}</span></span><button class="skb big" ${why?'disabled':''} onclick="sign(${i})">계약</button></div></div>`)}).length;
const cardsOn=ON.join(''),cards=OFF.join('');
 const tot=G.sp.reduce((a,c)=>a+spBase(spFill(c)),0);
 const lg=`<div class="splg"><span>난이도</span>${SPC.name.map((n,d)=>`<span class="spd" style="--dc:${DCOL[d]}"><span class="dot"></span>${n}</span>`).join('')}<span class="sepl">|</span><span class="g">확정 = 계약금 · 지원금</span><span class="c">조건부 = 경기·시즌 보너스</span></div>`;
 return`<div class="chips">${chip('구단 명성',REP_N[k],fmtN(m.rep||0)+'점'+(nx?' · 다음 등급까지 '+fmtN(nx-m.rep):''))}${chip('스폰서 슬롯',G.sp.length+' / '+sl,'명성 등급 효과')}${chip('스폰서 수입 보너스',k>0?'+'+PREM(k)+'%':'없음','지원금에 적용')}${chip('경기당 지원금 합계',tot,G.sp.length?'계약 '+G.sp.length+'건':'계약 없음')}</div>
 ${tiMyHTML(cardsOn,m,sl)}${tiPartnerHTML()}<div class="card"><h3>스폰서 시장 (계약 가능)</h3><div class="cp">새 계약 난이도 ${SPC.name.map((n,d)=>`<button class="${d==D?'on':''}" style="${d==D?'':'border-bottom:2px solid '+DCOL[d]}" onclick="window.spD=${d};viewSpon('ct')">${n}</button>`).join('')}</div>${lg}
 <div class="skg">${cards}</div>
 <p class="mut" style="font-size:12px">경기 목표 ${SPC.cut}연속 미달 시 해지(그 시즌 동안만 재계약 불가). 아깝게 놓치면(근접) 보너스는 없지만 미달로 세지 않아요. 시즌 목표를 달성하면 다음 시즌 ⭐ 우대(+10%), 실패하면 다음 시즌 한 시즌 거절. 중도 해지 시 남은 기간의 계약금을 돌려줍니다.</p></div>`}
