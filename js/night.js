/* ---------- 야간 경기 · 서킷 조명 ----------
   (2026-12-19) 어둠(m.cv)은 #cv 에, 투광기 점·빛 번짐(m.lc)은 가장 위 #cvL 에 그린다 — 어두운 필터 아래에 깔리지 않는다
   야간 서킷(싱가포르·라스베이거스·바레인·제다·루사일·야스 마리나)은 화면 전체를 어둡게 덮고,
   트랙 옆 투광기 줄이 비추는 곳만 구멍을 뚫어 밝게 보이게 한다 (F1 야간 경기 느낌).
   - 조명 맵(R.nm): 월드 좌표 한 장. 짙은 남색 바탕에서 도로 중심선·피트 구역·서비스 도로 가로등 둘레를 destination-out 으로 뚫고,
     그 위에 따뜻한 빛 번짐과 투광기 점(트랙 양옆 줄)을 올려 둔다. 서킷마다 한 번만 만든다 (저해상도 — 흐린 그림이라 충분)
   - nightDraw(x,V): render.js drawAll() 이 차량·소품을 그린 뒤 부른다. 조명 맵을 현재 화면에 맞춰 얹는다 (차는 밝은 도로 위라 그대로 보인다)
   - 야간 여부: 트랙 데이터에 night:true 가 있거나 NIGHT_IDS 에 id 가 있으면 야간. 날씨·세이브·경기 시뮬레이션에는 영향 없음 */
const NIGHT_IDS=new Set(['singapore','las-vegas','bahrain','jeddah','lusail','yas-marina']);
const NT={dark:'rgba(5,9,28,.76)',pool:150,core:62,step:36,poleOff:70,poleGap:72,maxPx:2.4e6,glow:'255,238,205'};
const nightId=id=>NIGHT_IDS.has(id);
/* 트랙에 night(전달 후 legacy 의 nt)가 true/false 로 있으면 그 값, 없으면 NIGHT_IDS 기본값 */
const nightOf=T=>!!T&&(T.nt!=null?!!T.nt:T.night!=null?!!T.night:nightId(T.id));
const isNight=()=>{try{return nightOf(TK())}catch(e){return false}};
/* 코스 이름 옆에 붙일 표시 (T: 서킷 정보 CIRC[i] 또는 trk()) */
const nightTag=T=>nightOf(T)?'🌙':'';
function nightBuild(){
 const M=330,Z=Math.min(.7,Math.sqrt(NT.maxPx/((BB.w+M*2)*(BB.h+M*2)))),w=BB.w+M*2,h=BB.h+M*2,ox=BB.x-M,oy=BB.y-M,
  cv=document.createElement('canvas');cv.width=Math.ceil(w*Z);cv.height=Math.ceil(h*Z);
 const x=cv.getContext('2d');x.scale(Z,Z);x.translate(-ox,-oy);
 /* 조명 전용 캔버스(lc): 투광기 점·따뜻한 빛 번짐. 어둠(cv)은 #cv 에, 조명(lc)은 #cvL 에 그려서 어둠 아래에 깔리지 않게 한다 */
 const lc=document.createElement('canvas');lc.width=cv.width;lc.height=cv.height;const y2=lc.getContext('2d');y2.scale(Z,Z);y2.translate(-ox,-oy);
 x.fillStyle=NT.dark;x.fillRect(ox,oy,w,h);
 /* 구멍 뚫기: 중심에서 core 까지는 완전히, pool 까지 부드럽게 */
 const hole=(r0,r1,a)=>{const g=x.createRadialGradient(0,0,0,0,0,r1);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(r0/r1,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');return g},
  big=hole(NT.core,NT.pool,1),pit=hole(46,100,1),lamp=hole(8,46,.85),warm=(()=>{const g=x.createRadialGradient(0,0,0,0,0,NT.pool*.85);g.addColorStop(0,'rgba('+NT.glow+',.085)');g.addColorStop(1,'rgba('+NT.glow+',0)');return g})();
 const stamp=(g,p,r,c=x)=>{c.save();c.translate(p[0],p[1]);c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()};
 const PL=pitG(),PSD=PL.side,pitS=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-30/GS&&r<PL.z+30/GS};
 x.globalCompositeOperation='destination-out';
 const ds=NT.step/GS;
 for(let s=0;s<TL;s+=ds)stamp(big,pt(s,0),NT.pool);
 /* 피트 레인 · 차고 · 패독 */
 for(let s=PL.c-PH-60/GS;s<=PL.c+PH+60/GS;s+=ds)stamp(pit,pt(s,92*PSD),100);
 for(let s=PL.a;s<=PL.z;s+=ds)stamp(big,pitPt(s,pitLn(s,PL)),NT.pool*.7);
 /* 서비스 도로 · 울타리 안 가로등 */
 const V=typeof VN_C!=='undefined'?VN_C.vn:null;if(V&&V.lamps)for(const p of V.lamps)stamp(lamp,p,46);
 x.globalCompositeOperation='source-over';
 /* 따뜻한 빛 번짐 */
 for(let s=0;s<TL;s+=ds*2)stamp(warm,pt(s,0),NT.pool*.85,y2);
 /* 투광기 점 하나 (r: 번짐 반지름) */
 const head=(p,r,dot)=>{const g=y2.createRadialGradient(p[0],p[1],0,p[0],p[1],r);
  g.addColorStop(0,'rgba(255,250,236,.95)');g.addColorStop(.3,'rgba(255,236,196,.45)');g.addColorStop(1,'rgba(255,226,170,0)');
  y2.fillStyle=g;y2.fillRect(p[0]-r,p[1]-r,r*2,r*2);y2.fillStyle='#fffdf4';y2.beginPath();y2.arc(p[0],p[1],dot,0,7);y2.fill()};
 /* 투광기 줄: 트랙 양옆. 피트월 구간과 관중석 앞은 건너뛴다 (관중석은 아래에서 지붕 끝 조명으로 비춘다) */
 const gap=NT.poleGap/GS;
 for(let s=0;s<TL;s+=gap)for(const sd of[-1,1]){if(sd===PSD&&pitS(s))continue;
  const s2=s+(sd>0?gap/2:0);if(inStand(s2,sd,16))continue;head(pt(s2,sd*NT.poleOff),11,1.5)}
 /* 관중석: 실제 경기장처럼 지붕 끝(뒤쪽 가장자리)에 달린 조명 줄이 관중석과 트랙을 비춘다 */
 const SG=44/GS;
 for(const q of standList()){const sd=q.side,[o0,o1]=standOff(q),a=q.at-q.len/2,e=q.at+q.len/2;
  x.globalCompositeOperation='destination-out';
  for(let s=a;s<=e;s+=ds){const p=pt(s,sd*(o0+o1)/2),big2=pt(s,sd*(o0+o1)/2);stamp(pit,p,100)}
  x.globalCompositeOperation='source-over';
  for(let s=a;s<=e;s+=SG){if(pitS(s)&&sd===PSD)continue;head(pt(s,sd*(o1+4)),16,2.2)}}
 return{cv,lc,x:ox,y:oy,w,h,Z}}
function nightDraw(x,V){
 if(!R||!isNight())return;
 const cv=x.canvas,m=R.nm||(R.nm=nightBuild()),z=V.z;
 x.save();x.setTransform(1,0,0,1,0,0);
 const L=V.ox+m.x*z,T=V.oy+m.y*z,Rr=L+m.w*z,B=T+m.h*z,W=cv.width,H=cv.height;
 /* 조명 맵 밖은 그냥 어둡게 */
 x.fillStyle=NT.dark;
 if(T>0)x.fillRect(0,0,W,Math.min(H,T));
 if(B<H)x.fillRect(0,Math.max(0,B),W,H-Math.max(0,B));
 const y0=Math.max(0,T),y1=Math.min(H,B);
 if(y1>y0){if(L>0)x.fillRect(0,y0,Math.min(W,L),y1-y0);if(Rr<W)x.fillRect(Math.max(0,Rr),y0,W-Math.max(0,Rr),y1-y0)}
 /* 화면에 보이는 부분만 복사 */
 const sx=Math.max(0,-L/z),sy=Math.max(0,-T/z),ex=Math.min(m.w,(W-L)/z),ey=Math.min(m.h,(H-T)/z);
 if(ex>sx&&ey>sy){x.imageSmoothingEnabled=true;x.imageSmoothingQuality='low';
  x.drawImage(m.cv,sx*m.Z,sy*m.Z,(ex-sx)*m.Z,(ey-sy)*m.Z,L+sx*z,T+sy*z,(ex-sx)*z,(ey-sy)*z);
  /* 투광기·빛 번짐은 어둠 위(#cvL)에 */
  litDefer(x,xl=>{xl.setTransform(1,0,0,1,0,0);xl.imageSmoothingEnabled=true;xl.imageSmoothingQuality='low';xl.drawImage(m.lc,sx*m.Z,sy*m.Z,(ex-sx)*m.Z,(ey-sy)*m.Z,L+sx*z,T+sy*z,(ex-sx)*z,(ey-sy)*z)})}
 x.restore()}
function nightFree(Rn){if(Rn&&Rn.nm){cvFree(Rn.nm.cv);cvFree(Rn.nm.lc);Rn.nm=null}}
