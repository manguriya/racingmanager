/* ---------- 시작 화면 배경: 중계 컷 편집 (homebg.js) ----------
   등록된 서킷(CIRC)을 하나씩 골라 항공 중계 · 온보드 추적 · 코너 중계 컷으로 5~7초씩 보여 주고,
   컷마다 날씨(맑음·흐림·비·폭우·해질녘·야간·안개)와 바이옴(숲·사막·도심·바닷가…)이 바뀐다.
   화면 구석에는 중계 자막(트랙 이름·날씨·카메라)이 뜬다. 이 파일을 index.html 에서 빼면 home.js 의 단순 배경으로 돌아간다. */
const HM_WX={
 clear:{n:'맑음',ic:'☀️',w:3},cloud:{n:'흐림',ic:'☁️',w:2,tint:'rgba(70,80,100,.2)'},
 rain:{n:'비',ic:'🌧',w:3,wet:1,rain:150,tint:'rgba(25,35,60,.3)'},storm:{n:'폭우',ic:'⛈',w:1,wet:1,rain:300,tint:'rgba(10,18,36,.48)',flash:1},
 dusk:{n:'해질녘',ic:'🌇',w:2,tint:'rgba(255,120,50,.22)',glare:1},night:{n:'야간',ic:'🌙',w:3,tint:'rgba(4,8,26,.62)',night:1},
 fog:{n:'안개',ic:'🌫',w:1,tint:'rgba(205,215,225,.45)'}};
const HM_BP={meadow:['#6f9a4f','#3f7a3a','#5a8a45'],forest:['#3e6a3f','#1f4a2a','#2c5a33'],mountain:['#7d7a68','#5d5a4c','#c9c7bd'],coast:['#cdbf94','#2a78a8','#3b92c0'],lake:['#6f9a58','#3d86a8','#2f6f90'],desert:['#d9bf86','#c49a5d','#e8d29e'],city:['#6f7379','#4a4e56','#8b9099'],rural:['#a9b869','#c9b45a','#7f9f4e'],tropical:['#2f7a42','#1c5a30','#e0c070']};
const HM_CAM={aerial:'항공 중계',chase:'온보드 추적',corner:'코너 중계'};

function hmBg(){const cv=$('#hmBg');if(!cv)return;const x=cv.getContext('2d');if(!x)return;
 const home=document.getElementById('home');if(!home)return;
 let cap=document.getElementById('hmCap');if(!cap){cap=document.createElement('div');cap.id='hmCap';home.appendChild(cap)}
 const pool=CIRC.filter(t=>t.p&&t.p.length>=60);if(!pool.length)return;
 const rr=(a,b)=>a+Math.random()*(b-a),pk=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>a.map(v=>[Math.random(),v]).sort((p,q)=>p[0]-q[0]).map(v=>v[1]);
 const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
 const F=window.HM_FORCE||{};let order=shuf(pool),oi=0,lastWx='',lastCam='',SH=null,W=0,H=0,last=performance.now();
 const cols=[...AI.map(a=>a[1]),'#2f58b8','#ffb43a','#f2f2f2'];
 /* ---- 한 컷 만들기 ---- */
 function build(T,cam,wk){
  const raw=[];for(let i=0;i+1<T.p.length;i+=2)raw.push([T.p[i],T.p[i+1]]);
  const n=raw.length,dense=[];
  for(let i=0;i<n;i++){const a=raw[(i+n-1)%n],b=raw[i],c=raw[(i+1)%n],m0=[(a[0]+b[0])/2,(a[1]+b[1])/2],m1=[(b[0]+c[0])/2,(b[1]+c[1])/2];
   for(let k=0;k<6;k++){const u=k/6,v=1-u;dense.push([v*v*m0[0]+2*u*v*b[0]+u*u*m1[0],v*v*m0[1]+2*u*v*b[1]+u*u*m1[1]])}}
  const dn=dense.length,cum=[0];for(let i=0;i<dn;i++){const a=dense[i],b=dense[(i+1)%dn];cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
  const TL=cum[dn],N=360,S=[];let j=0;
  for(let i=0;i<N;i++){const s=TL*i/N;while(j<dn-1&&cum[j+1]<s)j++;const a=dense[j],b=dense[(j+1)%dn],f=(s-cum[j])/Math.max(1e-6,cum[j+1]-cum[j]);S.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}
  const Hd=S.map((p,i)=>{const a=S[(i+N-1)%N],b=S[(i+1)%N];return Math.atan2(b[1]-a[1],b[0]-a[0])});
  const cu=Hd.map((h,i)=>Math.abs(wrapA(Hd[(i+3)%N]-Hd[(i+N-3)%N]))),sp0=cu.map(v=>1-Math.min(.6,v*1.1));
  const sp=sp0.map((v,i)=>{let m=v;for(let k=1;k<=12;k++)m=Math.min(m,sp0[(i+k)%N]+k*.035);return m});
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;S.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  const bw=x1-x0,bh=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2,diag=Math.hypot(bw,bh),rw=diag*.022,bio=biomeOf(T),P=HM_BP[bio]||HM_BP.meadow;
  const path=new Path2D();S.forEach((p,i)=>i?path.lineTo(p[0],p[1]):path.moveTo(p[0],p[1]));path.closePath();
  /* 코스 바깥 장식(나무·건물·호수·모래언덕…) */
  const far=(px,py)=>{let d=1e18;for(let i=0;i<N;i+=2){const q=S[i],dd=(q[0]-px)**2+(q[1]-py)**2;if(dd<d)d=dd}return Math.sqrt(d)};
  const dec=[],cnt=bio=='city'?90:bio=='desert'?36:150,pad=diag*.55;
  for(let k=0;k<cnt*3&&dec.length<cnt;k++){const px=cx+rr(-1,1)*(bw/2+pad),py=cy+rr(-1,1)*(bh/2+pad),d=far(px,py);if(d<rw*5)continue;dec.push({x:px,y:py,d,r:rw*rr(.8,2.4),a:rr(0,6.28),h:Math.random()})}
  /* 차 */
  const ncar=cam=='aerial'?14:12,cars=[];
  const lead=cam=='corner'?0:Math.floor(rr(0,N));
  let ci=0;if(cam=='corner'){const top=cu.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).slice(0,40);ci=pk(top)[1]}
  for(let i=0;i<ncar;i++){const s=cam=='aerial'?(N*i/ncar+rr(-6,6)):cam=='corner'?(ci-16-i*7+N*4)%N:(lead-i*9+N*4)%N;
   cars.push({s:(s%N+N)%N,k:rr(.97,1.03),c:cols[(i+Math.floor(rr(0,5)))%cols.length],o:rr(-.2,.2),w:rr(.3,.9),ph:rr(0,6.28),x:0,y:0,h:0})}
  const sh={T,cam,wk,wx:HM_WX[wk],S,Hd,sp,N,rw,bio,P,path,dec,cars,bw,bh,cx,cy,diag,ci,t:0,dur:cam=='aerial'?6.8:cam=='chase'?6.2:5.4,
   lapT:rr(26,32),cam3:{x:cx,y:cy,z:1,a:0},parts:[],drops:[],ang0:rr(-.5,.5),ang1:rr(-.5,.5),flash:0,tgt:Math.min(2,ncar-1)};
  const wxc=sh.wx;if(wxc.rain)for(let i=0;i<wxc.rain;i++)sh.drops.push({x:Math.random(),y:Math.random(),v:rr(.9,1.6)});
  carsStep(sh,0);camInit(sh);return sh}
 function carsStep(sh,dt){const{N,S,sp,rw}=sh;
  for(const c of sh.cars){const i=Math.floor(c.s)%N;c.s=(c.s+N/sh.lapT*sp[i]*c.k*dt)%N;const f=c.s-Math.floor(c.s),i0=Math.floor(c.s)%N,i1=(i0+1)%N,i2=(i0+3)%N,
   px=S[i0][0]+(S[i1][0]-S[i0][0])*f,py=S[i0][1]+(S[i1][1]-S[i0][1])*f,h=Math.atan2(S[i2][1]-S[i0][1],S[i2][0]-S[i0][0]),off=(c.o+Math.sin(sh.t*c.w+c.ph)*.18)*rw;
   c.x=px-Math.sin(h)*off;c.y=py+Math.cos(h)*off;c.h=h}}
 function camInit(sh){const c=sh.cam3,t=sh.tgt;
  if(sh.cam=='chase'){const k=sh.cars[t];c.x=k.x;c.y=k.y;c.a=-Math.PI/2-k.h}
  else if(sh.cam=='corner'){c.x=sh.S[sh.ci][0];c.y=sh.S[sh.ci][1];c.a=-Math.PI/2-sh.Hd[sh.ci]+rr(-.9,.9);sh.zc=H/(sh.rw*rr(17,26))}}
 function camStep(sh,dt){const c=sh.cam3;
  if(sh.cam=='aerial'){c.x=sh.cx;c.y=sh.cy;c.z=Math.min(W*.8/sh.bw,H*.82/sh.bh)*(1+.05*Math.sin(sh.t*.4));c.a=sh.ang0+(sh.ang1-sh.ang0)*Math.min(1,sh.t/sh.dur)}
  else if(sh.cam=='chase'){const k=sh.cars[sh.tgt],a=1-Math.exp(-dt*6);c.x+=(k.x+Math.cos(k.h)*sh.rw*2.2-c.x)*a;c.y+=(k.y+Math.sin(k.h)*sh.rw*2.2-c.y)*a;c.a+=wrapA(-Math.PI/2-k.h-c.a)*(1-Math.exp(-dt*2.5));c.z=H/(sh.rw*15)*(1+.04*Math.sin(sh.t))}
  else{c.z=sh.zc*(1+.03*sh.t);const d=sh.rw*.6*dt;c.x+=Math.cos(sh.Hd[sh.ci])*d;c.y+=Math.sin(sh.Hd[sh.ci])*d}
  const pu=Math.max(0,1-sh.t/1.2);c.zz=c.z*(1+.2*pu*pu)}
 /* ---- 그리기 ---- */
 function drawCar(sh,c,lit){const rw=sh.rw,L=rw*.95,w=rw*.2;x.save();x.translate(c.x,c.y);x.rotate(c.h);
  x.fillStyle='rgba(0,0,0,.28)';x.fillRect(-L*.46,-w*.38,L,w);
  x.fillStyle='#0c0d10';for(const[a,s]of[[.28,-1],[.28,1],[-.3,-1],[-.3,1]])x.fillRect(L*a-L*.09,s*w-w*.28,L*.18,w*.56);
  x.fillStyle=c.c;x.fillRect(-L*.42,-w*.5,L*.84,w);x.fillRect(L*.3,-w*.28,L*.2,w*.56);
  x.fillStyle='#16181d';x.fillRect(L*.46,-w*1.35,L*.07,w*2.7);x.fillStyle=c.c;x.fillRect(-L*.53,-w*1.1,L*.09,w*2.2);
  x.fillStyle='#f4f4f4';x.beginPath();x.arc(-L*.02,0,w*.27,0,6.3);x.fill();
  if(lit){x.globalCompositeOperation='lighter';let g=x.createRadialGradient(L*1.2,0,0,L*1.2,0,rw*3.4);g.addColorStop(0,'rgba(255,244,200,.5)');g.addColorStop(1,'rgba(255,244,200,0)');x.fillStyle=g;x.beginPath();x.arc(L*1.2,0,rw*3.4,0,6.3);x.fill();
   g=x.createRadialGradient(-L*.55,0,0,-L*.55,0,rw*.9);g.addColorStop(0,'rgba(255,40,30,.7)');g.addColorStop(1,'rgba(255,40,30,0)');x.fillStyle=g;x.beginPath();x.arc(-L*.55,0,rw*.9,0,6.3);x.fill();x.globalCompositeOperation='source-over'}
  x.restore()}
 function frame(sh,dt){const wx=sh.wx,rw=sh.rw,c=sh.cam3,P=sh.P,wet=wx.wet,night=wx.night;
  x.fillStyle=P[0];x.fillRect(0,0,W,H);
  x.save();x.translate(W*.6,H*.5);x.rotate(c.a);x.scale(c.zz,c.zz);x.translate(-c.x,-c.y);x.lineJoin='round';x.lineCap='butt';
  /* 장식 */
  for(const d of sh.dec){const R=Math.min(d.r*3,d.d-rw*3.8),b=sh.bio;
   if(b=='city'){x.save();x.translate(d.x,d.y);x.rotate(d.a);x.fillStyle=P[1];x.fillRect(-d.r*1.2,-d.r*.9,d.r*2.4,d.r*1.8);x.fillStyle=P[2];x.fillRect(-d.r*1.0,-d.r*.7,d.r*1.2,d.r*.9);x.restore()}
   else if(b=='desert'){if(R>rw){x.fillStyle=d.h<.5?P[2]:P[1];x.globalAlpha=.55;x.beginPath();x.ellipse(d.x,d.y,R,R*.5,d.a,0,6.3);x.fill();x.globalAlpha=1}}
   else if(b=='rural'){if(R>rw){x.fillStyle=d.h<.5?P[1]:P[2];x.globalAlpha=.6;x.save();x.translate(d.x,d.y);x.rotate(d.a);x.fillRect(-R,-R*.6,R*2,R*1.2);x.restore();x.globalAlpha=1}}
   else if((b=='coast'||b=='lake')&&d.h<.22){if(R>rw){x.fillStyle=P[1];x.beginPath();x.arc(d.x,d.y,R,0,6.3);x.fill();x.strokeStyle=P[2];x.lineWidth=rw*.25;x.stroke()}}
   else if(b=='mountain'){if(R>rw){x.fillStyle=d.h<.6?P[1]:P[2];x.globalAlpha=.6;x.beginPath();x.arc(d.x,d.y,R*.8,0,6.3);x.fill();x.globalAlpha=1}}
   else{x.fillStyle='rgba(0,0,0,.25)';x.beginPath();x.arc(d.x+d.r*.25,d.y+d.r*.25,d.r,0,6.3);x.fill();x.fillStyle=d.h<.5?P[1]:P[2];x.beginPath();x.arc(d.x,d.y,d.r,0,6.3);x.fill()}}
  /* 코스 */
  const city=sh.bio=='city';
  x.strokeStyle=city?'#3d4047':'rgba(0,0,0,.16)';x.lineWidth=rw*(city?5.2:7.6);x.stroke(sh.path);
  if(!city){x.strokeStyle=sh.bio=='desert'?'#e3cc94':'#b5a67f';x.lineWidth=rw*4.2;x.stroke(sh.path)}
  x.strokeStyle='#eceff5';x.lineWidth=rw*1.5;x.stroke(sh.path);
  x.strokeStyle='#c9382c';x.setLineDash([rw*.9,rw*.9]);x.stroke(sh.path);x.setLineDash([]);
  x.strokeStyle=wet?'#1b2232':'#343f5a';x.lineWidth=rw;x.stroke(sh.path);
  x.strokeStyle=wet?'rgba(0,0,0,.28)':'rgba(0,0,0,.2)';x.lineWidth=rw*.38;x.stroke(sh.path);
  if(wet){x.strokeStyle='rgba(170,195,255,.09)';x.lineWidth=rw*.9;x.stroke(sh.path);x.strokeStyle='rgba(220,235,255,.14)';x.lineWidth=rw*.07;x.setLineDash([rw*2.2,rw*3.5]);x.lineDashOffset=-sh.t*rw*3;x.stroke(sh.path);x.setLineDash([])}
  x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=rw*.05;x.setLineDash([rw*.8,rw*.8]);x.stroke(sh.path);x.setLineDash([]);
  {const a=sh.S[0],h=sh.Hd[0];x.save();x.translate(a[0],a[1]);x.rotate(h);x.fillStyle='#fff';x.fillRect(-rw*.12,-rw*.55,rw*.24,rw*1.1);x.fillStyle='#111';for(let k=0;k<4;k++)x.fillRect(-rw*.12,-rw*.55+k*rw*.275,rw*.12,rw*.137);x.restore()}
  const tint=(a)=>{x.restore();x.fillStyle=a;x.fillRect(0,0,W,H);x.save();x.translate(W*.6,H*.5);x.rotate(c.a);x.scale(c.zz,c.zz);x.translate(-c.x,-c.y)};
  if(night&&wx.tint)tint(wx.tint);
  /* 물보라 */
  if(wet){for(const k of sh.cars){if(sh.parts.length<320&&Math.abs(k.x-c.x)<rw*40&&Math.abs(k.y-c.y)<rw*40)for(let q=0;q<2;q++)sh.parts.push({x:k.x-Math.cos(k.h)*rw*.5+rr(-.2,.2)*rw,y:k.y-Math.sin(k.h)*rw*.5+rr(-.2,.2)*rw,l:1})}
   for(let i=sh.parts.length-1;i>=0;i--){const p=sh.parts[i];p.l-=dt*1.5;if(p.l<=0){sh.parts.splice(i,1);continue}x.fillStyle='rgba(225,235,245,'+(p.l*.22).toFixed(3)+')';x.beginPath();x.arc(p.x,p.y,rw*(.14+(1-p.l)*.55),0,6.3);x.fill()}}
  for(const k of sh.cars)drawCar(sh,k,night);
  x.restore();
  if(!night&&wx.tint){x.fillStyle=wx.tint;x.fillRect(0,0,W,H)}
  if(wx.glare){const g=x.createRadialGradient(W*.92,H*.12,0,W*.92,H*.12,Math.max(W,H)*.7);g.addColorStop(0,'rgba(255,190,100,.45)');g.addColorStop(1,'rgba(255,190,100,0)');x.globalCompositeOperation='lighter';x.fillStyle=g;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over'}
  if(sh.drops.length){x.strokeStyle='rgba(205,222,255,.38)';x.lineWidth=1.2;x.beginPath();const sl=wx.flash?.35:.2;for(const d of sh.drops){d.y+=dt*d.v*1.5;d.x-=dt*d.v*1.5*sl;if(d.y>1){d.y=-.05;d.x=Math.random()*1.3}if(d.x<-.1)d.x+=1.2;const X=d.x*W,Y=d.y*H,l=H*.035*d.v;x.moveTo(X,Y);x.lineTo(X+l*sl,Y-l)}x.stroke()}
  if(wx.flash){sh.flash-=dt;if(sh.flash<=0&&Math.random()<dt*.5)sh.flash=.18;if(sh.flash>0){x.fillStyle='rgba(235,240,255,'+Math.min(.5,sh.flash*2.6)+')';x.fillRect(0,0,W,H)}}
  if(sh.t<.4){x.fillStyle='rgba(255,255,255,'+((1-sh.t/.4)*.7).toFixed(3)+')';x.fillRect(0,0,W,H)}}
 function next(){
  let T=order[oi%order.length];oi++;if(oi%order.length==0)order=shuf(pool);
  if(F.track)T=pool.find(t=>t.id==F.track)||T;
  const wks=Object.keys(HM_WX).filter(k=>k!=lastWx),bag=[];wks.forEach(k=>{for(let i=0;i<HM_WX[k].w;i++)bag.push(k)});
  const wk=F.wx||pk(bag),cams=['aerial','chase','corner'].filter(k=>k!=lastCam),cam=F.cam||pk([...cams,'chase']);
  lastWx=wk;lastCam=cam;SH=build(T,cam,wk);
  const bio=BIOME_MAP[SH.bio]||{n:'',ic:''},w=SH.wx;
  cap.innerHTML=`<div class="hc-top"><i class="hc-live"></i>LIVE<span>${HM_CAM[cam]}</span></div><b>${E(T.n)}</b><div class="hc-sub"><span>${bio.ic} ${bio.n}</span><span>${E(T.km)}km · ${E(T.t)}코너 · ${T.st?'시가지':'상설'}</span><span>${w.ic} ${w.n}</span></div>`;
  cap.classList.remove('in');void cap.offsetWidth;cap.classList.add('in')}
 const fr=now=>{if(document.getElementById('hmBg')!==cv)return;
  if(now-last>=32&&!document.hidden){const dt=Math.min(.1,(now-last)/1000);last=now;
   const w=Math.max(480,Math.round(cv.clientWidth*.75)),h=Math.max(300,Math.round(cv.clientHeight*.75));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}W=w;H=h;
   if(!SH)next();SH.t+=dt;if(SH.t>=SH.dur&&!F.hold){next()}
   carsStep(SH,dt);camStep(SH,dt);frame(SH,dt)}
  requestAnimationFrame(fr)};
 requestAnimationFrame(fr)}
