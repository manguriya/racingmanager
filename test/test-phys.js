/* 물리 코어 단독 시험: node test/test-phys.js */
const{PHY,PHY_ROAD,phBody,phStep,phCollide,phWall}=require('../js/phys.js');
const kmh=b=>Math.hypot(b.vx,b.vy)*3.6,F=1/60,out=[],chk=(name,v,lo,hi)=>{const ok=v>=lo&&v<=hi;out.push(ok);console.log((ok?'OK  ':'FAIL'),name,+v.toFixed(2),`(${lo}~${hi})`)};
let b=phBody(0,0,0),t=0;while(kmh(b)<100&&t<20){phStep(b,{thr:1},F);t+=F}chk('0→100km/h (s)',t,2,3.5);
while(t<60){phStep(b,{thr:1},F);t+=F}chk('최고 속도 (km/h)',kmh(b),310,360);
for(const[v,lo,hi]of[[100,14,32],[300,80,140]]){b=phBody(0,0,0,v/3.6);while(kmh(b)>1)phStep(b,{brk:1},F);chk(v+'→0 제동거리 (m)',b.x,lo,hi)}
const corner=(v,steer,sf)=>{const b=phBody(0,0,0,v/3.6);let g=0;for(let i=0;i<180;i++){const px=b.vx,py=b.vy,V=Math.hypot(px,py)||1;phStep(b,{steer:steer*Math.min(1,i/60),thr:Math.max(0,Math.min(1,(v-kmh(b))/8))},F,sf);g=Math.max(g,Math.abs((b.vy-py)*px-(b.vx-px)*py)/V/F/9.81)}return{b,g}};
chk('250km/h 최대 횡가속 (g)',Math.max(...[.05,.08,.12,.16].map(s=>corner(250,s).g)),3,5.5);
chk('젖은 노면에서 횡가속 비율',corner(150,.5,{...PHY_ROAD,mu:.6}).g/corner(150,.5).g,.4,.8);
b=phBody(0,0,0,50);for(let i=0;i<120;i++)phStep(b,{steer:.4,thr:1},F,{...PHY_ROAD,mu:.45});chk('미끄러운 곳에서 풀스로틀 선회 → 돌아감 (rad)',Math.abs(b.a-Math.atan2(b.vy,b.vx)),.5,100);
const A=phBody(0,0,0,60),B=phBody(5,.8,0,40),p=()=>[A.vx+B.vx,A.vy+B.vy],p0=p();phCollide(A,B);chk('충돌 전후 운동량 차',Math.hypot(p()[0]-p0[0],p()[1]-p0[1]),0,1e-6);
const W=phBody(0,.5,-.4,40);let deep=0;for(let i=0;i<120;i++){phStep(W,{},F);phWall(W,0,0,0,1);deep=Math.max(deep,-W.y)}chk('벽 뚫고 들어간 깊이 (m)',deep,0,.05);chk('2초 뒤 벽에서 떨어지는 속도 (m/s)',W.vy,-.1,20);
const run=fps=>{const b=phBody(0,0,0,40);for(let i=0;i<fps*2;i++)phStep(b,{steer:.2,thr:.5},1/fps);return b},r1=run(30),r2=run(144);chk('30fps·144fps 위치 차 (m)',Math.hypot(r1.x-r2.x,r1.y-r2.y),0,.5);
const top=x=>{const b=phBody(0,0,0,80);for(let i=0;i<3600;i++)phStep(b,{thr:1,x},F);return kmh(b)};chk('X 모드 최고 속도 증가 (km/h)',top(1)-top(0),15,70);
const C=Array.from({length:20},(_,i)=>phBody(i*20,0,0,60)),t0=process.hrtime.bigint();for(let f=0;f<600;f++)for(const c of C)phStep(c,{steer:.1,thr:.6},F);
chk('20대 60fps 한 프레임 계산 (ms)',Number(process.hrtime.bigint()-t0)/6e8,0,1);
process.exit(out.every(Boolean)?0:1);
