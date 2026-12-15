/* 안전지대(자갈·아스팔트) 노드 편집. TE.runoff=[{side, kind:'g'|'a', pts:[[s, 중심선에서 바깥 끝 거리],…]}] */
const teRo=()=>TE.runoff||(TE.runoff=[]);
/* 화면 좌표 → [s, 중심선 옆 거리(부호=쪽)] */
function teRoAt(w,prev){const T=TE.build.pit;let b=null,bd=1e18;for(let i=0;i<T.S.length;i++){const s=-T.TL/2+i*T.step;if(prev!=null&&Math.abs(sWrap(s-prev,T.TL))>300)continue;const p=T.S[i],d=(p[0]-w[0])**2+(p[1]-w[1])**2;if(d<bd){bd=d;b=[s,((w[0]-p[0])*p[2]+(w[1]-p[1])*p[3])/(p[2]*p[2]+p[3]*p[3]||1)]}}return b}
const teRoD=v=>Math.round(Math.max(60,Math.min(260,v)));
function teRoSvg(B,k){const T=B.pit;if(!T)return'';const ed=TE.tool==='ro',nx='vector-effect="non-scaling-stroke"';let o='';
 (TE.runoff||[]).forEach((z,n)=>{const col=z.kind==='a'?'#9aa3b2':'#e0c27a',A=[],C=[],P=z.pts;
  for(let i=1;i<P.length;i++)for(let j=0;j<=12;j++){const t=j/12,s=P[i-1][0]+(P[i][0]-P[i-1][0])*t,d=P[i-1][1]+(P[i][1]-P[i-1][1])*t;C.push(tePitAt(T,sWrap(s,T.TL),z.side*d).join(' '));A.unshift(tePitAt(T,sWrap(s,T.TL),z.side*40).join(' '))}
  o+=`<path d="M${C.concat(A).join('L')}Z" fill="${col}" fill-opacity=".45" stroke="${col}" ${nx} style="pointer-events:none"/>`;
  if(ed){o+=`<path data-ro="${n}" d="M${C.join('L')}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="14" ${nx} style="cursor:copy"/>`;
   P.forEach((q,i)=>{const[x,y]=tePitAt(T,sWrap(q[0],T.TL),z.side*q[1]);o+=`<circle data-ro="${n}" data-rn="${i}" cx="${x}" cy="${y}" r="${7*k}" fill="#1a1406" stroke="${col}" stroke-width="2.5" ${nx} style="cursor:grab"/>`})}});
 return o}
/* 노드를 s 순서로 넣고 번호를 돌려준다 */
function teRoPut(z,s,d){const s0=z.pts[0][0],q=[s0+sWrap(s-s0,TE.build.pit.TL),teRoD(d)];z.pts.push(q);z.pts.sort((a,b)=>a[0]-b[0]);return z.pts.indexOf(q)}
{const down=teDown;teDown=function(e){if(!teAlive()||TE.tool!=='ro'||e.button!==0||!TE.build?.ok)return down(e);
 const g=n=>e.target.getAttribute?.(n),w=teW(e),n=g('data-ro');let i=g('data-rn');e.currentTarget.setPointerCapture(e.pointerId);
 if(n==null){const[s,o]=teRoAt(w);if(Math.abs(o)>300){return down(e)}tePush();const d=teRoD(Math.abs(o)+20),L=Math.min(150,TE.build.pit.TL/8);
  teRo().push({side:o<0?-1:1,kind:'g',pts:[[Math.round(s-L),90],[Math.round(s),d],[Math.round(s+L),90]]});TE.drag={type:'ro',n:TE.runoff.length-1,i:1}}
 else{tePush();const z=TE.runoff[n];if(i==null){const[s,o]=teRoAt(w);i=teRoPut(z,Math.round(s),o*z.side)}TE.drag={type:'ro',n:+n,i:+i}}
 teAfter(false)}}
{const move=teMove;teMove=function(e){const d=TE?.drag;if(!d||d.type!=='ro')return move(e);const z=TE.runoff[d.n],P=z.pts,[s,o]=teRoAt(teW(e),P[d.i][0]);
 let v=P[d.i][0]+sWrap(s-P[d.i][0],TE.build.pit.TL);v=Math.max(d.i?P[d.i-1][0]+10:v,Math.min(d.i<P.length-1?P[d.i+1][0]-10:v,v));P[d.i]=[Math.round(v),teRoD(o*z.side)];teDraw()}}
{const up=teUp;teUp=function(e){if(TE?.drag?.type!=='ro')return up(e);TE.drag=null;teAfter(false)}}
{const ctx=teCtx;teCtx=function(e){const n=e.target.getAttribute?.('data-ro'),i=e.target.getAttribute?.('data-rn');if(i==null||!teAlive())return ctx(e);
 e.preventDefault();tePush();TE.runoff[n].pts.splice(+i,1);if(TE.runoff[n].pts.length<2)TE.runoff.splice(+n,1);teAfter(false)}}
function teRoKind(n){tePush();const z=TE.runoff[n];z.kind=z.kind==='a'?'g':'a';teAfter(false);teSpRender()}
function teRoDel(n){tePush();TE.runoff.splice(n,1);teAfter(false);teSpRender()}
{const sp=teSpRender;teSpRender=function(){sp();const el=$('#teSp');if(!el)return;el.insertAdjacentHTML('afterbegin',`<div class="tesp"><b>🟨 안전지대</b><p class="mut">「안전지대」 도구에서 코스 바깥을 누르면 새로 생겨요. 노란 노드를 끌어 넓이를 조절하고, 바깥선을 끌면 노드 추가, 우클릭은 노드 삭제예요.</p>${(TE.runoff||[]).map((z,n)=>`<div class="tetb">${n+1}번 <button onclick="teRoKind(${n})">${z.kind==='a'?'아스팔트':'자갈'} ⇄</button><button onclick="teRoDel(${n})">🗑</button></div>`).join('')}</div>`)}}
