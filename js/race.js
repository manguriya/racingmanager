/* ---------- race ---------- */
/* ---------- 레이스 안의 사건 (Phase 0-D ③) ----------
   rEv(사건 이름, 차량 또는 null, 추가 데이터, 메시지, 표시 초)
   레이스 안에서 일어난 일(페널티·스핀·리타이어·SC·피트 알림)은 R.msg 에 직접 쓰지 않고 이 함수로 알린다.
   화면 위쪽 한 줄 메시지는 아래 구독자가 msg 를 받아 표시한다. 중계 코멘트·리플레이·명성 등은 같은 사건을 구독하면 된다.
   데이터에는 차량 객체 대신 번호·코드·팀 이름만 싣는다. */
function rEv(name,c,extra,msg,sec){const d=c?{code:c.code,num:c.num,team:c.team&&c.team.name,me:!!c.pl}:{};
 if(extra)Object.assign(d,extra);if(msg){d.msg=msg;d.sec=sec||5}
 if(R)d.t=+R.t.toFixed(1);EV.emit(name,d)}
const RACE_EV=['race:penalty','race:spin','race:dnf','race:sc','race:pit','race:msg','race:inc'];
RACE_EV.forEach(n=>EV.on(n,function raceTicker(d){if(R&&d&&d.msg){R.msg=d.msg;R.msgT=R.t+(d.sec||5)}},100,'레이스 한 줄 메시지'));
/* ---------- 드라이버 3글자 약칭 (실제 F1 의 HAM·VER 처럼) ----------
   이름의 첫 단어(예: '맥스 카터' → MAX, '이토 후지' → ITO, '한서진' → HAN)를 영문 3글자로 바꾼다.
   - CODE_FROM='first' 대신 'last' 로 바꾸면 성(마지막 단어) 기준이 된다.
   - 선수에게 d.code(3글자 영문)가 따로 있으면 그것이 우선.
   - 사전(CODE_LAT)에 없는 한글 이름은 자동 로마자 변환, 영문 이름은 앞 3글자. 같은 레이스 안에서 겹치면 uniqCodes 가 다른 글자로 바꿈 */
const CODE_FROM='first';
const CODE_LAT={가보르:'GAB',가브리엘:'GAB',가이스:'GAI',기:'GUY',기욤:'GUI',나빌:'NAB',나세르:'NAS',나오키:'NAO',네이선:'NAT',노아:'NOA',니코:'NIC',니콜라:'NIC',니클라스:'NIK',다니시:'DAN',다니엘:'DAN',다라:'DAR',다비데:'DAV',다비드:'DAV',다안:'DAA',다이스케:'DAI',대런:'DAR',데릭:'DER',도미니크:'DOM',디르크:'DIR',디에고:'DIE',디에구:'DIE',라비:'RAV',라술:'RAS',라스:'LAR',라시드:'RAS',라이언:'RYA',라파엘:'RAF',레벤테:'LEV',레안더:'LEA',레오:'LEO',로건:'LOG',로렌초:'LOR',로맹:'ROM',로베르토:'ROB',로빈:'ROB',료타:'RYO',루벤:'RUB',루이:'LOU',루이스:'LUI',루카:'LUC',루카스:'LUC',루크:'LUK',뤼카:'LUC',리암:'LIA',리엄:'LIA',리오:'RIO',마르셀:'MAR',마르셀로:'MAR',마르코:'MAR',마르크:'MAR',마르탱:'MAR',마르턴:'MAA',마르톤:'MAR',마리오:'MAR',마일스:'MIL',마즈드:'MAJ',마커스:'MAR',마크:'MAR',마테오:'MAT',마티아스:'MAT',막스:'MAX',맥스:'MAX',막심:'MAX',무바라크:'MUB',미겔:'MIG',미카:'MIK',바르트:'BAR',바셰르:'BAS',바우터:'WOU',바티스트:'BAP',발린트:'BAL',벤:'BEN',벤체:'BEN',브라이스:'BRY',브랜든:'BRA',브루노:'BRU',블레이크:'BLA',빅터:'VIC',빈센트:'VIN',빌렘:'WIL',사미르:'SAM',산티아고:'SAN',살만:'SAL',샘:'SAM',세르히오:'SER',소타:'SOT',소피아:'SOF',술탄:'SUL',슈테판:'STE',스벤:'SVE',스테번:'STE',시모네:'SIM',시에르트:'SJO',시키:'SHI',신지:'SHI',아담:'ADA',아드리안:'ADR',아디브:'ADI',아르노:'ARN',아마르:'AMM',아미르:'AMI',아민:'AMI',아이코:'AIK',아치:'ARC',아키라:'AKI',아흐메드:'AHM',안드레:'AND',안드레아:'AND',알레산드로:'ALE',알레한드로:'ALE',알렉산더:'ALE',알렉상드르:'ALE',알렉스:'ALX',알바로:'ALV',알베르:'ALB',알빈:'ALV',알피:'ALF',앙리:'HEN',야닉:'YAN',야시르:'YAS',야신:'YAS',야콥:'JAK',얀:'JAN',에단:'ETH',에드워드:'EDW',에릭:'ERI',에밀리아노:'EMI',에바:'EVA',에이든:'AID',에티엔:'ETI',엔초:'ENZ',엔히키:'HEN',엘누르:'ELN',엘친:'ELC',오르한:'ORH',오마르:'OMA',오스카:'OSC',오스카르:'OSC',오웬:'OWE',오토:'OTT',올리버:'OLI',웨스:'WES',위고:'HUG',윌리엄:'WIL',윌슨:'WIL',유네스:'YOU',유수프:'YUS',유스트:'JOO',유우키:'YUK',이네스:'INE',이드리스:'IDR',이르판:'IRF',이반:'IVA',이사:'ISA',이선:'ETH',이스마엘:'ISM',이토:'ITO',자심:'JAS',자예드:'ZAY',자피:'ZAF',재스퍼:'JAS',잭:'JAC',잭슨:'JAC',제이든:'JAY',제이슨:'JAS',제이크:'JAK',제인:'JAN',조르주:'GEO',조지:'GEO',졸탄:'ZOL',주앙:'JOA',줄리안:'JUL',줄리앙:'JUL',쥘리앵:'JUL',지아코모:'GIA',찰리:'CHA',카를로스:'CAR',카림:'KAR',카밀:'KAM',카이:'KAI',카이우:'CAI',카일:'KYL',카즈키:'KAZ',카터:'CAR',칼리드:'KHA',칼리파:'KHA',캐머런:'CAM',캠:'CAM',켄지:'KEN',코디:'COD',콜:'COL',콜튼:'COL',크리스:'CHR',클레망:'CLE',타리엘:'TAR',타미:'TAM',타일러:'TYL',타카시:'TAK',토마스:'THO',토비:'TOB',톰:'TOM',트래비스:'TRA',트레버:'TRE',트렌트:'TRE',티모:'TIM',티보:'THI',티아구:'THI',틸:'TIL',파르하드:'FAR',파리스:'FAR',파블로:'PAB',파비안:'FAB',파올로:'PAO',파울:'PAU',파하드:'FAH',펠리페:'FEL',펠릭스:'FEL',프란체스코:'FRA',프랑수아:'FRA',프레디:'FRE',플로리안:'FLO',피에르:'PIE',하루토:'HAR',하마드:'HAM',하산:'HAS',하킴:'HAK',하피즈:'HAF',한나:'HAN',해리:'HAR',햄프턴:'HAM',헌터:'HUN',헨리:'HEN',호드리구:'ROD',호르헤:'JOR',후세인:'HUS',후안:'JUA',휴고:'HUG'};
const CODE_KOR={한:'HAN',유:'YOO',박:'PAK',김:'KIM',이:'LEE',정:'JUN',최:'CHO',강:'KAN',윤:'YUN',오:'OHH',서:'SEO',문:'MUN',장:'JAN',조:'JOO',임:'LIM',신:'SHI',권:'KWO',황:'HWA'};
const CODE_CHO=['G','K','N','D','T','R','M','B','P','S','S','','J','J','C','K','T','P','H'],CODE_JUNG=['A','E','YA','YE','O','E','YO','YE','O','WA','WE','OE','YO','U','WO','WE','WI','YU','U','UI','I'],CODE_JONG=['','K','K','K','N','N','N','T','L','K','M','P','L','L','P','L','M','P','P','S','S','NG','J','C','K','T','P','H'];
function codeRom(w){let o='';for(const ch of w){const n=ch.charCodeAt(0)-0xAC00;if(n>=0&&n<11172){o+=CODE_CHO[Math.floor(n/588)]+CODE_JUNG[Math.floor(n%588/28)]+CODE_JONG[n%28]}else if(/[A-Za-z]/.test(ch))o+=ch.toUpperCase()}return o}
function codeTok(t,solo){t=t.trim();if(!t)return'';if(/^[A-Za-z]/.test(t))return t.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase();
 if(CODE_LAT[t])return CODE_LAT[t];if(solo&&t.length>=2&&CODE_KOR[t[0]])return CODE_KOR[t[0]];return codeRom(t).slice(0,3)}
const code=(n,from)=>{const w=String(n||'').replace(/\s+\d+$/,'').trim().split(/\s+/),s=(from||CODE_FROM)=='last'?w[w.length-1]:w[0];return codeTok(s,w.length==1)||'DRV'};
/* 한 레이스 안에서 약칭이 겹치면: ① 성(마지막 단어) 기준 ② 앞 2글자+숫자 */
function uniqCodes(cars){const used=new Set();cars.forEach(c=>{if(!c.drv)return;let k=c.drv.code&&/^[A-Z]{3}$/.test(c.drv.code)?c.drv.code:c.code;
 if(used.has(k)){const a=code(c.drv.name,CODE_FROM=='last'?'first':'last');if(!used.has(a))k=a;else{for(let i=2;i<100&&used.has(k);i++)k=(c.code.slice(0,2)+i).slice(0,3)}}
 used.add(k);c.code=k})}
const ft=s=>{s*=K;return Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0')};
const tg=c=>`<img class="tyre" src="${tyreFlat(c.tire)}" alt="${c.tire}" title="${TIRE[c.tire].n}">`;
const WX=(r,c)=>wxNameLive(r,c);   /* 날씨 8단계 이름 (js/weather.js) */
const SCC={y:'#f5d142',g:'#4cc38a',p:'#b266ff'};
/* ---------- layout & camera ---------- */
function fit(){const cv=$('#cv');if(!cv||!R)return;const d=Math.min(2,devicePixelRatio||1)*(typeof OPT=='object'?OPT.res:1),W=innerWidth,H=innerHeight,B=document.body.classList,G6=6;
const hd=$('#hd').getBoundingClientRect(),top=hd.bottom+G6;document.documentElement.style.setProperty('--ht',top+'px');
const left=(B.contains('notw')&&B.contains('noside'))?8:$('#left').getBoundingClientRect().right+G6,dk=$('#pwp')||$('#cmp')||$('#stg')||$('#cdp')||(R.grOn?$('#gr'):null)||($('#rpd')?.open?$('#rpm'):null),right=8,
ctl=$('#ctl'),bot=ctl&&ctl.innerHTML?H-ctl.getBoundingClientRect().top+G6:8;
document.documentElement.style.setProperty('--bot',bot+'px');
const w=Math.max(120,W-left-right),h=Math.max(120,H-top-8);let resized=false;
for(const id of['cvT','cv','cvU','cvR','cvL']){const e=$('#'+id);if(!e)continue;Object.assign(e.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});const pw=Math.round(w*d),ph=Math.round(h*d);if(e.width!==pw||e.height!==ph){e.width=pw;e.height=ph;resized=true}}R.tk=null;R.uiOn=true;if(resized)R.uiT=0;
const mw=$('#mmw');if(mw){mw.style.right=(right+8)+'px';mw.style.bottom=(bot+8)+'px'}
const z=$('#zm');if(z){z.style.right=(dk&&W>=800?dk.offsetWidth+16:right+8)+'px';z.style.top=(top+8)+'px'}
const pad=60;R.fs=Math.min(w/(BB.w+pad*2),Math.max(120,h-(W<800?bot:bot*.7))/(BB.h+pad*2))*d;R.dpr=d;
['pb1','pb2'].forEach((id,i)=>{const e=$('#'+id);if(e)e.className=B.contains(i?'noside':'notw')?'':'on'});{const e=$('#pb3');if(e)e.className=B.contains('nost')?'':'on'}
  if(resized&&R.live&&!R.loading)draw()}   /* 캔버스 크기를 바꾸면 내용이 지워지므로 화면에 나가기 전에 바로 다시 그린다 (깜빡임 방지) */
window.onresize=()=>{if(R&&document.body.classList.contains('rc'))fit()};
function panel(k){document.body.classList.toggle(k);if(R)R.lastMon=0;/* 숨겼던 패널을 켜면 바로 채운다 (mon 이 숨은 패널은 건너뛰므로) */fit()}
function setCam(on){R.cam=on;if(!on){const V=view();R.cx=($('#cv').width/2-V.ox)/V.z;R.cy=($('#cv').height/2-V.oy)/V.z;R.zoom=V.z/R.fs}const b=$('#camb');if(b){b.textContent=on?'🎥 추적':'🎥 전체';b.className=on?'on':''}if(typeof camUi=='function')camUi()}
function view(){const cv=$('#cv');R.zoom??=1;R.zf??=2.8*GS;if(R.cx==null){R.cx=BB.x+BB.w/2;R.cy=BB.y+BB.h/2}
let cx=R.cx,cy=R.cy,z=R.fs*R.zoom;if(R.cam){const p=R.sel.inPit?pitPt(R.sel.d,R.sel.off):(R.sel.wp||pt(R.sel.d,R.sel.off));cx=p[0];cy=p[1];z=R.fs*R.zf}
return{z,ox:cv.width/2-cx*z,oy:cv.height/2-cy*z}}
function clampCam(){R.zoom=Math.max(.7,Math.min(8*GS,R.zoom));R.zf=Math.max(GS,Math.min(10*GS,R.zf));
R.cx=Math.max(BB.x-60,Math.min(BB.x+BB.w+60,R.cx));R.cy=Math.max(BB.y-60,Math.min(BB.y+BB.h+60,R.cy))}
function zoomAt(f,px,py){const cv=$('#cv');if(R.cam){R.zf*=f;clampCam();return}
px??=cv.width/2;py??=cv.height/2;const V=view(),wx=(px-V.ox)/V.z,wy=(py-V.oy)/V.z;R.zoom*=f;clampCam();const z=R.fs*R.zoom;
R.cx=wx-(px-cv.width/2)/z;R.cy=wy-(py-cv.height/2)/z;clampCam()}
function zoomBy(f){zoomAt(f)}
function zoomReset(){setCam(false);R.zoom=1;R.cx=BB.x+BB.w/2;R.cy=BB.y+BB.h/2}
function camInput(){const cv=$('#cv'),P=new Map();let pinch=0;
const loc=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*R.dpr,(e.clientY-r.top)*R.dpr]};
cv.addEventListener('wheel',e=>{e.preventDefault();const[x,y]=loc(e);zoomAt(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.004),x,y)},{passive:false});
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,loc(e));cv.classList.add('drag');if(P.size==2){const[a,b]=[...P.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;const p=loc(e),q=P.get(e.pointerId);
if(P.size==1){const dx=p[0]-q[0],dy=p[1]-q[1];if(R.cam&&Math.abs(dx)+Math.abs(dy)<6*R.dpr)return;{if(R.cam)setCam(false);const z=R.fs*R.zoom;R.cx-=dx/z;R.cy-=dy/z;clampCam()}P.set(e.pointerId,p)}
else if(P.size==2){P.set(e.pointerId,p);const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoomAt(d/pinch,(a[0]+b[0])/2,(a[1]+b[1])/2);pinch=d}});
const up=e=>{P.delete(e.pointerId);pinch=0;if(!P.size)cv.classList.remove('drag')};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('dblclick',e=>{const[x,y]=loc(e);zoomAt(1.6,x,y)});
document.onkeydown=e=>{if(!R||!document.body.classList.contains('rc')||e.target.tagName=='INPUT')return;if(e.key==' '){e.preventDefault();if(!e.repeat)setSp(R.speed?0:R.sp0||1)}else if(e.key=='+'||e.key=='=')zoomBy(1.25);else if(e.key=='-')zoomBy(.8);else if(e.key=='0')zoomReset();else if(e.key=='f'||e.key=='F')setCam(!R.cam);else if(e.key=='p'||e.key=='P')PERF.toggle()}}
/* 슬립스트림(바람막이) 효과 구간: rng = 앞차와의 최대 거리(예전 95), p = 감쇠 지수(예전 .7).
   가까운 거리(~40)의 세기는 예전과 거의 같게 두고, 먼 거리까지 효과가 이어지도록 곡선을 늘렸다. 세기 자체는 c.tow 에 .085 로 곱해지는 값(아래 vd) */
/* rng = 빠를 때의 최대 효과 거리(이전 165 의 80%). 앞차가 느릴수록 짧아진다: v1 이상이면 rng, 그 아래는 속도에 비례해 줄고 min 배까지.
   see = 앞차를 살피는 거리(추월·정렬 판단용, 효과 거리와 별개) */
const SLP={rng:132,see:165,p:1.4,v0:40,v1:200,min:.3,wear:.12};/* wear: 바람막이를 받는 동안 타이어 마모 감소. c.tow 에 곱한다 (바짝 붙으면 약 10% 덜 닳음) */
const slpRng=v=>SLP.rng*Math.max(SLP.min,Math.min(1,(v-SLP.v0)/(SLP.v1-SLP.v0)));
/* 출전 차량 한 대의 시작 상태 (경기와 시작 화면 배경이 함께 쓴다) */
function raceCar(c,i,plan){const lane=i%2?-1:1,ai=c.pl?null:aiInit(c,plan);return tsRaceInit({...c,aiq:c.pl?0:AIQ(),aiSp:ai?ai.stops.map(s=>({...s,done:false})):null,gp:i+1,code:(c.drv.code&&/^[A-Z]{3}$/.test(c.drv.code))?c.drv.code:code(c.drv.name),d:-(Math.floor(i/2)*34+(i%2)*12+16),v:0,tire:c.pl?G.pick[c.di]:(aiWetStart(c.team,plan)||(ai?ai.start:(Math.random()<.35?'S':Math.random()<.7?'M':'H'))),wear:0,mode:c.pl&&G.wk?smOf(c.di):'norm',pit:false,nt:'M',pitT:0,inPit:false,stops:0,lap:1,lapStart:null,last:null,best:null,fin:false,passT:0,psgn:1,pa:null,lane,off:lane*13,ov:0,spin:0,bat:60,em:'auto',ps:0,pk:0,box:0,noise:1,stopT:0,age:0,sec:-1,ss:0,sb:[1e9,1e9,1e9],sc:['','',''],hist:[],dnf:false,drs:false,thr:0,brk:0,zi:-1,drsOk:false,slip:0,dirty:0,tl:null,tlT:0,lt:Math.random()*.4,pen:0,srv:0,pw:0,pw0:0,tow:0,pits:[],w2w:0,sqT:0,sq:0,dive:0,dvX:false,pcd:0,ent:null,entU:0,entC:0,df:0,dfT:0,dfCd:0,dfAct:0,dfTo:0,cut:0,cutT:0,cutTo:0,cutArm:false,bf:0,bfN:0,bfC:null,ign:false,yld:false,ys:0,sm:1,sup:G.wk?(c.pl?csEff(c.di):aiSet(c.team,c.di)):0,sp:c.pl&&G.wk?(G.wk.sp[c.di]||[]).map(s=>({...s})):[]})}
function startRace(){releaseRace();const ti=TI(G.cal[G.race%RACES]),T=CIRC[ti];buildTrack(ti);LAPS=T.l;const wr=wxRace(G.plan.map(v=>Math.random()<.2?pick([0,.4,.9]):v)),plan=wr.plan,tt0=trkTemp(wr.air,wr.sun,plan[0],WXL[wr.lv[0]].c);
const cars=G.grid.map((c,i)=>raceCar(c,i,plan));uniqCodes(cars);
R={cars,t:0,cd:6.4,speed:2,plan,rain:plan[0],rt:plan[0],air:wr.air,sun:wr.sun,tt:tt0,twf:twFactor(tt0),tth:[],rubH:[],mmL:[],lv:wr.lv,cl:WXL[wr.lv[0]].c,ct:WXL[wr.lv[0]].c,lead:1,gtab:'lap',grOn:false,dnf:[],fin:[],done:false,acc:0,lastMon:0,pl:cars.filter(c=>c.pl),flag:0,scT:0,gb:[1e9,1e9,1e9],gm:0,sig:'',msg:'',msgT:0,rcl:[],
dec:Array.from({length:150*GS*GS},()=>({x:BB.x-120+Math.random()*(BB.w+240),y:BB.y-120+Math.random()*(BB.h+240),r:rnd(4,12),c:Math.random()<.5?'#527f42':'#4b7a3d'}))};
R.sel=R.pl[0];R.cd+=Math.random()*1.2;R.cd0=R.cd;
const raw=[...Array(800)].map((_,i)=>{const s=i*TL/800,a=head(s+12)-head(s-12);return Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))/24});
R.cur=raw.map((_,i)=>{let t=0;for(let k=-5;k<=5;k++)t+=raw[(i+k+800)%800];return t/11});document.body.classList.add('rc');
$('#app').innerHTML=`<canvas id="cvT"></canvas><canvas id="cvR"></canvas><canvas id="cv"></canvas><canvas id="cvU"></canvas><canvas id="cvL"></canvas><div class="ov" id="hd"><b class="ttl">R${G.race+1} ${T.n}${nightTag(T)?' '+nightTag(T):''}</b><span id="lp"></span><span style="flex:1"></span><span class="hg seg"><button id="grb" onclick="toggleGr()" title="그래프와 수치표">📊 그래프</button><button id="pwb" onclick="pwToggle()" title="피트 월 · 무전">📻 피트월</button><button id="cmb" onclick="cmToggle()" title="레이스 코멘트 (사고·페널티·전략 소식)">💬 코멘트</button><button id="stgb" onclick="stToggle()" title="피트스톱 전략">🧭 전략</button><button id="cdb" onclick="cdToggle()" title="차량 상태">🔧 차량</button></span><span class="hg"><button id="camb" onclick="setCam(!R.cam)" title="전체 화면 / 추적 카메라">🎥 전체</button><button id="gmb" onclick="R.gm^=1;uiHud()" title="순위표 간격 기준 전환">⏱ 앞차 간격</button><details class="dd" id="pnm"><summary title="화면에 표시할 패널">👁 패널</summary><div class="ddm"><button id="pb1" onclick="panel('notw')">순위표</button><button id="pb3" onclick="panel('nost')">차량 상태</button><button id="pb2" onclick="panel('noside')">텔레메트리</button></div></details></span><span class="hg sgm"><button id="sp0" onclick="setSp(R.speed?0:R.sp0||1)">⏸</button>${[1,2,4,8].map(s=>`<button id="sp${s}" class="${s==2?'on':''}" onclick="setSp(${s})">x${s/2}</button>`).join('')}</span></div><div id="rubi"><span id="fl"></span></div><div id="left"><div class="ov" id="tw"></div><div class="pn" id="tel"></div></div><div class="ov" id="st"></div><div class="ov" id="ctl"></div><div id="zm"><button onclick="zoomBy(1.25)" title="확대 (+)">＋</button><button onclick="zoomBy(.8)" title="축소 (−)">−</button><button onclick="zoomReset()" title="전체 맞춤 (0)" style="font-size:13px">⤢</button></div><div class="ov" id="gr" style="display:none"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:6px">${gtabs('gt','gTab')}<span style="flex:1"></span><button id="grn" onclick="chNum()" title="그래프 위 수치 표시 방식">🔢 수치: 자동</button><button id="grtb" onclick="chTable()" title="랩별 수치표 보기/숨기기">📋 수치표</button><button onclick="toggleGr()">✕</button></div><div id="grl" class="mut" style="margin-bottom:4px"></div><canvas id="grc" width="760" height="340"></canvas><div id="grv" class="grv mut">그래프 위에 커서를 올리면 그 랩의 수치가 표시됩니다</div><div id="grt" class="tw"></div></div><div class="pn" id="mmw"><canvas id="mm" width="200" height="130"></canvas></div><div id="done"></div>`;
$('#tw').onpointerdown=e=>{const r=e.target.closest('tr');if(r)R.sel=R.cars[+r.dataset.i]};
$('#mm').onclick=e=>{const r=e.target.getBoundingClientRect(),m=R.mmT;if(!m)return;const px=(e.clientX-r.left)*200/r.width,py=(e.clientY-r.top)*130/r.height;setCam(false);R.cx=(px-m.ox)/m.sc;R.cy=(py-m.oy)/m.sc;if(R.zoom<2*GS)R.zoom=2.5*GS;clampCam()};
$('#tw').ondblclick=e=>{const r=e.target.closest('tr');if(r){R.sel=R.cars[+r.dataset.i];setCam(true)}};
$('#st').onpointerdown=$('#tw').onpointerdown;$('#st').ondblclick=$('#tw').ondblclick;if(innerWidth<800)document.body.classList.add('notw','noside');else document.body.classList.remove('notw','noside');
layersInit();camInput();const ro=new ResizeObserver(()=>fit());['#hd','#ctl'].forEach(s=>ro.observe($(s)));R.ro=ro;fit();if(typeof uiHud=='function')uiHud();cancelAnimationFrame(raf);let last=performance.now();
const loop=now=>{if(!fpsGate(now)){raf=requestAnimationFrame(loop);return}PERF.frame(now);R.live=true;const dt=Math.min(.25,(now-last)/1000);/* 화면이 버벅여도 시계가 늦어지지 않도록 4fps 까지 보정 */PERF.auto(now,(now-last)/1000);last=now;let left=dt*R.speed*PACE;const t0=performance.now();while(left>1e-6){const u=Math.min(1/60,left);step(u);left-=u}PERF.rec('step',performance.now()-t0);
if(!$('#pod'))draw();/* 시상식이 화면을 덮는 동안은 트랙을 그리지 않는다 (fps) */if(now-R.lastMon>200){R.lastMon=now;PERF.time('mon',mon)}raf=requestAnimationFrame(loop)};rcLoad(R,()=>{last=performance.now();raf=requestAnimationFrame(loop)})}
/* 경기 들어가기 전 로딩 화면: 배경(날씨별)을 굽는 동안 진행률을 보여 준다. 끝나면 go() 로 경기 시작 */
function rcLoad(R0,go){
 const T=TK(),wl=WXL[(R0.lv||[0])[0]],ov=document.createElement('div');ov.id='rcLoad';
 ov.innerHTML='<div class="hl-in"><small>RACING MANAGER</small><h1>경기 준비 중…</h1><div class="hl-bar"><i></i></div><p class="hl-msg">0%</p><div class="hl-tip on"><b>R'+(G.race+1)+' · '+T.n+'</b><span>'+(wl?wl.ic+' '+wl.n:'')+(nightTag(T)?' · 🌙 야간 경기':'')+'<br><small style="letter-spacing:0;font-size:12px;color:#8a94ab;font-weight:400">경기 중 날씨가 바뀌어도 끊기지 않도록 배경을 미리 준비하고 있어요</small></span></div></div>';
 document.body.appendChild(ov);
 const bar=ov.querySelector('.hl-bar i'),msg=ov.querySelector('.hl-msg');let ended=false;R0.loading=true;
 const fin=()=>{if(ended)return;ended=true;R0.loading=false;bar.style.width='100%';msg.textContent='100%';ov.classList.add('out');setTimeout(()=>ov.remove(),450);if(R===R0)go()};
 const g=raceBakeG();
 const tick=()=>{if(ended)return;if(R!==R0){ended=true;ov.remove();return}
  try{const t0=performance.now();for(;;){const r=g.next();if(r.done){fin();return}const v=r.value,pc=Math.min(99,Math.round(v.p*100));bar.style.width=pc+'%';msg.textContent=pc+'% · '+v.t;if(performance.now()-t0>10)break}}
  catch(e){console.warn('배경 준비 실패 (경기 중에 굽습니다):',e);R0.bgv=null;R0.bg=null;fin();return}
  requestAnimationFrame(tick)};
 setTimeout(tick,80)}

const SPEEDUP=1.2,PACE=SPEEDUP/K;/* 속도값 1(화면 표시 x0.5) = 실제 시간의 SPEEDUP 배, 버튼 글자는 속도값÷2: 화면 표시 시간은 시뮬레이션 시간×K 이므로 1/K 로 흘려보낸다. 시뮬레이션 값·밸런스에는 영향 없음 */
function setSp(s){if(!s&&R.speed)R.sp0=R.speed;R.speed=s;const p=$('#sp0');p.textContent=s?'⏸':'▶';p.className=s?'':'on';[1,2,4,8].forEach(x=>$('#sp'+x).className=x==s?'on':'')}
const LOCK={brk:75,p:.02,t0:.6,t1:.9,wear:1,grip:.5,rec:1.2,recTop:.4,steer:.32,max:.2,edge:46,exitOv:30,exitK:3,damp:6,yawRate:1,recAcc:.45};/* 휠락: 제동 페달 문턱(%) · 제동 구간당 확률 · 지속(초) · 마모 증가 · 남는 제동력 · 잠긴 동안 조향이 듣지 않아 차는 직진 관성으로 코너 바깥으로 밀린다(lkA = 트랙 방향 대비 차체 각) · rec 풀린 뒤 접지 회복까지(초) · recTop 회복 중 조향 한계 배율 · steer 잠긴 채 꺾어 둔 앞바퀴 각 · max 최대 어긋남(rad) · edge 잠긴 채 밀려도 넘지 않는 |off| (트랙 가장자리 34 + 연석 조금) · exitOv·exitK 풀린 뒤 이 옆 속도 위로는 초당 exitK 비율로 서서히 감쇠 · damp 가장자리에서 바깥 옆 속도 감쇠율 · yawRate 휠락·회복 중 차체 회전 속도 상한(rad/s) · recAcc 접지 회복 시작 때 가속 배율(회복되며 1 로) */
/* ---------- 현실성: 연료 무게 · 공력 그립 · 드라이버 피로 (G-포스 자료 반영) ----------
   연료: 레이스 시작 약 100kg → 완주 때 0 (2026 규정 최소 차체 768kg 은 연료 제외). 질량 m = 768+연료.
     횡G·제동 한계는 질량에 반비례(mu·m·g / m 은 같지만 다운포스·하중 이동 때문에 무거울수록 한계가 낮다 → 지수로 반영), 가속은 출력/질량.
     기준 연료량(ref)에서 1.0 이 되도록 정규화해 기존 밸런스(평균 랩타임)는 유지하고, 초반은 느리고 후반은 빨라지는 경향만 더한다.
   공력: 횡 접지 한계 = 기계 그립 + 다운포스(속도²). 저속 코너는 한계가 낮고 고속 코너(실버스톤 Copse·스즈카 130R)는 높다. ref 속도에서 1.0.
   피로: 5g 안팎의 하중이 반복되며 목·시야 피로가 누적 → 후반 락업·스핀 확률 증가(컨시스턴시 능력치가 높을수록 완만). */
const FUEL={max:100,mass:768,ref:50,lat:.6,brk:.8,pwr:1,top:.05,wear:.2};
const AEROG={ref:100,k:.21,min:.82,max:1.3,gLat0:1.6,gLat1:3.9,gBrk0:2.2,gBrk1:3.4,gAcc:1.7};
const FAT={lock:.4,spin:.3,lat:.02,from:.35};
const raceProg=c=>Math.max(0,Math.min(1,Math.max(0,c.d)/(TL*(c.endL||LAPS))));
const fuelKg=c=>FUEL.max*(1-raceProg(c));
const massK=c=>(FUEL.mass+FUEL.ref)/(FUEL.mass+fuelKg(c));
const fatigue=c=>{const p=Math.max(0,(raceProg(c)-FAT.from)/(1-FAT.from));return p*p*(1.5-(c.drv.con??50)/100)};
const latV=(lat,v)=>lat*Math.max(AEROG.min,Math.min(AEROG.max,1+AEROG.k*((v/AEROG.ref)**2-1)));
const grip=c=>{const w=c.wear,u=w/100,r=R.rain||0,pen=tyrePen(c.tire,r,c.drv.wet);return TIRE[c.tire].g*(1-tempPen(c.tire,R.tt))*rubGrip(c.tire)*(c.gvK||1)*partPerf(c)*famK(c)*(1+(c.sup||0)*.00012)*(1-pen)*(1-tyreFall(w))};
/* 체커기(F1 방식): 선두가 결승선을 통과하면 나머지 차량은 다음 결승선 통과가 마지막이다.
   endL = 그 차가 마치게 되는 랩 수. 순위는 완주 랩 수 → 통과 순서(끝난 차) / 주행 거리(달리는 차) */
const endL=c=>c.endL||LAPS;
const gone=c=>c.fin&&c.d>endL(c)*TL+300;
const lapped=(c,l)=>!c.dnf&&(R.fin.length?endL(c)<LAPS:l.d-c.d>=TL);
function chequer(w){for(const c of R.cars)if(c!==w&&!c.dnf&&!c.fin)c.endL=Math.min(LAPS,Math.floor(Math.max(0,c.d)/TL)+1)}
function order(){return[...R.cars].sort((a,b)=>{if(a.dnf!=b.dnf)return a.dnf?1:-1;const l=endL(b)-endL(a);if(l)return l;if(a.fin&&b.fin)return R.fin.indexOf(a)-R.fin.indexOf(b);if(a.fin)return-1;if(b.fin)return 1;return b.d-a.d})}
function step(dt){if(R.done)return;if(DRV.solo){R.intro=0;R.cd=0;R.t+=dt;drvStep(dt*DRV.rate);return}if(R.intro===undefined)introStart();if(R.intro){introStep(dt);return}if(R.cd>0){R.cd-=dt/(2*PACE);return}/* 출발 신호: 화면 x1(속도값 2)에서 불 하나 = 1초. 트랙 K 와 무관 */R.t+=dt;R.rt=R.plan[Math.min(LAPS,R.lead)-1];R.rain+=Math.sign(R.rt-R.rain)*Math.min(Math.abs(R.rt-R.rain),dt*.06);R.ct=WXL[R.lv[Math.min(LAPS,R.lead)-1]].c;R.cl+=Math.sign(R.ct-R.cl)*Math.min(Math.abs(R.ct-R.cl),dt*.06);{const li=Math.min(LAPS,R.lead)-1;R.mmL[li]=(R.mmL[li]||0)+wxMM(R.rain)*dt*K/3600}{const tg=trkTemp(R.air,R.sun,R.rain,R.cl);R.tt+=(tg-R.tt)*Math.min(1,dt*WXC.lagT);R.twf=twFactor(R.tt);R.tth[Math.min(LAPS,R.lead)-1]=R.tt}wetStep(dt);roadStep(dt);rubStep(dt);R.rubH[Math.min(LAPS,R.lead)-1]=R.rubL;partStep(dt);
vscStep(dt);nuStep();jumpStep();incWorld(dt);drvStep(dt);if(R.red)return;/* 이번 프레임에 적기 발령 */const o=order(),sc=R.flag==2,neu=R.flag>=2;let yel=false;R.lead=o[0].lap;if(sc)scRun(dt,o);
const mv=(c,t,sp)=>{const e=t-c.off;c.off+=Math.sign(e)*Math.min(Math.abs(e),dt*sp)};
const mvs=(c,t)=>steerTo(c,t,dt);
o.forEach((c,i)=>{
if(c.ix)return;/* 사고 진행 중: js/incident.js 가 움직임을 맡는다 */
if(gone(c)){c.v=0;return}
if(c.dnf){c.v=0;return}
if(c.ps){pitRun(c,dt,sc,mv,o);return}
if(c.stopT>0){c.stopT-=dt;yel=true;c.v=Math.max(0,c.v-170*dt);c.d+=c.v*dt;c.spin+=c.v*dt*.07;c.ov=0;if(c.stopT<=0)c.spin=0;{const sd0=ks(c.d)>0?-1:1;mv(c,sd0*(roGravAt(c.d,sd0)?68:50),45)}return}
if(sancStep(c))return;
if(ftStep(c,dt,neu))return;/* 시케인 탈출로 (js/trackfeat.js) */
 /* 랩 시작 뒤에 비가 바뀔 수 있어 AI 는 피트 입구 직전에 한 번 더 판단 */
 if(!c.pl&&!c.fin&&c.d>0){const ah=(((pitG().a-c.d)%TL)+TL)%TL,n=Math.round((c.d+ah)/TL);if(ah<STW.call&&c.wxK!==n&&n>0&&n<LAPS){c.wxK=n;aiWetCall(c)}}
const k=Math.round(c.d/TL),rel=c.d-k*TL;
if(c.pit&&!c.fin&&k>0&&k<endL(c)&&rel>=pitG().a-54/GS&&rel<pitG().a+90/GS){c.ps=1;c.lkT=c.lkR=0;/* 피트에 들어가면 휠락 상태 해제(피트 안에서는 lockCheck 가 돌지 않아 타이머가 남던 문제) */sancEnter(c);c.pit=false;c.eo=c.off;c.pr0=rel;c.inPit=true;c.pslope=Math.tan(c.yaw||0);c.t3=0;c.pk=k;c.box=k*TL+boxS(c);c.passT=0;c.xm=c.ot=false;c.xg=0;c.slip=c.dirty=0;return}
const t=c.team,m=mdOf(c),q=drvSpd(c.drv,'pace',R.rain)/100,kC=ks(c.d),kA=Math.max(Math.abs(kC),Math.abs(ks(c.d+45)),Math.abs(ks(c.d+90))*.8);
const pE=.93+(t.rd.eng+engPow(t))*.0014,pA=.93+t.rd.aero*.0014,cB=t.rd.chs+focMod(t).cb,bB=t.rd.bat+focMod(t).bb,AS=aeroSplit(t);
let vd=BASE*((pE+pA)/2)*(.95+drvSpd(c.drv,'pace',R.rain)*.001)*grip(c)*m.s*c.noise*(1-kA*(.2-.12*(.25*q+.15*drvSpd(c.drv,'tm',R.rain)/100+.35*drvSpd(c.drv,'cor',R.rain)/100+.25*drvSpd(c.drv,'brk',R.rain)/100)));
const scv=sc?scSpeed(c,o):0;if(sc)vd=Math.min(vd,scv);if(R.t<4)vd*=1+((c.drv.st??50)-50)*.0006*(1-R.t/4);
let near=null,blk=null;
for(let j=i-1;j>=0;j--){const a=o[j],g=a.d-c.d;if(g>SLP.see)break;if(a.ps==2||a.fin||a.dnf)continue;if(!near)near=a;if(!blk&&g<(sc?40:32)&&Math.abs(c.off-a.off)<(a.v<BLKG.slow?BLKG.pass:13.5))blk=a}
if(!blk)for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin||a.yld)continue;const L=c.d-a.d,k=Math.round(L/TL),ph=a.d+k*TL-c.d;if(k>=1&&ph>0&&ph<(sc?40:32)&&Math.abs(c.off-a.off)<(a.v<BLKG.slow?BLKG.pass:13.5)){blk=Object.create(a,{d:{get:()=>a.d+k*TL}});break}}
let atk=!!near&&near.d-c.d<45;if(!atk)atk=R.cars.some(a=>a!==c&&!a.dnf&&!a.ps&&c.d>a.d&&c.d-a.d<35);
c.vis=sprayBlind(c,near);vd*=1-RFX.pace*c.vis;/* 앞차 물보라에 가린 시야 */
const straight=kA<.2&&!neu&&c.d>0;
/* 2026 규정: ① 액티브 에어로 — 직선은 X-모드(윙을 눕혀 항력↓, 주요 직선 구간 최대·그 밖의 직선 60%), 코너·제동·우천은 Z-모드(다운포스)
   ② 오버테이크 모드 — 앞차와 1초 이내(화면 간격 기준)일 때 추가 전기 출력, 직선 구간 제한 없이 배터리 전략대로 사용 */
{const xg=straight&&R.rain<.55?(inX(c.d)?1:.6):0;c.xm=xg>0;c.xg=xg;if(c.xm)vd*=1+(.012+AS.rw*AEF.xm)*xg}
{let gT=99;for(let j=i-1,n=0;j>=0&&n<3;j--,n++){const a=o[j];if(a.ps||a.fin||a.dnf)continue;gT=(a.d-c.d)/Math.max(80,c.v)*K;break}
const on=c.ot,gate=on?1.25:1,em=c.em,okA=!neu&&c.d>0&&c.lap>1&&!(c.fl&&c.fl.bat);
let w=false,k=1;
if(em=='auto'){/* 자동: 드라이버 판단력(추월·수비·안정)에 따라 공격 / 부스트 / 충전 중 하나를 고른다. 고른 모드는 c.am */
 const d=c.drv,iq0=((d.ovt??d.pace)+(d.def??d.pace)+(d.con??d.pace))/3,en=eneEff(c),iq=iq0*.35+en*.65/* 에너지 관리가 배터리 판단의 중심 */,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),last=iq>=60&&c.lap>=LAPS-1;
 let gB=99;for(let j=i+1;j<o.length;j++){const a=o[j];if(a.ps||a.fin||a.dnf)continue;gB=(c.d-a.d)/Math.max(80,a.v)*K;break}
 const res=last?3:cl(22-(iq-50)*.3,8,30),full=last?35:cl(92-(iq-50)*.5,72,96),was=c.am;let am='off';
 if(okA){if(gT<gate&&kA<.35&&c.bat>(was=='atk'?res*.4:res))am='atk';
  else if(straight&&((iq0>=55&&gB<.8&&c.bat>(was=='str'?res*.6:res+8))||c.bat>(was=='str'?full-15:full)))am='str'}
 c.am=am;w=am!='off';if(am=='str')k=REG27.boostK}
else if(em=='atk')w=okA&&gT<gate&&kA<.5&&c.bat>(on?0:3);
else if(em=='str'){w=okA&&straight&&c.bat>(on?0:8);k=REG27.boostK}
c.ot=w;c.otK=k;if(w){vd*=1+.045*k*(.85+bB*.003)*(.94+.12*eneEff(c)/100);c.bat=Math.max(0,c.bat-11*(1.2-bB*.004)*batDrain(c)*dt)}}
const g0=near?near.d-c.d:999,lt0=near?Math.abs(c.off-near.off):99,dwD=near&&lt0<11&&g0<90?1-g0/90:0,rg=near?slpRng(near.v):0,dw=near&&lt0<17&&g0<rg?(1-lt0/17*.6)*Math.pow(1-g0/rg,SLP.p):0;
c.slip=dw*(1-Math.min(1,kA*2));c.towBy=c.slip>.01?near:null;/* 화면 표시용: 누구의 바람막이를 받는 중인지 */c.dirty=dwD*Math.min(1,kA*2.5);c.tow=Math.max(c.slip,(c.tow||0)-dt/1.2);vd*=1+.085*c.tow-.07*c.dirty;
const fcap=flagLimit(c,near);vd=Math.min(vd,fcap);if(c.noPass||neu)c.passT=0;
/* 팀 오더 '순위 유지'(js/pitwall.js pwOrder): 바로 앞의 같은 팀 차는 추월하지 않고 속도를 맞춘다. 서 있거나 아주 느린 차는 제외 */
if(c.pl&&R.tord==='hold'&&near&&near.pl&&!near.ps&&!(near.stopT>0)&&near.v>=BLKG.slow&&near.d-c.d<40){c.noPass=true;c.passT=0;if(near.d-c.d<32)vd=Math.min(vd,Math.max(near.v*.995,BASE*.3))}
feintStep(c,dt,neu,blk,kA);if(c.ft){c.passT=0;
  if(c.ft.ph==='go'&&blk&&blk.num===c.ft.a.num&&blk.d-c.d>13)blk=null;/* 반대쪽으로 갈아타며 뒤를 가로지를 때는 속도를 죽이지 않는다 */}
 if(c.passT>0){c.passT-=dt;if(!c.pa||c.d>c.pa.d+24||c.passT<=0)c.passT=0}
else if(blk&&!neu&&!c.noPass&&!c.ft&&!(c.ftT>0)&&vd>blk.v*1.008&&Math.random()<passX(c,blk)*(1-RFX.pass*c.vis)*1.6*dt*(c.drv.tr=='공격형'?1.5:c.drv.tr=='안정형'?.7:1)*(.6+.8*(c.drv.ovt??50)/100)*(1.35-.7*(blk.drv.def??50)/100)*(1+2.5*(c.tow||0)*(kA<.25?1:.3))*(c.tuck>R.t?0:vd<blk.v*1.025&&LAPS-c.lap>1&&c.drv.tr!='공격형'?1-.7*awOf(c):1)){c.passT=2.5;c.pa=blk;c.psgn=blk.off>8?-1:blk.off<-8?1:(Math.random()<.5?1:-1);{const aw=awOf(c),f=x=>laneScore(c,Math.max(-30,Math.min(30,x)),vd,90);if(Math.random()<.25+.75*aw){const A=f(blk.off+18),B=f(blk.off-18);if(A!=B)c.psgn=A>B?1:-1}}}
const rl=drvRL(c,c.d+c.v*.3*(1-.7*RLH(c.d)),.45+.55*drvSpd(c.drv,'cor',R.rain)/100);/* 조금 앞을 보고 라인을 잡는다 */c.tlT-=dt;c.lt-=dt;if(c.passT<=0&&c.lt<=0)laneFind(c,vd,kA,rl,blk,sc);
let to=Math.max(-33.5,Math.min(33.5,rl+(near&&near.d-c.d<30?c.lane*7*(1-Math.min(1,Math.abs(kC)*1.5)):0)+Math.sin(c.d*.011+c.num)*4*(1-(c.drv.con??50)/100)));/* 라인이 연석 직전(±31)까지 가므로, 흔들림·옆차 간격이 더해져도 흰 선(트랙 리미트) 밖으로 나가지 않게 ±33.5 로 제한 */if(c.tl!=null&&c.tlT>0&&c.passT<=0)to=c.tl;
c.dev0=rl;/* 슬립스트림 활용: 직선에서 앞차 뒤로 정렬해 바람막이를 받고, 가까워지면 옆으로 빠지며 추월 (판단력 높을수록 정확하게 붙음) */
if(c.passT<=0&&near&&!neu&&!c.noPass&&kA<.22&&!(near.stopT>0)&&near.d-c.d>24&&near.d-c.d<SLP.see+15&&Math.abs(near.off-c.off)<26&&!(c.tl!=null&&c.tlT>0)){const aw=awOf(c);to=near.off+(1-aw)*rnd(-1,1)*8}
if(c.passT>0){to=c.pa.off+c.psgn*18;if(Math.abs(to)>30){c.psgn*=-1;to=c.pa.off+c.psgn*18}}
{const RU=RULES,act=c.d>0&&!c.fin&&!neu;c.sm=1;const ak=Math.abs(kC),kU=ks(c.d+75),bz=Math.abs(kU)>.45&&ak<.35;
/* 1) 방어: 뒤차가 붙었을 때 진로 변경 횟수 제한 */
let ch=null;if(act)for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;const g=c.d-a.d;if(g>0&&g<30&&Math.abs(a.off-c.off)<16&&(!ch||g<c.d-ch.d))ch=a}c.cp=ch?1:0;/* 뒤차가 바짝 붙음 → 침착함 압박(prsOf) */
c.dfCd-=dt;
if(ch&&(kA<.25||bz)&&!(c.toY&&ch===c.toY)){c.dfT=3;if(c.dfAct<=0&&c.dfCd<=0&&Math.random()<dt*(ch.ft&&ch.ft.a===c&&ch.ft.ph==='bait'&&c.df<RU.def.free?(ch.ft.read?.15:4):.6)*(c.mode=='def'?2.5+3*mdQ(c.drv,'def'):1)*(1+reaQ(c.drv))*(.4+(c.drv.def??50)/100)*(c.drv.tr=='공격형'?1.3:c.drv.tr=='안정형'?.7:1)){c.dfCd=.6;const pb=(c.drv.tr=='공격형'?.06:c.drv.tr=='안정형'?.008:.02)*cmpX(c,1.5,1);
if(bz){if(Math.random()<pb*.7*EVK){c.dfAct=.5;c.dfTo=Math.max(-26,Math.min(26,ch.off+rnd(-3,3)));rcEv(c,'브레이킹 중 진로 변경',RU.brk.s);rcBrkHit(c,ch)}}else if(c.df<RU.def.free||Math.random()<pb*EVK){c.df++;c.dfAct=.7;c.dfTo=Math.max(-26,Math.min(26,ch.off+rnd(-3,3)));if(c.df>RU.def.free)rcEv(c,'방어 진로 변경 반복',RU.def.s)}}}
else if((c.dfT-=dt)<=0)c.df=0;
if(c.dfAct>0){c.dfAct-=dt;to=c.dfTo}
/* 2) 트랙 리미트는 '시도'가 아니라 결과: 한계 코너링·휠락·옆 차의 압박으로 선 밖에 나가면 tlStep(js/sanction.js)이 위치로 판정 */
advStep(c);
/* 4) 코너 휠투휠: 공간의 의무 / 다이브봄 / 시케인 */
if(c.sqT>0){c.sqT-=dt;c.sm*=.93}
const cin=ak>.35?(kC>=0?1:-1):(kU>=0?1:-1),inC=ak>.35||bz;
let rv=null;if(act&&inC)for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;if(Math.abs(a.d-c.d)<14&&Math.abs(a.off-c.off)<26&&(!rv||Math.abs(a.off-c.off)<Math.abs(rv.off-c.off)))rv=a}
if(act&&bz&&blk&&!c.noPass&&!c.ft&&c.passT<=0&&near&&near.d-c.d<26&&Math.random()<dt*1.3*passX(c,blk)*(1+.8*reaQ(c.drv))*(c.drv.tr=='공격형'?1.5:c.drv.tr=='안정형'?.6:1)*(.5+(c.drv.ovt??50)/100)){c.passT=2.5;c.pa=blk;c.psgn=cin;if(Math.random()<.12*(c.drv.tr=='공격형'?1.6:c.drv.tr=='안정형'?.4:1)*(1.5-(c.drv.brk??50)/100)){c.dive=1.6;c.dvX=false}}
if(rv){const gap=Math.abs(c.off-rv.off),inside=c.off*cin>rv.off*cin,away=c.off>=rv.off?1:-1;c.w2w=R.t+.6;c.w2wR=rv;/* 휠투휠 상대(순위표 아이콘 테두리 색) */c.sm*=.992;
if(bz&&inside&&c.d>rv.d-8&&!(c.ent===rv&&c.entU>R.t)){c.ent=rv;c.entU=R.t+1.8;c.entC=cin;if(c.pl||rv.pl){rEv('race:msg',c,{kind:'battle',vs:rv.code},'#'+c.num+' '+c.code+' vs #'+rv.num+' '+rv.code+' 휠 투 휠',4)}}
const rEnt=rv.ent===c&&rv.entU>R.t,cEnt=c.ent===rv&&c.entU>R.t,chain=(cEnt&&c.entC!==cin)||(rEnt&&rv.entC!==cin);
if(rEnt||cEnt){
if(!inside||chain){if(c.sq>0){c.sq-=dt;to=Math.max(-44,Math.min(44,rv.off-away*14))}else if(gap>=12&&Math.random()<dt*EVK*.35*(c.drv.tr=='공격형'?1.6:c.drv.tr=='안정형'?.4:1)*cmpX(c,1.5,1))c.sq=.7;else if(gap<15)to=Math.max(-28,Math.min(28,rv.off+away*15))}
c.sqCh=chain/* 페널티는 상대가 실제로 트랙 밖으로 밀려났을 때 limitCut 에서 */
}}
else{if(c.sq>0)c.sq=0;c.sqCh=false}
if(c.dive>0){c.dive-=dt;if(!bz&&ak>.35){to=-cin*24;c.sm*=.96;if(!c.dvX)for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;if(Math.abs(a.d-c.d)<14&&Math.abs(a.off-c.off)<16){c.dvX=true;if(Math.random()<.2+.6*cmpOf(a.drv)/100){a.sqT=.6;break}/* 상대가 침착하게 피해 접촉 없음 */rcTry(c,a,()=>{rcSanction(c,'SG','위험한 다이브봄 (충돌 유발)',RULES.lp.severe);a.sqT=1.2;partDmg(c,'다이브봄 접촉',3,8);partDmg(a,'접촉',3,8)},1,()=>{rcEv(c,'다이브봄 (상대를 코스 밖으로 밀어냄)',RU.dive.s,RU.dive.pp);a.sqT=1.2});break}}}}
to=rcRule(c,to,{act,dt,kA,ak,bz,cin,ch});/* F1 규칙 층 (js/racecraft.js) */
/* 3) 블루플래그: 1랩 뒤처진(곧 따라잡힐) 차는 무조건 양보한다 — 무시 없음.
   선두권 차가 BFR 안으로 접근하면 즉시 한쪽 가장자리(c.ys)로 비키고 감속, 추월한 차가 40px 이상 앞서 나가거나 BFR+50 보다 멀어질 때까지 유지(바로 풀면 다시 붙어 깜빡임) */
const BFR=110;let lf=null;if(act)for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;const L=a.d-c.d,k=Math.round(L/TL),ph=L-k*TL;if(k>=1&&ph<0&&ph>-BFR&&(ph>-50||a.v>c.v*1.02)&&(!lf||ph>lf.ph)){
 /* 확실히 선두보다 빠른 차는 양보하지 않고 그대로 앞서 나간다: 제약 없는 속도(pot)가 3% 이상 높거나, 이미 한 번 양보했다가 다시 추월한 상대는 90초간 무시 */
 if(a.pot>0&&c.pot>a.pot*1.03)continue;if(c.bfIg&&c.bfIg.a===a&&c.bfIg.t>R.t)continue;lf={a,ph}}}
if(c.bfC){const a=c.bfC,L=a.d-c.d,k=Math.round(L/TL),ph=L-k*TL;
if(!act||a.dnf||a.ps||a.fin||k<1||ph>=40||ph<-BFR-50){if(ph>=40&&k>=1)c.bfRel={a,t:R.t};c.bfC=null;c.yld=false;c.ys=0}}
if(c.bfRel){const a=c.bfRel.a,L=a.d-c.d,k=Math.round(L/TL),ph=L-k*TL;/* 양보해 준 뒤 45초 안에 도로 추월하면 그 상대는 다시 양보하지 않는다(양보→추월 반복 방지) */
 if(R.t-c.bfRel.t>45||k<1||a.dnf)c.bfRel=null;else if(ph<0&&ph>-BFR){c.bfIg={a,t:R.t+90};c.bfRel=null}}
if(!c.bfC&&lf){c.bfC=lf.a;c.yld=true;c.ign=false;c.ys=Math.abs(c.off)>14?Math.sign(c.off):(c.off>=lf.a.off?1:-1);if(c.pl){rEv('race:msg',c,{kind:'blue'},'#'+c.num+' '+c.code+' 블루플래그',4)}}
if(rv&&!c.ft&&!(c.tuck>R.t)&&c.off*cin<=rv.off*cin&&rv.d>c.d-3&&LAPS-c.lap>0&&Math.random()<dt*.9*awOf(c)*(c.drv.tr=='공격형'?.35:c.drv.tr=='안정형'?1.5:1)*(c.wear>55?1.5:1)){c.tuck=R.t+1.8;c.tuckA=rv;c.passT=0}
if(c.tuck>R.t){const a=c.tuckA;if(!a.dnf&&!a.ps){to=a.off;if(a.d-c.d<18)c.sm*=.975}}
if(c.bfC&&c.yld){to=c.ys*26;c.sm*=.9}
/* 팀 오더 '자리 교환': 뒤차(c.toY)가 110px 안으로 붙으면 비켜 주고 감속. 뒤차가 8px 이상 앞서면 완료, 25초 안에 못 지나가면 포기. SC·VSC 중에는 기다린다 */
if(c.toY){const a=c.toY;if(R.tord!=='swap'||c.dnf||c.fin||a.dnf||a.fin)c.toY=null;
 else if(a.d>c.d+8&&c.d>0){c.toY=null;pwSwapEnd(c,a,true)}
 else if(act&&!c.ps&&!a.ps&&c.d-a.d<110){c.toYt=(c.toYt||0)+dt;if(c.toYt>25){c.toY=null;pwSwapEnd(c,a,false)}else{to=c.ys*26;c.sm*=.9}}}
else if(act){/* 양보 중인 주회 차를 추월하는 쪽: 그 차가 비킨 반대쪽 차선으로 돌아 지나간다 */
for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin||!a.yld)continue;const L=c.d-a.d,k=Math.round(L/TL),ph=a.d+k*TL-c.d;if(k>=1&&ph>-16&&ph<70&&Math.abs(c.off-a.off)<22){to=Math.max(-27,Math.min(27,a.off-a.ys*22));break}}}
}
if(c.ft){to=feintTo(c);c.tuck=0;if(c.ft.ph==='go')c.sm*=1+(.01+.035*fntOvt(c))*(1-Math.min(1,R.rain||0)*(1-(c.drv.wet??50)/100))}
/* 피트에 들어갈 차는 입구 앞에서 미리 피트 쪽 가장자리로 붙는다 (반대편에서 가로질러 꺾어 들어가지 않도록) */
if(c.pit&&!c.fin&&c.d>0){const P=pitG(),ah=(((P.a-c.d)%TL)+TL)%TL,kk=Math.round((c.d+ah)/TL);
 if(ah<PITX.lean&&kk>0&&kk<endL(c))to+=(P.side*PITX.edge-to)*q5(Math.min(1,(1-ah/PITX.lean)/.72))}/* 입구 훨씬 앞(lean)부터 q5 곡선으로 천천히 피트 쪽 가장자리에 붙고, 입구 앞 28% 지점에서 완전히 붙는다 */
if(c.d>0)vd=Math.min(vd,fcap);
to=incAvoid(c,to);c.dev=to-c.dev0;
{const tl=c.sq>0?44:c.evT>R.t?40:30;if(!c.pb)mvs(c,Math.max(-tl,Math.min(tl,to)))}/* 압박(c.sq) 중에는 상대 쪽으로 더 파고들 수 있다 */
tlStep(c,dt,kC,neu,to);
if(blk)vd=Math.min(vd,blk.v);
if(!neu&&c.d>0&&Math.abs(kC)>.55&&Math.random()<dt*EVK*INC.pSpin*roadRisk(c)*(1+RFX.spin*c.vis)*(1+SLD.spin*Math.abs(c.sl||0))*(1-PRO.spin*proEff(c.team,c.drv)/100)*(1+R.rain*(c.tire=='W'?.5:c.tire=='I'?(R.rain>.65?2:.6):8))*(1.4-c.drv.tm/100)*(1+FAT.spin*fatigue(c))*cmpX(c,1.45,.8)*(c.wear>80?3:1)*(c.mode=='push'?1.6:1)*(c.drv.tr=='공격형'?1.4:c.drv.tr=='안정형'?.6:1)){incStart(c,'spin',R.rain>.3?'노면 미끄러움':'코너 이탈');return}
if(!neu&&c.d>0&&c.v>BASE*.55&&kA<.3&&Math.abs(ks(c.d+85))>.5&&Math.random()<dt*EVK*INC.pLock*roadRisk(c)*(1+R.rain*3)*(c.wear>70?2:1)*(c.mode=='push'?1.5:1)*(1.6-(c.drv.brk??c.drv.pace)/100)*(1+FAT.lock*fatigue(c))*cmpX(c,1.3,.8)){if(ftTake(c,'브레이킹 실수')||incStart(c,'lock','브레이킹 실수'))return}

if(!c.ot&&!(c.fl&&c.fl.bat))c.bat=Math.min(100,c.bat+dt*(c.brk>0?7+c.brk*.1:.8)*(.8+bB*.004)*puRegen(c)*batRegen(c)*REG27.regen*((c.em=='auto'?c.am:c.em)=='off'?1.35:1));
const dq=(.95+drvSpd(c.drv,'pace',R.rain)*.001)*grip(c)*m.s*c.noise,perf=pE*dq,pa=AS.df*dq;c.perfQ=perf;
let top=TOPB*perf*AS.drag*(1+.085*(c.tow||0))*(c.xm?1+.015*c.xg:.985)*(c.ot?1+.05*c.otK:1)*(c.sm||1);c.pot=top/((1+.085*(c.tow||0))*(c.sm||1));/* 순수 주행 능력(슬립스트림·교통·양보 제한 전) — 블루 플래그에서 선두보다 확실히 빠른지 비교 */if(sc)top=Math.min(top,scv);top=Math.min(top,fcap);if(c.avCap!==undefined)top=Math.min(top,c.avCap);if(c.bfC&&c.yld)top=Math.min(top,Math.max(c.bfC.v*.85,BASE*.4));
if(i&&R.t-R.greenAt<.9)top=Math.min(top,Math.max(c.v,BASE*.35));/* 재출발: 뒤차는 반응이 한 박자 늦다 */
const mK=massK(c),ft=fatigue(c);c.fuelKg=fuelKg(c);c.fat=ft;top*=mK**FUEL.top;
drive(c,dt,top,135*m.lat*pa**3*(1+.25*(.4*q+.6*drvSpd(c.drv,'tm',R.rain)/100-.6))*(1-.18*c.dirty*AS.dirty)*mK**FUEL.lat*(1-FAT.lat*ft),mK**FUEL.brk*m.brk*(c.dive>0?1.18:1)*150*grip(c)*(.9+cB*.002)*(1+(drvSpd(c.drv,'brk',R.rain)-65)*.0025),/* 브레이킹이 좋을수록 늦게 제동 */80*m.pw*perf*(1+AEF.trac*(t.rd.chs-t.rd.eng)+.0014*focMod(t).acc)*mK**FUEL.pwr*(c.ot?1+.35*c.otK:1)*(c.xm?1+.06*c.xg:1),blk);
/* 휠락: 아주 강하게 제동하다 가끔 앞바퀴가 잠긴다(제동 능력치 낮음·비·마모된 타이어일수록 잘 걸림). 연기·짙은 자국은 js/fx2.js, 여기서는 타이어 마모만 조금 더한다 */
lockCheck(c,dt,sc);
c.wear=Math.min(100,c.wear+(c.drv.tr=='공격형'?1.1:c.drv.tr=='안정형'?.9:1)*(TL/1900)*WK*TW.w*(R.twf||1)*chTyre(c)*TIRE[c.tire].w*(neu?1:m.w)*tyreLoad(c,neu,dt)*/* SC·VSC 중엔 모드 계수 대신 실제 부하만 */tyreWearK(c.tire,R.rain)*AS.wear*(1+.5*c.dirty*AS.dirty)*(1+FUEL.wear*(fuelKg(c)/FUEL.max-.5))*(1-SLP.wear*(c.tow||0))*(1.25-c.drv.tm*.005)*(1.1-cB*.002)*(c.w2w>R.t?1.15:1)*c.v*dt/TL);
book(c,o,neu)});
hitStep(dt);sepStep(dt);
for(const c of R.cars)pose(c,dt);
R.flag=R.flag>=2?R.flag:(yel?1:0);
if(R.fin.length+R.dnf.length==R.cars.length){R.fin.sort((a,b)=>endL(b)-endL(a)||a.finT+a.pen/K-(b.finT+b.pen/K));if(R.cars.some(c=>c.pen))rEv('race:msg',null,{kind:'final'},'페널티 반영 최종 순위 확정',8);R.done=true;lpApply();$('#done').innerHTML='<div class="card"><button class="big" onclick="podium()">🏆 시상식</button> <button onclick="results()">결과 보기</button></div>';setTimeout(podium,1500)}}
/* 페인트 추월: 확실히 빠른 차(perfQ 비율 pace 이상)가 near 안에 wait 초 막히면 ① 한쪽(side)으로 빠져 방어를 유도하고
   ② 앞차가 방어(1회 허용, RULES.def)에 들어가거나 bait 초가 지나면 반대쪽으로 갈아타 go 초 동안 밀어붙인다. 다시 막으면 방어 반복 페널티. 앞차는 양보하지 않는다 */
/* 능력치·트랙 반영: 추월(ovt)↑ = 빨리 시도·짧은 직선에서도 시도·덜 망설임·공격 가속↑ / 앞차 방어(def)·침착함이 추월보다 높으면 속임수를 읽고 안 따라간다 /
   우천은 wet 낮을수록 공격 이득 감소 / 앞에 남은 직선이 짧은 트랙·구간에서는 시도하지 않는다. 차량 성능은 perfQ 와 최고속에 이미 반영 */
const fntOvt=c=>(c.drv.ovt??50)/100,fntRead=(d,c)=>Math.max(.1,Math.min(.85,.45+(.7*(d.drv.def??50)+.3*cmpOf(d.drv))/100-fntOvt(c)));
function fntRun(d){let x=0;while(x<400&&Math.abs(ks(d+x))<.35)x+=20;return x}
const FNT={pace:1.03,near:32,cut:22,go:3.2,cool:.8,in:14,out:23};
function feintStep(c,dt,neu,blk,kA){let f=c.ft;
 if(f){const d=f.a,g=d.d-c.d;f.t+=dt;
  if(neu||c.noPass||c.fin||d.dnf||d.ps||d.fin||d.stopT>0||g<-22||g>75||(f.ph==='go'&&f.t>FNT.go)){c.ft=null;c.ftCd=R.t+FNT.cool;return}
  if(f.ph==='bait'&&(d.dfAct>0||f.t>1.2-.6*fntOvt(c)||g<FNT.cut)&&(f.lag-=dt)<=0){f.ph='go';f.t=0;f.side*=-1;f.from=d.dfAct>0?d.dfTo:d.off;
   if(c.pl||d.pl)rEv('race:msg',c,{kind:'battle',vs:d.code},'#'+c.num+' '+c.code+' 페인트! #'+d.num+' '+d.code+' 반대쪽으로 파고듭니다',4)}
  return}
 if(neu||!blk||c.noPass||c.d<=0||c.ftCd>R.t||blk.stopT>0||!(c.perfQ>blk.perfQ*(FNT.pace+.01-.02*fntOvt(c)+(blk.mode=='def'?.012:0)-(c.mode=='push'?.006:0)))||blk.d-c.d>FNT.near){c.ftT=0;return}
 if((c.ftT=(c.ftT||0)+dt)<.45-.35*fntOvt(c)||fntRun(c.d)<200-140*fntOvt(c))return;/* 방어 유도는 직선에서 */
 const d=R.cars.find(a=>a.num===blk.num);if(!d||d.d<c.d)return;/* 같은 랩의 순위 경쟁만 (백마커는 블루 플래그) */
 c.ft={a:d,ph:'bait',t:0,read:Math.random()<fntRead(d,c),lag:(1-awOf(c))*.5*Math.random(),side:d.off>10?-1:d.off<-10?1:(c.off>=d.off?1:-1)};c.ftT=0;c.passT=0}
/* 페인트 중인 차의 목표 옆위치 */
function feintTo(c){const f=c.ft,d=f.a;
 if(f.ph==='bait')return Math.max(-30,Math.min(30,d.off+f.side*FNT.in));
 const base=d.dfAct>0?d.dfTo:d.off;let to=base+f.side*FNT.out;if(Math.abs(to)>31){f.side*=-1;to=base+f.side*FNT.out}
 return Math.max(-31,Math.min(31,to))}
const curAt=s=>R.cur[Math.floor(((s%TL)+TL)%TL/TL*800)%800];
/* 트래픽 회피: 앞차에 막히면 빈 차선을 찾아 우회. 시야·판단 속도·정확도는 추월/일관성/속도 능력치에 비례 */
/* 배터리 소모·회수량은 '차량' 몫: R&D 배터리 개발 단계(bB, 위 drain·regen 식) + 파워유닛 스태프(puRegen) + 배터리 부품 내구도(60% 미만이면 효율↓: 소모 +0.4%·회수 −0.4% / 1%p, 내 팀 차만).
   드라이버의 에너지 관리(ene)는 '언제·어떻게 쓰느냐' 몫: eneEff = ene × 차량 숙련도 보정(숙련도 100% = 그대로, 40% = ×.82).
   → 자동 모드의 예비량·소진 시점·마지막 랩 올인 판단, 그리고 같은 에너지로 얻는 가속 효율(ene 0 → ×.94, 50 → ×1.00, 100 → ×1.06) */
const batHp=c=>c.pv&&c.pv.bat!=null?Math.max(0,PRT.slow-c.pv.bat):0,batDrain=c=>1+batHp(c)*.004,batRegen=c=>1-batHp(c)*.004;
const eneEff=c=>eneOf(c.drv)*(c.pl?.7+.3*famArr()[c.di]/100:1);
/* 침착함(cmp) — 압박 속 실수 확률 배율. 예전 일관성(con) 식 (a - b×능력/100) 그대로이고, 압박(뒤차 접근 · 막판 · SC 재출발 직후)이 클수록 침착함이 낮은 선수만 더 흔들린다. 압박 0 이면 예전과 같은 값 */
const prsOf=c=>Math.min(1,(c.cp?.35:0)+(c.lap>=LAPS-Math.max(2,Math.round(LAPS*.15))?.25:0)+(R.greenAt!=null&&R.t-R.greenAt<10?.25:0));
const cmpX=(c,a,b)=>{const v=cmpOf(c.drv)/100;return(a-b*v)*(1+prsOf(c)*.9*(1-v))};
const awOf=c=>(.55*(c.drv.ovt??50)+.2*(c.drv.con??50)+.25*c.drv.pace)/100;
function laneScore(c,x,vd,L){let v=vd;const lo=Math.min(c.off,x)-11,hi=Math.max(c.off,x)+11;
for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;const g=a.d-c.d;
if(x!=c.off&&Math.abs(g)<24&&Math.abs(a.off-c.off)>=10&&a.off>lo&&a.off<hi)return-1e9;
if(g>=0&&g<L&&Math.abs(a.off-x)<13.5)v=Math.min(v,a.v+Math.max(0,g-27)*2.5)}
return v}
function laneFind(c,vd,kA,rl,blk,sc){const aw=awOf(c),L=45+85*aw;c.lt=(.55-.4*aw+Math.random()*.15)*(1+RFX.react*(c.vis||0))*(1-.6*reaQ(c.drv));
let th=null,tg=1e9;
if(blk&&(blk.v<vd-1||blk.stopT>0)){th=blk;tg=blk.d-c.d}
for(const a of R.cars){if(a===c||a.dnf||a.ps||a.fin)continue;const g=a.d-c.d;if(g>0&&g<L&&g<tg&&Math.abs(a.off-c.off)<14&&(a.v<vd-3||a.stopT>0)){th=a;tg=g}}
if(!th||(sc&&!(th.stopT>0))){if(c.tlT<=0)c.tl=null;return}
/* 헤어핀 안에서는 '내 직선 최고속(vd)보다 느림'만으로 비켜 가지 않는다(앞차도 코너라 느린 것). 정말 느리거나 바로 앞일 때만 회피 */
if(RLH(c.d+c.v*.3)>.35&&!(th.stopT>0)&&th.v>c.v*.85&&tg>28){c.tl=null;return}
const lc=x=>14*Math.min(1,kA*2.5)*Math.abs(x-rl)/30;
const xs=aw>.72?[-27,-18,-9,0,9,18,27]:aw>.45?[-26,-13,0,13,26]:[-24,0,24];xs.push(Math.max(-31,Math.min(31,rl)));
let bx=null,bs=-1e9;
for(const x of xs){if(Math.abs(x-c.off)<6)continue;const s=laneScore(c,x,vd,L)-.08*Math.abs(x-c.off)-lc(x)-roadFear(c,x,aw)+rnd(-1,1)*(1-aw)*9;if(s>bs){bs=s;bx=x}}
const cur=laneScore(c,c.off,vd,L)-lc(c.off)-roadFear(c,c.off,aw);
if(bx!=null&&bs>cur+2+(1-aw)*8){c.tl=bx;c.tlT=1+1.2*aw}else if(c.tlT<=0)c.tl=null}
/* X-모드 주요 직선 구간(XZONE) 안인지 */
const inX=d=>{const p=((d%TL)+TL)%TL;return XZONE.some(z=>z.a<=z.b?p>=z.a&&p<=z.b:p>=z.a||p<=z.b)};
/* 이상 라인에서 벗어날수록 코너 한계 속도가 낮아진다(추월·방어 라인의 대가). 직선에는 영향 없음 */
const OFFL={bonus:.02,loss:.08,w:30};
const BLKG={k:1.5,floor:.6,slow:25,nose:14,creep:32,lat:9,pass:13.5};/* slow = 이 속도 미만이면 '서 있는 차' · nose = 서 있는 차에 이만큼까지 기어서 접근 · creep = 그때의 기어가는 속도 · lat = 정차 직전에도 보장하는 옆 이동 속도 · pass = 서 있는 차는 옆 간격이 이 이상이면 막는 차가 아니다(비켜 갈 수 있음) *//* 앞차 간격 유지: k = 간격 부족 1당 줄이는 속도, floor = 앞차 속도 대비 최소 목표 */
/* 페달 계산: st = {v,bkp,thp}. 기존 주행은 차(c) 자신, 새 물리(js/driver.js)는 기준 주행 상태를 넘긴다. st.bkp·st.thp 를 갱신하고 속도 변화 dv 를 돌려준다 */
function pedal(c,st,dt,vt,lat,brake,power,top){
const e=vt-st.v,lock=(c.lkT||0)>0,braking=e<-1.2,near=(a,b,up,dn)=>a+Math.max(-dn*dt,Math.min(up*dt,b-a));
const bt=braking?Math.min(1,.2-e/16):0,tt=braking||lock?0:Math.min(1,.45+Math.max(0,e)/28);
st.bkp=near(st.bkp||0,bt,PED.brkUp,PED.brkOff);st.thp=near(st.thp??1,tt,PED.thrUp+PED.thrSk*(drvSpd(c.drv,'cor',R.rain)/100),PED.thrOff);
const k0=curAt(c.d),gUse=Math.min(1,st.v*st.v*k0/latV(lat,st.v)),fc=Math.max(.6,Math.sqrt(1-gUse*gUse));c.gLat=gUse;
let dv;
if(braking){/* 다운포스: 빠를수록 강하게 설 수 있고, 잠긴 바퀴는 미끄러져 제동이 약해진다 */
 const max=brake*1.15*(PED.lo+PED.df*Math.min(1,(st.v/200)**2))*(lock?LOCK.grip:1)*fc;dv=-Math.min(-e*Math.min(1,dt*30),(max*st.bkp+PED.drag)*dt)}
else{const acc=power*Math.max(.12,1-.9*(st.v/Math.max(top,1))**3)*PED.acc*((c.lkR||0)>0?LOCK.recAcc+(1-LOCK.recAcc)*(1-c.lkR/LOCK.rec):1);/* 휠락 중엔 가속하지 않고 굴러가며 서서히 줄고, 풀린 뒤에도 접지가 돌아오는 만큼만 가속한다 */dv=lock?-PED.drag*dt:Math.min(Math.max(0,e),acc*st.thp*fc*dt)-(st.thp<.15?PED.drag*dt:0)}
return{dv,braking,lock,gUse,fc}}
function drive(c,dt,top,lat,brake,power,blk){let vt=top;{const rg=roadGrip(c);lat*=rg;brake*=rg}/* 젖은 노면: 주행선은 덜 미끄럽고 벗어나면 미끄럽다 */lat*=1+OFFL.bonus-OFFL.loss*Math.min(1,Math.abs(c.off-drvRL(c,c.d,1))/OFFL.w);
for(let x=0;x<=280;x+=10){/* 최고속도가 오른 트랙에서도 제동 지점을 놓치지 않게 멀리 본다 */const k=curAt(c.d+x);if(k>1e-4){const bz=2*brake*.85*x;let v=Math.sqrt(lat/k+bz);v=Math.sqrt(latV(lat,v)/k+bz);v=Math.sqrt(latV(lat,(v+Math.sqrt(lat/k+bz))/2)/k+bz);vt=Math.min(vt,v)}}/* 다운포스: 코너 한계 속도가 빠를수록 접지 한계가 커진다(공력 그립 AEROG) */
if(blk){const g=blk.d-c.d;let f=Math.max(blk.v*BLKG.floor,blk.v+(g-27)*BLKG.k);
 if(blk.v<BLKG.slow){c.crp=R.t;if(g>BLKG.nose)f=Math.max(f,BLKG.creep)}/* 서 있는 차 뒤에서 영원히 서지 않는다: 천천히 다가가 옆으로 비켜 지나간다 (뒤차들이 막아 사고 차가 복귀하지 못하던 교착) */
 vt=Math.min(vt,f)}/* 앞차와의 간격 유지: 간격이 좁아도 앞차가 달리고 있으면 그 속도의 floor 배 밑으로는 요구하지 않는다(예전엔 목표가 0 이 돼 코너에서 연쇄로 정차) */
c.mlat=lat;if(drvGame(c,dt,vt,power*PED.acc*Math.max(.12,1-.9*(c.v/Math.max(top,1))**3),brake*.85,st=>pedal(c,st,dt,vt,lat,brake,power,top).dv))return;/* 새 물리: 위에서 구한 목표 속도(경기 밸런스 기준)를 물리 차체가 따라간다 */
const{dv,braking,lock,gUse,fc}=pedal(c,c,dt,vt,lat,brake,power,top);
c.v=Math.max(0,c.v+dv-c.v*SLD.drag*Math.abs(c.sl||0)*dt);{/* 표시용 G: 횡G = 접지 사용률 × (기계+다운포스 한계), 종G = 페달 × 한계 (G-G 마찰원: 횡을 많이 쓰면 종 여력↓) */const q2=Math.min(1,(c.v/190)**2),lg=gUse*(AEROG.gLat0+AEROG.gLat1*q2);c.gLatG=lg;c.gLon=braking?-c.bkp*(AEROG.gBrk0+AEROG.gBrk1*q2)*fc*(lock?LOCK.grip:1):lock?0:c.thp*AEROG.gAcc*Math.max(0,1-(c.v/Math.max(top,1))**3)*fc}c.brk=Math.round(c.bkp*100);c.thr=Math.round(c.thp*100);c.d+=c.v*dt;
if(lock){/* 앞바퀴가 잠기면 조향이 듣지 않는다: 차는 잠기기 직전의 진행 방향 그대로 직진하고, 트랙만 코너로 꺾여 상대적으로 바깥으로 밀려난다 */const dh=_wr(head(c.d)-head(c.lkD??c.d));c.lkD=c.d;c.lkA=lim(_wr((c.lkA||0)-dh),LOCK.max);c.ov=c.v*GS*Math.sin(c.lkA);let n=c.off+c.ov*dt;if(Math.abs(n)>LOCK.edge){n=Math.sign(n)*LOCK.edge;if(c.ov*n>0)c.ov*=Math.exp(-LOCK.damp*dt)}c.off=n;c.d-=c.v*(1-Math.cos(c.lkA))*dt/* 비스듬히 미끄러지는 만큼 트랙 방향 전진은 줄어든다(예전엔 옆으로 밀리면서도 전진은 그대로라 더 빨라 보임) */}
if(lock||(c.lkR||0)>0){/* 휠락·회복 중 코너 바깥쪽 라인(|off| 큼)에서는 같은 d 간격이 월드에서 더 먼 거리라, d 로 속도를 주면 표시 속도보다 최대 1.8배 빨리 코너를 도는 것처럼 보였다 → 지금 위치에서 d 1칸이 월드 몇 px 인지(ppd)로 나눠 진행량을 맞춘다 */const q1=pt(c.d,c.off),q2=pt(c.d+.5,c.off),f=Math.max(.6,Math.min(2.2,Math.hypot(q2[0]-q1[0],q2[1]-q1[1])/.5/GS));c.d-=c.v*dt*(1-1/f)}}
/* ---------- 차체 움직임 ----------
   좌우 이동은 타이어가 낼 수 있는 만큼만: 진행 속도에 비례한 최대 진행각(slip), 횡가속도 한계(acc). 서 있으면 옆으로 못 간다 */
/* 언더·오버스티어(표시용): 코너에서 접지를 많이 쓸수록 차체가 경로에서 어긋난다. 언더 = 앞이 밀려 코너 바깥으로 코가 향함(접지 한계 근처·낡은 타이어·젖은 노면),
   오버 = 코너 탈출 가속·진입 제동 때 뒤가 흐르며 코가 안쪽으로 더 돎. 주행 기록에는 영향 없고 차체 방향·앞바퀴(카운터스티어)에만 반영 */
const SLD={us:.16,os:.3,max:.3,rate:3,wet:1.6,drag:.35,spin:6};/* drag = 어긋난 만큼 속도가 깎이는 비율(1/초 · 라디안당), spin = 어긋남에 따른 스핀 확률 증가 */
function slideTarget(c){const k=ks(c.d),g=c.gLat||0,sg=Math.sign(k);if(!sg||c.v<40||c.stopT>0||c.spin||c.pb)return 0;/* 새 물리 주행은 실제 움직임으로 방향을 그린다 */
 const wet=1+SLD.wet*Math.min(1,R.rain||0),w=.5+(c.wear||0)/100,
  us=Math.max(0,g-.82)*5.5*w*(wet*.7)+((c.lkR||0)>0?c.lkR/LOCK.rec*1.2:0),/* 한계 근처에서만 */
  os=Math.max(0,g-.45)*((c.thp||0)>.55?((c.thp||0)-.55)*2.2:0)*(c.v<150?1.2:.7)*wet+(c.bkp||0)*Math.max(0,g-.5)*.9*wet;
 return sg*lim(os*SLD.os-us*SLD.us,SLD.max)}
const MOV={slip:.17,acc:110,yawMax:.35,yawRate:2.2,wb:15.8,steerMax:.45,steerRate:3};
const lim=(v,m)=>Math.max(-m,Math.min(m,v));
function steerTo(c,t,dt){if((c.lkT||0)>0)return;if((c.lkR||0)>0&&Math.abs(c.ov)>LOCK.exitOv)c.ov*=Math.exp(-LOCK.exitK*dt);/* 풀린 뒤 남은 옆 속도는 서서히 줄인다(한 번에 깎으면 차체가 휙 돌아감) */const ev=c.evT>R.t?1+.9*c.evA:1,/* 사고 회피 중에는 더 급하게 꺾는다 */h=RLH(c.d+c.v*.2),/* 헤어핀: 라인을 늦게 따라가지 않도록 조향 반응을 높인다 */e=t-c.off,top=Math.max(R.t-(c.crp??-9)<.4?BLKG.lat:0,Math.min(c.yld?40:30,c.v*GS*MOV.slip)*ev)*((c.lkR||0)>0?LOCK.recTop+(1-LOCK.recTop)*(1-c.lkR/LOCK.rec):1),
 want=Math.sign(e)*Math.min(top,Math.abs(e)*(2.5+2.5*h),Math.sqrt(1.4*MOV.acc*ev*(1+h)*Math.abs(e)));
 c.ov+=lim(want-c.ov,MOV.acc*ev*(1+h)*dt);let n=c.off+c.ov*dt;
 for(const a of R.cars){if(a===c||a.dnf||a.ps)continue;
  if(Math.abs(a.d-c.d)<20&&Math.abs(n-a.off)<13.3&&Math.abs(n-a.off)<Math.abs(c.off-a.off)){c.ov*=Math.max(0,1-10*dt);n=c.off;break}}
 c.off=n;if((c.lkR||0)>0&&Math.abs(c.off)>LOCK.edge){c.off=Math.sign(c.off)*LOCK.edge;if(c.ov*c.off>0)c.ov*=Math.exp(-LOCK.damp*dt)}}
/* 차체 방향과 앞바퀴 각: 실제로 지나간 경로에서 구한다(각속도 제한으로 갑자기 꺾이지 않음) */
/* 뒷바퀴 추종 표시 (끄기: 주소에 &axle=0)
   차 위치(차 중심)는 경기 계산 그대로 두고, 뒷축은 옆으로 미끄러지지 않고 차 중심에 끌려온다고 보고 차체 방향을 정한다.
   회전 중심이 차 가운데가 아니라 뒷바퀴 쪽이 되고, 앞바퀴는 앞축이 실제로 가는 방향을 가리킨다.
   결과는 c.vyaw(그림 전용)에만 담는다 — 주행·충돌·사고 계산이 쓰는 c.yaw 는 바꾸지 않는다.
   r·f = 차 중심→뒷축·앞축 (그림 좌표, meta.js F1WH) · sl = 언더·오버스티어 그림을 얼마나 남길지 */
const AXLE={on:!/[?&]axle=0/.test(location.search),r:6.4,f:6.2,sl:.5,st:1.4,jump:20,turn:.6,rate:1.5,max:.5,tau:.18,lag:6,ptau:.08,prate:1.5};
/* 접촉 떨림 완화 (그림 전용): 겹침 보정(sanction.js)이 밀어낸 차는 잠시 옆 위치를 부드럽게 따라 그린다. c.vo = 그림 위치 − 실제 위치 */
function bumpPose(c,dt){const d=c.off-(c.po??c.off);c.po=c.off;if(c.bump>0)c.bump-=dt;
 if(c.inPit||c.ix||c.wp||c.spin||Math.abs(d)>10){c.vo=0;return}
 if(c.bump>0||c.vo){const v=lim(((c.vo||0)-d)*Math.exp(-dt/AXLE.tau),AXLE.lag);c.vo=Math.abs(v)<.05?0:v}}
function axlePose(c,dt,sl){
 if(!AXLE.on||c.inPit||c.ix||c.wp||c.spin||c.stopT>0||(c.lkT||0)>0||(c.lkR||0)>0){c.axle=c.vyaw=null;return false}
 const B=c.pb&&c.pb.b;
 if(B&&B.real){/* 판단 주행: 물리 차체의 실제 방향과 핸들 각을 그린다 (뒤가 흐르면 그대로 보인다) */
  c.axle=null;const was=c.vyaw??c.yaw??0;c.vyaw=was+lim((lim(_wr(B.a-head(c.d)),AXLE.max)-was)*Math.min(1,dt/AXLE.ptau),AXLE.prate*dt);
  c.steer=(c.steer||0)+lim(lim(B.dl*AXLE.st,MOV.steerMax)-(c.steer||0),MOV.steerRate*2*dt);return true}
 const k=1.25*CARSZ,b=AXLE.r*k,wb=(AXLE.r+AXLE.f)*k,p=pt(c.d,c.off+(c.vo||0)),hd=head(c.d);let A=c.axle;
 if(!A||A.tr!==TR||Math.hypot(p[0]-A.x,p[1]-A.y)>AXLE.jump||(p[0]-A.x)*Math.cos(A.h)+(p[1]-A.y)*Math.sin(A.h)<-1/* 뒤로 옮겨진 경우: 새로 잡는다 */){const h=hd+(c.vyaw??c.yaw??0);A=c.axle={tr:TR,x:p[0],y:p[1],rx:p[0]-Math.cos(h)*b,ry:p[1]-Math.sin(h)*b,h}}
 const mx=p[0]-A.x,my=p[1]-A.y,move=Math.hypot(mx,my),n=Math.ceil(move);/* 배속이 높아도 같은 궤적이 되게 1px 씩 */
 for(let i=1;i<=n;i++){const qx=A.x+mx*i/n,qy=A.y+my*i/n,vx=qx-A.rx,vy=qy-A.ry,L=Math.hypot(vx,vy);if(L>1e-6){A.rx=qx-vx/L*b;A.ry=qy-vy/L*b}}
 A.x=p[0];A.y=p[1];A.h=Math.atan2(p[1]-A.ry,p[0]-A.rx);
 /* 차체는 관성이 있어 한 번에 꺾이지 않는다 */
 const was=c.vyaw??c.yaw??0;c.vyaw=was+lim(lim(_wr(A.h-hd),AXLE.max)+sl*AXLE.sl-was,AXLE.rate*dt);
 let st=c.steer||0;
 if(move>.05){const beta=lim(_wr(Math.atan2(my,mx)-A.h),AXLE.turn);st=lim(Math.atan(wb/b*Math.tan(beta))*AXLE.st/* 작은 꺾임도 눈에 보이게 */-sl*1.2*AXLE.sl,MOV.steerMax);
  c.steer=(c.steer||0)+lim(st-(c.steer||0),MOV.steerRate*2*dt)}
 return true}
function pose(c,dt){if(dt<=0)return;
 bumpPose(c,dt);
 /* 피트 안: 차는 그려진 길(pitRun 이 정한 곡선)을 따라가므로, 차체 방향은 그 길의 기울기(c.pslope)를 그대로 따른다 */
 const pit=c.inPit&&c.pslope!=null,
  sl=pit?0:(c.sl=(c.sl||0)+lim(slideTarget(c)-(c.sl||0),SLD.rate*dt)),/* 어긋남: 표시용, 위치·기록에 쓰지 않음 */
  ty=pit?lim(Math.atan(c.pslope),PITX.yawMax):lim(Math.atan2(c.ov||0,Math.max(c.v,20)*GS)+sl,MOV.yawMax+SLD.max);
 c.yaw=(c.yaw||0)+lim(ty-(c.yaw||0),(pit?PITX.yawRate:((c.lkT||0)>0||(c.lkR||0)>0)?LOCK.yawRate:MOV.yawRate)*dt);/* 휠락 중·회복 중엔 차체 회전을 느리게(락이 풀릴 때 휙 돌아오지 않도록) */
 const h=head(c.d)+c.yaw,ds=(c.d-(c.pd??c.d))*GS;let st=0;
 if(axlePose(c,dt,sl)){c.pd=c.d;c.ph=h;return}
 if(ds>.05&&c.ph!=null&&(c.lkT||0)>0)st=Math.sign(_wr(head(c.d)-head(c.pd??c.d)))*LOCK.steer;/* 잠긴 채 코너 쪽으로 꺾어 둔 앞바퀴(안 돎) */
 else if(ds>.05&&c.ph!=null)st=lim(Math.atan(_wr(h-c.ph)/ds*MOV.wb)*1.6-(c.spin?lim(c.spin*.6,.5):0)-sl*1.2/* 카운터스티어 */,MOV.steerMax);
 c.pd=c.d;c.ph=h;c.steer=(c.steer||0)+lim(st-(c.steer||0),MOV.steerRate*dt)}
/* 페달 특성 */
const PED={brkUp:9,brkOff:7,thrUp:2.2,thrSk:2,thrOff:12,lo:.8,df:.45,drag:14,acc:1.12};
/* 휠락: 제동을 시작해 강하게 밟는 순간, 속도·접지에 비해 과한 제동이면 바퀴가 잠긴다 */
function lockCheck(c,dt,sc){if((c.lkR||0)>0)c.lkR-=dt;if((c.lkT||0)>0){c.lkT-=dt;if(c.lkT<=0){c.lkT=0;c.lkR=LOCK.rec;}return}
 const hard=c.brk>=LOCK.brk;if(!hard){if(c.brk<20)c.lkArm=true;return}
 if(c.lkArm===false||sc||c.d<=0||c.v<60||(c.lkR||0)>0||Math.abs(c.off)>LOCK.edge)return;/* 이미 가장자리 밖(런오프에서 복귀 중)이면 휠락을 걸지 않는다 — 걸리면 |off| 가 46 으로 한 번에 끌려와 순간이동한다 */c.lkArm=false;
 const p=EVK*LOCK.p*roadRisk(c)*(1.6-(c.drv.brk??50)/100)*(1+R.rain*2.2)*(c.wear>60?1.6:1)*(c.mode=='push'?1.4:1)*(c.dive>0?3:1)*(1.3-.6*Math.min(1,c.v/200))*(1+FAT.lock*fatigue(c))*(1+.8*Math.max(0,1/massK(c)-1));/* 연료가 무거울수록(초반) 제동 부담↑ */
 if(Math.random()<p){c.lkT=LOCK.t0+Math.random()*LOCK.t1;c.lkA=Math.atan2(c.ov||0,Math.max(c.v,20)*GS);c.lkD=c.d;c.wear=Math.min(100,c.wear+LOCK.wear);if(c.pl)rEv('race:msg',c,{kind:'lock'},'#'+c.num+' '+c.code+' 휠락! 앞바퀴가 잠겨 코너 바깥으로 밀립니다',5)}}
/* 세이프티카: 선두는 SC 속도, 뒤차는 앞차와 간격(SCR.gap)까지 빠르게 따라붙고 추월은 하지 않는다 */
const SCR={lead:.42,max:.72,min:.25,gap:32,k:1.8};
function scSpeed(c,o){if(c===o.find(a=>!a.dnf&&!a.fin&&!a.ps&&!(a.stopT>0)))return scLeadSp();
 let g=1e9,a=null;for(const x of R.cars){if(x===c||x.dnf||x.fin||x.ps||x.stopT>0)continue;const q=((x.d-c.d)%TL+TL)%TL;if(q<g){g=q;a=x}}
 if(!a)return BASE*SCR.lead;return Math.max(BASE*SCR.min,Math.min(BASE*SCR.max,a.v+(g-SCR.gap)*SCR.k))}
/* 타이어 부하 마모(그린·SC·VSC 공통). 마모 = 구르는 마모(roll) + 지금 타이어가 받는 부하에 비례하는 마모.
   부하 = 코너(횡G 사용률²) + 제동² + 코너 탈출 가속(트랙션) + 차체 미끄러짐. 코너 능력은 코너·트랙션 부하를, 제동 능력은 제동 부하를 줄인다.
   기준 = 이 경기 그린 주행(피트 제외)의 거리당 평균 부하 → 평균 배율은 약 1. SC·VSC 는 부하가 작아 덜 닳는다.
   skill: 능력치 1 당 부하 감소(기준 70) · max: 순간 배율 상한 · init·initD: 출발 직후 기준 부하와 그 무게(거리) */
const TLD={roll:.3,brk:.5,trac:.35,slide:.3,skill:.005,max:4,init:.3,initD:20000};
function tyreLoad(c,neu,dt){const g=c.gLat||0,b=c.bkp||0,tr=Math.max(0,c.gLon||0)/AEROG.gAcc,d=c.drv,
  ld=(g*g+TLD.trac*tr*(.3+g))*(1-TLD.skill*((d.cor??d.pace)-70))+TLD.brk*b*b*(1-TLD.skill*((d.brk??d.pace)-70))+TLD.slide*Math.abs(c.sl||0),ds=c.v*dt;
 if(R.ldD===undefined){R.ldS=TLD.init*TLD.initD;R.ldD=TLD.initD}
 if(!neu&&!c.ps){R.ldS+=ld*ds;R.ldD+=ds}
 return Math.min(TLD.max,TLD.roll+(1-TLD.roll)*ld/(R.ldS/R.ldD))}
function book(c,o,sc){const t=c.team;
if(c.d>=0&&c.lapStart===null)c.lapStart=R.t;
if(c.d>=0){const sec=Math.floor(((c.d%TL)/TL)*3);if(c.sec<0){c.sec=sec;c.ss=R.t}else if(sec!==c.sec){const tm=R.t-c.ss,p=c.sec;c.sec=sec;c.ss=R.t;c.sc[p]=tm<=R.gb[p]?'p':tm<=c.sb[p]?'g':'y';if(tm<R.gb[p])R.gb[p]=tm;if(tm<c.sb[p])c.sb[p]=tm}}
if(!c.fin&&c.d>=endL(c)*TL){c.fin=true;c.endL=endL(c);R.fin.push(c);c.finT=R.t;c.pen+=c.penF||0;c.penF=0;for(const s of(c.dts||[]).splice(0)){const x=s.k=='DT'?RULES.dt.late:RULES.sg.late;c.pen+=x;R.rcl.push({l:LAPS,c,why:SANC[s.k]+' 미이행 → 기록 합산',s:x})}if(R.fin.length==1)chequer(c);if(c.stops<RULES.pit.min)rcEv(c,'의무 피트스톱 미이행',RULES.pit.s);if(!cmpOK(c))rcEv(c,'타이어 2종 미사용',RULES.cmp.s);c.last=R.t-c.lapStart;c.hist.push({at:R.t,l:c.endL,t:c.last,w:c.wear,k:c.tire,mw:mdOf(c).w,p:order().indexOf(c)+1,g:(c.finT-R.fin[0].finT+(LAPS-c.endL)*(R.fin[0].last||0))*K});return}
const L=c.d<0?1:Math.floor(c.d/TL)+1;
if(L>c.lap&&!c.fin){c.lap=L;c.age++;c.last=R.t-c.lapStart;c.lapStart=R.t;if(c.noLap)c.noLap=false;/* 적기 재출발 직후의 짧은 구간은 베스트 랩에서 제외 */else if(!c.best||c.last<c.best)c.best=c.last;c.hist.push({at:R.t,l:L-1,t:c.last,w:c.wear,k:c.tire,mw:mdOf(c).w,p:o.indexOf(c)+1,g:(o[0].d-c.d)/Math.max(80,c.v)*K});c.noise=1+rnd(-.014,.014)*(1.4-.8*(c.drv.con??50)/100);
const rem=LAPS-(L-1);
if(c.pl&&c.sp&&!c.ps){const s=c.sp.find(s=>!s.done&&s.l==L);if(s){s.done=true;c.pit=true;c.nt=s.t;c.nm=s.m;rEv('race:pit',c,{kind:'plan',lap:L,tire:s.t},'#'+c.num+' '+c.code+' 계획 피트인 (랩 '+L+' 종료 시)',5)}}
if(!c.pl&&!c.ps&&!c.pit&&c.aiSp){const s=c.aiSp.find(s=>!s.done&&s.l==L);if(s){s.done=true;if(rem>1){c.pit=true;c.nt=wetTyre(R.rt)||s.t}}}
if(!c.pl&&!c.ps&&!c.pit&&rem>2&&aiPitNow(c,rem,sc)){c.pit=true;c.nt=wetTyre(R.rt)||(c.aiq>=2?aiNextTyre(c,rem):cmpPick(c,rem));if(c.aiSp){const s=c.aiSp.find(s=>!s.done);if(s)s.done=true}}
if(!c.pl&&!c.ps&&!c.pit&&rem>2&&c.fl){c.pit=true;c.nt=wetTyre(R.rt)||cmpPick(c,rem)}/* S2-5 AI: 고장 부품 수리 피트 */
if(!c.pl&&!c.ps&&!c.pit&&c.stops<RULES.pit.min&&rem>1&&rem<=Math.max(3,Math.round(LAPS*.4))+2*(RULES.pit.min-c.stops-1)){c.pit=true;c.nt=wetTyre(R.rt)||cmpPick(c,rem)}
if(!c.pl&&!c.ps&&rem>1)aiWetCall(c);
}}
const boxS=c=>pitG().c+(G.teams.findIndex(t=>t.name===c.team.name)-(G.teams.length-1)/2)*PS/GS;
/* 피트 진입·탈출 이동 (Phase 외 개선): 진입로 곡선(render.js lane 과 같은 모양) 따라 합류, 리미터 라인 앞에서 점진 감속,
   박스 앞에서 작업 레인으로 완만히 이동, 탈출 때는 작업 레인 → 패스트 레인 → 탈출로로 합류하며 출구선 뒤에 가속 · 트랙 차량이 가까우면 양보 */
/* curve = 작업 레인(박스)으로 들어가고 나오는 곡선 길이, xs = 박스에서 출발해 곡선을 시작하는 거리, lean = 입구 앞에서 피트 쪽으로 붙기 시작하는 거리,
   ramp = 진입·탈출로가 트랙에서 패스트 레인으로 벌어지는 길이, slope = 앞으로 간 거리 대비 옆으로 갈 수 있는 최대 비(≈ yawMax 각),
   yawMax·yawRate = 피트 안 차체 방향의 최대 각·변화 속도, stopA = 박스 앞 정지 감속도 */
const PITX={ent:190/GS,line:55/GS,brake:300,/* 리미터 라인까지 감속도 150 의 2배 (v²=lim²+2·a·거리) */curve:96/GS,xs:8,lean:620/GS,edge:30,ramp:170/GS,slope:.55,yawMax:.85,yawRate:6,stopA:160,queue:24,acc:80,exitLine:61/GS,end:136/GS,yield:55};
/* 피트 레인 교통: 작업 레인 차가 패스트 레인에 합류해도 되는지(뒤에서 오는 피트 차가 충분히 멀리 있나) · 앞차와 간격 */
PITX.safe=14;PITX.safeT=.95;PITX.gap=18;PITX.look=64;PITX.maxWait=8;PITX.xc=26;PITX.slopeX=1;PITX.wqv=30;
function pitBehind(c){const P=pitG();let w=null,wg=1e9;for(const a of R.cars){if(a===c||a.dnf||!(a.ps==1||a.ps==3)||a.box===c.box||a.off*P.side>82)continue;
 const g=((c.d-a.d)%TL+TL)%TL;if(g>TL/2)continue;const need=PITX.safe+Math.max(a.v,30)*PITX.safeT;if(g<need&&g<wg){w=a;wg=g}}return w}
const pitClear=c=>!pitBehind(c);
/* 피트 레인 제한속도 (2026-12-19): 예전에는 레인이 짧아진 만큼 리미터 속도를 깎아(pitK) 레인 통과 시간을 억지로 맞췄다 → 몬자처럼 레인이 길면 약 56km/h 까지 느려져
   피트 손실이 50초대가 나왔다. 이제 제한속도는 실제 규정(모나코 60km/h, 그 밖 80km/h · SC 중에도 같음)을 게임 속도로 환산해 쓰고, 레인 길이에 상관없이 같은 속도로 달린다.
   km/h → 게임 속도: v = km/h ÷ 3.6 × K × TL ÷ (km × 1000)  (kmhOf 의 역). 사용자 트랙은 데이터의 pitKmh 로 지정할 수 있다. */
const pitKmh=T=>{T=T||TK();const v=Number(T&&T.pitKmh);return v>0?v:(T&&T.id==='monaco'?60:80)};/* 모나코만 60, 나머지 80 (2026-12-26) */
const pitV2G=(kmh,k,tl,km)=>kmh/3.6*k*tl/((km>0?km:5)*1000);
const pitLimV=sc=>pitV2G(pitKmh(),K,TL,Number(TK().km));
/* 피트 손실 추정 (편집기·전략 화면 공용): 실제 레이스와 같은 가감속 규칙(브레이크 PITX.brake·최대 감속 170·출발 가속 PITX.acc)으로 1차원 시뮬레이션.
   입구 54(월드)부터 출구 뒤 330(월드)까지의 통과 시간 + 정차 시간 − 같은 구간을 평소 속도로 달렸을 때의 시간 = 손실(표시 초).
   a·z·c = 입구·출구·차고(게임 거리), tl·gs·k·km = 코스 길이·배율·시간 배율·실제 km, stop = 정차 작업(표시 초) */
const PIT_AX=28;/* 출구 뒤 일반 주행 가속(게임 속도/초, 실측 보정) */
const PIT_VN=1.05;/* 평소 직선 속도 = BASE × 이 값 (실측: 레이스 중 이 구간 평균 ≈ BASE×1.05) */
function pitEst(a,z,c,tl,gs,k,km,kmh,stop,la,lz){
 la=la??a+81/gs;lz=lz??z-75/gs;/* 제한 구간 시작·끝선 (생략=기본 위치) */
 const lim=pitV2G(kmh,k,tl,km),vn=BASE*PIT_VN,dt=1/120,x0=a-54/gs,x1=z+330/gs,boxX=c,sD=stop/k;
 let x=x0,v=vn,t=0,st=0,done=false;
 while(x<x1&&t<200){let pv;
  if(!done&&x<boxX){const tlD=la-x,dist=Math.max(0,boxX-x);pv=Math.min(tlD>0?Math.sqrt(lim*lim+PITX.brake*tlD):lim,dist>.15?Math.max(8,Math.sqrt(2*PITX.stopA*dist)):8);v+=Math.max(-170*dt,Math.min(70*dt,pv-v));x+=v*dt;if(x>=boxX){x=boxX;v=0}}
  else if(!done){st+=dt;v=0;if(st>=sD)done=true}
  else{const out=x>=z;pv=x<lz?lim:out?vn:BASE*.92;v+=Math.max(-170*dt,Math.min((out?PIT_AX:PITX.acc)*dt,pv-v));x+=v*dt}/* 출구를 지나면 일반 주행 가속(PIT_AX)으로 평소 속도까지 */
  t+=dt}
 const lane=(z-a)/tl*km*1000;
 return{loss:(t-(x1-x0)/vn)*k,total:t*k,lane,limit:kmh,laneT:lane/(kmh/3.6)}}
const sm01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const q5=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(x*(6*x-15)+10)};/* 5차 보간: 양 끝에서 기울기·곡률이 0 → 꺾임 없는 S자 */
const pitLn=(s,P=pitG())=>P.side*(P.pts?pitInterp(P.pts,s):36+30*sm01(Math.min(s-P.a,P.z-s)/PITX.ramp));/* 양 끝에서 트랙 쪽으로 부드럽게 합류 (render.js 가 같은 함수로 도로를 그린다) */
/* 옆 이동: 길(T)을 따라가되, 앞으로 간 거리만큼만 옆으로 간다(서 있으면 옆으로 못 감). 실제 기울기를 c.pslope 에 남겨 차체 방향에 쓴다 */
function pitSet(c,dt,T,d0){const o=c.off,ds=Math.max((c.d-d0)*GS,c.wq?dt*PITX.wqv:0);c.off=o+lim(T-o,ds*(c.ps==3?PITX.slopeX:PITX.slope));/* 대기 중(wq)에도 천천히 작업 레인으로 비켜서서 패스트 레인을 막지 않는다 */
 if(ds>1e-4)c.pslope=(c.off-o)/ds;c.ov=dt>0?(c.off-o)/dt:0}
/* 피트 길 코너 감속 (2026-12-20): 예전에는 피트 안에서 코너(길 노드로 꺾인 곳·입구/출구 곡선)와 상관없이 제한속도(80/60km/h)로 달려, 반경 25~30m 코너를 약 2g 로 도는 것처럼 보였다.
   길(pitPt 곡선)의 곡률을 1칸 간격으로 미리 재 두고, 앞쪽 PITX.cLook 안의 코너마다 '횡G PITX.latG 이하로 돌 수 있는 속도 + 거기까지 PITX.cBrake 로 감속하며 닿을 수 있는 속도' 중 가장 낮은 값을 목표 속도의 상한으로 쓴다. */
PITX.latG=.62;PITX.cBrake=120;PITX.cLook=150;PITX.cStep=4;/* cStep: 앞을 살펴보는 간격 */
let _pkp=null;
function pitKapTab(P){const pit=TW.pit;if(_pkp&&_pkp.tr===TR&&_pkp.pit===pit&&_pkp.a===P.a&&_pkp.z===P.z&&_pkp.c===P.c&&_pkp.n===TL)return _pkp;
 const kMax=incMD()/(GS*22),st=1,s0=P.a-90/GS,n=Math.ceil((P.z+70/GS-s0)/st)+1,arr=new Float32Array(n);
 for(let i=0;i<n;i++){const s=s0+i*st,a=pitPt(s-8,pitLn(s-8,P)),b=pitPt(s+8,pitLn(s+8,P));/* 길은 짧은 직선 조각(꼭짓점)으로 이어져 있어 짧은 간격으로 재면 값이 들쭉날쭉하므로 앞뒤 8칸으로 잰다 */let dh=b[2]-a[2];while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;
  const dist=Math.hypot(b[0]-a[0],b[1]-a[1]);arr[i]=dist>1?Math.min(Math.abs(dh)/dist,kMax):0}/* 길이 바뀌는 이음매에서 한두 칸 튀는 값(반경 11m 등)이 급제동으로 이어지지 않도록 반경 22m 를 한도로 */
 return _pkp={tr:TR,pit,a:P.a,z:P.z,c:P.c,n:TL,s0,arr}}
function pitCornerV(P,rel){const T=pitKapTab(P),aL=PITX.latG*9.8*K*K/incMD()*GS;let v=1e9;
 for(let x=0;x<=PITX.cLook;x+=PITX.cStep){const i=Math.round(rel+x-T.s0);if(i<0||i>=T.arr.length)continue;let kp=0;for(let j=Math.max(0,i-2);j<=Math.min(T.arr.length-1,i+2);j++)kp=Math.max(kp,T.arr[j]);/* 표는 1칸 간격, 좁은 코너를 건너뛰지 않게 앞뒤 2칸의 최대값 */if(kp<2e-4)continue;/* 반경 5000px 이상은 직선 */const vc=Math.sqrt(aL/kp)/GS;v=Math.min(v,Math.sqrt(vc*vc+2*PITX.cBrake*x))}
 return v}
function pitRun(c,dt,sc,mv,o){c.brk=0;c.thr=40;
if(c.fin&&c.ps==1)c.ps=3;
if(c.ps==2){c.v=0;c.ov=0;mv(c,92*pitG().side,90);if(c.pw>0){c.pw-=dt;return}if((c.pitT-=dt)<=0){c.pitT=0;const busy=pitBehind(c);if(busy&&(c.rw=(c.rw||0)+dt)<PITX.maxWait)return;c.rw=0;
 if(c.serve){c.ps=3;return}/* 스톱 앤 고: 작업 없이 출발 */
 if(busy||(c.pitErr&&Math.random()<STW.unsafe*8)||Math.random()<STW.unsafe/4)c.pitQ.push(['pen',RULES.unsafe.s,'언세이프 릴리스']);if(!c.pl)aiPitTyre(c);c.nt=tsPitTyre(c);c.tire=c.nt;mdPit(c);c.wear=tsTake(c);c.age=0;c.ps=3;famPit(c);partRepair(c);incRepair(c);c.lastPit=c.pitT0*K;c.pitShow=R.t+4;c.pits.push({from:c.oldT,l:c.pk,t:c.pitT0*K,err:!!c.pitErr,a:c.oldT,b:c.tire})}return}
const P=pitG(),rel=c.d-c.pk*TL,lim=pitLimV(sc),d0=c.d;let pv,T;
const dtv=c.serve&&c.serve.k=='DT';
if(c.ps==1){
 /* 같은 팀 차가 내 박스에 있으면 곡선이 시작되는 자리(패스트 레인)에서 기다린다 */
 const occ=!dtv&&R.cars.some(a=>a!==c&&a.box===c.box&&(a.ps==2||(a.ps==3&&(a.d-a.box)*GS<48))),ce=occ?c.box-PITX.queue:c.box,stop=ce,dist=Math.max(0,stop-c.d);/* 수리 중인 팀 차가 있으면 그 바로 뒤(작업 레인)까지만 들어가 기다린다. ce = 곡선이 끝나는 자리 */
 c.wq=occ&&dist<=.5;const tl=P.la-rel;pv=Math.min(tl>0?Math.sqrt(lim*lim+PITX.brake*tl):lim,dtv?lim:dist>.15?Math.max(8,Math.sqrt(2*PITX.stopA*dist)):occ?0:8);/* 박스 앞에서 속도를 거의 0 으로 줄이고 살짝 기어 들어간다 */
 /* 길 = 진입로(트랙 → 패스트 레인) + 진입 때 남은 옆 간격을 서서히 푸는 항 + 박스 앞 곡선(패스트 레인 → 작업 레인) */
 const dev=c.eo-pitLn(c.pr0,P),Lm=Math.max(60/GS,Math.min(Math.abs(dev)*6.5/GS,Math.max(20,c.box-PITX.curve-c.pk*TL-c.pr0-8)));
 T=pitLn(rel,P)+dev*(1-q5((rel-c.pr0)/Lm))+(dtv?0:P.side*26*(c.t3=Math.max(c.t3||0,q5(1-(ce-c.d)/PITX.curve))));c.thr=c.v<pv?60:15}
else{const x=c.d-c.box;pv=rel<P.lz?lim:BASE*.92;
 if(rel>P.z-106/GS&&R.cars.some(a=>a!==c&&!a.dnf&&!a.ps&&((c.d-a.d)%TL+TL)%TL<PITX.yield&&a.v>c.v-10))pv=Math.min(pv,c.v);
 T=pitLn(rel,P)+(dtv?0:P.side*26*(1-sm01(x/PITX.xc)));c.thr=100}/* 출발: 직진 없이 바로 패스트 레인 쪽으로 꺾는다 (옆 박스 침범 방지) */
pv=Math.min(pv,Math.max(8,pitCornerV(P,rel)));/* 피트 길 코너: 코너 앞에서 미리 줄이고 코너 속도로 돈다 */
{let g0=PITX.look;for(const a of R.cars){if(a===c||a.dnf||!(a.ps==1||a.ps==3||(c.ps==1&&!a.ps&&!a.fin))||Math.abs(a.off-c.off)>20)continue;const g=((a.d-c.d)%TL+TL)%TL;if(g>PITX.look||g>=g0||(g<3&&a.num<c.num))continue;g0=g;pv=Math.min(pv,Math.max(0,a.v+(g-PITX.gap)*3))}}/* 레인 안 앞차와 겹치지 않게 간격 유지 */
c.v+=Math.max(-170*dt,Math.min((c.ps==3?PITX.acc:70)*dt,pv-c.v));c.d+=c.v*dt;pitSet(c,dt,T,d0);
if(c.ps==1&&c.d>=c.box&&dtv){c.ps=3}
else if(c.ps==1&&c.d>=c.box&&c.serve){c.d=c.box;c.ps=2;c.wq=false;c.pitT=c.pitT0=0;c.pitErr=false;c.pw=c.pw0=RULES.sg.stop/K}
else if(c.ps==1&&c.d>=c.box){c.d=c.box;c.ps=2;c.wq=false;const pp=pitPlan(c.team,c.di||0);c.pitT=c.pitT0=(pp.t+partPitExtra(c))/K;/* 정차 작업은 실제 초 → 게임 시간(÷K). 기록·표시는 ×K */c.pitErr=pp.err;c.oldT=c.tire;c.stops++;c.pw=c.pw0=c.pen/K;if(c.pen>0){c.srv+=c.pen;if(c.pl)rEv('race:pit',c,{kind:'pen',s:c.pen},'#'+c.num+' '+c.code+' 피트에서 페널티 +'+c.pen+'초 이행',6);c.pen=0}if(pp.err)rEv('race:pit',c,{kind:'err'},'#'+c.num+' '+c.code+' 피트 실수 (휠 너트)',6);sancBox(c)}
if(c.ps==3&&c.d>c.pk*TL+P.z){c.ps=0;c.inPit=false;c.pslope=null;c.sl=0;c.off=36*P.side;c.ov=0;sancExit(c)}
book(c,o,sc)}
