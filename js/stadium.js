/* ---------- 경기장 (stadium.js): 마이애미 = 코스 안쪽 대형 경기장, 멕시코시티 = 트랙 양옆 관중석 (실제 m 크기 비율) ---------- */
{const KM={miami:5.41,'mexico-city':4.3,imola:4.91};
/* 이몰라 시설 크기(m): 숲, 포도밭·들판, 육상 경기장 */
const IMOLA=[[260,170],[210,140],[170,100],[190,130],[150,95],[150,110],[110,80]];
/* 다른 시설·나무보다 먼저 자리를 예약(take)해 겹치지 않게 한다 */
var stadiumProps=function(sc,free,take,planOnly,still){const id=rsKey();if(!KM[id])return;const m=TL*GS/(KM[id]*1000),used=[];
 const reserve=r=>{for(let y=r.y-r.h/2;y<=r.y+r.h/2+16;y+=16)for(let x=r.x-r.w/2;x<=r.x+r.w/2;x+=16)take(x,y,16)};
 const Z=[];for(let s=0;s<TL;s+=16){const c=pt(s,0);Z.push([c[0],c[1],Math.max(roB(s,1),roB(s,-1))+45])}
 /* 속도를 위해 20px 격자에 미리 표시 */
 const NO=new Set(),key=(a,b)=>a*100003+b;for(const[x,y,r]of Z)for(let a=Math.floor((x-r)/20);a<=(x+r)/20;a++)for(let b=Math.floor((y-r)/20);b<=(y+r)/20;b++)if((a*20+10-x)**2+(b*20+10-y)**2<r*r)NO.add(key(a,b));
 const onRun=(x,y)=>NO.has(key(Math.floor(x/20),Math.floor(y/20)));
 /* 코스 안쪽 빈터에서 w×h(m)가 가장 크게 들어가는 자리 */
 const spot=(wm,hm)=>{for(let k=1;k>=.3;k-=.05){const w=wm*m*k,h=hm*m*k;let best=null;
   for(let y=BB.y;y<BB.y+BB.h;y+=40)for(let x=BB.x;x<BB.x+BB.w;x+=40){if(!rsInside(x,y)||used.some(u=>Math.abs(u.x-x)<(u.w+w)/2+20&&Math.abs(u.y-y)<(u.h+h)/2+20))continue;
    let ok=true;for(let i=0;i<=10&&ok;i++)for(let j=0;j<=10&&ok;j++){const X=x+(i/10-.5)*w,Y=y+(j/10-.5)*h;if(RO0(X,Y,85)||onRun(X,Y))ok=false}
    const d=Math.hypot(x-BB.x-BB.w/2,y-BB.y-BB.h/2);if(ok&&(!best||d<best.d))best={x,y,w,h,d,k}}
   if(best){used.push(best);if(!planOnly)reserve(best);return best}}return null};
 const box=(x,a,b,w,h,c)=>{x.fillStyle=c;x.fillRect(a-w/2,b-h/2,w,h)},line=(x,a,b,c,d,col,lw=1.2)=>{x.strokeStyle=col;x.lineWidth=lw;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()},
  dot=(x,a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()},put=(wm,hm,fn)=>{const r=spot(wm,hm);if(r&&!planOnly)sc.add(r.y-r.h/2,x=>fn(x,r,r.x,r.y,r.w,r.h,seeded(71+used.length)))};
 const courts=(x,r,a,b,w,h)=>{box(x,a,b,w,h,'#7f8a92');for(let i=0;i<4;i++){const X=a-w*.36+i*w*.24;box(x,X,b,w*.19,h*.82,'#2f7fc4');x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(X-w*.07,b-h*.32,w*.14,h*.64);line(x,X-w*.095,b,X+w*.095,b,'#eef',1.5);line(x,X,b-h*.17,X,b+h*.17,'#fff')}};
 const pitch=(x,r,a,b,w,h)=>{for(let i=0;i<8;i++)box(x,a-w/2+(i+.5)*w/8,b,w/8+.5,h,i%2?'#4a9a55':'#3f8a4a');x.strokeStyle='#eef5ee';x.lineWidth=1.5;x.strokeRect(a-w*.46,b-h*.43,w*.92,h*.86);line(x,a,b-h*.43,a,b+h*.43,'#eef5ee');x.beginPath();x.arc(a,b,h*.13,0,7);x.stroke();for(const i of[-1,1])x.strokeRect(a+i*w*.39-w*.07,b-h*.2,w*.14,h*.4)};
 if(planOnly){(id==='imola'?IMOLA:id==='miami'?[[260,230],[190,90],[110,60],[110,60],[120,80],[120,80]]:[[220,120],[105,68],[105,68],[105,68],[120,120]]).forEach(s=>spot(...s));return used}
 if(id==='imola'){
  const woods=(x,r,a,b,w,h,rn)=>{for(let i=0;i<w*h/230;i++){const u=rn()*6.283,q=Math.sqrt(rn()),X=a+Math.cos(u)*q*w/2,Y=b+Math.sin(u)*q*h/2,R=7+rn()*6;dot(x,X+4,Y+5,R,'rgba(0,0,0,.25)');dot(x,X,Y,R,['#2f5d34','#3a6e3b','#476f35','#5a7a33'][rn()*4|0]);dot(x,X-R*.3,Y-R*.3,R*.45,'rgba(255,255,255,.12)')}};
  const vines=(x,r,a,b,w,h,rn)=>{box(x,a,b,w,h,rn()<.5?'#8a7650':'#74824a');for(let X=a-w/2+6;X<a+w/2-3;X+=11)line(x,X,b-h/2+5,X,b+h/2-5,'#456b30',4)};
  const oval=(x,r,a,b,w,h)=>{const ring=(k,c)=>{x.fillStyle=c;x.beginPath();x.roundRect(a-w*k/2,b-h*k/2,w*k,h*k,h*k/2);x.fill()};ring(1,'#e8e2d4');ring(.96,'#c4452f');ring(.68,'#4a9a55');line(x,a,b-h*.33,a,b+h*.33,'#eef5ee');x.strokeStyle='#eef5ee';x.strokeRect(a-w*.22,b-h*.24,w*.44,h*.48)};
  [woods,woods,vines,vines,vines,oval,woods].forEach((fn,i)=>put(...IMOLA[i],fn));
  /* 남쪽: 산테르노 강과 붉은 지붕의 이몰라 시가지 (빈자리에만) */
  const rn=seeded(517),wy=imolaRiver;
  sc.add(-1e9,x=>{for(const[w,c]of[[74,'#5f7a45'],[46,'#4f8796']]){x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.beginPath();for(let a=BB.x-1500;a<=BB.x+BB.w+1500;a+=30)x.lineTo(a,wy(a));x.stroke()}});
  for(let row=0;row<5;row++)for(let a=BB.x-200;a<BB.x+BB.w+200;a+=46){const X=a+rn()*10,Y=wy(a)+80+row*44,w=24+rn()*14,h=18+rn()*9,c=['#b5523a','#c4683f','#a8452f','#d07c4e'][rn()*4|0];if(rn()<.12||!free(X,Y,22))continue;
   if(take)take(X,Y,22);sc.add(Y-h,x=>{box(x,X+4,Y+5,w,h,'rgba(0,0,0,.22)');box(x,X,Y,w,h,'#e6d3b3');box(x,X,Y-3,w,h*.75,c);line(x,X-w/2,Y-3,X+w/2,Y-3,'rgba(255,255,255,.35)')})}}
 else if(id==='miami'){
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
  foroSol(sc,still);}};}


/* 건물·주차장을 놓는 코드도 경기장 자리를 피하도록: 예약 자리는 도로처럼 '막힘'으로 답한다 */
const RO0=roHit;let stadMemo={};
function stadHit(x,y,pad=0){const id=rsKey();if(id!=='miami'&&id!=='mexico-city'&&id!=='imola')return false;
 if(stadMemo.key!==TR)stadMemo={key:TR,R:stadiumProps(null,null,null,true)};
 if(id==='imola'&&Math.abs(y-imolaRiver(x))<60+pad)return true;/* 강 자리에는 시설을 두지 않는다 */
 if(id==='mexico-city'&&(foroIn(x,y)||FORO.P.some(p=>Math.hypot(x-p[0],y-p[1])<80+pad*.8)))return true;
 return stadMemo.R.some(r=>Math.abs(x-r.x)<r.w/2+pad&&Math.abs(y-r.y)<r.h/2+pad)}
roHit=(x,y,r)=>RO0(x,y,r)||stadHit(x,y,Math.min(r,60));

/* ---------- Foro Sol: T13~T15 S자를 감싸는 말굽 관중석. 곡면(왼쪽)은 트랙이 뚫고 지나간다 ----------
   위치는 mexico-city 트랙 좌표 기준 (곡면 x=-380, 중심 y=245, 반폭 200, 길이 400) */
const FORO=(()=>{const X=-380,Y=245,H=200,R=110,L=400,P=[],arc=(cx,cy,a0,a1)=>{for(let i=0;i<=8;i++){const a=a0+(a1-a0)*i/8;P.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R])}};
 for(let x=L;x>R;x-=24)P.push([X+x,Y-H]);arc(X+R,Y-H+R,-Math.PI/2,-Math.PI);for(let y=-H+R+24;y<H-R;y+=24)P.push([X,Y+y]);
 arc(X+R,Y+H-R,Math.PI,Math.PI/2);for(let x=R+24;x<=L;x+=24)P.push([X+x,Y+H]);return{X,Y,H,L,P}})();
function foroSol(sc,still){const{P,X,Y,H,L}=FORO,
 nrm=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;let n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];
  if(n[0]*(X+L/2-P[i][0])+n[1]*(Y-P[i][1])<0)n=[-n[0],-n[1]];return n},/* n = 경기장 안쪽 */
 at=(i,d)=>{const n=nrm(i);return[P[i][0]+n[0]*d,P[i][1]+n[1]*d]},
 quad=(x,i,d0,d1,c)=>{const q=[at(i,d0),at(i+1,d0),at(i+1,d1),at(i,d1)];if(!keep[i])return false;
  x.fillStyle=c;x.strokeStyle=c;x.lineWidth=1;x.beginPath();q.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();x.stroke();return true};
 const keep=P.slice(1).map((_,i)=>![-50,-25,0,30,60].some(d=>[i,i+1].some(j=>{const p=at(j,d);return RO0(p[0],p[1],44)})));
 for(let i=0,j;i<keep.length;i=j+1){for(j=i;keep[j];j++);if(j-i<6)keep.fill(false,i,j)}
 /* 바닥·도색: 별도 캔버스에 중심선을 굵게 겹쳐 긋고 도로 폭(±50)을 지운다 → 급코너에서도 띠가 꼬이지 않는다 */
 sc.add(-1e9,x=>{const k=3,x0=X+20,y0=Y-H+30,w=L-20,h=(H-30)*2,cv=document.createElement('canvas');cv.width=w*k;cv.height=h*k;const g=cv.getContext('2d');
  g.scale(k,k);g.translate(-x0,-y0);g.fillStyle='#4b4d52';g.fillRect(x0,y0,w,h);g.lineJoin=g.lineCap='round';
  g.beginPath();for(let s=0;s<TL;s+=2){const p=pt(s,0);s?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();
  for(const[wd,col]of[[190,'#1a63c4'],[148,'#17a05d']]){g.lineWidth=wd;g.strokeStyle=col;g.stroke()}
  g.globalCompositeOperation='destination-out';g.lineWidth=100;g.strokeStyle='#000';g.stroke();x.drawImage(cv,x0,y0,w,h)});
 /* 관중 그룹: 가장 가까운 트랙 지점에 차가 오면 환호 */
 let at0=0,d0=1e12;for(let s=0;s<TL;s+=10){const p=pt(s,0),d=(p[0]-X-L/2)**2+(p[1]-Y)**2;if(d<d0){d0=d;at0=s}}
 const gi=CROWD.gr.push({at:at0,half:320/GS,hold:0,m:0,e:0})-1;
 /* 관중석(안쪽 계단) + 주황 지붕(바깥) */
 sc.add(1e9,x=>{const rn=seeded(911);for(let i=0;i<P.length-1;i++){quad(x,i,-8,62,'rgba(0,0,0,.25)');
   for(let r=0;r<5;r++)if(quad(x,i,r*11,r*11+11,r%2?'#b7bcc4':'#cdd1d7')){const n=nrm(i);for(const u of[.12,.45,.78]){const p=at(i,r*11+6),q=at(i+1,r*11+6),h=crowdH(i*7.31+r*3.7+u*11);if(h%100<12)continue;const xy=[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,Math.atan2(n[1],n[0])];if(!RO0(xy[0],xy[1],46)){const m_=crowdAdd(xy,h,gi);if(m_&&still)sc.add(2e9,x=>crowdMan(x,m_))}}}
   if(quad(x,i,-52,2,i%2?'#d98a5e':'#e29a6f')){quad(x,i,-52,-44,'#b96f48');quad(x,i,-6,2,'#f2c3a0')}}
  x.fillStyle='#fff';x.font='700 24px sans-serif';x.textAlign='center';x.save();x.translate(X-25,Y+92);x.rotate(-Math.PI/2);x.fillText('FORO SOL',0,8);x.restore()})}

const foroIn=(x,y)=>x>FORO.X&&x<FORO.X+FORO.L&&Math.abs(y-FORO.Y)<FORO.H;
/* 경기장 안을 지나는 펜스는 그리지 않는다 */
function foroCut(FL){if(rsKey()!=='mexico-city')return;FL.forEach((side,k)=>{const out=[];for(const r of side){let run=[];for(const p of r){if(foroIn(p[0],p[1])){if(run.length>1)out.push(run);run=[]}else run.push(p)}if(run.length>1)out.push(run)}FL[k]=out})}

/* 이몰라 산테르노 강의 y 위치 (패독 남쪽) */
function imolaRiver(a){return BB.y+BB.h+390+Math.sin(a/260)*34}

/* 이몰라: 강은 '물'로, 경기장 자리는 '막힘'으로 알려 나무·집·상징물이 겹치지 않게 한다 */
{const setup=biomeSetup;biomeSetup=function(...z){const B=setup(...z);if(B&&rsKey()==='imola'){const wd=B.wd;B.wd=(a,b)=>Math.min(wd(a,b),Math.abs(b-imolaRiver(a))-37)}return B};
 const props=biomeProps;biomeProps=function(B,E){if(rsKey()!=='imola')return props(B,E);const inRo=E.inRo,free=fn=>fn&&((a,b,r,h)=>!stadHit(a,b,r||8)&&fn(a,b,r,h));
  return props(B,{...E,inRo:(a,b,m)=>inRo(a,b,m)||stadHit(a,b,m||0),free:free(E.free),free0:free(E.free0)})}}
