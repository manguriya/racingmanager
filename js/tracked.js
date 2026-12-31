/* ---------- 트랙 에디터 (UI-8 · Phase 6, 2026-12-12) ----------
   트랙 도감에서 새 트랙을 그리거나 사용자 트랙을 고친다 (기본 트랙은 복제해서 편집).
   - 저장은 기존 가져오기와 같은 길(trkNorm 검사 → trkApply)을 쓴다. 파일 형식·세이브(cv7)는 바뀌지 않는다.
   - 그리기: 점 추가 · 이동 · 자유 그리기(마우스로 한 바퀴 그리면 점으로 변환) · 되돌리기/다시 · 확대/이동 · 격자/스냅
   - 변환: 방향 뒤집기 · 좌우/상하 반전 · 90° 회전 · 부드럽게 · 점 N개로 다시 배치 · 타원 템플릿
   - 참고 이미지: 서킷 지도 그림을 깔고 따라 그리기 (이 브라우저 메모리에만 있고 저장되지 않음)
   - 실제 코스 미리보기: 게임이 점으로 만드는 코스(buildTrack)를 겹쳐 보여 준다. 시작선(자동 선택) · 코너 번호 · X-모드 직선 · 교차(다리 필요) 표시
   - 다리(입체교차): 교차 지점마다 '다리 만들기' 한 번으로 over/under 구간 지정
   - 이번 주말 준비가 이미 시작된 트랙(G.wk)은 저장할 수 없다 (날씨·랩 수가 이미 정해져 있음)
   상수는 TEC 한곳. 상태는 TE (화면을 벗어나도 메모리에 남지만 '새로 만들기/편집'을 누르면 초기화). */
const TEC={sharp:.8,cornerHit:7,nearCourse:30,dbl:400,undo:100,hit:9,seg:12,mv:5,fit:1.15,zoom:1.18,hwMin:8,hwMax:5e5,grid:[50,250],gridPx:14,snap:10,nPts:64,pass:2,bw:.05,val:180,build:550,bgMax:8e6,def:{w:1000,h:700},
 clim:[['건조',28,.8,.03],['보통',22,.5,.2],['다습',26,.5,.5]],laps:[7,11,44]};
let TE=null,_teT1=0,_teT2=0;
const teR=v=>Math.round(v*10)/10,teClone=a=>a.map(p=>[p[0],p[1]]),teAlive=()=>!!(TE&&TE.open&&document.getElementById('teSv'));
const teSlug=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,36);
function teUniqId(b){let s=teSlug(b);if(s.length<2)s='my-track';let id=s,n=2;while(CIRC.some(t=>t.id===id))id=s.slice(0,36)+'-'+(n++);return id}
function teUniqName(b){b=String(b||'내 서킷').replace(/[<>&"'`]/g,'').trim().slice(0,26)||'내 서킷';let nm=b,n=2;while(CIRC.some(t=>t.n.toLowerCase()===nm.toLowerCase()))nm=b+' '+(n++);return nm}

/* ---------- 열기 ---------- */
const teClone2=a=>a.map(q=>({...q}));
function teInit(t,mode){/* t: 파일 형식 트랙(없으면 빈 캔버스) */
 const pts=t?teClone(t.points):[],n=pts.length,m=t?{id:t.id,name:t.name,km:t.km,laps:t.laps,corners:t.corners,street:!!t.street,night:t.night!=null?!!t.night:nightId(t.id),biome:t.biome||'',roStyle:t.roStyle||'',colors:t.colors?JSON.parse(JSON.stringify(t.colors)):null,paint:t.paint||[],ab:t.abrasion??1,sh:t.sharp||0,air:t.climate?t.climate.air:22,sun:t.climate?t.climate.sun:.5,rain:t.climate?t.climate.rain:.2,author:t.author==='base'?'me':(t.author||'me')}
  :{id:'',name:'',km:4.5,laps:10,corners:10,street:false,night:false,biome:'',roStyle:'',colors:null,paint:[],ab:1,sh:TEC.sharp,air:22,sun:.5,rain:.2,author:'me'};
 if(mode==='new'){m.name=teUniqName(t?t.name+' (편집)':'내 서킷');m.id=teUniqId(t?t.id+'-edit':'')}
 TE={open:true,mode,id:mode==='edit'?t.id:'',orig:t&&mode==='edit'?JSON.parse(JSON.stringify(t)):null,pts,m,ver:0,
  features:t&&t.features?JSON.parse(JSON.stringify(t.features.filter(f=>!f.keep))):null,featPts:JSON.stringify(pts),/* 시케인·헤어핀 전용 구간: 점을 안 바꿨을 때만 유지 */
  pit:t&&t.pit?{...t.pit}:null,stands:t&&t.stands?teClone2(t.stands):null,runoff:t&&t.runoff?teClone2(t.runoff):null,stSel:0,venue:t&&t.venue?JSON.parse(JSON.stringify(t.venue)):null,vsel:-1,vlay:null,
   br:((t&&t.bridges)||[]).map(b=>({o:b.over.map(v=>Math.round(v*n)),u:b.under.map(v=>Math.round(v*n))})),
  cr:t&&Array.isArray(t.cornerAt)?t.cornerAt.map(v=>v*n):null,st:t&&typeof t.start==='number'?t.start*n:null,/* cr: 직접 표시한 코너(점 번호 단위, null=자동 감지) · st: 시작선(null=자동) */
  tool:n?'move':'draw',sel:-1,undo:[],redo:[],dirty:mode==='new'&&!!t,idAuto:mode==='new'&&!t,view:{cx:TEC.def.w/2,cy:TEC.def.h/2,hw:TEC.def.w/2*TEC.fit},vb:null,grid:true,snap:false,bg:null,
  stroke:null,drag:null,ms:new Set(),/* ms: 여러 개 선택한 점(점 배열 참조) */build:null,nPts:TEC.nPts,saved:''};
 if(!window._teKey){window._teKey=1;document.addEventListener('keydown',teKeyDown);window.addEventListener('resize',()=>{if(teAlive())teDraw()})}}
function teNew(){teInit(null,'new');teMount(true)}
function teOpen(id){const t=CIRC.find(x=>x.id===id);if(!t)return;
 if(trkBase(t)&&!TD.dir)teInit(trackFromLegacy(t),'new');else teInit(trackFromLegacy(t),'edit');teMount(true)}
function teTpl(){tePush();TE.pts=trkSampleTrack().points.map(p=>[p[0],p[1]]);TE.br=[];TE.cr=null;TE.st=null;TE.pit=null;TE.stands=null;TE.runoff=null;TE.sel=-1;teFit();teAfter(true)}

/* ---------- 화면 ---------- */
function teMount(fit){ensure();const m=TE.m,ed=TE.mode==='edit';
 const fld=(lab,html,tip)=>`<label class="mut"${tip?` title="${tip}"`:''}>${lab}</label><div>${html}</div>`;
 const tb=(k,ic,nm,tip)=>`<button id="teT_${k}" class="${TE.tool==k?'on':''}" onclick="teTool('${k}')" title="${tip}">${ic} ${nm}</button>`;
 $('#app').innerHTML=`<div class="top"><h1>트랙 에디터</h1><div><span class="mut">${ed?(trkBase({id:TE.id})?'폴더 트랙 편집':'사용자 트랙 편집'):'새 트랙'}</span> <button onclick="teExit()">← 도감으로</button></div></div>
 <div class="ted"><div class="ted-main">
  <div class="card"><div class="tetb">
   ${tb('move','🖱','이동','점을 끌어 옮기기 · 빈 곳을 끌면 화면 이동 · Shift+끌기 = 여러 개 선택 · 선 위를 더블클릭하면 점 추가 · 점 우클릭/Delete = 삭제 (키 1)')}${tb('add','✏️','점 추가','빈 곳을 클릭하면 점을 추가 (선택한 점 뒤, 선 위면 그 사이). 점을 끌어 옮길 수도 있어요 (키 2)')}${tb('draw','✋','자유 그리기','마우스를 누른 채 코스를 한 바퀴 그리면 자동으로 점 N개로 바뀌어요. 기존 점은 대체됩니다 (되돌리기 가능, 키 3)')}<button id="teT_feat" class="${TE.tool=='feat'?'on':''}" onclick="teTool('feat')" title="코스를 눌러 시케인·헤어핀을 만들어요">〰 시케인·헤어핀</button><button id="teT_bg" class="${TE.tool=='bg'?'on':''}" onclick="teTool('bg')" title="참고 이미지를 끌어서 옮기기 (키 4)" ${TE.bg?'':'disabled'}>🖼 이미지 이동</button>${tb('ro','🟨','안전지대','코스 바깥을 눌러 자갈·아스팔트 안전지대를 만들고 노드로 모양을 조절해요')}${tb('stand','🏟','관중석','가운데 점을 끌어 옮기고(도로 건너편으로 끌면 반대편), 양 끝 점을 끌어 길이를 조절해요')}${tb('corner','🔶','코너 표시','코스를 클릭하면 코너를 추가하고, 표시 점 위를 클릭(또는 우클릭)하면 지워요. 패널의 삭제 버튼으로도 지울 수 있어요. 처음 누르면 자동 감지 결과가 출발점이 돼요 (키 5)')}${tb('start','🏁','시작선·피트','코스 위를 클릭해 시작선을 옮겨요. 입구·출구 손잡이와 차고(청록 네모)는 끌어서 따로 옮길 수 있어요. 방향키로 미세 이동 (키 6)')}
   ${tb('select','⬚','영역 선택','빈 곳을 끌어 사각형 안의 점을 여러 개 선택 · 선택한 점을 끌면 한 번에 이동 · Shift+끌기/클릭 = 선택 추가·해제 · Ctrl+A 전체 · Esc 해제 (키 7)')}
<span class="sep"></span><button id="teUndo" onclick="teUndo()" title="되돌리기 (Ctrl+Z)">↶</button><button id="teRedo" onclick="teRedo()" title="다시 실행 (Ctrl+Y)">↷</button>
   <span class="sep"></span><button onclick="teZoom(1/${TEC.zoom})" title="확대">＋</button><button onclick="teZoom(${TEC.zoom})" title="축소">－</button><button onclick="teFit();teDraw()" title="코스가 화면에 꽉 차게">⛶ 맞춤</button>
   <label class="tecb" title="격자 표시"><input type="checkbox" ${TE.grid?'checked':''} onchange="TE.grid=this.checked;teDraw()"> 격자</label><label class="tecb" title="점을 ${TEC.snap} 단위 격자에 맞춰 찍기"><input type="checkbox" ${TE.snap?'checked':''} onchange="TE.snap=this.checked"> 스냅</label>
   <span class="sep"></span><button onclick="teSimOpen()">🏎 모의 경기</button><button onclick="teRacePreview()" title="실제 레이스 화면에서 보이는 모습(노면·피트 건물·그리드·코너 번호)을 미리 봐요">🎬 트랙 미리보기</button>
  </div>
  <svg id="teSv" class="tesv t-${TE.tool}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="트랙 편집 캔버스"></svg>
  <div id="teInfo" class="mut tehint"></div>
  <div class="tetb" style="margin:8px 0 0">
   <button onclick="teRev()" title="점 순서를 거꾸로 — 진행 방향(시계/반시계)이 바뀝니다">⇄ 방향 뒤집기</button><button onclick="teFlip('x')" title="좌우 반전">↔ 좌우 반전</button><button onclick="teFlip('y')" title="상하 반전">↕ 상하 반전</button><button onclick="teRot()" title="시계 방향으로 90° 회전">⟳ 90° 회전</button>
   <button onclick="teSmoothBtn()" title="점을 이웃 점 쪽으로 살짝 당겨 매끈하게 (점 수 그대로)">〰 부드럽게</button>
   <span class="sep"></span><label class="mut" title="점을 일정한 간격으로 다시 배치. 자유 그리기 결과에도 쓰이는 점 수">점 수 <input id="teN" type="number" min="${TRK_LIM.pts[0]}" max="${TRK_LIM.pts[1]}" value="${TE.nPts}" style="width:68px" onchange="TE.nPts=Math.max(${TRK_LIM.pts[0]},Math.min(${TRK_LIM.pts[1]},+this.value||${TEC.nPts}));this.value=TE.nPts"></label><button onclick="teResample()" title="현재 모양을 유지한 채 점을 N개로 균등하게 다시 배치">다시 배치</button>
   <span class="sep"></span><button onclick="teTpl()" title="타원 템플릿으로 시작 (되돌리기 가능)">⬭ 타원 템플릿</button><button class="danger" onclick="teClear()" title="모든 점 지우기 (되돌리기 가능)">🗑 모두 지우기</button>
  </div>
  <details class="athelp" style="margin-top:8px"><summary>🖼 참고 이미지 (서킷 지도 그림을 깔고 따라 그리기)</summary><div class="tetb" style="margin:8px 0 0"><button onclick="teBgPick()">이미지 불러오기</button><span id="teBgCtl"></span></div><p class="mut" style="font-size:12px;margin:6px 0 0">그림은 이 화면에서만 쓰고 저장하지 않아요 (png·jpg·webp, 8MB 이하). '🖼 이미지 이동'으로 위치를, 슬라이더로 크기·투명도를 맞춘 뒤 ✏️ 점 추가나 ✋ 자유 그리기로 따라 그리세요.</p></details></div>
 </div><div class="ted-side">
  <div class="card"><h3>기본 정보</h3><div class="tef">
   ${fld('이름',`<input id="teName" type="text" maxlength="30" value="${E(m.name)}" oninput="teIn('name',this.value)">`,'1~30자, 다른 트랙과 겹치면 안 돼요 (서킷 기록·도감에서 구분)')}
   ${fld('id',`<input id="teId" type="text" maxlength="40" value="${E(m.id)}" ${ed?'disabled':''} oninput="teIn('id',this.value)">`,ed?'저장된 트랙의 id는 바꿀 수 없어요 (세이브·기록이 id 로 연결). 바꾸려면 사본으로 저장하세요':'영문 소문자·숫자·하이픈 2~40자. 이름을 쓰면 자동으로 채워져요 (직접 고쳐도 됨)')}
   ${fld('코스 길이',`<input id="teKm" type="number" step="0.01" min="${TRK_LIM.km[0]}" max="${TRK_LIM.km[1]}" value="${m.km}" oninput="teIn('km',this.value)"> km`)}
   ${fld('랩 수 (경기는 '+LAPX+'배)',`<input id="teLaps" type="number" step="1" min="${TRK_LIM.laps[0]}" max="${TRK_LIM.laps[1]}" value="${m.laps}" oninput="teIn('laps',this.value)"> <button onclick="teAutoLaps()" title="기본 트랙 규칙: 44÷길이, ${TEC.laps[0]}~${TEC.laps[1]}랩">추천</button> <span id="teDist" class="mut"></span>`)}
   ${fld('코너 수',`<input id="teCor" type="number" step="1" min="${TRK_LIM.corners[0]}" max="${TRK_LIM.corners[1]}" value="${m.corners}" oninput="teIn('corners',this.value)"> <button onclick="teAutoCor()" title="게임이 코스에서 찾은 코너 수를 입력 (표시용 숫자)">자동</button>`)}
   ${fld('구분',`<label class="tecb"><input id="teSt" type="checkbox" ${m.street?'checked':''} onchange="teIn('street',this.checked)"> 시가지 서킷</label> <label class="tecb"><input id="teNt" type="checkbox" ${m.night?'checked':''} onchange="teIn('night',this.checked)"> 🌙 야간 경기</label> <span id="teDir" class="mut"></span>`)}
   ${fld('노면 거칠기',`<input id="teAbR" type="range" min="${TRK_LIM.abrasion[0]}" max="${TRK_LIM.abrasion[1]}" step="0.01" value="${m.ab}" oninput="teIn('ab',this.value,'teAb')" style="width:96px;vertical-align:middle"> <input id="teAb" type="number" step="0.01" min="${TRK_LIM.abrasion[0]}" max="${TRK_LIM.abrasion[1]}" value="${m.ab}" oninput="teIn('ab',this.value,'teAbR')" style="width:70px">`,'클수록 타이어가 빨리 닳아요 (1=보통, 기본 트랙 0.7~1.3)')}
   ${fld('코너 선명도',`<input id="teShR" type="range" min="0" max="1" step="0.05" value="${m.sh}" oninput="teIn('sh',this.value,'teSh')" style="width:96px;vertical-align:middle"> <input id="teSh" type="number" step="0.05" min="0" max="1" value="${m.sh}" oninput="teIn('sh',this.value,'teShR')" style="width:70px">`,'0 = 기본값(0.75 와 같음, 설계한 모양을 최대한 살림). 올릴수록 찍은 점의 모양에 더 가깝고 코너가 날카로워져요. 내리면 코스가 둥글게 다듬어져요')}
   ${fld('배경 바이옴',teBiomePick(m.biome))}
    ${fld('지형 칠하기',tePaintBar())}
  ${fld('기후',`<div class="tec3"><label>기온 ℃<input id="teAir" type="number" step="0.5" min="${TRK_LIM.climate.air[0]}" max="${TRK_LIM.climate.air[1]}" value="${m.air}" oninput="teIn('air',this.value)"></label><label>일사량<input id="teSun" type="number" step="0.05" min="0" max="1" value="${m.sun}" oninput="teIn('sun',this.value)"></label><label>비 확률<input id="teRain" type="number" step="0.01" min="0" max="1" value="${m.rain}" oninput="teIn('rain',this.value)"></label></div><div class="tetb" style="margin:4px 0 0">${TEC.clim.map(c=>`<button onclick="teClim(${c[1]},${c[2]},${c[3]})" title="기온 ${c[1]}℃ · 일사량 ${c[2]} · 비 ${c[3]}">${c[0]}</button>`).join('')}</div>`,'기온(평균), 일사량(0~1), 레이스 주말에 비가 올 확률(0~1)')}
   ${fld('작성자',`<input id="teAu" type="text" maxlength="24" value="${E(m.author)}" oninput="teIn('author',this.value)">`)}
  </div></div>
  <div class="card"><h3>시케인 · 헤어핀</h3><div id="teFt"></div></div>
  <div class="card"><h3>다리 (입체교차)</h3><div id="teBr"></div></div>
  <div class="card"><h3>시작선 · 피트 · 관중석 · 코너</h3><div id="teSp"></div></div>
  <div class="card"><h3>검사</h3><div id="teMsg"></div>
   <div class="atq" style="margin:10px 0 0"><button id="teSave" class="big" onclick="teSave()">${ed?'💾 저장 (덮어쓰기)':'💾 새 트랙으로 저장'}</button>${ed?'<button onclick="teCopy()" title="이 모양을 바탕으로 다른 id 의 새 트랙으로 편집">📑 사본으로 편집</button>':''}<button onclick="teExportCur()" title="지금 편집 중인 내용을 JSON 파일로 저장">📤 내보내기</button></div>
   <div id="teOk" class="ok" style="margin-top:6px;font-size:12px"></div></div>
 </div></div>`;
 injectNav('atlas');
 const sv=$('#teSv');
 sv.addEventListener('pointerdown',teDown);sv.addEventListener('pointermove',teMove);sv.addEventListener('pointerup',teUp);sv.addEventListener('pointercancel',teUp);sv.addEventListener('pointerleave',()=>teCorHover(null));
 sv.addEventListener('wheel',teWheel,{passive:false});sv.addEventListener('contextmenu',teCtx);
 if(fit)teFit();
 teBgCtl();teBrRender();teBuildNow();teDraw();teMsgRender();teBar();TE.fsel=-1;teFtPanel()}
function teExit(){if(!teLeave())return;if(TE&&TE.id&&CIRC.some(t=>t.id===TE.id))ATL.sel=TE.id;viewAtlas()}
function teLeave(){if(!TE||!TE.open||!document.getElementById('teSv'))return true;
 if(TE.dirty&&!confirm('저장하지 않은 변경이 있어요. 나가면 사라져요. 나갈까요?'))return false;
 {const rv=document.getElementById('teRv');if(rv)rv.remove()}TE.open=false;clearTimeout(_teT1);clearTimeout(_teT2);return true}
{const g=goTab;goTab=function(){if(!teLeave())return;return g.apply(this,arguments)}}
{const h=hub;hub=function(){if(!teLeave())return;return h.apply(this,arguments)}}

/* ---------- 좌표 · 보기 ---------- */
function teVB(){const sv=$('#teSv'),r=sv.getBoundingClientRect(),W=r.width||800,H=r.height||500,V=TE.view,w=V.hw*2,h=w*H/W;return TE.vb={x:V.cx-w/2,y:V.cy-h/2,w,h,k:w/W,W,H}}
function teW(e){const sv=$('#teSv'),m=sv.getScreenCTM&&sv.getScreenCTM();if(m){const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return[q.x,q.y]}const r=$('#teSv').getBoundingClientRect(),v=TE.vb;return[v.x+(e.clientX-r.left)/r.width*v.w,v.y+(e.clientY-r.top)/r.height*v.h]}
const teSn=w=>TE.snap?[Math.round(w[0]/TEC.snap)*TEC.snap,Math.round(w[1]/TEC.snap)*TEC.snap]:[teR(w[0]),teR(w[1])];
function teFit(){const sv=$('#teSv'),r=sv?sv.getBoundingClientRect():{width:800,height:500},asp=(r.height||500)/(r.width||800);let x0,y0,x1,y1;
 if(TE.pts.length>=2){const xs=TE.pts.map(p=>p[0]),ys=TE.pts.map(p=>p[1]);x0=Math.min(...xs);x1=Math.max(...xs);y0=Math.min(...ys);y1=Math.max(...ys)}else{x0=0;y0=0;x1=TEC.def.w;y1=TEC.def.h}
 const w=Math.max(x1-x0,1),h=Math.max(y1-y0,1);TE.view={cx:(x0+x1)/2,cy:(y0+y1)/2,hw:Math.min(TEC.hwMax,Math.max(TEC.hwMin,Math.max(w/2,h/2/asp)*TEC.fit))}}
function teZoom(f,at){const V=TE.view,w0=at||[V.cx,V.cy];const hw=Math.min(TEC.hwMax,Math.max(TEC.hwMin,V.hw*f)),g=hw/V.hw;
 TE.view={cx:w0[0]-(w0[0]-V.cx)*g,cy:w0[1]-(w0[1]-V.cy)*g,hw};teDraw()}
function teWheel(e){e.preventDefault();teVB();teZoom(e.deltaY<0?1/TEC.zoom:TEC.zoom,teW(e))}

/* ---------- 그리기 ---------- */
function teGridPath(V){/* 보조선 50 · 굵은선 250 — 화면 간격이 gridPx 보다 좁으면 생략 */const k=V.k,[mn,mj]=TEC.grid;
 const mk=st=>{let d='',c=0;for(let x=Math.floor(V.x/st)*st;x<=V.x+V.w&&c<300;x+=st,c++)d+=`M${x} ${V.y}V${V.y+V.h}`;c=0;for(let y=Math.floor(V.y/st)*st;y<=V.y+V.h&&c<300;y+=st,c++)d+=`M${V.x} ${y}H${V.x+V.w}`;return d};
 return[mn/k>=TEC.gridPx?mk(mn):'',mj/k>=TEC.gridPx?mk(mj):'']}
function teCross(){if(TE._cv===TE.ver&&TE._cr)return TE._cr;const A=TE.pts,n=A.length,out=[];
 if(n>=4&&n<=TRK_LIM.pts[1]){const B=teBrR(),inB=(i,j)=>B.some(b=>{const p=i/n,q=j/n;return(p>=b.over[0]&&p<=b.over[1]&&q>=b.under[0]&&q<=b.under[1])||(q>=b.over[0]&&q<=b.over[1]&&p>=b.under[0]&&p<=b.under[1])});
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const a=A[i],b=A[(i+1)%n],c=A[j],d=A[(j+1)%n],
   dx=b[0]-a[0],dy=b[1]-a[1],ex=d[0]-c[0],ey=d[1]-c[1],den=dx*ey-dy*ex;if(!den)continue;
   const t=((c[0]-a[0])*ey-(c[1]-a[1])*ex)/den,u=((c[0]-a[0])*dy-(c[1]-a[1])*dx)/den;
   if(t>0&&t<1&&u>0&&u<1)out.push({x:a[0]+t*dx,y:a[1]+t*dy,i,j,br:inB(i,j)})}}
 TE._cv=TE.ver;TE._cr=out;return out}
function teSub(a,b){/* 점 a..b 구간 경로 */const A=TE.pts;let d='';for(let i=Math.max(0,a);i<=Math.min(A.length-1,b);i++)d+=(d?'L':'M')+A[i][0]+' '+A[i][1];return d}
function teDraw(){if(!teAlive())return;const sv=$('#teSv'),V=teVB(),k=V.k,A=TE.pts,n=A.length,sel=TE.sel,s=[];
 sv.setAttribute('viewBox',`${V.x} ${V.y} ${V.w} ${V.h}`);
 if(TE.bg){const b=TE.bg,w=b.w0*b.k,h=w*b.ih/b.iw;s.push(`<image href="${b.url}" x="${b.cx-w/2}" y="${b.cy-h/2}" width="${w}" height="${h}" opacity="${b.op}" preserveAspectRatio="none"/>`)}
  for(const q of TE.m.paint){let p='M'+q[2]+' '+q[3];for(let i=2;i<q.length;i+=2)p+='L'+q[i]+' '+q[i+1];s.push(`<path d="${p}" stroke="${{w:'#3d8fd0',m:'#a08060',f:'#3f9a4a'}[q[0]]}" stroke-width="${q[1]*2}" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".45" pointer-events="none"/>`)}
  if(TE.grid){const[g1,g2]=teGridPath(V);if(g1)s.push(`<path d="${g1}" stroke="#18233b" stroke-width="1" fill="none" vector-effect="non-scaling-stroke"/>`);if(g2)s.push(`<path d="${g2}" stroke="#25345a" stroke-width="1" fill="none" vector-effect="non-scaling-stroke"/>`)}
 const B=TE.build&&TE.build.ok?TE.build:null,stale=B&&TE.build.key!==teKey();
 if(B){const o=stale?.35:1;s.push(`<g opacity="${o}"><path d="${B.d}" fill="none" stroke="#9aa6c4" stroke-width="${B.rw}" stroke-linejoin="round" opacity=".55"/><path d="${B.d}" fill="none" stroke="#3b4357" stroke-width="${B.ra}" stroke-linejoin="round" opacity=".95"/><path d="${B.d}" fill="none" stroke="#7d8fb5" stroke-width="1.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`+
  B.xz.map(d=>`<path d="${d}" fill="none" stroke="#4cc38a" stroke-width="4" stroke-linecap="round" opacity=".85" vector-effect="non-scaling-stroke"/>`).join('')+
  B.corners.map(c=>`<text x="${c.x}" y="${c.y}" font-size="${10*k}" fill="#9fb0d6" text-anchor="middle" dominant-baseline="middle" style="pointer-events:none">${c.t}</text>`).join('')+
  `<g transform="translate(${B.start.x} ${B.start.y}) rotate(${B.start.a})" style="pointer-events:none"><path d="M0 ${-12*k}V${12*k}" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M${4*k} 0l${-9*k} ${-6*k}v${12*k}z" fill="#f5b942"/></g><text x="${B.start.x}" y="${B.start.y-16*k}" font-size="${10*k}" fill="#f5b942" text-anchor="middle" style="pointer-events:none">START</text></g>`)}
 if(B)s.push(teRoSvg(B,k));
 if(B&&TE.tool!=='stand')s.push(teStandSvg(B,k));
 if(B&&TE.tool!=='start')s.push(tePitSvg(B,k));
 if(n>=2){const d='M'+A.map(p=>p[0]+' '+p[1]).join('L');
  s.push(`<path d="${d}" fill="none" stroke="#f5b942" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`);
  s.push(`<path d="M${A[n-1][0]} ${A[n-1][1]}L${A[0][0]} ${A[0][1]}" fill="none" stroke="#f5b942" stroke-width="1.2" stroke-dasharray="5 5" opacity=".6" vector-effect="non-scaling-stroke"/>`);
  for(const b of TE.br){s.push(`<path d="${teSub(b.o[0],b.o[1])}" fill="none" stroke="#ff8a3a" stroke-width="5" stroke-linecap="round" opacity=".8" vector-effect="non-scaling-stroke"/><path d="${teSub(b.u[0],b.u[1])}" fill="none" stroke="#4aa3ff" stroke-width="5" stroke-linecap="round" opacity=".8" vector-effect="non-scaling-stroke"/>`)}
  const st=Math.max(1,Math.ceil(n/8));for(let i=Math.floor(st/2);i<n;i+=st){const a=A[i],b=A[(i+1)%n],ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI,mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   s.push(`<path d="M${5*k} 0l${-8*k} ${-4.5*k}v${9*k}z" transform="translate(${mx} ${my}) rotate(${ang})" fill="#f5b942" opacity=".8" style="pointer-events:none"/>`)}}
 for(const c of teCross())s.push(`<g transform="translate(${c.x} ${c.y})" style="pointer-events:none"><circle r="${7*k}" fill="${c.br?'#4cc38a':'#e5604d'}" fill-opacity=".25" stroke="${c.br?'#4cc38a':'#e5604d'}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></g>`);
 s.push(teSvgMk(k),teFtSvg(k));
 if(TE.stroke&&TE.stroke.length>1)s.push(`<path d="M${TE.stroke.map(p=>p[0]+' '+p[1]).join('L')}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" opacity=".9" vector-effect="non-scaling-stroke"/>`);
 if(!TE.stroke)for(let i=0;i<n;i++){const p=A[i],on=i===sel||TE.ms.has(p),first=i===0;
  s.push(`<g><circle cx="${p[0]}" cy="${p[1]}" r="${(on?6.5:first?5.5:3.6)*k}" fill="${on?'#fff':first?'#f5b942':'#0e1526'}" stroke="#f5b942" stroke-width="1.5" vector-effect="non-scaling-stroke" style="pointer-events:none"/><circle data-i="${i}" cx="${p[0]}" cy="${p[1]}" r="${TEC.hit*k}" fill="#000" fill-opacity="0" style="cursor:${TE.tool=='draw'?'crosshair':'pointer'}"/></g>`);
  if(on||first||i===n-1&&n>1&&TE.tool!=='move')s.push(`<text x="${p[0]+9*k}" y="${p[1]-9*k}" font-size="${11*k}" fill="${on?'#fff':'#f5b942'}" style="pointer-events:none">${i+1}${first&&!on?' (처음)':''}</text>`)}
 if(B&&TE.tool==='start')s.push(tePitSvg(B,k));/* 손잡이가 점에 가리지 않게 맨 위에 */
 if(B&&TE.tool==='stand')s.push(teStandSvg(B,k));
  const bx=TE.drag;if(bx&&bx.type==='box'&&bx.moved)s.push(`<rect x="${Math.min(bx.w[0],bx.w2[0])}" y="${Math.min(bx.w[1],bx.w2[1])}" width="${Math.abs(bx.w2[0]-bx.w[0])}" height="${Math.abs(bx.w2[1]-bx.w[1])}" fill="#4aa3ff" fill-opacity=".14" stroke="#4aa3ff" stroke-width="1.2" stroke-dasharray="5 4" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`);
 sv.style.cursor=TE.tool==='select'?'crosshair':'';
 sv.innerHTML=s.join('');teBar()}

/* ---------- 정보 줄 · 툴바 ---------- */
function teBar(){if(!teAlive())return;const A=TE.pts,n=A.length;let a=0;for(let i=0;i<n;i++){const p=A[i],q=A[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}
 const dir=n<3?'':a>=0?'↻ 시계':'↺ 반시계',el=$('#teInfo');
 const hint={feat:'코스 선을 클릭하면 시케인·헤어핀이 추가돼요. 주황 손잡이를 끌면 모양이 바뀌어요.',move:'점을 끌어 옮기고, 빈 곳을 끌면 화면이 이동해요. 선 위를 더블클릭하면 점이 추가돼요. 마우스 휠로 확대/축소.',add:'빈 곳을 클릭해 점을 추가해요. 점 순서대로 한 바퀴 돌고, 마지막 점은 첫 점과 자동으로 이어져요(점선).',draw:'마우스를 누른 채 코스를 한 바퀴 그려 보세요. 놓으면 점 '+TE.nPts+'개로 변환돼요.',bg:'참고 이미지를 끌어서 옮겨요.',corner:'코스 위를 클릭하면 코너가 추가돼요. 주황 표시 점 위를 클릭(또는 우클릭)하거나 오른쪽 패널의 삭제 버튼을 누르면 지워져요. 처음 클릭하면 자동 감지 결과를 가져와서 직접 고치는 모드가 돼요.',start:'코스 위를 클릭하면 그 자리가 시작선이 돼요 (방향키로 미세 이동, Shift=크게). 피트 레인(청록 띠)과 차고(네모)가 시작선을 따라와요.',ro:'코스 바깥 클릭 = 안전지대 추가 · 노란 노드 끌기 = 넓이 조절 · 바깥선 끌기 = 노드 추가 · 우클릭 = 노드 삭제 (목록은 「코스·피트」 탭)',stand:'관중석의 가운데(네모)를 끌면 위치가, 양 끝(동그라미)을 끌면 길이가 바뀌어요. 도로 건너편으로 끌면 반대편에 놓여요. 추가·삭제는 오른쪽 관중석 칸에서 해요.'}[TE.tool];
 if(el)el.innerHTML=`${hint}<br>점 <b>${n}</b>개${dir?' · '+dir:''}${TE.sel>=0&&A[TE.sel]?` · 선택 #${TE.sel+1} (${A[TE.sel][0]}, ${A[TE.sel][1]})`:''} · Ctrl+Z 되돌리기 · Delete 점 삭제 · 방향키 미세 이동 · 키 1~7 도구`;
 const d=$('#teDir');if(d)d.textContent=dir;
 const u=$('#teUndo'),r=$('#teRedo');if(u)u.disabled=!TE.undo.length;if(r)r.disabled=!TE.redo.length}
function teTool(t){if(t==='bg'&&!TE.bg)return;TE.tool=t;TE.stroke=null;['move','add','draw','bg','corner','start','select','stand','ro','feat'].forEach(k=>{const b=$('#teT_'+k);if(b)b.classList.toggle('on',k===t)});const sv=$('#teSv');if(sv)sv.className.baseVal='tesv t-'+t;teDraw()}

/* ---------- 입력(포인터) ---------- */
/* 여러 개 선택: 번호가 아니라 점 배열 참조로 들고 있어, 점 추가·삭제로 번호가 밀려도 어긋나지 않는다 */
const teMsIdx=()=>TE.pts.reduce((r,p,i)=>(TE.ms.has(p)&&r.push(i),r),[]);
function teMsDel(){const I=teMsIdx();if(!I.length)return;tePush();for(let j=I.length-1;j>=0;j--){const k=I[j];TE.pts.splice(k,1);teBrShift(k,-1);teMkShift(k,-1)}TE.ms.clear();TE.sel=-1;teAfter(true)}
function teMsShift(dx,dy){const I=teMsIdx();if(!I.length)return;tePush();for(const i of I){const p=TE.pts[i];p[0]=teR(p[0]+dx);p[1]=teR(p[1]+dy)}teAfter(false)}
function teNear(w){/* 가장 가까운 선분(화면 TEC.seg px 안) → {i, p} */const A=TE.pts,n=A.length;if(n<3)return null;const lim=TEC.seg*TE.vb.k;let best=null;
 for(let i=0;i<n;i++){const a=A[i],b=A[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy;if(!l2)continue;let t=((w[0]-a[0])*dx+(w[1]-a[1])*dy)/l2;t=Math.max(0,Math.min(1,t));
  const px=a[0]+t*dx,py=a[1]+t*dy,d=Math.hypot(w[0]-px,w[1]-py);if(d<=lim&&(!best||d<best.d))best={i,p:[teR(px),teR(py)],d,t}}
 return best&&best.t>.02&&best.t<.98?best:null}
function teDown(e){if(!teAlive())return;const sv=e.currentTarget;teVB();
 if(e.button===2)return;sv.setPointerCapture(e.pointerId);
 const hit=e.target&&e.target.getAttribute&&e.target.getAttribute('data-i'),w=teW(e);
 if(e.button===1){TE.drag={type:'pan',sx:e.clientX,sy:e.clientY,cx:TE.view.cx,cy:TE.view.cy,k:TE.vb.k};e.preventDefault();return}
  if(TE.tool==='paint'){const B=TE.brush;tePush();if(B.t==='e'){TE.drag={type:'erase'};teErase(w)}else{TE.m.paint.push([B.t,teR(B.R/teScale()),teR(w[0]),teR(w[1])]);TE.drag={type:'paint'}}teDraw();return}
  if(TE.tool==='feat'){teFtDown(e,w);return}
  if(TE.tool==='draw'){TE.stroke=[teSn(w)];TE.drag={type:'stroke'};teDraw();return}
 if(TE.tool==='bg'&&TE.bg){TE.drag={type:'bg',w,cx:TE.bg.cx,cy:TE.bg.cy};return}
 const pk=TE.tool==='start'&&e.target&&e.target.getAttribute&&e.target.getAttribute('data-p');
 if(pk&&TE.build&&TE.build.ok){const s0=teNearS(w,null),P=tePitPos();TE.drag={type:'pit',key:pk,prev:s0,d:{in:P.a,out:P.z,box:P.c,la:P.la,lz:P.lz}[pk]-s0,sx:e.clientX,sy:e.clientY,moved:false,pre:teSS()};return}
 const sk=TE.tool==='stand'&&e.target.getAttribute('data-s');
  if(sk&&TE.build&&TE.build.ok){const i=+e.target.getAttribute('data-n'),q=teStands()[i];TE.stSel=i;const s0=teNearS(w,null,standMid(q)*q.side);
   TE.drag={type:'stand',key:sk,i,prev:s0,d:sWrap(q.at-s0,TE.build.pit.TL),fix:sk==='a'?q.at+q.len/2:q.at-q.len/2,sx:e.clientX,sy:e.clientY,moved:false,pre:teSS()};teSpRender();return}
  if(TE.tool==='corner'||TE.tool==='start'||TE.tool==='stand'){TE.drag={type:'click',sx:e.clientX,sy:e.clientY,cx:TE.view.cx,cy:TE.view.cy,k:TE.vb.k,moved:false,w};return}
 if(hit!=null&&hit!==''){const i=+hit,p=TE.pts[i];
  if(e.shiftKey){/* Shift+클릭: 선택에 넣기/빼기 */if(!TE.ms.size&&TE.sel>=0&&TE.pts[TE.sel])TE.ms.add(TE.pts[TE.sel]);TE.ms.has(p)?TE.ms.delete(p):TE.ms.add(p);TE.sel=-1;teDraw();return}
  if(TE.ms.has(p)){/* 선택한 점 하나를 끌면 모두 이동 */TE.drag={type:'group',i,w,I:teMsIdx(),base:teClone(TE.pts),sx:e.clientX,sy:e.clientY,moved:false,pre:teSS()};return}
  TE.ms.clear();TE.sel=i;TE.drag={type:'pt',i,sx:e.clientX,sy:e.clientY,moved:false,pre:teSS()};teDraw();return}
 if(TE.tool==='select'||e.shiftKey){TE.drag={type:'box',w,w2:w,sx:e.clientX,sy:e.clientY,moved:false,add:e.shiftKey};return}
 TE.drag={type:'click',sx:e.clientX,sy:e.clientY,cx:TE.view.cx,cy:TE.view.cy,k:TE.vb.k,moved:false,w}}
function teMove(e){const d=TE&&TE.drag;if(!teAlive())return;if(!d){if(TE)teCorHover(e);return}
 if(d.type==='ft')return;
  if(d.type==='paint'){const w=teW(e),s=TE.m.paint[TE.m.paint.length-1];if(Math.hypot(w[0]-s[s.length-2],w[1]-s[s.length-1])>s[1]*.35){s.push(teR(w[0]),teR(w[1]));teDraw()}return}
  if(d.type==='erase'){teErase(teW(e));teDraw();return}
  if(d.type==='pt'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<3)return;
  if(!d.moved){d.moved=true;TE.undo.push(d.pre);if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[]}
  TE.pts[d.i]=teSn(teW(e));teTouch();teDrawSoon();teRefresh();return}
 if(d.type==='group'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<3)return;
  if(!d.moved){d.moved=true;TE.undo.push(d.pre);if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[]}
  /* 잡은 점 기준으로 이동량을 구해(스냅 적용) 선택한 점 전체에 똑같이 더한다 — 모양 유지 */
  const w=teW(e),a=d.base[d.i],t=teSn([a[0]+w[0]-d.w[0],a[1]+w[1]-d.w[1]]),dx=t[0]-a[0],dy=t[1]-a[1];
  for(const i of d.I){const p=TE.pts[i],b=d.base[i];p[0]=teR(b[0]+dx);p[1]=teR(b[1]+dy)}teTouch();teDrawSoon();teRefresh();return}
 if(d.type==='box'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<TEC.mv)return;d.moved=true;d.w2=teW(e);teDraw();return}
 if(d.type==='pit'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<3)return;
  if(!d.moved){d.moved=true;TE.undo.push(d.pre);if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[]}
  d.prev=teNearS(teW(e),d.prev);tePitMove(d.key,d.prev+d.d);teTouch();teDrawSoon();teRefresh();return}
 if(d.type==='stand'){if(!d.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<3)return;
   if(!d.moved){d.moved=true;TE.undo.push(d.pre);if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[]}
   teStandDrag(d,teW(e));teTouch();teDraw();return}
  if(d.type==='stroke'){const w=teSn(teW(e)),l=TE.stroke[TE.stroke.length-1];if(Math.hypot(w[0]-l[0],w[1]-l[1])>TEC.mv*TE.vb.k){TE.stroke.push(w);teDraw()}return}
 if(d.type==='bg'){const w=teW(e);TE.bg.cx=d.cx+(w[0]-d.w[0]);TE.bg.cy=d.cy+(w[1]-d.w[1]);teDraw();return}
 if(d.type==='pan'||d.type==='click'){const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(d.type==='click'&&!d.moved){if(Math.hypot(dx,dy)<TEC.mv)return;d.moved=true}
  TE.view={cx:d.cx-dx*d.k,cy:d.cy-dy*d.k,hw:TE.view.hw};teDraw()}}
function teUp(e){const d=TE&&TE.drag;if(!d)return;TE.drag=null;try{e.currentTarget.releasePointerCapture(e.pointerId)}catch(x){}
  if(d.type==='ft'){const w=teW(e);if(Math.hypot(w[0]-d.w[0],w[1]-d.w[1])>TEC.mv*TE.vb.k)teFtUp(d,w);else teDraw();return}
  if(d.type==='paint'||d.type==='erase'){teTouch();teAfter(false);return}
  if(d.type==='stroke'){teStrokeDone();return}
 if(d.type==='pt'){if(d.moved)teAfter(false);return}
 if(d.type==='group'){if(d.moved)teAfter(false);return}
 if(d.type==='pit'||d.type==='stand'){if(d.moved)teAfter(false);return}
 if(d.type==='box'){
  if(d.moved){const x0=Math.min(d.w[0],d.w2[0]),x1=Math.max(d.w[0],d.w2[0]),y0=Math.min(d.w[1],d.w2[1]),y1=Math.max(d.w[1],d.w2[1]);
   if(!d.add)TE.ms.clear();else if(!TE.ms.size&&TE.sel>=0&&TE.pts[TE.sel])TE.ms.add(TE.pts[TE.sel]);
   for(const p of TE.pts)if(p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1)TE.ms.add(p);TE.sel=-1}
  else if(!d.add){TE.ms.clear();TE.sel=-1}
  teDraw();return}
 if(d.type==='click'&&!d.moved&&teAlive()){
  if(TE.tool==='corner'){teCornerClick(d.w);return}if(TE.tool==='start'){teStartClick(d.w);return}
  if(TE.tool==='add'){teAddAt(d.w);return}
  /* 더블클릭(이동 도구): 선 위면 점 추가. 클릭마다 화면을 다시 그려서 브라우저 dblclick 이벤트가 오지 않으므로 직접 판정 */
  const now=performance.now(),L=TE.lastClick;
  if(TE.tool==='move'&&L&&now-L.t<TEC.dbl&&Math.hypot(e.clientX-L.x,e.clientY-L.y)<6){TE.lastClick=null;const nr=teNear(d.w);if(nr)teIns(nr.i+1,nr.p);return}
  TE.lastClick={t:now,x:e.clientX,y:e.clientY};TE.sel=-1;TE.ms.clear();teDraw()}}
function teCtx(e){e.preventDefault();if(!teAlive())return;const cm=e.target.getAttribute&&e.target.getAttribute('data-c');if(cm!=null&&cm!==''){teCornerDel(+cm);return}const h=e.target.getAttribute&&e.target.getAttribute('data-i');if(h!=null&&h!=='')teDel(+h)}
function teAddAt(w){const nr=teNear(w);if(nr){teIns(nr.i+1,nr.p);return}
 const p=teSn(w);teIns(TE.sel>=0&&TE.sel<TE.pts.length?TE.sel+1:TE.pts.length,p)}
function teKeyDown(e){if(!teAlive())return;const t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))return;
 const c=e.ctrlKey||e.metaKey,k=e.key;
 if(c&&(k==='z'||k==='Z')){e.preventDefault();e.shiftKey?teRedo():teUndo();return}
 if(c&&(k==='y'||k==='Y')){e.preventDefault();teRedo();return}
 if(k==='Delete'||k==='Backspace'){if(teMsIdx().length){e.preventDefault();teMsDel();return}if(TE.sel>=0){e.preventDefault();teDel(TE.sel)}return}
 if(k==='Escape'){TE.stroke=null;TE.drag=null;TE.sel=-1;TE.ms.clear();teDraw();return}
 if(c&&(k==='a'||k==='A')){e.preventDefault();TE.ms=new Set(TE.pts);TE.sel=-1;if(TE.tool!=='select')teTool('select');else teDraw();return}
  if(k>='1'&&k<='7'){teTool(['move','add','draw','bg','corner','start','select','stand'][+k-1]);return}
 if(TE.tool==='start'&&TE.st!=null&&k.startsWith('Arrow')){e.preventDefault();const d=(e.shiftKey?1:.2)*(k==='ArrowRight'||k==='ArrowDown'?1:k==='ArrowLeft'||k==='ArrowUp'?-1:0);tePush();TE.st=TE.st+d;teAfter(false);return}
 if(k.startsWith('Arrow')&&teMsIdx().length){e.preventDefault();const s=e.shiftKey?10:1;teMsShift(k==='ArrowRight'?s:k==='ArrowLeft'?-s:0,k==='ArrowDown'?s:k==='ArrowUp'?-s:0);return}
  if(k.startsWith('Arrow')&&TE.sel>=0&&TE.pts[TE.sel]){e.preventDefault();const s=e.shiftKey?10:1,p=TE.pts[TE.sel];tePush();
  TE.pts[TE.sel]=[teR(p[0]+(k==='ArrowRight'?s:k==='ArrowLeft'?-s:0)),teR(p[1]+(k==='ArrowDown'?s:k==='ArrowUp'?-s:0))];teAfter(false)}}

/* ---------- 편집 연산 (모두 되돌리기 가능) ---------- */
const teSS=()=>({ft:TE.features?JSON.parse(JSON.stringify(TE.features)):null,venue:TE.venue?JSON.parse(JSON.stringify(TE.venue)):null,paint:TE.m.paint.map(s=>s.slice()),pts:teClone(TE.pts),br:TE.br.map(b=>({o:b.o.slice(),u:b.u.slice()})),cr:TE.cr?TE.cr.slice():null,st:TE.st,pit:TE.pit?{...TE.pit}:null,stands:TE.stands?teClone2(TE.stands):null,runoff:TE.runoff?teClone2(TE.runoff):null});
function tePush(){TE.undo.push(teSS());if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[]}
function teRestore(s){TE.features=s.ft?JSON.parse(JSON.stringify(s.ft)):null;TE.fsel=-1;setTimeout(teFtPanel);TE.venue=s.venue?JSON.parse(JSON.stringify(s.venue)):null;TE.vsel=-1;TE.m.paint=s.paint.map(a=>a.slice());TE.pts=teClone(s.pts);TE.br=s.br.map(b=>({o:b.o.slice(),u:b.u.slice()}));TE.cr=s.cr?s.cr.slice():null;TE.st=s.st==null?null:s.st;TE.pit=s.pit?{...s.pit}:null;TE.stands=s.stands?teClone2(s.stands):null;TE.runoff=s.runoff?teClone2(s.runoff):null;if(TE.cr)teCorSync();if(TE.sel>=TE.pts.length)TE.sel=TE.pts.length-1}
function teUndo(){if(!TE.undo.length)return;TE.redo.push(teSS());teRestore(TE.undo.pop());teAfter(true)}
function teRedo(){if(!TE.redo.length)return;TE.undo.push(teSS());teRestore(TE.redo.pop());teAfter(true)}
/* 마우스 이동은 프레임보다 자주 오므로 그림은 프레임당 한 번만 다시 그린다 */
let _teRaf=0;function teDrawSoon(){if(_teRaf)return;_teRaf=requestAnimationFrame(()=>{_teRaf=0;teDraw()})}
function teTouch(){TE.ver++;TE.dirty=true;TE.saved=''}
function teAfter(struct){teTouch();teDraw();teRefresh();if(struct)teBrRender();const o=$('#teOk');if(o)o.textContent=''}
function teBrShift(k,d){TE.br=TE.br.map(b=>{const f=i=>d>0?(i>=k?i+1:i):(i>k?i-1:i);return{o:b.o.map(f),u:b.u.map(f)}}).filter(b=>b.o[0]<b.o[1]&&b.u[0]<b.u[1])}
function teIns(k,p){if(TE.pts.length>=TRK_LIM.pts[1]){alert(`점은 최대 ${TRK_LIM.pts[1]}개까지예요`);return}tePush();TE.pts.splice(k,0,p);teBrShift(k,1);teMkShift(k,1);TE.sel=k;teAfter(true)}
function teDel(k){if(k<0||k>=TE.pts.length)return;tePush();TE.pts.splice(k,1);teBrShift(k,-1);teMkShift(k,-1);TE.sel=Math.min(k,TE.pts.length-1);if(!TE.pts.length)TE.sel=-1;teAfter(true)}
function teRev(){if(TE.pts.length<3)return;tePush();const n=TE.pts.length;TE.pts.reverse();TE.br=TE.br.map(b=>({o:[n-1-b.o[1],n-1-b.o[0]],u:[n-1-b.u[1],n-1-b.u[0]]}));{const rv=v=>((n-1-v)%n+n)%n;if(TE.cr)TE.cr=TE.cr.map(rv);if(TE.st!=null)TE.st=rv(TE.st)}TE.sel=TE.sel>=0?n-1-TE.sel:-1;teAfter(true)}
function teBox(){const xs=TE.pts.map(p=>p[0]),ys=TE.pts.map(p=>p[1]);return{x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}}
function teFlip(a){if(TE.pts.length<2)return;tePush();const b=teBox();TE.pts=TE.pts.map(p=>a==='x'?[teR(b.x0+b.x1-p[0]),p[1]]:[p[0],teR(b.y0+b.y1-p[1])]);teAfter(false)}
function teRot(){if(TE.pts.length<2)return;tePush();const b=teBox(),cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;TE.pts=TE.pts.map(p=>[teR(cx-(p[1]-cy)),teR(cy+(p[0]-cx))]);teFit();teAfter(false)}
function teSmoothArr(P){const n=P.length;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n];return[(a[0]+2*p[0]+b[0])/4,(a[1]+2*p[1]+b[1])/4]})}
function teSmoothBtn(){if(TE.pts.length<3)return;tePush();TE.pts=teSmoothArr(TE.pts).map(p=>[teR(p[0]),teR(p[1])]);teAfter(false)}
function teResampleArr(P,N){const n=P.length,L=[0];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];L.push(L[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const T=L[n];if(!(T>0))return P.slice();
 const out=[];let j=0;for(let k=0;k<N;k++){const s=k*T/N;while(j<n-1&&L[j+1]<s)j++;const a=P[j],b=P[(j+1)%n],f=(s-L[j])/((L[j+1]-L[j])||1);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}return out}
function teResample(){const n=TE.pts.length;if(n<3){alert('점이 3개 이상 있어야 해요');return}const N=TE.nPts;tePush();{const f=N/n;if(TE.cr)TE.cr=TE.cr.map(v=>v*f);if(TE.st!=null)TE.st=TE.st*f}
 TE.pts=teResampleArr(TE.pts,N).map(p=>[teR(p[0]),teR(p[1])]);TE.br=TE.br.map(b=>({o:b.o.map(i=>Math.round(i*N/n)),u:b.u.map(i=>Math.round(i*N/n))})).filter(b=>b.o[0]<b.o[1]&&b.u[0]<b.u[1]);TE.sel=-1;teAfter(true)}
function teClear(){if(!TE.pts.length)return;tePush();TE.pts=[];TE.br=[];TE.cr=null;TE.st=null;TE.pit=null;TE.stands=null;TE.runoff=null;TE.sel=-1;teAfter(true)}
function teStrokeDone(){const S=TE.stroke;TE.stroke=null;if(!S||S.length<8){teDraw();return}
 tePush();let P=teResampleArr(S,TE.nPts);for(let i=0;i<TEC.pass;i++)P=teSmoothArr(P);
 TE.pts=P.map(p=>[teR(p[0]),teR(p[1])]);TE.br=[];TE.cr=null;TE.st=null;TE.pit=null;TE.stands=null;TE.runoff=null;TE.sel=-1;teTool('move');teAfter(true)}

/* ---------- 참고 이미지 ---------- */
function teBgPick(){let f=document.getElementById('tebgf');if(!f){f=document.createElement('input');f.type='file';f.id='tebgf';f.accept='image/png,image/jpeg,image/webp,image/gif';f.style.display='none';document.body.appendChild(f)}
 f.value='';f.onchange=()=>{const fl=f.files&&f.files[0];if(fl)teBgLoad(fl)};f.click()}
function teBgLoad(fl){if(!/^image\//.test(fl.type)){alert('이미지 파일이 아니에요');return}if(fl.size>TEC.bgMax){alert('이미지가 너무 커요 (8MB 이하)');return}
 const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{teVB();const V=TE.vb,w0=V.w*.8;TE.bg={url:rd.result,iw:im.naturalWidth||1,ih:im.naturalHeight||1,cx:TE.view.cx,cy:TE.view.cy,w0,k:1,op:.5};teBgCtl();const b=$('#teT_bg');if(b)b.disabled=false;teDraw()};im.onerror=()=>alert('이미지를 읽을 수 없어요');im.src=rd.result};rd.onerror=()=>alert('파일을 읽을 수 없어요');rd.readAsDataURL(fl)}
function teBgCtl(){const el=$('#teBgCtl');if(!el)return;const b=TE.bg;
 el.innerHTML=b?`<label class="mut">투명도 <input type="range" min="0.05" max="1" step="0.05" value="${b.op}" oninput="TE.bg.op=+this.value;teDraw()" style="width:90px;vertical-align:middle"></label> <label class="mut">크기 <input type="range" min="0.2" max="4" step="0.02" value="${b.k}" oninput="TE.bg.k=+this.value;teDraw()" style="width:110px;vertical-align:middle"></label> <button onclick="teBgDel()">제거</button>`:'<span class="mut">불러온 이미지 없음</span>'}
function teBgDel(){TE.bg=null;if(TE.tool==='bg')TE.tool='move';teMount(false)}

/* ---------- 폼 ---------- */
/* 점 좌표 1 = 게임 화면 몇 칸인지 (칠하기 굵기 환산) */
function teScale(){const A=TE.pts,L=A.reduce((s,p,i)=>{const q=A[(i+1)%A.length];return s+Math.hypot(p[0]-q[0],p[1]-q[1])},0);return L?3600*GS/L:1}
function teErase(w){TE.m.paint=TE.m.paint.filter(s=>{for(let i=2;i<s.length;i+=2)if(Math.hypot(s[i]-w[0],s[i+1]-w[1])<s[1])return false;return true})}
function teBrush(t){TE.brush={R:90,...TE.brush,t};if(t)teTool('paint');else teTool('move')}
function teBrushSize(v){TE.brush={t:'w',...TE.brush,R:+v}}
function tePaintBar(){const b=(t,n)=>`<button type="button" style="padding:4px 8px;border-radius:6px;cursor:pointer" onclick="teBrush('${t}');this.parentNode.querySelectorAll('button').forEach(e=>e.style.outline='');${t?"this.style.outline='2px solid #f5d142'":''}">${n}</button>`;
 return`<div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center">${b('w','💧 물')}${b('m','⛰️ 산')}${b('f','🌲 숲')}${b('e','🧽 지우기')}${b('','끄기')} 굵기 <input type="range" min="30" max="260" value="90" oninput="teBrushSize(this.value)"></div>`}
function teBiomePick(cur){const L=[{id:'',n:'자동',ic:'✨',d:'시가지는 도심, 그 외는 초원'},...BIOMES];
 return`<div style="display:flex;flex-wrap:wrap;gap:4px">${L.map(b=>`<button type="button" class="teBio" title="${b.d}" style="padding:4px 8px;border-radius:6px;cursor:pointer;border:2px solid ${(cur||'')===b.id?'#f5d142':'transparent'};${b.sw?`background:${biomeSwatch(b)};color:#fff;text-shadow:0 1px 3px #000`:''}" onclick="teIn('biome','${b.id}');this.parentNode.querySelectorAll('.teBio').forEach(e=>e.style.borderColor='transparent');this.style.borderColor='#f5d142'">${b.ic} ${b.n}</button>`).join('')}</div>`}
function teIn(k,v,sync){const m=TE.m;if(k==='street')m.street=!!v;else m[k]=v;
 if(k==='name'&&TE.idAuto){const s=teSlug(v);m.id=s.length>=2?s:'my-track';const e=$('#teId');if(e)e.value=m.id}
 if(k==='id'){TE.idAuto=false}
 if(sync){const e=document.getElementById(sync);if(e)e.value=v}
 TE.dirty=true;TE.saved='';
 teRefresh();if(k==='km'||k==='laps')teDistShow()}
function teDistShow(){const e=$('#teDist');if(!e)return;const km=+TE.m.km,l=+TE.m.laps;e.textContent=km>0&&l>0?`= ${(km*l).toFixed(1)}km`:''}
function teClim(a,s,r){Object.assign(TE.m,{air:a,sun:s,rain:r});for(const[i,v]of[['teAir',a],['teSun',s],['teRain',r]]){const e=document.getElementById(i);if(e)e.value=v}TE.dirty=true;teRefresh()}
function teAutoLaps(){const km=+TE.m.km;if(!(km>0))return;const l=Math.max(TEC.laps[0],Math.min(TEC.laps[1],Math.round(TEC.laps[2]/km)));TE.m.laps=l;$('#teLaps').value=l;TE.dirty=true;teDistShow();teRefresh()}
function teAutoCor(){if(!(TE.build&&TE.build.ok)){alert('코스가 아직 만들어지지 않았어요 — 점을 먼저 배치해 주세요');return}TE.m.corners=Math.min(TRK_LIM.corners[1],TE.build.cn);$('#teCor').value=TE.m.corners;TE.dirty=true;teRefresh()}

/* ---------- 다리 ---------- */
const teBrR=()=>{const n=TE.pts.length||1;return TE.br.map(b=>({over:b.o.map(i=>Math.round(i/n*1000)/1000),under:b.u.map(i=>Math.round(i/n*1000)/1000)}))};
const teBrOk=a=>a.every(b=>[b.over,b.under].every(r=>r[0]>=0&&r[1]<=1&&r[0]<r[1]));
function teBrRender(){const el=$('#teBr');if(!el)return;const n=TE.pts.length,cr=teCross(),free=cr.filter(c=>!c.br);
 const num=(k,w,j,v)=>`<input type="number" min="1" max="${n}" value="${v+1}" onchange="teBrSet(${k},'${w}',${j},this.value)" style="width:58px">`;
 el.innerHTML=`<p class="mut" style="margin:0 0 6px;font-size:12px">코스가 스스로 교차하는 곳(캔버스의 빨간 원)은 다리를 지정하지 않으면 게임이 도로를 서로 밀어내 모양이 바뀌어요. 아래 버튼으로 다리를 만들면 위 도로(주황)가 아래 도로(파랑) 위를 지나가요.</p>`+
 (free.length?free.slice(0,6).map((c,i)=>`<div class="tebr"><span class="er">교차 ${i+1}: 점 ${c.i+1} ↔ ${c.j+1}</span><button onclick="teBrAuto(${c.i},${c.j})">다리 만들기</button></div>`).join('')+(free.length>6?`<div class="mut" style="font-size:12px">… 외 ${free.length-6}곳</div>`:''):'<div class="mut" style="font-size:12px">다리가 필요한 교차가 없어요.</div>')+
 (TE.br.length?TE.br.map((b,k)=>`<div class="tebr"><b style="color:#ff8a3a">위</b> ${num(k,'o',0,b.o[0])}~${num(k,'o',1,b.o[1])} <b style="color:#4aa3ff">아래</b> ${num(k,'u',0,b.u[0])}~${num(k,'u',1,b.u[1])} <button class="danger" onclick="teBrDel(${k})" title="다리 삭제">✕</button></div>`).join('')+'<div class="mut" style="font-size:12px">숫자는 점 번호예요. 최대 4개.</div>':'')}
function teBrAuto(i,j){if(TE.br.length>=4){alert('다리는 최대 4개까지예요');return}const n=TE.pts.length,h=Math.max(2,Math.ceil(n*TEC.bw)),c=v=>Math.max(0,Math.min(n-1,v));
 tePush();TE.br.push({o:[c(j-h),c(j+h)],u:[c(i-h),c(i+h)]});teAfter(true)}
function teBrSet(k,w,j,v){const n=TE.pts.length,x=Math.max(0,Math.min(n-1,Math.round(+v)-1));if(!isFinite(x))return;tePush();TE.br[k][w][j]=x;teAfter(true)}
function teBrDel(k){tePush();TE.br.splice(k,1);teAfter(true)}

/* ---------- 검사 ---------- */
function teRaw(){const m=TE.m,N=v=>(v===''||v==null)?NaN:Number(v),A=TE.pts;let a=0;for(let i=0;i<A.length;i++){const p=A[i],q=A[(i+1)%A.length];a+=p[0]*q[1]-q[0]*p[1]}
 const r={id:String(m.id).trim(),name:m.name,km:N(m.km),laps:N(m.laps),corners:N(m.corners),dir:a>=0?1:-1,street:!!m.street,...((m.night||nightId(String(m.id).trim()))?{night:!!m.night}:{}),...(m.biome?{biome:m.biome}:{}),...(m.roStyle?{roStyle:m.roStyle}:{}),...(m.colors?{colors:m.colors}:{}),...(m.paint.length?{paint:m.paint}:{}),abrasion:N(m.ab),sharp:N(m.sh),climate:{air:N(m.air),sun:N(m.sun),rain:N(m.rain)},points:teClone(A)};
 const au=String(m.author||'').trim();if(au)r.author=au;if(TE.br.length)r.bridges=teBrR();{const n=A.length||1,fr=v=>Math.round((((v%n)+n)%n)/n*1e4)/1e4%1;if(TE.st!=null)r.start=fr(TE.st);if(TE.cr)r.cornerAt=[...new Set(TE.cr.map(fr))].sort((a,b)=>a-b)}if(TE.pit)r.pit={...TE.pit};if(TE.stands)r.stands=teClone2(TE.stands);if(TE.runoff?.length)r.runoff=teClone2(TE.runoff);if(TE.venue)r.venue=JSON.parse(JSON.stringify(TE.venue));if(teFeat())r.features=teFeat();return r}
const teFeat=()=>teFtBuild();
function teLock(){if(TE.mode!=='edit'||!G)return'';if(G.race<RACES&&G.cal[G.race%RACES]===TE.id&&G.wk&&G.wk.race===G.race)return`이번 경기(R${G.race+1}) 주말 준비가 이미 시작돼서 이 트랙은 지금 저장할 수 없어요 — 날씨·랩 수가 이미 정해졌어요. 경기가 끝난 뒤에 고쳐 주세요`;return''}
function teCheck(){const raw=teRaw(),x=trkNorm(raw),er=x.errors.slice(),wr=x.warns.slice(),nm=String(raw.name||'').trim().replace(/\s+/g,' ').toLowerCase();
 if(nm){const o=CIRC.find(t=>t.n.toLowerCase()===nm&&t.id!==(TE.mode==='edit'?TE.id:null));if(o)er.push(`name: 다른 트랙(${o.id})과 이름이 같아요 — 이름이 같으면 목록에서 구분이 안 돼요`)}
 if(TE.mode==='new'&&typeof raw.id==='string'&&CIRC.some(t=>t.id===raw.id))er.push('id: 이미 있는 트랙의 id예요 — 다른 id를 써 주세요');
 const lk=teLock();if(lk)er.push(lk);
 if(TE.features&&(teFeat()||[]).length<TE.features.length)wr.push('점을 바꿔서 시케인·헤어핀 전용 구간이 해제돼요 (되돌리기로 점을 원래대로 하면 유지)');
 if(TE.mode==='edit'&&TE.orig&&G&&G.db&&G.db.trk&&G.db.trk[TE.id]&&x.t&&(JSON.stringify(x.t.points)!==JSON.stringify(TE.orig.points)||x.t.km!==TE.orig.km||x.t.laps!==TE.orig.laps))wr.push('이 서킷에는 이미 기록(베스트 랩 등)이 있어요 — 코스 모양·길이·랩 수를 바꾸면 예전 기록과 비교가 맞지 않을 수 있어요');
 if(TE.mode==='edit'&&G&&G.cal.includes(TE.id)&&!lk)wr.push('이번 시즌 일정에 들어 있는 트랙이에요 — 저장하면 아직 치르지 않은 경기부터 바뀐 코스로 진행돼요');
 const cr=teCross().filter(c=>!c.br).length;if(cr&&!TE.br.length&&!x.warns.some(w=>/교차/.test(w)))wr.push(`코스가 스스로 교차해요 (${cr}곳) — 다리를 지정하지 않으면 도로가 서로 밀려나 모양이 바뀌어요`);
 else if(cr&&TE.br.length)wr.push(`다리가 지정되지 않은 교차가 ${cr}곳 있어요`);
 return{raw,x,errors:er,warns:wr,t:er.length?null:x.t}}
function teBuild(t,pts){const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR];let o;
 try{CIRC=[trackToLegacy(t)];buildTrack(0);
  const fin=TR.length>=100&&TR.every(p=>isFinite(p[0])&&isFinite(p[1]))&&isFinite(TL)&&TL>0&&KN.every(isFinite)&&XZONE.length>0&&XZONE.every(z=>isFinite(z.a)&&isFinite(z.b));
  if(!fin)o={ok:false,err:'코스를 계산하지 못했어요 — 점 배치를 확인해 주세요'};
  else{const N=TR.length,sc=TNF||1,mp=(x,y)=>[Math.round(x/sc*10)/10,Math.round(y/sc*10)/10],P=TR.map(p=>mp(p[0],p[1])),
   ix=s=>(((s+S0)%TL)+TL)%TL/TL*N,
   path=(a,b)=>{let i0=Math.floor(ix(a)),i1=Math.ceil(ix(b));if(i1<i0)i1+=N;let d='';for(let i=i0;i<=i1;i++){const p=P[i%N];d+=(d?'L':'M')+p[0]+' '+p[1]}return d},
   iS=Math.round(ix(0))%N,a=P[iS],b=P[(iS+4)%N];
   o={ok:true,d:'M'+P.filter((_,i)=>i%2===0).map(p=>p[0]+' '+p[1]).join('L')+'Z',xz:XZONE.map(z=>path(z.a,z.b)),start:{x:a[0],y:a[1],a:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI},
    corners:CORN.map(c=>{const q=mp(c.x,c.y);return{t:c.t,x:q[0],y:q[1],f:c.f}}),cn:CORN.length,P,rw:76/sc,ra:71/sc,/* 실제 도로 폭(연석 포함 76 · 아스팔트 71, render.js bake)을 점 좌표 단위로 */fm:TW.f.slice(),sf:TW.f[iS],pit:tePit(sc),xn:XZONE.length,w:TW.w,geo:TW.geo,ab:TW.ab}}}
 catch(e){o={ok:false,err:'코스를 만드는 중 오류가 났어요: '+e.message}}
 finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR]=keep}
 return o}
function teKey(){return TE.ver+'|'+TE.m.ab+'|'+TE.m.sh}
function teBuildNow(){if(!TE)return;const key=teKey(),c=teCheck();
 if(!c.x.pv){TE.build={key,ok:false,err:`코스 점이 아직 부족해요 (${TRK_LIM.pts[0]}개 이상 필요)`};return}
 let ab=Number(TE.m.ab);ab=isFinite(ab)?Math.max(TRK_LIM.abrasion[0],Math.min(TRK_LIM.abrasion[1],ab)):1;let sh=Number(TE.m.sh);sh=isFinite(sh)?Math.max(0,Math.min(1,sh)):0;const br=teBrR();
 const ft=teFeat();const bt={...(ft?{features:ft}:{}),id:'te-preview',name:'preview',km:1,laps:1,corners:0,dir:1,street:false,night:!!TE.m.night,abrasion:ab,sharp:sh,climate:null,author:TE.orig&&TE.orig.author==='base'?'base':'custom',bridges:teBrOk(br)?br:[],points:c.x.pv,...(c.raw.start!=null?{start:c.raw.start}:{}),...(c.raw.cornerAt?{cornerAt:c.raw.cornerAt}:{}),...(c.raw.pit?{pit:c.raw.pit}:{})};
 TE.build=Object.assign({key},teBuild(bt,c.x.pv))}
function teRefresh(){clearTimeout(_teT1);clearTimeout(_teT2);_teT1=setTimeout(teMsgRender,TEC.val);
 _teT2=setTimeout(()=>{if(!teAlive())return;teBuildNow();teDraw();teBrRender();teMsgRender()},TEC.build)}
function teMsgRender(){if(!teAlive())return;const el=$('#teMsg'),sb=$('#teSave');if(!el)return;const c=teCheck(),B=TE.build,fresh=B&&B.key===teKey();teDistShow();
 let st='';if(!fresh)st='<li class="mut">코스 확인 중…</li>';else if(B.ok)st=`<li class="ok">코스 생성 확인됨 — 게임이 찾은 코너 ${B.cn}개 · 주요 직선(X-모드) ${B.xn}곳 · 타이어 마모 ×${B.w.toFixed(2)} <span class="mut">(형상 ×${B.geo.toFixed(2)} · 노면 ×${B.ab})</span></li>`;else st=`<li class="er">${E(B.err)}</li>`;
 const pi=fresh&&B.ok&&B.pit?tePitInfo(B.pit):null;if(pi&&pi.K>.3)c.warns.push(`피트 구역(약 ${Math.round(pi.frac*(+TE.m.km||0)*1000)}m)에 코너가 있어요 — 피트 레인이 코너와 겹쳐 보여요. '🏁 시작선·피트' 도구로 시작선이나 입구·출구를 직선 쪽으로 옮겨 보세요`);
 const cn=+TE.m.corners;if(fresh&&B.ok&&isFinite(cn)&&!TE.cr&&Math.abs(cn-B.cn)>=4)c.warns.push(`코너 수(${cn})와 코스에서 찾은 코너(${B.cn}개)가 많이 달라요 — 표시용 숫자지만 '자동' 버튼으로 맞출 수 있어요`);
 el.innerHTML=`<ul class="atmsg temsg">${c.errors.map(m=>`<li class="er">${E(m)}</li>`).join('')}${c.warns.map(m=>`<li class="wr">${E(m)}</li>`).join('')}${st}</ul>`;
 if(sb)sb.disabled=!!c.errors.length||!fresh||!B.ok;teSpRender()}

/* ---------- 저장 · 내보내기 ---------- */
async function teSave(){if(!teAlive())return;teBuildNow();const c=teCheck();
 if(c.errors.length){alert('오류가 있어서 저장할 수 없어요:\n· '+c.errors.join('\n· '));teMsgRender();return}
 if(!TE.build.ok){alert(TE.build.err);return}
 const t=c.t,add=TE.mode==='new';
 const file=trkBase(t);/* 폴더 트랙이면 파일에 저장 */
 if(file&&TE.orig&&TE.orig.author==='base')t.author='base';
 try{if(file){if(!TD.dir)throw new Error('트랙 폴더를 다시 연결해 주세요');await tdSave(t)}else trkApply([t])}catch(e){alert(e.message);return}
 EV.emit('track:edit',{id:t.id,mode:TE.mode,points:t.points.length});
 TE.mode='edit';TE.id=t.id;TE.orig=JSON.parse(JSON.stringify(t));TE.dirty=false;TE.idAuto=false;
 const inCal=G&&G.cal.includes(t.id);
 teMount(false);const o=$('#teOk');if(o)o.textContent=`✔ "${t.name}" ${add?'저장했어요':'덮어썼어요'}. ${inCal?'이번 시즌 일정에 있는 트랙이라 아직 치르지 않은 경기부터 새 코스로 진행돼요.':'다음 시즌 일정부터 후보에 들어가요.'}`}
function teCopy(){if(TE.mode!=='edit')return;TE.mode='new';TE.id='';TE.orig=null;TE.idAuto=false;TE.m.id=teUniqId(TE.m.id+'-copy');TE.m.name=teUniqName(TE.m.name+' 사본');TE.dirty=true;teMount(false)}
function teExportCur(){const c=teCheck();if(c.errors.length||!c.t){alert('오류가 있어서 내보낼 수 없어요:\n· '+c.errors.join('\n· '));return}trkDownload(`racingmanager_track_${c.t.id}.json`,trkPack([c.t]))}


/* ---------- 시작선 · 피트 · 코너 (2026-12-12) ----------
   - 시작선: 트랙 데이터 start(점 순서 비율). 생략하면 게임이 가장 곧은 곳을 고른다. 피트 레인·차고·그리드는 시작선(s=0)에 붙어 있어서 시작선을 옮기면 함께 옮겨진다.
   - 코너: 트랙 데이터 cornerAt(점 순서 비율 배열). 생략하면 자동 감지(track.js). 있으면 그 위치가 그대로 코너가 된다 (T1… 은 시작선부터 순서대로)
   - 에디터 안에서는 점 번호 단위(TE.cr · TE.st)로 들고 있다가 점 삽입·삭제·뒤집기·다시 배치 때 함께 옮기고, 저장할 때 비율로 바꾼다. */
function teMkShift(k,d){const f=v=>d>0?(v>=k?v+1:v):(v>k?v-1:v);if(TE.cr)TE.cr=TE.cr.map(f);if(TE.st!=null)TE.st=f(TE.st)}
function teCorSync(){TE.cr.sort((a,b)=>a-b);TE.m.corners=Math.min(TRK_LIM.corners[1],TE.cr.length);const e=$('#teCor');if(e)e.value=TE.m.corners}
function teAtF(u){/* 점 순서 비율 u → 미리보기 코스 위의 점 */const B=TE.build;if(!(B&&B.ok&&B.fm))return null;const F=B.fm,P=B.P;let lo=0,hi=F.length-1;while(lo<hi){const m=(lo+hi)>>1;if(F[m]<u)lo=m+1;else hi=m}
 if(lo===0)return P[0];if(u>F[lo]){const a=P[lo],b=P[0],w=(u-F[lo])/((1-F[lo])||1);return[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]}
  const a=P[lo-1],b=P[lo],w=(u-F[lo-1])/((F[lo]-F[lo-1])||1);return[a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]}
function teNearCourse(w){const B=TE.build;if(!(B&&B.ok&&B.P&&B.fm))return null;const P=B.P,F=B.fm,N=P.length;let r=null,bd=1e18;/* 표본점이 아니라 표본 사이 선분 위의 가장 가까운 곳 */
  for(let i=0;i<N;i++){const a=P[i],b=P[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((w[0]-a[0])*dx+(w[1]-a[1])*dy)/((dx*dx+dy*dy)||1))),x=a[0]+dx*t,y=a[1]+dy*t,d=(x-w[0])**2+(y-w[1])**2;
   if(d<bd){bd=d;const f1=i+1<N?F[i+1]:1;r={i,f:(F[i]+(f1-F[i])*t)%1,x,y}}}
  return r&&Math.sqrt(bd)<=TEC.nearCourse*TE.vb.k?r:null}
function teCornerClick(w){const B=TE.build;if(!(B&&B.ok&&B.fm)){alert('코스가 아직 만들어지지 않았어요 — 점을 먼저 배치해 주세요');return}
 const n=TE.pts.length,lim=TEC.cornerHit*TE.vb.k,base=TE.cr?TE.cr.slice():B.corners.map(c=>c.f*n);let hit=-1,hd=1e18;
 base.forEach((v,i)=>{const p=teAtF((((v/n)%1)+1)%1);if(!p)return;const d=Math.hypot(p[0]-w[0],p[1]-w[1]);if(d<=lim&&d<hd){hd=d;hit=i}});
 if(hit>=0){tePush();TE.cr=base.filter((_,i)=>i!==hit)}
 else{const nr=teNearCourse(w);if(!nr)return;if(base.length>=TRK_LIM.corners[1]){alert(`코너는 최대 ${TRK_LIM.corners[1]}개까지예요`);return}tePush();TE.cr=base.concat([nr.f*n])}
 teCorSync();teAfter(false)}
function teCornerDel(i){const B=TE.build,n=TE.pts.length,base=TE.cr?TE.cr.slice():(B&&B.ok?B.corners.map(c=>c.f*n):null);if(!base||i<0||i>=base.length)return;tePush();TE.cr=base.filter((_,j)=>j!==i);teCorSync();teAfter(false)}
function teCorAuto(){if(!TE.cr)return;tePush();TE.cr=null;teAfter(false);if(TE.build&&TE.build.ok){TE.m.corners=Math.min(TRK_LIM.corners[1],TE.build.cn);const e=$('#teCor');if(e)e.value=TE.m.corners}}
function teCorClear(){const B=TE.build,c=TE.cr||(B&&B.ok?B.corners:[]);if(!c.length)return;tePush();TE.cr=[];TE.corHl=null;teCorSync();teAfter(false);teSpRender()}
function teCorRemove(i){TE.corHl=null;teCornerDel(i);teSpRender()}
function teCorHi(i){TE.corHl=i;teDraw()}
/* 패널의 코너별 삭제 버튼: 번호는 시작선에서 진행 순서(T1…) */
function teCorBtns(){const B=TE.build;if(!(B&&B.ok&&B.fm))return'';const n=TE.pts.length;if(!n)return'';const s0=B.sf||0,
  L=(TE.cr?TE.cr.map(v=>v/n):B.corners.map(c=>c.f)).map((u,i)=>({i,d:(((u-s0)%1)+1)%1})).sort((a,b)=>a.d-b.d);
  return L.map((c,k)=>`<button type="button" title="T${k+1} 코너 표시 삭제" onclick="teCorRemove(${c.i})" onmouseenter="teCorHi(${c.i})" onmouseleave="teCorHi(null)">T${k+1} ✕</button>`).join('')}
/* 코너 도구: 마우스를 올리면 찍힐 자리를 미리 보여 준다 */
function teCorHover(e){const sv=$('#teSv');if(!sv)return;let c=sv.querySelector('#teCorHv');const on=e&&TE.tool==='corner'&&e.pointerType==='mouse'&&!e.buttons&&!e.target.getAttribute('data-c'),p=on&&teNearCourse(teW(e));
  if(!p){if(c)c.remove();return}
  if(!c){c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.id='teCorHv';c.setAttribute('fill','#fff');c.setAttribute('stroke','#ff7a59');c.setAttribute('stroke-width','1.5');c.setAttribute('vector-effect','non-scaling-stroke');c.style.pointerEvents='none';sv.appendChild(c)}
  c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',3*TE.vb.k)}
function teStartClick(w){const nr=teNearCourse(w);if(!nr)return;tePush();TE.st=nr.f*TE.pts.length;teAfter(false)}
function teStartAuto(){if(TE.st==null)return;tePush();TE.st=null;teAfter(false)}
function teSvgMk(k){const B=TE.build;if(!(B&&B.ok&&B.fm))return'';const n=TE.pts.length,man=!!TE.cr;const hl=TE.corHl;if(!n||!(man||TE.tool==='corner'||hl!=null))return'';
 const L=man?TE.cr.map(v=>v/n):B.corners.map(c=>c.f);let o='';
 L.forEach((u,i)=>{const p=teAtF(((u%1)+1)%1);if(!p)return;o+=`<g><circle cx="${p[0]}" cy="${p[1]}" r="${5*k}" fill="${man?'#ff7a59':'none'}" fill-opacity=".35" stroke="#ff7a59" stroke-width="1.6" ${man?'':'stroke-dasharray="3 2"'} vector-effect="non-scaling-stroke" style="pointer-events:none"/><circle cx="${p[0]}" cy="${p[1]}" r="${1.5*k}" fill="#fff" style="pointer-events:none"/>${i===hl?`<circle cx="${p[0]}" cy="${p[1]}" r="${11*k}" fill="none" stroke="#ffe14d" stroke-width="3" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`:''}${TE.tool==='corner'?`<circle data-c="${i}" cx="${p[0]}" cy="${p[1]}" r="${TEC.hit*k}" fill="#000" fill-opacity="0" style="cursor:pointer"/>`:''}</g>`});return o}
/* 피트 레인·차고 (진행 방향 오른쪽). teBuild 안(게임 코스 상태가 미리보기로 바뀐 동안)에서는 기준 표본만 뽑고,
   실제 모양은 TE.pit 으로 그릴 때마다 계산한다 → 끄는 동안 코스를 다시 만들 필요가 없다 */
function tePit(sc){const nT=(G&&G.teams&&G.teams.length)||10,ph=(typeof PH==='number'&&isFinite(PH)&&PH>0)?PH:PS*(nT-1)/2/GS,S=[],m=Math.ceil(TL/6),step=TL/m;
 for(let i=0;i<=m;i++){const s=-TL/2+i*step,p=pt(s,0),q=pt(s,1);S.push([p[0]/sc,p[1]/sc,(q[0]-p[0])/sc,(q[1]-p[1])/sc,Math.abs(ks(s))])}
 return{S,step,TL,ph,nT}}
const tePitPos=()=>pitCalc(TE.pit,TE.build.pit.TL,TE.build.pit.ph);
function tePitAt(T,s,o){const u=Math.max(0,Math.min(T.S.length-1.001,(s+T.TL/2)/T.step)),i=Math.floor(u),f=u-i,a=T.S[i],b=T.S[i+1],v=j=>a[j]+(b[j]-a[j])*f;return[v(0)+v(2)*o,v(1)+v(3)*o]}
function tePitInfo(T){const P=pitCalc(TE.pit,T.TL,T.ph);let K=0;for(let i=0;i<T.S.length;i++){const s=-T.TL/2+i*T.step;if(s>=P.a-15&&s<=P.z+15)K=Math.max(K,T.S[i][4])}return{...P,K,frac:(P.z-P.a)/T.TL}}
/* 피트 레인 예상 시간 손실 (실제 레이스와 같은 가감속 규칙, race.js pitEst). 레인 길이·제한속도(시가지 60/그 외 80km/h)·정차 2.7초(평균 팀) 기준 */
function tePitLoss(T){try{const P=pitCalc(TE.pit,T.TL,T.ph),km=+TE.m.km||5,id=String(TE.m.id||''),tm={id,km,st:!!TE.m.street},kmh=pitKmh(tm),k=trackK(tm);
 const e=pitEst(P.a,P.z,P.c,T.TL,GS,k,km,kmh,2.7,P.la,P.lz);return{...e,kmh}}catch(x){return null}}
/* 화면 좌표 w 에서 가장 가까운 레인 위치(s). prev 가 있으면 그 주변만 찾아 코스 반대편으로 튀지 않게 */
function teNearS(w,prev,off=66*tePitPos().side){const T=TE.build.pit;let best=0,bd=1e18;for(let i=0;i<T.S.length;i++){const s=-T.TL/2+i*T.step;if(prev!=null&&Math.abs(sWrap(s-prev,T.TL))>300)continue;const p=T.S[i],d=(p[0]+p[2]*off-w[0])**2+(p[1]+p[3]*off-w[1])**2;if(d<bd){bd=d;best=s}}return best}
function tePitMove(key,v){const T=TE.build.pit,P=tePitPos(),m=T.ph+PITM,o={in:P.a,out:P.z,box:P.c},cur=TE.pit||{};
 if(key==='in')o.in=Math.min(v,o.box-m,-60);else if(key==='out')o.out=Math.max(v,o.box+m,60);else if(key==='box')o.box=Math.max(o.in+m,Math.min(o.out-m,v));
 /* 속도 제한 시작선·끝선: 손잡이로 옮기기 전에는 저장하지 않아 입구·출구를 옮기면 기본 위치가 따라간다 */
 const lim={};if(key==='la')lim.lin=v;else if(cur.lin!=null)lim.lin=cur.lin;if(key==='lz')lim.lout=v;else if(cur.lout!=null)lim.lout=cur.lout;
 const q=pitCalc({...o,...lim},T.TL,T.ph);TE.pit={...(TE.pit?.path?{path:TE.pit.path}:{}),in:Math.round(q.a),out:Math.round(q.z),box:Math.round(q.c),...(lim.lin!=null?{lin:Math.round(q.la)}:{}),...(lim.lout!=null?{lout:Math.round(q.lz)}:{}),...(P.side<0?{side:-1}:{})}}
/* 속도 제한선만 기본 위치로 */
function tePitLimReset(){if(TE.pit?.lin==null&&TE.pit?.lout==null)return;tePush();const p={...TE.pit};delete p.lin;delete p.lout;TE.pit=p;teAfter(false)}
function tePitReset(){if(!TE.pit)return;tePush();TE.pit=TE.pit.side===-1?{side:-1}:null;teAfter(false)}
function tePitFlip(){tePush();const p={...(TE.pit||{})};if(p.side===-1)delete p.side;else p.side=-1;TE.pit=Object.keys(p).length?p:null;teAfter(false)}

/* ---------- 관중석 편집 (TE.stands: null=기본) ---------- */
const teStands=()=>TE.stands??standDef(TE.build.pit.ph,tePitPos().side);
const teStandMax=T=>Math.round(T.TL*.6);
const standMid=q=>{const o=standOff(q);return(o[0]+o[1])/2};
function teStandKind(i){teStandEdit();const q=TE.stands[i];if(q.kind==='g'){delete q.kind}else q.kind='g';if(q.rows!=null&&q.rows>standRows(q))q.rows=standRows(q);teAfter(false)}
function teStandRows(i,v){v=Math.round(Number(v));if(!isFinite(v))return;teStandEdit();const q=TE.stands[i];q.rows=Math.max(1,Math.min(STDM[q.kind==='g'?'g':'s'].max,v));teAfter(false)}
function teStandEdit(){tePush();TE.stands=teClone2(teStands())}
function teStandAdd(){if(!TE.build||!TE.build.ok)return;const L=teStands();if(L.length>=12){alert('관중석은 12개까지 둘 수 있어요');return}
 teStandEdit();const T=TE.build.pit,side=-tePitPos().side,len=Math.min(400,teStandMax(T));
 let at=0;for(let i=0;i<24;i++){const s=sWrap(i*T.TL/24,T.TL);if(!TE.stands.some(q=>q.side===side&&Math.abs(sWrap(s-q.at,T.TL))<(q.len+len)/2)){at=s;break}}
 TE.stands.push({at:Math.round(at),len,side});TE.stSel=TE.stands.length-1;TE.tool='stand';teTool('stand');teAfter(false)}
function teStandDel(i){teStandEdit();TE.stands.splice(i,1);TE.stSel=Math.max(0,i-1);teAfter(false)}
function teStandFlip(i){teStandEdit();TE.stands[i].side*=-1;teAfter(false)}
function teStandLen(i,m){const T=TE.build.pit,v=Number(m)*T.TL/((+TE.m.km||1)*1000);if(!isFinite(v)||v<=0)return;teStandEdit();TE.stands[i].len=Math.round(Math.max(60,Math.min(teStandMax(T),v)));teAfter(false)}
function teStandReset(){if(!TE.stands)return;tePush();TE.stands=null;TE.stSel=0;teAfter(false)}
function teStandDrag(d,w){if(!TE.stands)TE.stands=teClone2(teStands());const T=TE.build.pit,q=TE.stands[d.i];
 d.prev=teNearS(w,d.prev,standMid(q)*q.side);
 if(d.key==='mid'){q.at=Math.round(sWrap(d.prev+d.d,T.TL));const p=tePitAt(T,q.at,0),n=tePitAt(T,q.at,1),v=(w[0]-p[0])*(n[0]-p[0])+(w[1]-p[1])*(n[1]-p[1]);if(v)q.side=v>0?1:-1;return}
 /* 끝 손잡이: 반대쪽 끝은 그대로 */
 const len=Math.max(60,Math.min(teStandMax(T),d.key==='b'?sWrap(d.prev-d.fix,T.TL):sWrap(d.fix-d.prev,T.TL)));
 q.len=Math.round(len);q.at=Math.round(sWrap(d.key==='b'?d.fix+len/2:d.fix-len/2,T.TL))}
function teStandSvg(B,k){const T=B.pit;if(!T)return'';const ed=TE.tool==='stand',nx='vector-effect="non-scaling-stroke"';let o='';
 teStands().forEach((q,i)=>{const a=q.at-q.len/2,b=q.at+q.len/2,at=(s,off)=>tePitAt(T,sWrap(s,T.TL),off),P=(s,off)=>at(s,off).join(' ');let A=[],C=[];const so=standOff(q),gc=q.kind==='g'?'#5fd08a':'#b48cff';
  for(let s=a;;s+=12){const v=Math.min(s,b);A.push(P(v,q.side*so[0]));C.unshift(P(v,q.side*so[1]));if(v===b)break}
  const sel=ed&&TE.stSel===i;
  o+=`<path d="M${A.concat(C).join('L')}Z" fill="${gc}" fill-opacity="${sel?.6:.3}" stroke="${sel?'#fff':gc}" stroke-width="1" ${nx} style="pointer-events:none"/>`;
  if(ed)for(const[key,s]of[['mid',q.at],['a',a],['b',b]]){const[x,y]=at(s,q.side*(so[0]+so[1])/2),r=(key==='mid'?7:5)*k,h=13*k,da=`data-s="${key}" data-n="${i}" style="cursor:grab"`;
   o+=(key==='mid'?`<rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" fill="${gc}" stroke="#fff" stroke-width="1.5" ${nx} ${da}/><text x="${x}" y="${y-11*k}" font-size="${11*k}" fill="#fff" text-anchor="middle" style="pointer-events:none">${q.kind==='g'?'노면 관람':'관중석'} ${i+1}</text>`:`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${gc}" stroke-width="2" ${nx} ${da}/>`)+`<circle cx="${x}" cy="${y}" r="${h}" fill="#000" fill-opacity="0" ${da}/>`}});
 return o}
function teStandPanel(ok,B){if(!ok||!B.pit)return'<p class="mut">코스가 만들어지면 편집할 수 있어요</p>';const L=teStands(),P=tePitPos(),m=v=>Math.round(v*(+TE.m.km||0)*1000/B.pit.TL);
 const clash=L.some(q=>q.side===P.side&&q.at+q.len/2>P.a&&q.at-q.len/2<P.z);
 return L.map((q,i)=>`<div class="tetb"><button onclick="TE.stSel=${i};teTool('stand');teSpRender()" class="${TE.tool==='stand'&&TE.stSel===i?'on':''}">${q.kind==='g'?'노면 관람':'관중석'} ${i+1}</button><button onclick="teStandKind(${i})" title="관중석 ⇄ 노면 관람(잔디 위에 서서 보는 관중)">${q.kind==='g'?'🌿 노면':'🏟 관중석'}</button><label class="mut">길이 <input type="number" step="10" value="${m(q.len)}" onchange="teStandLen(${i},this.value)" style="width:72px">m</label><label class="mut">두께 <input type="number" step="1" min="1" max="${STDM[q.kind==='g'?'g':'s'].max}" value="${standRows(q)}" onchange="teStandRows(${i},this.value)" style="width:52px">줄</label><button onclick="teStandFlip(${i})" title="도로 반대편으로">⇄ ${q.side>0?'오른쪽':'왼쪽'}</button><button onclick="teStandDel(${i})" title="삭제">🗑</button></div>`).join('')+(L.length?'':'<p class="mut">관중석 없음</p>')+(clash?'<p class="wr">피트 구역과 겹치는 부분은 관중석이 그려지지 않아요</p>':'')+`<div class="tetb"><button onclick="teStandAdd()">＋ 관중석 추가</button><button onclick="teStandReset()" ${TE.stands?'':'disabled'}>기본으로</button></div>`}
/* 편집기용 피트 길: 게임과 같은 곡선 함수를 쓴다 */
function tePitD(T,P){const ln=s=>pitLn(s,P),f=pitCurve((s,o)=>tePitAt(T,s,o),P,T.ph,TE.pit?.path,ln);let d='';
 for(let s=P.a;;s+=6){const v=Math.min(s,P.z),q=f(v)||tePitAt(T,v,ln(v));d+=(d?'L':'M')+q[0]+' '+q[1];if(v===P.z)break}return d}
function tePitSvg(B,k){const T=B.pit;if(!T)return'';const P=tePitPos(),ed=TE.tool==='start',q=(s,o)=>{const p=tePitAt(T,s,o);return p[0]+' '+p[1]},
  off=s=>P.pts?pitLn(s,P):P.side*(66-30*Math.max(0,Math.min(1,1-Math.min(s-P.a,P.z-s)/(70/GS)))),nx='vector-effect="non-scaling-stroke"';
 const lane=tePitD(T,P);
 let o=`<path d="${lane}" fill="none" stroke="#2fb7c9" stroke-width="4" stroke-linecap="round" opacity=".85" ${nx} style="pointer-events:none"/>`;
 const h=(PS-4)/2/GS,ev=ed?'data-p="box" style="cursor:grab"':'style="pointer-events:none"';
 for(let i=0;i<T.nT;i++){const c=P.c+(i-(T.nT-1)/2)*PS/GS;o+=`<path d="M${q(c-h,78*P.side)}L${q(c+h,78*P.side)}L${q(c+h,145*P.side)}L${q(c-h,145*P.side)}Z" fill="#2fb7c9" fill-opacity="${ed?.4:.2}" stroke="#2fb7c9" stroke-width="1" ${nx} ${ev}/>`}
/* 차고 뒤 패독: 게임(venue.js 패독)과 같은 자리·크기 — 팀 트럭(트레일러+캡) 도로 중심 168 · 모터홈 191 · 천막 211. 설계 때 건물·관중석·도로와 겹치는지 미리 본다 */
 {const poly=(c,u0,u1,off,v0,v1,col,op)=>`<path d="M${q(c+u0/GS,P.side*(off+v0))}L${q(c+u1/GS,P.side*(off+v0))}L${q(c+u1/GS,P.side*(off+v1))}L${q(c+u0/GS,P.side*(off+v1))}Z" fill="${col}" fill-opacity="${op}" stroke="#1d2330" stroke-opacity=".6" stroke-width=".8" ${nx} style="pointer-events:none"/>`;
  for(let i=0;i<T.nT;i++){const c=P.c+(i-(T.nT-1)/2)*PS/GS,col=(G&&G.teams&&G.teams[i]&&G.teams[i].color)||'#9aa4b5',fl=i%2?-1:1,a=-24*fl,b=16*fl,c0=16.6*fl,c1=26*fl;
   o+=poly(c,Math.min(a,b),Math.max(a,b),168,-6,6,col,.9)+poly(c,Math.min(c0,c1),Math.max(c0,c1),168,-5,5,'#2c3138',.85)+poly(c,-14,14,191,-5.4,5.4,col,.65)+poly(c,-11,11,211,-5.5,5.5,col,.45)}
  const[tx,ty]=tePitAt(T,P.c+T.ph*.85,P.side*238);o+=`<text x="${tx}" y="${ty}" font-size="${10*k}" fill="#e6d08a" text-anchor="middle" style="pointer-events:none">팀 트럭·모터홈·천막</text>`}
 /* 속도 제한 구간: 시작선·끝선을 레인 폭만큼 가로지르는 선 (게임 화면에 칠해지는 선과 같은 위치) */
 {const f=pitCurve((s,o)=>tePitAt(T,s,o),P,T.ph,TE.pit?.path,s=>pitLn(s,P)),at=(s,d)=>{const c=f(s);if(c)return[c[0]-Math.sin(c[2])*d,c[1]+Math.cos(c[2])*d];const l=pitLn(s,P);return tePitAt(T,s,l+d)};
  for(const[key,s,nm,col]of[['la',P.la,'제한 시작','#ffd23f'],['lz',P.lz,'제한 끝','#ff5ca8']]){const A=at(s,-11.5),B=at(s,11.5),M=at(s,0);
   o+=`<path d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}" stroke="${col}" stroke-width="3.5" stroke-linecap="butt" fill="none" ${nx} style="pointer-events:none"/>`;
   if(ed)o+=`<g data-p="${key}" style="cursor:grab"><circle data-p="${key}" cx="${M[0]}" cy="${M[1]}" r="${6*k}" fill="${col}" stroke="#fff" stroke-width="1.5" ${nx}/><circle data-p="${key}" cx="${M[0]}" cy="${M[1]}" r="${13*k}" fill="#000" fill-opacity="0"/><text x="${M[0]}" y="${M[1]+19*k}" font-size="${10*k}" fill="${col}" text-anchor="middle" style="pointer-events:none">${nm}</text></g>`}}
 if(ed)for(const[key,s,nm,col]of[['in',P.a,'입구','#4cc38a'],['out',P.z,'출구','#ff7a59'],['box',P.c,'차고','#2fb7c9']]){const[x,y]=tePitAt(T,s,P.side*(key==='box'?170:36));
  o+=`<g data-p="${key}" style="cursor:grab"><circle data-p="${key}" cx="${x}" cy="${y}" r="${7*k}" fill="${col}" stroke="#fff" stroke-width="1.5" ${nx}/><circle data-p="${key}" cx="${x}" cy="${y}" r="${13*k}" fill="#000" fill-opacity="0"/><text x="${x}" y="${y-11*k}" font-size="${11*k}" fill="#fff" text-anchor="middle" style="pointer-events:none">${nm}</text></g>`}
 return o}
function teSpRender(){const el=$('#teSp');if(!el)return;const n=TE.pts.length,B=TE.build,ok=!!(B&&B.ok&&B.key===teKey()),
 stT=TE.st!=null&&n?`직접 지정 (점 ${(((TE.st%n)+n)%n+1).toFixed(1)} 근처)`:'자동 (가장 곧은 구간)',
 pi=ok&&B.pit?tePitInfo(B.pit):null,pl=ok&&B.pit?tePitLoss(B.pit):null,mt=v=>Math.round(Math.abs(v)*(+TE.m.km||0)*1000/B.pit.TL),
  pit=pi?(pi.K>.3?'<span class="wr">· 피트 구역에 코너가 있어요</span>':'<span class="ok">· 직선 위예요</span>'):'';
 el.innerHTML=`<div class="tesp"><b>🏁 시작선</b> <span class="mut">${stT}</span><div class="tetb"><button onclick="teTool('start')">🏁 도구로 지정</button><button onclick="teStartAuto()" ${TE.st==null?'disabled':''}>자동으로</button></div></div>
 <div class="tesp"><b>🛠 피트 레인 · 차고</b> ${pit}<p class="mut">${pi?`입구: 시작선 ${mt(pi.a)}m 앞 · 출구: ${mt(pi.z)}m 뒤 · 차고: 시작선 ${Math.abs(pi.c)<1?'중앙':mt(pi.c)+'m '+(pi.c<0?'앞':'뒤')}<br>속도 제한 구간: ${mt(pi.lz-pi.la)}m (입구에서 ${mt(pi.la-pi.a)}m 지점 ~ 출구 앞 ${mt(pi.z-pi.lz)}m)<br>`:''}${pl?`<b style="color:${pl.loss>30?'#ff9a4d':pl.loss<14?'#f5d142':'#4cc38a'}">예상 피트 손실 약 ${pl.loss.toFixed(1)}초</b> <span class="mut">(레인 ${Math.round(pl.lane)}m · 제한 ${pl.kmh}km/h · 정차 2.7초 포함 · 실제 서킷은 대개 18~28초)${pl.loss>30?'<br>레인이 너무 길어서 손실이 커요. 입구·출구를 차고 쪽으로 줄여 보세요':pl.loss<14?'<br>레인이 짧아서 현실보다 손실이 작아요':''}</span><br>`:''}'🏁 도구'에서 <b>입구·출구</b> 손잡이와 <b>차고</b>를 끌어 옮겨요. 노란 <b>제한 시작</b>·분홍 <b>제한 끝</b> 손잡이로 속도 제한 구간(레인에 흰 선으로 칠해져요)의 시작선과 끝선을 정해요. 차고는 입구와 출구 사이에서만 움직이니 더 멀리 보내려면 입구나 출구를 먼저 늘려 주세요. 지금 피트는 진행 방향의 <b>${pi&&pi.side<0?'왼쪽':'오른쪽'}</b>이에요.</p><div class="tetb"><button onclick="tePitFlip()">⇄ 도로 반대편으로</button><button onclick="teTool('start')">🏁 도구로 지정</button><button onclick="tePitReset()" ${TE.pit?'':'disabled'}>피트 기본 위치로</button><button onclick="tePitLimReset()" ${TE.pit&&(TE.pit.lin!=null||TE.pit.lout!=null)?'':'disabled'}>제한선 기본 위치로</button></div></div>
 <div class="tesp"><b>🏟 관중석 · 노면 관람</b>${teStandPanel(ok,B)}</div>
  <div class="tesp"><b>🔶 코너</b> <span class="mut">${TE.cr?`직접 표시 ${TE.cr.length}개`:`자동 감지 ${ok?B.cn:'-'}개`}</span><div class="tetb"><button onclick="teTool('corner')">🔶 도구로 고치기</button><button onclick="teCorAuto()" ${TE.cr?'':'disabled'}>↺ 자동 감지로</button><button onclick="teCorClear()" ${(TE.cr?TE.cr.length:ok&&B.cn)?'':'disabled'}>🗑 전체 삭제</button></div><div class="tetb" style="flex-wrap:wrap">${teCorBtns()}</div></div>`}

/* ---------- 🎬 트랙 미리보기: 실제 레이스 화면의 바닥 이미지(bake)를 그대로 만들어 보여 준다 ---------- */
function teRvShell(msg,err){let d=document.getElementById('teRv');if(!d){d=document.createElement('div');d.id='teRv';d.className='tervw';d.onclick=e=>{if(e.target===d)teRvClose()};document.body.appendChild(d);
  if(!window._teRvK){window._teRvK=1;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('teRv'))teRvClose()})}}
 d.innerHTML=`<div class="tervb"><div class="tetb"><button onclick="teRvClose()">✕ 닫기</button></div><p class="${err?'er':'mut'}" style="margin:12px">${E(msg)}</p></div>`}
function teRvClose(){const d=document.getElementById('teRv');if(d)d.remove();if(TE)TE.rv=null}
function teRacePreview(){if(!teAlive())return;if(!G||!G.teams||!G.teams.length){alert('게임 데이터가 없어서 미리보기를 만들 수 없어요');return}
 const c=teCheck();if(!c.x.pv){alert(`코스 점이 아직 부족해요 (${TRK_LIM.pts[0]}개 이상 필요)`);return}
 teRvShell('실제 레이스 화면을 만드는 중… (큰 코스는 몇 초 걸려요)');
 setTimeout(()=>{let o=null,er='';try{o=teRvBuild(c)}catch(e){er=e.message||String(e)}
  if(!document.getElementById('teRv'))return;if(!o){teRvShell('미리보기를 만들지 못했어요: '+er,true);return}
  TE.rv=o;teRvShow()},40)}
function teBtTrack(c){let ab=Number(TE.m.ab);ab=isFinite(ab)?Math.max(TRK_LIM.abrasion[0],Math.min(TRK_LIM.abrasion[1],ab)):1;
 let sh=Number(TE.m.sh);sh=isFinite(sh)?Math.max(0,Math.min(1,sh)):0;const br=teBrR(),r=c.raw;
 return {...(teFeat()?{features:teFeat()}:{}),id:'te-preview',name:'preview',km:1,laps:1,corners:0,dir:1,street:!!TE.m.street,night:!!TE.m.night,biome:TE.m.biome,roStyle:TE.m.roStyle,...(TE.m.colors?{colors:TE.m.colors}:{}),paint:TE.m.paint,abrasion:ab,sharp:sh,climate:null,author:'custom',bridges:teBrOk(br)?br:[],points:c.x.pv,...(r.start!=null?{start:r.start}:{}),...(r.cornerAt?{cornerAt:r.cornerAt}:{}),...(r.pit?{pit:r.pit}:{}),...(r.stands?{stands:r.stands}:{}),...(r.runoff?{runoff:r.runoff}:{}),...(r.venue?{venue:r.venue}:{})}}
function teRvBuild(c){/* 게임 코스 상태(TR·TL·R·일정 …)를 미리보기용으로 잠시 바꿔 bake() 를 돌리고 되돌린다 */
 const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,R,G.cal];let ab=Number(TE.m.ab);ab=isFinite(ab)?Math.max(TRK_LIM.abrasion[0],Math.min(TRK_LIM.abrasion[1],ab)):1;
 let sh=Number(TE.m.sh);sh=isFinite(sh)?Math.max(0,Math.min(1,sh)):0;const br=teBrR(),r=c.raw;
 const bt=teBtTrack(c);
 try{CIRC=[trackToLegacy(bt)];buildTrack(0);G.cal=G.cal.slice();G.cal[G.race%RACES]='te-preview';
  R={dec:Array.from({length:150*GS*GS},()=>({x:BB.x-120+Math.random()*(BB.w+240),y:BB.y-120+Math.random()*(BB.h+240),r:rnd(4,12),c:Math.random()<.5?'#527f42':'#4b7a3d'}))};
  const bk=bake(true),ang=s=>{const p=pos(s),q=pos(s+4);return[p[0],p[1],Math.atan2(q[1]-p[1],q[0]-p[0])]},bars=[[0,'#fff'],[TL/3,'#f5d142'],[TL*2/3,'#f5d142']].map(([s,col])=>({a:ang(s),col})),lab=[];
  CORN.forEach(cn=>{let m=TR[0];for(const p of TR)if(Math.hypot(p[0]-cn.x,p[1]-cn.y)<Math.hypot(m[0]-cn.x,m[1]-cn.y))m=p;const d=Math.hypot(cn.x-m[0],cn.y-m[1])||1,X=m[0]+(cn.x-m[0])/d*56,Y=m[1]+(cn.y-m[1])/d*56;if(lab.some(q=>Math.hypot(q[0]-X,q[1]-Y)<60))return;lab.push([X,Y])});
  const cars=[];for(let i=0;i<G.teams.length*2;i++){const s=-(Math.floor(i/2)*34+(i%2)*12+16)+13-5,p=pt(s,i%2?-13:13);cars.push({x:p[0],y:p[1],a:p[2],col:G.teams[Math.floor(i/2)%G.teams.length].color})}
  const st=pt(0,0),pi=pt(pitG().c,66*pitG().side);
  return{bk,bars,lab,cars,start:{x:st[0],y:st[1]},pit:{x:pi[0],y:pi[1]},corn:CORN.map(cn=>({t:cn.t,x:cn.x,y:cn.y})),bb:{x:BB.x,y:BB.y,w:BB.w,h:BB.h},bg:TK().st?'#8a8d91':'#6f9a55',view:null,ci:-1}}
 finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,R,G.cal]=keep}}
function teRvShow(){const o=TE.rv,d=document.getElementById('teRv');if(!o||!d)return;
 d.innerHTML=`<div class="tervb"><div class="tetb"><button onclick="teRvGo('all')">⛶ 전체</button><button onclick="teRvGo('start')">🏁 출발·피트</button><button onclick="teRvGo('c',-1)" ${o.corn.length?'':'disabled'}>◀</button><span id="teRvT" class="mut" style="min-width:52px;text-align:center">코너</span><button onclick="teRvGo('c',1)" ${o.corn.length?'':'disabled'}>▶</button><button onclick="teRvZoom(.7)">＋</button><button onclick="teRvZoom(1/.7)">－</button><button onclick="teRvPng()">🖼 PNG 저장</button><button onclick="teRvClose()">✕ 닫기</button></div>
  <canvas id="teRvC" width="1000" height="640"></canvas><p class="mut" style="margin:6px 0 0">실제 레이스 화면의 바닥 이미지(노면·연석·피트 건물·그리드)를 그대로 그린 거예요. 마우스 휠 = 확대/축소, 끌기 = 이동. 나무 같은 배경 장식은 레이스마다 무작위예요.</p></div>`;
 const cv=$('#teRvC');cv.addEventListener('wheel',e=>{e.preventDefault();teRvZoom(e.deltaY<0?.8:1.25)},{passive:false});
 let dr=null;cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);dr={x:e.clientX,y:e.clientY,cx:o.view.cx,cy:o.view.cy};cv.style.cursor='grabbing'});
 cv.addEventListener('pointermove',e=>{if(!dr)return;const k=o.view.hw*2/cv.getBoundingClientRect().width;o.view.cx=dr.cx-(e.clientX-dr.x)*k;o.view.cy=dr.cy-(e.clientY-dr.y)*k;teRvDraw()});
 const up=()=>{dr=null;cv.style.cursor='grab'};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);teRvGo('all')}
function teRvGo(w,dir){const o=TE.rv;if(!o)return;let t='코너';
 if(w==='all'){o.view={cx:o.bb.x+o.bb.w/2,cy:o.bb.y+o.bb.h/2,hw:Math.max(o.bb.w/2,o.bb.h/2*1000/640)*1.08};o.ci=-1}
 else if(w==='start'){o.view={cx:(o.start.x+o.pit.x)/2,cy:(o.start.y+o.pit.y)/2,hw:520};o.ci=-1}
 else if(o.corn.length){o.ci=((o.ci<0?(dir>0?-1:0):o.ci)+dir+o.corn.length)%o.corn.length;const c=o.corn[o.ci];o.view={cx:c.x,cy:c.y,hw:360};t=c.t}
 const e=$('#teRvT');if(e)e.textContent=t;teRvDraw()}
function teRvZoom(f){const o=TE.rv;if(!o)return;o.view.hw=Math.max(120,Math.min(o.bb.w+o.bb.h+800,o.view.hw*f));teRvDraw()}
function teRvDraw(cv){const o=TE.rv;cv=cv||$('#teRvC');if(!o||!cv)return;const x=cv.getContext('2d'),W=cv.width,H=cv.height,V=o.view,k=W/(2*V.hw);
 x.setTransform(1,0,0,1,0,0);x.fillStyle=o.bg;x.fillRect(0,0,W,H);x.setTransform(k,0,0,k,W/2-V.cx*k,H/2-V.cy*k);x.imageSmoothingQuality='high';x.lineJoin='round';
 x.drawImage(o.bk.cv,o.bk.x,o.bk.y,o.bk.w,o.bk.h);for(const b of o.bk.brs)x.drawImage(b.cv,b.x,b.y,b.w,b.h);
 for(const b of o.bars){x.save();x.translate(b.a[0],b.a[1]);x.rotate(b.a[2]);x.fillStyle=b.col;x.fillRect(-2,-35,4,70);x.restore()}
 for(const c of o.cars){x.save();x.translate(c.x,c.y);x.rotate(c.a);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(-12,-4,26,10);x.fillStyle=c.col;x.fillRect(-13,-5,26,10);x.fillStyle='#111';x.fillRect(-3,-2.5,6,5);x.restore()}
 x.fillStyle='#fff';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=3;x.font='bold 13px sans-serif';x.textAlign='center';o.lab.forEach((q,i)=>{x.strokeText('T'+(i+1),q[0],q[1]+4);x.fillText('T'+(i+1),q[0],q[1]+4)});x.setTransform(1,0,0,1,0,0)}
function teRvPng(){const o=TE.rv;if(!o)return;const cv=document.createElement('canvas');cv.width=1600;cv.height=1024;const v=o.view;o.view={cx:o.bb.x+o.bb.w/2,cy:o.bb.y+o.bb.h/2,hw:Math.max(o.bb.w/2,o.bb.h/2*1600/1024)*1.08};teRvDraw(cv);o.view=v;
 cv.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`track_preview_${String(TE.m.id||'track')}.png`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)})}
