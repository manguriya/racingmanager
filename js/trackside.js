/* ---------- 트랙 주변 소품 · 입체감 (trackside.js) · 그림 전용. mood.js 뒤에 로드.
   전 트랙(runoff.js cleanEdge): 제동 거리 표지판 · 대형 전광판 · 높은 캐치 펜스 · 높은 관중석.
   표지판 숫자(150·100·50)는 화면 연출용이며 실제 거리와 정확히 같지는 않다. */
/* 전광판 글자: 기본 트랙은 id 를 영문으로, 직접 만든 트랙은 이름을 쓴다 */
const tsName=()=>{const k=rsKey();return/^[a-z]+(-[a-z]+)*$/.test(k)&&k!=='te-preview'?k.replace(/-/g,' ').toUpperCase():String(TK().name||'').replace(/\s*\(.*$/,'')};
const tsFence=()=>cleanEdge()?1.8:1,tsStand=()=>cleanEdge()?1.7:1;
{const fence=s3Fence;s3Fence=function(sc,p,q,H){fence(sc,p,q,H>=11?H*tsFence():H)}}/* 피트월 펜스(9)는 크루를 가리지 않게 그대로 */
/* 제동 코너: 급하게 휘고, 앞 400px 이 거의 직선인 곳 */
function tsBrakes(){return cornerSegs(.6).filter(g=>{let bend=0;for(let d=40;d<=200;d+=10)if(Math.abs(ks((g.a-d+TL)%TL))>.25)bend++;return bend<3})}
function tsProps(E){if(!cleanEdge())return;const{sc,free,take}=E,PL=pitG(),
  onPit=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-60/GS&&r<PL.z+60/GS},
  road=(p,r)=>TR.some(q=>(q[0]-p[0])**2+(q[1]-p[1])**2<r*r),B=tsBrakes();
 /* 1) 제동 거리 표지판: 코너 바깥쪽, 연석 바로 뒤 */
 for(const g of B){const sd=-g.sg;[['150',180],['100',120],['50',60]].forEach(([t,d])=>{const s=(g.a-d+TL)%TL;if(onPit(s)&&sd===PL.side)return;
   /* 관중석 앞은 표지판이 지붕에 얹혀 보이므로 연석 쪽으로 당기고 낮춘다 */
   const std=standList().some(q=>q.side===sd&&Math.abs(((s-q.at+TL*1.5)%TL)-TL/2)<q.len/2+30),p=pt(s,sd*(std?47:58));if(road(p,std?43:48)||escHit(p[0],p[1],10))return;const[a,b]=p;
   sc.add(b+.2,x=>{const h=(std?12:30)*S3.tilt;x.fillStyle=shC(.3);x.beginPath();x.ellipse(a+5,b+3,9,3,.64,0,7);x.fill();
    x.fillStyle='#4a505a';x.fillRect(a-1,b-h,2,h);x.fillStyle='#f4f4ef';x.strokeStyle='#15171b';x.lineWidth=1.2;x.fillRect(a-10,b-h-12,20,13);x.strokeRect(a-10,b-h-12,20,13);
    x.fillStyle='#15171b';x.font='bold 9px sans-serif';x.textAlign='center';x.fillText(t,a,b-h-2)})})}
 /* 2) 대형 전광판: 제동 코너 바깥의 빈 땅 (최대 4개, 서로 떨어뜨림) */
 const done=[];
 for(const g of B){if(done.length>=4)break;const sd=-g.sg;let ok=null;
  for(let o=130;o<=290&&!ok;o+=20)for(const d of[20,-20,60,-60,100]){const s=(g.a+d+TL)%TL,p=pt(s,sd*o);
   if(!(onPit(s)&&sd===PL.side)&&!road(p,110)&&free(p[0],p[1],30,34)&&!done.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<400)){ok=p;break}}
  if(!ok)continue;done.push(ok);take(ok[0],ok[1],32);const[a,b]=ok,F=s3Frame(a,b,0),base=s3Quad(F,-28,-3,28,3);sc.shadow(base,34);
  sc.add(b+3,x=>{const k=S3.tilt,y0=b-30*k,H=26;x.fillStyle='#3b414d';for(const u of[-20,18])x.fillRect(a+u,y0,3,30*k);
   x.fillStyle='#14161c';x.fillRect(a-30,y0-H,60,H+2);
   const gr=x.createLinearGradient(a-27,y0-H,a+27,y0);gr.addColorStop(0,'#1d4f8f');gr.addColorStop(1,'#3aa6d8');x.fillStyle=gr;x.fillRect(a-27,y0-H+3,54,H-4);
   x.fillStyle='#f4f4ef';x.font='bold 10px sans-serif';x.textAlign='center';x.fillText(tsName(),a,y0-H+13,50);x.fillStyle='#e8453a';x.fillRect(a-27,y0-6,54,3)})}
 E.screens=done.length}
