/* ---------- 런오프(안전지대) · 방호벽 위치 (2026-12-13) ----------
   코너마다 위험도(꺾임 + 진입 직선 길이)를 매겨 바깥쪽을 부채꼴로 넓힌다. roB(s,sd) = 그 지점의 펜스 거리.
   마셜(marshal.js)도 같은 값을 쓴다. 튜닝은 RO 값만. */
const RO={base:58,stBase:51,stExtra:14,escape:58,extra:92,max:150,n:480,key:null,b:null,c:null};
function roBuild(){
 const n=RO.n,u=TL/n,K=[...Array(n)].map((_,i)=>ks(i*u)),st=!!TK().st,base=st?RO.stBase:RO.base,
  want=[0,1].map(()=>Array(n).fill(base)),corners=[],sm=t=>t*t*(3-2*t),w=i=>((i%n)+n)%n;
 let i0=K.findIndex(k=>Math.abs(k)<.22);if(i0<0)i0=0;
 for(let j=0;j<n;){const k=K[w(i0+j)];if(Math.abs(k)<.22){j++;continue}
  const sg=Math.sign(k);let e=j,pk=0,ap=j;
  while(e<n&&Math.abs(K[w(i0+e)])>=.22&&Math.sign(K[w(i0+e)])==sg){const a=Math.abs(K[w(i0+e)]);if(a>pk){pk=a;ap=e}e++}
  let back=1;while(back<n&&Math.abs(K[w(i0+j-back)])<.22)back++;
  const sev=Math.max(0,Math.min(1,.55*(pk-.25)/.6+.6*Math.min(1,back*u/900)));
  const esc=st&&sev>.75,sd=sg>0?-1:1,side=sd<0?0:1,a=j-Math.round((60+160*sev)/u),p=Math.round(esc?j+(ap-j)*.25:ap+(e-ap)*.6),z=e+Math.round((100+180*sev)/u),top=base+(st?RO.stExtra*sev+(esc?RO.escape:0):RO.extra*sev);
  for(let q=a;q<=z;q++){const t=q<p?(q-a)/Math.max(1,p-a):(z-q)/Math.max(1,z-p),v=base+(top-base)*sm(Math.max(0,Math.min(1,t))),m=w(i0+q);want[side][m]=Math.max(want[side][m],v)}
  corners.push({a:(i0+a)*u,z:(i0+z)*u,sd,sev,pk,esc,type:st?'st':pk<.5?'asphalt':'gravel'});j=e}
 const stands=standList(),near=(x,y,r)=>TR.some(q=>(q[0]-x)**2+(q[1]-y)**2<r*r);
 const b=want.map((arr,side)=>{const sd=side?1:-1;
  const cap=arr.map((v,i)=>{const s=i*u;v=Math.min(v,RO.max);
   for(const q of stands)if(q.side===sd&&Math.abs(sWrap(s-q.at,TL))<q.len/2+20)v=Math.min(v,q.kind==='g'?104:57);
   let d=40;while(d<v){const nx=Math.min(v,d+5),p=pt(s,sd*nx);if(near(p[0],p[1],nx-3))break;d=nx}return d});
  /* 급격한 계단 없이: 기울기 제한 후 부드럽게 */
  for(let r=0;r<2;r++){for(let i=1;i<n*2;i++)cap[i%n]=Math.min(cap[i%n],cap[(i-1)%n]+u*.55);for(let i=n*2;i>0;i--)cap[(i-1)%n]=Math.min(cap[(i-1)%n],cap[i%n]+u*.55)}
  return cap.map((v,i)=>Math.min(v,(cap[w(i-2)]+cap[w(i-1)]+v+cap[w(i+1)]+cap[w(i+2)])/5))});
 RO.key=TR;RO.b=b;RO.c=corners}
function roB(s,sd){if(RO.key!==TR)roBuild();const n=RO.n,x=((s%TL)+TL)%TL/TL*n,i=Math.floor(x),a=RO.b[sd<0?0:1];return a[i%n]+(a[(i+1)%n]-a[i%n])*(x-i)}
/* 자갈 지대 여부: s 위치의 sd 쪽(-1/1)이 '자갈' 코너 구간 안인가 (rubber.js 자갈 자국·묻어나기가 사용) */
function roGravAt(s,sd){if(RO.key!==TR)roBuild();for(const c of RO.c){if(c.type!=='gravel'||c.sd!==sd)continue;if(Math.abs(sWrap(s-(c.a+c.z)/2,TL))<=(c.z-c.a)/2)return true}return false}
/* 노면 바깥 완충 구간 그리기 (render.js bake, 도로보다 먼저) */
function roGround(x,skip){
 roBuild();
 for(const c of RO.c){
  const band=(from,to,col)=>{let A=[],B=[];const flush=()=>{if(A.length>1){x.beginPath();A.concat(B.reverse()).forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fillStyle=col;x.fill()}A=[];B=[]};
   for(let s=c.a;s<=c.z;s+=6){const lim=roB(s,c.sd)-7,o=Math.min(to,lim);if(o<=from+1||skip(s,c.sd)){flush();continue}A.push(pt(s,c.sd*from));B.push(pt(s,c.sd*o))}flush()};
  if(c.type==='st'){band(38,200,'#6a6e74');
   /* 이스케이프 로드: 급제동 코너 바깥의 비상 통로 (노란 빗금) */
   if(c.esc)for(let s=c.a;s<=c.z;s+=16){const d=roB(s,c.sd)-10;if(d<72||skip(s,c.sd))continue;const p=pt(s,c.sd*48),q=pt(s+12,c.sd*d);x.strokeStyle='rgba(242,201,60,.75)';x.lineWidth=3;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke()}
   continue}
  if(c.type==='asphalt'){band(38,200,'#60646b');band(46,54,'#3f7fc4');band(56,62,'#c8463a')}
  else{band(38,200,'#d8c493');band(38,58,'#62666d');band(42,50,'#3f9a55')}
  /* 자갈 알갱이 · 써레 자국 */
  if(c.type==='gravel')for(let s=c.a;s<=c.z;s+=5)for(let o=64;o<roB(s,c.sd)-10;o+=7){if(skip(s,c.sd))continue;const p=pt(s+(o*7%11)-5,c.sd*(o+(s*3%5)));x.fillStyle=(o+s|0)%3?'#bda671':'#eadcb4';x.fillRect(p[0],p[1],1.6,1.6)}}}
