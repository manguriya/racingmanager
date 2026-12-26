/* 실제 배치 (realsite.js) · 그림 전용. [종류, 랩 위치 0~1, 안(1)/밖(0), 너비, 깊이]. citylook.js 뒤에 로드. 위치는 근사값 */
const RS={
 monaco:[['church',.08,0,50,70],['casino',.25,1,150,90],['hotel',.41,1,150,80],['tunnel',.45,.54],['marina',.63,0,120,90],['marina',.71,0,120,90],['pool',.78,1,120,70]],
 'albert-park':[['athletics',.1,0,180,120],['golf',.28,0,230,150],['oval',.4,0,150,120],['msac',.55,0,170,100],['boats',.66,1,110,60],['golf',.74,0,200,130],['oval',.86,0,140,110],['tents',.95,0,150,60]]};
const rsKey=()=>{const t=TK();if(!t)return'';return String(t.id==='te-preview'?(TE.id||TE.m.id):t.id).replace(/-(copy|edit).*$/,'')};
function rsInside(x,y){let c=false,a=pt(0,0);for(let s=40;s<=TL+39;s+=40){const b=pt(s%TL,0);if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;a=b}return c}
/* 원하는 랩 위치 근처에서 트랙과 겹치지 않는 자리 */
/* 이미 자리가 정해진 것: 관중석 · 피트 · 경기장 시설 · 안쪽 도로 */
function rsTaken(B){const no=new Set(),V=B.vn,PL=pitG(),key=(a,b)=>Math.floor(a/20)+','+Math.floor(b/20),mark=(a,b)=>no.add(key(a,b));
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr+20;for(let s=q.at-q.len/2-16;s<=q.at+q.len/2+16;s+=8)for(let o=c.r0-10;o<=far;o+=10)mark(...pt(s,q.side*o))}
 for(let s=PL.a-30;s<=PL.z+30;s+=8)for(let o=40;o<=236;o+=12)mark(...pt(s,PL.side*o));
 for(const P of(V&&(V.net||V.draw))||[])for(const p of rnResample(P,8))for(const u of[-14,0,14])for(const v of[-14,0,14])mark(p[0]+u,p[1]+v);
 for(const s of(V&&V.sites)||[]){if(s.kind==='lot'&&cityLook())continue;const c=Math.cos(s.a||0),n=Math.sin(s.a||0),W=(s.w||46)/2+8,H=(s.h||46)/2+8;for(let u=-W;u<=W;u+=10)for(let v=-H;v<=H;v+=10)mark(s.x+u*c-v*n,s.y+u*n+v*c)}
 return(a,b)=>no.has(key(a,b))}
/* 사각형 안을 촘촘히 훑는다 (모서리만 보면 큰 시설이 겹친다) */
function rsClear(r,bad){const c=Math.cos(r.a),n=Math.sin(r.a),nu=Math.ceil(r.w/14),nv=Math.ceil(r.h/14);for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const u=(i/nu-.5)*r.w,v=(j/nv-.5)*r.h;if(bad(r.x+u*c-v*n,r.y+u*n+v*c))return false}return true}
function rsSpot(f,inside,w,h,bad,used){for(const S of[1.45,1.2,.95,.75,.55,.4])for(const gap of[26,50,85,130,190])for(const ds of[0,.012,-.012,.025,-.025,.045,-.045])for(const sd of[-1,1]){
  const s=((f+ds)%1)*TL,p=pt(s,0),q=pt((s+8)%TL,0),a=Math.atan2(q[1]-p[1],q[0]-p[0]),W=w*S,H=h*S,c=pt(s,sd*(roB(s,sd)+gap+H/2));
  if(rsInside(c[0],c[1])!==!!inside)continue;const r={x:c[0],y:c[1],a,w:W,h:H};
  if(used.some(o=>vnOver({...r,m:14},o))||!rsClear({...r,w:W+16,h:H+16},bad))continue;used.push(r);return r}}
function rsDraw(x,kind,r){const{w,h}=r,W=w/2,H=h/2,box=(a,b,c,d,col)=>{x.fillStyle=col;x.fillRect(a,b,c,d)},oval=(a,b,rx,ry,col)=>{x.fillStyle=col;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()},
  blk=(a,b,c,d,z,wall,roof)=>{box(a+z*.6,b+z*.6,c,d,'rgba(0,0,0,.28)');box(a,b,c,d+z*.5,wall);box(a,b-z*.2,c,d,roof)};
 x.save();x.translate(r.x,r.y);x.rotate(r.a);
 if(kind==='casino'){box(-W,-H,w,h,'#d9cfb8');oval(0,H*.55,H*.35,H*.25,'#4f9a52');oval(0,H*.55,H*.14,H*.1,'#4fc3d9');blk(-W*.8,-H*.85,w*.8,h*.55,16,'#e8d6ac','#f2e8cc');for(const u of[-.62,0,.62])oval(W*u,-H*.62,h*.14,h*.14,'#4f9c8c')}
 else if(kind==='hotel'){blk(-W,-H*.8,w,h*.45,22,'#d8c7a8','#f4efe4');blk(-W*.7,-H*.2,w*.7,h*.55,14,'#c9b596','#e8e0cf');box(-W*.35,0,w*.3,h*.18,'#4fc3d9')}
 else if(kind==='church'){blk(-W*.5,-H*.6,W,h*.7,14,'#e6d3b0','#a85f47');box(-3,-H*.8,6,26,'#f4efe4');box(-10,-H*.66,20,5,'#f4efe4')}
 else if(kind==='pool'){box(-W,-H,w,h,'#e9e4d8');box(-W*.82,-H*.65,w*.64,h*.65,'#2fb4d4');for(let i=1;i<6;i++)box(-W*.82,-H*.65+i*h*.108,w*.64,1,'#d9f4fa');blk(W*.62,-H*.65,W*.28,h*.65,8,'#b9c2c8','#eef1f4')}
 else if(kind==='marina'||kind==='boats'){if(kind==='marina'){box(-W,-H,w,h,'#2a7896');box(-W,-H,w,7,'#c6bda9')}for(let u=-W+12,i=0;u<W-8;u+=22,i++){const L=h*(.45+(i*7%5)*.07);box(u-1,-H+7,2,L*.3,'#8a6f4d');oval(u,-H+12+L/2,6.5,L/2,'#f6f7f9');box(u-3,-H+12+L*.3,6,L*.3,'#9fb4c4')}}
 else if(kind==='athletics'){blk(-W*.7,-H,w*.7,h*.14,12,'#9aa1aa','#e9edf1');oval(0,H*.08,W,H*.78,'#b9553d');oval(0,H*.08,W*.8,H*.56,'#4a9a4e');x.strokeStyle='#e8f0e8';x.lineWidth=1.5;x.strokeRect(-W*.5,-H*.26,W,h*.34)}
 else if(kind==='oval'){oval(0,0,W,H,'#5fa857');x.strokeStyle='#eef5ea';x.lineWidth=2;x.beginPath();x.ellipse(0,0,W*.93,H*.93,0,0,7);x.stroke();box(-7,-H*.22,14,H*.44,'#c9b27c')}
 else if(kind==='golf'){for(const[u,v,s]of[[-.5,-.2,.5],[0,.15,.55],[.5,-.1,.45]]){oval(W*u,H*v,W*s,H*s*.8,'#76b85c')}for(const[u,v]of[[-.6,-.3],[.05,.3],[.6,-.2]]){oval(W*u,H*v,13,10,'#a5d877');box(W*u,H*v-14,1.5,14,'#fff');box(W*u+1,H*v-14,8,5,'#d9433a')}for(const[u,v]of[[-.25,.25],[.3,-.35],[.75,.25]])oval(W*u,H*v,15,8,'#e8d8a0')}
 else if(kind==='msac'){box(-W,-H,w,h,'#b9bcbf');blk(-W*.92,-H*.8,w*.6,h*.65,14,'#7f8b96','#e6ebef');for(let i=0;i<5;i++)box(-W*.92+i*w*.12+4,-H*.8-3,w*.05,h*.65,'#9fc2d6');box(W*.45,-H*.6,W*.42,h*.55,'#2fb4d4')}
 else if(kind==='tents')for(let u=-W;u<W-20;u+=30)for(const v of[-H,4]){box(u+4,v+4,24,22,'rgba(0,0,0,.25)');box(u,v,24,22,'#f7f7f2');x.strokeStyle='#c3c8cc';x.beginPath();x.moveTo(u,v);x.lineTo(u+24,v+22);x.moveTo(u+24,v);x.lineTo(u,v+22);x.stroke()}
 x.restore()}
/* 시설을 먼저 잡고, 그 자리를 inRo 로 막아 건물·나무가 덮지 않게 한다 */
{const props=biomeProps;biomeProps=function(B,E){const list=RS[rsKey()];if(!list)return props(B,E);const used=[],{sc,inRo}=E,taken=rsTaken(B);window.RS_LOG=[];
 for(const[kind,f,inside,w,h]of list){if(kind==='tunnel'){ /* 반투명 지붕 */
    for(let s=f*TL;s<inside*TL;s+=10){const Q=[pt(s,-roB(s,-1)),pt(s+11,-roB(s+11,-1)),pt(s+11,roB(s+11,1)),pt(s,roB(s,1))];sc.add(1e8,x=>s3Poly(x,Q,'rgba(120,112,100,.42)'))}continue}
  const wet=kind!=='marina'&&kind!=='boats',r=rsSpot(f,inside,w,h,(a,b)=>inRo(a,b,6)||taken(a,b)||(B.vn&&B.vn.loops.length&&Math.abs(vnS(B.vn,a,b))<16)/* 울타리 선에 걸치지 않게 */||(B.road&&B.road.near(a,b,48))/* 외곽 도로 위에 두지 않게 */||((M)=>a<BB.x-M||a>BB.x+BB.w+M||b<BB.y-M||b>BB.y+BB.h+M)(biomeMargin(B.id)-12)/* 그림 가장자리에서 잘리지 않게 */||((cityTheme()||rsKey()==='albert-park')&&csRoad(B,a,b,0))||(wet&&bnWet(B,[a,b],0,8,8,0)),used);RS_LOG.push(kind+(r?':'+Math.round(r.w):':X'));if(r)sc.add(kind==='tents'||kind==='ferris'?r.y:-5e8,x=>rsDraw(x,kind,r))}
 const blocked=(a,b,m)=>inRo(a,b,m)||used.some(r=>vnOver({...r,w:r.w+28,h:r.h+28},{x:a,y:b,a:0,w:10,h:10}));
 if(rsKey()==='albert-park'){const rn=seeded(B.seed+1601);const busy=p=>[[0,0],[12,0],[-12,0],[0,12],[0,-12]].some(([u,v])=>taken(p[0]+u,p[1]+v));for(const sd of[-1,1])for(const gap of[16,42])for(let s=gap;s<TL;s+=24){const p=pt(s,sd*(roB(s,sd)+gap+rn()*8));
   if(!blocked(p[0],p[1],9)&&!busy(p)/* 피트·관중석·도로·시설 위에는 심지 않는다 */&&!bnWet(B,p,0,14,14,0))bnBroad(sc,p[0],p[1],6+rn()*3,['#2f6134','#438745','#69a957'])}}
 /* 앨버트 파크: 배경 건물은 시설·주차장·시설 도로·먼저 놓인 건물과 겹치지 않게, 나무는 건물 위에 심지 않게 */
  const keep=[bnBldg,bnHouse,bnBroad];
  if(rsKey()==='albert-park'){
   const solid=used.slice(),fit=(x,y,a,w,h)=>{const r={x,y,a,w:w+8,h:h+8};if(!rsClear(r,taken)||solid.some(q=>vnOver(q,r)))return false;solid.push(r);return true};
   bnBldg=(c,x,y,a,w,h,...z)=>{if(fit(x,y,a,w,h))keep[0](c,x,y,a,w,h,...z)};
   bnHouse=(c,x,y,a,w,h,...z)=>{if(fit(x,y,a,w*1.5,h*1.5))keep[1](c,x,y,a,w,h,...z)};
   bnBroad=(c,x,y,r,...z)=>{if(!solid.some(q=>vnOver(q,{x,y,a:0,w:r*2.4,h:r*2.4})))keep[2](c,x,y,r,...z)}}
  try{const clear=fn=>fn&&((a,b,r,h)=>!blocked(a,b,(r||8))&&fn(a,b,r,h));props(B,{...E,inRo:blocked,free:clear(E.free),free0:clear(E.free0)})}finally{[bnBldg,bnHouse,bnBroad]=keep;}}}
