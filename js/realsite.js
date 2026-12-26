/* 실제 배치 (realsite.js) · 그림 전용. [종류, 랩 위치 0~1, 안(1)/밖(0), 너비, 깊이]. citylook.js 뒤에 로드. 위치는 근사값 */
const RS={
 monaco:[['church',.08,0,50,70],['casino',.25,1,150,90],['hotel',.41,1,150,80],['tunnel',.45,.54],['marina',.63,0,120,90],['marina',.71,0,120,90],['pool',.78,1,120,70]],
 'albert-park':[['athletics',.1,0,180,120],['golf',.28,0,230,150],['oval',.4,0,150,120],['msac',.55,0,170,100],['boats',.66,1,110,60],['golf',.74,0,200,130],['oval',.86,0,140,110],['tents',.95,0,150,60]]};
const rsKey=()=>{const t=TK();if(!t)return'';return String(t.id==='te-preview'?(TE.id||TE.m.id):t.id).replace(/-(copy|edit).*$/,'')};
function rsInside(x,y){let c=false,a=pt(0,0);for(let s=40;s<=TL+39;s+=40){const b=pt(s%TL,0);if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;a=b}return c}
/* 원하는 랩 위치 근처에서 트랙과 겹치지 않는 자리 */
function rsSpot(f,inside,w,h,inRo,used){for(const S of[1,.75,.55])for(const gap of[14,40,80,130])for(const ds of[0,.012,-.012,.025,-.025])for(const sd of[-1,1]){
  const s=((f+ds)%1)*TL,p=pt(s,0),q=pt((s+8)%TL,0),a=Math.atan2(q[1]-p[1],q[0]-p[0]),W=w*S,H=h*S,c=pt(s,sd*(roB(s,sd)+gap+H/2));
  if(rsInside(c[0],c[1])!==!!inside)continue;const r={x:c[0],y:c[1],a,w:W,h:H},C=vnCorners(r);
  if(C.concat([c],C.map((v,i)=>[(v[0]+C[(i+1)%4][0])/2,(v[1]+C[(i+1)%4][1])/2])).some(v=>inRo(v[0],v[1],4))||used.some(o=>vnOver(r,o)))continue;used.push(r);return r}}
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
{const props=biomeProps;biomeProps=function(B,E){const list=RS[rsKey()];if(!list)return props(B,E);const used=[],{sc,inRo}=E;
 for(const[kind,f,inside,w,h]of list){if(kind==='tunnel'){ /* 반투명 지붕 */
    for(let s=f*TL;s<inside*TL;s+=10){const Q=[pt(s,-roB(s,-1)),pt(s+11,-roB(s+11,-1)),pt(s+11,roB(s+11,1)),pt(s,roB(s,1))];sc.add(1e8,x=>s3Poly(x,Q,'rgba(120,112,100,.42)'))}continue}
  const r=rsSpot(f,inside,w,h,inRo,used);if(r)sc.add(kind==='tents'?r.y:-5e8,x=>rsDraw(x,kind,r))}
 const blocked=(a,b,m)=>inRo(a,b,m)||used.some(r=>vnOver(r,{x:a,y:b,a:0,w:10,h:10}));
 if(rsKey()==='albert-park'){const rn=seeded(B.seed+1601);for(const sd of[-1,1])for(const gap of[16,42])for(let s=gap;s<TL;s+=24){const p=pt(s,sd*(roB(s,sd)+gap+rn()*8));
   if(!blocked(p[0],p[1],9)&&!bnWet(B,p,0,14,14,0))bnBroad(sc,p[0],p[1],6+rn()*3,['#2f6134','#438745','#69a957'])}}
 props(B,{...E,inRo:blocked})}}
