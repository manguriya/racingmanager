/* 서킷별 분위기 (mood.js) · 그림 전용. landmarks.js 뒤에 로드.
   [연석색, 포장 덧색, 탈출 도색 2색, 펜스 윗줄·광고판색, 전체 빛] (빈 값 = 기본) · 실제를 참고한 근사 */
const R_='#d8382b',W_='#f1efea',MOOD={};
for(const q of `monza|r w g|40,30,20,.10|2f9a58 d8382b|2f9a58|255,190,90,.07
silverstone|r w b|20,30,45,.12|1f4fa8 d8382b|1f4fa8|120,140,170,.10
suzuka|r w|30,30,35,.14|2f9a58 1f4fa8|d8382b|255,190,205,.06
spa-francorchamps|r y|10,20,30,.20|f2c230 d8382b|222831|80,100,130,.14
red-bull-ring|r w|20,20,25,.12|1c2a5e d8382b|1c2a5e|150,180,230,.06
yas-marina|b w|15,20,40,.18|12a5c4 6a3fb0|12a5c4|255,140,90,.11
bahrain|r w|90,60,30,.13|2f9a58 d8382b|b02a37|255,170,70,.11
lusail|m w|60,40,30,.12|8e2248 e9e7e2|8e2248|
shanghai|r w|40,45,55,.10|d8382b f2c230|c0272d|170,175,185,.09
interlagos|r w g|70,55,35,.11|2f9a58 f2c230|f2c230|255,205,120,.07
mexico-city|r w g|55,40,35,.12|c2185b 2f9a58|c2185b|255,180,110,.08
montreal|r w|45,35,25,.12|d8382b f1efea|d8382b|
zandvoort|r w o|95,75,45,.14|f57c1f 1f4fa8|f57c1f|200,215,230,.07
hungaroring|r w g|75,55,30,.12|2f9a58 d8382b|2f9a58|255,200,100,.09
imola|r w g|45,35,30,.11|2f9a58 d8382b|1f6f46|255,195,120,.07
barcelona-catalunya|r y|60,40,30,.11|d8382b f2c230|d8382b|255,210,130,.07
albert-park|r w y|30,35,40,.09|1f9bd1 2f9a58|1f9bd1|
monaco|r w|20,15,15,.20||c8102e|255,220,170,.06
baku|r w|70,50,30,.13||0092bc|255,195,130,.08
singapore|r w|0,0,0,.14||e4002b|
jeddah|g w|30,30,40,.14||0a7d4f|
las-vegas|r w|0,0,0,.18||d9308f|
miami|t w|30,35,45,.08|17b8b0 f26b8a|17b8b0|255,160,150,.07
madrid|r y|60,45,35,.11|d8382b f2c230|d8382b|255,210,140,.07
detroit|r w|55,45,40,.16||1b4f9c|150,160,175,.09`.split('\n')){const[id,k,a,p,f,l]=q.split('|'),C={r:R_,w:W_,g:'#2f9a58',b:'#1f4fa8',y:'#f2c230',o:'#f57c1f',m:'#8e2248',t:'#17b8b0'};
 MOOD[id]={w:id==='monza'?[13,6]:[7,7],/* 탈출 도색 띠 폭 (몬자는 초록을 넓게) */a,p:p?p.split(' ').map(c=>'#'+c):null,f:'#'+f,l};KB.col[id]=k.split(' ').map(c=>C[c])}
const moodNow=()=>MOOD[rsKey()];
/* 펜스: 윗줄에 서킷 색, 몇 칸마다 광고판 */
{const fence=s3Fence;s3Fence=function(sc,p,q,H){fence(sc,p,q,H);const M=moodNow();if(!M)return;const h=H*S3.tilt,n=Math.abs(Math.floor((p[0]+p[1])/37));
 sc.add((p[1]+q[1])/2+.1,x=>{if(n%4===0)s3Poly(x,[[p[0],p[1]-h*.15],[q[0],q[1]-h*.15],[q[0],q[1]-h*.6],[p[0],p[1]-h*.6]],n%8?M.f:'#f4f4ef');x.strokeStyle=M.f;x.lineWidth=1.8;x.beginPath();x.moveTo(p[0],p[1]-h);x.lineTo(q[0],q[1]-h);x.stroke()})}}
/* 포장 덧색 · 코너 탈출 도색 · 전체 빛 */
{const props=biomeProps;biomeProps=function(B,E){props(B,E);const M=moodNow();if(!M)return;const{sc}=E;
 sc.add(-9e8,x=>{x.save();x.lineJoin='round';x.strokeStyle='rgba('+M.a+')';x.lineWidth=68;x.beginPath();for(let s=0;s<=TL;s+=12){const p=pt(s%TL,0);s?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.stroke();x.restore()});
 /* 코너 탈출 도색: 짧게 끊긴 조각 대신 이어진 띠로, 양 끝은 서서히 좁힌다 (runoff.js roCover) */
 if(M.p){const N=Math.ceil(TL/6),u=TL/N,PL=pitG(),onPit=s=>{const r=((s+TL/2)%TL+TL)%TL-TL/2;return r>PL.a-30/GS&&r<PL.z+30/GS};
  for(const sd of[-1,1]){const spans=[];let a=-1;
   for(let i=0;i<=N;i++){const s=i*u,on=i<N&&Math.abs(ks(s))>.22&&roB(s,sd)>66&&!(sd===PL.side&&onPit(s))&&!roEscAt(s,sd);if(on&&a<0)a=s;if(!on&&a>=0){if((s-a)*GS>=40)spans.push([a,s-u]);a=-1}}
   const cv=roCover(spans,N,u);if(!cv)continue;const z=Math.max(0,cv.on.indexOf(0));
   M.p.forEach((c,j)=>{let A=[],B=[];const flush=()=>{if(A.length>1){const Q=A.concat(B.reverse());sc.add(-8e8,x=>s3Poly(x,Q,c))}A=[];B=[]};
    for(let n=0;n<=N;n++){const i=(z+n)%N,s=(z+n)*u;if(!cv.on[i]||roB(s,sd)<=60||roEscAt(s,sd)||(sd===PL.side&&onPit(s))){flush();continue}const k=cv.k[i];const o=49+(j?M.w[0]:0)*k;A.push(pt(s,sd*o));B.push(pt(s,sd*(o+M.w[j]*k)))}
    flush()})}}
 if(M.l)sc.add(9e8,x=>{x.fillStyle='rgba('+M.l+')';x.fillRect(BB.x-900,BB.y-800,BB.w+1800,BB.h+1600)})}}
