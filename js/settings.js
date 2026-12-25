/* ---------- ⚙ 설정: 화면 크기 · 그래픽 (좌측 하단 버튼) ----------
   세이브와 별개로 localStorage 'pwm_opt' 에 저장 (이 기기 · 이 브라우저에만 적용) */
const OPT_DEF={ui:1,res:1,gfx:'auto',crowd:true,fx:true,lite:false,auto:true,fps:false,cap:0};
const OPT={...OPT_DEF};try{Object.assign(OPT,JSON.parse(localStorage.getItem('pwm_opt'))||{})}catch(e){}
const OPT_LOW=PERF.low;/* 기기 자동 판정값 */
/* 프레임 고정: 화면 갱신(수직동기) n번에 한 번만 그린다. 시간 기준으로 자르면 144Hz 등에서 간격이 들쭉날쭉해져서 '갱신 횟수'로 나눈다.
   실제 값은 주사율/n (144Hz 에서 60 선택 → 72). hz 는 최근 갱신 간격 중 짧은 쪽(20%)으로 추정해 느린 프레임의 영향을 줄인다 */
const FPSG={hz:0,n:1,i:0,last:0,a:[]};
function fpsGate(now){const g=FPSG,d=now-g.last;g.last=now;
 if(d>2&&d<50){g.a.push(d);if(g.a.length>=60){g.a.sort((a,b)=>a-b);g.hz=1000/g.a[12];g.a.length=0}}
 g.n=OPT.cap&&g.hz?Math.max(1,Math.round(g.hz/OPT.cap)):1;
 if(++g.i<g.n)return false;g.i=0;return true}
function optApply(){
 const u=+OPT.ui||1;
 $('#optcss').textContent=`body:not(.rc){zoom:${u}}#optb{zoom:${1/u}}`;
 PERF.low=OPT.gfx=='auto'?OPT_LOW:OPT.gfx=='low';
 PERF.autoLite=OPT.auto;
 if(PERF.on!=OPT.fps)PERF.toggle(OPT.fps);
 if(typeof R!=='undefined'&&R){R.lite=!!OPT.lite;if(R.fx)R.fx.gs=null}
 if(typeof R!=='undefined'&&R&&document.body.classList.contains('rc')&&typeof fit=='function'&&$('#cv'))fit()}
function optSet(k,v){OPT[k]=v;try{localStorage.setItem('pwm_opt',JSON.stringify(OPT))}catch(e){}optApply();optRender()}
function optReset(){for(const k in OPT_DEF)OPT[k]=OPT_DEF[k];optSet('ui',1)}
const optApp=()=>matchMedia('(display-mode: standalone)').matches;/* 설치한 앱 창에서만 크기를 바꿀 수 있다 */
function optWin(w,h){try{resizeTo(w,h);moveTo(Math.max(0,(screen.availWidth-w)/2),Math.max(0,(screen.availHeight-h)/2))}catch(e){}}
function optFull(){const d=document,p=d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen&&d.documentElement.requestFullscreen();if(p&&p.then)p.then(optRender,()=>{})}
function optRender(){const el=$('#optw');if(!el)return;
 const row=(n,d,b)=>`<div class="opt-r"><div><b>${n}</b><small>${d}</small></div><div class="opt-o">${b}</div></div>`;
 const pick=(k,list)=>list.map(([v,n])=>`<button class="${OPT[k]===v?'on':''}" onclick="optSet('${k}',${typeof v=='string'?`'${v}'`:v})">${n}</button>`).join('');
 const sw=k=>pick(k,[[true,'켜기'],[false,'끄기']]);
 const app=optApp();
 el.innerHTML=`<div class="opt-box" role="dialog" aria-label="설정"><div class="opt-h"><b>⚙ 설정</b><button onclick="optClose()" aria-label="닫기">✕</button></div>
<h4>화면</h4>
${row('창 크기',app?'설치한 앱 창의 크기':'홈 화면·PC에 설치한 앱에서만 바꿀 수 있어요',[[1280,720],[1600,900],[1920,1080]].map(([w,h])=>`<button ${app?'':'disabled'} onclick="optWin(${w},${h})">${w}×${h}</button>`).join(''))}
${row('전체 화면','Esc 키로도 나갈 수 있어요',`<button onclick="optFull()">${document.fullscreenElement?'해제':'전환'}</button>`)}
${row('화면 글자·버튼 크기','경기 화면을 뺀 메뉴 화면',pick('ui',[[.9,'90%'],[1,'100%'],[1.1,'110%'],[1.25,'125%']]))}
<h4>그래픽</h4>
${row('경기 화면 해상도','낮출수록 흐려지고 부드러워져요',pick('res',[[.6,'낮음'],[.8,'중간'],[1,'높음']]))}
${row('배경 품질','다음에 여는 경기부터 적용',pick('gfx',[['auto','자동'],['high','높음'],['low','낮음']]))}
${row('관중 표시','',sw('crowd'))}
${row('연기·파편·물보라','',sw('fx'))}
${row('간단한 날씨 효과','느린 기기용',sw('lite'))}
${row('느리면 자동으로 낮추기','경기 중 프레임이 떨어질 때',sw('auto'))}
${row('프레임 고정','수직동기화는 브라우저가 항상 적용해요. 모니터 주사율에 맞춰 고르게 나눠 고정합니다'+(FPSG.hz?' · 지금 약 '+Math.round(FPSG.hz)+'Hz'+(OPT.cap?' → '+Math.round(FPSG.hz/FPSG.n)+' FPS':''):''),pick('cap',[[0,'제한 없음'],[60,'60'],[30,'30']]))}
${row('FPS 표시','',sw('fps'))}
<div class="opt-f"><button onclick="optReset()">기본값으로</button></div></div>`}
function optOpen(){if($('#optw'))return;const el=document.createElement('div');el.id='optw';el.onclick=e=>{if(e.target===el)optClose()};document.body.appendChild(el);optRender()}
function optClose(){const el=$('#optw');if(el)el.remove()}
addEventListener('keydown',e=>{if(e.key=='Escape')optClose()});
document.head.insertAdjacentHTML('beforeend','<style id="optcss"></style>');

/* 좌측 하단 ⚙ 버튼: 화면을 다시 그려도(#app 교체) 남도록 body 에 직접 붙인다 */
{const b=document.createElement('button');b.id='optb';b.type='button';b.title='설정 · 화면 크기 · 그래픽';b.setAttribute('aria-label','설정');b.textContent='⚙';b.onclick=optOpen;document.body.appendChild(b)}

/* 기존 함수에 연결 */
{const c=crowdDraw;crowdDraw=function(x,V){if(OPT.crowd)c(x,V)}}
{const f=fxDraw;fxDraw=function(x){if(OPT.fx)f(x)}}
{const s=sprayDraw;sprayDraw=function(x,c){if(OPT.fx)s(x,c)}}
{const f=fit;fit=function(){if(OPT.lite&&typeof R!=='undefined'&&R)R.lite=true;f()}}
optApply();
