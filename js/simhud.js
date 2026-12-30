/* 트랙 모의 경기 + 상단 중앙 신호등·깃발 알림 */
let TSIM=null,HUD={};
{const s=save;save=function(){if(!TSIM)s()}}
{const r=results;results=function(){TSIM?teSimExit():r()}}
startLights=function(){};
function teSimOpen(){if(!teAlive())return;if(!G?.teams?.length){alert('게임 데이터가 필요해요');return}
 const c=teCheck();if(!c.x.pv){alert('코스 점이 아직 부족해요');return}
 const n=G.teams.length,d=document.createElement('div');d.id='simDlg';d.className='tervw';
 d.innerHTML=`<div class="tervb" style="max-width:360px"><h3>🏎 모의 경기</h3><p>랩 수 <input id="smL" type="number" min="1" max="80" value="5"></p><p>팀 수 <input id="smT" type="number" min="1" max="${n}" value="${n}"></p><p>날씨 <select id="smW"><option value="0,0.9">맑음</option><option value="0,0.2">흐림</option><option value="0.4,0.2">비</option><option value="0.9,0.1">폭우</option><option value="v,0.4">변덕 (도중에 비)</option></select></p><p>기온 °C <input id="smA" type="number" value="22"></p><div class="tetb"><button onclick="teSimStart()">▶ 시작</button><button onclick="this.closest('#simDlg').remove()">취소</button></div></div>`;
 document.body.appendChild(d)}
function teSimStart(){const num=(id,a,b,v)=>{const x=parseFloat($(id).value);return isFinite(x)?Math.max(a,Math.min(b,x)):v};
 const laps=Math.round(num('#smL',1,80,5)),nt=Math.round(num('#smT',1,G.teams.length,G.teams.length)),air=num('#smA',-5,45,22),[rain,sun]=$('#smW').value.split(',');
 $('#simDlg').remove();const c=teCheck();
 TSIM={keep:[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,R,G,LAPS]};
 try{const T=trackToLegacy(teBtTrack(c));T.l=laps;CIRC=[T];G=structuredClone(G);G.teams=G.teams.slice(0,nt);G.cal=G.cal.slice();G.cal[G.race%RACES]='te-preview';
  const plan=Array.from({length:laps},(_,i)=>rain==='v'?(i<laps/2?0:.6):+rain);G.plan=plan;G.wx={act:plan,air,sun:+sun};G.pick=['M','M'];
  G.grid=G.teams.flatMap((tm,ti)=>tm.drivers.map((drv,di)=>({team:tm,drv,num:ti*2+di+1,str:0,pl:!ti,di}))).sort(()=>Math.random()-.5);
  startRace();$('#hd').insertAdjacentHTML('beforeend','<span class="hg"><button onclick="teSimExit()">✕ 편집기로</button></span>')}
 catch(e){teSimExit();alert('모의 경기를 시작하지 못했어요: '+e.message)}}
function teSimExit(){if(!TSIM)return;cancelAnimationFrame(raf);if(R&&R!==TSIM.keep[10]){R.ro?.disconnect();releaseRace()}
 ['#intro','#pod','#sig'].forEach(s=>$(s)?.remove());document.body.classList.remove('rc','notw','noside','nost');
 [CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,R,G,LAPS]=TSIM.keep;TSIM=null;teMount(false)}
/* ---------- 세이프티카 복귀 → 선두가 정하는 재출발 ---------- */
const scLeadSp=()=>BASE*(R.scPh==='lead'?.34:SCR.lead);
function scRun(dt,o){const L=o.find(c=>!c.dnf&&!c.fin&&!c.ps&&!c.ix);if(!L)return;const rel=d=>((d%TL)+TL)%TL,P=pitG();
 if(R.scT>0){if(incBusy()||debBusy())R.scT=Math.max(R.scT,4);/* 사고 차 · 파편이 치워질 때까지 SC 유지 */R.scPh='out';R.scOff=0;R.scT-=dt;R.scD=L.d+75;if(R.scT<=0){R.scPh='in';R.scIn=0}return}
 if(R.scPh==='in'){R.scD+=BASE*.62*dt;const k=rel(R.scD-P.a);if(R.scIn||k<30){R.scIn+=BASE*.62*dt;R.scOff=P.side*Math.min(62,R.scIn*.6)}
  if(R.scIn>130){R.scPh='lead';R.scOff=0;R.scPick=TL-rnd(80,420);R.scPrev=rel(L.d);rEv('race:msg',null,{kind:'sc'},'세이프티카 복귀 · 선두가 재출발 시점 결정',5)}return}
 const r=rel(L.d),crossed=r<R.scPrev-TL/2;if(crossed||(!L.pl&&R.scPrev<R.scPick&&r>=R.scPick))scGreen();else R.scPrev=r}
function scGreen(){if(R.flag!=2||R.scPh!=='lead')return;if(debBusy())return;/* 트랙에 파편이 남았으면 재개하지 않고 기다린다 */R.flag=0;R.scPh=null;R.greenAt=R.t;rcRestart();rEv('race:sc',null,{on:false},'세이프티카 종료 · 재출발, 결승선 통과 후 추월 가능',5)}
/* ---------- 레드 플래그: 전 차량 피트 → 대기·타이어 교체 → 당시 순위로 스탠딩 재출발 ---------- */
function redFlag(why){if(R.red||R.done||R.cd>0||R.fin.length)return;const o=order().filter(c=>!c.dnf&&!c.fin);if(!o.length)return;
 const lead=o[0].d,lap=Math.max(0,Math.floor(lead/TL));R.redUsed=true;R.redN=(R.redN|0)+1;R.flag=0;R.scPh=null;R.scT=0;
 R.red={ph:'in',why:why||'',o,lap,down:o.map(c=>Math.floor((lead-c.d)/TL)),t:0};
 for(const c of o){c.stopT=0;c.spin=0;c.ps=0;c.serve=null;c.parked=false;c.ix=null;c.wp=c.wpB=c.escR=c.escW=null;/* 사고 지점 좌표를 지워야 피트로 가는 모습이 그려진다 */c.steer=0;c.ft=null}
 rEv('race:msg',null,{kind:'red'},'레드 플래그'+(why?' · '+why:''),8);
 if(typeof pwLog=='function')pwLog('레이스 컨트롤','레드 플래그'+(why?' · '+why:''))}
function redRun(dt){const x=R.red,P=pitG();if(x.ph==='in'){let all=true;
  x.o.forEach(c=>{if(c.parked)return;all=false;const goal=boxS(c)-(c.di?30:0),r=sWrap(c.d,TL),left=((goal-r)%TL+TL)%TL,v=BASE*.6,go=Math.min(left,v*dt);
   c.d+=go;c.v=v;c.inPit=r>P.a&&r<P.z;const to=c.inPit?pitLn(r,P)+(left<60?P.side*26*(1-left/60):0):0;c.off+=Math.sign(to-c.off)*Math.min(Math.abs(to-c.off),dt*90);c.yaw=0;c.pslope=null;
   if(left<=go+.5){c.parked=true;c.v=0;c.inPit=true;c.off=92*P.side}});
  if(all){x.ph='wait';x.t=20}}
 else if(((x.t-=dt)<=0)&&(!debBusy()||x.t<-60))redRestart();/* 파편 수거가 끝날 때까지(최대 60초) 재출발 보류 */
 for(const c of R.cars)pose(c,dt)}
function redRestart(){const x=R.red;if(!x||x.ph!=='wait')return;incClearAll();
 x.o.forEach((c,i)=>{const wx=c.pl?null:aiWx(c),wet=c.tire=='I'||c.tire=='W';if(c.pit||(!c.pl&&(c.wear>30||(wx?tsAvail(c,wx)!=c.tire:wet)))){c.tire=c.pl?c.nt:tsAvail(c,wx||'M');c.wear=0;c.age=0;c.pit=false}
  c.d=(x.lap-x.down[i])*TL-(Math.floor(i/2)*34+(i%2)*12+16);c.off=i%2?-13:13;c.v=0;c.inPit=false;c.parked=false;c.ps=0;c.pslope=null;c.yaw=0;c.sl=0;c.lapStart=null;c.noLap=true});
 R.red=null;R.cd=R.cd0=5.5+Math.random();R.goAt=R.t;rEv('race:sc',null,{on:false,red:true},'레드 플래그 해제 · 스탠딩 재출발',5)}
function hudMark(c,why){R.inc={p:pt(c.d,c.off),who:'#'+c.num+' '+c.code,why,d:c.d,at:performance.now()}}
{const r=rEv;rEv=function(type,c,...a){if(R&&c&&(type==='race:spin'||type==='race:dnf')){hudMark(c,type==='race:dnf'?'리타이어':'스핀');}return r(type,c,...a)}}
{const st=step;step=function(dt){if(R.red&&!R.done){redRun(dt);incWorld(dt);return}st(dt)}}
function hudGo(){const i=R?.inc;if(!i)return;setCam(false);R.cx=i.p[0];R.cy=i.p[1];R.zoom=R.zf;clampCam()}
/* 출발 신호등: F1 출발 거더(램프 5열 × 렌즈 2개)를 SVG로 그린다. n = 켜진 열 수, go = 전부 녹색(출발).
   상단 고무 정보(#rubi) 아래로 내려 놓고, 렌즈 광택·LED 점·차양·번짐으로 입체감을 준다 */
function sigSvg(n,go){
 const C=go?['#d9ffe4','#35e070','#0a5a24','53,224,112']:['#ffd9dc','#ff1f38','#7a0012','255,30,56'];let s='';
 for(let i=0;i<5;i++){const cx=50+i*50,lit=go||i<n;
  s+=`<rect x="${cx-12}" y="19" width="4" height="9" fill="#2a2e37"/><rect x="${cx+8}" y="19" width="4" height="9" fill="#2a2e37"/>`
   +`<rect x="${cx-17}" y="27" width="34" height="76" rx="5" fill="url(#sgBox)" stroke="#2c3039" stroke-width="1"/><rect x="${cx-16}" y="28" width="1.6" height="74" fill="#3a3f4b" opacity=".6"/>`;
  for(const y of[52,84]){
   s+=`<circle cx="${cx}" cy="${y}" r="14" fill="#08090c"/>`
    +(lit?`<circle cx="${cx}" cy="${y}" r="24" fill="rgb(${C[3]})" opacity=".45" filter="url(#sgBlur)"/>`:'')
    +`<circle cx="${cx}" cy="${y}" r="11.5" fill="${lit?'url(#sgOn'+(go?'G':'R')+')':'url(#sgOff)'}"/>`
    +(lit?`<circle cx="${cx}" cy="${y}" r="11.5" fill="url(#sgDots)"/><ellipse cx="${cx-3.6}" cy="${y-4}" rx="3.6" ry="2.2" fill="#fff" opacity=".7"/>`
          :`<ellipse cx="${cx-3.6}" cy="${y-4}" rx="3.2" ry="1.8" fill="#fff" opacity=".07"/>`)
    +`<path d="M${cx-13.5} ${y-1.5}A13.5 13.5 0 0 1 ${cx+13.5} ${y-1.5}" fill="none" stroke="#000" stroke-width="3.2"/>`}}
 return `<svg viewBox="0 0 300 112" style="display:block;width:clamp(230px,24vw,330px);height:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6))">
<defs><linearGradient id="sgBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a5262"/><stop offset=".12" stop-color="#2d3340"/><stop offset="1" stop-color="#14171d"/></linearGradient>
<linearGradient id="sgBox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16181e"/><stop offset="1" stop-color="#07080b"/></linearGradient>
<radialGradient id="sgOnR" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#ffd9dc"/><stop offset=".35" stop-color="#ff1f38"/><stop offset="1" stop-color="#7a0012"/></radialGradient>
<radialGradient id="sgOnG" cx=".5" cy=".5" r=".55"><stop offset="0" stop-color="#d9ffe4"/><stop offset=".35" stop-color="#35e070"/><stop offset="1" stop-color="#0a5a24"/></radialGradient>
<radialGradient id="sgOff" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#2b1519"/><stop offset="1" stop-color="#0d0709"/></radialGradient>
<pattern id="sgDots" width="2.4" height="2.4" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r=".6" fill="#000" opacity=".3"/></pattern>
<filter id="sgBlur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<rect x="6" y="2" width="288" height="19" rx="3" fill="url(#sgBeam)" stroke="#05070f"/><rect x="8" y="3" width="284" height="1.4" fill="#6b7488" opacity=".7"/>
<text x="150" y="16.2" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-style="italic" font-weight="900" font-size="14" fill="#ff3b4e" letter-spacing="1">RM</text>
<g fill="#0a0b0f" stroke="#3a404d" stroke-width=".6"><circle cx="16" cy="11.5" r="2.2"/><circle cx="284" cy="11.5" r="2.2"/></g>${s}</svg>`}
/* FIA식 LED 신호판 (옐로 · 레드 · SC). 점 격자 + 번짐, 옐로는 점멸. kind: 'yel' | 'red' | 'sc' */
function ledSig(kind){
 const C={yel:['#ffd21f','255,210,31'],red:['#ff2a2a','255,42,42'],sc:['#ffd21f','255,210,31']}[kind];if(!C)return'';
 const pat=(id,c)=>`<pattern id="${id}" width="2.5" height="2.5" patternUnits="userSpaceOnUse"><rect width="2.5" height="2.5" fill="#0a0a0c"/><circle cx="1.25" cy="1.25" r=".98" fill="${c}"/></pattern>`;
 const body=kind=='sc'
  ?`<rect x="8" y="8" width="84" height="84" fill="url(#ldY)"/><rect x="17" y="17" width="66" height="66" fill="#050506"/><text x="50" y="66" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${R&&R.flag==3?30:44}" fill="url(#ldW)">${R&&R.flag==3?'VSC':'SC'}</text>`
  :`<rect x="8" y="8" width="84" height="84" fill="url(#ld${kind=='red'?'R':'Y'})"/>`;
 return `<svg viewBox="0 0 100 100" style="flex:none;width:clamp(78px,7vw,104px);height:auto;filter:drop-shadow(0 4px 8px rgba(0,0,0,.6))">
<defs>${pat('ldY','#ffd21f')}${pat('ldR','#ff2a2a')}${pat('ldW','#f4f6fb')}<filter id="ldB" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>
<rect x="1" y="1" width="98" height="98" rx="7" fill="#0b0c10" stroke="#2c3039" stroke-width="1.4"/>
<g><rect x="8" y="8" width="84" height="84" fill="rgb(${C[1]})" opacity=".28" filter="url(#ldB)"/>${body}
${kind=='yel'?'<animate attributeName="opacity" values="1;1;.2;1" keyTimes="0;.5;.75;1" dur="1s" repeatCount="indefinite"/>':''}</g>
<rect x="8" y="8" width="84" height="84" fill="none" stroke="#000" stroke-opacity=".5"/><rect x="3" y="3" width="94" height="1.4" fill="#fff" opacity=".12"/></svg>`}
function hudTick(){requestAnimationFrame(hudTick);let e=$('#sig');
 if(!R||R.done||R.intro||R.intro===undefined||!document.body.classList.contains('rc')||!$('#hd')){e?.remove();return}
 if(!e){e=document.createElement('div');e.id='sig';e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:30;text-align:center;color:#fff;background:rgba(10,14,24,.9);border-radius:12px;padding:8px 16px;top:calc(var(--ht,60px) + 40px)';document.body.appendChild(e);HUD={}}
 const dot=c=>`<span style="display:inline-block;width:22px;height:22px;margin:0 3px;border-radius:50%;background:${c}"></span>`,i=R.inc,fresh=i&&performance.now()-i.at<8000;
 let k='',h='';
 if(R.cd>0){const n=Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd)));k='s'+n;h=sigSvg(n,false)+'<div class="sgt">출발 대기</div>'}
 else if(R.t-(R.goAt||0)<2){k='go';h=sigSvg(5,true)+'<div class="sgt go">GO!</div>'}
 else{const x=R.red,lead=R.flag==2&&R.scPh==='lead'?order().find(c=>!c.dnf&&!c.fin&&!c.ps):null,f=x?['#e53935','레드 플래그',x.ph==='in'?'전 차량 피트로 복귀 중':'피트 대기 · 타이어를 바꾸려면 컴파운드 선택 후 「피트인」을 누르세요 (20초 뒤 자동 재출발)']:R.flag==2?['#ffb300','세이프티카 (SC)',R.scPh==='in'?'SC 이번에 복귀 · 추월 금지':lead?(lead.pl?'내 선수가 선두 · 원하는 때에 재출발 (출발선에서 자동)':lead.code+' 선두가 재출발 시점을 잽니다'):'추월 금지 · 감속']:R.flag==3?['#ffb300','가상 세이프티카 (VSC)','델타 타임 준수 · 추월 금지']:R.flag==1?['#ffd600','옐로 플래그','사고 구간 감속 · 추월 금지']:fresh?['#9aa4b8','사고 알림','']:null;
  if(f){const sec=i?Math.floor((((i.d%TL)+TL)%TL)/TL*3)+1:0;k=f[1]+f[2]+(i?i.at:'');const kd=x?'red':R.flag>=2?'sc':R.flag==1?'yel':'',tx=`${dot(f[0]).repeat(3)}<div style="font-weight:700;font-size:18px">${f[1]}</div><div>${f[2]}</div>`+(x?.why?`<div>사유: ${x.why}</div>`:'')+(x?.ph==='wait'?'<button onclick="redRestart()">▶ 지금 재출발</button>':lead?.pl?'<button onclick="scGreen()">🟢 재출발!</button>':'')+(i?`<div>${i.who} ${i.why} · 섹터 ${sec}</div><button onclick="hudGo()">📍 사고 지점으로 이동</button>`:'');h=kd?`<div style="display:flex;align-items:center;gap:14px;text-align:left">${ledSig(kd)}<div>${tx}</div></div>`:dot(f[0]).repeat(3)+tx}}
 if(k!==HUD.k){HUD.k=k;const st=/^s\d$|^go$/.test(k);e.style.background=st?'none':'rgba(10,14,24,.9)';e.style.padding=st?'0':'8px 16px';e.style.pointerEvents=st?'none':'';e.innerHTML=h;e.style.display=h?'':'none';e.classList.toggle('sigc',!!h&&!st)}
 /* 위치 재계산은 화면 배치를 강제로 다시 계산하므로 매 프레임 하지 않고 0.2초마다 (안내 내용이 바뀌면 바로) */
 const tn=performance.now();if(k===HUD.pk&&tn-(HUD.pt||0)<200)return;HUD.pk=k;HUD.pt=tn;
 const cr=$('#cv')?.getBoundingClientRect();if(cr&&cr.width){const lx=Math.round(cr.left+cr.width/2)+'px';
  if(e.classList.contains('sigc')){/* 안내 카드: 넓은 화면은 캔버스 위쪽 오른쪽(줌 버튼 왼쪽), 좁은 화면은 상태 표시줄 아래 가운데 */
   if(cr.width>=900){/* 왼쪽: 페널티·STOP 표시 열(#st) 오른쪽, 상태 줄(#rubi) 아래 — 다시보기 목록(오른쪽 위)·순위표·페널티 수치를 가리지 않는다 */
    const sr=$('#st')?.getBoundingClientRect(),rb2=$('#rubi')?.getBoundingClientRect(),lf=Math.round(sr&&sr.width&&getComputedStyle($('#st')).display!=='none'?sr.right+8:cr.left+8),tp=Math.round(rb2&&rb2.width?rb2.bottom+8:cr.top+10)+'px';
    if(e.style.right)e.style.right='';if(e.style.transform!=='none')e.style.transform='none';if(e.style.left!==lf+'px')e.style.left=lf+'px';if(e.style.top!==tp)e.style.top=tp;e.style.maxWidth=Math.min(320,Math.round(cr.right-lf)-96)+'px'}
   else{if(e.style.left!==lx)e.style.left=lx;if(e.style.transform!=='translateX(-50%)')e.style.transform='translateX(-50%)';if(e.style.right)e.style.right='';const tp='calc(var(--ht,48px) + 46px)';if(e.style.top!==tp)e.style.top=tp;e.style.maxWidth=Math.max(200,Math.round(cr.width)-24)+'px'}}
  else{if(e.style.left!==lx)e.style.left=lx;if(e.style.transform!=='translateX(-50%)')e.style.transform='translateX(-50%)';if(e.style.right)e.style.right='';const tp='calc(var(--ht,60px) + 40px)';if(e.style.top!==tp)e.style.top=tp;e.style.maxWidth=Math.max(240,Math.round(cr.width)-24)+'px'}
  const rb=$('#rubi');if(rb){/* 상태 줄은 페널티 열과 줌 버튼(오른쪽 창이 열리면 함께 이동) 사이에만 놓는다 */
    const s=$('#st')?.getBoundingClientRect(),z=$('#zm')?.getBoundingClientRect(),a=Math.max(cr.left,s&&s.width?s.right:0)+8,b=(z&&z.width?z.left:cr.right)-8,x=Math.round((a+b)/2)+'px',m=Math.max(120,Math.round(b-a))+'px';
    if(rb.style.left!==x)rb.style.left=x;if(rb.style.maxWidth!==m)rb.style.maxWidth=m}}}
requestAnimationFrame(hudTick);
