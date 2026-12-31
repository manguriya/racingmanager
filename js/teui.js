/* ---------- 트랙 에디터: 옵션 메뉴를 탭으로 정리 (teui.js) ----------
   화면을 새로 만들지 않고, 만들어진 항목(id·이벤트 그대로)을 탭 안으로 옮기기만 한다. 이 파일을 index.html 에서 빼면 예전 배치로 돌아간다. */
const TEUI={tab:'info',tabs:[['info','📋','정보'],['drive','🌦','주행·날씨'],['course','🏁','코스·피트'],['land','🌳','조경·시설']],tool:{feat:'course',venue:'land',paint:'land',start:'course',stand:'course',corner:'course'}};
function teuiTab(k){TEUI.tab=k;const s=document.querySelector('.ted-side');if(!s)return;
 s.querySelectorAll('.teui-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
 s.querySelectorAll('.teui-pane').forEach(p=>p.hidden=p.dataset.k!==k);
 const body=s.querySelector('.teui-body');if(body)body.scrollTop=0}
function teuiBuild(){const side=document.querySelector('.ted-side');if(!side||side.querySelector('.teui-tabs'))return;
 const card=id=>{const e=document.getElementById(id);return e&&e.closest('.card')};
 const info=card('teName'),br=card('teBr'),sp=card('teSp'),venue=card('tvP'),ft=card('teFt'),chk=card('teMsg');if(!info||!chk)return;
 const bar=document.createElement('div');bar.className='teui-tabs';
 bar.innerHTML=TEUI.tabs.map(([k,ic,n])=>`<button type="button" data-k="${k}" onclick="teuiTab('${k}')"><i>${ic}</i>${n}</button>`).join('');
 const body=document.createElement('div');body.className='teui-body';
 const pane=Object.fromEntries(TEUI.tabs.map(([k])=>{const p=document.createElement('div');p.className='teui-pane';p.dataset.k=k;body.append(p);return[k,p]}));
 /* 기본 정보 카드의 줄(이름표+입력칸)을 성격별 카드로 나눈다 */
 const box=(k,title)=>{const c=document.createElement('div');c.className='card';c.innerHTML=`<h3>${title}</h3><div class="tef"></div>`;pane[k].append(c);return c.querySelector('.tef')};
 const move=(to,el)=>{if(!el)return;let cell=el;while(cell.parentElement&&!cell.parentElement.classList.contains('tef'))cell=cell.parentElement;const lab=cell.previousElementSibling;if(lab)to.append(lab,cell)};
 const q=s=>info.querySelector(s),drive=box('drive','주행 특성 · 기후'),land=box('land','배경 · 지형');
 land.classList.add('wide');
 move(drive,q('#teAb'));move(drive,q('#teSh'));move(drive,q('#teAir'));
 move(land,q('.teBio'));move(land,q('[oninput*="teBrushSize"]'));
 pane.info.append(info);
 if(ft)pane.course.append(ft);if(sp)pane.course.append(sp);if(br)pane.course.append(br);if(venue)pane.land.append(venue);
 chk.classList.add('teui-save');
 side.replaceChildren(bar,body,chk);
 /* 모양 변형 도구는 접어 둔다 */
 const rev=document.querySelector('.ted-main [onclick="teRev()"]');
 if(rev){const row=rev.parentElement,d=document.createElement('details');d.className='athelp teui-shape';d.innerHTML='<summary>🛠 모양 변형 (뒤집기 · 회전 · 점 다시 배치 · 템플릿 · 지우기)</summary>';row.before(d);d.append(row)}
  const rc=document.createElement('div');rc.className='card';rc.innerHTML='<h3>안전지대 스타일</h3><div class="tetb" id="teRoSt"></div><p class="mut">트랙 미리보기에서 확인할 수 있어요. 시가지 서킷은 적용되지 않아요.</p>';pane.land.prepend(rc);teuiRo();
  const cc=document.createElement('div');cc.className='card';cc.innerHTML='<h3>서킷 색</h3><div id="teCol"></div><p class="mut">＋ － 로 색 개수를 바꿔요. 🎬 트랙 미리보기에서 확인하고 저장하세요.</p>';rc.after(cc);teuiCol();
 teuiTab(TEUI.tab)}
{const mount=teMount;teMount=function(fit){mount(fit);teuiBuild()}}
function teuiRo(){const el=document.getElementById('teRoSt');if(el)el.innerHTML=[['','자동'],...Object.entries(RO_STYLE).map(([k,v])=>[k,v.n])].map(([k,n])=>`<button type="button" class="${(TE.m.roStyle||'')===k?'on':''}" onclick="TE.m.roStyle='${k}';teuiRo()">${n}</button>`).join('')}
{const tool=teTool;teTool=function(t){tool(t);if(TEUI.tool[t]&&TEUI.tab!==TEUI.tool[t])teuiTab(TEUI.tool[t])}}

/* ---------- 서킷 색 편집: 타이어·방호벽(b) · 연석(k) · 도색 띠(c) ---------- */
const teColNow=()=>trkCol(String(TE.id||TE.m.id||'').replace(/-(copy|edit).*$/,''),TE.m.colors);
function teuiCol(){const el=document.getElementById('teCol');if(!el)return;const L=teColNow();
 el.innerHTML=[['b','타이어·방호벽',1],['k','연석',1],['c','도색 띠',0]].map(([g,n,min])=>`<div class="tetb"><span>${n}</span>${L[g].map((v,i)=>`<input type="color" value="${v}" aria-label="${n} ${i+1}" onchange="teColSet('${g}',${i},this.value)">`).join('')}<button type="button" onclick="teColAdd('${g}')" ${L[g].length<3?'':'disabled'}>＋</button><button type="button" onclick="teColDel('${g}')" ${L[g].length>min?'':'disabled'}>－</button></div>`).join('')+'<button type="button" onclick="TE.m.colors=null;teColDone()">기본 색으로</button>'}
function teColEdit(g,fn){const a=[...teColNow()[g]];fn(a);TE.m.colors={...TE.m.colors,[g]:a};teColDone()}
const teColSet=(g,i,v)=>teColEdit(g,a=>a[i]=v),teColAdd=g=>teColEdit(g,a=>a.push('#ffffff')),teColDel=g=>teColEdit(g,a=>a.pop());
function teColDone(){TE.dirty=true;teuiCol();teMsgRender()}
