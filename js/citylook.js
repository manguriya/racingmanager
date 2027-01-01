/* ---------- 시가지 서킷 꾸밈 (citylook.js) · 그림 전용 ----------
   CITY_LOOK 에 있는 서킷만 바뀐다. 충돌 경계(RO·BRZ)·주행 라인·기록·세이브는 건드리지 않는다.
   ① 트랙 가장자리: 좁고 낮은 연석, 암코 가드레일 + 철망 기둥 + 광고판, 무채색 테크프로
   ② 벽 밖: 포장 바닥, 벽을 따라 잇는 건물과 가로수, 주차장 대신 건물, 모래사장 대신 돌 안벽
   이 파일은 venue.js · render.js · biomemix.js 뒤에 불러야 한다 (files.js) */
/* 도시 테마: g 포장 · w 벽색 · r 지붕색 · k 건물 크기 · H [최소,추가] · m 상징물. 목록에 없는 시가지(st) 트랙은 base */
const ct=(g,w,r,k,H,m)=>({g,w:w.split(' '),r:r.split(' '),k,H,m:m?m.split(' '):[]});
const CITY_LOOK={base:ct('#a8a399','#d8cfc0 #c2a68c #aeb8c6 #e4d9c4','#8a9099 #a4563f #7a8390 #9c8e82',1.3,[14,30]),
 monaco:ct('#a8a399','#f3ead8 #e9d9bd #e3c3a0 #d99f7e #c9d2da','#b4573f #c27152 #8f949c #e8e2d4',1.7,[16,32],'dome pool tower'),
 singapore:ct('#8d9194','#9fc4cc #7f9db5 #d5dbe0 #5f7f95','#5d6a75 #7d8b93 #3f6b52 #b9c2c8',1.6,[30,55],'wheel tower dome'),
 baku:ct('#b9a988','#dcc49a #cfb488 #e8d6b0 #c2a67c','#b09468 #9c8460 #c9b48c',1.4,[14,26],'tower tower dome'),
 jeddah:ct('#cdbfa0','#f4efe2 #e9dfc8 #ffffff #d9cbb0','#d8d2c4 #c2b59a #7fa8a0',1.4,[14,30],'dome tower pool'),
 'las-vegas':ct('#8b8378','#c9a46a #7b4f86 #2f5f8a #a8473f','#4a4f58 #6b5a44 #5a3f66',1.9,[24,50],'dome wheel pool tower'),
 miami:ct('#bcc0bd','#f4f1ea #8fd3cf #f3b6b0 #f6dfa4','#e9ecef #5fb8b4 #d98a84',1.4,[10,18],'stadium pool'),
 madrid:ct('#bcae90','#c98a62 #d8b08a #e9e2d4 #b7765a','#a4563f #8a9099 #c9b48c',1.5,[14,26],'stadium tower'),
 detroit:ct('#8f8d89','#8c5a4a #a8705a #9aa0a8 #6d7480','#5a5f68 #7a5045 #8a8e94',1.6,[28,55],'tower tower')};
/* 편집기 미리보기·사본·새 트랙도 적용: TE 의 ID 와 '-copy' 를 떼고 찾는다 */
const cityTheme=()=>{const t=TK();if(!t||!t.st||String(t.id==='te-preview'?(TE.id||TE.m.id):t.id).startsWith('albert-park'))return null;const id=String(t.id==='te-preview'?(TE.id||TE.m.id):t.id).replace(/-(copy|edit).*$/,'');return CITY_LOOK[id]||CITY_LOOK.base};
const cityLook=()=>!!cityTheme();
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
 g.fillStyle=cityTheme().g;g.fillRect(R.x0,R.y0,R.x1-R.x0,R.y1-R.y0);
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
{const ground=venueGround;venueGround=function(x,B){if(!cityLook())return ground(x,B);const keep=VN_LAWN[B.id];VN_LAWN[B.id]=[cityTheme().g,cityTheme().g];
 try{return cityNoLots(B,()=>ground(x,B))}finally{VN_LAWN[B.id]=keep}}}
{const vp=venueProps;venueProps=function(B,E){return cityNoLots(B,()=>vp(B,E))}}

/* 상징물: 트랙 주변의 빈 자리를 찾아 크게 그린다 (dome 돔 · wheel 대관람차 · tower 초고층 · pool 수영장 · stadium 경기장) */
function cityMarks(sc,TH,claim){const T=S3.tilt,oval=(x,a,b,rx,ry,c)=>{x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()};
 TH.m.forEach((kind,i)=>{const R=kind==='stadium'?80:kind==='tower'?34:52,H=kind==='tower'?130:kind==='wheel'?100:35;
  for(const S of[1,.7])for(let n=0;n<60;n++){const s=TL*((i+.3)/TH.m.length+n*.017),sd=n%2?1:-1,p=pt(s%TL,sd*(roB(s%TL,sd)+R*S+20+(n%5)*25)),r={x:p[0],y:p[1],a:0,w:R*2*S,h:R*1.4*S};
   if(!claim(r,H*S))continue;const a=r.x,b=r.y,q=R*S,h=H*S*T;
   if(kind==='tower'){const F=s3Frame(a,b,.3),P=s3Quad(F,-q*.6,-q*.5,q*.6,q*.5);sc.shadow(P,H*S);sc.add(b,x=>s3Prism(x,P,0,H*S,TH.w[i%TH.w.length],'#dfe6ee',(f,at)=>{for(let v=.06;v<.95;v+=.09)s3Poly(x,[at(.1,v),at(.9,v),at(.9,v+.04),at(.1,v+.04)],'rgba(190,225,245,.55)')}))}
   else sc.add(b,x=>{
    if(kind==='wheel'){x.strokeStyle='#eef2f7';x.lineWidth=4;x.beginPath();x.arc(a,b-h*.6,q,0,7);x.stroke();x.lineWidth=1.2;for(let k=0;k<12;k++){const t=k*.5236,u=a+Math.cos(t)*q,v=b-h*.6+Math.sin(t)*q;x.beginPath();x.moveTo(a,b-h*.6);x.lineTo(u,v);x.stroke();oval(x,u,v,4,4,'#e0533f')}x.lineWidth=4;x.beginPath();x.moveTo(a-q*.4,b+8);x.lineTo(a,b-h*.6);x.lineTo(a+q*.4,b+8);x.stroke()}
    else if(kind==='pool'){oval(x,a,b,q*1.05,q*.7,'#e8e0cf');oval(x,a,b,q*.85,q*.52,'#35b6d0');oval(x,a-q*.2,b-q*.12,q*.3,q*.13,'#8fe0ea')}
    else if(kind==='stadium'){oval(x,a,b,q,q*.7,'#8d949d');oval(x,a,b-h*.5,q,q*.7,'#e9edf1');oval(x,a,b-h*.5,q*.76,q*.5,'#c96a3a');oval(x,a,b-h*.5,q*.55,q*.34,'#3f8a4a')}
    else{oval(x,a,b,q,q*.65,'#9aa1aa');const g=x.createRadialGradient(a-q*.3,b-q*.6,4,a,b-q*.2,q);g.addColorStop(0,'#fff');g.addColorStop(1,TH.w[1]);x.fillStyle=g;x.beginPath();x.ellipse(a,b,q*.9,q*.9,0,Math.PI,0);x.ellipse(a,b,q*.9,q*.55,0,0,Math.PI);x.fill()}});
   return}})}

/* 건물 · 가로수: 방호벽 바로 뒤부터 두 줄로 잇고, 남은 빈터는 작은 건물로 채운다.
   render.js 의 free() 는 방호벽 뒤 28 까지를 비워 두므로 쓰지 않고, 관중석·피트·시설·도로만 직접 피한다 */
function cityFront(B,{sc,take,inRo}){const rn=seeded(B.seed+1409),V=B.vn,T=S3.tilt,PL=pitG(),placed=[],
  TH=cityTheme(),walls=TH.w,roofs=TH.r,K=TH.k*1.5,HH=()=>(TH.H[0]+rn()*rn()*TH.H[1])*2;
 /* 비워 둘 곳: 관중석 · 피트 · 안쪽 도로 */
 const no=new Set(),key=(a,b)=>Math.floor(a/20)+','+Math.floor(b/20),mark=p=>no.add(key(p[0],p[1]));
 for(const q of standList()){const c=STDM[q.kind==='g'?'g':'s'],far=c.r0+standRows(q)*c.dr+14;for(let s=q.at-q.len/2-12;s<=q.at+q.len/2+12;s+=8)for(let o=c.r0-10;o<=far;o+=10)mark(pt(s,q.side*o))}
 for(let s=PL.a;s<=PL.z;s+=8)for(let o=40;o<=222;o+=12)mark(pt(s,PL.side*o));
 for(const P of(V&&V.draw)||[])for(const p of P)mark(p);
 const site=(a,b,m)=>V&&V.sites&&V.sites.some(s=>{if(s.kind==='lot')return false;const c=Math.cos(s.a||0),n=Math.sin(s.a||0),dx=a-s.x,dy=b-s.y,w=(s.w||46)/2+m,h=(s.h||46)/2+m;return Math.abs(dx*c+dy*n)<w&&Math.abs(dy*c-dx*n)<h});
 const open=(a,b)=>!no.has(key(a,b))&&!site(a,b,6)&&B.wd(a,b)>46&&!csRoad(B,a,b,2);
 const fits=(r,H)=>{const C=vnCorners(r),mid=C.map((p,i)=>[(p[0]+C[(i+1)%4][0])/2,(p[1]+C[(i+1)%4][1])/2]),base=C.concat(mid,[[r.x,r.y]]);
  for(const[a,b]of base){if(stadHit(a,b,18)||inRo(a,b,5)||inRo(a,b-H*T,5)||inRo(a,b-H*T*.5,5)||!open(a,b))return false}
  return !placed.some(o=>vnOver(r,o))};
 const build=(r,H)=>{placed.push({...r,m:2});take(r.x,r.y,Math.min(r.w,r.h)*.5);
  sc.add(-1e9,x=>{x.fillStyle='#c4bfb3';x.beginPath();vnCorners({...r,m:4}).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill()});
  csBldg(sc,r.x,r.y,r.a,r.w,r.h,H,walls[rn()*walls.length|0],roofs[rn()*roofs.length|0],rn()*1e6|0)};
 if(!RS[rsKey()])cityMarks(sc,TH,(r,H)=>{if(!fits(r,H))return false;placed.push({...r,m:14});take(r.x,r.y,r.w*.5);return true});
 /* 가로수 자리를 먼저 잡는다: 벽과 건물 사이 한 줄 */
 for(const sd of[-1,1])for(let s=0;s<TL;s+=30){if(Math.floor(s/300)%3===2)continue;const p=pt(s,sd*(roB(s,sd)+11));
  if(inRo(p[0],p[1],7)||inRo(p[0],p[1]-12*T,6)||!open(p[0],p[1]))continue;placed.push({x:p[0],y:p[1],a:0,w:10,h:10});bnBroad(sc,p[0],p[1],4,['#336b36','#4a8a45','#6aab58'])}
 /* 주차장이 있던 자리 */
 for(const s of(V&&V.sites)||[]){if(s.kind!=='lot')continue;const c=Math.cos(s.a),n=Math.sin(s.a);
  for(const u of[-24,24])for(const v of[-16,16]){const r={x:s.x+u*c-v*n,y:s.y+u*n+v*c,a:s.a,w:42,h:27},H=HH();if(fits(r,H))build(r,H)}}
 /* 트랙을 따라 */
 for(const gap of[22,130])for(const sd of[-1,1])for(let s=0;s<TL;s+=14*K){
  const w=(28+rn()*24)*K,h=(22+rn()*12)*K,H=HH(),p=pt(s,0),q=pt(s+8,0),a=Math.atan2(q[1]-p[1],q[0]-p[0]),
   c=pt(s,sd*(roB(s,sd)+gap+h/2)),r={x:c[0],y:c[1],a,w,h};if(fits(r,H))build(r,H);else{const c2=pt(s,sd*(roB(s,sd)+gap+h*.3)),q2={x:c2[0],y:c2[1],a,w:w*.6,h:h*.6};if(fits(q2,H*.6))build(q2,H*.6)}}
 /* 남은 빈터: 방향을 맞춘 작은 건물 */
 const ca=Math.cos(B.ang),sa=Math.sin(B.ang),cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,R=Math.hypot(BB.w,BB.h)/2+260;
 for(let u=-R;u<R;u+=40*K)for(let v=-R;v<R;v+=36*K){const x=cx+u*ca-v*sa,y=cy+u*sa+v*ca;if(B.dist(x,y)>330||rn()<.4)continue;
  const r={x,y,a:B.ang,w:(26+rn()*10)*K,h:(20+rn()*10)*K},H=HH();if(fits(r,H))build(r,H)}}
/* 바깥 도로망의 블록 안 빈터도 건물로 채운다 (도로·기존 건물은 free 가 피한다) */
function cityOuter(B,{sc,free0,free,take}){const rn=seeded(B.seed+1511),ok=free0||free,c=Math.cos(B.ang),n=Math.sin(B.ang),r={x0:BB.x-500,y0:BB.y-400,x1:BB.x+BB.w+500,y1:BB.y+BB.h+500},
  cx=(r.x0+r.x1)/2,cy=(r.y0+r.y1)/2,R=Math.hypot(r.x1-r.x0,r.y1-r.y0)/2;
 /* 도로망(CITY_W 간격)과 같은 좌표계에서 블록 안쪽만 */
 const U=cx*c+cy*n,V=-cx*n+cy*c,inner=t=>{const m=((t%CITY_W)+CITY_W)%CITY_W;return m>52&&m<CITY_W-52};
 for(let u=Math.floor((U-R)/50)*50+25;u<U+R;u+=50)for(let v=Math.floor((V-R)/50)*50+25;v<V+R;v+=50){if(!inner(u)||!inner(v))continue;
  const x=u*c-v*n,y=u*n+v*c,w=36+rn()*8,h=30+rn()*8,H=14+rn()*26;
  if(x<r.x0||x>r.x1||y<r.y0||y>r.y1||B.dist(x,y)<CITY_RING+30||B.wd(x,y)<60||bnWet(B,[x,y],B.ang,w,h,H)||!ok(x,y,18,0))continue;take(x,y,20);
  bnBldg(sc,x,y,B.ang,w,h,H,cityTheme().w[rn()*cityTheme().w.length|0],cityTheme().r[rn()*cityTheme().r.length|0],rn()*1e6|0)}}
{const props=biomeProps;biomeProps=function(B,E){if(!cityLook())return props(B,E);cityFront(B,E);const k=[bnBldg,bnHouse];bnBldg=()=>{};bnHouse=()=>{};try{props(B,E)}finally{[bnBldg,bnHouse]=k}}}
