/* ---------- 경기장 (stadium.js): 마이애미 = 코스 안쪽 대형 경기장, 멕시코시티 = 트랙 양옆 관중석 (실제 m 크기 비율) ---------- */
{const KM={miami:5.41,'mexico-city':4.3},prev=biomeProps;
biomeProps=function(B,E){prev(B,E);const id=rsKey();if(!KM[id])return;const m=TL*GS/(KM[id]*1000),sc=E.sc,used=[];
 /* 코스 안쪽 빈터에서 w×h(m)가 가장 크게 들어가는 자리 */
 const spot=(wm,hm)=>{for(let k=1;k>=.3;k-=.05){const w=wm*m*k,h=hm*m*k;let best=null;
   for(let y=BB.y;y<BB.y+BB.h;y+=40)for(let x=BB.x;x<BB.x+BB.w;x+=40){if(!rsInside(x,y)||used.some(u=>Math.abs(u.x-x)<(u.w+w)/2+20&&Math.abs(u.y-y)<(u.h+h)/2+20))continue;
    let ok=true;for(let i=0;i<=10&&ok;i++)for(let j=0;j<=10&&ok;j++)if(roHit(x+(i/10-.5)*w,y+(j/10-.5)*h,85))ok=false;
    const d=Math.hypot(x-BB.x-BB.w/2,y-BB.y-BB.h/2);if(ok&&(!best||d<best.d))best={x,y,w,h,d,k}}
   if(best){used.push(best);return best}}return null};
 const box=(x,a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a-w/2,b-h/2,w,h)};
 if(id==='miami'){const r=spot(260,230);if(r)sc.add(r.y+r.h/2,x=>{const{x:a,y:b,w,h}=r;
   box(x,a+10,b+12,w,h,'rgba(0,0,0,.28)');box(x,a,b,w,h,'#aeb4bc');box(x,a,b,w*.94,h*.93,'#eef0f2');
   box(x,a,b,w*.56,h*.54,'#19a9bd');box(x,a,b,w*.4,h*.36,'#3f8a4a');
   x.strokeStyle='#fff';x.lineWidth=2;for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(a+i*w*.08,b-h*.17);x.lineTo(a+i*w*.08,b+h*.17);x.stroke()}
   for(const i of[-1,1])for(const j of[-1,1]){box(x,a+i*w*.42,b+j*h*.42,w*.07,h*.07,'#5b6270');x.beginPath();x.moveTo(a+i*w*.42,b+j*h*.42);x.lineTo(a+i*w*.24,b+j*h*.23);x.stroke()}});
  for(let n=0;n<2;n++){const c=spot(110,60);if(c)sc.add(c.y+c.h/2,x=>{box(x,c.x,c.y,c.w,c.h,'#8c9198');for(let i=0;i<4;i++){const X=c.x-c.w*.36+i*c.w*.24;box(x,X,c.y,c.w*.19,c.h*.8,'#2f7fc4');x.strokeStyle='#fff';x.lineWidth=1.5;x.strokeRect(X-c.w*.07,c.y-c.h*.3,c.w*.14,c.h*.6)}})}}
 else{/* 트랙이 관중석 사이를 지나는 구간 */
  for(const sd of[-1,1])for(let row=0;row<6;row++)for(let s=TL*.78;s<TL*.87;s+=7){const q=(t,o)=>pt(t,sd*(roB(t,sd)+14+o)),P=[q(s,row*13),q(s+7,row*13),q(s+7,row*13+12),q(s,row*13+12)];
   if(P.some(p=>roHit(p[0],p[1],48)))continue;sc.add(Math.max(...P.map(p=>p[1])),x=>{s3Poly(x,P,Math.floor(s/56)%2?['#1f8a5b','#f1efea','#c8323a'][row%3]:'#c9cdd3');x.fillStyle='#4a3f3a';x.fillRect((P[0][0]+P[2][0])/2,(P[0][1]+P[2][1])/2,2.5,2.5)})}}};}
