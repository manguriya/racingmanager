/* 나라별 건축 양식 + 도로에 맞춘 배치 (citystyle.js) · 그림 전용. citylook.js · realsite.js 뒤에 로드 */
const CSTY={monaco:'med',madrid:'iberia',singapore:'glass',baku:'stone',jeddah:'hijaz','las-vegas':'resort',miami:'deco',detroit:'brick','albert-park':'aus'};
const AUS={w:['#d9c7a8','#b8735a','#e8e4da','#9fb0b8'],r:['#8e969c','#5f7a70','#a9533f','#c9ccce'],H:[10,10]};
/* 도로 위인가: 외곽 도로(bnCityM=0 선) 또는 그 바깥의 격자 도로 */
function csRoad(B,x,y,pad){const m=bnCityM(B,x,y);if(Math.abs(m)<36+pad)return true;if(m<0)return false;
 const c=Math.cos(B.ang),n=Math.sin(B.ang),d=t=>{const k=((t%CITY_W)+CITY_W)%CITY_W;return Math.min(k,CITY_W-k)};return d(x*c+y*n)<36+pad||d(-x*n+y*c)<36+pad}
function csBldg(sc,cx,cy,a,w,h,H,wall,roof,seed){const st=CSTY[rsKey()]||'med',v=Math.abs(seed)%3,F=s3Frame(cx,cy,a),T=S3.tilt,
  Q=(k,j=k)=>s3Quad(F,-w/2*k,-h/2*j,w/2*k,h/2*j),up=(p,z)=>[p[0],p[1]-z*T];
 if(st==='glass'||st==='resort')H*=v===0?1.5:1;
 bnBldg(sc,cx,cy,a,w,h,H,wall,roof,seed);
 if(!(sc.built&&sc.built.has(cx+','+cy)))return;/* 건물을 짓지 않은 자리에는 옥상 장식도 없다 */
 sc.add(cy+.01,x=>{const P=Q(1),poly=(pts,c)=>{x.fillStyle=c;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()},
   flat=(k,z,c,j)=>poly(Q(k,j).map(p=>up(p,z)),c),box=(k,z0,z1,wc,rc,j)=>s3Prism(x,Q(k,j),z0,z1,wc,rc),
   dome=(r,z,c)=>{const p=up([cx,cy],z);x.fillStyle=c;x.beginPath();x.ellipse(p[0],p[1],r,r*.85,0,Math.PI,0);x.ellipse(p[0],p[1],r,r*.45,0,0,Math.PI);x.fill()},
   gable=(rise,c)=>{const q=P.map(p=>up(p,H)),m=(i,j)=>up([(P[i][0]+P[j][0])/2,(P[i][1]+P[j][1])/2],H+rise),A=m(0,3),Z=m(1,2);poly([q[0],q[1],Z,A],s3Shade(c,1.12));poly([q[3],q[2],Z,A],s3Shade(c,.82));poly([q[0],q[3],A],s3Shade(c,.95));poly([q[1],q[2],Z],s3Shade(c,.95))};
  if(st==='med'){if(v<2)gable(16,roof);else{flat(.86,H+1,'#d8cdb8');flat(.45,H+1.5,'#6fa85c')}}
  else if(st==='iberia'){gable(14,roof);if(v===0)flat(.34,H+8,'#7a6a55')}                       /* 중정 */
  else if(st==='aus'){gable(16,roof);poly(s3Quad(F,-w/2,h/2,w/2,h/2+5).map(p=>up(p,5)),'#eef0ec')} /* 베란다 */
  else if(st==='hijaz'){flat(.9,H+1,'#efe9da');if(v===0)dome(Math.min(w,h)*.28,H+1,'#7fa8a0');else box(.35,H,H+7,wall,'#8a5f3a')}
  else if(st==='stone'){flat(.88,H+1,'#cdb68d');if(v===0)dome(Math.min(w,h)*.3,H+1,'#b69562');else box(.5,H,H+6,wall,roof)}
  else if(st==='deco'){box(.72,H,H+6,wall,'#f7f4ee');box(.4,H+6,H+11,'#f3b6b0','#f7f4ee');if(v===0)flat(.3,H+11.5,'#38bcd6')}
  else if(st==='brick'){flat(.9,H+1,'#5c5f66');if(v<2){dome(6,H+9,'#8a6b4d');box(.16,H,H+9,'#6e543c','#8a6b4d')}else box(.55,H,H+8,wall,roof)}
  else if(st==='glass'){box(.66,H,H+14,wall,'#dfe8ee');if(v===0)flat(.45,H+14.5,'#4f9a58');else box(.25,H+14,H+24,'#b9c8d4','#eef3f6')}
  else{box(.8,H,H+8,wall,roof);flat(.55,H+9,['#e8b64a','#e0559a','#4ac3e8'][v]);if(v===0)dome(Math.min(w,h)*.22,H+9,'#d9a441')}})}
/* 바깥: 블록 가장자리를 따라 도로를 바라보게 줄지어 놓는다 */
function csOuter(B,{sc,free,free0,take,inRo},TH){const rn=seeded(B.seed+1707),c=Math.cos(B.ang),n=Math.sin(B.ang),W=(u,v)=>[u*c-v*n,u*n+v*c],
  C=[[BB.x-500,BB.y-400],[BB.x+BB.w+500,BB.y-400],[BB.x-500,BB.y+BB.h+400],[BB.x+BB.w+500,BB.y+BB.h+400]].map(([x,y])=>[x*c+y*n,-x*n+y*c]),
  rg=k=>[Math.floor(Math.min(...C.map(q=>q[k]))/CITY_W),Math.ceil(Math.max(...C.map(q=>q[k]))/CITY_W)],[i0,i1]=rg(0),[j0,j1]=rg(1),done=[];
 for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++)for(let e=0;e<4;e++)for(let t=48;t<CITY_W-80;){
  const w=62+rn()*50,d=52+rn()*20,u=t+w/2,o=42+d/2,[du,dv]=e===0?[u,o]:e===1?[u,CITY_W-o]:e===2?[o,u]:[CITY_W-o,u],p=W(i*CITY_W+du,j*CITY_W+dv),a=B.ang+(e>1?Math.PI/2:0),r={x:p[0],y:p[1],a,w,h:d},H=(TH.H[0]+rn()*rn()*TH.H[1])*2;t+=w+9;
  if(bnCityM(B,p[0],p[1])<w*.6+40||bnWet(B,p,a,w,d,H)||inRo(p[0],p[1],w*.6)||done.some(q=>vnOver(r,q)))continue;done.push(r);take(p[0],p[1],d*.6);
  csBldg(sc,p[0],p[1],a,w,d,H,TH.w[rn()*TH.w.length|0],TH.r[rn()*TH.r.length|0],rn()*1e6|0)}}
/* 다른 코드가 무작위로 놓는 집·빌딩은 끄고 위의 배치로 바꾼다 */
{const props=biomeProps;biomeProps=function(B,E){const TH=cityTheme()||(rsKey()==='albert-park'?AUS:null);if(!TH)return props(B,E);
 const keep=[bnBldg,bnHouse];
 if(!cityTheme()){const gate=fn=>(sc,x,y,...r)=>{if(bnCityM(B,x,y)<0)fn(sc,x,y,...r)};bnBldg=gate(keep[0]);bnHouse=gate(keep[1]);try{props(B,E)}finally{[bnBldg,bnHouse]=keep}}else props(B,E);
 csOuter(B,E,TH)}}
