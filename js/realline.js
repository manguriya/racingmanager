/* 코너 규칙으로 만드는 레코드라인.
   아웃-인-아웃, 긴 직선 앞·헤어핀은 늦은 정점, 긴 코너는 더블 에이펙스, 이어지는 코너(S·시케인)는 바깥으로 벌리지 않고 곧게 잇는다.
   값은 중심선에서의 거리(+ = 진행 방향 오른쪽). 상수는 직접 그린 인제 라인에 맞춰 찾은 값 */
const REALK={apex:.8,late:.149,hair:.112,le:40,lx:72,leT:21,wA:.9,wE:.087,link:.67,out:.5,merge:93,sm:60};
function cornerLine(n,ds,H,C,N,W,K=REALK){
 const ix=i=>((i%n)+n)%n,wr=a=>Math.atan2(Math.sin(a),Math.cos(a)),d=[];
 for(let i=0;i<n;i++)d.push(wr(H[ix(i+1)]-H[ix(i-1)])/2);
 const on=d.map((_,i)=>{let v=0;for(let j=-2;j<=2;j++)v+=d[ix(i+j)];v/=5;return Math.abs(v)/ds/.022>.15?Math.sign(v):0});
 /* 코너 목록: 같은 방향이 가까이 이어지면 하나로 */
 let s0=on.indexOf(0);if(s0<0)s0=0;const S=[];
 for(let k=0;k<n;k++){const i=s0+k,g=on[ix(i)];if(!g)continue;const p=S[S.length-1];
  if(p&&p.g===g&&(i-p.b)*ds<K.merge)p.b=i;else S.push({a:i,b:i,g})}
 const L=S.filter(c=>{let t=0;for(let i=c.a;i<=c.b;i++)t+=d[ix(i)];c.t=Math.abs(t);return c.t>.25});
 const A=[];/* [점, 목표, 세기] */
 L.forEach((c,k)=>{const nx=L[(k+1)%L.length],pv=L[(k-1+L.length)%L.length],after=(((nx.a-c.b)%n+n)%n)*ds,before=(((c.a-pv.b)%n+n)%n)*ds;
  const at=f=>{let s=0;for(let i=c.a;i<=c.b;i++){s+=Math.abs(d[ix(i)]);if(s>=c.t*f)return i}return c.b};
  const late=.5+K.late*Math.min(1,after/300)+(c.t>2.2?K.hair:0);
  if(c.t>2.2&&(c.b-c.a)*ds>280){A.push([at(.22),c.g*W*K.apex,K.wA],[at(.78),c.g*W*K.apex,K.wA])}else A.push([at(late),c.g*W*K.apex,K.wA]);
  const le=K.le+K.leT*c.t,lx=K.lx+K.leT*c.t;
  /* 앞뒤가 비어 있을 때만 바깥으로: 이어지는 코너는 건너뛴다 */
  if(before>(le+lx)*K.link)A.push([c.a-Math.round(le/ds),-c.g*W*K.out,K.wE]);
  if(after>(le+lx)*K.link)A.push([c.b+Math.round(lx/ds),-c.g*W*K.out,K.wE])});
 const w=new Float64Array(n),t=new Float64Array(n);
 for(const[i,v,q]of A)for(let j=-2;j<=2;j++){const p=ix(i+j),u=q*(1-Math.abs(j)/3);if(u>w[p]){w[p]=u;t[p]=v}}
 const o=new Float64Array(n),X=C.map(p=>p[0]),Y=C.map(p=>p[1]),put=(i,v)=>{o[i]=Math.max(-W,Math.min(W,v));X[i]=C[i][0]+N[i][0]*o[i];Y[i]=C[i][1]+N[i][1]*o[i]};
 for(const[h,its]of[[24,300],[12,300],[6,300],[3,200],[1,60]])for(let it=0;it<its;it++)for(let i=0;i<n;i++){
  const a=ix(i-2*h),b=ix(i-h),c=ix(i+h),e=ix(i+2*h),q=((4*(X[b]+X[c])-X[a]-X[e])/6-C[i][0])*N[i][0]+((4*(Y[b]+Y[c])-Y[a]-Y[e])/6-C[i][1])*N[i][1];
  let v=o[i]+1.5*(q-o[i]);if(w[i])v+=w[i]*(t[i]-v);put(i,v)}
 for(let p=0;p<K.sm;p++){const q=o.slice();for(let i=0;i<n;i++)o[i]=(q[ix(i-1)]+2*q[i]+q[ix(i+1)])/4}
 return o}
