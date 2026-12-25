/* ---------- stage 6: difficulty · preseason ---------- */
const DIF={easy:{n:'쉬움',iq:0},normal:{n:'보통',iq:1},hard:{n:'어려움',iq:2}},DM=()=>DIF[G.diff||'normal'];
/* 난이도가 실제로 바꾸는 것: AI 팀의 판단력(iq: 전략·세팅·개발) 하나뿐. AI 속도도, 내 타이어 마모도 바꾸지 않는다 */
const DIF_AI=[
 ['AI 타이어·피트: 마모가 꽤 쌓일 때까지 늦게 교체, 세이프티카가 떠도 거의 들어오지 않음','AI 개발: 경기 중 개발이 25% 느리고, 시즌 사이 부품 개발도 1개뿐'],
 ['AI 타이어·피트: 무작위 출발 타이어, 마모 한계에서 피트, 세이프티카 때 일부 교체 (기존과 같음)','AI 개발: 경기 중 무작위 부품 개발, 시즌 사이 부품 2개 무작위 개발 (기존과 같음)'],
 ['AI 타이어·피트: 날씨 예보·랩 수·마모 예측으로 출발 타이어와 피트 랩을 계산 (세이프티카 때 싸게 교체, 비 예보에 먼저 대응)','AI 차량 세팅: 분석가·엔지니어 수준에 따라 예선·경기 그립 보너스 (최대 약 +1%)','AI 개발: 약한 부품부터 개발, 개발 속도 +15%·성과 +2 확률 40%','시즌 사이 투자: 약한 부품 2개 · 약한 피트 크루 · 약한 스태프 +3 · 드라이버 약한 능력치 +1']];
const difLines=k=>[...DIF_AI[DIF[k].iq]];
const difDesc=k=>difLines(k).join(' · ');
function cycDiff(){const k=Object.keys(DIF);G.diff=k[(k.indexOf(G.diff||'normal')+1)%3];save();hub()}
function pre(){const m=ME();$('#app').innerHTML=`<div class="top"><h1>프리시즌 · 시즌 ${G.season}</h1><div>💰 <b>${Math.round(m.money)}</b></div></div>
<div class="row"><div class="card"><h3>준비 체크리스트</h3><div class="cp" style="flex-direction:column;align-items:stretch"><button onclick="goTab('drv')">🏋 드라이버 훈련 (선수)</button><button onclick="goTab('rd')">🚗 차량 개발 (R&D)</button><button onclick="goTab('fac')">🏭 시설 · 스태프 · 피트 크루</button><button onclick="transfer()">🧑‍✈️ 선수 영입 · 재계약</button><button onclick="finance()">💼 스폰서 계약 · 재정</button><button onclick="livery()">🎨 리버리 변경</button></div><p class="mut">영입과 재계약은 시즌 첫 경기 전에만 가능합니다.</p></div>
<div class="card"><h3>드라이버</h3><table><tr><th>이름<th>나이<th>성향<th>페이스</tr>${m.drivers.map(d=>`<tr><td>${d.name}<div class="mut" style="font-size:12px">${sub(d)}</div><td>${d.age}<td>${d.tr}<td>${rateTag(d.pace)}`).join('')}</table><h3>시즌 일정</h3><table>${G.cal.map((c,i)=>`<tr><td>R${i+1}<td>${trk(c).n}<td>${trk(c).km}km<td>${trk(c).l}랩`).join('')}</table></div></div>
<div class="card"><button class="big" onclick="hub()">▶ 시즌 시작 (본부로)</button></div>`}
/* ---------- stage 6: livery designer ---------- */
const PAT=['단색','센터 스트라이프','투 스트라이프','사이드 라인','노즈 하프','테일 하프','테일 밴드','노즈 밴드','좌우 분할','대각선','쉐브론','체커','후프','삼각 노즈','스트라이프+포인트','도트','와이드 센터','쿼터','노즈 삼선','더블 사선','더블 센터','삼각 테일','지그재그','불꽃 노즈','3블록','사이드 웨지','원형 노즈','센터 링','세로 4줄','사선 반복','페이드','스피드 라인','다이아 연속','별가루 점','경사 분할','크로스','이중 후프','노즈 스파이크'];
const PAL=[['코발트 & 레몬','#2447a8','#f2c230','#e9ecf2'],['스칼렛 & 화이트','#d8412f','#f4f4f4','#1a1a1a'],['포레스트 & 골드','#1f7a4d','#e0b84a','#f2f2f2'],['미드나잇 & 오렌지','#161d3a','#f28a1f','#f2f2f2'],['바이올렛 & 민트','#6f45c7','#5fd0b5','#f2f2f2'],['카본 & 레드','#23262d','#e5372b','#9aa3b2'],['세이지 & 샌드','#6d8f6a','#e6d3a3','#2b2b2b'],['아이스 & 네이비','#dbe8f5','#1d3f78','#e5372b']];
/* ---------- F1 차량 (탑뷰 · 입체감) ----------
   좌표계: 차 앞쪽이 +x, 전체 길이 ≈ -10.4~10.2, 폭 ≈ ±5.9. 리버리 패턴은 예전 좌표(-9~9 × -4.5~4.5)를 그대로 쓰고
   차체 윤곽으로 잘라(clip) 입히므로 패턴 18종·색·마감은 이전과 같게 동작한다.
   입체감: 바닥 그림자 · 원통형 음영(가운데 밝고 가장자리 어두움) · 윙/타이어 두께 · 헤일로/헬멧/에어박스 */
const F1HW=[[-9.2,.9],[-7.4,1.35],[-5.6,2.2],[-3.6,3.0],[-1.2,3.25],[1.2,2.95],[2.8,1.9],[4.4,1.25],[6.2,.95],[8,.68],[9.7,.42]];
function f1Body(x,HW){HW=HW||F1HW;/* 차체 윤곽(기본 F1 모노코크+사이드팟; HW를 주면 다른 차체). 위쪽 변 꼬리→코(시계방향), 아래쪽 변 코→꼬리 */
 const sm=(P,s,cont)=>{cont?x.lineTo(P[0][0],s*P[0][1]):x.moveTo(P[0][0],s*P[0][1]);for(let i=1;i<P.length-1;i++)x.quadraticCurveTo(P[i][0],s*P[i][1],(P[i][0]+P[i+1][0])/2,s*(P[i][1]+P[i+1][1])/2);const e=P[P.length-1];x.lineTo(e[0],s*e[1])};
 sm(HW,-1);sm(HW.slice().reverse(),1,true);x.closePath()}
const F1WH=[[6.2,-4.4,3,2],[6.2,4.4,3,2],[-6.4,-4.6,3.6,2.5],[-6.4,4.6,3.6,2.5]];/* 타이어 중심 x,y · 길이 · 폭 (앞 2 · 뒤 2) */
/* 타이어 표면 마모 (wr 0 = 새것 ~ 1 = 다 닳음): 새 타이어는 매끈한 검정, 닳을수록 회색 가루 · 거친 알갱이 · 긁힌 자국이 늘고
   가장자리가 들쭉날쭉해진다. 난수는 크기·마모 단계로 시드를 고정해 같은 단계는 늘 같은 모양 (스프라이트 캐시용) */
function tyreWear(x,l,w,wr,sd){if(wr<=.04)return;
  let s=(Math.round(wr*100)*7919+Math.round(l*10)*131+Math.round(w*10)*17+(sd<0?3:5))>>>0;const rn=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296},t=-w/2,hl=l/2;
  /* ① 회색 가루: 마모로 거칠어진 면은 검정이 바랜다 */
  x.fillStyle=`rgba(168,158,146,${(.02+.17*wr).toFixed(3)})`;x.fillRect(-hl+.25,t+.2,l-.5,w-.4);
  /* ② 알갱이: 밝은 가루 반 · 어두운 구멍 반, 마모가 심할수록 많고 크다 */
  const n=Math.round((8+70*wr)*l*w/7.5);
  for(let i=0;i<n;i++){const px=-hl+.3+rn()*(l-.6),py=t+.25+rn()*(w-.5),sz=.06+rn()*(.08+.1*wr);
   x.fillStyle=rn()<.35+.3*wr?`rgba(196,186,172,${(.1+.24*wr).toFixed(3)})`:'rgba(0,0,0,.5)';x.fillRect(px,py,sz*1.4,sz)}
  /* ③ 긁힌 자국 (마모 50% 이상) */
  if(wr>.5){const k=Math.round((wr-.5)*12);x.strokeStyle='rgba(200,192,180,.22)';x.lineWidth=.07;x.lineCap='round';x.beginPath();
   for(let i=0;i<k;i++){const px=-hl+.5+rn()*(l-1.6),py=t+.3+rn()*(w-.6);x.moveTo(px,py);x.lineTo(px+.5+rn()*1.1,py+(rn()-.5)*.25)}x.stroke()}
  /* ④ 코드가 비치는 밝은 조각 (마모 80% 이상) */
  if(wr>.8){const k=1+Math.round((wr-.8)*10);for(let i=0;i<k;i++){x.fillStyle='rgba(205,200,190,.26)';x.fillRect(-hl+.6+rn()*(l-1.6),t+.35+rn()*(w-1),.3+rn()*.3,.18+rn()*.12)}}
  /* ⑤ 들쭉날쭉한 가장자리 (마모 35% 이상): 긴 변에 작은 돌기 */
  if(wr>.35){const k=Math.round(wr*l*3);x.fillStyle='#0b0b0d';for(let i=0;i<k;i++){const px=-hl+.5+rn()*(l-1),bw=.15+rn()*.3,bh=.06+rn()*.1*wr;x.fillRect(px,rn()<.5?t-bh:t+w-.05,bw,bh+.05)}}}
/* 타이어 1개 (ang: 조향각 rad, side: -1 위쪽 / 1 아래쪽 — 림이 보이는 쪽, cmp: 장착 타이어 색(휠 띠), wr: 마모 0~1. cmp·wr 를 생략하면 예전 모양) */
function f1Wheel(x,X,Y,l,w,ang,side,cmp,wr){const sd=side||(Y<0?-1:1),t=-w/2,lin=(y0,y1,S)=>{const g=x.createLinearGradient(0,y0,0,y1);S.forEach(([k,c])=>g.addColorStop(k,c));return g},rr=(a,b,c,d,r)=>{x.beginPath();x.roundRect?x.roundRect(a,b,c,d,r):x.rect(a,b,c,d)};
  x.save();x.translate(X,Y);x.rotate(ang||0);wr=wr||0;
  x.fillStyle='#0b0b0d';rr(-l/2,t,l,w,.55);x.fill();
  x.fillStyle=lin(t,t+w,[[0,'#16161a'],[.35,'#3d3e45'],[.55,'#2a2b31'],[1,'#0e0e11']]);rr(-l/2+.2,t+.15,l-.4,w-.3,.45);x.fill();
  tyreWear(x,l,w,wr,sd);
  /* 가운데 하이라이트: 새것은 이어진 선, 닳을수록 끊겨서 거칠어 보인다 */
  x.fillStyle='rgba(255,255,255,.16)';if(wr<.3)x.fillRect(-l/2+.5,t+w*.28,l-1,.22);else{const n=3+Math.round(wr*8),sp=(l-1)/n;for(let i=0;i<n;i++)x.fillRect(-l/2+.5+i*sp,t+w*.28,sp*(1-.75*(wr-.3)/.7*(i%2?1:.6)),.22)}
  /* 휠(옆면 띠): 장착 타이어 색. 색이 없으면 예전 회백색 */
  const y0=sd<0?t-.14:t+w-.16;x.fillStyle=cmp||(sd<0?'#c9ccd4':'#9aa0ad');x.fillRect(-l/2+.35,y0,l-.7,cmp?.34:.22);
  if(cmp){x.fillStyle=sd<0?'rgba(255,255,255,.2)':'rgba(0,0,0,.3)';x.fillRect(-l/2+.35,y0,l-.7,.34)}
  /* 브레이크 덕트(안쪽으로 살짝 튀어나온 카본 부품) */
  {const iy=sd<0?t+w-.04:t-.3;x.fillStyle='#1c1f26';x.fillRect(-l/2+.8,iy,l-1.6,.34);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(-l/2+.8,sd<0?iy:iy+.3,l-1.6,.05)}
  x.restore()}
/* 앞 타이어 스프라이트(캐시) + 조향각대로 그리기. 코너 안쪽 바퀴가 바깥보다 조금 더 꺾인다(애커먼) */
const _fws={};
function wheelSprite(side,l,w,cmp,wb){const k=[side,l,w,cmp||'',wb|0].join('|');let s=_fws[k];if(!s){const S=10,cv=document.createElement('canvas');cv.width=Math.ceil((l+1)*S);cv.height=Math.ceil((w+1)*S);const g=cv.getContext('2d');g.translate(cv.width/2,cv.height/2);g.scale(S,S);f1Wheel(g,0,0,l,w,0,side,cmp,(wb|0)/7);s=_fws[k]={cv,w:cv.width/S,h:cv.height/S}}return s}
function steerWheels(x,wh,st){for(const[X,Y,l,w]of wh){const side=Y<0?-1:1,s=wheelSprite(side,l,w),a=st*(Y*st>0?1.12:.88);x.save();x.translate(X,Y);x.rotate(a);x.drawImage(s.cv,-s.w/2,-s.h/2,s.w,s.h);x.restore()}}
const F1FW=F1WH.filter(q=>q[0]>0);
function drawFrontWheels(x,st){steerWheels(x,F1FW,st)}
/* 구르는 타이어 — 위에서 본 타이어 윗면의 '트레드 텍스처'(불투명 타일)를 차 속도에 비례해 흘려 보낸다. 흰 광택 띠로 구름을 흉내 내지 않는다.
   · 전진(속도 +)이면 텍스처가 뒤 → 앞(+x)으로, 후진(속도 -)이면 앞 → 뒤로 흐른다. 한쪽 끝으로 나간 무늬는 반대쪽에서 다시 나온다(타일이 좌우로 이어지는 무한 루프).
   · 타일(가로 WPER=6 칸)은 마모 3단계 × 앞/뒤 축 × 컴파운드(슬릭·인터·웨트)별로 한 번만 그려 캐시한다. 사진 기준:
     양호(0~30%) 매끈한 무광 고무 + 잔 알갱이 / 중간(30~60%) 그레이닝: 진행 방향 연회색 결 + 작은 조각 / 심함(60%↑) 고무가 뜯겨 일어난 비늘 조각·어두운 속살·작은 고무 구슬(마블)·갈라진 틈.
     앞 타이어는 그레이닝(밝은 결)이, 뒤 타이어는 블리스터링(어두운 구멍)이 더 많다. 인터·웨트는 원주 홈 + 앞쪽으로 뾰족한 V자 곡선 홈이 같이 흐른다.
   · 속도가 빨라지면 같은 타일을 가로로 번지게 만든 흐림 타일로 부드럽게 바뀐다(원주 홈은 그대로, 낱낱의 조각은 흐려짐) — 프레임 사이 점프·역회전 착시 방지.
   · 원통 느낌의 명암(가장자리 어둡게·옅은 무광 반사)은 흐르지 않고 제자리에 고정한다. 스크롤은 시간 기반 + 프레임당 이동 상한 */
const WPER=6,_wtl={},_wbl={};/* 타일 가로 주기 · 타일/흐림타일 캐시 */
function wheelKmh(c){const v=c&&!c.dnf?c.v||0:0;return typeof kmhOf==='function'?kmhOf(v):v*1.7}/* 부호 있음: 후진이면 음수 */
function wheelPhase(c){if(!c)return 0;const Rn=typeof R!=='undefined'&&R,T=Rn&&Rn.wT0||0;if(T&&c._wf===T)return c._wph||0;c._wf=T;
  const dt=typeof WDT!=='undefined'?WDT:.016,ts=Rn&&Rn.speed!=null?Rn.speed:1;/* 초당 .06×km/h 칸 × 배속, 프레임당 ±.9 칸 상한 */
  const d=Math.max(-.9,Math.min(.9,wheelKmh(c)*.06*ts*dt));
  c._wph=(((c._wph||0)+d)%WPER+WPER)%WPER;return c._wph}
function wheelTile(tier,rear,kind){const k=kind*6+tier*2+rear;let t=_wtl[k];if(t)return t;
  const S=20,W=Math.round(WPER*S),H=Math.round(2.6*S);t=_wtl[k]=document.createElement('canvas');t.width=W;t.height=H;const g=t.getContext('2d');
  let sd=4242+k*7919;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646},
   wr=f=>{for(const dx of[-W,0,W]){g.save();g.translate(dx,0);f();g.restore()}},/* 좌우로 이어지게 3번 */
   ell=(cx,cy,rx,ry,col)=>wr(()=>{g.fillStyle=col;g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,7);g.fill()}),
   st=(n,t0,t1,l0,l1,a0,a1)=>{for(let i=0;i<n;i++){const x0=rnd()*W,y0=rnd()*H,l=(l0+rnd()*(l1-l0))*S,th=Math.max(1,(t0+rnd()*(t1-t0))*S),a=(a0+rnd()*(a1-a0)).toFixed(2);wr(()=>{g.fillStyle='rgba(176,178,186,'+a+')';g.fillRect(x0,y0,l,th)})}},
   fl=(cx,cy,rx,ry,col)=>{const n=7+(rnd()*4|0),P=[];for(let i=0;i<n;i++){const a=i/n*6.283,r=.6+rnd()*.8;P.push([Math.cos(a)*rx*r,Math.sin(a)*ry*r])}
    wr(()=>{g.translate(cx,cy);g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();
     g.save();g.translate(1,1.2);g.fillStyle='rgba(0,0,0,.55)';g.fill();g.restore();g.fillStyle=col;g.fill();g.strokeStyle='rgba(150,150,158,.22)';g.lineWidth=.7;g.stroke()})},
   pits=(n,r0,r1)=>{for(let i=0;i<n;i++)ell(rnd()*W,rnd()*H,(r0+rnd()*(r1-r0))*S,(r0+rnd()*(r1-r0))*S*.8,'rgba(2,2,4,.78)')},
   ck=n=>{for(let i=0;i<n;i++){let x0=rnd()*W,y0=rnd()*H;const sx=x0,sy=y0,seg=[];for(let j=0;j<4;j++){x0+=(.1+rnd()*.5)*S;y0+=(rnd()-.5)*.5*S;seg.push([x0,y0])}
    wr(()=>{g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=1;g.beginPath();g.moveTo(sx,sy);seg.forEach(q=>g.lineTo(q[0],q[1]));g.stroke()})}};
  g.fillStyle=['#17171a','#1c1c1f','#202024'][tier];g.fillRect(0,0,W,H);
  /* 잔 알갱이 + 큰 무광 얼룩 */
  for(let i=0,n=Math.round(W*H*(.35+.25*tier));i<n;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,'+(.025+.03*tier+rnd()*.04).toFixed(3)+')':'rgba(0,0,0,'+(.2+rnd()*.25).toFixed(2)+')';g.fillRect(rnd()*W,rnd()*H,1,1)}
  for(let i=0;i<5+tier*3;i++)ell(rnd()*W,rnd()*H,(.5+rnd()*1.2)*S,(.2+rnd()*.5)*S,'rgba(120,122,130,'+(.035+.03*tier).toFixed(3)+')');
  if(tier===0){st(4,.04,.07,.4,1.2,.05,.1);pits(2,.04,.06)}
  else if(tier===1){if(!rear)st(14,.04,.09,.8,2.4,.12,.26);else{st(6,.04,.08,.6,1.6,.1,.2);pits(10,.05,.09)}
   for(let i=0;i<7;i++)fl(rnd()*W,rnd()*H,(.12+rnd()*.18)*S,(.08+rnd()*.12)*S,'#2c2c31')}
  else{for(let i=0;i<5;i++)fl(rnd()*W,rnd()*H,(.35+rnd()*.5)*S,(.2+rnd()*.3)*S,'#0f0f12');/* 뜯겨 드러난 어두운 속살 */
   const cs=['#34343a','#3d3c42','#2b2b30','#47454c'];for(let i=0,n=rear?22:30;i<n;i++)fl(rnd()*W,rnd()*H,(.18+rnd()*.42)*S,(.1+rnd()*.28)*S,cs[rnd()*4|0]);/* 일어난 비늘 조각 */
   st(rear?8:20,.05,.12,.7,2.2,.14,.3);pits(rear?18:8,.05,.12);
   for(let i=0;i<14;i++){const cx=rnd()*W,cy=rnd()*H,r=(.05+rnd()*.05)*S;ell(cx,cy,r,r*.85,'#09090b');ell(cx-r*.3,cy-r*.3,r*.3,r*.25,'rgba(190,190,200,.22)')}/* 고무 구슬 */
   ck(rear?4:6)}
  /* 인터·웨트 트레드: 원주 홈(가로로 이어진 줄) + 앞(+x)으로 뾰족한 V자 곡선 홈 */
  if(kind){const G=kind===2?[.12,.37,.63,.88]:[.2,.5,.8],gh=Math.max(2,(kind===2?.17:.12)*S),nL=kind===2?6:3,pc=W/nL;
   g.strokeStyle='rgba(3,3,5,.92)';g.lineWidth=gh*.8;g.lineCap='round';
   for(let i=0;i<nL;i++)for(const dx of[-W,0,W])for(const dr of[-1,1]){const x0=i*pc+dx;g.beginPath();g.moveTo(x0,H/2);g.quadraticCurveTo(x0-pc*.15,H/2+dr*H*.3,x0-pc*.7,dr<0?H*.04:H*.96);g.stroke()}
   for(const q of G){g.fillStyle='rgba(3,3,5,.94)';g.fillRect(0,q*H-gh/2,W,gh);g.fillStyle='rgba(150,155,165,.12)';g.fillRect(0,q*H+gh/2,W,1)}}
  return t}
/* 흐림 타일: 같은 타일을 가로로 ±1.6칸 번지게 평균낸 것(좌우로 이어짐) — 고속에서 낱낱의 조각 대신 흐르는 결로 보이게 */
function wheelTileBlur(tier,rear,kind){const k=kind*6+tier*2+rear;let b=_wbl[k];if(b)return b;
  const T=wheelTile(tier,rear,kind),W=T.width,H=T.height,s3=document.createElement('canvas');s3.width=W*3;s3.height=H;const q=s3.getContext('2d');for(let i=0;i<3;i++)q.drawImage(T,i*W,0);
  b=_wbl[k]=document.createElement('canvas');b.width=W;b.height=H;const g=b.getContext('2d'),N=13,Rr=Math.round(1.6*20);
  for(let i=0;i<N;i++){g.globalAlpha=1/(i+1);g.drawImage(s3,W+Math.round((i/(N-1)-.5)*2*Rr),0,W,H,0,0,W,H)}g.globalAlpha=1;return b}
function wheelRoll(x,l,w,ph,kmh,wear,kind,rear,sd,load){kmh=kmh||0;wear=wear||0;
  const Rn=typeof R!=='undefined'&&R,ts=Rn&&Rn.speed!=null?Rn.speed:1,eff=Math.abs(kmh)*ts,rp=(u,u0,u1)=>u<u0?0:u>u1?1:(u-u0)/(u1-u0),bl=rp(eff,110,260),
   ix=-l/2+.3,iw=l-.6,iy=-w/2+.22,ih=w-.44,rr=rear?1:0,a1=rp(wear,.28,.38),a2=rp(wear,.58,.68);
  x.save();x.beginPath();x.rect(ix,iy,iw,ih);x.clip();
  /* ① 흐르는 트레드 텍스처: 마모 단계는 불투명 타일을 겹쳐 크로스페이드, 고속이면 흐림 타일을 위에 섞는다 */
  const lay=(tr,al)=>{if(al<.02)return;x.globalAlpha=al;const T=wheelTile(tr,rr,kind);for(let t=-1;ix+t*WPER+ph<ix+iw;t++)x.drawImage(T,ix+t*WPER+ph,iy,WPER,ih);
   if(bl>.03){x.globalAlpha=al*bl;const B=wheelTileBlur(tr,rr,kind);for(let t=-1;ix+t*WPER+ph<ix+iw;t++)x.drawImage(B,ix+t*WPER+ph,iy,WPER,ih)}};
  if(a2>=1)lay(2,1);else if(a1>=1){lay(1,1);lay(2,a2)}else{lay(0,1);lay(1,a1)}
  x.globalAlpha=1;
  /* ② 고정 명암(흐르지 않음): 양 옆 가장자리는 어둡게 + 옅은 무광 반사, 앞뒤 끝은 곡면으로 살짝 어둡게 */
  {const sh=x.createLinearGradient(0,iy,0,iy+ih);sh.addColorStop(0,'rgba(0,0,0,.42)');sh.addColorStop(.22,'rgba(0,0,0,0)');sh.addColorStop(.38,'rgba(255,255,255,.035)');sh.addColorStop(.55,'rgba(0,0,0,0)');sh.addColorStop(.78,'rgba(0,0,0,0)');sh.addColorStop(1,'rgba(0,0,0,.42)');x.fillStyle=sh;x.fillRect(ix,iy,iw,ih);
   const eg=x.createLinearGradient(ix,0,ix+iw,0);eg.addColorStop(0,'rgba(0,0,0,.3)');eg.addColorStop(.16,'rgba(0,0,0,0)');eg.addColorStop(.84,'rgba(0,0,0,0)');eg.addColorStop(1,'rgba(0,0,0,.3)');x.fillStyle=eg;x.fillRect(ix,iy,iw,ih)}
  /* ③ 숄더 마모 띠: 안쪽 어깨(차 중심 쪽) + 코너 바깥 바퀴는 바깥 어깨 */
  if(wear>.1){const bw=.32,inY=sd<0?iy+ih-bw:iy,outY=sd<0?iy:iy+ih-bw;x.fillStyle='rgba(160,164,172,'+(.18*wear).toFixed(3)+')';x.fillRect(ix,inY,iw,bw);
   if(load>.05){x.fillStyle='rgba(160,164,172,'+(.26*wear*load).toFixed(3)+')';x.fillRect(ix,outY,iw,bw)}}
  x.restore()}
function drawCarWheels(x,st,c){const ph=wheelPhase(c),kmh=c?wheelKmh(c):0,wn=c?Math.min(1,(c.wear||0)/100):0,tk=c&&c.tire==='W'?2:c&&c.tire==='I'?1:0,dm=c?c.dm|0:0,lk=c&&c.leak&&!c.dnf?(c.num|0)%4:-1,cmp=c&&c.tire&&TIRE[c.tire]?TIRE[c.tire].c:null,wb=c?Math.max(0,Math.min(7,Math.floor((c.wear||0)/12.5))):0;
  F1WH.forEach(([X,Y,l,w],i)=>{if(dm&(256<<i))return;/* 떨어져 나간 바퀴 */const s=wheelSprite(Y<0?-1:1,l,w,cmp,wb);x.save();x.translate(X,Y);if(X>0)x.rotate(st*(Y*st>0?1.12:.88));
   if(i===lk){/* 펑크: 주저앉아 납작하고 림이 드러나며 불꽃이 튄다 */x.scale(1,.8);x.drawImage(s.cv,-s.w/2,-s.h/2,s.w,s.h);if(c)wheelRoll(x,l,w,ph,kmh,wn,tk,i>1,Y<0?-1:1,Y*st<0?Math.min(1,Math.abs(st)/.3):0);x.fillStyle='rgba(215,80,40,.45)';x.fillRect(-l/2,-w/2,l,w);
    if(c.v>15&&Math.random()<.5){x.fillStyle='#ffd27a';x.fillRect(-l/2-1.2-Math.random()*2,(Math.random()-.5)*w,.9,.35)}}
   else{x.drawImage(s.cv,-s.w/2,-s.h/2,s.w,s.h);if(c)wheelRoll(x,l,w,ph,kmh,wn,tk,i>1,Y<0?-1:1,Y*st<0?Math.min(1,Math.abs(st)/.3):0)}x.restore()})}
/* 리버리 패턴만 그리는 함수(차체 paint 와 스타팅 그리드 카드 배경이 함께 씀). 좌표는 x:-9~9 · y:-4.5~4.5, 앞쪽이 +x */
function livPatDraw(x,L){const p=L.p,a=L.a,f=(c,X,Y,W,H)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)},pg=(c,P)=>{x.fillStyle=c;x.beginPath();P.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.fill()};
switch(L.pat){case 1:f(p,-9,-1.5,18,3);break;case 2:f(p,-9,-2.8,18,1.4);f(p,-9,1.4,18,1.4);break;case 3:f(p,-9,-4.5,18,1.6);f(p,-9,2.9,18,1.6);break;case 4:f(p,0,-4.5,9,9);break;case 5:f(p,-9,-4.5,9,9);break;case 6:f(p,-9,-4.5,4,9);break;case 7:f(p,5,-4.5,4,9);break;case 8:f(p,-9,0,18,4.5);break;
case 9:pg(p,[[-9,4.5],[-4,4.5],[9,-4.5],[4,-4.5]]);break;case 10:pg(p,[[-4,-4.5],[0,-4.5],[4,0],[0,4.5],[-4,4.5],[0,0]]);break;
case 11:for(let i=0;i<6;i++)for(let j=0;j<3;j++)if((i+j)%2)f(p,-9+i*3,-4.5+j*3,3,3);break;case 12:f(p,-5,-4.5,2.5,9);f(p,1,-4.5,2.5,9);break;case 13:pg(p,[[9,0],[0,-4.5],[0,4.5]]);break;
case 14:f(p,-9,-1.5,18,3);f(a,-9,-.5,18,1);break;case 15:x.fillStyle=p;for(let i=0;i<4;i++)for(let j=0;j<2;j++){x.beginPath();x.arc(-6.5+i*4.5,-2.2+j*4.4,1.2,0,7);x.fill()}break;case 16:f(p,-9,-2.5,18,5);f(a,-9,-.5,18,1);break;case 17:f(p,-9,-4.5,9,4.5);f(p,0,0,9,4.5);break;
case 18:for(let i=0;i<3;i++)f(p,0,-2.8+i*2.8,9,.8);break;
case 19:pg(p,[[-6,4.5],[-3,4.5],[4,-4.5],[1,-4.5]]);pg(p,[[0,4.5],[3,4.5],[10,-4.5],[7,-4.5]]);break;
case 20:f(p,-9,-2,18,1.4);f(p,-9,.6,18,1.4);break;
case 21:pg(p,[[-9,-4.5],[-9,4.5],[0,0]]);break;
case 22:x.strokeStyle=p;x.lineWidth=1.3;x.lineJoin='miter';x.beginPath();for(let i=0;i<=9;i++){const X=-9+i*2,Y=i%2?-1.8:1.8;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke();break;
case 23:pg(p,[[9,-4.5],[-1,-4.5],[3,-2.6],[-3,-1.4],[2,0],[-3,1.4],[3,2.6],[-1,4.5],[9,4.5]]);break;
case 24:f(p,-3,-4.5,6,9);f(a,-3,-.6,6,1.2);break;
case 25:pg(p,[[-9,-4.5],[3,-4.5],[-9,-1]]);pg(p,[[-9,4.5],[3,4.5],[-9,1]]);break;
case 26:x.fillStyle=p;x.beginPath();x.arc(9,0,6.5,0,7);x.fill();break;
case 27:x.strokeStyle=p;x.lineWidth=1.3;x.beginPath();x.arc(0,0,3.6,0,7);x.stroke();break;
case 28:for(let i=0;i<4;i++)f(p,-8+i*4.5,-4.5,1.8,9);break;
case 29:for(let i=0;i<5;i++)pg(p,[[-9+i*4,4.5],[-7.6+i*4,4.5],[-4.6+i*4,-4.5],[-6+i*4,-4.5]]);break;
case 30:for(let i=0;i<9;i++){x.globalAlpha=(i+1)/9;f(p,-9+i*2,-4.5,2.05,9)}x.globalAlpha=1;break;
case 31:f(p,-9,-3.2,12,.6);f(p,-4,-1.6,13,.6);f(p,-9,0,16,.6);f(p,-2,1.6,11,.6);f(p,-9,3.2,13,.6);break;
case 32:for(let k=0;k<3;k++){const X=-5+k*5;pg(p,[[X-2,0],[X,-2.2],[X+2,0],[X,2.2]])}break;
case 33:x.fillStyle=p;[[-7,-2.5,1],[-4,1.8,.7],[-1,-1.6,1.3],[2,2.6,.9],[5,-2.8,.8],[6,1.2,1.2],[-6,3,.7],[0,.4,.6]].forEach(q=>{x.beginPath();x.arc(q[0],q[1],q[2],0,7);x.fill()});break;
case 34:pg(p,[[-9,4.5],[-9,0],[9,-2],[9,4.5]]);break;
case 35:f(p,-9,-.7,18,1.4);f(p,-.7,-4.5,1.4,9);break;
case 36:f(p,-6,-4.5,1.6,9);f(p,-3.5,-4.5,.8,9);f(a,-1.5,-4.5,.6,9);break;
case 37:pg(p,[[9,-4.5],[9,4.5],[1,1.2],[1,-1.2]]);break}
f(a,7.6,-4.5,1.4,9);f(a,-9,-4.5,1,9);}
function paint(x,L,num,nofw,D){D|=0;const f=(c,X,Y,W,H)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)},pg=(c,P)=>{x.fillStyle=c;x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()},
 rr=(c,X,Y,W,H,r)=>{x.fillStyle=c;x.beginPath();x.roundRect?x.roundRect(X,Y,W,H,r):x.rect(X,Y,W,H);x.fill()},b=L.b,p=L.p,a=L.a,
 lin=(X0,Y0,X1,Y1,S)=>{const g=x.createLinearGradient(X0,Y0,X1,Y1);S.forEach(([t,c])=>g.addColorStop(t,c));return g},
 /* 윙 요소 하나: 가로 방향 음영 + 앞뒤 가장자리 어두운 선 (X 시작, W 두께, Y 반폭) */
 wel=(X,W,Y,c)=>{f(c,X,-Y,W,2*Y);x.fillStyle=lin(X,0,X+W,0,[[0,'rgba(255,255,255,.32)'],[.5,'rgba(255,255,255,0)'],[1,'rgba(0,0,0,.4)']]);x.fillRect(X,-Y,W,2*Y);f('rgba(0,0,0,.42)',X,-Y,W,.1);f('rgba(0,0,0,.42)',X,Y-.1,W,.1)};
/* 윙 요소 다각형: 앞가장자리 xl(u)·뒷가장자리 xb(u) (u=|y|)를 y 방향으로 훑어 그린다. y0>0 이면 바깥쪽(|y|≥y0)만 좌우로.
   k<1 이면 코드가 가운데를 기준으로 줄어든다(X-모드), tint 면 그 위에 밝은 막을 씌운다 */
const sm=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)},
 wpoly=(xl,xb,Y,y0,col,k,tint)=>{k=k==null?1:k;for(const[a0,a1,sg]of(y0>0?[[y0,Y,-1],[y0,Y,1]]:[[-Y,Y,0]])){const N=16,A=[],B=[];let xf=-99,xr=99;
  for(let i=0;i<=N;i++){const t=a0+(a1-a0)*i/N,y=sg?sg*t:t,u=Math.abs(y),L=xl(u),R=xb(u),m=(L+R)/2,h=(L-R)/2*k;A.push([m+h,y]);B.push([m-h,y]);xf=Math.max(xf,m+h);xr=Math.min(xr,m-h)}
  pg(col,A.concat(B.reverse()));x.fillStyle=lin(xf,0,xr,0,[[0,'rgba(255,255,255,.32)'],[.5,'rgba(255,255,255,0)'],[1,'rgba(0,0,0,.4)']]);x.fill();
  if(tint){x.fillStyle=tint;x.fill()}x.strokeStyle='rgba(0,0,0,.42)';x.lineWidth=.1;x.stroke()}};

/* 1) 바닥 그림자 — 차체·윙·플로어·타이어 모양을 한 번에 (겹쳐도 진해지지 않게 한 경로로) */
x.save();x.fillStyle='rgba(0,0,0,.2)';x.beginPath();f1Body(x);x.rect(-6.2,-3.5,11.4,7);F1WH.forEach(([X,Y,l,w],i)=>{if(!(D&(256<<i)))x.rect(X-l/2,Y-w/2,l,w)});x.fill();dmWingShadow(x,D,5.5,5.2);x.restore();
/* 2) 플로어(바닥판, 카본 검정) — 사이드팟 바깥으로 살짝 더 넓게 보인다 */
{const T=[[-6.6,-2.7],[-4.4,-3.4],[-1.5,-3.6],[2,-3.55],[4.4,-3.0],[5.7,-1.6],[6.5,-.9]],P=[...T,...T.slice().reverse().map(q=>[q[0],-q[1]])];pg('#121419',P);
 x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=.12;x.lineJoin='round';x.beginPath();P.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();x.stroke();
 for(const s of[-1,1]){f('rgba(255,255,255,.07)',-3.8,s<0?-3.55:3.45,5.4,.1)}}
/* 3) 서스펜션: 위시본(V자 두 가닥) + 푸시로드 대각선, 윗면 하이라이트 */
x.save();x.lineCap='round';x.lineJoin='round';
const arms=(w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();
 for(const s of[-1,1]){x.moveTo(3.9,s*1.1);x.lineTo(6.0,s*3.4);x.moveTo(5.8,s*.95);x.lineTo(6.5,s*3.4);x.moveTo(5.0,s*1.55);x.lineTo(6.3,s*3.3);
  x.moveTo(-5.0,s*1.9);x.lineTo(-6.0,s*3.4);x.moveTo(-7.4,s*1.6);x.lineTo(-6.9,s*3.4);x.moveTo(-6.2,s*1.4);x.lineTo(-6.5,s*3.3)}x.stroke()};
arms(.38,'#1b1e25');arms(.1,'rgba(200,210,230,.28)');x.restore();
if(D&7)dmClip(x,dmFrontCuts(D));
/* 4) 앞 윙 (차체 뒤에 그려서 노즈콘이 윙 위로 올라오게): 폭이 넓은 4단 캐스케이드 — 가운데는 얇고 바깥으로 갈수록 코드가 길어지며, 바깥 끝은 뒤로 살짝 젖혀진다. 끝에는 앞이 길고 뒤가 휘어 오른 엔드플레이트 + 바닥 풋플레이트 */
{const fl=(D>>13)&3,fk=WFK[fl],ti=fl?'rgba(255,255,255,'+(.1+.1*fl)+')':null;/* 첫 플랩(메인 플레인)은 고정, 나머지 셋이 X-모드에서 눕는다(코드가 짧아지고 밝아짐) */
 const rp=(u,u0,u1)=>u<u0?0:u>u1?1:(u-u0)/(u1-u0),/* 선형 증가 0→1: 가운데는 얇고 바깥으로 갈수록 코드가 길어지는 직선 경사 */
  w1=u=>10.7,c1=u=>.46+.14*rp(u,1.2,4.2),w2=u=>w1(u)-c1(u)-.05,c2=u=>.4+.24*rp(u,1,4.2),w3=u=>w2(u)-c2(u)-.05,c3=u=>.34+.28*rp(u,1,4.2),w4=u=>w3(u)-c3(u)-.05,c4=u=>.5*rp(u,1.6,4.4);
 wpoly(w1,u=>w1(u)-c1(u),5.1,0,'#1d2027',1);
 wpoly(w2,u=>w2(u)-c2(u),5.0,0,b,fk,ti);
 wpoly(w3,u=>w3(u)-c3(u),4.95,0,b,fk,ti);
 wpoly(w4,u=>w4(u)-c4(u),4.9,1.6,a,fk,ti);
 if(!fl){f('rgba(0,0,0,.28)',8.6,-4.9,.1,9.8)}}
f('rgba(255,255,255,.3)',10.1,-.15,.5,.12);
for(const s of[-1,1]){const yi=5.05,yo=5.5,E=u=>s*u;
 pg('#16181d',[[10.5,E(yo)],[10.65,E(yo+.3)],[9.0,E(yo+.3)],[8.8,E(yo)]]);/* 바닥 풋플레이트 */
 pg(b,[[10.9,E(yi)],[11.0,E(yi+.28)],[10.75,E(yo)],[8.6,E(yo)],[8.2,E(yi+.3)],[8.3,E(yi)]]);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=.1;x.stroke();/* 엔드플레이트 */
 f('rgba(255,255,255,.3)',8.5,s<0?-yi-.1:yi,2.5,.1);f(a,8.95,s<0?-yi-.3:yi+.14,1.7,.16);f('#16181d',8.45,s<0?-yi:yi-.14,2.4,.14);
 f('#1b1e25',9.2,s*.5-.1,1.3,.2)}/* 노즈 파일론 */
if(D&7){x.restore();dmFrontEdge(x,D)}
/* 5) 타이어 — 가운데가 밝은 원통 + 바깥 옆면 + 트레드 홈 (nofw: 네 바퀴 모두 빼고 — 경기 중엔 drawCarWheels 가 타이어 색·마모·조향각대로 따로 그린다) */
F1WH.forEach(([X,Y,l,w],i)=>{if(nofw||(D&(256<<i)))return;f1Wheel(x,X,Y,l,w,0)});
/* 6) 차체: 바탕색 → 리버리 패턴(윤곽으로 자름) → 음영 */
x.save();x.beginPath();f1Body(x);x.clip();f(b,-10,-6,20,12);
x.save();x.scale(1,.72);
livPatDraw(x,L);x.restore();
/* 원통형 음영: 가운데 밝고 가장자리 어두움 (차가 돌아도 자연스럽게) */
x.fillStyle=lin(0,-3.3,0,3.3,[[0,'rgba(0,0,0,.42)'],[.28,'rgba(0,0,0,.06)'],[.5,'rgba(255,255,255,.24)'],[.72,'rgba(0,0,0,.08)'],[1,'rgba(0,0,0,.45)']]);x.fillRect(-10,-4,20,8);
x.fillStyle=lin(-9,0,9,0,[[0,'rgba(0,0,0,.28)'],[.3,'rgba(0,0,0,0)'],[.8,'rgba(255,255,255,.08)'],[1,'rgba(255,255,255,.14)']]);x.fillRect(-10,-4,20,8);
if(L.fin=='gloss'){f('rgba(255,255,255,.34)',-5.4,-2.3,7.4,.5);f('rgba(255,255,255,.16)',-5.4,-1.7,7.4,.25)}
else if(L.fin=='metal'){x.fillStyle=lin(-9,-3,9,3,[[0,'rgba(255,255,255,.38)'],[.45,'rgba(255,255,255,0)'],[.55,'rgba(0,0,0,.05)'],[1,'rgba(0,0,0,.32)']]);x.fillRect(-10,-4,20,8)}
else if(L.fin=='carbon'){x.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<25;i++)for(let j=0;j<10;j++)if((i+j)&1)x.fillRect(-10+i*.8,-4+j*.8,.8,.8);x.fillStyle='rgba(255,255,255,.1)';x.fillRect(-5.4,-2.3,7.4,.4)}
else if(L.fin=='pearl'){x.fillStyle=lin(-9,-3,9,3,[[0,'rgba(255,215,255,.32)'],[.5,'rgba(255,255,255,0)'],[1,'rgba(120,225,255,.32)']]);x.fillRect(-10,-4,20,8);f('rgba(255,255,255,.26)',-5.4,-2.3,7.4,.45)}
/* 사이드팟 언더컷: 코크병 구간(뒤쪽 안으로 파인 곳) 가장자리를 어둡게 */
x.save();x.strokeStyle=lin(-8,0,-.4,0,[[0,'rgba(0,0,0,.34)'],[.6,'rgba(0,0,0,.28)'],[1,'rgba(0,0,0,0)']]);x.lineWidth=1.3;x.lineJoin='round';x.beginPath();f1Body(x);x.stroke();x.restore();
/* 가장자리 하이라이트 (이미지의 밝은 테두리 선) */
x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=.45;x.lineJoin='round';x.beginPath();f1Body(x);x.stroke();
/* 엔진 커버(등줄기): 뒤로 갈수록 좁아지는 솟은 면 + 하이라이트 + 샤크핀 */
pg('rgba(0,0,0,.17)',[[-9.2,-.5],[-5,-.85],[-2.2,-1.05],[-1.2,-.7],[-1.2,.7],[-2.2,1.05],[-5,.85],[-9.2,.5]]);
f('rgba(255,255,255,.2)',-9,-.32,7.2,.12);f('#0e1014',-8.9,-.11,6.6,.22);f('rgba(255,255,255,.3)',-8.9,-.2,6.6,.07);
/* 엔진 커버 냉각 루버 (사이드팟 윗면 사선 슬릿) */
x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=.13;x.lineCap='round';x.beginPath();
for(const s of[-1,1])for(let i=0;i<5;i++){const X=-2.7-i*.62;x.moveTo(X,s*1.5);x.lineTo(X-.28,s*2.3)}x.stroke();
/* 사이드팟 흡입구: 둥근 검은 입 + 앞쪽 밝은 립 + 안쪽 베인 */
for(const s of[-1,1]){const y0=s<0?-2.4:1.5;rr('rgba(6,8,12,.9)',.5,y0,1.5,.9,.35);rr('rgba(255,255,255,.2)',.5,s<0?y0:y0+.82,1.5,.08,.04);f('rgba(255,255,255,.14)',.5,y0+.1,.1,.7);
 x.strokeStyle='rgba(120,130,150,.35)';x.lineWidth=.07;x.beginPath();x.moveTo(.9,y0+.3);x.lineTo(1.9,y0+.3);x.moveTo(.9,y0+.6);x.lineTo(1.9,y0+.6);x.stroke()}
x.restore();
x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=.3;x.lineJoin='round';x.beginPath();f1Body(x);x.stroke();
/* 7) 바지보드(앞바퀴-사이드팟 사이 공기 정리판) */
x.lineCap='round';for(const s of[-1,1]){x.strokeStyle='#1e2129';x.lineWidth=.24;x.beginPath();x.moveTo(3.3,s*2.2);x.quadraticCurveTo(4.5,s*2.6,5.5,s*3.1);x.moveTo(3.1,s*1.7);x.quadraticCurveTo(4.1,s*2.0,4.8,s*2.4);x.stroke();
 x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=.06;x.beginPath();x.moveTo(3.3,s*2.2-.08);x.quadraticCurveTo(4.5,s*2.6-.08,5.5,s*3.1-.08);x.stroke()}
/* 8) 사이드미러 */
for(const s of[-1,1]){x.strokeStyle='#1d2027';x.lineWidth=.14;x.beginPath();x.moveTo(2.4,s*1.75);x.lineTo(2.25,s*2.45);x.stroke();rr('#20232a',1.65,s<0?-3.05:2.4,1,.62,.25);rr(a,1.75,s<0?-3.0:2.45,.8,.2,.1);f('rgba(255,255,255,.3)',1.75,s<0?-3.0:2.9,.8,.06)}
/* 9) 코크핏 · 헬멧 · 헤일로 · 에어박스 */
x.fillStyle='#090b0f';x.beginPath();x.ellipse(1,0,1.9,1.2,0,0,7);x.fill();x.strokeStyle='#2b2e37';x.lineWidth=.2;x.stroke();
rr('#171a20',-.95,-.85,.55,1.7,.22);/* 헤드레스트 */
/* 선수 개인 헬멧(L.hm: 무늬·색·바이저)이 있으면 그 디자인대로 위에서 본 모습을 그리고, 없으면 팀색 헬멧 */
if(L.hm&&typeof brHelmTop=='function'){brHelmTop(x,L.hm,.9,0,1)}else{
x.fillStyle=p;x.beginPath();x.arc(.9,0,1,0,7);x.fill();x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(1.15,.25,.8,0,7);x.fill();
x.strokeStyle=b;x.lineWidth=.16;x.beginPath();x.moveTo(.2,-.9);x.quadraticCurveTo(.1,0,.2,.9);x.stroke();/* 헬멧 팀색 띠 */
x.fillStyle='#07090c';x.beginPath();x.ellipse(1.55,0,.42,.72,0,0,7);x.fill();
x.fillStyle='rgba(255,255,255,.6)';x.beginPath();x.arc(.45,-.4,.28,0,7);x.fill();
}
{const halo=(c,w,dy)=>{x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-.8,-1.75+dy);x.quadraticCurveTo(2.7,-1.5+dy,2.7,0);x.quadraticCurveTo(2.7,1.5-dy,-.8,1.75-dy);x.moveTo(2.7,0);x.lineTo(3.8,0);x.stroke()};
 halo('#14161b',.6,0);halo('#3b3f4b',.3,0);halo('rgba(255,255,255,.4)',.07,-.08)}
x.fillStyle='#07090c';x.beginPath();x.moveTo(-1,-.8);x.lineTo(-1,.8);x.quadraticCurveTo(-2.7,.8,-2.7,0);x.quadraticCurveTo(-2.7,-.8,-1,-.8);x.fill();x.strokeStyle=b;x.lineWidth=.22;x.stroke();
x.strokeStyle=a;x.lineWidth=.08;x.beginPath();x.moveTo(-1.1,-.9);x.quadraticCurveTo(-2.9,-.9,-2.9,0);x.quadraticCurveTo(-2.9,.9,-1.1,.9);x.stroke();
x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.ellipse(-1.95,-.2,.35,.25,0,0,7);x.fill();
if(D&56)dmClip(x,dmRearCuts(D));
/* 10) 뒷 윙: 빔윙 → 지지대 → 메인 플레인 → 위 플랩(DRS) → 큰 엔드플레이트 */
rr('#1a1d24',-8.7,-3.2,1.0,6.4,.3);f('rgba(255,255,255,.14)',-8.7,-3.2,1.0,.1);f('rgba(0,0,0,.4)',-8.7,3.1,1.0,.1);/* 빔윙 */
f('#23262e',-8.6,-.5,.7,1);/* 뒷 윙 지지대 */
{const rl=(D>>15)&3,rk=WRK[rl],mb=u=>-9.4+.12*sm((u-2.4)/2.2);/* 뒷 윙: 메인 플레인 고정(앞가장자리 직선, 바깥 코드는 짧게), 위 플랩(DRS)이 X-모드에서 눕는다 */
 wpoly(u=>-8.25,mb,4.6,0,a,1);
 wpoly(u=>mb(u)-.06,u=>-10.5+.3*sm((u-2.4)/2.2),4.55,0,b,rk,rl?'rgba(255,255,255,'+(.1+.1*rl)+')':null);
 if(!rl)f('rgba(0,0,0,.3)',-9.5,-4.55,.1,9.1);f('rgba(255,255,255,.28)',-9.9,-4.5,.5*rk+.05,.2)}
rr('#0b0c10',-9.6,-.55,.65,1.1,.22);f('rgba(255,255,255,.22)',-9.5,-.5,.4,.08);/* DRS 구동부 */
for(const s of[-1,1]){const yi=4.75,yo=5.25,E=u=>s*u;/* 엔드플레이트: 앞이 둥글고 뒤가 뒤로 젖혀진 큰 판 + 바닥 풋플레이트 */
 pg('#16181d',[[-8.4,E(yo)],[-8.5,E(yo+.28)],[-10.3,E(yo+.28)],[-10.6,E(yo)]]);
 pg(b,[[-7.95,E(yi)],[-7.85,E(yi+.3)],[-8.15,E(yo)],[-10.2,E(yo)],[-10.9,E(yi+.4)],[-10.85,E(yi)]]);x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=.1;x.stroke();
 f('rgba(255,255,255,.3)',-10.4,s<0?-yi-.1:yi,2.4,.1);f(a,-10.5,s<0?-yi-.3:yi+.14,2.0,.16);f('#16181d',-10.3,s<0?-yi:yi-.14,2.2,.14)}
f('#0b0c10',-10.75,-1,.55,2);f('rgba(255,255,255,.18)',-10.75,-1,.55,.14);/* 후미등 LED 하우징(꺼진 상태) */
for(const y of[-5,5])f('#2a0d10',-10.7,y-.4,1.5,.8);/* 윙 엔드플레이트 보조 후미등 */
if(D&56){x.restore();dmRearEdge(x,D)}
dmBody(x,D,num);
/* 11) 레이스 넘버 */
if(L.num&&num!=null){x.save();x.translate(-4.3,0);x.rotate(Math.PI/2);x.font='bold 2.7px sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineWidth=.8;x.strokeStyle='rgba(0,0,0,.7)';x.strokeText(num,0,0);x.fillStyle='#fff';x.fillText(num,0,0);x.restore()}}
/* ---------- 차체 파손 그림 ----------
   c.dm (정수 비트) — 사고 때 js/incident.js incVis 가 켜고, 피트 수리(incRepair)가 지운다. 리플레이는 RPF 에 'dm' 으로 기록.
   1·2 앞윙 왼쪽·오른쪽 끝 부러짐 / 4 앞윙 통째로 없음 / 8·16 뒷윙 왼쪽·오른쪽 끝 부러짐 / 32 뒷윙 없음
   64·128 사이드팟 왼쪽·오른쪽 긁힘·파손 / 256·512·1024·2048 바퀴 FL·FR·RL·RR 없음 / 4096 심한 그을음·찌그러짐
   차체(윙·긁힘)는 paint 에 D 로 넘겨 스프라이트로 캐시하고, 바퀴는 drawCarWheels 가 매 프레임 그린다 */
const DM_DAMAGE=8191;/* 파손 비트(1~4096) */
/* 윙 동작(액티브 에어로) 비트: 8192·16384 = 앞 윙 단계(0 Z-모드 다운포스 · 1 중간 · 2 X-모드 눕힘), 32768·65536 = 뒷 윙 단계. c.dm 이 아니라 그릴 때 c.xm·c.xg 에서 계산해 합친다(render.js wingBits) */
const DM_BODY=DM_DAMAGE|8192|16384|32768|65536;/* 바퀴 비트는 그림자 때문에 스프라이트에도 넘긴다 */
const WFK=[1,.62,.34],WRK=[1,.6,.3];/* 윙 플랩 코드(앞뒤 길이) 배율: Z-모드 → X-모드 */
/* 윙 그림자(윙 평면 그림자): 부러진 끝·없는 윙·눕힌 플랩을 반영해 g 에 사각형으로 채운다. fy·ry = 앞·뒤 윙 반폭, fx·rx = 앞윙 앞쪽 가장자리 x · 뒷윙 뒤쪽 가장자리 x(기준 폭 fw·rw) */
function dmWingShadow(g,D,fy,ry){const fl=(D>>13)&3,rl=(D>>15)&3,fw=2.7*(1-.45*(1-WFK[fl])),rw=2.3*(1-.45*(1-WRK[rl]));
 /* 클립을 쓰지 않고 윙 사각형의 범위만 줄인다(끝이 부러지면 그 쪽 가장자리를 안쪽 ±3.3 에서 끊음). render.js 의 흐린 그림자는 오프셋 그리기라 클립이 먹지 않는다 */
 const wing=(X,W,y0,y1)=>{g.beginPath();g.rect(X,y0,W,y1-y0);g.fill()};
 if(!(D&4))wing(8.0+(2.7-fw)/2,fw,D&1?-3.3:-fy,D&2?3.3:fy);
 if(!(D&32))wing(-10.55+(2.3-rw)/2,rw,D&8?-3.4:-ry,D&16?3.4:ry)}
function dmRng(seed){let s=(seed|0)*2654435761>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
/* 윙 일부를 잘라낸 채 그린다: 지정한 조각(다각형)을 빼고 그리기 위해 evenodd 클립 */
function dmClip(x,cuts){x.save();x.beginPath();x.rect(-30,-30,60,60);for(const P of cuts){P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()}x.clip('evenodd')}
function dmFrontCuts(D){if(D&4)return[[[7.7,-9],[14,-9],[14,9],[7.7,9]]];const c=[];
 if(D&1)c.push([[7.5,-9],[12,-9],[12,-3.4],[10.2,-3.0],[9.5,-3.9],[8.9,-3.1],[8.3,-3.7],[7.5,-3.2]]);
 if(D&2)c.push([[7.5,9],[12,9],[12,3.4],[10.2,3.0],[9.5,3.9],[8.9,3.1],[8.3,3.7],[7.5,3.2]]);return c}
function dmRearCuts(D){if(D&32)return[[[-14,-9],[-8.45,-9],[-8.45,9],[-14,9]]];const c=[];
 if(D&8)c.push([[-12,-9],[-7.6,-9],[-7.6,-3.2],[-8.6,-3.9],[-9.3,-3.0],[-10.0,-3.8],[-10.8,-3.1],[-12,-3.5]]);
 if(D&16)c.push([[-12,9],[-7.6,9],[-7.6,3.2],[-8.6,3.9],[-9.3,3.0],[-10.0,3.8],[-10.8,3.1],[-12,3.5]]);return c}
/* 부러진 단면: 어두운 카본 파편 선 */
function dmEdge(x,pts){x.save();x.strokeStyle='#0a0b0e';x.lineWidth=.22;x.lineJoin='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=.06;x.stroke();x.restore()}
function dmFrontEdge(x,D){if(D&4)return;if(D&1)dmEdge(x,[[7.9,-3.3],[8.3,-3.7],[8.9,-3.1],[9.5,-3.9],[10.2,-3.0],[10.6,-3.35]]);if(D&2)dmEdge(x,[[7.9,3.3],[8.3,3.7],[8.9,3.1],[9.5,3.9],[10.2,3.0],[10.6,3.35]])}
function dmRearEdge(x,D){if(D&32)return;if(D&8)dmEdge(x,[[-7.9,-3.3],[-8.6,-3.9],[-9.3,-3.0],[-10.0,-3.8],[-10.8,-3.1]]);if(D&16)dmEdge(x,[[-7.9,3.3],[-8.6,3.9],[-9.3,3.0],[-10.0,3.8],[-10.8,3.1]])}
/* 사이드팟 긁힘·그을음: 윤곽 안쪽에만 그린다 */
function dmBody(x,D,num){if(!(D&(64|128|4096)))return;D&=DM_DAMAGE;const r=dmRng((num|0)*31+D);x.save();x.beginPath();f1Body(x);x.clip();
 for(const s of[-1,1]){if(!(D&(s<0?64:128)))continue;
  /* 도장 벗겨져 드러난 카본 */
  x.fillStyle='rgba(150,155,165,.7)';x.beginPath();let X0_=-6.4+r()*1.5;x.moveTo(X0_,s*2.0);for(let i=0;i<6;i++){X0_+=1+r()*.8;x.lineTo(X0_,s*(3.3+r()*.9))}x.lineTo(X0_,s*2.0);x.closePath();x.fill();/* 도장이 벗겨져 드러난 밑바탕 */
  x.fillStyle='rgba(18,20,25,.85)';x.beginPath();let X=-5.6+r()*1.5;x.moveTo(X,s*2.2);for(let i=0;i<7;i++){X+=.9+r()*.7;x.lineTo(X,s*(3.1+r()*1.1))}x.lineTo(X,s*2.2);x.closePath();x.fill();
  /* 긁힌 자국 */
  x.lineCap='round';for(let i=0;i<9;i++){const X0=-6.5+r()*9,Y0=s*(2.3+r()*1.6),L=.8+r()*2.2;x.strokeStyle=r()<.45?'rgba(0,0,0,.7)':'rgba(240,242,248,.85)';x.lineWidth=.1+r()*.14;x.beginPath();x.moveTo(X0,Y0);x.lineTo(X0-L,Y0+s*(r()*.5-.1));x.stroke()}
  /* 찌그러진 가장자리 */
  x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=.3;x.beginPath();let Z=-5.5;x.moveTo(Z,s*3.5);for(let i=0;i<6;i++){Z+=1.2+r()*.5;x.lineTo(Z,s*(3.1+r()*.7))}x.stroke()}
 if(D&4096){/* 심한 충돌: 차체 전체가 그을리고 도장이 뭉개진다 */
  for(let i=0;i<9;i++){x.fillStyle=`rgba(8,8,10,${.2+r()*.3})`;x.beginPath();x.ellipse(-8+r()*15,(r()-.5)*5.2,.8+r()*1.8,.5+r()*1,r()*3,0,7);x.fill()}
  x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=.14;x.lineCap='round';for(let i=0;i<10;i++){const X0=-8+r()*15,Y0=(r()-.5)*5;x.beginPath();x.moveTo(X0,Y0);x.lineTo(X0-1-r()*2,Y0+(r()-.5)*1.5);x.stroke()}
  x.fillStyle='rgba(18,20,25,.8)';x.beginPath();x.moveTo(-4.2,-1.6);x.lineTo(-2.4,-1.3);x.lineTo(-3,.2);x.lineTo(-4.4,-.1);x.closePath();x.fill()}
 x.restore()}
/* 경기 화면용: 같은 그림을 한 번만 그려 캐시(차 20대 × 매 프레임 그리지 않도록) */
const _carCache=new Map();
function carSprite(L,num,D){D=(D|0)&DM_BODY;const k=[L.pat,L.b,L.p,L.a,L.fin,L.num?1:0,num,D,L.hk||''].join('|');let s=_carCache.get(k);if(!s){if(_carCache.size>240)_carCache.clear();const S=10,cv=document.createElement('canvas');cv.width=26*S;cv.height=16*S;const g=cv.getContext('2d');g.translate(cv.width/2,cv.height/2);g.scale(S,S);paint(g,L,num,true,D);s={cv,w:26,h:16};_carCache.set(k,s)}return s}
function paintFast(x,L,num,D){const s=carSprite(L,num,D);x.drawImage(s.cv,-s.w/2,-s.h/2,s.w,s.h)}
/* ---------- 세이프티카: 슈퍼카 (AMG GT R 풍, 탑뷰) ----------
   길이 ≈ 22, 폭 ≈ 12.8(타이어 포함). 앞 +x. 실루엣 · 유리 · 후드 벤트 · 고정 리어윙 · 스플리터 · 지붕 라이트바(앰버 교대 점멸) ·
   헤드라이트/테일라이트 · 앞바퀴 조향. 차체는 한 번 그려 캐시하고, 앞바퀴·라이트만 매 프레임 그린다. */
const SCHW=[[-10.6,3.3],[-9.4,3.95],[-7.4,4.45],[-4.4,4.5],[-1.4,4.15],[1.8,4.05],[4.8,4.3],[7.4,3.95],[9.6,3.4],[10.5,2.9],[11,1.9]];
const SCWH=[[6.6,-4.9,4.2,2.5],[6.6,4.9,4.2,2.5],[-6.4,-5,4.4,2.8],[-6.4,5,4.4,2.8]];
const SCFW=SCWH.filter(q=>q[0]>0);
function paintSC(x){const f=(c,X,Y,W,H)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)},lin=(X0,Y0,X1,Y1,S)=>{const g=x.createLinearGradient(X0,Y0,X1,Y1);S.forEach(([t,c])=>g.addColorStop(t,c));return g},rr=(X,Y,W,H,r)=>{x.beginPath();x.roundRect?x.roundRect(X,Y,W,H,r):x.rect(X,Y,W,H)},GREEN='#22d27a';
/* 그림자 */
x.save();{const[ux,uy]=sunLocal(x,.8,.6);x.translate(ux,uy)}x.fillStyle=shC(.28);x.beginPath();f1Body(x,SCHW);x.rect(-11.2,-3.9,2.4,7.8);for(const[X,Y,l,w]of SCWH)if(X<0)x.rect(X-l/2,Y-w/2,l,w);x.fill();x.restore();
/* 뒷바퀴(차체 아래) */
for(const[X,Y,l,w]of SCWH)if(X<0)f1Wheel(x,X,Y,l,w,0);
/* 차체: 메탈릭 실버 + 원통형 음영 */
x.save();x.beginPath();f1Body(x,SCHW);x.clip();
f(lin(0,-4.6,0,4.6,[[0,'#7b8393'],[.3,'#c3c9d4'],[.5,'#e6e9ef'],[.7,'#c3c9d4'],[1,'#767e8e']]),-12,-5,24,10);
x.fillStyle=lin(0,-4.6,0,4.6,[[0,'rgba(0,0,0,.4)'],[.25,'rgba(0,0,0,.04)'],[.5,'rgba(255,255,255,.22)'],[.75,'rgba(0,0,0,.06)'],[1,'rgba(0,0,0,.42)']]);x.fillRect(-12,-5,24,10);
x.fillStyle=lin(-10.6,0,11,0,[[0,'rgba(0,0,0,.25)'],[.35,'rgba(0,0,0,0)'],[.85,'rgba(255,255,255,.1)'],[1,'rgba(255,255,255,.2)']]);x.fillRect(-12,-5,24,10);
/* 후드: 크리스, 벤트 */
x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=.15;x.beginPath();x.moveTo(4.6,-1.5);x.lineTo(10.2,-1.2);x.moveTo(4.6,1.5);x.lineTo(10.2,1.2);x.stroke();
for(const s of[-1,1]){const Y=s<0?-3.1:2.1;x.fillStyle='#0c0e13';rr(5.7,Y,2.9,1,.25);x.fill();x.strokeStyle='rgba(190,196,208,.75)';x.lineWidth=.12;x.beginPath();for(let k=1;k<4;k++){x.moveTo(5.7+k*.72,Y+.1);x.lineTo(5.7+k*.72,Y+.9)}x.stroke()}
/* 사이드 에어 아웃렛 */
f('#0c0e13',2.7,-4.05,1.6,.3);f('#0c0e13',2.7,3.75,1.6,.3);
/* 녹색 레이싱 스트라이프(후드·트렁크; 지붕은 아래에서) */
f(GREEN,4.4,-.85,6.4,.3);f(GREEN,4.4,.55,6.4,.3);f(GREEN,-9.2,-.85,3.4,.3);f(GREEN,-9.2,.55,3.4,.3);
x.restore();
/* 캐빈: 유리 + 지붕 */
const gl=[[4.1,-2.85],[1.9,-2.5],[-3.4,-2.5],[-5.6,-2.7],[-5.6,2.7],[-3.4,2.5],[1.9,2.5],[4.1,2.85]];
x.beginPath();gl.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=lin(4.3,0,-5.9,0,[[0,'#232c3b'],[.4,'#0d1118'],[1,'#151b26']]);x.fill();x.strokeStyle='#8a92a2';x.lineWidth=.3;x.lineJoin='round';x.stroke();
x.fillStyle='rgba(255,255,255,.2)';x.beginPath();x.moveTo(3.9,-2.7);x.lineTo(3.1,-2.7);x.lineTo(2.3,1.5);x.lineTo(3.1,1.5);x.closePath();x.fill();
rr(-3,-1.95,4.3,3.9,1.2);x.fillStyle=lin(0,-2.2,0,2.2,[[0,'#8d95a5'],[.35,'#d3d8e1'],[.5,'#eef0f4'],[.65,'#d3d8e1'],[1,'#858d9d']]);x.fill();
f(GREEN,-3,-.85,4.2,.3);f(GREEN,-3,.55,4.2,.3);
/* 사이드미러 */
for(const s of[-1,1]){x.fillStyle='#14171d';rr(2.7,s<0?-4.9:4,1.3,.9,.35);x.fill();f('rgba(255,255,255,.3)',2.9,s<0?-4.8:4.1,.7,.15)}
/* 라이트바 하우징(지붕 뒤쪽) — 불빛은 매 프레임 */
x.fillStyle='#0b0d11';rr(-1.9,-2.45,1.2,4.9,.35);x.fill();x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=.12;x.stroke();
x.fillStyle='#4a3105';for(let k=0;k<8;k++){const Y=-2.2+k*.57;x.fillRect(-1.7,Y,.8,.45)}
/* 앞: 스플리터 · 헤드라이트 하우징 */
x.fillStyle='#14161b';rr(10.6,-3.1,.9,6.2,.3);x.fill();f('rgba(255,255,255,.18)',10.6,-3.1,.9,.12);
x.fillStyle='#0d1016';for(const s of[-1,1]){x.beginPath();x.moveTo(8.8,s*2.0);x.lineTo(10.6,s*2.5);x.lineTo(10.6,s*3.05);x.lineTo(8.8,s*2.7);x.closePath();x.fill()}
/* 뒤: 고정 리어윙 + 엔드플레이트 · 테일라이트 하우징 */
x.fillStyle=lin(-10.3,0,-8.8,0,[[0,'#2a2e38'],[.5,'#171a21'],[1,'#0e1015']]);rr(-10.3,-3.75,1.5,7.5,.35);x.fill();f('rgba(255,255,255,.22)',-10.3,-3.75,.18,7.5);
f(GREEN,-10.6,-4.05,2.1,.35);f(GREEN,-10.6,3.7,2.1,.35);f('rgba(0,0,0,.3)',-10.6,-3.7,2.1,.1);
x.fillStyle='#3a0b0e';for(const s of[-1,1])rr(-11.05,s<0?-2.9:1.4,.5,1.5,.2),x.fill();
/* 윤곽선 + 레터링 */
x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=.3;x.lineJoin='round';x.beginPath();f1Body(x,SCHW);x.stroke();
x.save();x.translate(7.6,0);x.font='bold .8px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle='rgba(20,24,32,.55)';x.fillText('SAFETY CAR',0,0);x.restore()}
let _scs=null;
function scSprite(){if(_scs)return _scs;const S=10,cv=document.createElement('canvas');cv.width=30*S;cv.height=18*S;const g=cv.getContext('2d');g.translate(cv.width/2,cv.height/2);g.scale(S,S);paintSC(g);return _scs={cv,w:30,h:18}}
const _glc={};
function glowSprite(r,g,b){[r,g,b]=litTone(r,g,b);const k=r+','+g+','+b;if(_glc[k])return _glc[k];const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,`rgba(${r},${g},${b},.95)`);q.addColorStop(.3,`rgba(${r},${g},${b},.45)`);q.addColorStop(1,`rgba(${r},${g},${b},0)`);c.fillStyle=q;c.fillRect(0,0,64,64);return _glc[k]=cv}
function safetyCar(x,st){const t=performance.now()/1000,ga=x.globalAlpha;
 steerWheels(x,SCFW,st);/* 앞바퀴(차체 아래) */
 const s=scSprite();x.drawImage(s.cv,-s.w/2,-s.h/2,s.w,s.h);
 litDefer(x,x=>{x.save();x.globalCompositeOperation='lighter';litPass(x,()=>{const ga=x.globalAlpha;
 /* 헤드라이트: 흰 LED + 앞으로 퍼지는 빛 */
 for(const sd of[-1,1]){x.globalAlpha=ga*.4;x.drawImage(glowSprite(190,220,255),9.6,sd*2.6-3,7,6);x.globalAlpha=ga;x.fillStyle='rgba(235,245,255,.95)';x.beginPath();x.moveTo(9,sd*2.2);x.lineTo(10.5,sd*2.65);x.lineTo(10.5,sd*2.85);x.lineTo(9,sd*2.5);x.closePath();x.fill()}
 /* 테일라이트(상시 점등) */
 for(const sd of[-1,1]){x.globalAlpha=ga*.6;x.drawImage(glowSprite(255,40,30),-15.5,sd*2.15-3.4,7,6.8);x.globalAlpha=ga;x.fillStyle='rgba(255,70,55,.95)';x.fillRect(-11.05,sd<0?-2.9:1.4,.5,1.5)}
 /* 지붕 라이트바: 앰버, 좌·우 4개씩 교대 점멸(약 3Hz), 사이 간격엔 둘 다 약하게 */
 const ph=(t*3)%1,L=ph<.45,R2=ph>=.5&&ph<.95;
 for(let k=0;k<8;k++){const left=k<4,on=left?L:R2,Y=-2.2+k*.57;if(!on)continue;x.globalAlpha=ga*.75;x.drawImage(glowSprite(255,170,20),-4.1,Y+.22-1.7,4.4,3.4);x.globalAlpha=ga;x.fillStyle='rgba(255,196,60,.98)';x.fillRect(-1.7,Y,.8,.45);x.fillStyle='rgba(255,245,200,.9)';x.fillRect(-1.55,Y+.1,.5,.25)}
 });x.restore()})}

const autoLiv=t=>{let h=0;for(const ch of t.name)h=(h*31+ch.charCodeAt(0))%997;return{pat:1+h%(PAT.length-1),b:t.color,p:'#f2f2f2',a:'#15181d',fin:'gloss',num:true}};
const livOf=(c,col)=>!c?{pat:0,b:col,p:col,a:col,fin:'matte'}:(c.team.liv||(c.team.liv=autoLiv(c.team)));
function drawLiv(cv,L,s,num){const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.save();x.translate(cv.width/2,cv.height/2);x.scale(s,s);paint(x,L,num);x.restore()}
let LV=null;
function livery(){const m=ME();LV={...(m.liv||autoLiv(m))};lvUI()}
function lvDraw(){drawLiv($('#lvp'),LV,16,ME().drivers?1:1);document.querySelectorAll('#pg canvas').forEach((c,i)=>drawLiv(c,{...LV,pat:i,num:false},3));}
function lvSet(k,v){LV[k]=v;if('bpa'.includes(k))lvDraw();else lvUI()}
function lvPal(i){const p=PAL[i];LV.b=p[1];LV.p=p[2];LV.a=p[3];lvUI()}
function lvUI(){const m=ME(),L=LV,sv=m.livs||[],cin=(k,n)=>`${n} <input type="color" value="${L[k]}" oninput="lvSet('${k}',this.value)">`;
$('#app').innerHTML=`<div class="top"><h1>🎨 리버리 디자이너</h1><button onclick="hub()">← 본부</button></div>
<div class="row"><div class="card"><h3>팔레트</h3><div class="cp">${PAL.map((p,i)=>`<button onclick="lvPal(${i})"><span class="dot" style="background:${p[1]}"></span><span class="dot" style="background:${p[2]}"></span>${p[0]}</button>`).join('')}</div>
<h3>색상</h3><div class="cp">${cin('b','바디')} ${cin('p','패턴')} ${cin('a','포인트')}</div>
<h3>마감 · 번호</h3><div class="cp">${[['gloss','광택'],['matte','무광'],['metal','메탈'],['carbon','카본'],['pearl','펄']].map(([k,n])=>`<button class="${L.fin==k?'on':''}" onclick="lvSet('fin','${k}')">${n}</button>`).join('')}<button class="${L.num?'on':''}" onclick="lvSet('num',${!L.num})">번호 ${L.num?'표시':'숨김'}</button></div>
<h3>패턴 (${PAT.length}종)</h3><div id="pg" class="pgrid">${PAT.map((n,i)=>`<canvas width="64" height="36" title="${n}" class="${L.pat==i?'on':''}" onclick="lvSet('pat',${i})"></canvas>`).join('')}</div></div>
<div class="card"><h3>미리보기 · ${PAT[L.pat]}</h3><canvas id="lvp" width="400" height="200"></canvas>
<div class="cp" style="margin-top:12px"><input id="lvn" placeholder="저장 이름" maxlength="14" style="width:130px"><button onclick="lvSave()">저장 목록에 추가</button><button onclick="tiSuggest()">🎲 이번 시즌 추천</button><button onclick="lvRand()">🎲 랜덤 디자인</button><button class="big" onclick="lvApply()">이 리버리 적용</button></div>
<h3>저장된 리버리 (${sv.length}/6)</h3>${sv.length?sv.map((v,i)=>`<div class="pr"><canvas id="sv${i}" width="64" height="36" style="width:64px"></canvas><b>${v.name}</b><button onclick="lvLoad(${i})">불러오기</button><button onclick="lvDel(${i})">삭제</button></div>`).join(''):'<p class="mut">저장된 리버리가 없습니다.</p>'}
<p class="mut">적용하면 내 팀의 레이스 차량·미니맵·피트 박스 색에 반영됩니다.</p></div></div>`;
lvDraw();sv.forEach((v,i)=>drawLiv($('#sv'+i),{...v,num:false},3))}
function lvRand(){const r=n=>Math.floor(Math.random()*n),pk=a=>a[r(a.length)],c=()=>'#'+[0,0,0].map(()=>(30+r(210)).toString(16).padStart(2,'0')).join('');
 LV.pat=1+r(PAT.length-1);LV.p=pk(['#f2f2f2','#15181d','#ffcc00',c()]);LV.a=pk(['#15181d','#f2f2f2','#e5242b',c()]);LV.fin=pk(['gloss','gloss','matte','metal','carbon','pearl']);lvUI()}
function lvSave(){const m=ME();m.livs||=[];m.livs.unshift({...LV,name:($('#lvn').value||PAT[LV.pat]).replace(/[<>&"']/g,'')});m.livs=m.livs.slice(0,6);save();lvUI()}
function lvLoad(i){LV={...ME().livs[i]};delete LV.name;lvUI()}
function lvDel(i){ME().livs.splice(i,1);save();lvUI()}
function lvApply(){const m=ME();m.liv={...LV};m.color=LV.b;save();hub()}
/* ---------- pit crew animation ---------- */
const lerp=(a,b,f)=>a+(b-a)*Math.max(0,Math.min(1,f)),ease=f=>{f=Math.max(0,Math.min(1,f));return f*f*(3-2*f)};
/* 인물(거의 탑뷰 + 살짝 입체): 원점 = 발. 몸통을 바닥에서 조금 띄워 옆면이 살짝 보이게 그린다.
   o: a 바라보는 방향(rad), shirt·pants·skin·hair, helmet(있으면 머리카락 대신), arm 0(내림)~1(머리 위), noArms, stripe(조끼 띠) */
const FIGZ={body:2.2,head:3.6};
function figArm(x,a,sd,q,shirt,skin){const sa=a+sd*Math.PI/2,sx=Math.cos(sa)*2.9,sy=Math.sin(sa)*2.9-FIGZ.body,
  d=a+sd*(1.45-.55*q),L=1.2+4*q,hx=sx+Math.cos(d)*L,hy=sy+Math.sin(d)*L-q*2.8;
 x.lineCap='round';x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=2;x.beginPath();x.moveTo(sx,sy);x.lineTo(hx,hy);x.stroke();x.strokeStyle=shirt;x.lineWidth=1.35;x.stroke();
 x.fillStyle=skin;x.beginPath();x.arc(hx,hy,.9,0,7);x.fill();return[hx,hy]}
function figPaint(x,o){const a=o.a||0,c=Math.cos(a),s=Math.sin(a),E=(px,py,rx,ry,col)=>{x.fillStyle=col;x.beginPath();x.ellipse(px,py,rx,ry,a,0,7);x.fill()},D=(px,py,r,col)=>{x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,7);x.fill()};
 {const[ux,uy]=sunLocal(x,1.02,.77);E(ux,uy,2.6,3.6,shC(.28))}
 E(0,0,2,2.9,o.pants||'#2b3140');E(0,-FIGZ.body/2,2.2,3.2,o.pants||'#2b3140');
 E(0,-FIGZ.body,2.4,3.6,o.shirt);x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=.45;x.stroke();
 if(o.stripe){x.save();x.translate(0,-FIGZ.body);x.rotate(a);x.fillStyle=o.stripe;x.fillRect(-.9,-3.3,.7,6.6);x.restore()}
 let hands=null;if(!o.noArms){const q=o.arm||0;hands=[figArm(x,a,-1,o.armA??q,o.shirt,o.skin),figArm(x,a,1,o.armB??q,o.shirt,o.skin)]}
 const hy=-FIGZ.head;D(0,hy,2.05,o.skin);
 if(o.helmet){D(-c*.25,hy-s*.25,2.1,o.helmet);x.fillStyle='#1b2430';x.beginPath();x.moveTo(c*.3,hy+s*.3);x.arc(0,hy,2.1,a-.7,a+.7);x.closePath();x.fill()}
 else D(-c*.5,hy-s*.5,1.75,o.hair);
 x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=.4;x.beginPath();x.arc(0,hy,2.1,0,7);x.stroke();return hands}
/* 피트 크루: 회전된 피트 좌표의 (px,py) 를 화면 위치로 바꿔 Q 에 모았다가, 먼 사람부터 세워 그린다. (fx,fy) = 바라볼 곳 */
function man(Q,x,px,py,col,hold,sz=1,fx=px,fy=0){const m=x.getTransform(),a=m.transformPoint(new DOMPoint(px,py)),b=m.transformPoint(new DOMPoint(fx,fy));
 Q.push({x:a.x,y:a.y,z:Math.hypot(m.a,m.b),a:Math.atan2(b.y-a.y,b.x-a.x),col,hold,sz})}
function crewDraw(x,Q){Q.sort((a,b)=>a.y-b.y);for(const c of Q){const s=c.z*c.sz,fx=Math.cos(c.a),fy=Math.sin(c.a);x.save();x.setTransform(s,0,0,s,c.x,c.y);
  const g=c.sg,hd=figPaint(x,{shirt:c.col,pants:c.col,skin:'#e0a878',helmet:'#f4f4f2',a:c.a,arm:c.hold?.15:0,armA:g&&g.aA,armB:g&&g.aB,stripe:'#f4f4f2'});
  if(g)lolli(x,g,hd[1]);
  else if(c.hold==='stop'||c.hold==='go'){const hx=fx*4,hy=fy*4-2;x.strokeStyle='#cfd3d8';x.lineWidth=.8;x.beginPath();x.moveTo(hx,hy);x.lineTo(hx,hy-5.5);x.stroke();
   x.fillStyle=c.hold==='go'?'#30d158':'#ff3b30';x.beginPath();x.arc(hx,hy-7,2.3,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=.5;x.stroke()}
  else if(c.hold){x.fillStyle=c.hold;x.beginPath();x.arc(fx*4,fy*4-2.2,1.1,0,7);x.fill()}
  x.restore()}Q.length=0}
/* ---------- 롤리팝 신호수 (팀별 상태 · 부드럽게 이동/올림/뒤집기) ----------
   상태는 팀마다 따로 (SG.m). 박스 앞에 서서 차가 들어오면 서서히 판을 올리고(정지), 작업이 끝나면 판을 뒤집어 초록(출발)으로 바꾸며
   차 진로 밖으로 비켜선다. 차량 뒷부분이 박스 구역을 완전히 벗어날 때까지 초록 신호를 흔들어 유지한 뒤 판을 내리고 대기 위치로 돌아간다. */
const SGP={stop:[31,-3],go:[30,11],idle:[24,7.5],carL:24.2,rate:7,flipT:.16,goAt:.88,chkAt:.7};
const SG={r:null,m:new Map()};
function sigState(t){if(SG.r!==R){SG.r=R;SG.m=new Map()}let s=SG.m.get(t.name);if(!s){s={t:R.t,x:SGP.idle[0],y:SGP.idle[1],lx:SGP.idle[0],ly:-60,up:0,flip:0,ph:0,ln:0,aA:0,aB:0};SG.m.set(t.name,s)}return s}
/* 차량이 박스 구역(가로 폭 2h)을 완전히 벗어났나 — 차 뒤끝이 박스 앞 경계를 지나야 true */
function boxCleared(c,h){return c.box==null||(c.d-c.box)*GS-SGP.carL/2>h}
function sigUpdate(S,car,mode,f,sd,thr){const dt=Math.max(0,Math.min(.1,R.t-S.t));S.t=R.t;const k=1-Math.exp(-SGP.rate*dt);
 let up=0,tx,ty,spd=.5,ln=0,amp=0,lkx,lky;const P=SGP[mode]||SGP.idle;tx=P[0];ty=P[1];
 if(mode==='stop'||mode==='go'){up=1;const dist=car&&car.ps==1&&car.box!=null?(car.box-car.d)*GS:0;
  if(mode==='stop'){const far=Math.max(0,Math.min(1,(dist-110)/90));up=1-.45*far;spd=1.2+1.8*far;ln=-2.2;amp=.35+1.9*far}/* 멀리서는 판을 낮게 크게 흔들어 신호 → 가까워지면 높이 들고 고정 */
  else{spd=11;ln=1.4;amp=3.4}}
 const cx=car&&car.box!=null?(car.d-car.box)*GS:0,cy=car?(car.off-92*sd)*sd:-60;
 if(mode==='idle'){lkx=S.x;lky=-60}else{lkx=cx;lky=cy}
 /* 보내기 전 뒤쪽 확인: 작업이 끝나갈 때 피트 레인 뒤(진입 쪽)를 돌아보고, 접근 차가 있으면 그 차를 보며 정지판 유지 */
 if(car&&car.ps==2&&f>SGP.chkAt&&(thr||mode==='stop')){if(thr){lkx=(thr.d-car.box)*GS;lky=(thr.off-92*sd)*sd}else{lkx=-140;lky=-40}}
 S.x+=(tx-S.x)*k;S.y+=(ty-S.y)*k;S.lx+=(lkx-S.lx)*Math.min(1,k*1.5);S.ly+=(lky-S.ly)*Math.min(1,k*1.5);
 S.up+=(up-S.up)*Math.min(1,dt*(up>S.up?5:3.5));
 const ft=mode==='go'?1:0;S.flip+=Math.max(-dt/SGP.flipT,Math.min(dt/SGP.flipT,ft-S.flip));
 S.ph+=dt*spd;S.ln+=((ln+Math.sin(S.ph)*amp)*S.up-S.ln)*Math.min(1,dt*18);
 S.aB=.3+.7*S.up+(mode==='go'?.12*Math.sin(S.ph):0);S.aA=.1+.3*S.up}
function sigPush(Q,x,S,col){const m=x.getTransform(),a=m.transformPoint(new DOMPoint(S.x,S.y)),b=m.transformPoint(new DOMPoint(S.lx,S.ly)),e=m.transformPoint(new DOMPoint(S.x+1,S.y)),z=Math.hypot(m.a,m.b)||1;
 Q.push({x:a.x,y:a.y,z,a:Math.atan2(b.y-a.y,b.x-a.x),col,hold:null,sz:1,sg:{up:S.up,flip:S.flip,ln:S.ln,aA:S.aA,aB:S.aB,ex:[(e.x-a.x)/z,(e.y-a.y)/z]}})}
/* 손에 쥔 롤리팝: 막대 + 원판. 판은 빨강(정지)↔초록(출발)으로 가로로 뒤집히며 바뀐다 */
function lolli(x,g,h){if(g.up<.04||!h)return;const hx=h[0],hy=h[1],U=g.up,len=2.6+5*U,tx=hx+g.ex[0]*g.ln,ty=hy-len+g.ex[1]*g.ln*.5,r=3*(.7+.3*U),al=Math.min(1,U*3);
 x.save();x.globalAlpha=al;x.strokeStyle='#cfd3d8';x.lineWidth=.8;x.lineCap='round';x.beginPath();x.moveTo(hx,hy);x.lineTo(tx,ty);x.stroke();
 const sx=Math.max(.07,Math.abs(Math.cos(g.flip*Math.PI))),go=g.flip>=.5;x.translate(tx,ty);x.scale(sx,1);
 x.fillStyle=go?'#30d158':'#ff3b30';x.beginPath();x.arc(0,0,r,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=.55;x.stroke();
 if(sx>.45){x.strokeStyle='#fff';x.fillStyle='#fff';x.lineWidth=.75;if(go){x.beginPath();x.moveTo(-1.4,.8);x.lineTo(0,-1);x.lineTo(1.4,.8);x.stroke()}else x.fillRect(-1.5,-.5,3,1)}
 x.restore()}
function tyre(x,px,py,col){x.fillStyle='#151515';x.beginPath();x.arc(px,py,2.7,0,7);x.fill();x.strokeStyle=col;x.lineWidth=.8;x.beginPath();x.arc(px,py,1.9,0,7);x.stroke()}
function drawPit(x){const W=[[6.8,-5.2],[6.8,5.2],[-7,-5.2],[-7,5.2]];/* 그려지는 바퀴 위치 */
G.teams.forEach((t,ti)=>{const PL=pitG(),sd=PL.side,s=PL.c+(ti-(G.teams.length-1)/2)*PS/GS,cars=R.cars.filter(c=>c.team===t&&!c.serve),/* 페널티 이행 중인 차에는 크루가 나오지 않는다 */sv=cars.find(c=>c.ps==2),inc=cars.find(c=>c.ps==1),h0=(PS-4)/2,out=cars.find(c=>c.ps==3&&!c.dnf&&!boxCleared(c,h0));
/* 차가 들어오는/서 있는 박스는 테두리를 밝히고, 정차 중이면 진행 막대를 채운다 */
if(sv||inc||out){const q=pt(s,0),h=(PS-4)/2;x.save();x.translate(q[0],q[1]);x.rotate(q[2]);x.scale(1,sd);x.strokeStyle=t.color;x.globalAlpha=.3+.2*Math.sin(R.t*9);x.lineWidth=5;x.strokeRect(-h,77.5,h*2,31.5);x.globalAlpha=1;x.lineWidth=1.8;x.strokeRect(-h,77.5,h*2,31.5);
 if(sv){x.fillStyle='#30d158';x.fillRect(-h,109.5,h*2*Math.max(0,Math.min(1,1-sv.pitT/sv.pitT0)),2)}x.restore()}
let base=s,off=92*sd;if(sv){base=sv.d;off=sv.off}const p=pt(base,off);x.save();x.translate(p[0],p[1]);x.rotate(p[2]);x.scale(1,sd);const col=t.color;
 const txt=(v,a,b)=>{x.save();x.translate(a,b);x.scale(1,sd);x.fillText(v,0,0);x.restore()};
const Q=[],S=sigState(t),sc=out||sv||inc,sf=sv&&sv.pitT0>0?1-sv.pitT/sv.pitT0:0,thr=sv&&sf>SGP.chkAt?pitBehind(sv):null,smode=!sc?'idle':out?'go':sv?(sf>SGP.goAt&&!thr?'go':'stop'):'stop';/* 나가는 차가 박스를 완전히 벗어날 때까지 초록 우선 */
sigUpdate(S,sc,smode,sf,sd,thr);
if(!sv&&!inc){for(let i=0;i<5;i++)man(Q,x,-16+i*8,i%2?6.5:8.5,col,null,.85,-16+i*8,-60);sigPush(Q,x,S,col);crewDraw(x,Q);x.restore();return}
const f=sv?1-sv.pitT/sv.pitT0:0,err=sv&&sv.pitErr,nt=sv?TIRE[sv.nt].c:'#999',ot=sv?TIRE[sv.oldT||sv.tire].c:'#999';
const jin=sv?ease(f/.12):0,jout=sv?ease((f-.9)/.1):0,lift=jin*(1-jout);
man(Q,x,lerp(23,16,jin)+jout*6,0,col,'#ddd',1,0,0);man(Q,x,lerp(-23,-16,jin)-jout*6,0,col,'#ddd',1,0,0);
if(lift>.05){x.strokeStyle='#ccc';x.lineWidth=1.2;x.beginPath();x.moveTo(17,0);x.lineTo(13,0);x.moveTo(-17,0);x.lineTo(-13,0);x.stroke()}
W.forEach(([wx,wy],i)=>{const wd=Math.sign(wy),slow=err&&i==0,e1=slow?.62:.42,e2=slow?.88:.78,gx=wx,gy=wy+wd*4,
off1=ease((f-.14)/(e1-.14)*2),on1=ease((f-(e1+.02))/(e2-e1-.02));
if(sv&&f<e2+.05&&off1>0)tyre(x,lerp(wx,wx-6,off1),lerp(wy,wy+wd*13,off1),ot);
if(sv&&on1<1)tyre(x,lerp(wx+5,wx,on1),lerp(wy+wd*13,wy,on1),nt);
man(Q,x,gx,gy+Math.sin(R.t*30+i)*(sv&&f>.14&&f<e2?.5:0),col,'#888');man(Q,x,lerp(wx+5,wx+4,on1),wy+wd*(on1>.95?10:13),col);
if(slow&&f>.4&&f<e2){x.fillStyle='#ff3b30';x.font='bold 9px sans-serif';x.textAlign='center';txt('!',gx,gy-wd*7+3)}});
sigPush(Q,x,S,col);crewDraw(x,Q);
if(sv){x.scale(1,sd);x.rotate(-p[2]);x.fillStyle='rgba(10,14,24,.85)';x.fillRect(-15,-31,30,10);x.fillStyle=err?'#ff8a80':'#fff';x.font='bold 7px sans-serif';x.textAlign='center';x.fillText(sv.pw>0?'PEN '+(sv.pw*K).toFixed(1)+'s':((sv.pitT0-sv.pitT)*K).toFixed(1)+'s',0,-23.5)}
x.restore()})}
/* ---------- broadcast UI ---------- */
/* DOM 갱신 최소화: 문자열이 이전과 같으면 아무것도 하지 않는다 (일시정지·정체 구간에서 innerHTML 재생성·레이아웃 제거). 이 요소들은 mon() 만 쓴다 */
const setH=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h}},setT=(e,t)=>{if(e&&e._t!==t){e._t=t;e.textContent=t}};
function mon(){const o=order(),l=o[0];{const lp=$('#lp');if(!lp.firstChild)lp.innerHTML='<b class="lapn"></b><span class="wx"></span>';setT(lp.firstChild,'LAP '+Math.min(LAPS,l.lap)+' / '+LAPS);setT(lp.lastChild,WX(R.rain,R.cl)+(R.rain>.03?' '+mmFmt(wxMM(R.rain))+' (누적 '+mmTx(R.mmL.reduce((a,b)=>a+(b||0),0))+')':'')+' · 노면 '+Math.round(R.tt)+'°')}
setH($('#fl'),['<span class="fg g">● GREEN</span>','<span class="fg y">● YELLOW FLAG</span>','<span class="fg s">● SAFETY CAR</span>','<span class="fg s">● VIRTUAL SC</span>'][R.flag]+marshHud()+(R.msgT>R.t?' <span class="mut">'+R.msg+'</span>':''));
const _B=document.body.classList,noTw=_B.contains('notw'),noSt=noTw||_B.contains('nost'),noTel=_B.contains('noside');/* CSS 가 display:none 으로 숨기는 패널은 HTML 도 만들 필요가 없다 (모바일 기본값) */
if(!noTw){const bm=o.findIndex(c=>!c.dnf&&lapped(c,l)),fo=o.findIndex(c=>c.dnf);/* fo: 첫 번째 아웃(DNF·DSQ) 차량 — 그 위에 구분선 */
setH($('#tw'),'<table><colgroup><col style="width:22px"><col style="width:4px"><col style="width:46px"><col style="width:50px"><col style="width:62px"><col></colgroup>'+o.map((c,i)=>{let g=c.dnf?`<b class="dnfx">${c.dsq?'DSQ':'DNF'}</b>`:'–',gv=99;if(!c.dnf&&!c.fin){if(!i)g='LAP '+Math.min(LAPS,c.lap);else{const ref=R.gm?l:o[i-1],df=ref.d-c.d;gv=df/Math.max(c.v,80)*K;g=df>=TL*.98?'+'+Math.floor(df/TL)+'L':'+'+gv.toFixed(1)}}
return`<tr data-i="${R.cars.indexOf(c)}" class="${c.pl?'me':''} ${c===R.sel?'sel':''} ${i===bm?'bm':''} ${c.dnf?'out':''} ${i===fo?'ofst':''}"${i===bm?' title="점선 아래: 선두에게 1랩 이상 뒤진 차량"':''}><td>${i+1}<td style="background:${c.team.color};padding:0;width:4px"><td><b title="${E(c.drv.name)} · ${E(c.team.name)}">${c.code}</b>${c.pl&&c.pv&&(c.fl||c.dnf||partMin(c)<PRT.slow)?`<span style="color:${c.fl||partMin(c)<PRT.fail?'#e5604d':'#f5d142'};font-size:12px" title="부품 경고">⚠</span>`:''}${c.ot?'<span style="color:#6fd3ff" title="오버테이크 모드">⚡</span>':c.xm?'<span style="color:#4cc38a;font-size:12px" title="X-모드">X</span>':''}<td style="color:${gv<1&&!R.gm?'#4cc38a':'inherit'}">${g}<td>${tg(c)}<span title="${c.age}랩 사용">${lifeTx(life(c),0)}</span><td>${c.dnf?'':c.sc.map(s=>`<i class="sec" style="background:${SCC[s]||'#444'}"></i>`).join('')}</tr>`}).join('')+'</table>')}
if(!noSt){const bp=Math.min(99,...R.cars.flatMap(c=>c.pits.map(x=>x.t)));
setH($('#st'),'<table>'+o.map(c=>{let s='',k='';
if(c.dnf){s=c.dsq?'DSQ':'DNF';k='#e5604d'}else if(c.fin){s='🏁';k='#4cc38a'}else if(c.stopT>0){s='STOP';k='#f5d142'}else if(c.ps==2){if(c.pw>0){s='PEN '+(c.pw*K).toFixed(1);k='#ff9a4d'}else{s='BOX '+((c.pitT0-c.pitT)*K).toFixed(1);k='#ffa500'}}else if(c.pitShow>R.t&&c.lastPit){s=c.lastPit.toFixed(2)+'s';k=c.lastPit<=bp?'#b266ff':'#4cc38a'}else if(c.ps||c.inPit){s='PIT';k='#6fd3ff'}else if(c.bfC){s='⚑ 양보';k='#4aa3ff'}else if(c.dts&&c.dts.length){s=c.dts[0].k=='DT'?'DT':'S&G';k='#ff5a4d'}else if(c.cut==RULES.cut.free&&c.cut>0){s='🏴 흑백기';k='#e8ecf4'}else if(c.pen){s='+'+c.pen+'s';k='#ff9a4d'}
return`<tr data-i="${R.cars.indexOf(c)}" class="${c.pl?'me':''} ${c===R.sel?'sel':''}"><td>${s?`<span class="stc${c.dnf?' out':''}" style="color:${k||'inherit'}">${s}</span>`:''}${c.w2w>R.t&&!c.dnf?`<span class="w2w" style="border-color:${c.w2wR?c.w2wR.team.color:'#ff7a7a'}" title="휠투휠${c.w2wR?' — #'+c.w2wR.num+' '+c.w2wR.code+' 와(과) 나란히':''}">⚔️</span>`:''}</tr>`}).join('')+'</table>')}
const sig=R.pl.map(c=>[c.em,c.mode,c.nt,c.pit,c.tire,c.stops,c.fin,c.dnf,(c.dts||[]).length].join()).join('|')+(R.ctab||=['mode','mode']).join();
if(sig!==R.sig){R.sig=sig;const sg=(a,fn,cur)=>`<div class="sg">${a.map(([k,n])=>`<button data-k="${k}" class="${cur==k?'on':''}" onclick="${fn(k)}">${n}</button>`).join('')}</div>`;
const EMN=[['auto','자동'],['atk','공격'],['str','부스트'],['off','충전']],dot=k=>`<i class="tdot" style="background:${TIRE[k].c}"></i>${k}`;
$('#ctl').innerHTML='<div id="spc"></div><div class="ctb">'+R.pl.map((c,i)=>`<span style="border-top-color:${c.team.color}"><button id="tab${i}" onclick="ctlOpen(${i})">#${c.num} ${c.code} <i></i></button><button class="camc" id="mcam${i}" onclick="camCar(${i})" aria-label="#${c.num} 차량 시점">📷</button></span>`).join('')+'<button id="tabs" onclick="ctlOpen(\'s\')"></button></div><div class="cg">'+R.pl.map((c,i)=>{const t=R.ctab[i],cell=(k,n,v)=>`<button class="cc ${t==k?'sel':''}" onclick="R.ctab[${i}]='${k}';mon()"><small>${n}</small><b>${v}</b></button>`,row=(k,h)=>t==k?`<div class="cr">${h}</div>`:'';
return`<div class="cd" style="border-top-color:${c.team.color}"><div class="ch"><span class="cn">#${c.num} ${c.code}<span class="cfn">/${E(c.drv.name)}</span></span>${tg(c)}<button class="camc" id="cam${i}" onclick="camCar(${i})" title="이 차량 시점으로 보기 (다시 누르면 전체 화면)" aria-label="#${c.num} 차량 시점">📷</button><span class="cm" id="m${i}"></span></div><div class="cs" id="w${i}"></div>
<div class="cq"><div class="cr"><span class="cl">주행</span>${sg(Object.keys(MODE).map(k=>[k,MODE[k].n]),k=>`R.pl[${i}].mode!='${k}'&&pwCmd(${i},'mode','${k}')`,c.mode)}<button class="pitb ${c.pit?'on':''}" onclick="pwCmd(${i},R.pl[${i}].pit?'stay':'box')" ${c.fin?'disabled':''}>${c.dts&&c.dts.length?(c.pit?'이행 예약':'페널티 이행'):c.pit?'피트 예약':'피트인'}</button></div><div class="cr"><span class="cl">에너지</span>${sg(EMN,k=>`R.pl[${i}].em!='${k}'&&pwCmd(${i},'em','${k}')`,c.em)}</div><div class="cr"><span class="cl">다음 타이어</span>${sg(Object.keys(TIRE).map(k=>[k,dot(k)]),k=>`R.pl[${i}].nt!='${k}'&&pwCmd(${i},'nt','${k}')`,c.nt)}</div></div></div>`}).join('')+'</div>'}
camUi();refreshGr();R.pl.forEach((c,i)=>{const e=$('#w'+i),m=$('#m'+i);
if(e){const bad=c.pv?Object.keys(PRT.list).filter(n=>c.fl&&c.fl[n]||c.pv[n]<PRT.slow).map(n=>PNK[n]+' '+(c.fl&&c.fl[n]?'고장':Math.floor(c.pv[n]))):[];
setH(e,`<span class="st"><i>배터리</i><b>${Math.round(c.bat)}%</b></span><span class="st"><i>타이어</i><b>${lifeTx(life(c))} <u>${tyLeft(c)}</u></b></span><span class="st gpc"><i>간격</i>${gapTx(c)}</span><span class="st"><i>피트</i><b>${c.stops}회</b></span>`+(bad.length?`<span class="st warn">⚠ ${bad.join(' · ')}</span>`:''))}
if(m){const a=[];if(c.stops<RULES.pit.min&&!c.fin)a.push('<b style="color:#ff9a4d">의무 피트 필요</b>');if(!cmpOK(c)&&!c.fin)a.push('<b style="color:#ff9a4d">다른 컴파운드 필요</b>');if(c.pen)a.push('<b style="color:#ff9a4d">미이행 페널티 +'+c.pen+'초'+(c.pit?' (이번 피트에서 이행)':' (피트인 시 이행)')+'</b>');if(c.dts&&c.dts.length){const s=c.dts[0];a.unshift('<b style="color:#ff5a4d">'+SANC[s.k]+' 대기 · 남은 기회 '+s.left+(R.flag>=2?' (SC·VSC 중 불가)':'')+'</b>')}if(c.srv)a.push('이행 '+c.srv+'초');if(c.lastPit)a.push('직전 피트 '+c.lastPit.toFixed(1)+'s');if(c.sp&&c.sp.some(s=>!s.done))a.push('계획 '+c.sp.filter(s=>!s.done).map(s=>'L'+s.l+'→'+s.t).join(' '));setH(m,a.join(' · '))}});
/* 자동 오버테이크가 지금 쓰는 모드를 점선으로 표시 */
R.pl.forEach((c,i)=>document.querySelectorAll('#ctl .cd:nth-child('+(i+1)+') button[data-k]').forEach(b=>{if(['atk','str','off'].includes(b.dataset.k))b.classList.toggle('au',c.em=='auto'&&!c.fin&&!c.dnf&&b.dataset.k==c.am)}));
const B2=(v,col)=>`<span class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%;background:${col}"></i></span>`;
if(!noTel)setH($('#tel'),R.pl.map((s,i)=>{const kmh=Math.round(kmhOf(s.v)),gear=Math.max(1,Math.min(8,Math.ceil(s.v/24))),
 chg=s.ot?`<span class="cp2" style="color:#6fd3ff">${s.otK<1?'부스트':'오버테이크'}</span>`:s.brk>0?'<span class="cp2" style="color:#4cc38a">충전</span>':'',
 aero=`<span class="cp2" style="color:${s.xm?'#4cc38a':'#9fb0c8'}">${s.xm?'X-모드':'Z-모드'}</span>`,
 det=s.tl!=null&&s.tlT>0?'<span class="cp2" style="color:#c792ff">우회 경로</span>':'',
 air=(s.tow||0)>.05?'<span class="cp2" style="color:#6fd3ff">슬립스트림</span>':s.dirty>.05?'<span class="cp2" style="color:#ff9a4d">더티 에어</span>':'';
 return`<div class="tl"><div class="t2-h"><b class="dn">D${i+1}</b><b>${s.code}</b><span class="mut">#${s.num} ${s.drv.name}</span></div>
<div class="t2-sp"><b>${kmh}</b><small>km/h</small><span class="gr">G${gear}</span></div>
<div class="t2-r"><i>THR</i>${B2(s.thr,'#4cc38a')}<b>${Math.round(s.thr)}</b></div>
<div class="t2-r"><i>BRK</i>${B2(s.brk,'#e5604d')}<b>${Math.round(s.brk)}</b></div>
<div class="t2-c">${chg}${aero}${det}${air}</div>
<div class="mut t2-s">횡 ${(s.gLatG||0).toFixed(1)}G · 종 ${(s.gLon||0).toFixed(1)}G · 연료 ${Math.round(s.fuelKg||0)}kg${(s.fat||0)>.25?' · 피로':''}</div>
<div class="mut t2-s">직전 ${s.last?ft(s.last):'–'} · 베스트 ${s.best?ft(s.best):'–'}</div></div>`}).join(''))}
/* ---------- graphs ---------- */
const GT=[['lap','랩타임'],['wear','타이어 잔량'],['pos','순위'],['gap','리더와 격차'],['wx','날씨·강수량'],['tmp','노면 온도'],['evo','트랙 에볼루션']];
const gtabs=(pf,fn)=>GT.map(([k,n])=>`<button id="${pf}_${k}" class="${k=='lap'?'on':''}" onclick="${fn}('${k}')">${n}</button>`).join(' ');
const fcHTML=cp=>{const w=wxInfo(),c=clim(TK()),tot=wxTotalMM(),mx=Math.max(1,...G.plan.map(wxMM));
 return`<div class="fc" style="height:104px">${G.plan.map((v,i)=>{const L=WXL[wxLvF(i+1)],mm=wxMM(v),h=v>0?6+Math.sqrt(mm/mx)*40:4+L.c*10;
  return`<div title="랩 ${i+1} · ${L.n}${mm?' · '+mmFmt(mm):''} · 구름 ${Math.round(L.c*100)}% · 노면 ${Math.round(wxFore(i+1))}°"><b>${L.ic}</b><i style="height:${h}px;background:${L.col}"></i><span>${i+1}</span><span style="color:#ffb27a">${Math.round(wxFore(i+1))}°</span><span style="color:#7fb8ff;font-size:12px">${mm?mm<10?mm.toFixed(1):Math.round(mm):'·'}</span></div>`}).join('')}</div>
 ${cp?`<p class="mut" style="font-size:12px;margin:2px 0">주황 = 예상 노면 온도 · 파랑 = mm/h · 예보 오차 약 ${w.e}%</p>`:`<p class="mut">랩별 날씨 예보 (아이콘 = 날씨 단계, 주황 숫자 = 예상 노면 온도, 파란 숫자 = 강수량 mm/h). 날씨 예보가 틀릴 확률 약 ${w.e}%</p>`}
 <p class="mut" style="font-size:12px">경기 중 예상 강수량 합계 <b>${tot<.05?'0':tmFmt(tot)}mm</b> · 🌡 예보 기온 ${w.air.toFixed(0)}°C (±${w.te}°) · ☀ 일사량 ${Math.round(w.sun*100)}% · 📡 기상 레이더 Lv ${w.lv} (시설에서 업그레이드) · 서킷 기후 <b>${climLabel(c.r)}</b> (주말 비 확률 약 ${Math.round(c.r*100)}%)</p>
 ${cp?'':`<p class="mut" style="font-size:12px">${WXL.map(L=>`${L.ic} ${L.n}`).join(' · ')} · 비 세기: 이슬비 ≈1 · 약한 비 ≈3 · 비 ≈7 · 강한 비 ≈15 · 폭우 25mm/h</p>`}`};
const tmFmt=v=>v<10?v.toFixed(1):String(Math.round(v));
/* 그래프 여백(CHR)과 수치 표시 방식(CHV.all: null=자동 · true=모든 점 · false=끝값만) */
const CHR={L:54,R:60},CHV={all:null};
function chartLabels(x,series,o,X,Y,W,H,Rr,B){const f=o.fmt||(v=>v.toFixed(0)),raw=p=>p[2]!=null?p[2]:p[1],real=series.filter(s=>!(s.pred&&s.nodots)&&s.pts.length),all=CHV.all==null?(real.length<=3&&o.xmax<=24):CHV.all;
  if(all){x.font='10.5px sans-serif';x.textAlign='center';real.forEach(s=>{x.fillStyle=s.col;s.pts.forEach((p,i)=>{if(i<s.pts.length-1)x.fillText(f(raw(p)),X(p[0]),Y(p[1])-6)})})}
  const ends=real.map(s=>({s,p:s.pts[s.pts.length-1],y:Y(s.pts[s.pts.length-1][1])})).sort((a,b)=>a.y-b.y);let last=-99;ends.forEach(e=>{e.y=Math.max(e.y,last+12);last=e.y});
  x.textAlign='left';x.font='bold 11px sans-serif';ends.forEach(e=>{x.fillStyle=e.s.col;x.fillText(f(raw(e.p)),Math.min(X(e.p[0])+6,W-Rr+2),Math.min(H-B,e.y)+4)})}
function chart(cv,series,o){const x=cv.getContext('2d'),W=cv.width,H=cv.height,L=CHR.L,B=22,T=10,Rr=CHR.R,w=(W-L-Rr)/Math.max(1,o.xmax-1);x.clearRect(0,0,W,H);
const ys=series.flatMap(s=>s.pts.map(p=>p[1]));let a=o.ymin??Math.min(...ys),b=o.ymax??Math.max(...ys);if(!ys.length||!isFinite(a)){x.fillStyle='#8a97b0';x.font='14px sans-serif';x.textAlign='center';x.fillText('아직 데이터가 없습니다 (1랩 완주 후 표시)',W/2,H/2);return}if(a==b){a-=1;b+=1}
const X=v=>L+(v-1)*w,Y=v=>o.inv?T+(v-a)/(b-a)*(H-T-B):H-B-(v-a)/(b-a)*(H-T-B);
if(o.rain)o.rain.forEach((r,i)=>{if(r>.15){x.fillStyle=`rgba(74,163,255,${.08+.14*r})`;x.fillRect(X(i+1)-w/2,T,w,H-T-B)}});
if(o.life){x.fillStyle='rgba(229,96,77,.12)';x.fillRect(L,Y(25),W-L-Rr,Y(0)-Y(25))}
x.strokeStyle='#2a3555';x.fillStyle='#8a97b0';x.font='11px sans-serif';x.textAlign='right';x.lineWidth=1;x.setLineDash([]);
for(let i=0;i<=4;i++){const v=a+(b-a)*i/4,y=Y(v);x.beginPath();x.moveTo(L,y);x.lineTo(W-Rr,y);x.stroke();x.fillText(o.fmt?o.fmt(v):v.toFixed(0),L-5,y+4)}
x.textAlign='center';for(let i=1,k=Math.max(1,Math.ceil(18/(w||1)));i<=o.xmax;i++)if(i==1||i%k==0)x.fillText(i,X(i),H-6);
series.forEach(s=>{x.strokeStyle=s.col;x.fillStyle=s.col;x.lineWidth=2;x.setLineDash(s.dash||[]);x.beginPath();s.pts.forEach((p,i)=>i?x.lineTo(X(p[0]),Y(p[1])):x.moveTo(X(p[0]),Y(p[1])));x.stroke();x.setLineDash([]);if(!s.nodots)s.pts.forEach(p=>{x.beginPath();x.arc(X(p[0]),Y(p[1]),2.5,0,7);x.fill()})});
 if(o.now){x.strokeStyle='#5a6a90';x.fillStyle='#8a97b0';x.lineWidth=1;x.setLineDash([3,3]);x.beginPath();x.moveTo(X(o.now),T);x.lineTo(X(o.now),H-B);x.stroke();x.setLineDash([]);x.font='10px sans-serif';x.textAlign=o.now>o.xmax*.85?'right':'left';x.fillText('현재 ◀ 실제 | 예측 ▶',X(o.now)+(o.now>o.xmax*.85?-4:4),T+9)}chartLabels(x,series,o,X,Y,W,H,Rr,B);cv._ch={series,o,X,Y,T,B,H,W,Rr}}
function showChart(cv,lg,tab,cars){let series,o={xmax:LAPS,rain:R.plan};
if(tab=='tmp'){const pf=Array.from({length:LAPS},(_,i)=>[i+1,wxFore(i+1)]),ac=(R.tth||[]).map((v,i)=>[i+1,v]).filter(p=>p[1]!=null&&p[0]<=Math.min(LAPS,R.lead)),al=[...pf,...ac].map(p=>p[1]);o={ymin:Math.floor(Math.min(...al)-2),ymax:Math.ceil(Math.max(...al)+2),xmax:LAPS,rain:R.plan,fmt:v=>v.toFixed(0)+'°'};if(!R.done)o.now=Math.min(LAPS,R.lead);series=[{name:'예보',col:'#f5b942',dash:[5,4],pts:pf},{name:'실제',col:'#ff7a45',pts:ac}]}else if(tab=='wx'){const fa=G.plan.map((v,i)=>[i+1,wxMM(v)]),ac=R.plan.slice(0,Math.min(LAPS,R.lead)).map((v,i)=>[i+1,wxMM(v)]),mx=Math.max(5,...fa.map(p=>p[1]),...ac.map(p=>p[1]));o={ymin:0,ymax:Math.ceil(mx*1.1),xmax:LAPS,fmt:v=>(v<10?v.toFixed(1):v.toFixed(0))+'mm/h'};if(!R.done)o.now=Math.min(LAPS,R.lead);series=[{name:'예보 강수량',col:'#7fb8d6',dash:[5,4],pts:fa},{name:'실제 강수량',col:'#4aa3ff',pts:ac}]}
else if(tab=='evo'){const ac=(R.rubH||[]).map((v,i)=>[i+1,v*100]).filter(p=>p[1]!=null&&!isNaN(p[1])&&p[0]<=Math.min(LAPS,R.lead)),fc=evoForecast(),cur=ac.length?ac[ac.length-1][1]:null,end=fc&&fc.length?fc[fc.length-1][1]:null;
 o={ymin:0,ymax:100,xmax:LAPS,rain:R.plan,fmt:v=>v.toFixed(0)+'%'};if(!R.done)o.now=Math.min(LAPS,R.lead);
 series=[{name:'트랙 고무'+(cur!=null?' '+Math.round(cur)+'% (마른 타이어 접지 +'+evoGrip(cur/100).toFixed(1)+'%)':''),col:'#e0b46a',pts:ac}];
 if(fc&&fc.length>1)series.push({name:'예측'+(end!=null?' → 종료 시 '+Math.round(end)+'% (접지 +'+evoGrip(end/100).toFixed(1)+'%)':'')+' · 비 오는 랩은 씻겨 내려감',col:'#e0b46a',dash:[2,4],pred:true,nodots:true,pts:fc})}
else{const key={lap:'t',wear:'w',pos:'p',gap:'g'}[tab];series=cars.map(c=>({name:c.code+(c.pl?'★':''),col:c.team.color,dash:c.di==1?[6,4]:null,pts:c.hist.map(h=>[h.l,tab=='wear'?100-h.w:h[key]])}));
if(tab=='lap'){const all=series.flatMap(s=>s.pts.map(p=>p[1])),mn=Math.min(...all);o.ymin=mn*.97;o.ymax=mn*1.35;o.fmt=v=>ft(v);series.forEach(s=>s.pts=s.pts.map(p=>[p[0],Math.min(p[1],o.ymax),p[1]]))}
if(tab=='wear'){o.ymin=0;o.ymax=100;o.life=true;o.fmt=v=>v.toFixed(0)+'%';if(!R.done){o.now=Math.min(LAPS,R.lead);cars.forEach(c=>{const f=tireForecast(c);if(f&&f.pts.length>1)series.push({name:c.code+' 예측',col:c.team.color,dash:[2,4],pred:true,nodots:true,pts:f.pts,note:f.lim?'· 한계('+PRD.limit+'%) L'+f.lim+(f.pitL?' (피트 L'+f.pitL+' 반영)':''):f.pitL?'· 피트 L'+f.pitL+' 반영':'· 끝까지 여유'})})}}if(tab=='pos'){o.ymin=1;o.ymax=R.cars.length;o.inv=true}if(tab=='gap'){o.ymin=0;o.fmt=v=>v.toFixed(1)+'s'}}
chart($(cv),series,o);$(lg).innerHTML=series.map(s=>`<span style="margin-right:12px"><i style="display:inline-block;width:14px;height:3px;background:${s.col};vertical-align:middle;margin-right:4px"></i>${s.name}${s.dash&&!s.pred&&!['예보','예보 강수량'].includes(s.name)?' (2번)':''}${s.note?' <span class="mut" style="font-size:12px">'+s.note+'</span>':''}</span>`).join('')}
const grCars=()=>{const pk=R.gpick&&R.gpick.map(i=>R.cars[i]).filter(Boolean);return pk&&pk.length?pk:[...new Set([...R.pl,R.sel,order()[0]].filter(Boolean))]};
function gTab(t){R.gtab=t;refreshGr()}
function refreshGr(){if(!R.grOn)return;GT.forEach(([k])=>{const b=$('#gt_'+k);if(b)b.className=k==R.gtab?'on':''});showChart('#grc','#grl',R.gtab,grCars())}
function toggleGr(){R.grOn=!R.grOn;$('#gr').style.display=R.grOn?'block':'none';refreshGr()}
const RK={lap:'t',wear:'w',pos:'p',gap:'g'},resFm=t=>t=='lap'?v=>ft(v):t=='wear'?v=>(100-v).toFixed(0)+'%':t=='pos'?v=>'P'+v:v=>v<.05?'LEAD':'+'+v.toFixed(1)+'s';
const resOrder=()=>R.fin.concat([...R.dnf].reverse());
function resTable(t){const el=$('#rtab');if(!el)return;const th='position:sticky;top:0;background:#172138;z-index:2',sl='position:sticky;left:0;background:#131b2e;z-index:1';
const H=Array.from({length:LAPS},(_,i)=>`<th style="${th};text-align:right">L${i+1}`).join('');
if(t=='tmp'){el.innerHTML=`<table class="rt"><tr><th style="${th}">랩${H}</tr><tr><td style="${sl}">예보${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right">${Math.round(wxFore(i+1))}°`).join('')}</tr><tr><td style="${sl}">실제${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right">${R.tth[i]==null?'–':Math.round(R.tth[i])+'°'}`).join('')}</tr></table>`;return}
if(t=='wx'){const td=(v)=>`<td style="text-align:right">${v}`,fl=i=>{const L=WXL[wxLvF(i+1)],mm=wxMM(G.plan[i]||0);return`<span title="${L.n}">${L.ic}</span>${mm?' '+tmFmt(mm):''}`},ac=i=>{if(R.plan[i]==null)return'–';const L=WXL[R.lv[i]],mm=wxMM(R.plan[i]);return`<span title="${L.n}">${L.ic}</span>${mm?' '+tmFmt(mm):''}`};
 el.innerHTML=`<table class="rt"><tr><th style="${th}">랩${H.replace(/<th style="[^"]*">L/g,'<th style="'+th+';text-align:right">L')}</tr><tr><td style="${sl}">예보 (mm/h)${Array.from({length:LAPS},(_,i)=>td(fl(i))).join('')}</tr><tr><td style="${sl}">실제 (mm/h)${Array.from({length:LAPS},(_,i)=>td(ac(i))).join('')}</tr><tr><td style="${sl}">랩 강수량 (mm)${Array.from({length:LAPS},(_,i)=>td(R.mmL[i]==null?'–':R.mmL[i]<.005?'·':R.mmL[i].toFixed(2))).join('')}</tr></table><p class="mut" style="font-size:12px;margin:6px 0 0">경기 중 강수량 합계 <b>${tmFmt(R.mmL.reduce((a,b)=>a+(b||0),0))}mm</b> (아이콘: ${WXL.map(L=>L.ic+' '+L.n).join(' · ')})</p>`;return}
 if(t=='evo'){const fc=evoForecast(),fm={};(fc||[]).forEach(p=>fm[p[0]]=p[1]);
 el.innerHTML=`<table class="rt"><tr><th style="${th}">랩${H.replace(/<th style="[^"]*">L/g,'<th style="'+th+';text-align:right">L')}</tr><tr><td style="${sl}">트랙 고무 (실제)${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right">${R.rubH[i]==null?'–':Math.round(R.rubH[i]*100)+'%'}`).join('')}</tr><tr><td style="${sl}">마른 타이어 접지${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right">${R.rubH[i]==null?'–':'+'+evoGrip(R.rubH[i]).toFixed(1)+'%'}`).join('')}</tr>${fc?`<tr><td style="${sl}">예측 고무${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right;color:#8a97b0">${R.rubH[i]!=null||fm[i+1]==null?'':Math.round(fm[i+1])+'%'}`).join('')}</tr>`:''}</table>`;return}
 const k=RK[t],f=resFm(t),cars=resOrder(),best=Array.from({length:LAPS},(_,i)=>Math.min(...cars.map(c=>{const h=c.hist.find(h=>h.l==i+1);return h?h.t:1e9})));
const sum=t=='lap'?'<th style="'+th+';text-align:right">평균':'';
el.innerHTML=`<table class="rt"><tr><th style="${th}">드라이버${H}${sum}</tr>${cars.map(c=>{const hs=c.hist.map(h=>h[k]),av=t=='lap'&&c.hist.length?c.hist.reduce((a,h)=>a+h.t,0)/c.hist.length:0;return`<tr class="${c.pl?'me':''}"><td style="${sl};box-shadow:inset 4px 0 0 ${c.team.color}"><b>${c.code}</b> <span class="mut" style="font-size:12px">${c.drv.name}${c.dnf?' · DNF':''}</span>${Array.from({length:LAPS},(_,i)=>{const h=c.hist.find(h=>h.l==i+1);return`<td style="text-align:right;${h&&t=='lap'&&h.t==best[i]?'color:#b266ff;font-weight:700':''}">${h?f(h[k]):'<span class="mut">–</span>'}`}).join('')}${t=='lap'?`<td style="text-align:right">${av?ft(av):'–'}`:''}</tr>`}).join('')}</table>`}
function resVal(t,l){const el=[];if(t=='tmp')return`<b>랩 ${l}</b> · 예보 ${Math.round(wxFore(l))}° · 실제 ${R.tth[l-1]==null?'–':Math.round(R.tth[l-1])+'°'}`;if(t=='wx'){const F=WXL[wxLvF(l)],A=R.plan[l-1]==null?null:WXL[R.lv[l-1]];return`<b>랩 ${l}</b> · 예보 ${F.ic} ${F.n}${G.plan[l-1]?' '+mmFmt(wxMM(G.plan[l-1])):''} · 실제 ${A?A.ic+' '+A.n+(R.plan[l-1]?' '+mmFmt(wxMM(R.plan[l-1])):'')+(R.mmL[l-1]!=null?' · 랩 '+R.mmL[l-1].toFixed(2)+'mm':''):'–'}`}if(t=='evo'){const v=R.rubH[l-1],fc=evoForecast(),p=fc&&fc.find(p=>p[0]==l);return`<b>랩 ${l}</b> · 트랙 고무 ${v==null?'–':Math.round(v*100)+'% (접지 +'+evoGrip(v).toFixed(1)+'%)'}${v==null&&p?' · 예측 '+Math.round(p[1])+'%':''}`}
const k=RK[t],f=resFm(t);(R.rcars||[]).forEach(c=>{const h=c.hist.find(h=>h.l==l);if(h)el.push(`<span style="margin-right:14px"><i style="display:inline-block;width:10px;height:3px;background:${c.team.color};vertical-align:middle;margin-right:4px"></i><b>${c.code}</b> ${f(h[k])}</span>`)});return`<b style="margin-right:12px">랩 ${l}</b>`+(el.join('')||'<span class="mut">데이터 없음</span>')}
function resTab(t){R.rtab=t;GT.forEach(([k])=>{const b=$('#rt_'+k);if(b)b.className=k==t?'on':''});R.rcars=[...R.pl,R.fin[0]].filter((c,i,a)=>c&&a.indexOf(c)==i);showChart('#rc','#rl',t,R.rcars);resTable(t);
const cv=$('#rc');cv.onpointermove=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*cv.width/r.width,w=(cv.width-CHR.L-CHR.R)/Math.max(1,LAPS-1),l=Math.max(1,Math.min(LAPS,Math.round((x-54)/w)+1));$('#rv').innerHTML=resVal(R.rtab,l)};cv.onpointerleave=()=>{$('#rv').innerHTML=''}}
/* ---------- results ---------- */
const SP=[['동네 카센터',30,'fin',0,20,0],['네온 에너지',45,'top',8,45,0],['블루웨이브 통신',60,'pts',8,50,50],['오로라 항공',80,'top',5,80,55],['타이탄 은행',110,'pts',25,100,62]];
const goal=s=>s[2]=='fin'?'두 대 모두 완주':s[2]=='top'?`${s[3]}위 이내 1대`:`팀 ${s[3]}점 이상`;
const costs=()=>{const m=ME();return[['드라이버 급여',-(m.drivers[0].sal+m.drivers[1].sal)],['스태프 급여',-Math.round(m.st.mech*ECON.cost.mech+m.st.eng*ECON.cost.eng+(m.st.pu||0)*ECON.cost.pu+(m.st.ch||0)*ECON.cost.ch+(m.st.ana||0)*ECON.cost.ana+((m.st.re0||0)+(m.st.re1||0))*ECON.cost.re+(m.st.sc||0)*(ECON.cost.sc||0)+(m.st.tc||0)*(ECON.cost.tc||0)+(m.st.fa||0)*(ECON.cost.fa||0))],...(typeof ENGS!=='undefined'&&ENGS[m.sup]&&ENGS[m.sup].fee?[['엔진 공급 계약 ('+ENGS[m.sup].n+')',-Math.round(ENGS[m.sup].fee*(m.supK||1))]]:[]),['피트 크루 급여',-Math.round(m.crew*ECON.cost.crew)],['차량 정비',-Math.round(m.car*ECON.cost.car)],...(ECON.cost.opsTier?[['구단 운영비 ('+REP_N[repTier(m.rep||0)]+')',-Math.round(ECON.cost.ops+ECON.cost.opsTier*Math.max(0,repTier(m.rep||0)-ECON.cost.opsFrom))]]:[])]};
function ensure(){RACES=G.races||10;{const OLD=['Leo Vance','Mika Tanaka','Ravi Rao','Ines Duarte','Tomas Berg','Cole Mercer','Aiko Sato','Nico Ferro','Sam Okoye','Luka Marin','Eva Holt','Jin Park','Zane Cruz','Hugo Lenz','Rina Kwon','Otto Brandt','Dara Quinn'],T={'Fiasco Automobili': '피아스코 오토모빌리', 'Corner Cutters': '코너 커터스', 'Tail Band Racing': '테일 밴드 레이싱', 'Orange PLO': '오렌지 플로', 'Violet Apex': '바이올렛 에이펙스', 'Mint Gears': '민트 기어스', 'Maroon Motors': '마룬 모터스', 'Azure Velocity': '아주르 벨로시티', 'Golden Pulse': '골든 펄스'},seen=new Set(),cs=new Set();G.teams.forEach(t=>{if(T[t.name])t.name=T[t.name];t.drivers.forEach(d=>{if(OLD.includes(d.name)||seen.has(d.name)||cs.has(code(d.name)))d.name=nm(seen,cs);seen.add(d.name);cs.add(code(d.name))})})}
PH=PS*(G.teams.length-1)/2/GS;G.cal||=newCal();G.sp||=[{i:0,miss:0},{i:1,miss:0}];G.log||=[];G.debt||=0;migrateSave(G);
{/* 일정 검증: 없는 트랙 id·중복은 안 쓴 트랙으로 대체 */
const ok=new Set(CIRC.map(t=>t.id)),u=new Set();let bad=false;
G.cal.forEach(id=>{if(ok.has(id)&&!u.has(id))u.add(id);else bad=true});
if(bad){u.clear();G.cal=G.cal.map(id=>{if(ok.has(id)&&!u.has(id)){u.add(id);return id}return null}).map(id=>{if(id)return id;const f=CIRC.filter(t=>!u.has(t.id));const t=f[Math.floor(Math.random()*f.length)];u.add(t.id);return t.id})}}G.teams.forEach(t=>{t.drivers.forEach(prof);const j=v=>Math.round(Math.max(20,Math.min(99,v+(t.me?0:rnd(-5,5)))));
t.rd||={eng:j(t.car),aero:j(t.car),chs:j(t.car),bat:j(t.car)};t.rd.fw??=t.rd.aero;t.rd.rw??=t.rd.aero;t.rd.fl??=t.rd.aero;t.rd.cool??=t.car;/* cv9: 날개·플로어·냉각 (S2-1) */t.pc||={gun:j(t.crew),jack:j(t.crew),rel:j(t.crew)};t.st||={mech:j(t.crew),eng:j(t.crew)};t.st.pu??=j(t.crew);t.st.ch??=j(t.crew);t.st.ana??=j(t.crew);t.st.re0??=t.st.re??j(t.crew);t.st.re1??=t.st.re??j(t.crew);delete t.st.re;t.proj||=[];sync(t)});G.mk||=market();natEnsure()}

/* UI-4 레이스 피트월: 타이어 남은 랩 · 앞뒤 간격 */
function tyLeft(c){const st=c.age+((Math.max(0,c.d)%TL)/TL);if(c.ps||c.dnf||c.fin||st<.6||c.wear<3)return'–';const r=c.wear/st,n=(100-c.wear)/r,rem=LAPS-(c.lap-1)-((Math.max(0,c.d)%TL)/TL);return n>=rem?'완주 가능':'약 '+Math.max(0,Math.floor(n))+'랩'}
/* 내 차 📷 버튼: 그 차를 추적. 이미 보고 있으면 전체 화면으로 */
function camCar(i){const c=R.pl[i],on=!(R.cam&&R.sel===c);R.sel=c;setCam(on);R.lastMon=0;mon()}
/* 창이 좁을 때: 고른 패널 하나만 열고 닫는다 */
function ctlOpen(k){R.op=R.op===k?null:k;camUi()}
/* 📷 켜짐 표시 + 다른 팀 차량을 추적 중일 때의 정보 줄 */
function camUi(){R.pl.forEach((c,i)=>{const on=!!(R.cam&&R.sel===c);['#cam','#mcam'].forEach(q=>{const b=$(q+i);if(b)b.classList.toggle('on',on)})});
 const e=$('#spc'),c=R.sel;if(!e)return;const w=R.cam&&c&&!c.pl?c:null;
 if(w!==R.spw){R.spw=w;if(w)R.op='s';else if(R.op==='s')R.op=null}   /* 보는 차가 바뀌면 정보 패널을 연다 */
 R.pl.forEach((p,i)=>{const t=$('#tab'+i),d=document.querySelectorAll('#ctl .cd')[i],o=R.op===i;if(t){t.classList.toggle('sel',o);setT(t.lastElementChild,o?'▼':'▲')}if(d)d.classList.toggle('op',o)});
 const ts=$('#tabs');if(ts){ts.hidden=!w;ts.classList.toggle('sel',R.op==='s');setT(ts,w?'📷 '+w.code+(R.op==='s'?' ▼':' ▲'):'')}
 e.classList.toggle('op',R.op==='s');if(!w){setH(e,'');return}
 const st=(n,v)=>`<span><i>${n}</i><b>${v}</b></span>`,out=c.dnf?(c.dsq?'DSQ':'DNF'):c.fin?'완주':c.ps||c.inPit?'피트':'';
 setH(e,`<div class="spc" style="border-top-color:${c.team.color}"><div class="sph"><b>📷 P${order().indexOf(c)+1} #${c.num} ${c.code}</b><span>${E(c.drv.name)} · ${E(c.team.name)}</span><button onclick="setCam(false)" title="전체 화면으로">✕</button></div><div class="spg">`
 +st('속도',Math.round(kmhOf(c.v))+'km/h')+st('타이어',tg(c)+' '+lifeTx(life(c))+' '+c.age+'랩')+st('배터리',Math.round(c.bat)+'%')+st('주행',MODE[c.mode]?MODE[c.mode].n:'–')+`<span class="st gpc"><i>간격</i>${gapTx(c)}</span>`+st('직전 랩',c.last?ft(c.last):'–')+st('피트',c.stops+'회')+(c.pen?st('페널티','+'+c.pen+'초'):'')+(out?st('상태',out):'')+'</div></div>')}

function gapTx(c){if(c.dnf||c.fin||c.ps)return'–';const o=order().filter(a=>!a.dnf&&!a.fin&&!a.ps||a===c),i=o.indexOf(c),g=a=>Math.abs(a.d-c.d)/Math.max(80,c.v)*K,f=(a,sg)=>a&&Math.abs(a.d-c.d)<TL*.9?`${a.code} <b>${sg}${g(a).toFixed(1)}</b>`:'–';
 return`<span class="gp"><span class="mut">앞</span> ${f(o[i-1],'+')}</span> <span class="gp"><span class="mut">뒤</span> ${f(o[i+1],'−')}</span>`}
