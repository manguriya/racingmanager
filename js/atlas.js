/* ---------- 트랙 도감 (Phase 0-B 2차 ②) ----------
   CIRC(= data/tracks.json)의 모든 트랙을 카드 그리드로 보여준다.
   - 카드: 미니 지도 · 길이/랩/코너 · 유형 · 방향 · 이번 시즌 일정 표시 · 개최 횟수
   - 정렬(이름·길이·랩·코너·레이스 거리·개최 횟수) / 필터(검색·유형·방향·길이·이번 시즌·개최 여부)
   - 카드를 누르면 위쪽에 상세(큰 지도 + 서킷 기록)가 열린다.
   서킷 기록(G.db.trk)은 트랙 id 가 키(cv6~)이며 atlRec() 한 곳에서만 읽는다. */
const ATL={q:'',cont:'all',type:'all',dir:'all',len:'all',cal:'all',host:'all',src:'all',sort:'name',desc:false,sel:null,imp:null};
const ATL_SORT=[['name','이름'],['km','코스 길이'],['l','랩 수'],['t','코너 수'],['dist','레이스 거리'],['g','개최 횟수']];
const ATL_FILTER=[
 ['cont','대륙',[['all','전체'],['eu','유럽'],['as','아시아'],['me','중동'],['na','북미'],['sa','남미'],['oc','오세아니아'],['af','아프리카']]],
 ['type','구분',[['all','전체'],['perm','상설'],['st','시가지']]],
 ['dir','방향',[['all','전체'],['cw','시계'],['ccw','반시계']]],
 ['len','길이',[['all','전체'],['s','짧음 ~4.2km'],['m','중간'],['l','긴 5.4km~']]],
 ['cal','이번 시즌',[['all','전체'],['in','일정 포함'],['out','일정 제외']]],
 ['host','개최',[['all','전체'],['yes','개최함'],['no','미개최']]],
 ['src','출처',[['all','전체'],['base','기본'],['custom','사용자']]]];
/* 서킷 기록 조회 — 키 방식이 바뀌면 여기만 수정 */
const atlRec=t=>(G.db&&G.db.trk&&G.db.trk[t.id])||null;
const atlRound=t=>G.cal.indexOf(t.id);/* 이번 시즌 일정 순서(0부터), 없으면 -1 */
const atlDist=t=>t.km*t.l;
/* 점 목록 → SVG 경로 (비율 유지, 가운데 정렬). 트랙 객체별로 캐시 */
const _atlP=new WeakMap();
function atlPath(t,W,H,pad){const key=W+'x'+H+'x'+pad;let m=_atlP.get(t);if(!m){m=new Map();_atlP.set(t,m)}if(m.has(key))return m.get(key);
 const P=t.p,xs=[],ys=[];for(let i=0;i<P.length;i+=2){xs.push(P[i]);ys.push(P[i+1])}
 const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0||1,h=Math.max(...ys)-y0||1,s=Math.min((W-2*pad)/w,(H-2*pad)/h),ox=(W-w*s)/2,oy=(H-h*s)/2;
 const pts=xs.map((x,i)=>[ox+(x-x0)*s,oy+(ys[i]-y0)*s]);
 const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
 const r={d,pts};m.set(key,r);return r}
/* 결승선(시작선) 위치: 점 목록을 한 바퀴 도는 길이의 비율(0~1). 트랙에 start 가 있으면 그 값(점 순서 비율),
   없으면 게임이 레이스에서 실제로 쓰는 자동 시작선(buildTrack 의 S0/TL)을 그대로 가져온다. 트랙별로 캐시 */
const _atlS=new WeakMap();
function atlStartFrac(t){if(_atlS.has(t))return _atlS.get(t);let f=null;
 try{const P=t.p,M=P.length/2;
  if(typeof t.start=='number'&&isFinite(t.start)){const q=(((t.start%1)+1)%1)*M,jj=Math.floor(q),L=[0];let tot=0;
   for(let i=0;i<M;i++){const j=(i+1)%M;tot+=Math.hypot(P[j*2]-P[i*2],P[j*2+1]-P[i*2+1]);L.push(tot)}
   f=tot>0?(L[jj]+(L[jj+1]-L[jj])*(q-jj))/tot:0}
  else{const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR];
   try{CIRC=[t];buildTrack(0);if(TL>0&&isFinite(S0))f=(((S0/TL)%1)+1)%1}finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR]=keep}}}
 catch(e){f=null}
 _atlS.set(t,f);return f}
/* 작은 지도의 결승선: 자동 시작선 계산(buildTrack)이 트랙당 0.2초 남짓 걸려서, 먼저 지도를 그린 뒤
   화면에 있는 것부터 하나씩 나중에 채운다 (한 번 계산하면 캐시) */
let _atlT=0;
function atlSchedule(){if(_atlT)return;_atlT=setTimeout(()=>{_atlT=0;atlFill()},40)}
function atlFill(){const q=[...document.querySelectorAll('svg.atm[data-atl]')];
 const step=()=>{const el=q.shift();if(!el)return;
  if(el.isConnected){const[id,W,H,pad]=el.getAttribute('data-atl').split('|'),t=CIRC.find(x=>String(x.id)===id);
   if(t){atlStartFrac(t);const h=atlMap(t,+W,+H,+pad,false);if(el.isConnected&&h.indexOf('data-atl')<0){const d=document.createElement('div');d.innerHTML=h;const n=d.firstElementChild;if(n)el.replaceWith(n)}else el.removeAttribute('data-atl')}else el.removeAttribute('data-atl')}
  setTimeout(step,0)};
 step()}
/* 미리보기 좌표 목록에서 한 바퀴 길이의 비율 f 위치와 진행 방향(도) */
function atlAt(pts,f){const n=pts.length,L=[0];let tot=0;for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];tot+=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push(tot)}
 let k=(((f%1)+1)%1)*tot,i=0;while(i<n-1&&L[i+1]<k)i++;const a=pts[i],b=pts[(i+1)%n],u=L[i+1]>L[i]?(k-L[i])/(L[i+1]-L[i]):0;
 return{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,ang:Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI}}
function atlMap(t,W,H,pad,big){const{d,pts}=atlPath(t,W,H,pad),n=pts.length,fs=(big||_atlS.has(t))?atlStartFrac(t):null;
 /* 방향 화살표: 결승선이 있으면 그 조금 앞(작은 지도는 조금 더 앞), 없으면 예전 위치 */
 let a=pts[Math.floor(n*.12)],b=pts[Math.floor(n*.12)+2]||pts[0],ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
 if(fs!=null){const q=atlAt(pts,fs+(big?.05:.07));a=[q.x,q.y];ang=q.ang}
 /* 결승선: 트랙에 직각인 체크무늬 띠 */
 let fl='';if(fs!=null){const q=atlAt(pts,fs),w=big?3.4:2,rows=6,h=w*rows/2;
  let c='';for(let r=0;r<rows;r++)for(let k=0;k<2;k++)c+=`<rect x="${(k-1)*w}" y="${(r*w-h).toFixed(1)}" width="${w}" height="${w}" fill="${(r+k)%2?'#12161f':'#f4f6fb'}"/>`;
  fl=`<g class="atf" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.ang.toFixed(0)})"><title>결승선</title>${c}<rect x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" fill="none" stroke="#12161f" stroke-width=".6"/></g>`}
 const pend=fs==null&&!big&&t.id!=null&&!_atlS.has(t);if(pend)atlSchedule();
 return`<svg class="atm"${pend?` data-atl="${E(String(t.id))}|${W}|${H}|${pad}"`:''} viewBox="0 0 ${W} ${H}" role="img" aria-label="${E(t.n)} 코스 지도"><path d="${d}" class="atb" style="stroke-width:${big?14:7}"/><path d="${d}" class="atl" style="stroke-width:${big?4:2}"/><g transform="translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) rotate(${ang.toFixed(0)})"><path d="M${big?-8:-5} ${big?-7:-4}L${big?9:6} 0L${big?-8:-5} ${big?7:4}Z" class="ata"/></g>${fl}</svg>`}
function atlList(){/* 필터·정렬을 적용한 트랙 목록 */
 const q=ATL.q.trim().toLowerCase();
 let L=CIRC.filter(t=>{
  if(q&&!(t.n.toLowerCase().includes(q)||String(t.id).toLowerCase().includes(q)))return false;
  if(ATL.cont!='all'&&contOf(t)!=ATL.cont)return false;
  if(ATL.type=='perm'&&t.st)return false;if(ATL.type=='st'&&!t.st)return false;
  if(ATL.dir=='cw'&&t.dir!=1)return false;if(ATL.dir=='ccw'&&t.dir==1)return false;
  if(ATL.len=='s'&&t.km>=4.2)return false;if(ATL.len=='m'&&(t.km<4.2||t.km>=5.4))return false;if(ATL.len=='l'&&t.km<5.4)return false;
  const inCal=atlRound(t)>=0;if(ATL.cal=='in'&&!inCal)return false;if(ATL.cal=='out'&&inCal)return false;
  const r=atlRec(t);if(ATL.host=='yes'&&!r)return false;if(ATL.host=='no'&&r)return false;
  if(ATL.src=='base'&&!trkBase(t))return false;if(ATL.src=='custom'&&trkBase(t))return false;
  return true});
 const val=t=>ATL.sort=='name'?0:ATL.sort=='dist'?atlDist(t):ATL.sort=='g'?(atlRec(t)?atlRec(t).g:0):t[ATL.sort];
 const sg=ATL.desc?-1:1;
 L.sort((a,b)=>ATL.sort=='name'?sg*a.n.localeCompare(b.n,'ko'):(val(a)-val(b))*sg||a.n.localeCompare(b.n,'ko'));
 return L}
function atlCard(t){const rd=atlRound(t),r=atlRec(t),done=rd>=0&&rd<G.race,cur=rd>=0&&rd==Math.min(G.race,RACES-1)&&G.race<RACES;
 const badge=rd<0?'':`<span class="atbg ${done?'done':cur?'next':'in'}">R${rd+1}${done?' 완료':cur?' 다음':''}</span>`;
 return`<button class="atc ${ATL.sel==t.id?'sel':''} ${rd>=0?'inc':''}" data-id="${E(t.id)}" onclick="atlPick(this.dataset.id)" aria-pressed="${ATL.sel==t.id}">
  <div class="atmw">${atlMap(t,120,84,8,false)}${badge}</div>
  <div class="atn"><b>${E(t.n)}</b><span class="mut">${contName(t)} · ${t.st?'시가지':'상설'}${trkBase(t)?'':' · 사용자'}</span></div>
  <div class="ats"><span>${t.km}<small>km</small></span><span>${t.l}<small>랩</small></span><span>${t.t}<small>코너</small></span></div>
  <div class="atf mut">${t.dir==1?'↻ 시계':'↺ 반시계'} · ${r?r.g+'회 개최':'미개최'}</div></button>`}
function atlDetail(){const t=CIRC.find(x=>x.id==ATL.sel);if(!t)return'';
 const rd=atlRound(t),r=atlRec(t);
 const rec=r?`<div class="chips" style="margin:0 0 8px">${recChips(r)}</div><p class="mut" style="font-size:12px;margin:0 0 6px">${realLine(t)}</p><p class="mut" style="font-size:12px;margin:0">역대 우승: ${r.w.length?[...r.w].reverse().slice(0,8).map(x=>'S'+x.s+' '+E(x.d)).join(' · '):'–'}</p>`
  :`<p class="mut">아직 이 서킷에서 치른 레이스가 없습니다. 첫 레이스가 끝나면 베스트 랩·폴·우승 기록이 저장됩니다.</p>`;
 return`<div class="card atd"><div class="atdm">${atlMap(t,400,280,22,true)}</div><div class="atdi">
  <div class="top" style="padding:0 0 8px;margin:0 0 8px"><h2 style="margin:0">${E(t.n)}</h2><button onclick="atlPick(null)" title="상세 닫기">✕ 닫기</button></div>
  <div class="chips" style="margin:0 0 10px">${chip('코스 길이',t.km+'km','')}${chip('랩 수',t.l+'랩','레이스 거리 '+atlDist(t).toFixed(1)+'km')}${chip('코너',t.t+'개','')}${(w=>chip('타이어 마모','×'+w.w.toFixed(2),'급코너 '+Math.round(w.hi*100)+'% · 코스상 코너 '+w.cn+' · 노면 ×'+w.ab))(trackWear(t))}${(c=>chip('기후',climLabel(c.r),'평균 기온 '+c.a+'℃ · 일사량 '+Math.round(c.s*100)+'% · 주말 비 확률 '+Math.round(c.r*100)+'%'))(clim(t))}${chip('구분',t.st?'시가지':'상설','진행 '+(t.dir==1?'시계 ↻':'반시계 ↺'))}${chip('이번 시즌',rd<0?'일정 없음':'R'+(rd+1),rd<0?'':rd<G.race?'완료':'예정')}${trkBase(t)?'':chip('출처','사용자',E(t.author))}</div>
  <div class="atact"><button onclick="teOpen(ATL.sel)" title="${trkBase(t)&&!TD.dir?'원본을 고치려면 먼저 트랙 폴더를 연결하세요':'점을 옮기고 정보를 고쳐요'}">${trkBase(t)&&!TD.dir?'✏️ 복제해서 편집':'✏️ 편집'}</button><button onclick="trkExport('one',ATL.sel)">📤 이 트랙 내보내기</button>${TD.dir&&!trkBase(t)?'<button onclick="tdMove()">📁 폴더에 넣기</button>':''}${trkBase(t)&&!TD.dir?'':'<button class="danger" onclick="atlDel()">🗑 삭제</button>'}</div>
  <h3>서킷 기록</h3>${rec}</div></div>`}
function atlCtl(){const sorts=ATL_SORT.map(([k,n])=>`<button class="${ATL.sort==k?'on':''}" onclick="atlSet('sort','${k}')">${n}</button>`).join('');
 const fl=ATL_FILTER.filter(([k])=>k!='src'||CUSTOM.length).map(([k,n,o])=>`<div class="atfg"><span class="mut">${n}</span><div class="msub" style="margin:0">${o.map(([v,l])=>`<button class="${ATL[k]==v?'on':''}" onclick="atlSet('${k}','${v}')">${l}</button>`).join('')}</div></div>`).join('');
 return`<div class="atfg"><span class="mut">정렬</span><div class="msub" style="margin:0">${sorts}<button onclick="atlDesc()" title="정렬 방향 바꾸기">${ATL.desc?'↓ 내림차순':'↑ 오름차순'}</button></div></div>${fl}`}
function atlBody(){const L=atlList(),all=CIRC.length,act=ATL.q||ATL_FILTER.some(([k])=>ATL[k]!='all');
 $('#atlCtl').innerHTML=atlCtl();
 $('#atlCnt').innerHTML=`<b>${L.length}</b> / ${all}개 트랙${act?' <button onclick="atlReset()" style="padding:3px 10px;font-size:12px">필터 초기화</button>':''}`;
 $('#atlDet').innerHTML=atlDetail();
 $('#atlGrid').innerHTML=L.length?L.map(atlCard).join(''):'<p class="mut" style="grid-column:1/-1;padding:20px;text-align:center">조건에 맞는 트랙이 없습니다.</p>'}
function atlSet(k,v){ATL[k]=v;atlBody()}
function atlDesc(){ATL.desc=!ATL.desc;atlBody()}
function atlPick(id){ATL.sel=(id==null||id===ATL.sel)?null:id;atlBody();if(ATL.sel){const d=$('#atlDet');if(d)d.scrollIntoView({block:'nearest',behavior:'smooth'})}}
function atlReset(){ATL.q='';ATL_FILTER.forEach(([k])=>ATL[k]='all');const s=$('#atlQ');if(s)s.value='';atlBody()}
function viewAtlas(){ensure();
 $('#app').innerHTML=`<div class="top"><h1>트랙 도감</h1><div id="atlHd" class="mut"></div></div>
 <div class="card attool" id="atlTool"></div><div id="atlImp"></div>
 <div id="atlDet"></div>
 <div class="card"><div class="atq"><input id="atlQ" type="search" placeholder="트랙 이름 검색" value="${E(ATL.q)}" oninput="ATL.q=this.value;atlBody()" aria-label="트랙 이름 검색"><span id="atlCnt" class="mut"></span></div><div id="atlCtl" class="atctl"></div></div>
 <div id="atlGrid" class="atg"></div>`;
 injectNav('atlas');atlHd();atlImpRender();atlBody()}

/* ---------- 트랙 가져오기 · 내보내기 화면 (Phase 0-B 2차 ③, 로직은 js/trackio.js) ---------- */
function atlHd(){const h=$('#atlHd'),tl=$('#atlTool');if(!h||!tl)return;
 h.textContent=`트랙 ${CIRC.length}개 (기본 ${BASE_T.length} · 사용자 ${CUSTOM.length}) · 이번 시즌 일정 ${G.cal.length}곳 · 개최 경험 ${CIRC.filter(t=>atlRec(t)).length}곳`;
 tl.innerHTML=`<div class="atq" style="margin:0"><b>트랙 데이터</b><button onclick="tdConnect()" title="게임 폴더(index.html 이 있는 곳)를 고르면 편집·삭제가 파일에 바로 저장돼요">${TD.dir?'📁 폴더 연결됨':'📁 트랙 폴더 연결'}</button><button class="big" onclick="teNew()" title="점을 찍거나 자유롭게 그려서 새 서킷을 만들어요">✏️ 새 트랙 만들기</button><button onclick="atlImpPick()">📥 JSON 가져오기</button><button onclick="trkExport('all')">📤 전체 내보내기</button><button onclick="trkExport('custom')" ${CUSTOM.length?'':'disabled'}>📤 사용자 트랙만</button><button onclick="trkSample()">📄 작성 예시 받기</button></div>
 <details class="athelp"><summary>트랙 파일 형식 안내</summary><div class="mut"><p>직접 만들려면 위의 ✏️ 새 트랙 만들기(트랙 에디터)를 쓰세요. 아래는 JSON 파일로 가져올 때의 형식이에요. JSON 파일 하나에 트랙 여러 개를 담을 수 있어요. 트랙 1개 객체나 트랙 배열만 있어도 됩니다. 가져오기 전에 검사 결과를 먼저 보여 주고, 통과한 트랙만 골라서 넣어요.</p>
 <pre>{"version":1,"tracks":[{
 "id":"my-circuit",      영문 소문자·숫자·하이픈 2~40자 (고유, 기본 트랙 id와 겹치면 안 됨)
 "name":"내 서킷",        1~30자 (고유 — 서킷 기록이 이름 기준이라 겹치면 안 됨)
 "km":4.2,               코스 길이 ${TRK_LIM.km[0]}~${TRK_LIM.km[1]}
 "laps":10,              랩 수 정수 ${TRK_LIM.laps[0]}~${TRK_LIM.laps[1]}
 "corners":12,           코너 수 정수 ${TRK_LIM.corners[0]}~${TRK_LIM.corners[1]} (표시용)
 "dir":1,                1 시계 / -1 반시계 (점 순서와 다르면 점 순서에 맞춰요)
 "street":false,         시가지 여부 (생략하면 false)
 "abrasion":1.0,         노면 거칠기 ${TRK_LIM.abrasion[0]}~${TRK_LIM.abrasion[1]} — 클수록 타이어가 빨리 닳아요 (생략하면 1.0, 기본 트랙은 0.7~1.3)
 "climate":{"air":22,"sun":0.5,"rain":0.2},   기후 (생략 가능) — air 평균 기온 ${TRK_LIM.climate.air[0]}~${TRK_LIM.climate.air[1]}℃, sun 일사량 ${TRK_LIM.climate.sun[0]}~${TRK_LIM.climate.sun[1]}, rain 레이스 주말에 비가 올 확률 ${TRK_LIM.climate.rain[0]}~${TRK_LIM.climate.rain[1]} (건조 지역 0.02, 다습 지역 0.4 이상)
 "author":"me",          작성자 1~24자 (생략하면 custom)
 "points":[[x,y],…]      닫힌 코스를 따라가는 점 ${TRK_LIM.pts[0]}~${TRK_LIM.pts[1]}개, 마지막 점에서 첫 점으로 자동 연결
}]}</pre><p>가져온 트랙은 이 브라우저에 저장되고 다음 시즌부터 일정 후보에 들어가요. 이번 시즌 일정은 바뀌지 않아요. 세이브 파일에는 트랙 데이터가 들어가지 않으므로 다른 기기에서 쓰려면 트랙 파일도 같이 옮겨 주세요.</p></div></details>`}
function atlImpPick(){let f=document.getElementById('tfile');if(!f){f=document.createElement('input');f.type='file';f.id='tfile';f.accept='.json,application/json';f.style.display='none';document.body.appendChild(f)}
 f.value='';f.onchange=()=>{const fl=f.files&&f.files[0];if(fl)atlImpRun(fl)};f.click()}
async function atlImpRun(file){
 const st=ATL.imp={file:file.name,busy:true,p:[0,0]};atlImpRender();
 let text;try{text=await file.text()}catch(e){ATL.imp={file:file.name,fatal:'파일을 읽을 수 없어요'};atlImpRender();return}
 const r=await trkAnalyze(text,(i,n)=>{if(ATL.imp===st){st.p=[i,n];atlImpRender()}});
 if(ATL.imp!==st)return;/* 도중에 닫음 */
 ATL.imp=r.fatal?{file:file.name,fatal:r.fatal}:{file:file.name,items:r.items,sel:new Set(r.items.filter(x=>x.status=='new').map(x=>x.i))};
 atlImpRender()}
const ATL_ST={new:['새 트랙','ok'],replace:['덮어쓰기','wr'],same:['동일 · 건너뜀','mut'],error:['오류','er']};
function atlImpRow(it,sel){const t=it.t||null,h=it.head||{},pv=t?t.points:it.pv,can=it.status=='new'||it.status=='replace',[sl,sc]=ATL_ST[it.status];
 const map=pv?atlMap({n:h.name||'트랙',p:pv.flatMap(q=>q)},84,58,6,false):'<div class="atph">미리보기 없음</div>';
 const meta=t?`${t.km}km · ${t.laps*LAPX}랩 · ${t.corners}코너 · ${t.dir==1?'↻ 시계':'↺ 반시계'} · ${t.street?'시가지':'상설'}${it.build?` · 코스 생성 확인됨(코너 ${it.build.corners} · DRS ${it.build.drs})`:''}`:'';
 const msgs=[...it.errors.map(m=>`<li class="er">${E(m)}</li>`),...it.warns.map(m=>`<li class="wr">${E(m)}</li>`),...(it.note?[`<li class="mut">${E(it.note)}</li>`]:[])].join('');
 return`<div class="atir ${it.status}"><label class="atick"><input type="checkbox" ${can?'':'disabled'} ${sel.has(it.i)?'checked':''} onchange="atlImpTog(${it.i})" aria-label="${E(h.name||'트랙')} 선택"></label><div class="atim">${map}</div>
 <div class="ati"><div><b>${E(h.name||'(이름 없음)')}</b> <span class="mut">${E(h.id||'')}</span> <span class="atst ${sc}">${sl}</span></div>${meta?`<div class="mut" style="font-size:12px">${meta}</div>`:''}${msgs?`<ul class="atmsg">${msgs}</ul>`:''}</div></div>`}
function atlImpRender(){const box=$('#atlImp');if(!box)return;const m=ATL.imp;
 if(!m){box.innerHTML='';return}
 let body;
 if(m.busy)body=`<p class="mut">검사하는 중… ${m.p[1]?`${m.p[0]+1} / ${m.p[1]}`:''}</p>`;
 else if(m.fatal)body=`<p class="er">${E(m.fatal)}</p><div class="atq" style="margin:0"><button onclick="atlImpClose()">닫기</button></div>`;
 else if(m.done)body=`<p class="ok">${E(m.done)}</p><div class="atq" style="margin:0"><button onclick="atlImpClose()">닫기</button></div>`;
 else{const c=s=>m.items.filter(x=>x.status==s).length,n=m.sel.size;
  body=`<p class="mut" style="margin-top:0">${m.items.length}개 항목 — 새 트랙 <b>${c('new')}</b> · 덮어쓰기 <b>${c('replace')}</b> · 동일 ${c('same')} · 오류 <b class="${c('error')?'er':''}">${c('error')}</b>. 오류가 있는 항목은 가져올 수 없어요. 덮어쓰기는 직접 체크해야 해요.</p>
  <div class="atimp-list">${m.items.map(it=>atlImpRow(it,m.sel)).join('')}</div>
  <div class="atq" style="margin:10px 0 0"><button class="big" ${n?'':'disabled'} onclick="atlImpGo()">선택한 ${n}개 가져오기</button><button onclick="atlImpAll(true)">가능한 것 모두 선택</button><button onclick="atlImpAll(false)">선택 해제</button><button onclick="atlImpClose()">취소</button></div>`}
 box.innerHTML=`<div class="card atimp"><div class="top" style="padding:0 0 8px;margin:0 0 8px"><h3 style="margin:0">가져오기 검사 결과 <span class="mut" style="font-weight:400">${E(m.file||'')}</span></h3></div>${body}</div>`}
function atlImpTog(i){const s=ATL.imp&&ATL.imp.sel;if(!s)return;s.has(i)?s.delete(i):s.add(i);atlImpRender()}
function atlImpAll(on){const m=ATL.imp;if(!m||!m.items)return;m.sel=new Set(on?m.items.filter(x=>x.status=='new'||x.status=='replace').map(x=>x.i):[]);atlImpRender()}
function atlImpClose(){ATL.imp=null;atlImpRender()}
function atlImpGo(){const m=ATL.imp;if(!m||!m.items||!m.sel.size)return;
 const pick=m.items.filter(x=>m.sel.has(x.i)&&x.t);
 try{const r=trkApply(pick.map(x=>x.t));
  ATL.imp={file:m.file,done:`${r.add?`새 트랙 ${r.add}개`:''}${r.add&&r.rep?' · ':''}${r.rep?`덮어쓰기 ${r.rep}개`:''}를 가져왔어요. 이번 시즌 일정은 그대로고, 다음 시즌 일정부터 후보에 들어가요.`};
  ATL.sel=pick[0].t.id}
 catch(e){alert(e.message);return}
 atlHd();atlImpRender();atlBody()}
async function atlDel(){const t=CIRC.find(x=>x.id==ATL.sel);if(!t)return;const file=trkBase(t);if(file&&!TD.dir)return;
 if(G.cal.includes(t.id)){alert(`"${t.n}"은(는) 이번 시즌 일정에 들어 있어서 지울 수 없어요. 이번 시즌이 끝난 뒤에 지워 주세요.`);return}
 if(file&&BASE_T.length<=Math.max(RACES,TD_MIN)){alert(`트랙 폴더에는 최소 ${Math.max(RACES,TD_MIN)}개가 남아 있어야 해요.`);return}
 if(!confirm(`${file?'폴더의':'사용자'} 트랙 "${t.n}"을(를) 삭제할까요?${file?'\n\n· data/tracks/'+t.id+'.json 파일이 지워져요.':''}\n\n· 이 서킷의 기록(베스트 랩 등)은 세이브에 남지만 도감·기록실에서는 보이지 않아요.\n· 다른 저장 슬롯의 일정에 들어 있으면 불러올 때 다른 트랙으로 자동 교체돼요.\n· 지우기 전에 "이 트랙 내보내기"로 백업할 수 있어요.`))return;
 try{if(file)await tdRemove(t.id);else trkRemove(t.id)}catch(e){alert(e.message);return}
 ATL.sel=null;if(!CUSTOM.length)ATL.src='all';atlHd();atlBody()}
