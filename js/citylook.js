/* ---------- 시가지 서킷 꾸밈 (citylook.js) · 그림 전용 ----------
   CITY_LOOK 에 있는 서킷만 바뀐다. 충돌 경계(RO·BRZ)·주행 라인·기록·세이브는 건드리지 않는다.
   ① 트랙 가장자리: 좁고 낮은 연석, 암코 가드레일 + 철망 기둥 + 광고판, 무채색 테크프로
   ② 벽 밖: 포장 바닥, 벽을 따라 잇는 건물과 가로수, 주차장 대신 건물, 모래사장 대신 돌 안벽
   이 파일은 venue.js · render.js · biomemix.js 뒤에 불러야 한다 (files.js) */
const CITY_LOOK={monaco:1};
const cityLook=()=>{const t=TK();return !!(t&&t.st&&CITY_LOOK[bioBase(t.id)])};
/* ① 연석 값 (render.js kerbs 가 KB 위에 덮어쓴다). k = 연석을 놓는 최소 곡률 */
const CITY_KB={mid:39.3,out:41.5,h:2,sh:1.1,tooth:.2,k:.42};

/* 가드레일 한 토막 p→q. n = 토막 번호 (광고판·기둥 간격) */
function cityRail(sc,p,q,n){const T=S3.tilt,h=5.4*T,up=(a,z)=>[a[0],a[1]-z],
  ad=Math.floor(n/5)%4===1?['#1f4e8c','#1d6f5c','#8c2f39','#2b2f38'][Math.floor(n/20)%4]:null;
 sc.add((p[1]+q[1])/2-.5,x=>{const ln=(z,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(p[0],p[1]-z);x.lineTo(q[0],q[1]-z);x.stroke()};
  s3Poly(x,[p,q,up(q,h),up(p,h)],ad||'#868c94');
  if(ad){s3Poly(x,[up(p,h*.3),up(q,h*.3),up(q,h*.68),up(p,h*.68)],n%5===2?'#f4f4ef':ad)}
  else{ln(h*.3,.8,'#585e67');ln(h*.66,.8,'#585e67')}
  ln(h,1.7,'#dfe3e8')});
 s3Fence(sc,p,q,13);
 if(n%2===0)sc.add(p[1]-.4,x=>{x.strokeStyle='#4b515b';x.lineWidth=1.1;x.beginPath();x.moveTo(p[0],p[1]-h);x.lineTo(p[0],p[1]-13*T);x.stroke()})}

/* ② 바닥: 바다가 아닌 곳을 돌 포장으로 덮는다 (도로·시설은 이 위에 다시 그려진다) */
function cityPave(g,B,R){const S=B.sea||(B.mix&&B.mix.sea),rn=seeded(B.seed+1201);
 g.save();g.beginPath();g.rect(R.x0,R.y0,R.x1-R.x0,R.y1-R.y0);g.clip();
 if(S){g.beginPath();const P=[];for(let u=-4000;u<=6000;u+=40)P.push(S.toW(u,S.s(u)+4));P.push(S.toW(6000,-9000),S.toW(-4000,-9000));P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip()}
 g.fillStyle='#a8a399';g.fillRect(R.x0,R.y0,R.x1-R.x0,R.y1-R.y0);
 g.translate(BB.x+BB.w/2,BB.y+BB.h/2);g.rotate(B.ang||0);const M=Math.hypot(R.x1-R.x0,R.y1-R.y0)/2+400;
 /* 판석 얼룩과 줄눈 */
 for(let i=-Math.ceil(M/64);i<M/64;i++)for(let j=-Math.ceil(M/64);j<M/64;j++){const v=rn();if(v<.45){g.fillStyle=v<.22?'rgba(255,250,235,.09)':'rgba(70,62,50,.08)';g.fillRect(i*64,j*64,64,64)}}
 g.strokeStyle='rgba(80,74,62,.16)';g.lineWidth=.8;g.beginPath();for(let k=-Math.ceil(M/32);k<=M/32;k++){g.moveTo(k*32,-M);g.lineTo(k*32,M);g.moveTo(-M,k*32);g.lineTo(M,k*32)}g.stroke();
 g.restore()}
{const bake=biomeBake;biomeBake=function(x,id){const B=bake(x,id);if(!cityLook())return B;
 if(!B.sea&&B.mix&&B.mix.sea)B.sea=B.mix.sea;
 cityPave(x,B,B.near);const m=B.mid;cityPave(m.cv.getContext('2d'),B,{x0:m.x,y0:m.y,x1:m.x+m.w,y1:m.y+m.h});
 /* 포장이 덮은 안벽·선착장을 다시 그린다 */
 bnMarina(x,B);bnMarina(m.cv.getContext('2d'),B);return B}}

/* 안벽: 물가를 따라 산책로 + 돌벽, 그 앞에 정박한 요트 줄 */
{const marina=bnMarina;bnMarina=function(x,B){if(!cityLook()||!B.sea)return marina(x,B);
 const S=B.sea,rn=seeded(B.seed+1303),U=S.toL(BB.x+BB.w/2,BB.y+BB.h/2)[0],W=Math.hypot(BB.w,BB.h)/2+500;
 const line=(off,w,c)=>{x.strokeStyle=c;x.lineWidth=w;x.lineJoin='round';x.beginPath();for(let u=U-W-600;u<=U+W+600;u+=20){const p=S.toW(u,S.s(u)+off);u===U-W-600?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1])}x.stroke()};
 line(-20,44,'#c6bda9');line(6,12,'#857d6d');line(1,4,'#e3dccb');line(14,4,'rgba(10,30,50,.3)');
 marina(x,B);
 const poly=(P,c)=>{x.fillStyle=c;x.beginPath();P.forEach((p,i)=>{const w=S.toW(p[0],p[1]);i?x.lineTo(w[0],w[1]):x.moveTo(w[0],w[1])});x.fill()};
 for(let u=U-W;u<U+W;u+=17){if(rn()<.18)continue;const v=S.s(u)+15,l=20+rn()*16,h=4.5+rn()*1.8;
  poly([[u-h,v],[u+h,v],[u+h,v+l*.66],[u,v+l],[u-h,v+l*.66]],rn()<.86?'#f5f6f8':'#2d4668');poly([[u-h*.55,v+l*.18],[u+h*.55,v+l*.18],[u+h*.55,v+l*.55],[u-h*.55,v+l*.55]],'#b7c4cf')}}}

/* 주차장 바닥·차량은 그리지 않고(건물이 들어선다), 부지의 나무도 가로수로 대신한다 */
const cityNoLots=(B,fn)=>{const V=B.vn;if(!cityLook()||!V||!V.sites)return fn();const s=V.sites,t=V.trees;V.sites=s.filter(q=>q.kind!=='lot');V.trees=[];try{return fn()}finally{V.sites=s;V.trees=t}};
{const ground=venueGround;venueGround=function(x,B){if(!cityLook())return ground(x,B);const keep=VN_LAWN[B.id];VN_LAWN[B.id]=['#a8a399','#b2ada2'];
 try{return cityNoLots(B,()=>ground(x,B))}finally{VN_LAWN[B.id]=keep}}}
{const vp=venueProps;venueProps=function(B,E){return cityNoLots(B,()=>vp(B,E))}}

/* 건물 · 가로수: 방호벽 바로 뒤부터 두 줄로 잇고, 남은 빈터는 작은 건물로 채운다.
   render.js 의 free() 는 방호벽 뒤 28 까지를 비워 두므로 쓰지 않고, 관중석·피트·시설·도로만 직접 피한다 */
function cityFront(B,{sc,take,inRo}){const rn=seeded(B.seed+1409),V=B.vn,T=S3.tilt,PL=pitG(),placed=[],
  walls=['#e9d9bd','#e3c3a0','#d99f7e','#efe6d2','#c9d2da','#d9b68c','#e8cfa8'],roofs=['#b4573f','#a85f47','#c27152','#8f949c','#d8d2c4','#9a5240'];
 /* 비워 둘 곳: 관중석 · 피트 · 안쪽 도로 */
 const no=new Set(),key=(a,b)=>Math.floor(a/20)+','+Math.floor(b/20),mark=p=>no.add(key(p[0],p[1]));
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr+14;for(let s=q.at-q.len/2-12;s<=q.at+q.len/2+12;s+=8)for(let o=c.r0-10;o<=far;o+=10)mark(pt(s,q.side*o))}
 for(let s=PL.a;s<=PL.z;s+=8)for(let o=40;o<=222;o+=12)mark(pt(s,PL.side*o));
 for(const P of(V&&V.draw)||[])for(const p of P)mark(p);
 const site=(a,b,m)=>V&&V.sites&&V.sites.some(s=>{if(s.kind==='lot')return false;const c=Math.cos(s.a||0),n=Math.sin(s.a||0),dx=a-s.x,dy=b-s.y,w=(s.w||46)/2+m,h=(s.h||46)/2+m;return Math.abs(dx*c+dy*n)<w&&Math.abs(dy*c-dx*n)<h});
 const open=(a,b)=>!no.has(key(a,b))&&!site(a,b,6)&&B.wd(a,b)>26;
 const fits=(r,H)=>{const C=vnCorners(r),mid=C.map((p,i)=>[(p[0]+C[(i+1)%4][0])/2,(p[1]+C[(i+1)%4][1])/2]),base=C.concat(mid,[[r.x,r.y]]);
  for(const[a,b]of base){if(inRo(a,b,5)||inRo(a,b-H*T,5)||inRo(a,b-H*T*.5,5)||!open(a,b))return false}
  return !placed.some(o=>vnOver(r,o))};
 const build=(r,H)=>{placed.push({...r,m:2});take(r.x,r.y,Math.min(r.w,r.h)*.5);
  sc.add(-1e9,x=>{x.fillStyle='#c4bfb3';x.beginPath();vnCorners({...r,m:4}).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()});
  bnBldg(sc,r.x,r.y,r.a,r.w,r.h,H,walls[rn()*walls.length|0],roofs[rn()*roofs.length|0],rn()*1e6|0)};
 /* 가로수 자리를 먼저 잡는다: 벽과 건물 사이 한 줄 */
 for(const sd of[-1,1])for(let s=0;s<TL;s+=30){if(Math.floor(s/300)%3===2)continue;const p=pt(s,sd*(roB(s,sd)+11));
  if(inRo(p[0],p[1],7)||inRo(p[0],p[1]-12*T,6)||!open(p[0],p[1]))continue;placed.push({x:p[0],y:p[1],a:0,w:10,h:10});bnBroad(sc,p[0],p[1],4,['#336b36','#4a8a45','#6aab58'])}
 /* 주차장이 있던 자리 */
 for(const s of(V&&V.sites)||[]){if(s.kind!=='lot')continue;const c=Math.cos(s.a),n=Math.sin(s.a);
  for(const u of[-24,24])for(const v of[-16,16]){const r={x:s.x+u*c-v*n,y:s.y+u*n+v*c,a:s.a,w:42,h:27},H=20+rn()*22;if(fits(r,H))build(r,H)}}
 /* 트랙을 따라 */
 for(const gap of[18,54,90])for(const sd of[-1,1])for(let s=0;s<TL;s+=14){
  const w=28+rn()*24,h=22+rn()*12,H=14+rn()*rn()*32,p=pt(s,0),q=pt(s+8,0),a=Math.atan2(q[1]-p[1],q[0]-p[0]),
   c=pt(s,sd*(roB(s,sd)+gap+h/2)),r={x:c[0],y:c[1],a,w,h};if(fits(r,H))build(r,H)}
 /* 남은 빈터: 방향을 맞춘 작은 건물 */
 const ca=Math.cos(B.ang),sa=Math.sin(B.ang),cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,R=Math.hypot(BB.w,BB.h)/2+260;
 for(let u=-R;u<R;u+=40)for(let v=-R;v<R;v+=36){const x=cx+u*ca-v*sa,y=cy+u*sa+v*ca;if(B.dist(x,y)>330)continue;
  const r={x,y,a:B.ang,w:26+rn()*10,h:20+rn()*10},H=12+rn()*20;if(fits(r,H))build(r,H)}}
/* 바깥 도로망의 블록 안 빈터도 건물로 채운다 (도로·기존 건물은 free 가 피한다) */
function cityOuter(B,{sc,free0,free,take}){const rn=seeded(B.seed+1511),ok=free0||free,c=Math.cos(B.ang),n=Math.sin(B.ang),r={x0:BB.x-500,y0:BB.y-400,x1:BB.x+BB.w+500,y1:BB.y+BB.h+500},
  cx=(r.x0+r.x1)/2,cy=(r.y0+r.y1)/2,R=Math.hypot(r.x1-r.x0,r.y1-r.y0)/2;
 /* 도로망(CITY_W 간격)과 같은 좌표계에서 블록 안쪽만 */
 const U=cx*c+cy*n,V=-cx*n+cy*c,inner=t=>{const m=((t%CITY_W)+CITY_W)%CITY_W;return m>52&&m<CITY_W-52};
 for(let u=Math.floor((U-R)/50)*50+25;u<U+R;u+=50)for(let v=Math.floor((V-R)/50)*50+25;v<V+R;v+=50){if(!inner(u)||!inner(v))continue;
  const x=u*c-v*n,y=u*n+v*c,w=36+rn()*8,h=30+rn()*8,H=14+rn()*26;
  if(x<r.x0||x>r.x1||y<r.y0||y>r.y1||B.dist(x,y)<CITY_RING+30||B.wd(x,y)<60||bnWet(B,[x,y],B.ang,w,h,H)||!ok(x,y,18,0))continue;take(x,y,20);
  bnBldg(sc,x,y,B.ang,w,h,H,['#e9d9bd','#e3c3a0','#d99f7e','#efe6d2','#c9d2da'][rn()*5|0],['#b4573f','#a85f47','#c27152','#8f949c','#d8d2c4'][rn()*5|0],rn()*1e6|0)}}
{const props=biomeProps;biomeProps=function(B,E){if(!cityLook())return props(B,E);cityFront(B,E);props(B,E);cityOuter(B,E)}}
