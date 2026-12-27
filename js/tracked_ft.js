/* 트랙 에디터: 시케인 · 헤어핀 (모양 데이터는 js/trackfeat.js). gen 이 있는 구간은 손잡이·슬라이더 값으로 다시 만들고,
   gen 이 없는 구간(기본 트랙에서 직접 다듬은 것)은 점을 안 바꿨을 때만 유지·삭제만 가능 */
const TFT={lead:100,gap:120,dx:50,def:{chicane:{off:125,r:55,flip:false,esc:true,rows:3},hairpin:{span:260,r:70,push:0}}};
let TFTK='chicane';
/* 점 선 위의 가장 가까운 위치(비율)와 거리, 비율 → 점 */
function teFtNear(w){const A=TE.pts,n=A.length;let b={d:1e9,u:0};for(let i=0;i<n;i++){const a=A[i],c=A[(i+1)%n],x=c[0]-a[0],y=c[1]-a[1],t=Math.max(0,Math.min(1,((w[0]-a[0])*x+(w[1]-a[1])*y)/(x*x+y*y||1))),d=Math.hypot(w[0]-a[0]-x*t,w[1]-a[1]-y*t);if(d<b.d)b={d,u:(i+t)/n}}return b}
function teFtPt(u){const A=TE.pts,n=A.length,x=(((u%1)+1)%1)*n,i=Math.floor(x)%n,t=x-Math.floor(x),a=A[i],b=A[(i+1)%n];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function teFtGo(u,px){const A=TE.pts,n=A.length;let d=px/teScale(),x=u*n,s=Math.sign(d);d=Math.abs(d);for(let k=0;k<n*2&&d>1e-6;k++){const i=s>0?Math.floor(x+1e-9):Math.ceil(x-1e-9)-1,a=A[((i%n)+n)%n],b=A[(((i+1)%n)+n)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,e=s>0?i+1:i,h=Math.abs(e-x)*l;if(h>=d){x+=s*d/l;d=0}else{d-=h;x=e}}return x/n}
const teFtHead=u=>{const a=teFtPt(teFtGo(u,-25)),b=teFtPt(teFtGo(u,25));return Math.atan2(b[1]-a[1],b[0]-a[0])};
const teFtTurn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/* 값 → 구간 데이터. 만들 수 없으면 이유(문자열) */
function teFtMake(type,g){const q=teFtNear(g.p);if(q.d>80)return'코스에서 벗어났어요';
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
function teFtSet(i,key,val){const f=TE.features[i],g={...f.gen,[key]:val},F=teFtMake(f.type,g);
 if(typeof F!=='object'||teFtHits(F,i)){teFtSay(typeof F==='string'?F:'다른 구간과 겹쳐요');return false}
 tePush();TE.features[i]=F;teAfter(false);teFtPanel();return true}
function teFtDel(i){tePush();TE.features.splice(i,1);TE.fsel=-1;teAfter(false);teFtPanel()}
/* 손잡이 위치 (점 좌표) */
function teFtKnob(F){const g=F.gen,q=teFtNear(g.p),k=teScale();
 if(F.type==='hairpin'){const h=teFtHead(q.u),a=teFtPt(q.u),m=(30+g.push)/k*-F.turn;return[a[0]-Math.sin(h)*m,a[1]+Math.cos(h)*m]}
 const a=teFtPt(F.from),h=teFtHead(F.from),al=(TFT.lead+TFT.dx+TFT.gap/2)/k,r=(g.flip?-g.off:g.off)/k;return[a[0]+Math.cos(h)*al-Math.sin(h)*r,a[1]+Math.sin(h)*al+Math.cos(h)*r]}
function teFtDown(e,w){const i=e.target.getAttribute('data-fh');
 if(i!=null){TE.fsel=+i;TE.drag={type:'ft',i:+i,w};teFtPanel();return}
 const q=teFtNear(w),n=(TE.features||[]).findIndex(f=>q.u>=f.from&&q.u<=f.to);
 if(n>=0){TE.fsel=n;teFtPanel();teDraw();return}
 const F=teFtMake(TFTK,{...TFT.def[TFTK],p:teFtPt(q.u).map(teR)});
 if(q.d*teScale()>60){teFtSay('코스 선 위를 눌러 주세요');return}
 if(typeof F!=='object'){teFtSay(F);return}
 if(teFtHits(F,-1)||(TE.features||[]).length>=8){teFtSay('다른 구간과 겹치거나 8개가 넘어요');return}
 tePush();if(!TE.features)TE.features=[];TE.features.push(F);TE.fsel=TE.features.length-1;teAfter(false);teFtPanel()}
/* 끌어서 놓으면 적용 */
function teFtUp(d,w){const f=TE.features[d.i];if(!f||!f.gen)return;const k=teScale(),q=teFtNear(f.gen.p);
 if(f.type==='hairpin'){const h=teFtHead(q.u),a=teFtPt(q.u),m=((-(w[0]-a[0])*Math.sin(h)+(w[1]-a[1])*Math.cos(h))*k)*-f.turn-30;teFtSet(d.i,'push',Math.round(Math.max(-40,Math.min(120,m))));return}
 const a=teFtPt(f.from),h=teFtHead(f.from),r=(-(w[0]-a[0])*Math.sin(h)+(w[1]-a[1])*Math.cos(h))*k,g={...f.gen,off:Math.round(Math.max(90,Math.min(200,Math.abs(r)))),flip:r<0},F=teFtMake('chicane',g);
 if(typeof F==='object'){tePush();TE.features[d.i]=F;teAfter(false);teFtPanel()}}
function teFtSvg(k){if(TE.tool!=='feat')return'';return(TE.features||[]).map((f,i)=>{const c=f.gen?teFtKnob(f):teFtPt((f.from+f.to)/2);return`<circle data-fh="${i}" cx="${c[0]}" cy="${c[1]}" r="${8*k}" fill="${i===TE.fsel?'#ffd23f':'#ff7a59'}" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke" style="cursor:grab"/>`}).join('')}
function teFtPanel(){const o=$('#teFt');if(!o)return;const L=TE.features||[],i=TE.fsel,f=L[i],nm={chicane:'시케인',hairpin:'헤어핀'};
 const sl=(k,t,a,b)=>`<label class="mut">${t}</label><div><input type="range" min="${a}" max="${b}" value="${f.gen[k]}" onchange="teFtSet(${i},'${k}',+this.value)"> ${f.gen[k]}</div>`,
  ck=(k,t)=>`<label class="mut">${t}</label><div><input type="checkbox" ${f.gen[k]?'checked':''} onchange="teFtSet(${i},'${k}',this.checked)"></div>`;
 o.innerHTML=`<div>새로 만들 종류 <select onchange="TFTK=this.value">${Object.keys(nm).map(k=>`<option value="${k}" ${k===TFTK?'selected':''}>${nm[k]}</option>`).join('')}</select></div>
 <p><button onclick="teTool('feat')">➕ 코스에 추가하기</button></p>
 <p class="mut">위 버튼(또는 왼쪽 '배치'의 〰 버튼)을 누른 뒤 코스 선을 클릭하면 추가돼요. 주황 손잡이를 끌면 모양이 바뀌어요.</p>
 <div>${L.map((x,n)=>`<button class="${n===i?'on':''}" onclick="TE.fsel=${n};teFtPanel();teDraw()">${nm[x.type]} ${n+1}</button>`).join(' ')}</div>
 ${f?`<div class="tef">${!f.gen?'<span></span><div class="mut">직접 다듬은 구간 (삭제만 가능)</div>':f.type==='chicane'?sl('off','꺾는 폭',90,200)+sl('r','모서리 반경',48,90)+ck('flip','방향 반대')+ck('esc','탈출로')+sl('rows','타이어 줄',0,3):sl('r','회전 반경',48,120)+sl('span','구간 길이',180,400)+sl('push','바깥으로',-40,120)}</div><button onclick="teFtDel(${i})">이 구간 삭제</button>`:''}
 <p id="teFtMsg" class="mut"></p>`}
