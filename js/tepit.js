/* ---------- 트랙 에디터: 피트 길 노드 편집 (tepit.js) ----------
   '시작선·피트' 도구에서 피트 길을 누르면 노드가 생기고, 끌어서 모양을 바꾼다. 우클릭하면 삭제.
   노드 = [시작선 기준 거리 s, 도로 중심에서 옆 거리]. 차고 앞 구간은 차가 서야 해서 고정이다. */
const tePitPath=()=>TE.pit?.path||[];
function tePitOwn(){const P=tePitPos();if(!TE.pit?.path||TE.pit.in==null)TE.pit={...TE.pit,in:Math.round(P.a),out:Math.round(P.z),box:Math.round(P.c),...(P.side<0?{side:-1}:{}),path:[...tePitPath()]};return TE.pit.path}
/* 화면 점 w → 가장 가까운 [s, 옆 거리] */
function tePitNodeAt(w){const T=TE.build.pit,P=tePitPos();let best=null,bd=1e18;
 for(let i=0;i<T.S.length;i++){const s=-T.TL/2+i*T.step;if(s<P.a||s>P.z)continue;const[x,y,nx,ny]=T.S[i],
  o=Math.max(48,Math.min(220,((w[0]-x)*nx+(w[1]-y)*ny)/(nx*nx+ny*ny||1)*P.side)),d=(x+nx*o*P.side-w[0])**2+(y+ny*o*P.side-w[1])**2;if(d<bd){bd=d;best=[Math.round(s),Math.round(o)]}}
 return best}
function tePitClearPath(){if(!TE.pit?.path)return;tePush();const p={...TE.pit};delete p.path;TE.pit=p;teAfter(false)}
{const svg=tePitSvg;tePitSvg=function(B,k){const base=svg(B,k);if(TE.tool!=='start'||!B.pit)return base;const T=B.pit,P=tePitPos();
  const d=tePitD(T,P);
  const hit=`<path data-pl="1" d="${d}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="14" vector-effect="non-scaling-stroke" style="cursor:copy"/>`;
  const dots=tePitPath().map((q,i)=>{const[x,y]=tePitAt(T,q[0],q[1]*P.side);return`<circle data-pn="${i}" cx="${x}" cy="${y}" r="${7*k}" fill="#0e1526" stroke="#6fe7ff" stroke-width="2.5" vector-effect="non-scaling-stroke" style="cursor:grab"/>`}).join('');
  return hit+base+dots}}
{const down=teDown;teDown=function(e){const a=n=>e.target.getAttribute&&e.target.getAttribute(n);
  if(!teAlive()||TE.tool!=='start'||(a('data-pn')==null&&a('data-pl')==null))return down(e);if(e.button!==0)return;
  teVB();e.currentTarget.setPointerCapture(e.pointerId);tePush();const L=tePitOwn();let i=a('data-pn');
  if(i==null){const q=tePitNodeAt(teW(e));if(!q||L.length>=30)return;i=L.push(q)-1}
  TE.drag={type:'pn',i:+i};teDraw()}}
{const move=teMove;teMove=function(e){const d=TE&&TE.drag;if(!d||d.type!=='pn')return move(e);const q=tePitNodeAt(teW(e));if(q){TE.pit.path[d.i]=q;teDraw()}}}
{const up=teUp;teUp=function(e){if(!TE?.drag||TE.drag.type!=='pn')return up(e);TE.drag=null;teAfter(false)}}
{const ctx=teCtx;teCtx=function(e){const i=e.target.getAttribute&&e.target.getAttribute('data-pn');if(i==null||!teAlive())return ctx(e);
  e.preventDefault();tePush();tePitOwn().splice(+i,1);if(!TE.pit.path.length)delete TE.pit.path;teAfter(false)}}
{const render=teSpRender;teSpRender=function(){render();const el=$('#teSp');if(!el||!TE.build?.ok)return;
  el.insertAdjacentHTML('afterbegin',`<div class="tesp"><b>🛣 피트 길 모양</b> <span class="mut">노드 ${tePitPath().length}개</span><p class="mut">🏁 도구에서 하늘색 피트 길을 눌러 끌면 노드가 생겨요. 우클릭하면 삭제. 차고 앞 구간은 고정이고, 차가 따라갈 수 있게 급한 꺾임은 완만하게 다듬어요.</p><div class="tetb"><button onclick="teTool('start')">🏁 길 편집하기</button><button onclick="tePitClearPath()" ${tePitPath().length?'':'disabled'}>기본 모양으로</button></div></div>`)}}
