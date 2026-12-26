/* ---------- 배경 · 노면 질감 ----------
   잔디 얼룩·풀결과 아스팔트 입자를 작은 타일로 한 번 만들고, 배경을 구울 때(render.js bakeG)만 덧칠 → 경기 중 추가 비용 없음.
   난수는 고정 시드(게임 난수 미사용) */
const DTL={n:256,unit:1.6,t:{}};
function dtlTile(kind){if(DTL.t[kind])return DTL.t[kind];
 const n=DTL.n,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');let s=kind=='grass'?7919:104729;const rn=()=>(s=s*16807%2147483647)/2147483647;
 /* 타일 경계가 보이지 않게 가장자리를 넘는 무늬는 반대편에도 그린다 */
 const wrap=(a,b,r,fn)=>{for(const u of[-n,0,n])for(const v of[-n,0,n])if(a+u>-r&&a+u<n+r&&b+v>-r&&b+v<n+r)fn(a+u,b+v)};
 const blob=(r,rgb,al)=>wrap(rn()*n,rn()*n,r,(a,b)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,`rgba(${rgb},${al})`);g.addColorStop(1,`rgba(${rgb},0)`);x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)});
 if(kind=='grass'){
  for(let i=0;i<70;i++)blob(14+rn()*30,i%2?'18,48,8':'214,232,130',i%2?.13:.1);
  for(let i=0;i<2600;i++){const a=rn()*n,b=rn()*n,h=1.4+rn()*2.4,dx=rn()*1.4-.4;wrap(a,b,5,(u,v)=>{x.strokeStyle=i%3?'rgba(14,40,8,.22)':'rgba(226,244,150,.2)';x.lineWidth=.9;x.beginPath();x.moveTo(u,v);x.lineTo(u+dx,v-h);x.stroke()})}
 }else{
  for(let i=0;i<26;i++)blob(18+rn()*34,i%2?'0,0,0':'255,255,255',i%2?.09:.045);
  for(let i=0;i<4200;i++){const a=Math.floor(rn()*n),b=Math.floor(rn()*n),r=rn();x.fillStyle=r<.55?'rgba(0,0,0,.15)':r<.93?'rgba(255,255,255,.07)':'rgba(206,188,160,.14)';x.fillRect(a,b,1,1)}
 }
 return DTL.t[kind]=c}
function dtlPat(x,kind){const p=x.createPattern(dtlTile(kind),'repeat');if(p.setTransform)p.setTransform(new DOMMatrix().scale(DTL.unit));return p}
/* 지형 전체: 잔디 결 + 햇빛 방향 명암(왼쪽 위 밝게 → 오른쪽 아래 어둡게) */
function groundDetail(x,X,Y,W,H){x.save();x.fillStyle=dtlPat(x,'grass');x.fillRect(X,Y,W,H);
 const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,`rgba(255,244,200,${(.11*SUN.k).toFixed(3)})`);g.addColorStop(.5,'rgba(255,244,200,0)');g.addColorStop(1,'rgba(6,16,30,0)');/* 바깥 층과 밝기를 맞춤 */x.fillStyle=g;x.fillRect(X,Y,W,H);x.restore()}
