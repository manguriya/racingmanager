/* Phase 2 ④⑤ 타이어 적정 온도 · 트랙 에볼루션 · 고무 자국 (상수는 EVO) */
const EVO={start:.15,laps:.7,grip:.025,wash:.02,temp:.003,tempMax:.06};
const tempPen=(t,tt)=>{const o=TIRE[t].opt;return o&&tt!=null?Math.min(EVO.tempMax,Math.max(0,o[0]-tt,tt-o[1])*EVO.temp):0};
const rubGrip=t=>TIRE[t].opt?1+EVO.grip*(R.rubL||0):1;
function rubStep(dt){if(R.rubL==null)R.rubL=R.rain>.15?0:EVO.start;
 if(R.rain>.15){R.rubL=Math.max(0,R.rubL-R.rain*EVO.wash*dt);return}
 let d=0;for(const c of R.cars)if(!c.dnf&&!c.fin)d+=c.v*dt;
 R.rubL=Math.min(1,R.rubL+d/TL/(R.cars.length*LAPS*EVO.laps))}
function rubInit(){const B=R.bg,Z=Math.min(2,Math.sqrt(8e6/(B.w*B.h))),cv=document.createElement('canvas');cv.width=B.w*Z;cv.height=B.h*Z;
 const x=cv.getContext('2d');x.setTransform(Z,0,0,Z,-B.x*Z,-B.y*Z);x.lineCap='round';
 const M=R.mk={cv,x,n:0,t:0,wash:0,key:''};
  /* 출발 때의 옅은 주행선은 바닥 이미지에 있다. 여기서는 '다 쌓였을 때의 주행선'을 따로 만들어 두고(흐린 선이라 절반 해상도),
    트랙 고무가 늘어난 만큼만 진하게 겹친다. 마블은 같은 비율로 조금씩 뿌린다 */
 const F=document.createElement('canvas');F.width=cv.width/2;F.height=cv.height/2;const f=F.getContext('2d');f.setTransform(Z/2,0,0,Z/2,-B.x*Z/2,-B.y*Z/2);raceLine(f);
 M.full=F;M.mbl=marbleList();M.mi=0;return M}
/* 쌓인 정도 0~1: 출발값(EVO.start)에서 100% 까지. 비에 씻겨 rubL 이 줄면 같이 줄어든다 */
const rubBuild=()=>Math.max(0,Math.min(1,((R.rubL??EVO.start)-EVO.start)/(1-EVO.start)));
function rubMarbles(){const M=R.mk,n=Math.floor(M.mbl.length*rubBuild());
 if(n<M.mi){M.mi=n;return}/* 씻긴 뒤에는 다시 쌓인다 (화면에서 지우는 것은 rubDraw 의 씻김 처리) */
 for(;M.mi<n;M.mi++){if(M.gone&&M.gone[M.mi])continue;const[px,py,w,h,al]=M.mbl[M.mi];M.x.fillStyle=`rgba(14,13,15,${al})`;M.x.fillRect(px,py,w,h);M.n++}}
function rubLine(a,b,al,w){const x=R.mk.x;x.strokeStyle=`rgba(22,17,15,${al})`;x.lineWidth=w;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();R.mk.n++}
function rubMarks(){const M=R.mk,dry=R.rain<=.15;
 for(const c of R.cars){if(c.dnf||c.inPit){c.rp=null;continue}
  const p=pt(c.d,c.off),q=c.rp;
  if(!q){c.rp=p;c.rv=c.v;continue}
  const len=Math.hypot(p[0]-q[0],p[1]-q[1]);if(len<=3)continue;
  if(dry&&R.cd<=0&&len<90*GS){
   /* 세기를 서서히 바꿔 끊김 없이 이어지게 한다 */
   const k=Math.min(1,Math.abs(ks(c.d))*1.6),brk=Math.max(0,Math.min(1,((c.rv??c.v)-c.v)/6)),go=R.t<5?1-R.t/5:0;
   const ea=1-Math.exp(-len/(70*GS));/* 이동 거리 기준으로 세기를 바꿔 프레임·배속과 무관하게 길게 번지듯 시작·끝남 */c.rb=(c.rb||0)+(brk-(c.rb||0))*ea*.5;c.rk=(c.rk||0)+(k-(c.rk||0))*ea*.6;c.rj=Math.max(-8,Math.min(8,(c.rj||0)*.92+(Math.random()-.5)*5));
   const al=.006+.01*c.rk+.035*c.rb+.06*go+(c.spin?.2:0)+(c.lkT>0?.3:0),nx=-Math.sin(p[2]),ny=Math.cos(p[2]),j=c.rj,j0=c.rj0??j,sw=c.spin?Math.sin(c.spin*2)*10:0;
   for(const o of[-4.5,4.5]){const a=[q[0]+nx*(o+j0),q[1]+ny*(o+j0)],b=[p[0]+nx*(o+j+sw),p[1]+ny*(o+j+sw)];
    rubLine(a,b,al*.6,6);rubLine(a,b,al,2)}
   c.rj0=j;
   if(Math.random()<.08*c.rk){const s=ks(c.d)>0?-1:1,m=pt(c.d+Math.random()*30/GS,RL(c.d,1)*.3+s*(12+Math.random()*Math.random()*24));M.x.fillStyle=`rgba(22,17,15,${.15+Math.random()*.3})`;M.x.beginPath();M.x.ellipse(m[0],m[1],.5+Math.random()*1.2,.4+Math.random()*.6,Math.random()*3,0,7);M.x.fill();M.n++}}
  c.rp=p;c.rv=c.v}}
function rubDraw(V){const M=R.mk||rubInit(),now=performance.now();rubMarks();rubMarbles();
 if(R.rain>.15&&R.t-M.wash>1){M.wash=R.t;const x=M.x;x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';x.fillStyle=`rgba(0,0,0,${.12*R.rain})`;x.fillRect(0,0,M.cv.width,M.cv.height);x.restore();M.n++}
 const cv=$('#cvR'),key=cv.width+','+cv.height+','+V.z+','+V.ox+','+V.oy,moved=key!==M.key;
 if(!moved&&now-M.t<250)return;M.t=now;M.key=key;rubInfo();
 const x=ctxR,B=R.bg;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(V.z,0,0,V.z,V.ox,V.oy);x.globalAlpha=rubBuild();x.drawImage(M.full,B.x,B.y,B.w,B.h);x.globalAlpha=.25+.3*(R.rubL||0);x.drawImage(M.cv,B.x,B.y,B.w,B.h);x.globalAlpha=1;wetDraw(x)}
function rubInfo(){let e=$('#rubi');if(!e){e=document.createElement('div');e.id='rubi';$('#cv').parentNode.appendChild(e)}
 {const f=evoForecast(),en=f&&f.length>1?' → '+Math.round(f[f.length-1][1])+'%':'';e.textContent='트랙 고무 '+Math.round((R.rubL||0)*100)+'%'+en+' (접지 +'+evoGrip(R.rubL||0).toFixed(1)+'%) · '+R.pl.map(c=>{const o=TIRE[c.tire].opt;return c.code+' '+(!o?TIRE[c.tire].n:R.tt<o[0]?'타이어 저온':R.tt>o[1]?'타이어 과열':'적정 온도')}).join(' · ')}}
