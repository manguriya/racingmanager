/* 트랙 에디터: 시케인 · 헤어핀 (모양 데이터는 js/trackfeat.js). gen 이 있는 구간은 손잡이·슬라이더 값으로 다시 만들고,
   gen 이 없는 구간(기본 트랙에서 직접 다듬은 것)은 점을 안 바꿨을 때만 유지·삭제만 가능 */
const TFT={lead:100,gap:120,dx:50,def:{chicane:{off:125,r:55,flip:false,esc:true,rows:3},hairpin:{span:260,r:70,push:0}}};
let TFTK='chicane';
/* 원본 디자인: 몬자 기본 트랙의 구간 데이터 그대로 (좌표는 구간 시작점 기준이라 다른 직선에도 놓을 수 있다). len = 구간 길이(px) */
const TFTP={"t1":{"name":"몬자 T1 (레티필로)","len":945,"F":{"type":"chicane","name":"Variante del Rettifilo","nodes":[[190,0,58],[208,140,58],[340,140]],"escape":{"from":150,"straight":520,"join":730,"half":30,"drive":[[180,0],[270,0],[330,-13],[410,13],[470,0]],"blocks":[[330,2,26],[410,-26,-2]]},"walls":{"left":[[90,-108],[200,-100],[300,-86],[450,-84],[580,-74],[690,-46],[780,40]],"right":[[70,78],[115,120],[125,190],[180,232],[290,230],[410,212],[540,160],[680,120]]},"tyres":[{"side":1,"from":150,"to":360,"rows":3},{"side":-1,"from":200,"to":540,"rows":2}],"ground":[{"k":"a","p":[[0,-40],[640,-40],[600,-72],[450,-84],[300,-86],[200,-100],[90,-108],[0,-70]]},{"k":"g","p":[[215,-31],[545,-31],[575,-70],[450,-81],[300,-83],[215,-93]]},{"k":"p","p":[[195,24],[195,140],[345,140],[430,115],[520,70],[600,24]]},{"k":"a","p":[[120,80],[128,190],[180,230],[290,228],[410,210],[470,188],[420,150],[200,150],[175,80]]},{"k":"g","p":[[134,188],[182,228],[290,226],[408,208],[455,188],[400,182],[300,186],[195,190]]},{"k":"p","side":-1,"off":[36,52],"along":[0.3,0.72]},{"k":"p","side":1,"off":[36,50],"along":[0.1,0.75]}],"merge":true}},"roggia":{"name":"몬자 로지아","len":686,"F":{"type":"chicane","name":"Variante della Roggia","nodes":[[200,0,55],[248,-125,55],[370,-125]],"merge":true,"escape":{"from":155,"straight":450,"join":640,"half":30,"drive":[[190,0],[265,0],[325,13],[405,-13],[455,0]],"blocks":[[325,-26,-2],[405,2,26]]},"walls":{"left":[[80,-80],[150,-130],[170,-198],[240,-232],[340,-222],[450,-195],[580,-175]],"right":[[80,80],[180,96],[300,92],[420,74],[520,34],[610,-6]]},"tyres":[{"side":-1,"from":172,"to":390,"rows":3},{"side":1,"from":210,"to":520,"rows":2}],"ground":[{"k":"a","p":[[0,-38],[130,-38],[100,-72],[0,-68]]},{"k":"a","p":[[0,40],[560,20],[545,46],[430,70],[300,88],[180,92],[80,76],[0,62]]},{"k":"g","p":[[225,31],[480,31],[505,48],[420,68],[300,84],[225,87]]},{"k":"p","p":[[205,-24],[205,-122],[345,-122],[430,-105],[530,-80],[590,-40],[560,-24]]},{"k":"a","p":[[185,-110],[176,-192],[238,-224],[340,-214],[440,-190],[450,-140],[370,-150],[260,-150]]},{"k":"g","p":[[182,-190],[240,-222],[338,-212],[420,-192],[400,-166],[320,-178],[250,-182]]},{"k":"p","side":1,"off":[36,52],"along":[0.28,0.7]},{"k":"p","side":-1,"off":[36,50],"along":[0.1,0.75]}]}}};
/* 좌우 뒤집기 */
function teFtMirror(F){const m=p=>p.map((v,i)=>i===1?-v:v),M=a=>a&&a.map(m);F.nodes=M(F.nodes);
 if(F.escape){F.escape.drive=M(F.escape.drive);F.escape.blocks=F.escape.blocks.map(([a,x,y])=>[a,-y,-x])}
 const w=F.walls||{};F.walls={...(w.right?{left:M(w.right)}:{}),...(w.left?{right:M(w.left)}:{})};
 (F.tyres||[]).forEach(t=>t.side*=-1);(F.ground||[]).forEach(g=>{if(g.p)g.p=M(g.p);else g.side*=-1});return F}
function teFtPreset(g){const P=g.raw?{F:g.raw,len:g.len}:TFTP[g.preset],q=teFtNear(g.p);if(q.d>80)return'코스에서 벗어났어요';
 const from=teFtGo(q.u,-P.len/2),to=teFtGo(q.u,P.len/2);
 if(!(from>.02&&to<.98&&to>from))return'점 0번(출발점) 근처에는 만들 수 없어요';
 if((to-from)*8*TE.pts.length<=32)return'점이 너무 적어요. 점을 100개 이상으로 다시 배치해 주세요';
 if(Math.abs(teFtTurn(teFtHead(from),teFtHead(q.u)))>1.5)return'시케인은 직선 구간에 만들어 주세요';
 const F=JSON.parse(JSON.stringify(P.F));if(g.flip)teFtMirror(F);
 return Object.assign(F,{from:+from.toFixed(5),to:+to.toFixed(5),gen:g})}
/* 점 선 위의 가장 가까운 위치(비율)와 거리, 비율 → 점 */
function teFtNear(w){const A=TE.pts,n=A.length;let b={d:1e9,u:0};for(let i=0;i<n;i++){const a=A[i],c=A[(i+1)%n],x=c[0]-a[0],y=c[1]-a[1],t=Math.max(0,Math.min(1,((w[0]-a[0])*x+(w[1]-a[1])*y)/(x*x+y*y||1))),d=Math.hypot(w[0]-a[0]-x*t,w[1]-a[1]-y*t);if(d<b.d)b={d,u:(i+t)/n}}return b}
function teFtPt(u){const A=TE.pts,n=A.length,x=(((u%1)+1)%1)*n,i=Math.floor(x)%n,t=x-Math.floor(x),a=A[i],b=A[(i+1)%n];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function teFtGo(u,px){const A=TE.pts,n=A.length;let d=px/teScale(),x=u*n,s=Math.sign(d);d=Math.abs(d);for(let k=0;k<n*2&&d>1e-6;k++){const i=s>0?Math.floor(x+1e-9):Math.ceil(x-1e-9)-1,a=A[((i%n)+n)%n],b=A[(((i+1)%n)+n)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=s>0?i+1:i,h=Math.abs(e-x)*l;if(h>=d){x+=s*d/l;d=0}else{d-=h;x=e}}return x/n}
const teFtHead=u=>{const a=teFtPt(teFtGo(u,-25)),b=teFtPt(teFtGo(u,25));return Math.atan2(b[1]-a[1],b[0]-a[0])};
const teFtTurn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/* 값 → 구간 데이터. 만들 수 없으면 이유(문자열) */
function teFtMake(type,g){const F=teFtBase(type,g);if(typeof F!=='object')return F;if(g.nodes)teFtApplyNodes(F,g.nodes);if(g.ground)F.ground=JSON.parse(JSON.stringify(g.ground));return F}
function teFtBase(type,g){if(g.keep)return teFtKeep(type,g);if(g.preset||g.raw)return teFtPreset(g);const q=teFtNear(g.p);if(q.d>80)return'코스에서 벗어났어요';
 const L=type==='chicane'?TFT.lead*2+TFT.dx*2+TFT.gap:g.span*2,from=teFtGo(q.u,-L/2),to=teFtGo(q.u,L/2);
 if(!(from>.02&&to<.98&&to>from))return'점 0번(출발점) 근처에는 만들 수 없어요';
 if((to-from)*8*TE.pts.length<=32)return'점이 너무 적어요. 모양 변형에서 점을 100개 이상으로 다시 배치해 주세요';
 const a=teFtPt(from),h=teFtHead(from),k=teScale(),loc=w=>[((w[0]-a[0])*Math.cos(h)+(w[1]-a[1])*Math.sin(h))*k,(-(w[0]-a[0])*Math.sin(h)+(w[1]-a[1])*Math.cos(h))*k].map(Math.round),
  F={type,from:+from.toFixed(5),to:+to.toFixed(5),gen:g};
 if(type==='hairpin'){const turn=teFtTurn(h,teFtHead(q.u))+teFtTurn(teFtHead(q.u),teFtHead(to));
  if(Math.abs(turn)<1.6)return'헤어핀은 90° 넘게 꺾이는 코너에 만들어 주세요';
  const s=turn<0?-1:1,ha=teFtHead(q.u)-h,ap=loc(teFtPt(q.u)),nx=-Math.sin(ha)*s,ny=Math.cos(ha)*s,at=m=>[Math.round(ap[0]+nx*m),Math.round(ap[1]+ny*m)];
  return Object.assign(F,{turn:s,radius:g.r,center:at(g.r-g.push),walls:{[s>0?'left':'right']:[at(-110-g.push)],[s>0?'right':'left']:[at(50-g.push)]}})}
 for(let d=50;d<=L;d+=50)if(Math.abs(teFtTurn(h,teFtHead(teFtGo(from,d))))>.3)return'시케인은 직선 구간에 만들어 주세요';
 const l=TFT.lead,x=TFT.dx,m=TFT.gap,s=g.flip?-1:1,o=g.off,back=l+x*2+m,side=v=>v>0?'right':'left',box=(a0,a1,r0,r1)=>[[a0,s*r0],[a1,s*r0],[a1,s*r1],[a0,s*r1]];
 Object.assign(F,{nodes:[[l,0,g.r],[l+x,s*o,g.r],[l+x+m,s*o,g.r],[back,0,g.r],[back+40,0]],
  walls:{[side(s)]:[[l,s*110],[l+x,s*(o+90)],[l+x+m,s*(o+90)],[back,s*110]],[side(-s)]:[[l,-s*95],[back,-s*95]]},ground:[],tyres:[]});
 if(g.esc){F.escape={from:l-40,straight:l+180,join:L-20,half:30,drive:[[l+20,0],[l+70,-s*14],[l+125,s*14],[l+165,0]],blocks:[[l+70,0,s*26],[l+125,-s*26,0]]};
  F.ground=[{k:'g',p:box(l+40,l+190,-34,-82)}];if(o>=100)F.ground.push({k:'p',p:box(l+x+10,l+x+m-10,36,o-42)});
  if(g.rows)F.tyres=[{side:-s,from:l+60,to:l+200,rows:g.rows}]}
 return F}
/* 저장·미리보기에 넣을 목록: 지금 점에 맞춰 다시 만든다 */
function teFtBuild(){const same=JSON.stringify(TE.pts)===TE.featPts,o=[];
 for(const f of TE.features||[]){const F=f.gen?teFtMake(f.type,{...f.gen}):same?JSON.parse(JSON.stringify(f)):null;if(F&&typeof F==='object')o.push(F)}
 return o.length?o:null}
const teFtHits=(F,skip)=>(TE.features||[]).some((f,i)=>i!==skip&&F.from<f.to&&F.to>f.from);
function teFtSay(t){const o=$('#teFtMsg');if(o)o.textContent=t}
function teFtSet(i,key,val){const f=TE.features[i],g={...f.gen,[key]:val};if(key==='flip'&&g.ground)g.ground=g.ground.map(z=>z.p?{...z,p:z.p.map(([a,r])=>[a,-r])}:{...z,side:-z.side});if(g.nodes){if(key==='flip')g.nodes=g.nodes.map(([a,r,c])=>[a,-r,c]);else if(key==='off'||key==='r')delete g.nodes}const F=teFtMake(f.type,g);
 if(typeof F!=='object'||teFtHits(F,i)){teFtSay(typeof F==='string'?F:'다른 구간과 겹쳐요');return false}
 tePush();TE.features[i]=F;teAfter(false);teFtPanel();return true}
function teFtDel(i){tePush();TE.features.splice(i,1);TE.fsel=-1;teAfter(false);teFtPanel()}
/* 손잡이 위치 (점 좌표) */
function teFtKnob(F){const g=F.gen,q=teFtNear(g.p),k=teScale();
 if(g.preset||g.raw||g.keep)return teFtPt(q.u);
 if(F.type==='hairpin'){const h=teFtHead(q.u),a=teFtPt(q.u),m=(30+g.push)/k*-F.turn;return[a[0]-Math.sin(h)*m,a[1]+Math.cos(h)*m]}
 const a=teFtPt(F.from),h=teFtHead(F.from),al=(TFT.lead+TFT.dx+TFT.gap/2)/k,r=(g.flip?-g.off:g.off)/k;return[a[0]+Math.cos(h)*al-Math.sin(h)*r,a[1]+Math.sin(h)*al+Math.cos(h)*r]}
function teFtDown(e,w){if(teFtZoneDown(e,w))return;const j=e.target.getAttribute('data-fn');if(j!=null){TE.fn=+j;TE.drag={type:'ft',i:TE.fsel,node:+j,w};teFtPanel();return}
 const i=e.target.getAttribute('data-fh');
 if(i!=null){TE.fsel=+i;TE.drag={type:'ft',i:+i,w};teFtPanel();return}
 const q=teFtNear(w),n=(TE.features||[]).findIndex(f=>q.u>=f.from&&q.u<=f.to);
 if(n>=0){TE.fsel=n;teFtPanel();teDraw();return}
 const F=teFtMake(TFTP[TFTK]?'chicane':TFTK,{...(TFTP[TFTK]?{preset:TFTK,flip:false}:TFT.def[TFTK]),p:teFtPt(q.u).map(teR)});
 if(q.d*teScale()>60){teFtSay('코스 선 위를 눌러 주세요');return}
 if(typeof F!=='object'){teFtSay(F);return}
 if(teFtHits(F,-1)||(TE.features||[]).length>=8){teFtSay('다른 구간과 겹치거나 8개가 넘어요');return}
 tePush();if(!TE.features)TE.features=[];TE.features.push(F);TE.fsel=TE.features.length-1;teAfter(false);teFtPanel()}
/* 끌어서 놓으면 적용 */
function teFtUp(d,w){const f=TE.features[d.i];if(d.vert!=null){teFtVertMove(d.vert,w);return}
 if(d.node!=null){teFtNodeSet(d.node,'xy',teFtNodeFrame(f).from(w));return}
 if(!f||!f.gen||f.gen.preset||f.gen.raw||f.gen.keep)return;const k=teScale(),q=teFtNear(f.gen.p);
 if(f.type==='hairpin'){const h=teFtHead(q.u),a=teFtPt(q.u),m=((-(w[0]-a[0])*Math.sin(h)+(w[1]-a[1])*Math.cos(h))*k)*-f.turn-30;teFtSet(d.i,'push',Math.round(Math.max(-40,Math.min(120,m))));return}
 const a=teFtPt(f.from),h=teFtHead(f.from),r=(-(w[0]-a[0])*Math.sin(h)+(w[1]-a[1])*Math.cos(h))*k,g={...f.gen,off:Math.round(Math.max(90,Math.min(200,Math.abs(r)))),flip:r<0},F=teFtMake('chicane',g);
 if(typeof F==='object'){tePush();TE.features[d.i]=F;teAfter(false);teFtPanel()}}
function teFtSvg(k){if(TE.tool!=='feat')return'';return(TE.features||[]).map((f,i)=>{const c=f.gen?teFtKnob(f):teFtPt((f.from+f.to)/2);return`<circle data-fh="${i}" cx="${c[0]}" cy="${c[1]}" r="${8*k}" fill="${i===TE.fsel?'#ffd23f':'#ff7a59'}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke" style="cursor:grab"/>`}).join('')}
function teFtPanel(){const o=$('#teFt');if(!o)return;const L=TE.features||[],i=TE.fsel,f=L[i],nm={chicane:'시케인',hairpin:'헤어핀'};
 const sl=(k,t,a,b)=>`<label class="mut">${t}</label><div><input type="range" min="${a}" max="${b}" value="${f.gen[k]}" onchange="teFtSet(${i},'${k}',+this.value)"> ${f.gen[k]}</div>`,
  ck=(k,t)=>`<label class="mut">${t}</label><div><input type="checkbox" ${f.gen[k]?'checked':''} onchange="teFtSet(${i},'${k}',this.checked)"></div>`;
 o.innerHTML=`${teFtAutoPanel()}<div>새로 만들 종류 <select onchange="TFTK=this.value">${Object.entries({...nm,...Object.fromEntries(Object.entries(TFTP).map(([k,v])=>[k,'원본: '+v.name]))}).map(([k,v])=>`<option value="${k}" ${k===TFTK?'selected':''}>${v}</option>`).join('')}</select></div>
 <p><button onclick="teTool('feat')">➕ 코스에 추가하기</button></p>
 <p class="mut">위 버튼(또는 왼쪽 '배치'의 〰 버튼)을 누른 뒤 코스 선을 클릭하면 추가돼요. 주황 손잡이를 끌면 모양이 바뀌어요.</p>
 <div>${L.map((x,n)=>`<button class="${n===i?'on':''}" onclick="TE.fsel=${n};TE.gz=TE.gv=TE.fn=null;teFtPanel();teDraw()">${nm[x.type]} ${n+1}</button>`).join(' ')}</div>
 ${f?`<div class="tef">${!f.gen?'<span></span><div class="mut">기본 트랙의 구간</div>':f.gen.keep?'<span></span><div class="mut">자동 디자인 (도로 모양 유지)</div>':(f.gen.preset||f.gen.raw)?`<span></span><div class="mut">${f.gen.preset?'원본: '+TFTP[f.gen.preset].name:'직접 다듬은 구간'}</div>`+ck('flip','좌우 뒤집기'):f.type==='chicane'?sl('off','꺾는 폭',90,200)+sl('r','모서리 반경',48,90)+ck('flip','방향 반대')+ck('esc','탈출로')+sl('rows','타이어 줄',0,3):sl('r','회전 반경',48,120)+sl('span','구간 길이',180,400)+sl('push','바깥으로',-40,120)}</div>${teFtNodePanel(f)}${teFtZonePanel(f)} <button onclick="teFtDel(${i})">이 구간 삭제</button>`:''}
 <p id="teFtMsg" class="mut"></p>`}
/* ----- 꺾는 점 직접 편집 · 코스 점이 구간 모양을 따라가기 ----- */
const teFtCopy=v=>JSON.parse(JSON.stringify(v));
/* 꺾는 점을 고치면 방호벽도 그 바깥으로 다시 놓는다 */
function teFtApplyNodes(F,N){F.nodes=teFtCopy(N);const w=(s,m)=>N.map(q=>[q[0],Math.round(s>0?Math.max(0,q[1])+m:Math.min(0,q[1])-m)]);F.walls={left:w(-1,95),right:w(1,95)};return F}
/* 꺾는 점(구간 좌표) ↔ 점 좌표 */
function teFtNodeFrame(F){const a=teFtPt(F.from),h=teFtHead(F.from),k=teScale(),c=Math.cos(h),s=Math.sin(h);
 return{to:q=>[a[0]+(c*q[0]-s*q[1])/k,a[1]+(s*q[0]+c*q[1])/k],from:w=>[((w[0]-a[0])*c+(w[1]-a[1])*s)*k,(-(w[0]-a[0])*s+(w[1]-a[1])*c)*k]}}
/* 파일에서 직접 다듬은 구간도 편집할 수 있게 바꾼다 */
function teFtOwn(f){if(f.gen)return f;const raw=teFtCopy(f);delete raw.from;delete raw.to;const n=TE.pts.length;let len=0;
 for(let i=0;i<60;i++){const a=teFtPt(f.from+(f.to-f.from)*i/60),b=teFtPt(f.from+(f.to-f.from)*(i+1)/60);len+=Math.hypot(b[0]-a[0],b[1]-a[1])}
 return{...f,gen:{raw,len:len*teScale(),p:teFtPt((f.from+f.to)/2).map(teR),flip:false}}}
function teFtNodes(i,edit){const f=teFtOwn(TE.features[i]),N=teFtCopy(f.nodes);if(edit(N)===false)return;
 const F=teFtMake('chicane',{...f.gen,nodes:N});if(typeof F!=='object'){teFtSay(F);return}tePush();TE.features[i]=F;teAfter(false);teFtPanel()}
function teFtNodeSet(j,key,v){teFtNodes(TE.fsel,N=>{const q=N[j];if(key==='r')q[2]=v;else{const lo=j?N[j-1][0]+25:40,hi=j<N.length-1?N[j+1][0]-25:q[0]+200;
   q[0]=Math.round(Math.max(lo,Math.min(Math.max(lo,hi),v[0])));q[1]=Math.round(Math.max(-260,Math.min(260,v[1])))}})}
function teFtNodeAdd(){const j=Math.min(TE.fn||0,TE.features[TE.fsel].nodes.length-2);teFtNodes(TE.fsel,N=>{if(N.length>=10)return false;const a=N[j],b=N[j+1];N.splice(j+1,0,[Math.round((a[0]+b[0])/2),Math.round((a[1]+b[1])/2),55])});TE.fn=j+1;teDraw();teFtPanel()}
function teFtNodeDel(){const j=TE.fn;teFtNodes(TE.fsel,N=>{if(N.length<=3||j==null||j>=N.length-1)return false;N.splice(j,1)});TE.fn=null;teDraw();teFtPanel()}
function teFtNodeSvg(k){if(TE.tool!=='feat')return'';const f=(TE.features||[])[TE.fsel];if(!f||f.type!=='chicane'||f.keep)return'';const T=teFtNodeFrame(f);
 return f.nodes.map((q,j)=>{const p=T.to(q);return`<rect data-fn="${j}" x="${p[0]-6*k}" y="${p[1]-6*k}" width="${12*k}" height="${12*k}" fill="${j===TE.fn?'#ffd23f':'#4aa3ff'}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke" style="cursor:grab"/>`}).join('')}
function teFtNodePanel(f){if(!f||f.type!=='chicane'||f.keep)return'';const q=TE.fn!=null&&f.nodes[TE.fn];
 return`<p class="mut">파란 네모(꺾는 점)를 끌어 모양을 바꿔요. 누르면 모서리 둥글기를 조절할 수 있어요.</p>${q&&TE.fn<f.nodes.length-1?`<div>모서리 둥글기 <input type="range" min="48" max="160" value="${q[2]||60}" onchange="teFtNodeSet(TE.fn,'r',+this.value)"> ${q[2]||60}</div>`:''}<button onclick="teFtNodeAdd()">꺾는 점 추가</button> <button onclick="teFtNodeDel()">선택한 점 삭제</button>`}
/* 구간 안의 코스 점·선은 실제 만들어진 코스 위에 보여 준다 */
{const draw=teDraw;teDraw=function(){draw();const sv=$('#teSv'),L=TE&&TE.features;if(!sv||!L||!L.length||!(TE.build&&TE.build.ok))return;
 const A=TE.pts,n=A.length,inF=i=>L.some(f=>i/n>f.from&&i/n<f.to),D=A.map((p,i)=>inF(i)&&teAtF(i/n)||p),old='M'+A.map(p=>p[0]+' '+p[1]).join('L');
 sv.querySelectorAll('path').forEach(e=>{const d=e.getAttribute('d');if(d&&d.startsWith(old))e.setAttribute('d','M'+D.map(p=>p[0]+' '+p[1]).join('L')+d.slice(old.length))});
 sv.querySelectorAll('circle[data-i]').forEach(e=>{const i=+e.getAttribute('data-i');if(inF(i)){e.parentNode.querySelectorAll('circle').forEach(c=>{c.setAttribute('cx',D[i][0]);c.setAttribute('cy',D[i][1])});e.style.pointerEvents='none'}});
 sv.insertAdjacentHTML('beforeend',teFtGroundSvg(TE.vb.k)+teFtNodeSvg(TE.vb.k))}}
/* ----- 바닥 구역(초록 도색 · 자갈 · 아스팔트 · 빨강): 다각형의 점을 직접 편집 ----- */
const TFTG={p:['초록 도색','#2f9a58'],g:['자갈','#d8c493'],a:['아스팔트','#62666d'],r:['빨강 도색','#c8433a']};
function teFtGround(edit){const i=TE.fsel,f=teFtOwn(TE.features[i]),G=teFtCopy(f.ground||[]);if(edit(G,f)===false)return false;
 const F=teFtMake(f.type,{...f.gen,ground:G});if(typeof F!=='object'){teFtSay(F);return false}tePush();TE.features[i]=F;teAfter(false);teFtPanel();return true}
/* 새 구역: 구간 가운데, 진행 방향 옆에 네모로 */
function teFtZoneAdd(k){teFtGround((G,f)=>{if(G.length>=16)return false;const a=f.nodes?f.nodes[0][0]+40:200;G.push({k,p:[[a,60],[a+160,60],[a+160,150],[a,150]]});TE.gz=G.length-1;TE.gv=null})}
function teFtZoneDel(){teFtGround(G=>{G.splice(TE.gz,1)});TE.gz=TE.gv=null;teDraw();teFtPanel()}
function teFtZoneKind(k){teFtGround(G=>{G[TE.gz].k=k})}
function teFtVertDel(){teFtGround(G=>{const z=G[TE.gz];if(TE.gv==null||z.p.length<=3)return false;z.p.splice(TE.gv,1)});TE.gv=null;teDraw();teFtPanel()}
function teFtVertMove(j,w){teFtGround((G,f)=>{G[TE.gz].p[j]=teFtNodeFrame(f).from(w).map(v=>Math.round(Math.max(-2000,Math.min(2000,v))))})}
function teFtGroundSvg(k){const f=(TE.features||[])[TE.fsel];if(TE.tool!=='feat'||!f)return'';const T=teFtNodeFrame(f);let o='',h='';
 (f.ground||[]).forEach((g,j)=>{if(!g.p)return;const P=g.p.map(T.to),on=j===TE.gz;
  o+=`<polygon data-gz="${j}" points="${P.join(' ')}" fill="${TFTG[g.k][1]}" fill-opacity=".45" stroke="${on?'#fff':TFTG[g.k][1]}" stroke-width="1.5" vector-effect="non-scaling-stroke" style="cursor:pointer"/>`;
  if(on)P.forEach((p,v)=>{const q=P[(v+1)%P.length];h+=`<circle data-gm="${v}" cx="${(p[0]+q[0])/2}" cy="${(p[1]+q[1])/2}" r="${3.5*k}" fill="#fff" fill-opacity=".5" style="cursor:copy"/><circle data-gv="${v}" cx="${p[0]}" cy="${p[1]}" r="${5.5*k}" fill="${v===TE.gv?'#ffd23f':'#fff'}" stroke="#111" vector-effect="non-scaling-stroke" style="cursor:grab"/>`})});
 return o+h}
function teFtZonePanel(f){if(!f)return'';const G=f.ground||[],z=G[TE.gz];
 return`<h4>바닥 구역</h4><div>${Object.entries(TFTG).map(([k,v])=>`<button onclick="teFtZoneAdd('${k}')">+ ${v[0]}</button>`).join(' ')}</div>
 <p class="mut">지도에서 색 구역을 누른 뒤 흰 점을 끌어 모양을 바꿔요. 작은 점을 끌면 점이 늘어나요. 레이스에서는 도로가 구역 위에 그려져요.</p>
 <div>${G.map((g,j)=>g.p?`<button class="${j===TE.gz?'on':''}" onclick="TE.gz=${j};TE.gv=null;teDraw();teFtPanel()">${TFTG[g.k][0]} ${j+1}</button>`:'').join(' ')}</div>
 ${z&&z.p?`<div><select onchange="teFtZoneKind(this.value)">${Object.entries(TFTG).map(([k,v])=>`<option value="${k}" ${k===z.k?'selected':''}>${v[0]}</option>`).join('')}</select> <button onclick="teFtVertDel()">선택한 점 삭제</button> <button onclick="teFtZoneDel()">구역 삭제</button></div>`:''}`}
/* 누르기: 구역 · 점 · 가운데 점 */
function teFtZoneDown(e,w){const t=k=>e.target.getAttribute(k);let v=t('data-gv');const m=t('data-gm'),z=t('data-gz');
 if(m!=null){v=+m+1;if(!teFtGround(G=>{const p=G[TE.gz].p,a=p[+m],b=p[(+m+1)%p.length];if(p.length>=40)return false;p.splice(+m+1,0,[Math.round((a[0]+b[0])/2),Math.round((a[1]+b[1])/2)])}))return true}
 if(v!=null){TE.gv=+v;TE.drag={type:'ft',i:TE.fsel,vert:+v,w};teDraw();teFtPanel();return true}
 if(z!=null){TE.gz=+z;TE.gv=null;teDraw();teFtPanel();return true}
 return false}
/* ----- 자동 적용: 코너 각도로 헤어핀·시케인을 찾아 도로 모양은 두고 주변만 디자인 (keep) ----- */
const TFTA={hp:120,chi:25,max:20};
function teFtCorners(){const A=TE.pts,k=teScale(),T=A.reduce((m,p,i)=>m+Math.hypot(p[0]-A[(i+1)%A.length][0],p[1]-A[(i+1)%A.length][1]),0)*k,st=20,n=Math.floor(T/st),
 at=i=>teFtPt(teFtGo(0,i*st)),hd=i=>{const a=at(i-1),b=at(i+1);return Math.atan2(b[1]-a[1],b[0]-a[0])},out=[];let cur=null;
 for(let i=0;i<n;i++){const d=teFtTurn(hd(i),hd(i+1)),s=Math.abs(d)>st/350?Math.sign(d):0;
  if(cur&&s!==cur.s){out.push(cur);cur=null}if(s){cur=cur||{s,a:0,i0:i,m:0,mx:0};cur.a+=Math.abs(d);if(Math.abs(d)>cur.mx){cur.mx=Math.abs(d);cur.m=i}cur.i1=i}}
 if(cur)out.push(cur);
 return out.map(c=>({s:c.s,deg:c.a*180/Math.PI,at:(c.a>2?(c.i0+c.i1)/2:c.m)*st}))}
/* 값 → 구간. g.keep = {L, ap:[구간 시작에서 px], sg:[도는 방향]} */
function teFtKeep(type,g){const q=teFtNear(g.p),K=g.keep;if(q.d>80)return'코스에서 벗어났어요';
 const from=teFtGo(q.u,-K.L/2),to=teFtGo(q.u,K.L/2);
 if(!(from>.02&&to<.98&&to>from)||(to-from)*8*TE.pts.length<=32)return'이 위치에는 만들 수 없어요';
 const L=K.L,ground=[],tyres=[],cl=v=>Math.round(Math.max(10,Math.min(L-10,v)));
 const band=(k,side,a,b,a0,a1)=>ground.push({k,side,off:[a,b],along:[cl(a0),cl(a1)]});
 K.ap.forEach((m,i)=>{const s=K.sg[i],hp=type==='hairpin';
  band('a',-s,36,hp?108:92,m-170,m+170);if(hp)band('g',-s,108,142,m-120,m+140);
  band('p',s,36,56,m-70,m+70);if(i===K.ap.length-1)band('p',-s,36,58,m+40,m+170);
  tyres.push({side:-s,from:cl(m-90),to:cl(m+100),rows:hp?3:2})});
 return{type,keep:true,apex:K.ap.map(m=>+(m/L).toFixed(4)),turn:K.sg[0],radius:70,center:[0,0],nodes:[[0,0]],walls:{},ground,tyres,from:+from.toFixed(5),to:+to.toFixed(5),gen:g}}
function teFtAutoApply(){const C=teFtCorners(),k=teScale(),A=TE.pts,L=(TE.features||[]).filter(f=>!(f.gen&&f.gen.keep)),found={chicane:0,hairpin:0};
 const add=(type,cs)=>{if(L.length>=TFTA.max)return false;const a=cs[0].at-200,b=cs[cs.length-1].at+220,mid=(a+b)/2;
  const F=teFtKeep(type,{p:teFtPt(teFtGo(0,mid)).map(teR),keep:{L:Math.round(b-a),ap:cs.map(c=>Math.round(c.at-a)),sg:cs.map(c=>c.s)}});
  if(typeof F!=='object'||L.some(f=>F.from<f.to&&F.to>f.from))return false;L.push(F);found[type]++;return true};
 for(let i=0;i<C.length;i++){const a=C[i],b=C[i+1];
  if(a.deg>=TFTA.hp){add('hairpin',[a]);continue}
  if(b&&a.s!==b.s&&a.deg>=TFTA.chi&&b.deg>=TFTA.chi&&a.deg<TFTA.hp&&b.deg<TFTA.hp&&b.at-a.at<320&&Math.abs(a.deg-b.deg)<60&&add('chicane',[a,b]))i++}
 const msg=`자동 적용: 시케인 ${found.chicane}곳 · 헤어핀 ${found.hairpin}곳`;
 if(found.chicane+found.hairpin){tePush();TE.features=L;TE.fsel=-1;TE.gz=TE.fn=null;teAfter(false);teFtPanel()}
 teFtSay(found.chicane+found.hairpin?msg+' (Ctrl+Z 로 되돌리기)':'조건에 맞는 코너를 찾지 못했어요. 각도 기준을 낮춰 보세요')}
const teFtAutoPanel=()=>`<div><button onclick="teFtAutoApply()">✨ 이 트랙에 자동 적용</button></div><p class="mut">헤어핀 기준 <input type="number" min="90" max="170" value="${TFTA.hp}" style="width:4em" onchange="TFTA.hp=+this.value">° 이상 · 시케인 기준 <input type="number" min="15" max="80" value="${TFTA.chi}" style="width:4em" onchange="TFTA.chi=+this.value">° 이상의 좌우 연속 코너</p>`;
