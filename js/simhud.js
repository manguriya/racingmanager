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
function scRun(dt,o){const L=o.find(c=>!c.dnf&&!c.fin&&!c.ps);if(!L)return;const rel=d=>((d%TL)+TL)%TL,P=pitG();
 if(R.scT>0){R.scPh='out';R.scOff=0;R.scT-=dt;R.scD=L.d+75;if(R.scT<=0){R.scPh='in';R.scIn=0}return}
 if(R.scPh==='in'){R.scD+=BASE*.62*dt;const k=rel(R.scD-P.a);if(R.scIn||k<30){R.scIn+=BASE*.62*dt;R.scOff=P.side*Math.min(62,R.scIn*.6)}
  if(R.scIn>130){R.scPh='lead';R.scOff=0;R.scPick=TL-rnd(80,420);R.scPrev=rel(L.d);rEv('race:msg',null,{kind:'sc'},'세이프티카 복귀 · 선두가 재출발 시점 결정',5)}return}
 const r=rel(L.d),crossed=r<R.scPrev-TL/2;if(crossed||(!L.pl&&R.scPrev<R.scPick&&r>=R.scPick))scGreen();else R.scPrev=r}
function scGreen(){if(R.flag!=2||R.scPh!=='lead')return;R.flag=0;R.scPh=null;R.greenAt=R.t;rEv('race:sc',null,{on:false})}
/* ---------- 레드 플래그: 전 차량 피트 → 대기·타이어 교체 → 당시 순위로 스탠딩 재출발 ---------- */
function redFlag(){if(R.red||R.done||R.cd>0)return;const o=order().filter(c=>!c.dnf&&!c.fin);if(!o.length)return;
 const lead=o[0].d,lap=Math.max(0,Math.floor(lead/TL));R.redUsed=true;R.flag=0;R.scPh=null;R.scT=0;
 R.red={ph:'in',o,lap,down:o.map(c=>Math.floor((lead-c.d)/TL)),t:0};
 for(const c of o){c.stopT=0;c.spin=0;c.ps=0;c.parked=false}}
function redRun(dt){const x=R.red,P=pitG();if(x.ph==='in'){let all=true;
  x.o.forEach(c=>{if(c.parked)return;all=false;const goal=boxS(c)-(c.di?30:0),r=sWrap(c.d,TL),left=((goal-r)%TL+TL)%TL,v=BASE*.6,go=Math.min(left,v*dt);
   c.d+=go;c.v=v;c.inPit=r>P.a&&r<P.z;const to=c.inPit?pitLn(r,P)+(left<60?P.side*26*(1-left/60):0):0;c.off+=Math.sign(to-c.off)*Math.min(Math.abs(to-c.off),dt*90);c.yaw=0;c.pslope=null;
   if(left<=go+.5){c.parked=true;c.v=0;c.inPit=true;c.off=92*P.side}});
  if(all){x.ph='wait';x.t=20}}
 else if((x.t-=dt)<=0)redRestart();
 for(const c of R.cars)pose(c,dt)}
function redRestart(){const x=R.red;if(!x||x.ph!=='wait')return;
 x.o.forEach((c,i)=>{if(c.pit||(!c.pl&&c.wear>30)){c.tire=c.pl?c.nt:(wetTyre(R.rain)||'M');c.wear=0;c.age=0;c.pit=false}
  c.d=(x.lap-x.down[i])*TL-(Math.floor(i/2)*34+(i%2)*12+16);c.off=i%2?-13:13;c.v=0;c.inPit=false;c.parked=false;c.ps=0;c.pslope=null;c.yaw=0;c.sl=0;c.lapStart=null});
 R.red=null;R.cd=R.cd0=5.5+Math.random();R.goAt=R.t}
function hudMark(c,why){R.inc={p:pt(c.d,c.off),who:'#'+c.num+' '+c.code,why,d:c.d,at:performance.now()}}
{const r=rEv;rEv=function(type,c,...a){if(R&&c&&(type==='race:spin'||type==='race:dnf')){hudMark(c,type==='race:dnf'?'리타이어':'스핀');if(type==='race:dnf'&&!R.redUsed&&Math.random()<.15)redFlag()}return r(type,c,...a)}}
{const st=step;step=function(dt){if(R.red&&!R.done){redRun(dt);return}st(dt)}}
function hudGo(){const i=R?.inc;if(!i)return;setCam(false);R.cx=i.p[0];R.cy=i.p[1];R.zoom=R.zf;clampCam()}
function hudTick(){requestAnimationFrame(hudTick);let e=$('#sig');
 if(!R||R.done||R.intro||R.intro===undefined||!document.body.classList.contains('rc')||!$('#hd')){e?.remove();return}
 if(!e){e=document.createElement('div');e.id='sig';e.style.cssText='position:fixed;left:50%;transform:translateX(-50%);z-index:30;text-align:center;color:#fff;background:rgba(10,14,24,.9);border-radius:12px;padding:8px 16px;top:calc(var(--ht,60px) + 4px)';document.body.appendChild(e);HUD={}}
 const dot=c=>`<span style="display:inline-block;width:22px;height:22px;margin:0 3px;border-radius:50%;background:${c}"></span>`,i=R.inc,fresh=i&&performance.now()-i.at<8000;
 let k='',h='';
 if(R.cd>0){const n=Math.max(0,Math.min(5,Math.floor(R.cd0-R.cd)));k='s'+n;h=[0,1,2,3,4].map(j=>dot(j<n?'#ff2d2d':'#333a4a')).join('')+'<div>출발 대기</div>'}
 else if(R.t-(R.goAt||0)<2){k='go';h=dot('#2ecc71').repeat(5)+'<div>GO!</div>'}
 else{const x=R.red,lead=R.flag==2&&R.scPh==='lead'?order().find(c=>!c.dnf&&!c.fin&&!c.ps):null,f=x?['#e53935','레드 플래그',x.ph==='in'?'전 차량 피트로 복귀 중':'피트 대기 · 타이어를 바꾸려면 컴파운드 선택 후 「피트인」을 누르세요 (20초 뒤 자동 재출발)']:R.flag==2?['#ffb300','세이프티카 (SC)',R.scPh==='in'?'SC 이번에 복귀 · 추월 금지':lead?(lead.pl?'내 선수가 선두 · 원하는 때에 재출발 (출발선에서 자동)':lead.code+' 선두가 재출발 시점을 잽니다'):'추월 금지 · 감속']:R.flag==1?['#ffd600','옐로 플래그','사고 구간 감속']:fresh?['#9aa4b8','사고 알림','']:null;
  if(f){const sec=i?Math.floor((((i.d%TL)+TL)%TL)/TL*3)+1:0;k=f[1]+f[2]+(i?i.at:'');h=`${dot(f[0]).repeat(3)}<div style="font-weight:700;font-size:18px">${f[1]}</div><div>${f[2]}</div>`+(x?.ph==='wait'?'<button onclick="redRestart()">▶ 지금 재출발</button>':lead?.pl?'<button onclick="scGreen()">🟢 재출발!</button>':'')+(i?`<div>${i.who} ${i.why} · 섹터 ${sec}</div><button onclick="hudGo()">📍 사고 지점으로 이동</button>`:'')}}
 if(k!==HUD.k){HUD.k=k;e.innerHTML=h;e.style.display=h?'':'none'}}
requestAnimationFrame(hudTick);
