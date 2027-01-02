/* ---------- 충돌 흔적: 떨어진 차량 부품 파편 + 방호벽 변형 (dent.js) ----------
   incPartDeb: c.dm 에 새로 켜진 비트(실제로 부서진 부위)만 그 자리에서 파편으로 만든다.
   brHit: 충돌 지점의 타이어·테크프로·벽을 밀어낸다. 배경은 구운 그림이라 원래 자리를 주변 바닥색으로 덮고 위에 다시 그린다. */
function incPartDeb(c,bits){if(!bits||!(c.d>0))return;const X=incW(),S=1.25*CARSZ,yaw=(c.yaw||0)+(c.spin||0),cs=Math.cos(yaw),sn=Math.sin(yaw),
 L=(typeof carLiv==='function'&&carLiv(c,c.team.color))||{b:c.team.color,a:'#222'};
 const add=(k,lx,ly,w,h,col,col2)=>{if(X.deb.length>=48){const i=X.deb.findIndex(p=>!p.wh);if(i<0)return;X.deb.splice(i,1)}
  const ax=(lx*cs-ly*sn)*S,ay=(lx*sn+ly*cs)*S,out=rnd(18,50)/(Math.hypot(ax,ay)||1);
  X.deb.push({k,d:c.d+ax/GS,off:c.off+ay,vd:(c.v*.25)+ax*out/GS,vo:ay*out,a:yaw+rnd(-.5,.5),w:w*S,h:h*S,col,col2,wh:k==='tyre',sm:false,live:true,t:0,src:c})};
 const tc=c.tire&&TIRE[c.tire]?TIRE[c.tire].c:'#ddd';
 F1WH.forEach(([x,y,l,w],i)=>{if(bits&(256<<i))add('tyre',x,y,l,l,'#1b1c20',tc)});
 if(bits&4){add('wing',9.6,-2.6,2.2,4.6,L.b,L.a);add('wing',9.6,2.6,2.2,4.6,L.b,L.a)}
 else{if(bits&1)add('wing',9.6,-4.3,2.2,2.4,L.b,L.a);if(bits&2)add('wing',9.6,4.3,2.2,2.4,L.b,L.a)}
 if(bits&32){add('wing',-9.6,-2.3,2,4.4,L.b,L.a);add('wing',-9.6,2.3,2,4.4,L.b,L.a)}
 else{if(bits&8)add('wing',-9.6,-3.8,2,2.2,L.b,L.a);if(bits&16)add('wing',-9.6,3.8,2,2.2,L.b,L.a)}
 for(const[b,y]of[[64,-3],[128,3]])if(bits&b){add('shard',-2,y,3,1.6,L.b,L.a);add('shard',-4,y,2,1.4,'#2a2d33')}
 if(bits&4096)for(let i=0;i<3;i++)add('shard',rnd(-5,3),rnd(-2,2),1.8,1.2,'#1d1f24')}
/* 파편 하나 그리기 (원점·회전은 호출한 쪽에서) */
function debDraw(x,p){const{w,h}=p;
 if(p.wh){const r=w/2;x.fillStyle='#17181c';x.beginPath();x.arc(0,0,r,0,7);x.fill();x.strokeStyle=p.col2||'#ddd';x.lineWidth=r*.18;x.beginPath();x.arc(0,0,r*.68,0,7);x.stroke();x.fillStyle='#6b6f78';x.beginPath();x.arc(0,0,r*.38,0,7);x.fill();return}
 x.fillStyle=p.col;x.beginPath();
 if(p.k==='wing'){x.moveTo(-w/2,-h/2);x.lineTo(w/2,-h/2);x.lineTo(w/2,h/2);x.lineTo(-w*.1,h*.28);x.lineTo(-w/2,h*.44)}
 else{x.moveTo(-w/2,-h/2);x.lineTo(w/2,-h*.1);x.lineTo(w*.1,h/2);x.lineTo(-w*.3,h*.2)}
 x.closePath();x.fill();x.strokeStyle='#0a0b0e';x.lineWidth=.6;x.stroke();
 if(p.k==='wing'){x.fillStyle=p.col2||'#222';x.fillRect(w*.15,-h/2,w*.2,h*.9)}}

/* ---------- 방호벽 변형 ----------
   충돌 BR_FIX.wait 초 뒤 마샬이 한 조각씩 되돌린다(dur 초). R.t 만으로 계산해 다시보기에서도 같다. */
const BR_FIX={wait:3,dur:12},brFix=t=>Math.max(0,Math.min(1,(R.t-t-BR_FIX.wait)/BR_FIX.dur));
function brMan(x,px,py,i){const b=Math.sin(R.t*9+i*2)*.9,X=px+(i?5:-5),Y=py+3+b;x.fillStyle=shC(.25);x.beginPath();x.ellipse(X+1.5,py+6,3.2,1.8,0,0,7);x.fill();
 x.strokeStyle='#e8710a';x.lineWidth=1.3;x.beginPath();x.moveTo(X,Y);x.lineTo(px,py);x.stroke();x.fillStyle='#f28a1e';x.beginPath();x.arc(X,Y,2.7,0,7);x.fill();x.fillStyle='#f4f4f0';x.beginPath();x.arc(X,Y,1.4,0,7);x.fill()}
/* s 지점에서 sd 쪽으로 '실제로 그려진' 펜스 선(BRZ.FL)과 만나는 점. 그려진 펜스가 없으면 null.
   roB(계산상 펜스 거리)는 선을 다듬거나 편집한 곳에서 그림과 어긋날 수 있다 */
function brFencePt(s,sd){const c=pt(s,0),w=roB(s,sd),R0=w+150,e=pt(s,sd*R0);let best=null,gap=1e9;
 for(const side of BRZ.FL||[])for(const run of side)for(let i=1;i<run.length;i++){const a=run[i-1],b=run[i],u=brSide(a,b,c),v=brSide(a,b,e);
  if(u*v<0&&brSide(c,e,a)*brSide(c,e,b)<0){const t=u/(u-v),d=Math.abs(R0*t-w);if(d<gap){gap=d;best=[c[0]+(e[0]-c[0])*t,c[1]+(e[1]-c[1])*t]}}}
 return best}
function brHit(c,sev,p){if(!R||BRZ.key!==TR||!(c.d>0))return;const sg=c.off<0?-1:1,hd=head(c.d),nx=-Math.sin(hd)*sg,ny=Math.cos(hd)*sg,
 fp=brFencePt(c.d,sg),far=fp&&Math.hypot(fp[0]-p[0],fp[1]-p[1])>20,/* 충돌 계산 위치가 그림과 떨어지면 그려진 펜스를 기준으로 */hx=far?fp[0]:p[0]+nx*8,hy=far?fp[1]:p[1]+ny*8,depth=[2,4,7,11,15][sev],rad=[10,13,18,25,32][sev];
 const D=R.dent&&R.dent.key===TR?R.dent:(R.dent={key:TR,t:new Map(),b:new Map(),near:new Set(),wall:[]});
 let hit=0;const gp=pt(c.d,sg*(roF(c.d,sg)-7));/* 덮을 바닥색을 뽑는 점: 흡수재 바로 앞 맨바닥 (충돌마다 하나) */
 const push=(M,i,ax,ay,fly)=>{const d=Math.hypot(ax-hx,ay-hy);if(d>rad)return;hit++;
  const f=Math.cos(d/rad*1.45),old=M.get(i),fixed=old&&brFix(old.t)>=1,o={...(old&&!fixed?old:{dx:0,dy:0,rot:0,fly:false,t0:R.t,gp}),t:R.t,prev:old};/* 수리가 끝난 조각은 처음부터 *//* 이전 변형을 남겨 다시보기에서 그 시점 모습을 쓴다 */
  if(fly&&sev>=3&&d<rad*.4&&Math.random()<.6){const a=rnd(0,6.28),r=rnd(12,30);o.dx=Math.cos(a)*r-nx*14;o.dy=Math.sin(a)*r-ny*14;o.fly=true}
  else if(!o.fly){o.dx+=nx*depth*f+rnd(-1,1)*f*2;o.dy+=ny*depth*f+rnd(-1,1)*f*2;const m=Math.hypot(o.dx,o.dy);if(m>18){o.dx*=18/m;o.dy*=18/m}o.rot+=rnd(-.04,.04)*sev*f}
  M.set(i,o)};
 BRZ.t.forEach((t,i)=>push(D.t,i,t.a,t.b,true));
 BRZ.b.forEach((b,i)=>push(D.b,i,(b.P[0][0]+b.P[2][0])/2,(b.P[0][1]+b.P[2][1])/2,false));
 if(hit)BRZ.t.forEach((t,i)=>{for(const j of D.t.keys()){const q=BRZ.t[j];if(Math.abs(q.a-t.a)<13&&Math.abs(q.b-t.b)<13){D.near.add(i);break}}});
 else{/* 흡수재가 없는 곳: 가드레일·콘크리트 벽이 휜다 */
  const n=8;let P=[];for(let i=0;i<=n;i++){const q=brFencePt(c.d+(i/n-.5)*2*rad/GS,sg),f=Math.sin(Math.PI*i/n)**2,l=P[P.length-1];
   if(!q||(l&&Math.hypot(q[0]-l[0],q[1]-l[1])>rad)){if(P.length>n/2)break;P=[];if(!q)continue}P.push([q[0],q[1],nx*depth*f*.8,ny*depth*f*.8])}
  if(P.length<3)return;/* 그려진 펜스가 없는 곳에는 부서진 펜스를 만들지 않는다 */
  const m=P[P.length>>1],o=pt(c.d,0),l=Math.hypot(o[0]-m[0],o[1]-m[1])||1;
  D.wall.push({P,t0:R.t,sev,at:[m[0]+(o[0]-m[0])/l*9,m[1]+(o[1]-m[1])/l*9]});if(D.wall.length>30)D.wall.shift()}}
/* 구운 배경에서 바닥색 한 점을 뽑는다 (배경이 바뀌면 다시) */
const _gc=new WeakMap();let _gcv=null;
function brGround(o,px,py){const B=R.bg;if(!B)return'#8a8578';let e=_gc.get(o);if(e&&e.B===B)return e.c;
 if(!_gcv){_gcv=document.createElement('canvas');_gcv.width=_gcv.height=1}
 const g=_gcv.getContext('2d',{willReadFrequently:true}),Z=B.cv.width/B.w;let c='#8a8578';
 try{g.drawImage(B.cv,(px-B.x)*Z-2,(py-B.y)*Z-2,4,4,0,0,1,1);const d=g.getImageData(0,0,1,1).data;c=`rgb(${d[0]},${d[1]},${d[2]})`}catch(err){}
 _gc.set(o,{B,c});return c}
function brDentRaw(x){const D=R&&R.dent;if(!D||D.key!==TR||BRZ.key!==TR)return;
 const ease=t0=>{const k=Math.max(0,Math.min(1,(R.t-t0)/.3));return 1-(1-k)**3+Math.sin(k*Math.PI)*.18};
 const h=3.5,up=h*S3.tilt,then=o=>{while(o&&R.t<o.t)o=o.prev;return o};x.save();
 const ids=[...D.t.keys()].map(i=>'t'+i).concat([...D.b.keys()].map(i=>'b'+i)),men=[],back=(key,o)=>Math.max(0,Math.min(1,brFix(o.t)*ids.length-ids.indexOf(key)));/* 조각별 복구량 0~1 */
 /* 벽·가드레일 */
 for(const w of D.wall){if(R.t<w.t0||brFix(w.t0)>=1)continue;const fx=brFix(w.t0),e=ease(w.t0)*(1-fx),H=TK().st?5*S3.tilt:2,line=(k,dy,col,lw)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();w.P.forEach(([a,b,dx,dz],i)=>{const X=a+dx*k,Y=b+dz*k-dy;i?x.lineTo(X,Y):x.moveTo(X,Y)});x.stroke()};
  x.lineCap='butt';line(0,H/2,brGround(w,w.at[0],w.at[1]),H+3.5);
  if(TK().st){line(e,H/2,'#b9bdc3',H);line(e,H,'#eef0f3',3.2)}else line(e,H,'#e4e8ec',2.6);
  const m=w.P[w.P.length>>1],X=m[0]+m[2]*e,Y=m[1]+m[3]*e-H;x.strokeStyle='rgba(25,25,28,.8)';x.lineWidth=.8;x.beginPath();
  for(let i=0;i<3+w.sev*2;i++){const a=i*2.4;x.moveTo(X,Y);x.lineTo(X+Math.cos(a)*(2+w.sev+i%3),Y+Math.sin(a)*(2+i%3))}x.stroke();if(fx>0)men.push([X,Y])}
 /* 원래 자리를 덮는다 */
 const floor=o=>brGround(o,o.gp[0],o.gp[1]),cover=(o,path)=>{x.fillStyle=floor(o);path();x.fill();x.fillStyle='rgba(55,42,28,.22)';x.fill()/* 긁힌 흙 */};
 for(const[i,o]of D.t){const t=BRZ.t[i];if(!t||R.t<o.t0)continue;cover(o,()=>{x.beginPath();const P=[[t.a,t.b],[t.a,t.b-up],[t.a+3,t.b+2]];if(t.wx!=null)P.push([t.wx,t.wy]);for(const[u,v]of P){x.moveTo(u+4.4,v);x.arc(u,v,4.4,0,7)}})}
 for(const[i,o]of D.b){const b=BRZ.b[i];if(!b||R.t<o.t0)continue;cover(o,()=>{x.beginPath();b.P.forEach(([a,c],k)=>k?x.lineTo(a,c):x.moveTo(a,c));x.closePath()})}
 /* 테크프로 */
 for(let[i,o]of D.b){const b=BRZ.b[i];if(!b)continue;o=then(o)||o;const k=back('b'+i,o),e=R.t<o.t0?0:ease(o.t0)*(1-k),cx=(b.P[0][0]+b.P[2][0])/2,cy=(b.P[0][1]+b.P[2][1])/2,cs=Math.cos(o.rot*3*e),sn=Math.sin(o.rot*3*e);
  if(k>0&&k<1)men.push([cx+o.dx*e,cy+o.dy*e]);
  s3Prism(x,b.P.map(([a,c])=>[cx+(a-cx)*cs-(c-cy)*sn+o.dx*e,cy+(a-cx)*sn+(c-cy)*cs+o.dy*e]),0,b.h,b.side,b.top)}
 /* 타이어 + 벨트 */
 const at=i=>{const t=BRZ.t[i],o=then(D.t.get(i)),k=o?back('t'+i,o):0,e=o&&R.t>=o.t0?ease(o.t0)*(1-k):0;if(k>0&&k<1&&!men.some(m=>m.i===i))men.push(Object.assign([t.a+o.dx*e,t.b+o.dy*e],{i}));return{t,x:t.a+(o?o.dx*e:0),y:t.b+(o?o.dy*e:0),e,fly:o&&o.fly&&e>.25}};
 const L=[...D.near].filter(i=>BRZ.t[i]).map(at);
 L.slice().sort((a,b)=>a.y-b.y).forEach(q=>{if(!q.fly)brTyre(x,q.x,q.y,q.t.col);else{/* 튕겨 나간 타이어는 눕는다 */x.fillStyle=shC(.2);x.beginPath();x.arc(q.x+1,q.y+1,3.4,0,7);x.fill();x.fillStyle='#24262b';x.beginPath();x.arc(q.x,q.y,3.2,0,7);x.fill();x.fillStyle='#4a4236';x.beginPath();x.arc(q.x,q.y,1.4,0,7);x.fill()}});
 let prev=null;for(const i of[...D.near].sort((a,b)=>a-b)){const q=at(i),t=q.t;if(!t||t.wx==null||q.fly){prev=null;continue}
  const g=[t.wx+q.x-t.a,t.wy+q.y-t.b];
  if(prev&&prev.i===i-1&&Math.hypot(g[0]-prev.g[0],g[1]-prev.g[1])<13){const f=prev.g;s3Poly(x,[f,g,[g[0],g[1]-up],[f[0],f[1]-up]],t.col);x.strokeStyle=cleanEdge()?t.col:'#2b2d31';x.lineWidth=cleanEdge()?2.4:1.1;x.beginPath();x.moveTo(f[0],f[1]-up);x.lineTo(g[0],g[1]-up);x.stroke()}
  prev={i,g}}
 for(const[u,v]of men.slice(0,3)){brMan(x,u,v,0);brMan(x,u,v,1)}
 x.restore()}

/* 구운 배경보다 또렷하면 충돌 부위만 눈에 띄므로 같은 해상도의 작은 그림에 그려 붙인다. 모두 수리되면 그리지 않는다 */
let _brc=null;
function brDentDraw(x){const D=R&&R.dent,B=R&&R.bg;if(!D||D.key!==TR||BRZ.key!==TR)return;
 const P=[];for(const w of D.wall)if(brFix(w.t0)<1)for(const q of w.P)P.push(q);
 if([...D.t.values(),...D.b.values()].some(o=>brFix(o.t)<1)){for(const i of new Set([...D.t.keys(),...D.near])){const t=BRZ.t[i];if(t)P.push([t.a,t.b])}for(const i of D.b.keys()){const b=BRZ.b[i];if(b)P.push(b.P[0])}}
 if(!P.length)return;if(!B||!B.cv||!B.w)return brDentRaw(x);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[u,v]of P){x0=Math.min(x0,u);y0=Math.min(y0,v);x1=Math.max(x1,u);y1=Math.max(y1,v)}
 x0-=48;y0-=48;x1+=48;y1+=48;const Z=B.cv.width/B.w,w=Math.ceil((x1-x0)*Z),h=Math.ceil((y1-y0)*Z);
 if(w*h>4e6)return brDentRaw(x);
 _brc=_brc||document.createElement('canvas');_brc.width=w;_brc.height=h;const g=_brc.getContext('2d');g.scale(Z,Z);g.translate(-x0,-y0);brDentRaw(g);
 x.drawImage(_brc,x0,y0,w/Z,h/Z)}
