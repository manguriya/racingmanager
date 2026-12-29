/* ---------- 바이옴: 경기장 밖 배경 (2026-12-13) ----------
   트랙의 biome 값(데이터 파일 "biome", 에디터의 '배경 바이옴')에 따라 코스 바깥의 땅·물·식생·건물을 그린다.
   biome 이 없으면 시가지(street)는 도심, 아니면 초원. 시뮬레이션·세이브에는 영향이 없고 그림만 바뀐다.

   구조
   1) biomeSetup  : 트랙 모양에서 시드를 만들고, 바다(해안선)·호수를 코스에서 떨어진 곳에 배치한다.
   2) bnField     : 넓은 지형(색·고도·음영)을 작은 격자 그림(fcv)으로 한 번만 계산한다.
   3) biomeBake   : 같은 그리기 함수(bnPaint)로 ① 넓은 바깥 층(mid, 저해상도) ② 코스 주변 층(near, bake 캔버스)을 그린다.
   4) biomeProps  : bake() 안에서 나무·바위·건물 같은 '높이 있는 것'을 입체(s3Scene)로 심는다.
   값(색·밀도)은 아래 BL(땅 색)·BF(바닥 장식)·BP(소품) 표만 고치면 된다. 같은 트랙은 언제나 같은 모습이다. */
const BIOMES=[
 {id:'meadow',n:'초원',ic:'🌾',sw:['#5f8f4a','#a5c56e'],d:'탁 트인 풀밭·들꽃·드문 나무'},
 {id:'forest',n:'숲',ic:'🌲',sw:['#2f5a36','#6f9f5a'],d:'빽빽한 활엽수·침엽수림'},
 {id:'mountain',n:'산악',ic:'⛰️',sw:['#6f7d54','#d4d1c8'],d:'능선·바위·산비탈, 높은 곳엔 눈'},
 {id:'coast',n:'바닷가',ic:'🏖️',sw:['#dccfa6','#2a78a8'],d:'해변·파도·야자수와 바다'},
 {id:'lake',n:'호수',ic:'🏞️',sw:['#5b9a52','#3d86a8'],d:'잔잔한 호수·물가 갈대·숲'},
 {id:'desert',n:'건조지대',ic:'🏜️',sw:['#e6cb92','#b9854f'],d:'모래언덕·바위·선인장·마른 덤불'},
 {id:'city',n:'도심',ic:'🏙️',sw:['#7b8088','#c9cfd8'],d:'도로망·빌딩·공원'},
 {id:'rural',n:'시골',ic:'🚜',sw:['#d3b95f','#7aa85a'],d:'논밭·농가·헛간·건초더미'},
 {id:'tropical',n:'열대',ic:'🌴',sw:['#2f8f4a','#e8c26a'],d:'야자수·정글·작은 연못'}];
const BIOME_MAP=Object.fromEntries(BIOMES.map(b=>[b.id,b]));
const biomeOf=t=>t&&bioParse(t.biome)?t.biome:t&&BIO_REAL[bioBase(t.id)]?BIO_REAL[bioBase(t.id)]:t&&BIOME_MAP[t.biome]?t.biome:(t&&t.st?'city':'meadow');
const BIO_M={coast:320,lake:380,tropical:220,rural:200,forest:200};/* 코스 바깥으로 굽는 폭 (기본 160) */
const biomeMargin=id=>Math.max(...String(id).split(/[+@]/).map(k=>BIO_M[k]||160),460);/* 460: 경기장 울타리(js/venue.js VN.margin)까지 굽는다 */
/* 화면 밖(구운 그림 바깥)을 채우는 색 — 가장자리에서 이 색으로 서서히 이어진다 */
const BIO_OUT={meadow:'#7aa456',forest:'#385f3a',mountain:'#8c8672',coast:'#a9ad78',lake:'#6f9a58',desert:'#dcc088',city:'#7a7e84',rural:'#9fb264',tropical:'#2f7a42'};
const BIO_SEA='#104878';
const biomeOuter=id=>BIO_OUT[id]||'#6f9a55';

/* ---------- 작은 도구: 색·잡음 ---------- */
const bnRgb=c=>`rgb(${c[0]<0?0:c[0]>255?255:c[0]|0},${c[1]<0?0:c[1]>255?255:c[1]|0},${c[2]<0?0:c[2]>255?255:c[2]|0})`;
const bnMix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const bnLit=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
const bnSm=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const bnPal=(st,t)=>{t=t<0?0:t>1?1:t;for(let i=1;i<st.length;i++)if(t<=st[i][0]){const a=st[i-1],b=st[i],u=(t-a[0])/(b[0]-a[0]||1);return bnMix(a[1],b[1],u)}return st[st.length-1][1].slice()};
const bnHex=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
function bnHash(ix,iy,s){let h=(Math.imul(ix,374761393)+Math.imul(iy,668265263)+Math.imul(s,1013904223))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function bnVal(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=bnHash(ix,iy,s),b=bnHash(ix+1,iy,s),c=bnHash(ix,iy+1,s),d=bnHash(ix+1,iy+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function bnFbm(x,y,s,o=3){let v=0,a=.5,f=1,t=0;for(let i=0;i<o;i++){v+=bnVal(x*f,y*f,s+i*17)*a;t+=a;a*=.5;f*=2}return v/t}

/* ---------- 숲: 밀도(빽빽한 숲 덩어리 ↔ 풀밭 빈터)와 수종(침엽수림 ↔ 활엽수림) ----------
   같은 함수를 땅 색·바닥 장식·나무 배치·칠한 숲이 함께 써서 서로 어긋나지 않는다. */
const bnFD=(B,x,y)=>bnSm(.37,.6,bnFbm(x/340+3.1,y/340-1.7,B.seed+201,3)*.82+bnFbm(x/110,y/110,B.seed+202,2)*.18);
const bnFT=(B,x,y)=>bnFbm(x/260+9,y/260+4,B.seed+203,2);/* >.5 침엽수림 */
const BN_TREE={oakA:['#2a5c30','#3d7a3e','#68a352'],oakB:['#23502d','#357238','#5d9a4c'],birch:['#4e8a3a','#79ae48','#b0d46c'],spA:['#1b4128','#265638','#3a7448'],spB:['#22503a','#2e6a4a','#48896a']};

/* ---------- 땅 색 (격자 한 칸): c = {n1 넓은 얼룩, n2 잔 얼룩, e 고도, sh 음영(+밝음), d 코스까지 거리, h 물까지 거리(+육지)} ---------- */
const BL={
 meadow:c=>{const v=c.n1*.65+c.n2*.35;let k=bnPal([[0,[96,144,70]],[.5,[120,164,84]],[1,[156,188,104]]],v);k=bnMix(k,[136,180,94],Math.max(0,1-c.d/320)*.2);return bnLit(k,1+c.sh*.5)},
 forest:c=>{const f=bnFD(c.B,c.x,c.y),v=c.n1*.5+c.n2*.5,
  dense=bnPal([[0,[30,62,38]],[.5,[42,80,46]],[1,[60,96,54]]],v),open=bnPal([[0,[78,122,60]],[.5,[98,140,68]],[1,[120,158,80]]],v);
  /* 빽빽한 곳은 어둡고, 빈터와 코스 가장자리는 풀밭 */
  let k=bnMix(dense,open,Math.max(1-f,bnSm(200,100,c.d)*.85));
  k=bnMix(k,[88,72,48],bnSm(.64,.8,c.n2)*bnSm(.3,.6,c.n1)*.45*f);/* 낙엽·흙 */
  k=bnMix(k,[68,104,58],bnSm(.7,.85,c.n1)*.3);/* 이끼 */
  return bnLit(k,1+c.sh*.5)},
 mountain:c=>{let k=bnPal([[0,[92,118,70]],[.28,[112,126,80]],[.48,[130,123,100]],[.68,[150,142,130]],[.9,[178,176,170]],[1,[230,231,235]]],c.e);k=bnLit(k,.95+c.n2*.1);return bnLit(k,1+c.sh*.9)},
 coast:c=>{let k=bnPal([[0,[142,156,96]],[.5,[166,172,108]],[1,[190,184,124]]],c.n1*.6+c.n2*.4);k=bnMix(k,[228,214,172],bnSm(80+c.n2*50,14,c.h));return bnLit(k,1+c.sh*.3)},
 lake:c=>{let k=bnPal([[0,[88,140,66]],[.5,[110,160,78]],[1,[140,180,92]]],c.n1*.6+c.n2*.4);k=bnMix(k,[150,140,98],bnSm(46,6,c.h)*.8);return bnLit(k,1+c.sh*.4)},
 desert:c=>{let k=bnPal([[0,[196,164,108]],[.5,[222,192,134]],[1,[240,216,166]]],c.e*.75+c.n1*.25);const rk=bnSm(.7,.82,c.n2)*bnSm(.42,.6,c.n1);k=bnMix(k,[172,118,84],rk*.85);k=bnMix(k,[186,158,112],bnSm(.3,.12,c.n1)*.5);return bnLit(k,1+c.sh*.8)},
 city:c=>bnLit(bnPal([[0,[108,112,118]],[1,[132,136,142]]],c.n1*.5+c.n2*.5),1),
 rural:c=>bnLit(bnPal([[0,[110,150,70]],[1,[150,180,90]]],c.n1*.6+c.n2*.4),1+c.sh*.3),
 tropical:c=>bnLit(bnPal([[0,[32,104,46]],[.5,[50,134,58]],[1,[84,164,64]]],c.n1*.55+c.n2*.45),1+c.sh*.5)};
const BSH={meadow:6,forest:6,mountain:5,coast:4,lake:4,desert:3.5,city:0,rural:3,tropical:7};/* 음영 세기 */
/* 고도(0~1): 음영·산 높이에 쓴다 */
const BEL={
 mountain:(x,y,d,n1,s)=>{const X=x+(bnFbm(x/300,y/300,s+31,3)-.5)*330,Y=y+(bnFbm(x/300,y/300,s+32,3)-.5)*330,rg=(k,o)=>1-Math.abs(2*bnFbm(X/k,Y/k,s+o,4)-1),r=rg(480,3),r2=rg(260,9),m=bnFbm(x/900,y/900,s+11,2);
  return(m*.45+Math.pow(r,2.2)*.42+r2*r2*r*.08)*(.1+.9*bnSm(120,760,d))},
 desert:(x,y,d,n1,s)=>{/* 크게 휘어진 모래언덕 + 평평한 자갈 평원 섞기 */const a=B_PH.d+(bnFbm(x/900,y/900,s+17,2)-.5)*2.4,t=(x*Math.cos(a)+y*Math.sin(a))/130+bnFbm(x/260,y/260,s+5,2)*3.5,f=t-Math.floor(t),p=f<.72?f/.72:(1-f)/.28,m=bnSm(.4,.62,bnFbm(x/620,y/620,s+23,2));return p*m*.22+n1*.7},
 city:()=>0,meadow:(x,y,d,n1)=>n1,forest:(x,y,d,n1)=>n1,tropical:(x,y,d,n1)=>n1,rural:(x,y,d,n1)=>n1,lake:(x,y,d,n1)=>n1,coast:(x,y,d,n1)=>n1};
const B_PH={d:.5};

/* ---------- 준비: 시드·물 배치 ---------- */
function biomeSetup(id){
 const TS=[],st=Math.max(1,Math.floor(TR.length/260));for(let i=0;i<TR.length;i+=st)TS.push(TR[i]);
 const seed=1+Math.abs(Math.floor(TR[0][0]*31+TR[TR.length>>1][1]*17+TL*7))%90000,rn=seeded(seed*7+3),M=biomeMargin(id),MM=820;
 const B={id,seed,TS,rn,M,CS:16,fx:BB.x-MM,fy:BB.y-MM,fw:BB.w+2*MM,fh:BB.h+2*MM,lakes:[],sea:null,
  near:{x0:BB.x-M,y0:BB.y-M,x1:BB.x+BB.w+M,y1:BB.y+BB.h+M}};
 B.nx=Math.ceil(B.fw/B.CS)+1;B.ny=Math.ceil(B.fh/B.CS)+1;
 B.dist=(px,py)=>{let m=1e18;for(const q of TS){const d=(q[0]-px)**2+(q[1]-py)**2;if(d<m)m=d}return Math.sqrt(m)};
 B_PH.d=rn()*6.28;
 B.user=bnUser();bnWater(B);
 B.wd=(px,py)=>{let m=1e9;if(B.sea)m=B.sea.dist(px,py);for(const L of B.lakes){const d=bnLakeDist(L,px,py);if(d<m)m=d}for(const S of B.user)if(S.t==='w'){const d=bnStrokeDist(S,px,py);if(d<m)m=d}return m};
 return B}
/* ---------- 편집기에서 칠한 영역: paint=[[종류 w|m|f, 반지름, x1,y1,x2,y2…]] (트랙 점 좌표) ---------- */
const bnUser=()=>(TK().paint||[]).map(s=>{const P=[];for(let i=2;i<s.length;i+=2)P.push([s[i]*TNF,s[i+1]*TNF]);return{t:s[0],R:s[1]*TNF,P}});
function bnStrokeDist(S,x,y){let m=1e9;const P=S.P;for(let i=0;i<P.length;i++){const a=P[i],b=P[i+1]||a,dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0,d=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);if(d<m)m=d}return m-S.R}
function bnPaintedHills(x,B,M){if(!M.length)return;const C=5,sd=B.seed+61;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
 for(const S of M)for(const p of S.P){x0=Math.min(x0,p[0]-S.R*1.5);y0=Math.min(y0,p[1]-S.R*1.5);x1=Math.max(x1,p[0]+S.R*1.5);y1=Math.max(y1,p[1]+S.R*1.5)}
 const w=Math.ceil((x1-x0)/C)+2,h=Math.ceil((y1-y0)/C)+2,H=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const px=x0+i*C,py=y0+j*C,X=px+(bnFbm(px/130,py/130,sd,3)-.5)*170,Y=py+(bnFbm(px/130,py/130,sd+1,3)-.5)*170;let v=0;for(const S of M)v=Math.max(v,bnSm(0,1,-bnStrokeDist(S,X,Y)/S.R));
  if(v>0){const r=1-Math.abs(2*bnFbm(X/150,Y/150,sd+2,4)-1),r2=1-Math.abs(2*bnFbm(X/55,Y/55,sd+3,3)-1);H[j*w+i]=v*(.3+.55*r*r+.25*r2*r)}}
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),I=g.createImageData(w,h),D=I.data,at=(i,j)=>H[Math.max(0,Math.min(h-1,j))*w+Math.max(0,Math.min(w-1,i))];
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const v=H[j*w+i];if(v<=0)continue;const col=bnPal([[0,[96,118,70]],[.3,[112,118,76]],[.52,[138,124,96]],[.72,[164,156,142]],[.9,[238,240,242]]],v),sh=Math.max(-.45,Math.min(.45,(at(i-1,j-1)-at(i+1,j+1))*5)),k=(j*w+i)*4;
  for(let c=0;c<3;c++)D[k+c]=Math.max(0,Math.min(255,col[c]*(1+sh)));D[k+3]=255*bnSm(0,.14,v)}
 g.putImageData(I,0,0);x.drawImage(cv,x0,y0,w*C,h*C);bnFree&&bnFree(cv)}
const bnFree=c=>{c.width=c.height=0};
function bnPaintUser(x,B){x.save();x.lineCap=x.lineJoin='round';
 /* 획을 따라 울퉁불퉁한 원을 이어 붙여 한 번에 채움 → 자연스러운 윤곽 */
 const blob=(S,w,c,ox=0,oy=0)=>{const r0=w/2,pts=[];S.P.forEach((p,i)=>{const q=S.P[i+1];if(!q){pts.push(p);return}const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/(S.R*.3))||1;for(let k=0;k<n;k++)pts.push([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n])});
  x.fillStyle=c;x.beginPath();pts.forEach(p=>{for(let k=0;k<=24;k++){const t=k/24*6.2832,f=.72+.56*bnFbm(p[0]/90+Math.cos(t)*1.3,p[1]/90+Math.sin(t)*1.3,B.seed+31,3),X=p[0]+ox+Math.cos(t)*r0*f,Y=p[1]+oy+Math.sin(t)*r0*f;k?x.lineTo(X,Y):x.moveTo(X,Y)}});x.fill()},
  of=t=>B.user.filter(s=>s.t===t);
 of('f').forEach(S=>blob(S,2*S.R*.92,'rgba(24,60,34,.24)'));of('f').forEach(S=>blob(S,2*S.R*.6,'rgba(12,38,22,.24)'));
 /* 산: 획 안쪽을 높이 지형으로 계산 → 음영 (획이 겹치면 한 산맥) */
 bnPaintedHills(x,B,of('m'));
 /* 물: 모래톱 → 얕은 물 → 깊은 물 (겹친 획이 하나의 호수로 보이게 층별로) */
 const W=of('w');W.forEach(S=>blob(S,2*S.R+18,'#c9bd8e'));W.forEach(S=>blob(S,2*S.R,'#5aa3b4'));W.forEach(S=>blob(S,2*S.R*.78,'#3d86a8'));W.forEach(S=>blob(S,2*S.R*.45,'#2f6f96'));
 x.restore()}
const bnRad=(L,t)=>L.R*(1+.2*Math.sin(2*t+L.p1)+.12*Math.sin(3*t+L.p2)+.07*Math.sin(5*t+L.p3));
function bnLakeLocal(L,px,py){const c=Math.cos(L.a),s=Math.sin(L.a),dx=px-L.x,dy=py-L.y;return[(dx*c+dy*s)/L.ex,(-dx*s+dy*c)*L.ex]}
function bnLakeDist(L,px,py){const[u,v]=bnLakeLocal(L,px,py);return Math.hypot(u,v)-bnRad(L,Math.atan2(v,u))}
function bnLakePts(L,n=64,grow=0){const o=[],c=Math.cos(L.a),s=Math.sin(L.a);for(let i=0;i<n;i++){const t=i/n*6.2832,r=bnRad(L,t)+grow,u=Math.cos(t)*r*L.ex,v=Math.sin(t)*r/L.ex;o.push([L.x+u*c-v*s,L.y+u*s+v*c])}return o}
function bnWater(B){
 const{id,rn,TS}=B,minD=p=>{let m=1e18;for(const q of TS){const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<m)m=d}return Math.sqrt(m)};
 if(id==='coast'){
  const E=[BB.x,BB.x+BB.w,BB.y,BB.y+BB.h],cnt=['l','r','t','b'].map((k,i)=>{let n=0;for(const q of TS){const d=i==0?q[0]-BB.x:i==1?BB.x+BB.w-q[0]:i==2?q[1]-BB.y:BB.y+BB.h-q[1];if(d<260)n++}return n+rn()*3});
  const side='lrtb'[cnt.indexOf(Math.max(...cnt))],ph=rn()*6.28,seed=B.seed;
  const toL=(x,y)=>side=='r'?[y,x-(BB.x+BB.w)]:side=='l'?[y,BB.x-x]:side=='b'?[x,y-(BB.y+BB.h)]:[x,BB.y-y];
  const toW=(u,v)=>side=='r'?[BB.x+BB.w+v,u]:side=='l'?[BB.x-v,u]:side=='b'?[u,BB.y+BB.h+v]:[u,BB.y-v];
  const wob=u=>(bnFbm(u/340,seed*.01,seed,3)-.5)*120+Math.sin(u/200+ph)*20;
   /* 해안선 = 코스 바깥 윤곽을 따라감: u(해안 방향)마다 가장 튀어나온 코스 위치 + 여유 */
   const L=TR.map(p=>toL(p[0],p[1])),U=40,u0=-1600,N=190,near=(u,w)=>{let m=-1e9;for(const q of L)if(Math.abs(q[0]-u)<w&&q[1]>m)m=q[1];return m};
   const all=Math.max(...L.map(q=>q[1])),raw=[],low=[];for(let i=0;i<N;i++){const u=u0+i*U,m=near(u,200);raw.push(Math.max(m,all-260));low.push(near(u,130))}
   const tab=raw.map((v,i)=>{let t=0,n=0;for(let k=-5;k<=5;k++){const q=raw[i+k];if(q!=null){t+=q;n++}}return Math.max(t/n,low[i])+128});
   const sh=u=>{const f=Math.max(0,Math.min(N-1.001,(u-u0)/U)),i=f|0;return tab[i]+(tab[i+1]-tab[i])*(f-i)+(bnFbm(u/260,seed*.01,seed,3)-.5)*36};
   B.sea={side,toL,toW,s:sh,dist:(px,py)=>{const[u,v]=toL(px,py);return sh(u)-v}}}
 const paintedW=(B.user||[]).some(s=>s.t==='w');
 const nl=paintedW?0:id==='lake'?3:id==='desert'?1:id==='tropical'?2:id==='rural'?1:0,pref=id==='lake'?[420,340,270,210,160,120,80]:[100,80,60,46];
 for(let k=0;k<nl;k++){let done=false;
  for(const R of pref){if(done)break;if(k>0&&R>pref[0]*.85&&id==='lake')continue;
   for(let t=0;t<(id==='lake'?500:90)&&!done;t++){const inner=id==='lake'&&k===0,A=inner?{x0:BB.x,x1:BB.x+BB.w,y0:BB.y,y1:BB.y+BB.h}:B.near,L={x:A.x0+rn()*(A.x1-A.x0),y:A.y0+rn()*(A.y1-A.y0),R:R*(.85+rn()*.3),p1:rn()*6.28,p2:rn()*6.28,p3:rn()*6.28,a:rn()*3.14,ex:1+rn()*(id==='lake'?1.1:.35)};
    const pts=bnLakePts(L,40,14);if(pts.some(p=>minD(p)<(id==='lake'?104:158))||minD([L.x,L.y])<(id==='lake'?110:0))continue;
     if(inner){let c=false;for(let i=0,j=TS.length-1;i<TS.length;j=i++){const a=TS[i],b=TS[j];if((a[1]>L.y)!==(b[1]>L.y)&&L.x<(b[0]-a[0])*(L.y-a[1])/(b[1]-a[1])+a[0])c=!c}if(!c)continue}
    if(B.lakes.some(o=>Math.hypot(o.x-L.x,o.y-L.y)<o.R+L.R+60))continue;
    if(B.sea&&pts.some(p=>B.sea.dist(p[0],p[1])<90))continue;
    B.lakes.push(L);done=true}}}}

/* ---------- 지형 격자 그림 ---------- */
function bnField(B){
 const{nx,ny,CS,id,seed}=B,N=nx*ny,E=new Float32Array(N),D=new Float32Array(N),H=new Float32Array(N),N1=new Float32Array(N),N2=new Float32Array(N),el=BEL[id];
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const wx=B.fx+i*CS,wy=B.fy+j*CS,d=B.dist(wx,wy),n1=bnFbm(wx/420,wy/420,seed,3);
  D[k]=d;N1[k]=n1;N2[k]=bnFbm(wx/75,wy/75,seed+5,2);H[k]=B.wd(wx,wy);E[k]=el(wx,wy,d,n1,seed)}
 const cv=document.createElement('canvas');cv.width=nx;cv.height=ny;const g=cv.getContext('2d'),im=g.createImageData(nx,ny),px=im.data,L=BL[id],gain=BSH[id]||0;
 for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){const a=E[Math.max(0,j-1)*nx+Math.max(0,i-1)],b=E[Math.min(ny-1,j+1)*nx+Math.min(nx-1,i+1)],
   c=L({n1:N1[k],n2:N2[k],e:E[k],sh:Math.max(-.5,Math.min(.5,(a-b)*gain)),d:D[k],h:H[k],x:B.fx+i*CS,y:B.fy+j*CS,B}),o=k*4;px[o]=c[0];px[o+1]=c[1];px[o+2]=c[2];px[o+3]=255}
 g.putImageData(im,0,0);B.fcv=cv;B.D=D;B.E=E;
 /* 셀 → 월드 좌표 조회 (소품 배치용) */
 B.elev=(x,y)=>{const i=Math.max(0,Math.min(nx-1,Math.round((x-B.fx)/CS))),j=Math.max(0,Math.min(ny-1,Math.round((y-B.fy)/CS)));return E[j*nx+i]};
 B.n1=(x,y)=>{const i=Math.max(0,Math.min(nx-1,Math.round((x-B.fx)/CS))),j=Math.max(0,Math.min(ny-1,Math.round((y-B.fy)/CS)));return N1[j*nx+i]}}

/* ---------- 바닥 장식 도구 ---------- */
function bnScatter(x,B,L,dens,fn,skipNear){const r=L.rect,rn=L.rn,n=Math.round((r.x1-r.x0)*(r.y1-r.y0)/1e4*dens);
 for(let i=0;i<n;i++){const px=r.x0+rn()*(r.x1-r.x0),py=r.y0+rn()*(r.y1-r.y0);if(skipNear&&px>B.near.x0&&px<B.near.x1&&py>B.near.y0&&py<B.near.y1)continue;fn(px,py)}}
const BN_SOFT=new Map();
function bnSoft(c){let s=BN_SOFT.get(c);if(s)return s;s=document.createElement('canvas');s.width=s.height=48;const g=s.getContext('2d'),gr=g.createRadialGradient(24,24,0,24,24,24),z=c.replace(/,[^,]+\)$/,',0)');
 gr.addColorStop(0,c);gr.addColorStop(.45,c);gr.addColorStop(1,z);g.fillStyle=gr;g.fillRect(0,0,48,48);if(BN_SOFT.size>200)BN_SOFT.clear();BN_SOFT.set(c,s);return s}
/* 큰 반투명 얼룩은 동그란 점무늬로 보이지 않게 번지게 그린다 */
const bnDot=(x,px,py,r,c)=>{if(r>5&&c.startsWith('rgba')){x.drawImage(bnSoft(c),px-r*1.35,py-r*1.1,r*2.7,r*2.2);return}x.fillStyle=c;x.beginPath();x.arc(px,py,r,0,7);x.fill()};
/* 회전 격자 (도심·시골): 각도 a, 칸 크기 w×h, 칸마다 fn(cx,cy,i,j,w,h,F) — F(u,v)=칸 지역 좌표→월드 */
function bnGrid(rect,a,w,h,off,fn){const c=Math.cos(a),s=Math.sin(a),cs=[[rect.x0,rect.y0],[rect.x1,rect.y0],[rect.x0,rect.y1],[rect.x1,rect.y1]].map(p=>[p[0]*c+p[1]*s,-p[0]*s+p[1]*c]);
 const u0=Math.floor((Math.min(...cs.map(p=>p[0]))-off[0])/w)-1,u1=Math.ceil((Math.max(...cs.map(p=>p[0]))-off[0])/w)+1,v0=Math.floor((Math.min(...cs.map(p=>p[1]))-off[1])/h)-1,v1=Math.ceil((Math.max(...cs.map(p=>p[1]))-off[1])/h)+1;
 for(let i=u0;i<=u1;i++)for(let j=v0;j<=v1;j++){const lu=off[0]+(i+.5)*w,lv=off[1]+(j+.5)*h,cx=lu*c-lv*s,cy=lu*s+lv*c;fn(cx,cy,i,j,w,h,(u,v)=>[cx+u*c-v*s,cy+u*s+v*c],a)}}
const bnCrop=['#bcae6c','#719c52','#8d7a58','#86ab62','#c6b95e','#628f4c','#a99466','#7ca663'];

/* ---------- 바닥 장식 (층마다: L.lo = 넓은 바깥 층이라 단순하게) ---------- */
const BF={
 meadow:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?8:70,(px,py)=>bnDot(x,px,py,(lo?9:2.5)+rn()*(lo?14:6),rn()<.5?'rgba(62,108,50,.22)':'rgba(176,206,116,.2)'),lo);
  if(!lo){bnScatter(x,B,L,24,(px,py)=>bnDot(x,px,py,.8+rn()*.9,['#fff','#f6e15a','#f08aa8','#b69cf0'][rn()*4|0]));
   x.lineWidth=.8;bnScatter(x,B,L,40,(px,py)=>{x.strokeStyle=rn()<.5?'rgba(50,90,40,.5)':'rgba(190,214,120,.5)';x.beginPath();x.moveTo(px,py);x.lineTo(px+rn()*3-1.5,py-2-rn()*3);x.stroke()})}},
 forest:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  if(lo){/* 멀리서는 숲 덩어리의 지붕이 보이게: 빽빽한 곳 = 짙은 수관, 빈터 = 듬성 */
   const ways=bnTrails(B).concat(bnAccess(B));
    bnScatter(x,B,L,30,(px,py)=>{const f=bnFD(B,px,py);if(rn()>(.06+f*.94)*bnSm(10,170,B.out(px,py)))return;const con=bnFT(B,px,py)>.5,r=8+rn()*11,k=rn();if(bnNear(ways,px,py,r+12))return;
    bnDot(x,px+r*.22,py+r*.26,r,'rgba(6,22,12,.42)');bnDot(x,px,py,r,con?(k<.5?'#1c4429':'#245234'):(k<.5?'#275a2d':'#306a35'));bnDot(x,px-r*.22,py-r*.26,r*.5,con?'#2a6040':'#487f3e')},true);return}
  /* 나무 그늘 얼룩 → 낙엽·솔잎 → 빈터의 풀과 들꽃 → 고사리 */
  bnScatter(x,B,L,60,(px,py)=>{const f=bnFD(B,px,py);if(f<.2)return;bnDot(x,px,py,6+rn()*14,'rgba(6,22,12,'+(.09+.12*f).toFixed(2)+')')});
  bnScatter(x,B,L,50,(px,py)=>bnDot(x,px,py,.7+rn()*1.5,rn()<.5?'rgba(120,84,48,.5)':'rgba(166,138,62,.45)'));
  x.lineWidth=.9;bnScatter(x,B,L,70,(px,py)=>{if(bnFD(B,px,py)>.55)return;x.strokeStyle=rn()<.5?'rgba(52,96,40,.55)':'rgba(190,214,120,.5)';x.beginPath();x.moveTo(px,py);x.lineTo(px+rn()*3-1.5,py-2-rn()*3);x.stroke()});
  bnScatter(x,B,L,18,(px,py)=>{if(bnFD(B,px,py)>.4||B.dist(px,py)<70)return;bnDot(x,px,py,.8+rn()*.8,['#fff','#f6e15a','#f08aa8','#b69cf0'][rn()*4|0])});
  x.lineWidth=1;x.lineCap='round';bnScatter(x,B,L,9,(px,py)=>{if(bnFD(B,px,py)<.35||B.dist(px,py)<90)return;x.strokeStyle=rn()<.5?'rgba(104,152,72,.75)':'rgba(78,124,58,.75)';const n=5+(rn()*3|0),l=3.5+rn()*3;for(let k=0;k<n;k++){const t=-2.6+k/(n-1)*2.1;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(t)*l,py+Math.sin(t)*l*.85);x.stroke()}})},
 mountain:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?3:16,(px,py)=>{const e=B.elev(px,py);if(e<.4)return;bnDot(x,px,py,(lo?6:2)+rn()*(lo?9:4),rn()<.5?'rgba(96,92,86,.34)':'rgba(214,210,200,.3)')},lo);
  if(!lo)bnScatter(x,B,L,22,(px,py)=>{const e=B.elev(px,py);bnDot(x,px,py,.6+rn()*1.2,e<.4?'rgba(56,86,46,.5)':'rgba(70,66,62,.55)')})},
 coast:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?7:44,(px,py)=>{if(B.wd(px,py)<4)return;const sand=B.wd(px,py)<70;bnDot(x,px,py,(lo?8:3)+rn()*(lo?12:7),sand?'rgba(196,172,120,.28)':rn()<.5?'rgba(110,126,70,.3)':'rgba(200,196,130,.26)')},lo);
  if(!lo)bnScatter(x,B,L,12,(px,py)=>{if(B.wd(px,py)>70||B.wd(px,py)<4)return;bnDot(x,px,py,.6+rn()*1.1,'rgba(120,100,70,.55)')})},
 lake:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?8:56,(px,py)=>{if(B.wd(px,py)<3)return;bnDot(x,px,py,(lo?9:3.4)+rn()*(lo?14:8),rn()<.5?'rgba(52,100,48,.3)':'rgba(176,206,116,.27)')},lo);
  if(!lo)bnScatter(x,B,L,20,(px,py)=>{if(B.wd(px,py)<3)return;bnDot(x,px,py,.8+rn()*.9,['#fff','#f6e15a','#f08aa8'][rn()*3|0])})},
 desert:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?5:34,(px,py)=>bnDot(x,px,py,(lo?7:2.4)+rn()*(lo?10:5),rn()<.5?'rgba(150,108,66,.2)':'rgba(255,238,190,.25)'),lo);
  if(!lo){bnScatter(x,B,L,50,(px,py)=>bnDot(x,px,py,.5+rn()*1.1,rn()<.5?'rgba(104,78,52,.55)':'rgba(255,244,214,.55)'));
   x.lineWidth=1;bnScatter(x,B,L,30,(px,py)=>{x.strokeStyle='rgba(120,96,50,.55)';x.beginPath();x.moveTo(px-3,py);x.lineTo(px+3,py-2);x.moveTo(px,py+1);x.lineTo(px,py-3);x.stroke()})}},
 tropical:(x,B,L)=>{const lo=L.lo,rn=L.rn;
  bnScatter(x,B,L,lo?12:70,(px,py)=>bnDot(x,px,py,(lo?9:3)+rn()*(lo?14:8),rn()<.5?'rgba(14,70,30,.32)':'rgba(150,200,80,.26)'),lo);
  if(!lo)bnScatter(x,B,L,26,(px,py)=>bnDot(x,px,py,.9+rn()*1.1,['#f2557a','#f7c948','#fff'][rn()*3|0]))},
 city:(x,B,L)=>{const lo=L.lo,rn=L.rn,a=B.ang,SW=48,CW=264;
  bnCityInfill(x,B,L);
  /* 블록(보도)·공원 바닥: 코스에서 먼 칸만 */
  bnGrid(L.rect,a,CW,CW,[B.ox,B.oy],(cx,cy,i,j,w,h,F)=>{const hs=w/2-SW/2,P=[F(-hs,-hs),F(hs,-hs),F(hs,hs),F(-hs,hs)];
   if(P.some(p=>B.dist(p[0],p[1])<104||B.out(p[0],p[1])<8)||B.dist(cx,cy)<112)return;const kind=bnHash(i,j,B.seed)<.14?'park':'blk';
   x.beginPath();P.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=kind=='park'?'#6c9a58':'#a4a8ae';x.fill();
   if(kind=='park'&&!lo){const Q=[F(-hs+5,-hs+5),F(hs-5,-hs+5),F(hs-5,hs-5),F(-hs+5,hs-5)];x.beginPath();Q.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle='#7bad63';x.fill()}
   if(!lo){const c1=F(-w/2,0),c2=F(w/2,0);x.setLineDash([10,10]);x.strokeStyle='rgba(235,235,225,.55)';x.lineWidth=1.2;x.beginPath();x.moveTo(c1[0],c1[1]);x.lineTo(c2[0],c2[1]);x.stroke();const d1=F(0,-h/2),d2=F(0,h/2);x.beginPath();x.moveTo(d1[0],d1[1]);x.lineTo(d2[0],d2[1]);x.stroke();x.setLineDash([])}})},
 rural:(x,B,L)=>{const lo=L.lo,R=L.rect,a=B.ang,c=Math.cos(a),sn=Math.sin(a),W=190,H=150,
  /* 꼭짓점을 이웃 밭과 공유하며 흔들기 → 빈틈 없이 제각각인 밭 모양 */
  V=(i,j)=>{const u=i*W+(bnHash(i,j,B.seed+41)-.5)*W*.7,v=j*H+(bnHash(i,j,B.seed+42)-.5)*H*.7,X=B.ox+u*c-v*sn,Y=B.oy+u*sn+v*c;return[X+(bnFbm(X/600,Y/600,B.seed+43,2)-.5)*260,Y+(bnFbm(X/600,Y/600,B.seed+44,2)-.5)*260]},
  mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],path=P=>{x.beginPath();P.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]))},
  field=(P,h,h2)=>{path(P);x.closePath();x.fillStyle=bnCrop[(h*bnCrop.length)|0];x.fill();hedge.push(P);if(lo){x.strokeStyle='rgba(58,92,46,.55)';x.lineWidth=3;x.stroke()}
   if(lo)return;x.strokeStyle=h2<.5?'rgba(0,0,0,.1)':'rgba(255,250,220,.14)';x.lineWidth=1.1;const n=8+(h2*14|0),turn=h>.5;for(let k=1;k<n;k++){const t=k/n;path(turn?[mix(P[0],P[1],t),mix(P[3],P[2],t)]:[mix(P[0],P[3],t),mix(P[1],P[2],t)]);x.stroke()}};
  const hedge=[];
  const us=[[R.x0,R.y0],[R.x1,R.y0],[R.x0,R.y1],[R.x1,R.y1]].map(p=>[(p[0]-B.ox)*c+(p[1]-B.oy)*sn,-(p[0]-B.ox)*sn+(p[1]-B.oy)*c]),lim=(k,d,f)=>Math.floor(f(...us.map(p=>p[k]))/d);
  for(let i=lim(0,W,Math.min)-2;i<=lim(0,W,Math.max)+2;i++)for(let j=lim(1,H,Math.min)-2;j<=lim(1,H,Math.max)+2;j++){const P=[V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1)],h=bnHash(i,j,B.seed+9),h2=bnHash(i,j,B.seed+10);
   if(h2>.62){const t=.3+bnHash(i,j,B.seed+11)*.4,m=mix(P[0],P[1],t),n=mix(P[3],P[2],t);field([P[0],m,n,P[3]],h,h2);field([m,P[1],P[2],n],bnHash(i,j,B.seed+12),1-h2)}else field(P,h,h2)}
  if(!lo){const hr=seeded(B.seed+45),pts=[];for(const P of hedge)for(let k=0;k<4;k++){const a=P[k],b=P[(k+1)%4],n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/6);if(bnHash((a[0]+b[0])|0,(a[1]+b[1])|0,B.seed+46)<.35)continue;for(let i=0;i<n;i++){const t=(i+hr())/n;if(hr()<.8)pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,2+hr()*2.6])}}
   pts.sort((p,q)=>p[1]-q[1]);for(const[c,dx,dy,k]of[['rgba(20,35,10,.3)',3.5,3,1.1],['#3d6a32',0,0,1],['#5d8c45',-.8,-1.4,.62]]){x.fillStyle=c;for(const[a,b,r]of pts){x.beginPath();x.arc(a+dx,b+dy,r*k,0,7);x.fill()}}}
  /* 구불구불한 시골길 (코스 근처는 끊김) */
  x.lineCap=x.lineJoin='round';for(const road of bnRoads(B).map(p=>bnAvoid(B,p,45)))for(const[w,col]of[[13,'#8d7b58'],[8,'#cbb98d']]){x.strokeStyle=col;x.lineWidth=w;for(const r of bnRuns(road,p=>B.dist(p[0],p[1])<125||B.wd(p[0],p[1])<14,300)){x.beginPath();r.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}}
}};

/* ---------- 물 그리기 ---------- */
function bnWaterPaint(x,B,L){const lo=L.lo,rn=L.rn,id=B.id,S=B.sea;
 if(S){const u0=(S.side=='r'||S.side=='l'?B.fy:B.fx)-40,u1=(S.side=='r'||S.side=='l'?B.fy+B.fh:B.fx+B.fw)+40,pts=[];for(let u=u0;u<=u1;u+=12)pts.push(S.toW(u,S.s(u)));
  const poly=(extra)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));const a=S.toW(u1,S.s(u1)+extra),b=S.toW(u0,S.s(u0)+extra);x.lineTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.closePath()};
  /* 해변: 젖은 모래 → 마른 모래 (물 아래로 반이 덮인다) */
  const strk=(w,c)=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.lineWidth=w;x.strokeStyle=c;x.lineJoin='round';x.stroke()};
  strk(96,'#e6d8ae');strk(54,'#d9c697');strk(22,'#b9a679');
  const q0=S.toW(0,S.s(0)),q1=S.toW(0,S.s(0)+330),gr=x.createLinearGradient(q0[0],q0[1],q1[0],q1[1]);
  /* 그라데이션은 해안선 중간점 기준 */
  const um=(u0+u1)/2,m0=S.toW(um,S.s(um)-6),m1=S.toW(um,S.s(um)+340),g2=x.createLinearGradient(m0[0],m0[1],m1[0],m1[1]);
  g2.addColorStop(0,'#8fd2cc');g2.addColorStop(.07,'#5fc0c4');g2.addColorStop(.22,'#3a9cbc');g2.addColorStop(.5,'#1f6e9e');g2.addColorStop(1,BIO_SEA);
  poly(900);x.fillStyle=g2;x.fill();
  /* 물가 거품 + 먼 파도 */
  strk(6,'rgba(255,255,255,.6)');
  if(!lo){x.lineCap='round';for(let k=1;k<=7;k++){x.beginPath();const ph=k*1.7;let first=true;for(let u=u0;u<=u1;u+=16){const p=S.toW(u,S.s(u)+k*30+Math.sin(u/60+ph)*5+Math.sin(u/23+k)*2);first?x.moveTo(p[0],p[1]):x.lineTo(p[0],p[1]);first=false}
    x.lineWidth=Math.max(.8,3.4-k*.4);x.strokeStyle=`rgba(255,255,255,${(.34-k*.04).toFixed(2)})`;x.setLineDash([26+k*5,18+k*7]);x.stroke();x.setLineDash([])}
   bnScatter(x,B,L,16,(px,py)=>{if(S.dist(px,py)>-34)return;x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(px+6+rn()*8,py-1);x.stroke()})}}
 for(const K of B.lakes){const pts=bnLakePts(K,72),path=()=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()};
  const sand=id==='tropical'?'#e2d3a4':'#cdbf90';path();x.lineJoin='round';x.lineWidth=40;x.strokeStyle=sand;x.stroke();x.lineWidth=18;x.strokeStyle='#a8996b';x.stroke();
  const g=x.createRadialGradient(K.x,K.y,0,K.x,K.y,K.R*K.ex*1.15);
  if(id==='tropical'){g.addColorStop(0,'#1f8f8a');g.addColorStop(.7,'#34b2a4');g.addColorStop(1,'#7ed0b4')}
  else{g.addColorStop(0,'#1f6a96');g.addColorStop(.55,'#2f86ab');g.addColorStop(.9,'#5fb0bc');g.addColorStop(1,'#8cc9c0')}
  path();x.fillStyle=g;x.fill();x.lineWidth=2.4;x.strokeStyle='rgba(255,255,255,.4)';x.stroke();
  if(!lo){x.save();path();x.clip();x.lineCap='round';
   {for(let i=0;i<Math.round(K.R*.6);i++){const px=K.x+(rn()-.5)*K.R*2,py=K.y+(rn()-.5)*K.R*2;x.strokeStyle=rn()<.7?'rgba(255,255,255,.2)':'rgba(10,60,90,.18)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.lineTo(px+7+rn()*12,py+rn()*2-1);x.stroke()}}
   x.restore()}}}

/* ---------- 한 층 그리기 ---------- */
function bnPaint(x,B,L){x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(B.fcv,B.fx-B.CS/2,B.fy-B.CS/2,B.nx*B.CS,B.ny*B.CS);
 bnWaterPaint(x,B,L);const f=BF[B.id];if(f)f(x,B,L)}
function bnFade(x,B,R,w){/* 가장자리를 바깥 색으로 서서히 */const oc=BIO_OUT[B.id],S=B.sea;const g=(x0,y0,x1,y1,c,rx,ry,rw,rh)=>{const k=x.createLinearGradient(x0,y0,x1,y1);k.addColorStop(0,c+'ff');k.addColorStop(1,c+'00');x.fillStyle=k;x.fillRect(rx,ry,rw,rh)};
 const cs={l:oc,r:oc,t:oc,b:oc};if(S)cs[S.side]=BIO_SEA;
 g(R.x0,0,R.x0+w,0,cs.l,R.x0,R.y0,w,R.y1-R.y0);g(R.x1,0,R.x1-w,0,cs.r,R.x1-w,R.y0,w,R.y1-R.y0);g(0,R.y0,0,R.y0+w,cs.t,R.x0,R.y0,R.x1-R.x0,w);g(0,R.y1,0,R.y1-w,cs.b,R.x0,R.y1-w,R.x1-R.x0,w)}
/* 도심·시골 격자 방향: 출발 직선과 나란히 */
function bnGridInit(B){const p=pt(0,0);B.ang=p[2]+(B.rn()<.5?0:0);B.ox=B.rn()*100;B.oy=B.rn()*100}

/* 배경을 굽는다. x: bake 캔버스(월드 좌표, 변환 적용됨). 돌려주는 값 B 에 mid(넓은 바깥 층) 가 들어 있다 */
/* 선착장과 보트 */
function bnMarina(x,B){const S=B.sea;if(!S)return;const rn=seeded(B.seed+77),L=TR.map(p=>S.toL(p[0],p[1])),lo=Math.min(...L.map(q=>q[0])),hi=Math.max(...L.map(q=>q[0]));
 const poly=(P,c)=>{x.fillStyle=c;x.beginPath();P.forEach((p,i)=>{const w=S.toW(p[0],p[1]);i?x.lineTo(w[0],w[1]):x.moveTo(w[0],w[1])});x.fill()},
  boat=(u,v,l,d)=>{const h=l*.17;poly([[u-h*2.6,v+h*.2],[u+l*.6,v],[u-h*2.6,v-h*.2]],'rgba(225,245,250,.3)');poly([[u,v-h],[u+l*.65,v-h],[u+l,v],[u+l*.65,v+h],[u,v+h]],d);poly([[u+l*.18,v-h*.55],[u+l*.55,v-h*.55],[u+l*.55,v+h*.55],[u+l*.18,v+h*.55]],'#aebdc9')};
 for(const k of[.28,.68]){const u=lo+(hi-lo)*k,v=S.s(u);poly([[u-5,v-8],[u+5,v-8],[u+5,v+120],[u-5,v+120]],'#b99d74');
  for(let j=0;j<4;j++){const vv=v+38+j*24;poly([[u-34,vv-2],[u+34,vv-2],[u+34,vv+2],[u-34,vv+2]],'#a88c66');for(const side of[-1,1])if(rn()<.8)boat(u+side*30-9,vv+9,19+rn()*6,'#f4f6f8')}}
 for(let i=0;i<14;i++){const u=lo-300+rn()*(hi-lo+600),v=S.s(u)+150+rn()*330;boat(u,v,20+rn()*16,rn()<.75?'#f7f8fa':'#e0574a')}}
/* 도심: 큰 블록이 못 들어가는 코스 주변·안쪽을 작은 칸(66)으로 채움 — 공원·주차장·광장·낮은 건물 */
function bnCityCells(B,rect,fn){bnGrid(rect,B.ang,132,132,[B.ox,B.oy],(cx,cy,i,j,w,h,F0)=>{const F=(u,v)=>F0(u*2,v*2),P=[F(-29,-29),F(29,-29),F(29,29),F(-29,29)];
 if(B.dist(cx,cy)<150||P.some(p=>B.dist(p[0],p[1])<90)||B.wd(cx,cy)<40)return;
 const g=bnHash(Math.floor(i/2),Math.floor(j/2),B.seed+21),t=g<.34?'park':g<.62?'lot':g<.76?'plaza':'low';fn(cx,cy,i,j,t,F,P)})}
function bnCityInfill(x,B,L){bnCityCells(B,L.rect,(cx,cy,i,j,t,F,P)=>{const quad=(Q,c)=>{x.fillStyle=c;x.beginPath();Q.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.fill()},box=(u,v,w,h,c)=>quad([F(u,v),F(u+w,v),F(u+w,v+h),F(u,v+h)],c);
 quad(P,{park:'#6c9a58',lot:'#6d7178',plaza:'#bdb3a2',low:'#a4a8ae'}[t]);if(L.lo)return;
 if(t==='park'){box(-29,-3,58,6,'#cdbf9c');box(-3,-29,6,58,'#cdbf9c');if(bnHash(i,j,B.seed)<.25){const c=F(0,0);bnDot(x,c[0],c[1],11,'#cdbf9c');bnDot(x,c[0],c[1],7,'#5aa3b4')}}
 else if(t==='lot'){for(const v of[-24,6])for(let u=-25;u<24;u+=9){box(u,v,.9,17,'rgba(240,240,230,.7)');const h=bnHash(i*9+u,j*7+v,B.seed);if(h<.6)box(u+2,v+2,5,12,['#e8eaee','#c0453c','#3f6fb0','#2f3338','#d9b84a'][(h*8.3)|0])}}
 else if(t==='plaza'){for(let u=-20;u<=20;u+=10){box(u,-29,.8,58,'rgba(255,255,255,.35)');box(-29,u,58,.8,'rgba(255,255,255,.35)')}}})}
function bnCityProps(B,{sc,free,take,inRo}){const rn=seeded(B.seed+91),a=B.ang,c=Math.cos(a),s=Math.sin(a);
 bnCityCells(B,B.near,(cx,cy,i,j,t,F)=>{/* 큰 블록이 들어선 자리는 건너뜀 */
  const I=Math.floor((cx*c+cy*s-B.ox)/264),J=Math.floor((-cx*s+cy*c-B.oy)/264),u=B.ox+(I+.5)*264,v=B.oy+(J+.5)*264,X=u*c-v*s,Y=u*s+v*c;
  if(B.dist(X,Y)>=118&&[[-55,-55],[55,-55],[55,55],[-55,55]].every(q=>B.dist(X+q[0]*c-q[1]*s,Y+q[0]*s+q[1]*c)>=104))return;
  const ok=(p,r,h)=>free(p[0],p[1],r,h)&&!inRo(p[0],p[1],r)&&!inRo(p[0],p[1]-h*S3.tilt,r);
  if(t==='low'){const p=F(0,0);if(ok(p,55,40)){take(p[0],p[1],55);bnBldg(sc,p[0],p[1],a,80,60+rn()*28,22+rn()*30,['#d0c8bc','#b9a99a','#c9bfae','#aeb4bd'][(rn()*4)|0],['#9c8e82','#c6cbd2','#a4563f','#7a8390'][(rn()*4)|0],i*31+j)}}
  else if(t==='park')for(let k=0;k<5;k++){const p=F((rn()<.5?-1:1)*(9+rn()*17),(rn()<.5?-1:1)*(9+rn()*17)),r=4+rn()*4;if(ok(p,r,r*2)){take(p[0],p[1],r*.6);bnConifer(sc,p[0],p[1],r,'#4f8a45')}}})}
function bnRoads(B){return[[0,BB.y-150],[0,BB.y+BB.h+170],[1,BB.x+BB.w*.3]].map(([dir,at],k)=>{const o=[];for(let t=-900;t<=(dir?BB.h:BB.w)+900;t+=24){const w=(bnFbm(t/420,k*3.1,B.seed+51,3)-.5)*420;o.push(dir?[at+w,BB.y+t]:[BB.x+t,at+w])}return o})}
/* 길가 마을: 코스에서 떨어진 지점에 집 모음 */
function bnVillage(B,{sc,free,take,inRo}){const rn=seeded(B.seed+61);let made=0;const roads=bnRoads(B).map(p=>bnAvoid(B,p,45));
 for(let t=0;t<80&&made<3;t++){const r=roads[t%3],p=r[(rn()*r.length)|0];if(B.dist(p[0],p[1])<230||p[0]<B.near.x0+40||p[0]>B.near.x1-40||p[1]<B.near.y0+40||p[1]>B.near.y1-40)continue;let n=0;
  for(let k=0;k<30&&n<8;k++){const x=p[0]+(rn()-.5)*170,y=p[1]+(rn()<.5?-1:1)*(20+rn()*55);if(!free(x,y,17,22)||B.dist(x,y)<160||inRo(x,y,17))continue;take(x,y,17);n++;bnHouse(sc,x,y,B.ang+(rn()-.5)*.3,20+rn()*8,15,9,['#e8dcc4','#d9cfc0','#c9a98a'][(rn()*3)|0],['#b4442f','#5d6b7d','#7a4a32'][(rn()*3)|0])}
  if(n)made++}}
/* 마른 물길(와디)과 암석 대지(메사) */
function bnDesertExtra(x,B){const rn=seeded(B.seed+71),clear=(px,py,r)=>B.dist(px,py)>r+120&&B.wd(px,py)>r;x.save();x.lineCap=x.lineJoin='round';
 for(let k=0;k<2;k++){const y0=k?BB.y+BB.h+230:BB.y-210,path=[];for(let t=-900;t<=BB.w+900;t+=22)path.push([BB.x+t,y0+(bnFbm(t/380,k*5.3,B.seed+72,3)-.5)*560]);
  const way=bnAvoid(B,path,50);
  for(const[w,col]of[[30,'rgba(150,112,72,.45)'],[17,'rgba(236,218,178,.85)'],[3,'rgba(150,112,72,.4)']]){x.strokeStyle=col;x.lineWidth=w;for(const r of bnRuns(way,p=>!clear(p[0],p[1],14),260)){x.beginPath();r.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}}}
 let made=0;for(let t=0;t<900&&made<16;t++){const cx=B.fx+200+rn()*(B.fw-400),cy=B.fy+200+rn()*(B.fh-400),R=30+rn()*75;if(!clear(cx,cy,R*1.3)||B.out(cx,cy)<R*1.5)continue;made++;
  const ph=rn()*40,shape=(k,ox,oy,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<=30;i++){const g=i/30*6.2832,r=R*k*(.45+1.1*bnFbm(ph+Math.cos(g)*1.7,ph+Math.sin(g)*1.7,B.seed+73,3));i?x.lineTo(cx+ox+Math.cos(g)*r,cy+oy+Math.sin(g)*r):x.moveTo(cx+ox+r,cy+oy)}x.fill()};
  shape(1.05,R*.25,R*.28,'rgba(90,60,35,.32)');shape(1,0,0,'#a8734c');shape(.82,-R*.07,-R*.09,'#bd8a5e');shape(.55,-R*.11,-R*.14,'#cfa174')}
 x.restore()}
/* 오아시스: 물가를 두른 야자수 */
function bnOasis(B,{sc,free,take,inRo}){const rn=seeded(B.seed+81);for(const L of B.lakes)for(const p of bnLakePts(L,28,18)){const x=p[0]+(rn()-.5)*16,y=p[1]+(rn()-.5)*16,r=7+rn()*4;if(B.dist(x,y)<110||!free(x,y,r*.6,r*2)||inRo(x,y,r))continue;take(x,y,r*.5);bnPalm(sc,x,y,r,'#3f8a3a','#6fb04a')}}
/* 숲길: 코스에서 먼 곳만 지나는 흙길 (나무는 길을 피한다) */
function bnTrails(B){if(B.trails)return B.trails;const o=[];
 for(let k=0;k<3;k++){const P=[],dir=k!==1,at=k==0?BB.y-215:k==2?BB.y+BB.h+245:BB.x+BB.w+230;
  for(let t=-900;t<=(dir?BB.w:BB.h)+900;t+=20){const w=(bnFbm(t/300,k*6.1,B.seed+221,4)-.5)*520;P.push(dir?[BB.x+t,at+w]:[at+w,BB.y+t])}o.push(P)}
 return B.trails=o.map(P=>bnAvoid(B,P,70))}
/* 코스 근처에서 끊긴 길의 짧은 조각은 막다른 길이 되므로 버린다 */
function bnRuns(P,bad,min){const o=[];let r=[];const f=()=>{if(r.length>1&&vnLen(r)>=min)o.push(r);r=[]};for(const p of P){if(bad(p))f();else r.push(p)}f();return o}
function bnTrailsPaint(x,B){x.save();x.lineCap=x.lineJoin='round';
 for(const P of bnTrails(B)){const rs=bnRuns(P,p=>B.dist(p[0],p[1])<135||B.wd(p[0],p[1])<14||(B.out&&B.out(p[0],p[1])<40),260);
  for(const[w,col]of[[17,'rgba(30,44,20,.3)'],[9.5,'#86704c'],[5.5,'#b09a72']]){x.strokeStyle=col;x.lineWidth=w;for(const r of rs){x.beginPath();r.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}}}
 x.restore()}
/* 개울: 높은 곳을 피해 낮은 땅(골짜기)을 따라, 코스에서 먼 바깥을 흐른다 */
function bnStreams(x,B){x.save();x.lineCap=x.lineJoin='round';
 if(!B.streams){B.streams=[];const{nx,ny,CS}=B,N=nx*ny,E=B.E;
  for(let k=0;k<3;k++){const dir=k<2,fr=[.14,.86,.2][k],cost=new Float32Array(N),goal=new Uint8Array(N);let st=-1,sb=1e9;
   for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const wx=B.fx+i*CS,wy=B.fy+j*CS,dd=B.D[q],ok=dd>420&&(!B.out||B.out(wx,wy)>52);cost[q]=ok?1+E[q]*E[q]*38+40*Math.max(0,1-(dd-420)/700):1e9;
    const along=dir?i:j,across=dir?j/(ny-1):i/(nx-1);if(ok&&along===0&&Math.abs(across-fr)<sb){sb=Math.abs(across-fr);st=q}if(ok&&along===(dir?nx-1:ny-1))goal[q]=1}
   if(st<0)continue;const c=vnDijkstra(B,cost,[st],goal,{});if(c)B.streams.push(vnSmoothPath(B,c,3,3))}}
 for(const P of B.streams)for(const[w,col]of[[15,'rgba(196,190,170,.7)'],[7,'#4f8fa6']]){x.strokeStyle=col;x.lineWidth=w;x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke()}
 x.restore()}
/* ---------- 경기장 형태 따라가기 ----------
   배경을 칠하기 전에 울타리(js/venue.js)를 먼저 계산한다. B.out(x,y) = 울타리 밖으로 떨어진 거리(안쪽은 음수) */
function bnVenue(B){const V=vnBuild(B);B.out=V&&V.loops.length?(x,y)=>-vnS(V,x,y):()=>1e3;
 /* 울타리 둘레의 땅색을 부지 잔디 쪽으로 서서히 섞어 경계가 칼같이 잘려 보이지 않게 */
 const g=B.fcv.getContext('2d'),im=g.getImageData(0,0,B.nx,B.ny),px=im.data,L=bnHex(TK().st?'#8f9094':vnLawn(B.id)[0]),city=B.id==='city'&&!TK().st;
 for(let j=0,k=0;j<B.ny;j++)for(let i=0;i<B.nx;i++,k++){const x=B.fx+i*B.CS,y=B.fy+j*B.CS,o=B.out(x,y);if(o>190||B.wd(x,y)<60)continue;
  const t=TK().st?(B.wd(x,y)>12?1:0):(1-bnSm(0,190,o+(bnFbm(x/90,y/90,B.seed+411,2)-.5)*130))*(city?.45:.85),p=k*4;for(let c=0;c<3;c++)px[p+c]+=(L[c]-px[p+c])*t}
 g.putImageData(im,0,0)}
/* 길·개울이 부지를 가로지르지 않고 울타리를 돌아가게 민 뒤 다듬는다 */
function bnAvoid(B,P,gap){if(!B.out)return P;const cx=BB.x+BB.w/2,cy=BB.y+BB.h/2;
 let Q=P.map(p=>{let x=p[0],y=p[1];for(let i=0;i<120&&B.out(x,y)<gap;i++){let dx=B.out(x+24,y)-B.out(x-24,y),dy=B.out(x,y+24)-B.out(x,y-24),l=Math.hypot(dx,dy);if(l<1){dx=x-cx;dy=y-cy;l=Math.hypot(dx,dy)||1}x+=dx/l*16;y+=dy/l*16}return[x,y]});
 for(let k=0;k<6;k++)Q=Q.map((p,i)=>i&&i<Q.length-1?[(Q[i-1][0]+2*p[0]+Q[i+1][0])/4,(Q[i-1][1]+2*p[1]+Q[i+1][1])/4]:p);
 return Q}
const bnNear=(Ps,x,y,m)=>Ps.some(P=>P.some(p=>Math.abs(p[0]-x)<m&&Math.abs(p[1]-y)<m&&Math.hypot(p[0]-x,p[1]-y)<m));
/* 출입구에서 바깥으로 이어지는 도로 (js/venue.js vnNetwork 가 길을 찾는다) */
function bnAccess(B){return B.vn&&B.vn.ext?B.vn.ext:[]}
function bnAccessPaint(x,B){if(B.vn&&B.vn.net)rnPaint(x,B.vn.net,B.vn.junctions||[])}
function biomeBake(x,id){
 const B=biomeSetup(id);bnGridInit(B);bnField(B);bnVenue(B);
 /* 넓은 바깥 층: 코스에서 멀리까지 저해상도로 */
 const rect={x0:B.fx,y0:B.fy,x1:B.fx+B.fw,y1:B.fy+B.fh},Zm=Math.min(1,Math.sqrt(PERF.px(3.2e6)/(B.fw*B.fh))),mc=document.createElement('canvas');mc.width=Math.ceil(B.fw*Zm);mc.height=Math.ceil(B.fh*Zm);
 const mx=mc.getContext('2d');mx.scale(Zm,Zm);mx.translate(-B.fx,-B.fy);mx.lineJoin='round';
 bnPaint(mx,B,{lo:true,rect,rn:seeded(B.seed*5+1)});lsLand(mx,B,{lo:true,rect});if(B.id==='desert')bnDesertExtra(mx,B);if(B.id==='mountain')bnStreams(mx,B);if(B.id==='forest')bnTrailsPaint(mx,B);bnAccessPaint(mx,B);bnPaintUser(mx,B);bnMarina(mx,B);if(lsOn(B.id)){mx.fillStyle=dtlPat(mx,'grass');mx.fillRect(rect.x0,rect.y0,B.fw,B.fh)}/* 가까운 층과 같은 질감 (경계선 방지) */bnFade(mx,B,rect,170);
 B.mid={cv:mc,x:B.fx,y:B.fy,w:B.fw,h:B.fh};
 x.save();x.beginPath();x.rect(B.near.x0,B.near.y0,B.near.x1-B.near.x0,B.near.y1-B.near.y0);x.clip();
 bnPaint(x,B,{lo:false,rect:B.near,rn:seeded(B.seed*5+2)});lsLand(x,B,{lo:false});if(B.id==='desert')bnDesertExtra(x,B);if(B.id==='mountain')bnStreams(x,B);if(B.id==='forest')bnTrailsPaint(x,B);bnAccessPaint(x,B);bnPaintUser(x,B);bnMarina(x,B);x.restore();
 return B}

/* ---------- 소품 (입체) ---------- */
const bnShadow=(x,a,b,rx,ry)=>{x.fillStyle=shC(.14,'8,20,8');x.beginPath();x.ellipse(a+rx*.9,b+ry*.75,rx*1.2,ry*1.15,.64,0,7);x.fill();x.fillStyle=shC(.3,'8,20,8');x.beginPath();x.ellipse(a+rx*.66,b+ry*.55,rx,ry,.64,0,7);x.fill()};
/* ---------- 겹침 방지 ----------
   건물은 sc.foot 에 바닥 자리를 남긴다. sc.guard(배경 소품 단계)부터는 앞 건물과 겹치면 짓지 않는다.
   나무는 그릴 때 검사하므로 건물보다 먼저 예약돼도 걸러진다. */
function bnClaim(sc,x,y,a,w,d,H){const L=sc.foot||(sc.foot=[]),q={x,y,a,w:w*.94,h:d*.94},c=Math.abs(Math.cos(a)),n=Math.abs(Math.sin(a)),ex=(w*c+d*n)*.45,ey=(w*n+d*c)*.45,
 /* 화면에 보이는 상자: 바닥 + 위로 솟은 벽 */v=[x-ex,y-ey-H*S3.tilt,x+ex,y+ey],area=r=>(r[2]-r[0])*(r[3]-r[1]);
 if(sc.guard&&L.some(o=>{if(vnOver(o,q))return true;const i=Math.max(0,Math.min(v[2],o.v[2])-Math.max(v[0],o.v[0]))*Math.max(0,Math.min(v[3],o.v[3])-Math.max(v[1],o.v[1]));return i>.25*Math.min(area(v),area(o.v))}))return false;
 q.v=v;L.push(q);return true}
function bnOnBldg(sc,a,b,m){return!!sc.foot&&sc.foot.some(q=>{const c=Math.cos(q.a),s=Math.sin(q.a),u=(a-q.x)*c+(b-q.y)*s,v=(b-q.y)*c-(a-q.x)*s;return Math.abs(u)<q.w/2+m&&Math.abs(v)<q.h/2+m})}
function bnBroad(sc,a,b,r,cs,trunk='#5a4028'){r*=1.6;const h=r*1.15*S3.tilt;sc.add(b,x=>{if(bnOnBldg(sc,a,b,r*.6)||s3Blocked(a,b,r,h))return;bnShadow(x,a,b,r*1.05,r*.6);x.fillStyle=trunk;x.fillRect(a-r*.14,b-h,r*.28,h);
 [[0,0,1,0],[-.18,-.3,.76,1],[-.34,-.54,.42,2]].forEach(([dx,dy,k,ci])=>{x.fillStyle=cs[ci];x.beginPath();x.arc(a+dx*r,b-h+dy*r,r*k,0,7);x.fill()});
 for(let i=0;i<9;i++){const g=i*2.4+a,d=r*(.2+(i%4)*.18),lit=Math.sin(g)<0;x.fillStyle=lit?'rgba(225,250,150,.36)':'rgba(4,26,10,.3)';x.beginPath();x.arc(a+Math.cos(g)*d,b-h+Math.sin(g)*d,r*(.14+(i%3)*.04),0,7);x.fill()}/* 잎 명암 */})}
function bnConifer(sc,a,b,r,cs,snow){const h=r*1.3*S3.tilt;sc.add(b,x=>{if(bnOnBldg(sc,a,b,r*.6)||s3Blocked(a,b,r,h))return;bnShadow(x,a,b,r*.95,r*.55);
 const star=(rad,col,rot)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<16;i++){const t=i/16*6.2832+rot,q=i%2?rad*.62:rad;x.lineTo(a+Math.cos(t)*q,b-h+Math.sin(t)*q*.92)}x.closePath();x.fill()};
 star(r,cs[0],0);star(r*.74,cs[1],.2);star(r*.46,cs[2],.4);if(snow){x.fillStyle='rgba(255,255,255,.82)';x.beginPath();x.arc(a-r*.12,b-h-r*.1,r*.3,0,7);x.fill();star(r*.28,'rgba(255,255,255,.9)',.1)}})}
/* 활엽수: 잎덩이 6~8개를 겹쳐 울퉁불퉁한 수관 → 어두운 몸체 · 중간색 · 왼쪽 위 밝은 면 · 잎 알갱이 */
function bnOak(sc,a,b,r,cs,sd){const rn=seeded(Math.abs(sd|0)%2147483000+7),T=S3.tilt,h=r*1.05*T,n=6+(rn()*3|0),Lb=[];
 for(let i=0;i<n;i++){const t=i/n*6.2832+rn()*.8,q=r*(.38+rn()*.32);Lb.push([Math.cos(t)*q,Math.sin(t)*q*.9-h,r*(.46+rn()*.2)])}
 const sp=[];for(let i=0;i<7;i++){const t=rn()*6.2832,q=r*rn()*.8;sp.push([Math.cos(t)*q,Math.sin(t)*q*.8-h,.5+rn()*.9,rn()<.5])}
 sc.add(b,x=>{bnShadow(x,a,b,r*1.08,r*.62);x.fillStyle='#4a3622';x.fillRect(a-r*.13,b-h,r*.26,h);
  const lobes=(k,dx,dy,c,f)=>{x.fillStyle=c;x.beginPath();for(const l of Lb){if(f&&!f(l))continue;const X=a+l[0]*k+dx,Y=b+l[1]*k+dy,R=l[2]*k;x.moveTo(X+R,Y);x.arc(X,Y,R,0,6.2832)}x.fill()};
  lobes(1.08,0,0,cs[0]);lobes(.82,-r*.08,-r*.14,cs[1]);lobes(.5,-r*.2,-r*.28,cs[2],l=>l[0]+(l[1]+h)<r*.1);
  for(const q of sp)bnDot(x,a+q[0],b+q[1],q[2],q[3]?'rgba(10,36,16,.35)':'rgba(220,240,150,.28)')})}
/* 가문비(침엽수): 뾰족한 가지가 겹친 별 모양, 조금씩 다른 방향·길이 */
function bnSpruce(sc,a,b,r,cs,sd){const rn=seeded(Math.abs(sd|0)%2147483000+11),T=S3.tilt,h=r*1.25*T,rot=rn()*6.28,n=12+(rn()*5|0),jit=[];for(let i=0;i<n*2;i++)jit.push(.88+rn()*.24);
 sc.add(b,x=>{bnShadow(x,a,b,r*.9,r*.55);
  const star=(rad,col,ox,oy)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<n*2;i++){const t=rot+i/(n*2)*6.2832,q=(i%2?rad*.5:rad)*jit[i],X=a+ox+Math.cos(t)*q,Y=b-h+oy+Math.sin(t)*q*.92;i?x.lineTo(X,Y):x.moveTo(X,Y)}x.closePath();x.fill()};
  star(r*1.02,cs[0],.8,1.2);star(r*.8,cs[1],-r*.05,-r*.08);star(r*.5,cs[2],-r*.1,-r*.16);bnDot(x,a-r*.12,b-h-r*.18,r*.12,'rgba(235,250,215,.35)')})}
function bnLog(sc,a,b,len,ang){sc.add(b,x=>{x.save();x.translate(a,b);x.rotate(ang);x.fillStyle=shC(.28,'8,20,8');x.beginPath();x.ellipse(1.5,2.4,len/2,3.4,0,0,7);x.fill();
 x.fillStyle='#5b4228';x.fillRect(-len/2,-2.7,len,5.4);x.fillStyle='#7a5a38';x.fillRect(-len/2,-2.7,len,2);x.fillStyle='#c9a46a';x.beginPath();x.ellipse(len/2,0,1.7,2.7,0,0,7);x.fill();x.strokeStyle='#8a6a3c';x.lineWidth=.6;x.beginPath();x.ellipse(len/2,0,.8,1.4,0,0,7);x.stroke();x.restore()})}
function bnPalm(sc,a,b,r,leaf='#2f8a3c',leaf2='#58b04a'){const h=r*2.3*S3.tilt;sc.add(b,x=>{if(bnOnBldg(sc,a,b,r*.6)||s3Blocked(a,b,r,h))return;bnShadow(x,a,b,r*.9,r*.5);x.strokeStyle='#8a6a44';x.lineWidth=Math.max(1.4,r*.2);x.lineCap='round';x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+r*.2,b-h*.5,a+r*.1,b-h);x.stroke();
 const tx=a+r*.1,ty=b-h;for(let i=0;i<8;i++){const t=i/8*6.2832+.3,L=r*1.5;x.fillStyle=i%2?leaf:leaf2;x.beginPath();x.moveTo(tx,ty);x.quadraticCurveTo(tx+Math.cos(t-.28)*L*.6,ty+Math.sin(t-.28)*L*.6*.8-2,tx+Math.cos(t)*L,ty+Math.sin(t)*L*.8+1.5);x.quadraticCurveTo(tx+Math.cos(t+.28)*L*.6,ty+Math.sin(t+.28)*L*.6*.8,tx,ty);x.fill()}
 bnDot(x,tx,ty,r*.16,'#6b4a2a')})}
function bnCactus(sc,a,b,r){const h=r*2.4*S3.tilt+r*.4;sc.add(b,x=>{bnShadow(x,a,b,r*.5,r*.3);x.strokeStyle='#3f7a45';x.lineCap='round';x.lineWidth=r*.55;x.beginPath();x.moveTo(a,b);x.lineTo(a,b-h);x.stroke();
 x.lineWidth=r*.34;x.beginPath();x.moveTo(a,b-h*.45);x.lineTo(a-r*.7,b-h*.45);x.lineTo(a-r*.7,b-h*.8);x.moveTo(a,b-h*.62);x.lineTo(a+r*.62,b-h*.62);x.lineTo(a+r*.62,b-h*.92);x.stroke();
 x.strokeStyle='rgba(150,220,150,.5)';x.lineWidth=r*.12;x.beginPath();x.moveTo(a-r*.1,b-h*.9);x.lineTo(a-r*.1,b-h*.1);x.stroke()})}
function bnRock(sc,a,b,r,c1,c2,seed){const rn=seeded(seed|1),P=[];for(let i=0;i<8;i++){const t=i/8*6.2832,q=r*(.72+rn()*.4);P.push([Math.cos(t)*q,Math.sin(t)*q*.74])}
 sc.add(b,x=>{bnShadow(x,a,b,r*1.05,r*.55);const h=r*.5*S3.tilt+1;x.fillStyle=c2;x.beginPath();P.forEach((p,i)=>i?x.lineTo(a+p[0],b+p[1]):x.moveTo(a+p[0],b+p[1]));x.closePath();x.fill();
  x.fillStyle=c1;x.beginPath();P.forEach((p,i)=>i?x.lineTo(a+p[0]*.84-1,b+p[1]*.84-h):x.moveTo(a+p[0]*.84-1,b+p[1]*.84-h));x.closePath();x.fill();
  x.fillStyle='rgba(255,255,255,.22)';x.beginPath();x.ellipse(a-r*.25,b-h-r*.15,r*.32,r*.17,-.4,0,7);x.fill()})}
function bnBush(sc,a,b,r,c1,c2,fl){sc.add(b,x=>{bnShadow(x,a,b,r*1.1,r*.6);bnDot(x,a,b-r*.4,r,c1);bnDot(x,a-r*.25,b-r*.7,r*.62,c2);if(fl){for(let i=0;i<4;i++)bnDot(x,a+Math.cos(i*1.9)*r*.5,b-r*.5+Math.sin(i*2.3)*r*.35,r*.16,fl)}})}
function bnBldg(sc,cx,cy,ang,w,d,H,wall,roof,seed){if(!bnClaim(sc,cx,cy,ang,w,d,H))return;(sc.built||(sc.built=new Set())).add(cx+','+cy);const F=s3Frame(cx,cy,ang),B=s3Quad(F,-w/2,-d/2,w/2,d/2),rn=seeded(seed|1);sc.shadow(B,H);
 sc.add(cy+d/2*Math.abs(Math.sin(ang))+w/2*Math.abs(Math.cos(ang))*.0,x=>s3Prism(x,B,0,H,wall,roof,(i,at)=>{if(H<10)return;const rows=Math.min(9,Math.floor(H/5)),cols=Math.max(2,Math.floor((i%2?d:w)/7));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const u0=(c+.2)/cols,u1=(c+.8)/cols,v0=(r+.25)/rows,v1=(r+.7)/rows,lit=rn()<.25;s3Poly(x,[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)],lit?'#efd98a':'#46566e')}}))}
function bnHouse(sc,cx,cy,ang,w,d,H,wall,roof){w*=1.5;d*=1.5;H*=1.6;if(!bnClaim(sc,cx,cy,ang,w,d,H))return;const F=s3Frame(cx,cy,ang),B=s3Quad(F,-w/2,-d/2,w/2,d/2);sc.shadow(B,H+4);
 sc.add(cy,x=>{s3Prism(x,B,0,H,wall,roof,(i,at)=>{if(i===0)s3Poly(x,[at(.4,0),at(.6,0),at(.6,.6),at(.4,.6)],'#5a3f2a')});const T=s3Quad(F,-w/2-1,-d/2-1,w/2+1,d/2+1);s3Poly(x,T,roof,H+1)})}
function bnSilo(sc,a,b,r,col){sc.shadow([[a-r,b-r*.5],[a+r,b-r*.5],[a+r,b+r*.5],[a-r,b+r*.5]],20);sc.add(b,x=>{const h=20*S3.tilt;x.fillStyle=s3Shade(col,.7);x.fillRect(a-r,b-h,r*2,h);x.beginPath();x.ellipse(a,b,r,r*.55,0,0,3.1416);x.fill();x.fillStyle=col;x.beginPath();x.ellipse(a,b-h,r,r*.55,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.ellipse(a-r*.25,b-h-r*.1,r*.4,r*.2,0,0,7);x.fill()})}

/* 소품 배치. E = bake() 가 넘겨주는 도구 {x,sc,free,take,inRo,clear} */
function bnUserTrees(B,{sc,free,take,inRo}){const rn=seeded(B.seed*11+5);for(const S of B.user){if(S.t==='w')continue;const F=S.t==='f',step=F?14:26,done=new Set(),ex=F?1.35:1;
 for(const p of S.P)for(let dx=-S.R*ex;dx<=S.R*ex;dx+=step)for(let dy=-S.R*ex;dy<=S.R*ex;dy+=step){const i=Math.round((p[0]+dx)/step),j=Math.round((p[1]+dy)/step),k=i+','+j;if(done.has(k))continue;const a=i*step+(rn()-.5)*step*.9,b=j*step+(rn()-.5)*step*.9;
  if(F){done.add(k);/* 윤곽을 잡음으로 흔들고(들쭉날쭉), 안쪽 깊이 dp(0~1)에 따라 성기고 작게 */
   const dp=-(bnStrokeDist(S,a,b)+(bnFbm(a/80,b/80,B.seed+211,3)-.5)*S.R*.6)/S.R;if(dp<=0)continue;const ed=bnSm(0,.42,dp);if(rn()>.3+.7*ed)continue;
   const r=(6.5+rn()*6.5)*(.66+.34*ed);if(B.wd(a,b)<r||B.dist(a,b)<100||inRo(a,b,r+6)||inRo(a,b-r*1.15*S3.tilt,r+6))continue;
   const con=bnFT(B,a,b)>.5?rn()<.85:rn()<.25,sd=(a*13+b*7)|0;con?bnSpruce(sc,a,b,r,rn()<.5?BN_TREE.spA:BN_TREE.spB,sd):bnOak(sc,a,b,r,rn()<.3?BN_TREE.birch:rn()<.5?BN_TREE.oakA:BN_TREE.oakB,sd);continue}
  const d=bnStrokeDist(S,a,b);done.add(k);
  if(d>0||(!F&&d<-S.R*.55))continue;const r=5+rn()*4;if(B.wd(a,b)<r||B.dist(a,b)<100||inRo(a,b,r+6)||inRo(a,b-r*1.15*S3.tilt,r+6))continue;bnConifer(sc,a,b,r,rn()<.5?'#2f5f38':'#3c7040')}}}
function biomeProps(B,E){
 {const f0=E.free,WY=bnAccess(B).concat(B.streams||[]);E={...E,free:(a,b,r,h)=>B.wd(a,b)>r&&!bnNear(WY,a,b,r+10)&&!bnNear(WY,a,b-(h||0)*S3.tilt,r+8)&&f0(a,b,r,h)}}
 if(TK().st){bnCityRoads(B,E);bnStreetFront(B,E);bnUserTrees(B,E);bnCityBlocks(B,E);return}bnUserTrees(B,E);if(B.id==='city')bnCityProps(B,E);if(B.id==='rural')bnVillage(B,E);if(B.id==='desert')bnOasis(B,E);
 const{sc,take,inRo}=E,free=lsOn(B.id)&&B.id!=='desert'?(a,b,r,h)=>E.free(a,b,r,h)&&(B.wd(a,b)<60):E.free,/* 구획 조경을 쓰는 곳은 흩뿌리는 나무를 물가에만 */id=B.id,ways=(id==='forest'?bnTrails(B):[]).concat(bnAccess(B),B.streams||[]),rn=seeded(B.seed*11+7),T=S3.tilt,r0=B.near,W=r0.x1-r0.x0,H=r0.y1-r0.y0,
  ok=(a,b,r,h)=>!bnNear(ways,a,b,r+9)&&!bnNear(ways,a,b-r*1.2*T,r+6)&&free(a,b,r+3,h==null?r*2.4:h)&&!inRo(a,b,r+6)&&!inRo(a,b-r*1.15*T,r+6)&&B.wd(a,b)>r+24,
  rp=()=>[r0.x0+30+rn()*(W-60),r0.y0+30+rn()*(H-60)],area=W*H/1e4,
  many=(dens,fn)=>{const n=Math.round(area*dens);for(let i=0;i<n;i++){const p=rp();fn(p[0],p[1])}},
  pick=a=>a[(rn()*a.length)|0];
 const broadA=['#336b36','#4a8a45','#6aab58'],broadB=['#285a31','#397a3f','#55964f'],birch=['#5a8f40','#7cb04e','#a4cf6a'],dryB=['#6e7c3e','#8a9648','#a6ae5c'],
  pineA=['#1f4a2c','#2a5e38','#3a7447'],pineB=['#27573a','#33704a','#43885a'];
 /* 나무끼리는 서로 조금 겹쳐도 되므로 take(24칸 격자) 대신 자체 격자로 간격을 본다. KK = 간격 배율 (작을수록 빽빽) */
 let KK=.9;const TG=new Map(),gk=(i,j)=>i+','+j,
  room=(a,b,r)=>{const ci=Math.floor(a/12),cj=Math.floor(b/12);for(let i=ci-2;i<=ci+2;i++)for(let j=cj-2;j<=cj+2;j++){const L=TG.get(gk(i,j));if(L)for(const q of L)if(Math.hypot(q[0]-a,q[1]-b)<(q[2]+r)*KK)return false}return true},
  put=(a,b,r)=>{const k=gk(Math.floor(a/12),Math.floor(b/12));(TG.get(k)||TG.set(k,[]).get(k)).push([a,b,r])},
  thin=(a,b)=>rn()<bnSm(0,180,B.out(a,b))*.9+.1,/* 울타리 가까이는 성기게 */
   tree=(a,b,r,cs)=>{if(!room(a,b,r))return;put(a,b,r);bnBroad(sc,a,b,r,cs)},pine=(a,b,r,cs,sn)=>{if(!room(a,b,r))return;put(a,b,r);bnConifer(sc,a,b,r,cs,sn)},
  palm=(a,b,r,l1,l2)=>{if(!room(a,b,r))return;put(a,b,r);bnPalm(sc,a,b,r,l1,l2)};
 switch(id){
 case'meadow':KK=1;many(4,(a,b)=>{const r=6+rn()*6;if(!ok(a,b,r))return;rn()<.7?tree(a,b,r,rn()<.5?broadA:broadB):(take(a,b,r*.6),bnBush(sc,a,b,r*.6,'#4f8a40','#6aa656',rn()<.5?'#f6e15a':'#f08aa8'))});
  many(.6,(a,b)=>{const r=3+rn()*3;if(ok(a,b,r,2)){take(a,b,r);bnRock(sc,a,b,r,'#9a9a94','#6e6e6a',a*7+b)}});break;
 case'forest':{KK=.92;const tk=bnTrails(B),td=(a,b)=>{let m=1e9;for(const P of tk)for(let i=0;i<P.length;i++){const d=Math.hypot(P[i][0]-a,P[i][1]-b);if(d<m)m=d}return m},
   oak=(a,b,r,cs)=>{if(!room(a,b,r))return;put(a,b,r);bnOak(sc,a,b,r,cs,(a*13+b*7)|0)},spruce=(a,b,r,cs)=>{if(!room(a,b,r))return;put(a,b,r);bnSpruce(sc,a,b,r,cs,(a*13+b*7)|0)},P=BN_TREE;
  /* 나무: 숲 덩어리(f)에서 빽빽, 빈터에서 듬성. 코스 가까이는 성기고 작게. 수종은 덩어리별로(침엽수림 ↔ 활엽수림) */
  many(30,(a,b)=>{const f=bnFD(B,a,b),e=bnSm(70,230,B.dist(a,b));if(rn()>Math.max(.05,f)*(.1+.9*e)||!thin(a,b))return;
   const r=(5.5+rn()*8)*(.72+.28*e)*(.85+.25*f);if(!ok(a,b,r)||td(a,b)<r+14)return;
   const con=bnFT(B,a,b)>.5?rn()<.86:rn()<.2;
   con?spruce(a,b,r,rn()<.5?P.spA:P.spB):oak(a,b,r,rn()<.25?P.birch:rn()<.5?P.oakA:P.oakB)});
  /* 빈터: 덤불과 들꽃 덤불, 가장자리: 고사리 덤불 */
  many(7,(a,b)=>{const f=bnFD(B,a,b);if(f>.5)return;const r=2.4+rn()*2.4;if(ok(a,b,r,r*2)&&td(a,b)>r+10&&room(a,b,r)){put(a,b,r);bnBush(sc,a,b,r,'#4f8a40','#78ae58',rn()<.6?pick(['#f6e15a','#f08aa8','#fff','#b69cf0']):null)}});
  many(1.2,(a,b)=>{if(bnFD(B,a,b)<.3)return;const l=14+rn()*12;if(ok(a,b,l*.45,3)&&td(a,b)>20){take(a,b,l*.4);bnLog(sc,a,b,l,rn()*3.14)}});
  many(1.2,(a,b)=>{const r=3+rn()*4;if(ok(a,b,r,2)){take(a,b,r);bnRock(sc,a,b,r,'#8f9a88','#5a625a',a*3+b)}});break}
 case'mountain':KK=.9;many(12,(a,b)=>{const e=B.elev(a,b);if(e>.5||!thin(a,b))return;const r=4.5+rn()*6;if(!ok(a,b,r))return;e<.36?pine(a,b,r,rn()<.5?pineA:pineB):(rn()<.5?pine(a,b,r*.85,pineB):(take(a,b,r*.5),bnBush(sc,a,b,r*.5,'#6a7a48','#8a9a5c')))});
  many(2.2,(a,b)=>{const r=4+rn()*8;if(!ok(a,b,r,2))return;take(a,b,r);const e=B.elev(a,b);bnRock(sc,a,b,r,e>.7?'#e2e0da':'#a8a49a',e>.7?'#aeb0b6':'#6c6860',a*5+b)});break;
 case'coast':KK=1.1;many(5,(a,b)=>{const w=B.wd(a,b);if(w<30)return;const r=5.5+rn()*4;if(!ok(a,b,r))return;if(w<120){palm(a,b,r)}else rn()<.5?(take(a,b,r*.6),bnBush(sc,a,b,r*.6,'#7f9a58','#a0b46c')):tree(a,b,r,dryB)});
  many(1,(a,b)=>{const w=B.wd(a,b);if(w<6||w>60)return;const r=3+rn()*4;if(ok(a,b,r,2)){take(a,b,r);bnRock(sc,a,b,r,'#b4b0a6','#7c786e',a+b*3)}});
  /* 파라솔 */many(1.6,(a,b)=>{const w=B.wd(a,b);if(w<14||w>46||!free(a,b,10,6))return;take(a,b,7);const cs=pick([['#e5604d','#fff'],['#2f7fd0','#fff'],['#f5c42e','#fff'],['#35b36b','#fff']]);
   sc.add(b,x=>{bnShadow(x,a,b+2,7,4);x.fillStyle='#f4f0e6';x.beginPath();x.ellipse(a+9,b+3,5,3,0,0,7);x.fill();x.strokeStyle='#6b5a44';x.lineWidth=1;x.beginPath();x.moveTo(a,b);x.lineTo(a,b-9*T-3);x.stroke();for(let i=0;i<6;i++){x.fillStyle=cs[i%2];x.beginPath();x.moveTo(a,b-9*T-4);x.arc(a,b-9*T-4,7,i*1.0472,(i+1)*1.0472);x.closePath();x.fill()}})});
  /* 바다 위 요트 */if(B.sea){const S=B.sea;for(let i=0;i<9;i++){const p=rp();if(S.dist(p[0],p[1])>-70||!free(p[0],p[1],0,0)&&false)continue;const a=p[0],b=p[1],ang=rn()*6.28;
   sc.add(b,x=>{x.save();x.translate(a,b);x.rotate(ang);x.fillStyle='rgba(0,30,60,.25)';x.beginPath();x.ellipse(3,3,13,4.5,0,0,7);x.fill();x.fillStyle='#f4f4f0';x.beginPath();x.moveTo(-12,0);x.quadraticCurveTo(0,-5,13,0);x.quadraticCurveTo(0,5,-12,0);x.fill();x.fillStyle='#c9ced6';x.fillRect(-3,-2,7,4);x.restore()})}}break;
 case'lake':KK=1;many(8,(a,b)=>{const w=B.wd(a,b);if(w<34)return;const r=5+rn()*6;if(!ok(a,b,r))return;const u=rn();u<.35?pine(a,b,r,pineB):u<.75?tree(a,b,r,rn()<.5?birch:broadA):(take(a,b,r*.6),bnBush(sc,a,b,r*.6,'#4f8a40','#76ab58'))});
  /* 물가 갈대 */for(const K of B.lakes){const P=bnLakePts(K,90,2);for(const p of P){if(rn()<.55)continue;const q=p;if(!free(q[0],q[1],2,0)&&false)continue;const h=(5+rn()*5)*T+2;sc.add(q[1]+2,x=>{x.strokeStyle='#8a9a46';x.lineWidth=1.1;x.beginPath();x.moveTo(q[0],q[1]);x.lineTo(q[0]+rn()*2-1,q[1]-h);x.moveTo(q[0]+1.5,q[1]);x.lineTo(q[0]+2.2,q[1]-h*.8);x.stroke();x.fillStyle='#6b4a2a';x.fillRect(q[0]-.5,q[1]-h-1.6,1.6,2.6)})}
   /* 작은 배 */const p=bnLakePts(K,8,-K.R*.4)[2];sc.add(p[1],x=>{x.save();x.translate(p[0],p[1]);x.rotate(K.a);x.fillStyle='rgba(0,40,60,.22)';x.beginPath();x.ellipse(2,2.5,9,3.2,0,0,7);x.fill();x.fillStyle='#b4663a';x.beginPath();x.moveTo(-8,0);x.quadraticCurveTo(0,-3.6,9,0);x.quadraticCurveTo(0,3.6,-8,0);x.fill();x.restore()})}break;
 case'desert':many(1.2,(a,b)=>{const r=4+rn()*3;if(ok(a,b,r,r*2.6)){take(a,b,r);bnCactus(sc,a,b,r)}});
  many(3,(a,b)=>{const r=3.6+rn()*8;if(!ok(a,b,r,2))return;take(a,b,r);bnRock(sc,a,b,r,rn()<.5?'#c0865a':'#b0a090',rn()<.5?'#8a5a3a':'#7c6e5e',a*9+b)});
  many(8,(a,b)=>{const r=2.4+rn()*2.6;if(ok(a,b,r,2)){take(a,b,r*.6);bnBush(sc,a,b,r,'#8a8a4a','#a6a45c')}});
  /* 오아시스: 야자수 몇 그루 */{for(let t=0;t<40;t++){const p=rp();if(!ok(p[0],p[1],14,20))continue;for(let k=0;k<4;k++){const a=p[0]+(rn()-.5)*50,b=p[1]+(rn()-.5)*30,r=6+rn()*2;if(ok(a,b,r,r*2.4))palm(a,b,r,'#3f8a3a','#6fb04a')}break}}break;
 case'city':{KK=.9;const a=B.ang;bnGrid(r0,a,264,264,[B.ox,B.oy],(cx,cy,i,j,w,h,F)=>{const hs=w/2-24;
   if(B.dist(cx,cy)<180||[F(-hs,-hs),F(hs,-hs),F(hs,hs),F(-hs,hs)].some(p=>B.dist(p[0],p[1])<104))return;if(cx<r0.x0+60||cx>r0.x1-60||cy<r0.y0+60||cy>r0.y1-60)return;
   const hh=bnHash(i,j,B.seed);if(hh<.14){for(let k=0;k<6;k++){const p=F((rn()-.5)*hs*1.6,(rn()-.5)*hs*1.6),r=5+rn()*4;if(free(p[0],p[1],r+2,r*2)){take(p[0],p[1],r*.7);tree(p[0],p[1],r,rn()<.5?broadA:birch)}}return}
   const down=bnSm(.35,.75,bnFbm(cx/500,cy/500,B.seed+2,2)),n=hh<.5?1:hh<.8?2:4,cols=['#aeb4bd','#c9bfae','#9aa5b3','#b9a99a','#8f9aa8','#d0c8bc'],roofs=['#8a9099','#a49a8c','#7a8390','#9c8e82','#c6cbd2'];
   for(let k=0;k<n;k++){const lw=n==1?hs*1.7:hs*.9,u=n==1?0:(k%2?1:-1)*hs*.5,v=n==4?(k<2?-1:1)*hs*.5:0,p=F(u,v),Hh=(30+bnHash(i*7+k,j*3,B.seed+4)*52)*(1+down*1.5)*(n==1?1.4:1)+(down>.7&&bnHash(i,j,B.seed+6)>.7?60:0);
    if(!free(p[0],p[1],lw*.75,Hh)||inRo(p[0],p[1],lw*.75)||inRo(p[0],p[1]-Hh*S3.tilt,lw*.6))continue;take(p[0],p[1],lw*.6);bnBldg(sc,p[0],p[1],a,lw,lw*(n==2?1.6:1),Hh,pick(cols),pick(roofs),i*31+j*17+k)}})}break;
 case'rural':{KK=1;const a=B.ang;
  many(1,(a2,b2)=>{const r=5+rn()*5;if(ok(a2,b2,r)){tree(a2,b2,r,rn()<.5?broadA:birch)}});
  bnGrid(r0,a,200,140,[B.ox,B.oy],(cx,cy,i,j,w,h,F)=>{const hh=bnHash(i,j,B.seed+9);
   if(cx<r0.x0+80||cx>r0.x1-80||cy<r0.y0+80||cy>r0.y1-80)return;
   if(hh>.3&&hh<.45&&B.dist(cx,cy)>230&&B.wd(cx,cy)>90){/* 농가 */const p=F(0,0);if(free(p[0],p[1],34,26)){take(p[0],p[1],34);
     bnHouse(sc,p[0]-14,p[1]+8,a,26,18,10,'#e8dcc4','#b4442f');bnHouse(sc,p[0]+18,p[1]-10,a,34,22,12,'#a34a34','#6e3a2e');bnSilo(sc,p[0]+36,p[1]+6,6,'#c9ced6');
     for(let k=0;k<5;k++){const q=F((rn()-.5)*90,(rn()-.5)*70),r=3.5+rn()*3;if(free(q[0],q[1],r+2,r*2)&&B.dist(q[0],q[1])>200){take(q[0],q[1],r);tree(q[0],q[1],r,broadA)}}}}
   else if(hh>.8&&B.dist(cx,cy)>200){/* 건초 롤 */for(let k=0;k<5;k++){const q=F((rn()-.5)*w*.7,(rn()-.5)*h*.7);if(!free(q[0],q[1],6,4))continue;take(q[0],q[1],5);sc.add(q[1],x=>{bnShadow(x,q[0],q[1],6,3.2);x.fillStyle='#c8a850';x.beginPath();x.ellipse(q[0],q[1]-2,5.6,4.4,0,0,7);x.fill();x.strokeStyle='#a38634';x.lineWidth=.9;x.beginPath();x.arc(q[0],q[1]-2,2.6,0,7);x.stroke()})}}})}break;
 case'tropical':KK=.85;many(20,(a,b)=>{const w=B.wd(a,b);if(w<30||!thin(a,b))return;const r=5+rn()*7;if(!ok(a,b,r))return;const u=rn();u<.45?palm(a,b,r*1.1):u<.85?tree(a,b,r,rn()<.5?['#1f6a34','#2f8a42','#58b04e']:['#2a7a38','#3f9a48','#6cc058']):(take(a,b,r*.6),bnBush(sc,a,b,r*.6,'#2f8a3a','#58b04e',pick(['#f2557a','#f7c948','#ff8a3a'])))});break}
}

/* 구운 그림 바깥을 채운다 (화면 가장자리까지 보일 때): 바깥 색 → 바다 쪽은 바다색 */
function biomeOuterFill(x,B,V,cv){x.save();x.setTransform(1,0,0,1,0,0);x.fillStyle=biomeOuter(B.biome);x.fillRect(0,0,cv.width,cv.height);
 if(B.sea&&B.mid){x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.fillStyle=BIO_SEA;const m=B.mid,E=1e6;
  if(B.sea=='r')x.fillRect(m.x+m.w-1,-E,E,2*E);else if(B.sea=='l')x.fillRect(m.x-E+1,-E,E,2*E);else if(B.sea=='b')x.fillRect(-E,m.y+m.h-1,2*E,E);else x.fillRect(-E,m.y-E+1,2*E,E)}
 x.restore()}
/* ---------- 에디터용: 바이옴 고르기 ---------- */
const biomeSwatch=b=>`linear-gradient(135deg,${b.sw[0]} 0 50%,${b.sw[1]} 50% 100%)`;

/* 시가지 서킷: 방호벽 뒤를 따라 보도와 건물을 늘어세운다 */
function bnStreetFront(B,{sc,free,free0,take,inRo}){free=free0||free;const rn=seeded(B.seed+733),walls=['#d8cfc0','#c2a68c','#aeb8c6','#e4d9c4','#b7867a','#9aa5b3'],roofs=['#8a9099','#a4563f','#7a8390','#c6cbd2','#9c8e82'];
 const zone=bnZone(B);
 sc.add(-2e9,x=>{x.save();const H=zone.H;for(const[lw,col]of[[5,'#3b4046'],[2,'#e8ebee']]){x.strokeStyle=col;x.lineWidth=lw;x.beginPath();
   H.forEach((a,i)=>{const b=H[(i+1)%H.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12);for(let k=0;k<n;k++){const p=[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],q=[a[0]+(b[0]-a[0])*(k+1)/n,a[1]+(b[1]-a[1])*(k+1)/n];
     if(B.dist(p[0],p[1])>75&&B.dist(q[0],q[1])>75&&B.wd(p[0],p[1])>10){x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1])}}});x.stroke()}x.restore()});
 for(let d=0;d<TL;d+=62)for(const side of[-1,1]){const w=50+rn()*26,dp=40+rn()*24,H=30+rn()*rn()*90,q=pt(d+6,0),q0=pt(d-6,0),a=Math.atan2(q[1]-q0[1],q[0]-q0[0]);
  const PL=pitG(),pd=B.vn&&B.vn.pad;if(pd&&side===pd.sd&&Math.abs(((d-PL.c)%TL+TL*1.5)%TL-TL/2)<(pd.s1-pd.s0)/2+140)continue;
   for(const off of[88,112]){const p=pt(d,side*(off+dp/2)),R0=Math.min(w,dp)*.55;
   if(inRo(p[0],p[1],R0*.7)||bnWet(B,p,a,w+18,dp+18,H)||zone.hit(p,a,w+22,dp+22)||zone.hit([p[0],p[1]-H*S3.tilt],a,w,dp))continue;if(!free(p[0],p[1],R0*.7,0))continue;
   const c=Math.cos(a),n=Math.sin(a),W=w/2+9,D=dp/2+9;sc.add(-1e9,x=>{if(!(sc.built&&sc.built.has(p[0]+','+p[1])))return;/* 건물이 빠진 자리에는 바닥판도 칠하지 않는다 */x.fillStyle='#b9b6ae';x.beginPath();[[-W,-D],[W,-D],[W,D],[-W,D]].forEach(([u,v],k)=>{const X=p[0]+u*c-v*n,Y=p[1]+u*n+v*c;k?x.lineTo(X,Y):x.moveTo(X,Y)});x.fill()});
   take(p[0],p[1],R0);bnBldg(sc,p[0],p[1],a,w,dp,H,walls[(rn()*walls.length)|0],roofs[(rn()*roofs.length)|0],(d*7+side+9)|0);break}}}

/* 시가지 서킷: 화면 끝까지 이어지는 격자 도로망. 서킷이 지나는 곳에서만 끊기고, 블록은 건물과 작은 공원으로 채운다 */
const CITY_W=300,CITY_RING=265;/* CITY_RING: 트랙 중심선에서 외곽 도로 중심까지 */
/* 도시 구역 안쪽이면 +: 트랙에서 CITY_RING, 물에서 62 넘게 떨어진 곳. 0 인 선이 트랙·물가를 따라가는 외곽 도로 */
const bnCityM=(B,x,y)=>Math.min(B.dist(x,y)-CITY_RING,B.wd(x,y)-62,B.out?B.out(x,y)-45:1e3)/* 경기장 울타리 밖 */;
/* 건물 자리(회전 사각형)와 위로 솟은 지붕이 물에 닿는지 */
function bnWet(B,p,a,w,d,H){const c=Math.cos(a),n=Math.sin(a);for(const u of[-.5,0,.5])for(const v of[-.5,0,.5]){const x=p[0]+u*w*c-v*d*n,y=p[1]+u*w*n+v*d*c;if(B.wd(x,y)<20||B.wd(x,y-H*S3.tilt)<8)return true}return false}
/* 시설 구역: 본부 건물·주차장(V.sites)을 모두 감싸는 볼록 다각형. 시가지 건물은 이 안(여유 30 포함)에 놓지 않는다 */
function bnZone(B){const P=[];for(const s of(B.vn&&B.vn.sites)||[]){if(!s.w)continue;const c=Math.cos(s.a),n=Math.sin(s.a),w=s.w/2+30,h=s.h/2+30;for(const[u,v]of[[-w,-h],[w,-h],[w,h],[-w,h]])P.push([s.x+u*c-v*n,s.y+u*n+v*c])}
 if(P.length<3)return{H:[],hit:()=>false};P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h},H=half(P).concat(half(P.slice().reverse()));
 /* 사각형(중심 p, 각도 a)의 9 점 중 하나라도 안에 있으면 겹침 */
 const inside=(x,y)=>H.every((p,i)=>cr(p,H[(i+1)%H.length],[x,y])>=0);
 return{H,hit:(p,a,w,d)=>{const c=Math.cos(a),n=Math.sin(a);for(const u of[-.5,0,.5])for(const v of[-.5,0,.5])if(inside(p[0]+u*w*c-v*d*n,p[1]+u*w*n+v*d*c))return true;return false}}}
/* 외곽 도로 선분 (marching squares) */
function bnCityEdge(B,x0,y0,x1,y1,inRo){const S=24,nx=Math.ceil((x1-x0)/S)+1,ny=Math.ceil((y1-y0)/S)+1,V=new Float32Array(nx*ny),out=[];
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)V[j*nx+i]=bnCityM(B,x0+i*S,y0+j*S);
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const P=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[x0+(i+u)*S,y0+(j+v)*S,V[(j+v)*nx+i+u]]),C=[];
  for(let k=0;k<4;k++){const a=P[k],b=P[(k+1)%4];if((a[2]<0)!==(b[2]<0)){const t=a[2]/(a[2]-b[2]);C.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  for(let k=0;k+1<C.length;k+=2)if(!inRo(C[k][0],C[k][1],34))out.push([C[k],C[k+1]])}
 return out}
/* 격자 도로와 이어지지 않는 외곽 도로 고리(물가의 좁은 땅 등)는 지운다 */
function bnCityLinked(edge,roads){const key=p=>Math.round(p[0])+','+Math.round(p[1]),up=new Map(),find=k=>{while(up.has(k))k=up.get(k);return k};
 for(const[a,b]of edge){const x=find(key(a)),y=find(key(b));if(x!==y)up.set(x,y)}
 const ends=roads.flatMap(L=>[L[0],L[L.length-1]]),ok=new Set();for(const[a,b]of edge)if(ends.some(p=>Math.abs(p[0]-a[0])<30&&Math.abs(p[1]-a[1])<30))ok.add(find(key(a)));
 return edge.filter(([a])=>ok.has(find(key(a))))}
function bnCityRoads(B,{sc,free,free0,take,inRo}){const c=Math.cos(B.ang),n=Math.sin(B.ang),W=(u,v)=>[u*c-v*n,u*n+v*c],U=(x,y)=>[x*c+y*n,-x*n+y*c];
 const x0=BB.x-1100,x1=BB.x+BB.w+1100,y0=BB.y-900,y1=BB.y+BB.h+900,Q=[U(x0,y0),U(x1,y0),U(x0,y1),U(x1,y1)];
 const lo=k=>Math.floor(Math.min(...Q.map(q=>q[k]))/CITY_W)*CITY_W,hi=k=>Math.max(...Q.map(q=>q[k])),roads=[];
 for(const k of[0,1])for(let a=lo(k);a<=hi(k);a+=CITY_W){let L=[];for(let t=lo(1-k);t<=hi(1-k)+12;t+=12){const p=k?W(t,a):W(a,t);
   if(inRo(p[0],p[1],34)||bnCityM(B,p[0],p[1])<0){if(L.length>8)roads.push(L);L=[]}else L.push(p)}if(L.length>8)roads.push(L)}/* 끝은 외곽 도로에 닿는다. 짧은 토막은 버림 */
 for(const L of roads)L.forEach((q,i)=>{if(i%3===0)take(q[0],q[1],36)});
 const edge=bnCityLinked(bnCityEdge(B,x0,y0,x1,y1,inRo),roads);for(const[a]of edge)take(a[0],a[1],30);
 const paint=x=>{x.save();x.lineCap='round';for(const[w,col,dash]of[[66,'#b4b2ac'],[48,'#55585e'],[2,'#d9d4bd',[16,16]]]){x.strokeStyle=col;x.lineWidth=w;x.setLineDash(dash||[]);
   for(const L of roads){x.beginPath();x.moveTo(L[0][0],L[0][1]);x.lineTo(L[L.length-1][0],L[L.length-1][1]);x.stroke()}
    if(!dash){x.beginPath();for(const[a,b]of edge){x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1])}x.stroke()}}x.restore()};
 sc.add(-3e9,paint);
 if(B.mid){const x=B.mid.cv.getContext('2d'),m=B.mid,rect={x0:m.x,y0:m.y,x1:m.x+m.w,y1:m.y+m.h};paint(x);
  for(let i=Math.floor(lo(0)/CITY_W);i*CITY_W<hi(0);i++)for(let j=Math.floor(lo(1)/CITY_W);j*CITY_W<hi(1);j++)for(const du of[.33,.69])for(const dv of[.33,.69]){const p=W((i+du)*CITY_W,(j+dv)*CITY_W);
   if((p[0]>B.near.x0&&p[0]<B.near.x1&&p[1]>B.near.y0&&p[1]<B.near.y1)||bnCityM(B,p[0],p[1])<80)continue;
   x.save();x.translate(p[0],p[1]);x.rotate(B.ang);x.fillStyle=['#8a9099','#a49a8c','#7a8390','#b4b8be','#9c6a58'][Math.abs(i*7+j*3+(du>.5?1:0)+(dv>.5?2:0))%5];x.fillRect(-44,-40,88,80);x.restore()}
  bnFade(x,B,rect,170)}}
function bnCityBlocks(B,{sc,free,free0,take,inRo}){const zone=bnZone(B);const ok=free0||free,rn=seeded(B.seed+977),c=Math.cos(B.ang),n=Math.sin(B.ang),W=(u,v)=>[u*c-v*n,u*n+v*c];
 const cs=[[BB.x-500,BB.y-400],[BB.x+BB.w+500,BB.y-400],[BB.x-500,BB.y+BB.h+400],[BB.x+BB.w+500,BB.y+BB.h+400]].map(([x,y])=>[x*c+y*n,-x*n+y*c]);
 const rng=k=>[Math.floor(Math.min(...cs.map(q=>q[k]))/CITY_W),Math.ceil(Math.max(...cs.map(q=>q[k]))/CITY_W)],[i0,i1]=rng(0),[j0,j1]=rng(1);
 for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){const park=rn()<.12;
  for(const du of[.33,.69])for(const dv of[.33,.69]){const p=W((i+du)*CITY_W,(j+dv)*CITY_W),w=78+rn()*22,d=72+rn()*26;
   if(inRo(p[0],p[1],w*.6)||bnCityM(B,p[0],p[1])<w*.6+30||bnWet(B,p,B.ang,w,d,124)||zone.hit(p,B.ang,w+20,d+20)||!ok(p[0],p[1],w*.5,0))continue;take(p[0],p[1],w*.55);
   if(park)bnBroad(sc,p[0],p[1],14+rn()*6,'#4f8a45');else bnBldg(sc,p[0],p[1],B.ang,w,d,24+rn()*rn()*100,['#d8cfc0','#c2a68c','#aeb8c6','#e4d9c4','#9aa5b3'][(rn()*5)|0],['#8a9099','#a49a8c','#7a8390','#c6cbd2','#9c6a58'][(rn()*5)|0],(i*31+j*7+du*100)|0)}}}
