/* ---------- 실제 F1 기록 기준표 · 트랙별 시간 배율 ----------
   [레이스 랩 레코드(초), 드라이버, 연도, 폴 레코드(초), 드라이버, 연도, 근사값 표시(1)]
   · 공식 랩 레코드(Race Lap Record): 일요일 결승(GP) 중 나온 가장 빠른 랩만 인정
   · 폴 레코드(Pole Record): 예선 1위 랩 (가벼운 연료·최대 출력이라 결승 랩보다 보통 2~4초 빠름)
   · 트랙 레코드(Track Record): 연습·예선·결승을 모두 합친 절대 최속 랩
   근사값(마지막 1)은 기록이 확실하지 않은 옛 서킷·신설 서킷의 추정치입니다. 숫자만 바꾸면 조정됩니다. */
const REAL={
'albert-park':[79.813,'Leclerc',2024,75.096,'Norris',2025],
'mexico-city':[77.774,'Bottas',2021,75.586,'Norris',2025],
'interlagos':[70.540,'Bottas',2018,67.281,'Hamilton',2018],
'bahrain':[91.447,'de la Rosa',2005,89.179,'Verstappen',2024],
'baku':[103.009,'Leclerc',2019,100.203,'Leclerc',2023],
'barcelona-catalunya':[76.330,'Verstappen',2023,71.403,'Norris',2024],
'fuji':[78.426,'Räikkönen',2008,76.5,'',2008,1],
'imola':[75.484,'Hamilton',2020,73.609,'Bottas',2020],
'monaco':[72.909,'Hamilton',2021,69.954,'Norris',2025],
'monza':[81.046,'Barrichello',2004,78.792,'Verstappen',2025],
'spa-francorchamps':[106.286,'Bottas',2018,101.252,'Hamilton',2020],
'zandvoort':[71.097,'Hamilton',2021,68.662,'Piastri',2025],
'las-vegas':[95.490,'Piastri',2023,92.312,'Russell',2024],
'austin':[96.169,'Leclerc',2019,92.029,'Bottas',2019],
'singapore':[95.867,'Hamilton',2023,89.158,'Russell',2025],
'yas-marina':[86.103,'Verstappen',2021,82.109,'Verstappen',2021],
'silverstone':[87.097,'Verstappen',2020,84.303,'Hamilton',2020],
'red-bull-ring':[65.619,'Sainz',2020,62.939,'Bottas',2020],
'suzuka':[90.983,'Hamilton',2019,86.983,'Verstappen',2025],
'shanghai':[92.238,'Schumacher',2004,90.641,'Piastri',2025],
'lusail':[84.319,'Verstappen',2023,81.2,'',2023,1],
'montreal':[73.078,'Bottas',2019,70.240,'Vettel',2019],
'hungaroring':[76.627,'Hamilton',2020,73.447,'Hamilton',2020],
'sepang':[94.223,'de la Rosa',2005,91.0,'',2005,1],
'madrid':[94.0,'',2026,90.5,'',2026,1],
'ain-diab':[142.5,'Moss',1958,140.5,'',1958,1],
'aintree':[118.0,'',1962,114.0,'',1962,1],
'brands-hatch':[70.5,'',1986,67.5,'',1986,1],
'zolder':[83.0,'',1984,79.5,'',1984,1],
'jarama':[73.5,'',1981,69.5,'',1981,1],
'dijon':[75.0,'',1984,71.0,'',1984,1],
'donington-park':[77.0,'',1993,71.5,'',1993,1],
'detroit':[102.0,'',1988,98.0,'',1988,1],
'jeddah':[90.734,'Hamilton',2021,87.294,'Verstappen',2025],
'miami':[89.708,'Verstappen',2023,86.204,'Verstappen',2025],
'portimao':[78.750,'Hamilton',2020,76.652,'Hamilton',2020],
'istanbul':[84.770,'Montoya',2005,82.998,'Bottas',2021]};
/* 시뮬레이션이 낸 '깨끗한 최고 랩'(시뮬 초, 33개 트랙 전체 레이스 측정). 트랙 K = 목표 랩타임 ÷ 이 값 */
const SIMMIN={'ain-diab':21.115,'albert-park':25.292,'mexico-city':26.512,'interlagos':25.815,'bahrain':28.526,'baku':25.217,'brands-hatch':23.514,'aintree':21.549,'zolder':23.888,'barcelona-catalunya':26.633,'jarama':25.071,'dijon':22.411,'donington-park':25.254,'detroit':26.205,'fuji':25.739,'imola':22.378,'monaco':29.574,'monza':23.517,'spa-francorchamps':28.491,'zandvoort':27.266,'las-vegas':25.407,'austin':27.316,'sepang':30.9,'madrid':25.691,'singapore':27.777,'yas-marina':25.916,'silverstone':26.684,'red-bull-ring':23.366,'suzuka':27.292,'shanghai':27.125,'lusail':28.258,'montreal':23.706,'hungaroring':27.734};
function realRec(T){T=T||TK();const r=REAL[T.id];if(r)return{lr:r[0],lrd:r[1],lry:r[2],pl:r[3],pld:r[4],ply:r[5],a:!!r[6]};
 const lr=T.km*15.5;return{lr,lrd:'',lry:0,pl:lr*.965,pld:'',ply:0,a:true}}/* 목록에 없는 사용자 트랙: 평균 15.5초/km */
const REAL_RACE=1.01;/* 시뮬 레이스 최고 랩 ≈ 실제 랩 레코드 × 1.01 */
const trackK=T=>realRec(T).lr*REAL_RACE/(SIMMIN[T.id]||26.5);
const realLap=T=>realRec(T).lr*1.02;/* 평균적인 레이스 랩 (표시 초) */
/* 예선 기준 시간(폴 레코드)은 그 서킷의 평균 기후에서 낸 기록이므로, 평소 노면 온도에서의 타이어 온도 손실은 기준에서 뺀다 (더운 서킷이 이중으로 느려지지 않게) */
const qTempNorm=()=>{try{const T=TK(),c=T.cl||(T.climate?{a:T.climate.air,s:T.climate.sun}:null);return c?Math.pow(1-tempPen('M',trkTemp(c.a,c.s,0,null)),LEXP):1}catch(e){return 1}};
const kmhOf=v=>v*(TK().km*1000/TL)*3.6/K;
const _buildTrack=buildTrack;
/* 타이어 마모는 '실제로 달린 거리'에 비례해야 한다: 게임 코스 길이(TL)는 모든 트랙이 거의 같아서(≈3500) 스파(7km)와 모나코(3.3km)의 랩당 마모가 같았다.
   WK = (실제 랩 길이 ÷ 4.9km)^0.7 (0.6~1.5로 제한 — 거리에 거의 비례하되 극단은 완화). 레이스 랩 수가 트랙 길이에 반비례하므로 레이스 전체 마모는 '거리 × 트랙 거칠기(TW)'로 정해진다. */
let WK=1;
/* 직선 최고속도 기준(게임 단위). 예전 고정값 195 는 km/h 로 바꾸면 트랙마다 186~379km/h 로 달라져, 모나코는 274km/h 에서 막혔다.
   기준 성능의 차가 어느 트랙에서나 적어도 TOPKMH 까지 낼 수 있게 낮은 트랙만 끌어올린다(높은 트랙은 그대로). */
const TOPKMH=320;let TOPB=195;
buildTrack=function(ti){const r=_buildTrack.apply(this,arguments);try{K=trackK(CIRC[ti]);WK=Math.max(.6,Math.min(1.5,Math.pow(CIRC[ti].km/4.9,.7)))*EVK;TOPB=Math.max(195,TOPKMH*TL*K/(CIRC[ti].km*3600))}catch(e){K=3;WK=1;TOPB=195}return r};
/* 경기 시간 표기: 1시간 넘으면 h:mm:ss.mmm */
const FR=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+(s%60).toFixed(3).padStart(6,'0'):FQ(s);

/* 기록실 공통: 서킷 기록 칩 4개 + 실제 F1 기준 한 줄 (기록은 모두 '표시 초' 단위로 저장) */
const recChips=r=>{const l=(x,f)=>x?f(x.t):'–',w=x=>x?E(x.d)+' · S'+x.s:'';return chip('공식 랩 레코드 (결승)',l(r.bl,FQ),w(r.bl))+chip('폴 레코드 (예선)',l(r.pt,FQ),w(r.pt))+chip('트랙 레코드 (전 세션)',l(r.tr,FQ),r.tr?E(r.tr.d)+' · S'+r.tr.s+' · '+r.tr.src:'')+chip('최단 레이스 시간 (우승)',l(r.bw,FR),w(r.bw))};
const realLine=T=>{const x=realRec(T),f=(t,d,y)=>FQ(t)+(d?' '+d:'')+(y?' '+y:'');return`실제 F1 · 랩 레코드 ${f(x.lr,x.lrd,x.lry)} · 폴 ${f(x.pl,x.pld,x.ply)}${x.a?' (근사값)':''}`};
