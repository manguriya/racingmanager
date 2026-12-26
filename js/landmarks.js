/* 상설 서킷의 상징 지형·시설 (landmarks.js) · 그림 전용. realsite.js 뒤에 로드. [종류, 랩 위치, 안(1)/밖(0), 너비, 깊이] 근사값 */
const L2=s=>s.split(';').map(q=>{const[k,f,i,w,h]=q.split(' ');return[k,+f,+i,+w,+h]});
for(const[id,s]of Object.entries({
 monza:'bank .55 1 340 220;woods .2 0 220 150;woods .45 0 220 150;woods .8 1 200 130',
 silverstone:'runway .3 1 420 90;runway .65 1 360 90;hangar .9 0 170 100',
 suzuka:'ferris .97 0 150 150;park .9 0 190 120;woods .4 0 220 140',
 'spa-francorchamps':'woods .15 0 240 160;woods .35 1 240 160;woods .55 0 260 170;village .75 0 200 130',
 'red-bull-ring':'bull .2 1 130 110;hill .4 0 260 180;hill .6 0 260 180;village .9 0 180 120',
 'yas-marina':'yashotel .72 0 220 110;dock .65 0 200 140;themepark .25 0 260 200',
 bahrain:'tower .05 1 70 70;oasis .4 1 170 110;dune .6 0 280 170;dune .25 0 240 150',
 shanghai:'lake .3 1 220 140;wing .97 0 280 80;lake .7 0 240 150',
 interlagos:'lake .45 1 210 140;lake .2 1 170 110;village .65 0 240 170',
 'mexico-city':'stadium .82 1 260 200;park .3 1 220 150',
 montreal:'rowing .85 0 440 80;biosphere .1 0 130 130;woods .5 1 220 80',
 zandvoort:'dune .2 0 240 150;dune .45 1 220 140;dune .7 0 260 160',
 hungaroring:'hill .3 0 260 180;hill .65 1 220 150;lake .8 0 150 100',
 imola:'river .15 0 380 70;woods .5 1 200 140;village .85 0 220 150',
 'barcelona-catalunya':'hill .45 0 240 160;village .8 0 200 130'}))RS[id]=L2(s);
/* 유원지 · 관람차: 높이가 있는 것은 세워 그리고 바닥 그림자를 둔다 (회전 없이, 화면 위쪽이 높이) */
function lmFun(x,kind,W,H,rn){
 const oval=(a,b,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()},
  line=(P,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()},
  tree=(a,b,s)=>{oval(a+s*.8,b+s*.5,s*1.1,s*.6,'rgba(15,30,10,.3)');oval(a,b-s*.7,s,s,'#2f6134');oval(a-s*.25,b-s*.95,s*.65,s*.65,'#4f8c45')},
  tent=(a,b,s,c)=>{oval(a+s*.7,b+s*.4,s*1.15,s*.55,'rgba(0,0,0,.25)');x.fillStyle='#e9e2d2';x.fillRect(a-s,b-s*.7,s*2,s*.7);oval(a,b,s,s*.35,'#cfc5ae');
   for(let i=0;i<8;i++){const t=i/8*6.2832,u=(i+1)/8*6.2832;x.fillStyle=i%2?'#f6f1e4':c;x.beginPath();x.moveTo(a,b-s*1.9);x.lineTo(a+Math.cos(t)*s*1.1,b-s*.7+Math.sin(t)*s*.45);x.lineTo(a+Math.cos(u)*s*1.1,b-s*.7+Math.sin(u)*s*.45);x.fill()}oval(a,b-s*1.95,1.6,1.6,c)};
 if(kind==='ferris'){const R=Math.min(W,H)*.92,cy=-R*.55,RX=R*.95,RY=R*.88,at=(t,d=0)=>[Math.cos(t)*RX+d,cy+Math.sin(t)*RY-d*.5];
  oval(R*.35,R*.55,R*1.15,R*.36,'rgba(0,0,0,.14)');oval(0,R*.5,R*.9,R*.28,'#b9b2a0');x.save();x.translate(R*.3,R*.52);x.scale(1,.3);x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=4;x.beginPath();x.arc(0,0,R*.9,0,7);x.stroke();x.restore();
  line([[-R*.42+8,R*.38],[8,cy-4],[R*.42+8,R*.38]],4,'#7d8692');
  for(const d of[8,0]){x.strokeStyle=d?'#8f97a3':'#f4f6f9';x.lineWidth=d?2.4:3.4;x.beginPath();x.ellipse(d,cy-d*.5,RX,RY,0,0,7);x.stroke()}
  for(let k=0;k<12;k++){const t=k*.5236+.2;line([[0,cy],at(t)],1.2,'#dfe4ea');line([at(t),at(t,8)],1.4,'#aab2bd')}
  line([[-R*.48,R*.52],[0,cy],[R*.48,R*.52]],5,'#c9d0d9');line([[-R*.24,cy*.05],[R*.24,cy*.05]],2.4,'#c9d0d9');oval(0,cy,6,6,'#d9433a');
  for(let k=0;k<12;k++){const[a,b]=at(k*.5236+.2),c=['#e0533f','#3f7fd0','#e8b64a'][k%3];x.fillStyle=c;x.fillRect(a-6,b+1,12,9);x.fillStyle='rgba(255,255,255,.7)';x.fillRect(a-4.5,b+3,9,3);x.fillStyle='rgba(0,0,0,.3)';x.fillRect(a-6,b+8,12,2);oval(a,b+1,7,3,c)}
  return}
 /* 부지: 들쭉날쭉한 포장 광장 + 산책로 + 둘레 나무 */
 const ph=rn()*7,blob=(k,c)=>{x.fillStyle=c;x.beginPath();for(let t=0;t<6.28;t+=.12){const m=k*(1+.08*Math.sin(t*3+ph)+.05*Math.sin(t*7+ph));x.lineTo(Math.cos(t)*W*m,Math.sin(t)*H*m)}x.fill()};
 blob(1.04,'rgba(110,135,70,.45)');blob(.96,'#b7ad93');blob(.9,'#cdc3a8');
 oval(-W*.38,H*.3,W*.3,H*.28,'#78a355');oval(W*.45,-H*.35,W*.25,H*.25,'#78a355');
 x.strokeStyle='#e6dec6';x.lineWidth=9;x.beginPath();x.ellipse(0,0,W*.55,H*.48,0,0,7);x.stroke();
 /* 롤러코스터: 바닥 그림자 → 기둥 → 솟았다 내려오는 레일 */
 const T=[];for(let i=0;i<=72;i++){const t=i/72*6.2832,a=Math.cos(t)*W*.72,b=Math.sin(t)*H*.6+Math.sin(t*2)*H*.12,z=12+26*Math.pow(Math.sin(t*1.5),2);T.push([a,b,z])}
 line(T.map(p=>[p[0]+p[2]*.6,p[1]+p[2]*.3]),4,'rgba(0,0,0,.2)');for(let i=0;i<72;i+=4)line([[T[i][0],T[i][1]],[T[i][0],T[i][1]-T[i][2]]],1.6,'#8a8f98');
 const rail=T.map(p=>[p[0],p[1]-p[2]]);line(rail,5.5,'#8e2c34');line(rail,3,'#d9574a');line(rail,.8,'#ffe3d8');
 const big=kind==='themepark';
 tent(-W*.22,-H*.12,big?24:17,'#d9433a');tent(W*.2,H*.16,15,'#3f7fd0');tent(W*.1,-H*.22,11,'#e8a33a');
 for(const[u,v,c]of[[-.3,.28,'#4a9a4e'],[-.12,.34,'#d9433a'],[.38,-.02,'#3f7fd0']])tent(W*u,H*v,8,c);
 for(let i=0;i<46;i++){const t=i/46*6.2832+rn()*.1;if(rn()<.8)tree(Math.cos(t)*W*(.92+rn()*.1),Math.sin(t)*H*(.92+rn()*.1),4.5+rn()*4)}
}
function lmDraw(x,kind,r){const W=r.w/2,H=r.h/2,rn=seeded(Math.abs(r.x*7+r.y)|1),box=(a,b,c,d,col)=>{x.fillStyle=col;x.fillRect(a,b,c,d)},oval=(a,b,rx,ry,col)=>{x.fillStyle=col;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()},
  line=(pts,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()},
  scatter=(n,fn)=>{for(let i=0;i<n;i++){const a=rn()*7,d=Math.sqrt(rn());fn(Math.cos(a)*d*W,Math.sin(a)*d*H)}};
 x.save();x.translate(r.x,r.y);x.rotate(r.a);x.lineCap='round';
 if(kind==='ferris'||kind==='park'||kind==='themepark'){x.rotate(-r.a);lmFun(x,kind,W,H,rn);x.restore();return true}
 if(kind==='bank'){for(const[w,c]of[[46,'#8b8880'],[36,'#a9a59b'],[2,'#d8d4c8']]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.ellipse(0,0,W-24,H-24,0,.5,5.4);x.stroke()}}
 else if(kind==='woods')scatter(90,(a,b)=>{oval(a+3,b+4,11,9,'rgba(0,0,0,.25)');oval(a,b,11,10,['#2e5c33','#386e3a','#47814a'][rn()*3|0])});
 else if(kind==='runway'){box(-W,-H*.45,r.w,H*.9,'#8d9093');for(let u=-W+14;u<W-20;u+=34)box(u,-2,18,4,'#eceee9');for(let v=-H*.35;v<H*.3;v+=9){box(-W+4,v,16,4,'#eceee9');box(W-20,v,16,4,'#eceee9')}}
 else if(kind==='hangar'||kind==='wing'){box(-W+8,-H+10,r.w,r.h,'rgba(0,0,0,.25)');const n=kind==='wing'?8:3;for(let i=0;i<n;i++){const u=-W+i*r.w/n;box(u,-H,r.w/n-5,r.h,kind==='wing'?'#e8ecef':'#aeb6bd');box(u,-4,r.w/n-5,8,kind==='wing'?'#c0453c':'#79828b')}}
 else if(kind==='ferris'){x.strokeStyle='#f2f4f7';x.lineWidth=5;x.beginPath();x.arc(0,0,W*.85,0,7);x.stroke();for(let k=0;k<12;k++){const a=k*.5236,u=Math.cos(a)*W*.85,v=Math.sin(a)*H*.85;line([[0,0],[u,v]],1.5,'#f2f4f7');oval(u,v,7,7,['#e0533f','#3f7fd0','#e8b64a'][k%3])}}
 else if(kind==='park'||kind==='themepark'){box(-W,-H,r.w,r.h,'#cfc6ae');scatter(14,(a,b)=>oval(a*.85,b*.85,9+rn()*12,8+rn()*9,['#d9433a','#3f7fd0','#e8b64a','#4a9a4e'][rn()*4|0]));x.strokeStyle='#b03a48';x.lineWidth=4;x.beginPath();x.ellipse(0,0,W*.7,H*.5,.3,0,7);x.stroke();if(kind==='themepark')oval(-W*.2,0,W*.45,H*.5,'#b8352f')}
 else if(kind==='village')scatter(26,(a,b)=>{box(a-10+4,b-8+5,22,16,'rgba(0,0,0,.25)');box(a-10,b-8,22,8,'#b4573f');box(a-10,b,22,8,'#94432f')});
 else if(kind==='bull'){oval(0,0,W,H,'#d8d2c2');x.strokeStyle='#c43b30';x.lineWidth=9;x.beginPath();x.arc(0,8,W*.6,3.3,6.1);x.stroke();oval(0,4,W*.34,H*.24,'#8a5a32');line([[-W*.3,0],[-W*.62,-H*.45]],5,'#e8c65a');line([[W*.3,0],[W*.62,-H*.45]],5,'#e8c65a')}
 else if(kind==='hill')for(let k=0;k<5;k++){const s=1-k*.18;oval(5-k*4,6-k*5,W*s,H*s,'rgba(40,50,25,.14)');oval(-k*4,-k*5,W*s*.94,H*s*.92,'rgba(190,200,120,'+(.14+k*.04)+')')}
 else if(kind==='dune')for(let i=0;i<9;i++){const a=(rn()-.5)*r.w*.7,b=(rn()-.5)*r.h*.7;oval(a+5,b+7,W*.34,H*.2,'rgba(110,85,45,.28)');oval(a,b,W*.34,H*.2,'#dcc48c');oval(a-6,b-4,W*.2,H*.09,'#ecd9a8')}
 else if(kind==='tower'){oval(14,18,W,H*.7,'rgba(0,0,0,.28)');for(let k=0;k<6;k++)oval(0,-k*7,W*(.8-k*.02),H*(.7-k*.02),k%2?'#e9e2d2':'#b9ac92');oval(0,-44,W*.45,H*.38,'#7fa8c0')}
 else if(kind==='oasis'||kind==='lake'||kind==='dock'){const ph=rn()*7,blob=(k,col)=>{x.fillStyle=col;x.beginPath();for(let t=0;t<6.3;t+=.2){const m=k*(1+.13*Math.sin(t*3+ph)+.08*Math.sin(t*5+ph*2))*.86;t?x.lineTo(Math.cos(t)*W*m,Math.sin(t)*H*m):x.moveTo(Math.cos(t)*W*m,Math.sin(t)*H*m)}x.fill()};blob(1,kind==='lake'?'#8b9a6a':'#cbbf9f');blob(.9,'#2c7fa0');oval(-W*.25,-H*.2,W*.4,H*.22,'rgba(160,225,235,.35)');
   if(kind==='dock')for(let u=-W*.6;u<W*.6;u+=24)oval(u,H*.2,6,18,'#f4f6f8');if(kind==='oasis')scatter(18,(a,b)=>oval(a*1.05,b*1.05,7,7,'#3f7d3a'))}
 else if(kind==='yashotel'){for(const u of[-W*.5,W*.5]){oval(u+8,12,W*.48,H*.75,'rgba(0,0,0,.25)');oval(u,0,W*.48,H*.75,'#dfe6ee');for(let k=-3;k<=3;k++)line([[u+k*13-18,-H*.65],[u+k*13+18,H*.65]],1.5,'#8f7fd0')}box(-W*.2,-10,W*.4,20,'#c9d2da')}
 else if(kind==='stadium'){oval(0,0,W,H,'#8d949d');oval(0,-8,W*.94,H*.92,'#dfe3e8');oval(0,-8,W*.72,H*.68,'#b9553d');oval(0,-8,W*.5,H*.46,'#3f8a4a')}
 else if(kind==='rowing'||kind==='river'){if(kind==='river'){const P=[];for(let u=-W;u<=W;u+=12)P.push([u,Math.sin(u/55)*H*.35]);line(P,H*1.3,'#8b9a6a');line(P,H*.95,'#2c7fa0')}else{box(-W,-H,r.w,r.h,'#cbbf9f');box(-W,-H*.75,r.w,H*1.5,'#2c7fa0')}if(kind==='rowing')for(let k=-2;k<=2;k++)for(let u=-W+10;u<W;u+=18)box(u,k*H*.26,4,3,'#f4d35e')}
 else if(kind==='biosphere'){oval(10,14,W,H*.8,'rgba(0,0,0,.25)');oval(0,0,W*.9,H*.9,'rgba(215,230,240,.85)');x.strokeStyle='#6f8798';x.lineWidth=1.2;for(let k=1;k<5;k++){x.beginPath();x.ellipse(0,0,W*.9*k/5,H*.9,0,0,7);x.stroke();x.beginPath();x.ellipse(0,0,W*.9,H*.9*k/5,0,0,7);x.stroke()}}
 else{x.restore();return false}
 x.restore();return true}
{const old=rsDraw;rsDraw=function(x,kind,r){const mine=!RS_OLD.has(rsKey())&&lmDraw(x,kind,r);if(!mine)old(x,kind,r)}}
var RS_OLD=new Set(['monaco','albert-park']);
