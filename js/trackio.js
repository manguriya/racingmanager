/* ---------- 트랙 가져오기 · 검증 · 내보내기 (Phase 0-B 2차 ③) ----------
   파일 형식은 data/tracks.json 과 같다.
     {"version":1,"tracks":[{id,name,km,laps,corners,dir,street,abrasion,climate:{air,sun,rain},author,points:[[x,y],…]}, …]}  (abrasion·climate 는 생략 가능)
   트랙 1개 객체나 트랙 배열만 있는 파일도 받는다.
   사용자 트랙은 localStorage 'pwm_custom_tracks' 에 저장하고, 시작할 때 기본 트랙(BASE_T) 뒤에 붙여 CIRC 를 만든다.
   기본 트랙은 고칠 수 없고(id·이름 충돌 불가), 세이브 파일에는 트랙 데이터가 들어가지 않는다(일정은 id 만 저장). */
const TRK_KEY='pwm_custom_tracks';
const TRK_LIM={km:[1,12],laps:[1,100],corners:[0,60],abrasion:[.5,1.6],sharp:[0,1],climate:{air:[0,45],sun:[0,1],rain:[0,1]},pts:[16,400],coord:1e5,file:50,custom:100,bytes:3e6,dist:[20,100]};
let CUSTOM=[];/* 사용자 트랙(파일 형식) */
const trkBase=t=>BASE_T.some(b=>b.id===t.id);/* 트랙 폴더에 있는 트랙 */
const trackFromLegacy=t=>{const p=[];for(let i=0;i<t.p.length;i+=2)p.push([t.p[i],t.p[i+1]]);return{id:t.id,name:t.n,km:t.km,laps:t.bl??Math.round(t.l/LAPX),corners:t.t,dir:t.dir,street:!!t.st,...(t.nt!=null?{night:!!t.nt}:{}),...(t.biome?{biome:t.biome}:{}),...(t.roStyle?{roStyle:t.roStyle}:{}),...(t.colors?{colors:t.colors}:{}),...(t.paint?{paint:t.paint}:{}),abrasion:t.ab??1,...(t.sh?{sharp:t.sh}:{}),climate:t.cl?{air:t.cl.a,sun:t.cl.s,rain:t.cl.r}:{air:22,sun:.5,rain:.2},author:t.author,...(t.bridges&&t.bridges.length?{bridges:t.bridges}:{}),...(typeof t.start==='number'?{start:t.start}:{}),...(Array.isArray(t.ca)?{cornerAt:t.ca}:{}),...(t.pit?{pit:t.pit}:{}),...(t.stands?{stands:t.stands}:{}),...(t.runoff?{runoff:t.runoff}:{}),...(t.venue?{venue:t.venue}:{}),...(t.features?{features:t.features}:{}),points:p}};
/* 같은 트랙인지(작성자 표기는 무시) */
const trkSame=(a,b)=>['id','name','km','laps','corners','dir','street'].every(k=>a[k]===b[k])&&(a.abrasion??1)===(b.abrasion??1)&&(a.sharp||0)===(b.sharp||0)&&(a.night??null)===(b.night??null)&&(a.biome||'')===(b.biome||'')&&(a.roStyle||'')===(b.roStyle||'')&&JSON.stringify(a.colors||null)===JSON.stringify(b.colors||null)&&JSON.stringify(a.paint||[])===JSON.stringify(b.paint||[])&&JSON.stringify(a.climate||null)===JSON.stringify(b.climate||null)&&JSON.stringify(a.bridges||[])===JSON.stringify(b.bridges||[])&&(a.start??null)===(b.start??null)&&JSON.stringify(a.cornerAt||null)===JSON.stringify(b.cornerAt||null)&&JSON.stringify(a.pit||null)===JSON.stringify(b.pit||null)&&JSON.stringify(a.stands??null)===JSON.stringify(b.stands??null)&&JSON.stringify(a.venue??null)===JSON.stringify(b.venue??null)&&JSON.stringify(a.features??null)===JSON.stringify(b.features??null)&&JSON.stringify(a.points)===JSON.stringify(b.points);

/* 트랙 1개를 검사하고 정규화한다 → {t(오류 없을 때만), pv(미리보기용 점), errors, warns} */
function trkNorm(r){
 const er=[],wr=[],L=TRK_LIM;
 if(!r||typeof r!=='object'||Array.isArray(r))return{t:null,pv:null,errors:['트랙 항목이 { … } 객체가 아니에요'],warns:[]};
 const t={};
 if(typeof r.id!=='string')er.push('id: 문자열이어야 해요 (영문 소문자·숫자·하이픈, 예: "my-circuit")');
 else if(!/^[a-z0-9][a-z0-9-]{1,39}$/.test(r.id))er.push('id: 영문 소문자·숫자·하이픈만, 2~40자예요 (예: "my-circuit")');
 else t.id=r.id;
 if(typeof r.name!=='string')er.push('name: 문자열이어야 해요');
 else{const n=r.name.trim().replace(/\s+/g,' ');
  if(!n||n.length>30)er.push('name: 1~30자여야 해요');
  else if(/[<>&"'`\u0000-\u001f]/.test(n))er.push('name: < > & " \' ` 문자는 쓸 수 없어요');
  else t.name=n}
 const num=(k,lo,hi,int)=>{const v=r[k];
  if(typeof v!=='number'||!isFinite(v)){er.push(`${k}: 숫자여야 해요`);return}
  if(int&&!Number.isInteger(v)){er.push(`${k}: 정수여야 해요 (지금 ${v})`);return}
  if(v<lo||v>hi){er.push(`${k}: ${lo}~${hi} 범위여야 해요 (지금 ${v})`);return}
  t[k]=int?v:Math.round(v*1000)/1000};
 num('km',...L.km);num('laps',...L.laps,true);num('corners',...L.corners,true);
 if(r.dir!==1&&r.dir!==-1)er.push('dir: 1(시계) 또는 -1(반시계)여야 해요');else t.dir=r.dir;
 if(r.street==null)t.street=false;else if(typeof r.street!=='boolean')er.push('street: true 또는 false여야 해요');else t.street=r.street;
 if(r.abrasion==null)t.abrasion=1;else num('abrasion',...L.abrasion);
 if(r.sharp==null)t.sharp=0;else num('sharp',...L.sharp);
 if(Array.isArray(r.paint)){const P=r.paint.filter(s=>Array.isArray(s)&&'wmf'.includes(s[0])&&s.length>=4&&s.length%2===0&&s.slice(1).every(Number.isFinite));if(P.length)t.paint=P}
 if(RO_STYLE[r.roStyle])t.roStyle=r.roStyle;
  if(r.colors&&typeof r.colors=='object'){const o={};for(const k of['b','k','c']){const a=r.colors[k];if(Array.isArray(a)&&a.length<=3&&(a.length||k=='c')&&a.every(v=>/^#[0-9a-f]{6}$/i.test(v)))o[k]=a}if(Object.keys(o).length)t.colors=o}
 if(typeof r.night==='boolean')t.night=r.night;
 if(r.biome){if(BIOME_MAP[r.biome]||bioParse(r.biome))t.biome=r.biome;else wr.push('biome: 알 수 없는 값이라 자동으로 처리해요')}
 if(r.climate==null)t.climate={air:22,sun:.5,rain:.2};
 else if(typeof r.climate!=='object'||Array.isArray(r.climate))er.push('climate: {air, sun, rain} 객체여야 해요');
 else{const c={},D={air:22,sun:.5,rain:.2};for(const [k,[lo,hi]] of Object.entries(L.climate)){const v=r.climate[k];if(v==null)c[k]=D[k];else if(typeof v!=='number'||!isFinite(v)||v<lo||v>hi)er.push(`climate.${k}: ${lo}~${hi} 범위의 숫자여야 해요 (지금 ${v})`);else c[k]=Math.round(v*100)/100}t.climate=c}
  if(r.author==null)t.author='custom';
 else if(typeof r.author!=='string'||!r.author.trim()||r.author.trim().length>24||/[<>&"'`\u0000-\u001f]/.test(r.author))er.push('author: 1~24자 문자열이어야 해요 (생략 가능)');
 else{let a=r.author.trim();if(a==='base'){wr.push("author: 'base'는 기본 트랙 전용이라 'custom'으로 바꿔 가져와요");a='custom'}t.author=a}
 /* 다리(입체교차) — 생략 가능. over/under 는 코스 점 순서 기준 0~1 비율 구간 */
 t.bridges=[];if(r.bridges!=null){const ok=a=>Array.isArray(a)&&a.length===2&&a.every(v=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=1)&&a[0]<a[1];if(!Array.isArray(r.bridges)||r.bridges.length>4||!r.bridges.every(b=>b&&typeof b==='object'&&ok(b.over)&&ok(b.under)))er.push('bridges: [{over:[시작,끝], under:[시작,끝]}] 형식이어야 해요 (0~1 사이 비율, 최대 4개)');else t.bridges=r.bridges.map(b=>({over:b.over.map(v=>Math.round(v*1000)/1000),under:b.under.map(v=>Math.round(v*1000)/1000)}))}
 /* 시작선 위치(start: 점 순서 비율 0~1 미만, 생략=자동) · 코너 위치(cornerAt: 같은 비율 배열, 생략=자동 감지) */
 if(r.start!=null){if(typeof r.start!=='number'||!isFinite(r.start)||r.start<0||r.start>=1)er.push('start: 0 이상 1 미만의 숫자여야 해요 (점 순서 비율, 생략하면 자동)');else t.start=Math.round(r.start*1e4)/1e4%1}
 if(r.cornerAt!=null){if(!Array.isArray(r.cornerAt)||r.cornerAt.length>L.corners[1]||!r.cornerAt.every(v=>typeof v==='number'&&isFinite(v)&&v>=0&&v<1))er.push(`cornerAt: 0 이상 1 미만 숫자 배열이어야 해요 (코너 위치, 최대 ${L.corners[1]}개)`);else t.cornerAt=[...new Set(r.cornerAt.map(v=>Math.round(v*1e4)/1e4%1))].sort((a,b)=>a-b)}
   /* 피트 위치(pit: {in, out, box, lin?, lout?}, 시작선 기준 게임 거리, 생략=기본). lin·lout = 속도 제한 구간 시작선·끝선 */
  if(r.pit!=null){const p=r.pit,K=['in','out','box'],obj=p&&typeof p==='object',none=obj&&K.every(k=>p[k]==null),
    ok=obj&&(p.side==null||p.side===1||p.side===-1)&&(none||(K.every(k=>typeof p[k]==='number'&&isFinite(p[k])&&Math.abs(p[k])<=5000)&&p.in<0&&p.out>0));
   if(!ok)er.push('pit: {in, out, box, side} 형식이어야 해요 (시작선 기준 거리, in<0<out, side 는 1=오른쪽·-1=왼쪽)');
   else if(!none||p.side===-1)t.pit={...(none?{}:{in:Math.round(p.in),out:Math.round(p.out),box:Math.round(p.box)}),...(p.side===-1?{side:-1}:{}),...(!none&&Number.isFinite(p.lin)?{lin:Math.round(p.lin)}:{}),...(!none&&Number.isFinite(p.lout)?{lout:Math.round(p.lout)}:{}),...(!none&&Array.isArray(p.path)&&p.path.length?{path:p.path.filter(q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])&&Math.abs(q[0])<=5000).slice(0,30).map(q=>[Math.round(q[0]),Math.round(Math.max(48,Math.min(220,q[1])))])}:{})}}
  /* 관중석 (생략=기본 1개, []=없음) */
  if(r.stands!=null){const ok=Array.isArray(r.stands)&&r.stands.length<=12&&r.stands.every(q=>q&&Number.isFinite(q.at)&&Math.abs(q.at)<=1e4&&Number.isFinite(q.len)&&q.len>=40&&q.len<=1e4&&(q.side===1||q.side===-1)&&(q.kind==null||q.kind==='g'||q.kind==='s')&&(q.rows==null||(Number.isFinite(q.rows)&&q.rows>=1&&q.rows<=14)));
    if(Array.isArray(r.runoff)){const z=r.runoff.filter(q=>q&&Array.isArray(q.pts)&&q.pts.length>1&&q.pts.every(v=>isFinite(v?.[0])&&isFinite(v?.[1]))).slice(0,40);if(z.length)t.runoff=z.map(q=>({side:q.side<0?-1:1,kind:q.kind==='a'?'a':'g',pts:q.pts.map(v=>[Math.round(v[0]),Math.round(v[1])])}))}
   if(!ok)er.push('stands: [{at, len, side, kind?, rows?}] 형식이어야 해요 (최대 12개, len 40 이상, side 1 또는 -1, kind 는 g(노면 관람) 또는 생략, rows 1~14)');else t.stands=r.stands.map(q=>({at:Math.round(q.at),len:Math.round(q.len),side:q.side,...(q.kind==='g'?{kind:'g'}:{}),...(q.rows!=null?{rows:Math.round(q.rows)}:{})}))}
  /* 전용 구간 (시케인·헤어핀, js/trackfeat.js) */
  if(r.features!=null){const N=v=>Number.isFinite(v)&&Math.abs(v)<=1e5,P=a=>Array.isArray(a)&&a.length&&a.length<=200&&a.every(p=>Array.isArray(p)&&N(p[0])&&N(p[1])),
   ok=Array.isArray(r.features)&&r.features.length<=20&&r.features.every(f=>f&&f.from>=0&&f.to<=1&&f.to>f.from&&(f.type==='hairpin'?P([f.center])&&N(f.radius):f.type==='chicane'&&P(f.nodes))&&
    (f.escape==null||(P(f.escape.drive)&&['from','straight','join','half'].every(k=>N(f.escape[k]))))&&(f.ground||[]).every(g=>g&&(g.p?P(g.p):P([g.off,g.along])&&(g.side===1||g.side===-1)))&&
    Object.values(f.walls||{}).every(P)&&(f.tyres||[]).every(t=>t&&N(t.side)&&N(t.from)&&N(t.to)&&t.rows>0&&t.rows<=6));
   if(!ok)er.push('features: 전용 구간(시케인·헤어핀) 형식이 올바르지 않아요');else t.features=JSON.parse(JSON.stringify(r.features))}
 /* 시설 배치 (venue: {v?, items?, fence?}, 좌표는 코스 점 좌표, 생략=자동) */
  if(r.venue!=null){const q=r.venue,N=v=>Number.isFinite(v)&&Math.abs(v)<=1e6,
    ok=q&&typeof q==='object'&&(q.v==null||(Number.isInteger(q.v)&&q.v>=0&&q.v<1000))&&(q.items==null||(Array.isArray(q.items)&&q.items.length<=80&&q.items.every(i=>i&&['hall','lot','plaza','heli'].includes(i.k)&&N(i.x)&&N(i.y)&&N(i.a))))&&(q.fence==null||(Array.isArray(q.fence)&&q.fence.length<=8&&q.fence.every(P=>Array.isArray(P)&&P.length>=3&&P.length<=600&&P.every(p=>Array.isArray(p)&&N(p[0])&&N(p[1])))));
   if(!ok||(q.roads!=null&&!(Array.isArray(q.roads)&&q.roads.length<=300&&q.roads.every(P=>Array.isArray(P)&&P.length>=2&&P.length<=300&&P.every(p=>Array.isArray(p)&&N(p[0])&&N(p[1]))))))er.push('venue: {v, items, fence, roads} 형식이 올바르지 않아요');else t.venue=JSON.parse(JSON.stringify(q))}
/* 코스 점 */
 let pv=null;const P=r.points;
 if(!Array.isArray(P))er.push('points: [[x,y], …] 배열이어야 해요');
 else if(P.length>L.pts[1]*2)er.push(`points: 점이 너무 많아요 (${P.length}개, 최대 ${L.pts[1]}개)`);
 else{let bad=-1;
  for(let i=0;i<P.length;i++){const q=P[i];if(!Array.isArray(q)||q.length!==2||!q.every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<=L.coord)){bad=i;break}}
  if(bad>=0)er.push(`points[${bad}]: [x, y] 숫자 쌍이어야 해요 (절댓값 ${L.coord} 이하)`);
  else{
   const Q=[];let dup=0;
   for(const q of P){const l=Q[Q.length-1];if(l&&l[0]===q[0]&&l[1]===q[1])dup++;else Q.push([q[0],q[1]])}
   while(Q.length>1&&Q[0][0]===Q[Q.length-1][0]&&Q[0][1]===Q[Q.length-1][1]){Q.pop();dup++}/* 끝점이 시작점과 같으면 한 번만 */
   if(dup)wr.push(`points: 연속으로 겹치는 점 ${dup}개를 지웠어요`);
   const n=Q.length;
   if(n<L.pts[0]||n>L.pts[1])er.push(`points: 점은 ${L.pts[0]}~${L.pts[1]}개여야 해요 (겹침 제거 후 ${n}개)`);
   else{
    pv=Q;
    const xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
    if(!(w>0&&h>0))er.push('points: 모든 점이 한 직선 위에 있어요');
    else{
     if(Math.max(w,h)/Math.min(w,h)>10)wr.push('points: 코스가 너무 길쭉해요 (가로세로 비율 10배 초과) — 지도가 작게 보일 수 있어요');
     const st=Q.map((q,i)=>Math.hypot(q[0]-Q[(i+1)%n][0],q[1]-Q[(i+1)%n][1])),med=[...st].sort((a,b)=>a-b)[n>>1];
     if(st[n-1]>med*4)wr.push(`points: 마지막 점과 첫 점 사이가 멀어요 (평균 간격의 ${(st[n-1]/med).toFixed(1)}배) — 자동으로 이어 붙여요`);
     /* 스스로 교차하는 곳 세기 (기본 트랙 중에도 있으므로 경고만) */
     const o=(a,b,c)=>(c[1]-a[1])*(b[0]-a[0])-(b[1]-a[1])*(c[0]-a[0]);let x=0;
     for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const a=Q[i],b=Q[i+1],c=Q[j],d=Q[(j+1)%n];if((o(a,c,d)>0)!==(o(b,c,d)>0)&&(o(a,b,c)>0)!==(o(a,b,d)>0))x++}
     if(x&&!t.bridges.length)wr.push(`points: 코스가 스스로 교차해요 (${x}곳) — 겹치는 구간에서 차량이 겹쳐 보일 수 있어요`);
     /* 점 순서로 본 진행 방향과 dir 비교 (화면 좌표: y가 아래로 갈수록 커짐 → 면적 양수 = 시계) */
     let A=0;for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n];A+=a[0]*b[1]-b[0]*a[1]}
     if(Math.abs(A)>1e-9&&t.dir!=null&&t.dir!==(A>0?1:-1)){t.dir=A>0?1:-1;wr.push(`dir: 점 순서는 ${A>0?'시계':'반시계'} 방향이라 dir을 ${t.dir}로 바꿔요`)}
     t.points=Q}}}}
 if(t.km&&t.laps){const d=t.km*t.laps;if(d<L.dist[0]||d>L.dist[1])wr.push(`레이스 거리가 ${d.toFixed(1)}km예요 (보통 ${L.dist[0]}~${L.dist[1]}km) — 경기 시간이 너무 짧거나 길 수 있어요`)}
 if(er.length)return{t:null,pv,errors:er,warns:wr,head:{id:t.id,name:t.name}};
 return{t:{id:t.id,name:t.name,km:t.km,laps:t.laps,corners:t.corners,dir:t.dir,street:t.street,...(t.night!=null?{night:t.night}:{}),...(t.paint?{paint:t.paint}:{}),...(t.biome?{biome:t.biome}:{}),...(t.roStyle?{roStyle:t.roStyle}:{}),...(t.colors?{colors:t.colors}:{}),abrasion:t.abrasion,...(t.sharp?{sharp:t.sharp}:{}),climate:t.climate,author:t.author,...(t.bridges.length?{bridges:t.bridges}:{}),...(t.start!=null?{start:t.start}:{}),...(t.cornerAt?{cornerAt:t.cornerAt}:{}),...(t.pit?{pit:t.pit}:{}),...(t.stands?{stands:t.stands}:{}),...(t.runoff?{runoff:t.runoff}:{}),...(t.venue?{venue:t.venue}:{}),...(t.features?{features:t.features}:{}),points:t.points},pv,errors:er,warns:wr,head:{id:t.id,name:t.name}}}

/* 실제로 코스를 만들어 본다. 게임이 쓰는 코스 상태(TR, TL …)는 그대로 되돌려 놓는다. */
function trkBuildCheck(t){
 const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR];let out;
 try{CIRC=[trackToLegacy(t)];buildTrack(0);
  const fin=TR.length>=100&&TR.every(p=>isFinite(p[0])&&isFinite(p[1]))&&isFinite(TL)&&TL>0&&KN.every(isFinite)&&XZONE.length>0&&XZONE.every(z=>isFinite(z.a)&&isFinite(z.b));
  out=fin?{ok:true,corners:CORN.length,drs:XZONE.length,wear:TW.w}:{ok:false,err:'코스를 계산하지 못했어요 — 점 배치를 확인해 주세요'}}
 catch(e){out={ok:false,err:'코스를 만드는 중 오류가 났어요: '+e.message}}
 finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR]=keep}
 return out}

/* 파일 내용 전체를 분석한다 → {fatal} 또는 {items}. 코스 계산이 무거워서 트랙 사이마다 화면에 숨 쉴 틈을 준다. */
async function trkAnalyze(text,onProg){
 if(text.length>TRK_LIM.bytes)return{fatal:'파일이 너무 커요 (3MB 이하만 가능해요)'};
 let o;try{o=JSON.parse(text)}catch(e){return{fatal:'올바른 JSON 파일이 아니에요 ('+e.message+')'}}
 let L,ver=null;
 if(Array.isArray(o))L=o;
 else if(o&&Array.isArray(o.tracks)){L=o.tracks;ver=o.version}
 else if(o&&typeof o==='object'&&Array.isArray(o.points))L=[o];
 else if(o&&o.game&&o.game.teams)return{fatal:'이건 게임 저장 파일이에요. 트랙 파일이 아니에요. (세이브 불러오기는 슬롯 화면의 JSON 불러오기를 쓰세요)'};
 else return{fatal:'트랙 목록을 찾지 못했어요. {"version":1,"tracks":[…]} 형태이거나 트랙 배열이어야 해요'};
 if(ver!=null&&(typeof ver!=='number'||ver<1))return{fatal:'version 값이 올바르지 않아요'};
 if(ver>TRACK_SCHEMA)return{fatal:`더 새로운 형식(version ${ver})의 파일이에요. 이 게임은 version ${TRACK_SCHEMA}까지 읽어요`};
 if(!L.length)return{fatal:'트랙이 하나도 없어요'};
 if(L.length>TRK_LIM.file)return{fatal:`한 번에 ${TRK_LIM.file}개까지만 가져올 수 있어요 (이 파일은 ${L.length}개)`};
 const baseBy=new Map(BASE_T.map(t=>[t.id,trackFromLegacy(t)])),custBy=new Map(CUSTOM.map(t=>[t.id,t])),
  names=new Map(CIRC.map(t=>[t.n.toLowerCase(),t.id])),seen=new Map(),items=[];
 for(let i=0;i<L.length;i++){
  if(onProg)onProg(i,L.length);
  await new Promise(r=>setTimeout(r,0));
  const x=trkNorm(L[i]),it={i,t:x.t,pv:x.pv,head:x.head||{},errors:x.errors.slice(),warns:x.warns.slice(),status:'new',build:null};
  if(it.t){const t=it.t;
   if(seen.has(t.id))it.errors.push(`id: 이 파일 안의 ${seen.get(t.id)+1}번째 트랙과 id가 같아요`);else seen.set(t.id,i);
   const nl=t.name.toLowerCase(),own=names.get(nl);
   if(own&&own!==t.id)it.errors.push(`name: 다른 트랙(${own})과 이름이 같아요 — 이름이 같으면 목록에서 구분이 안 돼요`);
   const b=baseBy.get(t.id),c=custBy.get(t.id);
   if(b){if(trkSame(t,b)&&!it.errors.length){it.status='same';it.warns=[];it.note='기본 트랙과 같은 트랙이에요 — 건너뛰어요'}else it.errors.push('id: 기본 트랙의 id와 겹쳐요 — 다른 id로 바꿔 주세요')}
   else if(c){if(trkSame(t,c)&&!it.errors.length){it.status='same';it.note='이미 가져온 트랙과 같아요 — 건너뛰어요'}
    else it.status='replace'}
   if(!it.errors.length&&it.status!=='same'){const bc=trkBuildCheck(t);if(bc.ok)it.build=bc;else it.errors.push(bc.err)}
   if(!it.errors.length)names.set(nl,t.id)}
  if(it.errors.length){it.status='error';it.t=null}
  items.push(it)}
 return{items}}

/* 저장·반영 */
const trkRebuild=()=>{CIRC=BASE_T.concat(CUSTOM.map(trackToLegacy))};
function trkSaveCustom(list){localStorage.setItem(TRK_KEY,JSON.stringify({version:TRACK_SCHEMA,tracks:list}))}
function trkApply(tracks){/* 검사를 통과한 트랙들을 저장 → {add,rep}. 실패하면 아무것도 바꾸지 않고 예외 */
 const next=CUSTOM.slice();let add=0,rep=0;
 for(const t of tracks){const k=next.findIndex(x=>x.id===t.id);if(k>=0){next[k]=t;rep++}else{next.push(t);add++}}
 if(next.length>TRK_LIM.custom)throw new Error(`사용자 트랙은 최대 ${TRK_LIM.custom}개까지 둘 수 있어요`);
 try{trkSaveCustom(next)}catch(e){throw new Error('브라우저 저장소에 쓰지 못했어요. 저장 공간을 확인해 주세요')}
 CUSTOM=next;trkRebuild();return{add,rep}}
function trkRemove(id){const next=CUSTOM.filter(t=>t.id!==id);
 try{trkSaveCustom(next)}catch(e){throw new Error('브라우저 저장소에 쓰지 못했어요')}
 CUSTOM=next;trkRebuild()}
function trkLoadCustom(){/* 시작할 때 한 번. 깨진 항목은 건너뛰고(저장소는 건드리지 않음) 나머지만 쓴다 */
 let raw=null;try{raw=localStorage.getItem(TRK_KEY)}catch(e){return}
 if(!raw)return;
 let o;try{o=JSON.parse(raw)}catch(e){console.warn('사용자 트랙 저장본이 깨져 있어 무시합니다');return}
 const ids=new Set(BASE_T.map(t=>t.id)),names=new Set(BASE_T.map(t=>t.n.toLowerCase())),ok=[];
 for(const r of(o&&Array.isArray(o.tracks)?o.tracks:[])){const x=trkNorm(r);
  if(!x.t||ids.has(x.t.id)||names.has(x.t.name.toLowerCase())){console.warn('사용자 트랙 건너뜀:',r&&r.id,x.errors.join(' / '));continue}
  ids.add(x.t.id);names.add(x.t.name.toLowerCase());ok.push(x.t)}
 CUSTOM=ok.slice(0,TRK_LIM.custom);trkRebuild();console.info('사용자 트랙 '+CUSTOM.length+'개 로드')}

/* 내보내기 */
function trkPack(list){return'{"app":"RACING-MANAGER","kind":"tracks","version":'+TRACK_SCHEMA+',"exportedAt":"'+new Date().toISOString()+'","tracks":[\n'+list.map(t=>JSON.stringify(t)).join(',\n')+'\n]}\n'}
function trkDownload(file,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=file;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
function trkExport(scope,id){let list,file;
 if(scope==='one'){const t=CIRC.find(x=>x.id===id);if(!t)return;list=[trackFromLegacy(t)];file=`racingmanager_track_${t.id}.json`}
 else if(scope==='custom'){list=CUSTOM.slice();file=`racingmanager_tracks_custom_${list.length}.json`}
 else{list=CIRC.map(trackFromLegacy);file=`racingmanager_tracks_all_${list.length}.json`}
 if(!list.length){alert('내보낼 트랙이 없어요.');return}
 trkDownload(file,trkPack(list))}
/* 작성 예시 (그대로 가져와도 통과한다) */
function trkSampleTrack(){const pts=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;pts.push([Math.round(500+430*Math.cos(a)*(1+.1*Math.cos(2*a))),Math.round(500+250*Math.sin(a)+40*Math.sin(3*a))])}
 return{id:'sample-oval',name:'예시 타원 서킷',km:4.2,laps:10,corners:6,dir:1,street:false,abrasion:1,climate:{air:22,sun:.5,rain:.2},author:'me',points:pts}}
const trkSample=()=>trkDownload('racingmanager_track_sample.json',trkPack([trkSampleTrack()]));
