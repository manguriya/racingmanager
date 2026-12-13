/* ---------- 트랙 에디터: 🅿 시설 · 울타리 ----------
   게임이 만드는 배치를 그대로 계산해 보여 주고, 건물·주차장·광장·헬리패드를 옮기기/돌리기/추가/삭제, 울타리 꼭짓점을 고친다.
   TE.venue = {v: 자동 배치 번호, items: 직접 배치, fence: 직접 고친 울타리} (좌표는 코스 점 좌표, null = 전부 자동) */
const TV_KIND=[['hall:media','미디어 센터'],['hall:hosp','호스피탈리티'],['hall:med','의무실'],['hall:admin','운영동'],['hall:tower','관제탑'],['lot:customer','고객 주차장'],['lot:staff','직원 주차장'],['lot:vip','VIP 주차장'],['plaza:fan','팬존'],['plaza:market','마켓 광장'],['plaza:fountain','분수 광장'],['heli:','헬리패드']];
const tvCopy=o=>JSON.parse(JSON.stringify(o));
const tvKey=()=>JSON.stringify([TE.pts,TE.pit,TE.stands,TE.st,TE.br.length,TE.venue,TE.m.biome,TE.m.paint.length,TE.m.street,TE.m.sh]);
const tvItems=()=>TE.venue?.items??TE.vlay?.items??[],tvFence=()=>TE.venue?.fence??TE.vlay?.fence??[];
function teVenueCalc(){const c=teCheck();if(!c.x.pv)throw new Error('코스 점이 아직 부족해요');if(!G||!G.teams||!G.teams.length)throw new Error('게임 데이터가 없어요');
 const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,G.cal],r=c.raw,br=teBrR(),sh=Math.max(0,Math.min(1,Number(TE.m.sh)||0));
 const bt={id:'te-preview',name:'preview',km:Number(TE.m.km)||4,laps:1,corners:0,dir:1,street:!!TE.m.street,biome:TE.m.biome,paint:TE.m.paint,abrasion:1,sharp:sh,climate:null,author:'custom',bridges:teBrOk(br)?br:[],points:c.x.pv,...(r.start!=null?{start:r.start}:{}),...(r.pit?{pit:r.pit}:{}),...(r.stands?{stands:r.stands}:{}),...(r.venue?{venue:r.venue}:{})};
 try{CIRC=[trackToLegacy(bt)];buildTrack(0);G.cal=G.cal.slice();G.cal[G.race%RACES]='te-preview';
  const V=vnLayout(),sc=TNF||1,p=q=>[teR(q[0]/sc),teR(q[1]/sc)];
  return{sc,items:V.sites.map(s=>({k:s.kind,x:teR(s.x/sc),y:teR(s.y/sc),a:Math.round(s.a*1000)/1000,...(s.hall?{n:s.hall.n}:{}),...(s.role?{role:s.role}:{}),...(s.pk?{pk:s.pk}:{})})),
   fence:V.loops.map(P=>P.map(p)),roads:V.roads.concat(V.links,V.spurs).map(P=>P.map(p)),gates:V.gates.map(g=>p([g.x,g.y]))}}
 finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,G.cal]=keep}}
let _tvT=0;
function tvRefresh(){if(TE.tool!=='venue')return;if(TE.vlay&&TE.vlay.key===tvKey())return;clearTimeout(_tvT);
 _tvT=setTimeout(()=>{if(!teAlive()||TE.tool!=='venue'||TE.drag)return;try{TE.vlay={...teVenueCalc(),key:tvKey()};TE.verr=''}catch(e){console.warn(e);TE.vlay={key:tvKey(),items:[],fence:[],roads:[],gates:[],sc:1};TE.verr=e.message}teDraw();tvPanel()},60)}
function tvSvg(){const L=TE.vlay;if(!L)return'';const k=TE.vb.k,nx='vector-effect="non-scaling-stroke"',path=P=>'M'+P.map(p=>p.join(' ')).join('L');let o='';
 for(const P of L.roads)o+=`<path d="${path(P)}" fill="none" stroke="#8a93a5" stroke-width="2" opacity=".7" ${nx}/>`;
 tvFence().forEach((P,l)=>{o+=`<path d="${path(P)}Z" fill="#4cc38a" fill-opacity=".05" stroke="#e8e2d4" stroke-width="2" ${nx}/>`;
  P.forEach((p,i)=>{const q=P[(i+1)%P.length];o+=`<circle data-m="${l}.${i}" cx="${(p[0]+q[0])/2}" cy="${(p[1]+q[1])/2}" r="${4*k}" fill="#e8e2d4" opacity=".45"/><circle data-f="${l}.${i}" cx="${p[0]}" cy="${p[1]}" r="${5.5*k}" fill="#0e1526" stroke="#e8e2d4" ${nx}/>`})});
 for(const g of L.gates)o+=`<circle cx="${g[0]}" cy="${g[1]}" r="${6*k}" fill="#f5b942"/>`;
 tvItems().forEach((q,i)=>{const s=vnItem(q),w=s.w/L.sc,h=s.h/L.sc,on=i===TE.vsel,col={hall:'#b4442f',lot:'#5d7fb0',plaza:'#b9a86a',heli:'#e8e8e4'}[q.k],id=q.k+':'+(q.n||q.role||q.pk||''),nm=(TV_KIND.find(t=>t[0]===id)||['',''])[1];
  o+=`<g transform="translate(${q.x} ${q.y}) rotate(${q.a*180/Math.PI})" style="cursor:move"><rect data-v="${i}" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" fill="${col}" fill-opacity="${on?.85:.55}" stroke="${on?'#fff':col}" stroke-width="${on?2:1}" ${nx}/>`+
   (on?`<path d="M${w/2} 0h${22*k}" stroke="#fff" ${nx}/><circle data-r="${i}" cx="${w/2+22*k}" cy="0" r="${7*k}" fill="#fff" style="cursor:grab"/>`:'')+`</g>`+(on?`<text x="${q.x}" y="${q.y-h/2-8*k}" font-size="${12*k}" fill="#fff" text-anchor="middle">${nm}</text>`:'')});
 return o}
/* 편집: 자동 배치를 처음 손대는 순간 직접 배치로 바꾼다 */
function tvOwn(key){const v=TE.venue||(TE.venue={});if(!v[key])v[key]=tvCopy(key==='items'?tvItems():tvFence());return v[key]}
function tvDone(){teTouch();teDraw();tvPanel()}
function tvEdit(fn){if(!TE.vlay)return;tePush();fn();tvDone()}
function tvDel(){if(TE.vsel>=0)tvEdit(()=>{tvOwn('items').splice(TE.vsel,1);TE.vsel=-1})}
function tvTurn(d){if(TE.vsel>=0)tvEdit(()=>{const q=tvOwn('items')[TE.vsel];q.a=Math.round((q.a+d*Math.PI/180)*1000)/1000})}
function tvAdd(){const[k,t]=$('#tvKind').value.split(':');if(TE.tool!=='venue')teTool('venue');tvEdit(()=>{const L=tvOwn('items');if(L.length>=80)return;L.push({k,x:teR(TE.view.cx),y:teR(TE.view.cy),a:0,...(t?{[k==='hall'?'n':k==='lot'?'role':'pk']:t}:{})});TE.vsel=L.length-1})}
function tvAuto(what){tePush();const v={...(TE.venue||{})};if(what==='new'){v.v=((v.v||0)+1)%1000;delete v.items;delete v.fence}else if(what==='fence')delete v.fence;else{delete v.v;delete v.items;delete v.fence}
 TE.venue=Object.keys(v).length?v:null;if(TE.tool!=='venue')teTool('venue');TE.vsel=-1;tvDone()}
function tvPanel(){const el=$('#tvP');if(!el)return;const v=TE.venue||{},on=TE.tool==='venue',dis=c=>c?'disabled':'';
 el.innerHTML=`<p class="mut">건물·주차장 <b>${v.items?'직접 배치':'자동'}</b> · 울타리 <b>${v.fence?'직접 고침':'자동'}</b>${TE.verr?` <span class="er">${E(TE.verr)}</span>`:''}<br>네모를 끌면 이동, 선택 후 흰 점을 끌면 회전(R: 15°), Delete 삭제. 울타리 동그라미를 끌어 고치고, 선 가운데 점을 끌면 꼭짓점이 늘고, 우클릭하면 지워요. 노란 점은 출입구예요.</p>
 <div class="tetb"><button onclick="teTool('venue')" class="${on?'on':''}">🅿 배치 보기·고치기</button><button onclick="tvAuto('new')">🎲 새 배치</button><button onclick="tvAuto('fence')" ${dis(!v.fence)}>울타리 다시 자동</button><button onclick="tvAuto('all')" ${dis(!TE.venue)}>전부 기본으로</button></div>
 <div class="tetb" style="margin-top:6px"><select id="tvKind">${TV_KIND.map(t=>`<option value="${t[0]}">${t[1]}</option>`).join('')}</select><button onclick="tvAdd()">＋ 추가</button><button onclick="tvTurn(15)" ${dis(TE.vsel<0)}>⟳ 회전</button><button onclick="tvDel()" ${dis(TE.vsel<0)}>🗑 삭제</button></div>`}
{const mount=teMount;teMount=function(fit){mount(fit);const u=$('#teUndo');if(u)u.insertAdjacentHTML('beforebegin',`<button id="teT_venue" class="${TE.tool==='venue'?'on':''}" onclick="teTool('venue')" title="울타리·주차장·건물 배치 보기와 편집">🅿 시설</button>`);
  const br=$('#teSp');if(br)br.closest('.card').insertAdjacentHTML('afterend','<div class="card"><h3>시설 · 주차장 · 울타리</h3><div id="tvP"></div></div>');tvPanel();teDraw()}}
{const tool=teTool;teTool=function(t){TE.vsel=-1;tool(t);const b=$('#teT_venue');if(b)b.classList.toggle('on',t==='venue');tvPanel()}}
{const draw=teDraw;teDraw=function(){draw();if(!teAlive()||TE.tool!=='venue')return;$('#teSv').insertAdjacentHTML('beforeend',tvSvg());
  const el=$('#teInfo');if(el)el.innerHTML=TE.vlay&&TE.vlay.key===tvKey()?'빈 곳을 끌면 화면 이동, 휠로 확대/축소. 편집 방법은 오른쪽 "시설 · 주차장 · 울타리" 칸에 있어요.':'시설 배치를 계산하는 중…';if(!TE.drag)tvRefresh()}}
{const down=teDown;teDown=function(e){if(!teAlive()||TE.tool!=='venue')return down(e);if(e.button===2)return;const sv=e.currentTarget;teVB();sv.setPointerCapture(e.pointerId);
  const a=n=>e.target.getAttribute&&e.target.getAttribute(n),w=teW(e),base={sx:e.clientX,sy:e.clientY,w};
  if(e.button===0&&a('data-r')!=null){TE.drag={...base,type:'tvr',i:+a('data-r'),pre:teSS()};return}
  if(e.button===0&&a('data-v')!=null){const i=+a('data-v'),q=tvItems()[i];TE.vsel=i;TE.drag={...base,type:'tvi',i,x:q.x,y:q.y,pre:teSS()};teDraw();tvPanel();return}
  const f=a('data-f')??a('data-m');if(e.button===0&&f!=null){const[l,i]=f.split('.').map(Number);TE.drag={...base,type:'tvf',l,i,mid:a('data-f')==null,pre:teSS()};return}
  TE.vsel=-1;TE.drag={type:'pan',sx:e.clientX,sy:e.clientY,cx:TE.view.cx,cy:TE.view.cy,k:TE.vb.k};teDraw();tvPanel()}}
{const move=teMove;teMove=function(e){const d=TE&&TE.drag;if(!d||!String(d.type).startsWith('tv'))return move(e);
  if(!d.moved){if(Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<3)return;d.moved=true;TE.undo.push(d.pre);if(TE.undo.length>TEC.undo)TE.undo.shift();TE.redo=[];
   if(d.type==='tvf'){const P=tvOwn('fence')[d.l];if(d.mid){P.splice(d.i+1,0,[...P[d.i]]);d.i++}}else tvOwn('items')}
  const w=teW(e);if(d.type==='tvf')TE.venue.fence[d.l][d.i]=teSn(w);else{const q=TE.venue.items[d.i];if(d.type==='tvr')q.a=Math.round(Math.atan2(w[1]-q.y,w[0]-q.x)*1000)/1000;else{const p=teSn([d.x+w[0]-d.w[0],d.y+w[1]-d.w[1]]);q.x=p[0];q.y=p[1]}}teDraw()}}
{const up=teUp;teUp=function(e){const d=TE&&TE.drag;if(!d||!String(d.type).startsWith('tv'))return up(e);TE.drag=null;if(d.moved)tvDone()}}
{const ctx=teCtx;teCtx=function(e){if(!teAlive()||TE.tool!=='venue')return ctx(e);e.preventDefault();const f=e.target.getAttribute&&e.target.getAttribute('data-f');if(f==null)return;const[l,i]=f.split('.').map(Number);
  if(tvFence()[l].length>3)tvEdit(()=>tvOwn('fence')[l].splice(i,1))}}
{const key=teKeyDown;teKeyDown=function(e){if(!teAlive()||TE.tool!=='venue'||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return key(e);
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();tvDel();return}if(e.key==='r'||e.key==='R'){tvTurn(e.shiftKey?-15:15);return}if(e.key.startsWith('Arrow'))return;key(e)}}
/* 코스 모양을 통째로 바꾸면 직접 배치는 맞지 않으므로 자동으로 되돌린다 (되돌리기로 함께 복구) */
{const reset=fn=>function(){const before=TE.undo[TE.undo.length-1],r=fn.apply(this,arguments);if(TE.undo[TE.undo.length-1]!==before&&(TE.venue?.items||TE.venue?.fence)){TE.venue=TE.venue.v?{v:TE.venue.v}:null;tvDone()}return r};
 teFlip=reset(teFlip);teRot=reset(teRot);teTpl=reset(teTpl);teClear=reset(teClear);teStrokeDone=reset(teStrokeDone)}
