/* ---------- 경기장 (stadium.js): 마이애미 = 코스 안쪽 대형 경기장, 멕시코시티 = 트랙 양옆 관중석 (실제 m 크기 비율) ---------- */
{const KM={miami:5.41,'mexico-city':4.3};
/* 다른 시설·나무보다 먼저 자리를 예약(take)해 겹치지 않게 한다 */
var stadiumProps=function(sc,free,take,planOnly){const id=rsKey();if(!KM[id])return;const m=TL*GS/(KM[id]*1000),used=[];
 const reserve=r=>{for(let y=r.y-r.h/2;y<=r.y+r.h/2+16;y+=16)for(let x=r.x-r.w/2;x<=r.x+r.w/2;x+=16)take(x,y,16)};
 /* 코스 안쪽 빈터에서 w×h(m)가 가장 크게 들어가는 자리 */
 const spot=(wm,hm)=>{for(let k=1;k>=.3;k-=.05){const w=wm*m*k,h=hm*m*k;let best=null;
   for(let y=BB.y;y<BB.y+BB.h;y+=40)for(let x=BB.x;x<BB.x+BB.w;x+=40){if(!rsInside(x,y)||used.some(u=>Math.abs(u.x-x)<(u.w+w)/2+20&&Math.abs(u.y-y)<(u.h+h)/2+20))continue;
    let ok=true;for(let i=0;i<=10&&ok;i++)for(let j=0;j<=10&&ok;j++){const X=x+(i/10-.5)*w,Y=y+(j/10-.5)*h;if(RO0(X,Y,85))ok=false}
    const d=Math.hypot(x-BB.x-BB.w/2,y-BB.y-BB.h/2);if(ok&&(!best||d<best.d))best={x,y,w,h,d,k}}
   if(best){used.push(best);if(!planOnly)reserve(best);return best}}return null};
 const box=(x,a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a-w/2,b-h/2,w,h)},line=(x,a,b,c,d,col,lw=1.2)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()},
  dot=(x,a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()},put=(wm,hm,fn)=>{const r=spot(wm,hm);if(r&&!planOnly)sc.add(r.y-r.h/2,x=>fn(x,r,r.x,r.y,r.w,r.h,seeded(71+used.length)))};
 const courts=(x,r,a,b,w,h)=>{box(x,a,b,w,h,'#7f8a92');for(let i=0;i<4;i++){const X=a-w*.36+i*w*.24;box(x,X,b,w*.19,h*.82,'#2f7fc4');x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(X-w*.07,b-h*.32,w*.14,h*.64);line(x,X-w*.095,b,X+w*.095,b,'#eef',1.5);line(x,X,b-h*.17,X,b+h*.17,'#fff')}};
 const pitch=(x,r,a,b,w,h)=>{for(let i=0;i<8;i++)box(x,a-w/2+(i+.5)*w/8,b,w/8+.5,h,i%2?'#4a9a55':'#3f8a4a');x.strokeStyle='#eef5ee';x.lineWidth=1.5;x.strokeRect(a-w*.46,b-h*.43,w*.92,h*.86);line(x,a,b-h*.43,a,b+h*.43,'#eef5ee');x.beginPath();x.arc(a,b,h*.13,0,7);x.stroke();for(const i of[-1,1])x.strokeRect(a+i*w*.39-w*.07,b-h*.2,w*.14,h*.4)};
 if(planOnly){(id==='miami'?[[260,230],[190,90],[110,60],[110,60],[120,80],[120,80]]:[[220,120],[105,68],[105,68],[105,68],[120,120]]).forEach(s=>spot(...s));return used}
 if(id==='miami'){
  put(260,230,(x,r,a,b,w,h,rn)=>{box(x,a+12,b+14,w,h,'rgba(0,0,0,.28)');box(x,a,b,w*1.06,h*1.07,'#c7c3bb');box(x,a,b,w,h,'#9aa1aa');
   for(let i=0;i<4;i++)box(x,a,b,w*(.95-i*.08),h*(.94-i*.09),['#eef0f2','#d7dbe0','#eef0f2','#cfd4da'][i]);
   box(x,a,b,w*.64,h*.62,'#0f7f93');for(let i=0;i<420;i++){const u=(rn()-.5)*w*.62,v=(rn()-.5)*h*.6;dot(x,a+u,b+v,1.3,['#fff','#f57c4a','#19c3d6','#f2c21f'][i%4])}
   const fw=w*.44,fh=h*.38;box(x,a,b,fw,fh,'#3f8a4a');for(const i of[-1,1])box(x,a+i*fw*.44,b,fw*.12,fh,'#0f8f9f');for(let i=-4;i<=4;i++)line(x,a+i*fw*.085,b-fh/2,a+i*fw*.085,b+fh/2,'#e9f3ea',1);
   for(const i of[-1,1])for(const j of[-1,1]){const X=a+i*w*.46,Y=b+j*h*.46;for(const k of[.25,.45,.65])line(x,X,Y-18,a+i*w*.46*k,b+j*h*.44,'rgba(70,76,88,.7)');line(x,X,Y,X,Y-18,'#596070',5);dot(x,X,Y-18,3,'#e8464a')}});
  put(190,90,(x,r,a,b,w,h,rn)=>{box(x,a,b,w,h,'#e8dcc0');box(x,a,b,w*.92,h*.86,'#19b8cc');for(let i=0;i<14;i++)line(x,a-w*.4+rn()*w*.7,b-h*.38+rn()*h*.76,a-w*.34+rn()*w*.7,b-h*.38+rn()*h*.76,'rgba(255,255,255,.25)');
   for(let j=-1;j<=1;j+=2){box(x,a,b+j*h*.22,w*.76,4,'#a8845c');for(let i=0;i<7;i++){const X=a-w*.33+i*w*.11,Y=b+j*h*.22+10;x.fillStyle='#fff';x.beginPath();x.ellipse(X,Y,4.5,11,0,0,7);x.fill();box(x,X,Y+2,4,7,'#37506b')}}});
  for(let n=0;n<2;n++)put(110,60,courts);
  for(let n=0;n<2;n++)put(120,80,(x,r,a,b,w,h,rn)=>{box(x,a,b,w,h,'#5f646c');for(let v=-h*.4;v<h*.42;v+=22)for(let u=-w*.44;u<w*.45;u+=10){line(x,a+u-5,b+v-8,a+u-5,b+v+8,'rgba(255,255,255,.35)',1);if(rn()<.65){box(x,a+u,b+v,6.5,13,['#d8382b','#e9ecef','#2f6fc4','#30343b','#f2c21f'][rn()*5|0]);box(x,a+u,b+v-2,5,3.5,'#9fc3da')}}})}
 else{
  put(220,120,(x,r,a,b,w,h,rn)=>{const P=(k,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,w*k,h*k,0,0,7);x.fill()};P(.5,'#c9b98c');P(.46,'#3d93b8');P(.34,'#4aa5c6');for(let i=0;i<5;i++){const u=(rn()-.5)*w*.5,v=(rn()-.5)*h*.45;x.fillStyle='#fff';x.beginPath();x.ellipse(a+u,b+v,7,3,.4,0,7);x.fill()}box(x,a+w*.34,b,w*.18,5,'#a8845c')});
  for(let n=0;n<3;n++)put(105,68,pitch);
  put(120,120,(x,r,a,b,w)=>{const R=w*.5;x.fillStyle='#3f8a4a';x.beginPath();x.moveTo(a-R*.7,b+R*.7);x.arc(a-R*.7,b+R*.7,R*1.35,-Math.PI/2,0);x.fill();x.fillStyle='#c58a55';x.beginPath();x.moveTo(a-R*.7,b+R*.7);x.arc(a-R*.7,b+R*.7,R*.6,-Math.PI/2,0);x.fill();for(const[u,v]of[[0,0],[.35,0],[.35,-.35],[0,-.35]])box(x,a-R*.7+u*R,b+R*.7+v*R,5,5,'#fff')})
  /* 트랙이 관중석 사이를 지나는 구간 */
  for(const sd of[-1,1])for(let row=0;row<6;row++)for(let s=TL*.78;s<TL*.87;s+=7){const q=(t,o)=>pt(t,sd*(roB(t,sd)+14+o)),P=[q(s,row*13),q(s+7,row*13),q(s+7,row*13+12),q(s,row*13+12)];
   if(P.some(p=>roHit(p[0],p[1],48)))continue;for(const p of P)take(p[0],p[1],10);sc.add(Math.max(...P.map(p=>p[1])),x=>{s3Poly(x,P,Math.floor(s/56)%2?['#1f8a5b','#f1efea','#c8323a'][row%3]:'#c9cdd3');x.fillStyle='#4a3f3a';x.fillRect((P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2,2.5,2.5)})}}};}

/* 건물·주차장을 놓는 코드도 경기장 자리를 피하도록: 예약 자리는 도로처럼 '막힘'으로 답한다 */
const RO0=roHit;let stadMemo={};
function stadHit(x,y,pad=0){const id=rsKey();if(id!=='miami'&&id!=='mexico-city')return false;
 if(stadMemo.key!==TR)stadMemo={key:TR,R:stadiumProps(null,null,null,true)};
 return stadMemo.R.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(y-r.y)<r.h/2+pad)}
roHit=(x,y,r)=>RO0(x,y,r)||stadHit(x,y,Math.min(r,60));
