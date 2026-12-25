/* ---------- 성능 계측 · fps 기준 (Phase 2 ①) ----------
   레이스 화면의 프레임 시간을 구간별로 재서 링버퍼(최근 N프레임)에 모은다. 게임 동작에는 영향이 없다.
   구간: frame(프레임 간격) · step(시뮬) · draw(그리기 전체) · track/car/ui(레이어별) · mon(순위표 DOM 갱신)
   보는 법: 레이스 중 P 키 (또는 주소 뒤 ?fps) → 경기장 우상단에 FPS 표시, 디버그 화면 '성능' 탭, 콘솔 PERF.report()
   측정: python3 tools/fps-bench.py [--check]
   기준(PERF.spec)은 기준 환경(헤드리스 크로미움·소프트웨어 렌더링, 1280×720 dpr1)에서 잰 값이다. 실기기(GPU)는 보통 더 빠르다.
   헤드리스는 화면 합성 때문에 fps 가 30~40 에서 막히므로, 합격 판정은 fps 가 아니라 구간별 ms 로 한다. */
const PERF={
 spec:{
  fps:60,                      /* 목표: 보통 속도(x1) 전체뷰 */
  minFps:30,                   /* 하한: 이 아래로 오래 가면 문제 */
  budget:{draw:{avg:4,p95:12},step:{avg:3,p95:10},mon:{p95:20}}  /* ms. x1 전체뷰 기준. 측정 편차(±50%)를 감안해 실측(draw 1~2 / step 1 / mon 2~3)의 2~3배로 잡았다 */
 },
 N:180,on:false,k:{},last:0,hudT:0,el:null,
 /* 저사양(메모리 2GB 이하 또는 작은 터치 화면 = 대부분의 폰) 판정. 일반 PC 는 해당 없음 — 화질이 그대로다. 구운 배경·고무 자국 캔버스의 픽셀 예산을 줄여 메모리를 아낀다 (탭이 강제 종료되는 것을 막기 위함).
    PERF.low=false 로 두면 어느 기기에서든 예전과 같은 최대 화질. px(n) = 저사양이면 n 의 55% */
 low:(()=>{try{const m=navigator.deviceMemory;return!!((m&&m<=2)||(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900))}catch(e){return false}})(),
 px(n){return(this.hm||1)*(this.low?n*.55:n)},/* hm: 시작 화면 배경 데모가 잠깐 켜는 해상도 배율 (js/homebg.js). 평소엔 undefined = 1배 */
 rec(k,ms){const r=this.k[k]||(this.k[k]={a:new Float32Array(this.N),i:0,n:0});r.a[r.i]=ms;r.i=(r.i+1)%this.N;if(r.n<this.N)r.n++},
 time(k,fn){const t=performance.now(),v=fn();this.rec(k,performance.now()-t);return v},
 stat(k){const r=this.k[k];if(!r||!r.n)return{n:0,avg:0,p95:0,max:0};const v=Array.from(r.a.subarray(0,r.n)).sort((a,b)=>a-b),s=v.reduce((a,b)=>a+b,0);return{n:r.n,avg:s/r.n,p95:v[Math.min(r.n-1,Math.floor(r.n*.95))],max:v[r.n-1]}},
 frame(now){if(this.last)this.rec('frame',now-this.last);this.last=now;if(this.on&&now-this.hudT>500){this.hudT=now;this.hud()}},
 fps(){const s=this.stat('frame');return s.avg?1000/s.avg:0},
 reset(){this.k={};this.last=0},
 report(){const o={fps:+this.fps().toFixed(1)};for(const k of Object.keys(this.k))o[k]=this.stat(k);return o},
 /* 기준 대비 점검: 어긋난 항목 문자열 목록 (비어 있으면 통과) */
 verdict(){const b=this.spec.budget,bad=[];for(const k in b){const s=this.stat(k);if(!s.n)continue;for(const m in b[k])if(s[m]>b[k][m])bad.push(k+' '+m+' '+s[m].toFixed(1)+'ms > '+b[k][m]+'ms')}return bad},
 toggle(on){this.on=on==null?!this.on:on;document.body.classList.toggle('fpson',this.on);if(this.on){this.reset();if(!this.el){this.el=document.createElement('div');this.el.id='fpsHud';document.body.appendChild(this.el)}this.hud()}else if(this.el){this.el.remove();this.el=null}},
 hud(){if(!this.el)return;const f=this.fps();
  this.el.className=f&&f<this.spec.minFps?'bad':'';
  /* 최근 180프레임 중: 가장 오래 걸린 프레임, 보통(중앙값)보다 1.5배 넘게 늦은 프레임 수 — 평균 FPS 에 안 보이는 끊김 */
  const r=this.k.frame;let x='';if(r&&r.n>30){const v=Array.from(r.a.subarray(0,r.n)).sort((a,b)=>a-b),m=v[v.length>>1];x=' · 최악 '+v[v.length-1].toFixed(0)+'ms · 튐 '+v.filter(t=>t>m*1.5).length}
  this.el.textContent=(f?f.toFixed(0):'-')+' FPS'+x}
};
/* 자동 경량 모드: 레이스 중 3초마다 평균 프레임 간격을 보고, 두 번 연달아 30ms(≈33fps)보다 느리면 R.lite 를 켠다 (한 번 켜면 그 경기 동안 유지).
   느린 기기(내장 그래픽 · 하드웨어 가속 꺼짐)에서만 켜지고, 빠른 기기는 화질이 그대로다. PERF.autoLite=false 로 끌 수 있다 */
PERF.autoLite=true;PERF.al={t:0,n:0,s:0,bad:0};
PERF.auto=function(now,dt){const a=this.al;if(!this.autoLite||typeof R==='undefined'||!R||R.lite||R.loading||!R.speed||document.hidden)return;
 if(!a.t){a.t=now;return}if(dt>0&&dt<.2){a.n++;a.s+=dt}
 if(now-a.t>3000){const avg=a.n>20?a.s/a.n*1000:0;a.bad=avg>Math.max(30,typeof FPSG!=='undefined'&&FPSG.hz?FPSG.n*1300/FPSG.hz:0)?a.bad+1:0;/* 프레임 고정 중에는 기준도 함께 늦춘다 */a.t=now;a.n=a.s=0;if(a.bad>=2){R.lite=true;a.bad=0;if(R.fx)R.fx.gs=null}}};
if(/[?&]fps\b/.test(location.search))addEventListener('load',()=>PERF.toggle(true));
