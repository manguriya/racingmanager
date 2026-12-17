/* ---------- UI-8 시작 화면 · 새 게임(세부 설정) · 불러오기 · 룰 적용 (home.js) ----------
   시작 화면(home) → 이어하기 / 새로운 게임(newGameView) / 불러오기(loadView) / 트랙 편집기(openEditor).
   새 게임에서 고른 시즌·룰 설정은 세이브(G.rules)에 함께 저장되고, rulesApply() 가 RULES·ENGLIM·SPC·PRT·WXC 값에 반영한다.
   기본값은 예전과 똑같이 동작하는 값이라 설정을 건드리지 않으면 밸런스는 그대로다. */

/* ================= 룰 ================= */
const RB=JSON.parse(JSON.stringify(RULES)),PB=PRT.hz,WB={wet0:WXC.wet0,wetUp:WXC.wetUp};
const RDEF={pit:RB.pit.min,cmp:RB.cmp.min,pen:1,cutf:RB.cut.free,eng:ENGLIM.n,engPen:ENGLIM.pen,fail:1,spCut:SPC.cut,debt:3,rain:1};
function rulesApply(){const r=Object.assign({},RDEF,(typeof G!=='undefined'&&G&&G.rules)||{});
 RULES.pit.min=r.pit;RULES.cmp.min=r.cmp;RULES.cut.free=r.cutf;
 for(const k in RB)for(const p of['s','s2'])if(RB[k][p]!=null)RULES[k][p]=Math.round(RB[k][p]*r.pen);
 ENGLIM.n=r.eng;ENGLIM.pen=r.engPen;SPC.cut=r.spCut;PRT.hz=PB*r.fail;
 WXC.wet0=WB.wet0*r.rain;WXC.wetUp=WB.wetUp*r.rain}
{const en=ensure;ensure=function(){const v=en.apply(this,arguments);try{rulesApply()}catch(e){}return v}}

/* 일정: 시가지 제외 / 시가지 위주 */
function ruleCal(mode){const sh=a=>a.map(t=>[Math.random(),t]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),st=CIRC.filter(t=>t.st),ps=CIRC.filter(t=>!t.st);
 let pick;if(mode=='nost')pick=sh(ps);else if(mode=='st')pick=sh([...sh(st).slice(0,Math.ceil(RACES/2)),...sh(ps)].slice(0,RACES));else pick=sh(CIRC);
 return pick.slice(0,RACES).map(t=>t.id)}
{const ns=nextSeason;nextSeason=function(){const old=(G.cal||[]).slice();ns.apply(this,arguments);const r=G.rules||{};let ch=false;
 if(r.fixed&&old.length){G.cal=old;ch=true}else if(r.circ&&r.circ!='any'){G.cal=ruleCal(r.circ);ch=true}
 if(ch){save();pre()}}}

/* ================= 새 게임 설정(SU) 확장 · 새 게임 생성 후처리 ================= */
Object.assign(SU,{dOff:0,carOff:0,circ:'any',fixed:false,rules:{...RDEF}});
const _newGame0=newGame;
{const _ng=newGame;newGame=function(name,color,o={}){_ng.call(this,name,color,o);
 const r={...RDEF,...(o.rules||{})};r.circ=o.circ||'any';r.fixed=!!o.fixed;G.rules=r;
 const m=ME(),off=o.dOff||0,co=o.carOff||0;
 if(off)m.drivers.forEach(d=>['pace','tm','brk','cor','ovt','def','wet','st','con','cmp','ene'].forEach(k=>{if(typeof d[k]=='number')d[k]=clampN(d[k]+off,25,95)}));
 if(co){m.car=clampN(m.car+co,20,95);m.crew=clampN(m.crew+co,20,95)}
 if(r.circ!='any')G.cal=ruleCal(r.circ);
 rulesApply();save();hub()}}

/* ================= 최근 게임 ================= */
const HOME={last:'home'};
const markLast=i=>{try{localStorage.setItem('pwm_last',JSON.stringify({slot:i,t:Date.now()}))}catch(e){}};
{const sv=save;save=function(){sv.apply(this,arguments);if(CUR>=1&&CUR<=3)markLast(CUR)}}
{const ls=loadSlot;loadSlot=function(i){ls.apply(this,arguments);if(CUR==i&&G&&G.teams)markLast(i)}}
function lastSlot(){let p=null;try{p=JSON.parse(localStorage.getItem('pwm_last'))}catch(e){}
 const ok=i=>{const v=slotInfo(i);return v&&!v.new?v:null};
 if(p&&ok(p.slot))return{slot:p.slot,...ok(p.slot)};
 let best=null;[1,2,3].forEach(i=>{const v=ok(i);if(v){const sc=v.s*1000+v.r;if(!best||sc>best.sc)best={slot:i,sc,...v}}});return best}
/* 트랙 편집기는 게임 데이터(G)가 있어야 열린다 → 게임이 없으면 저장되지 않는 임시 슬롯(99)으로 연다 */
function cleanSandbox(){try{localStorage.removeItem(slotKey(99))}catch(e){}if(CUR==99){CUR=1;G=null;R=null}}
function openEditor(){const ls=lastSlot();
 if(ls){loadSlot(ls.slot)}else{CUR=99;_newGame0('임시 팀','#2f58b8',{races:10});HOME.sandbox=1}
 viewAtlas()}

/* ================= 로고 ================= */
function logoSVG(){return`<svg class="hm-logo" viewBox="0 0 720 230" role="img" aria-label="RACING MANAGER">
<defs>
 <linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd166"/><stop offset=".55" stop-color="#ff8a3a"/><stop offset="1" stop-color="#e5402d"/></linearGradient>
 <linearGradient id="lgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#aebbdb"/></linearGradient>
 <pattern id="lgC" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#10151f"/><rect width="10" height="10" fill="#fff"/><rect x="10" y="10" width="10" height="10" fill="#fff"/></pattern>
 <clipPath id="lgK"><rect x="10" y="26" width="168" height="168" rx="34"/></clipPath>
 <filter id="lgG" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
</defs>
<g>
 <rect x="10" y="26" width="168" height="168" rx="34" fill="url(#lgA)"/>
 <g clip-path="url(#lgK)"><rect x="10" y="158" width="168" height="40" fill="url(#lgC)" opacity=".92"/><path d="M10 26h168v60C140 70 90 62 10 94Z" fill="#fff" opacity=".12"/></g>
 <g transform="translate(10,26)" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M44 122C30 122 26 104 38 95L64 72C73 65 69 52 58 52L46 52C35 52 31 38 40 32L112 32C130 32 139 46 132 59L116 87C109 99 118 112 130 112L138 112C150 112 151 128 138 128Z" stroke="#10151f" stroke-width="15" opacity=".35"/>
  <path d="M44 122C30 122 26 104 38 95L64 72C73 65 69 52 58 52L46 52C35 52 31 38 40 32L112 32C130 32 139 46 132 59L116 87C109 99 118 112 130 112L138 112C150 112 151 128 138 128Z" stroke="#fff" stroke-width="11"/>
  <path d="M44 122C30 122 26 104 38 95L64 72C73 65 69 52 58 52L46 52C35 52 31 38 40 32L112 32C130 32 139 46 132 59L116 87C109 99 118 112 130 112L138 112C150 112 151 128 138 128Z" stroke="#2b3552" stroke-width="4" stroke-dasharray="1 9"/>
  <path d="M96 24v16" stroke="#e5402d" stroke-width="5"/>
 </g>
</g>
<g transform="translate(226,30)">
 ${[0,1,2,3,4].map(i=>`<circle cx="${8+i*30}" cy="8" r="9" fill="${i<4?'#e5402d':'#4cc38a'}" filter="url(#lgG)" opacity=".7"/><circle cx="${8+i*30}" cy="8" r="7" fill="${i<4?'#ff5a44':'#62e3a4'}" stroke="#0a0f1d" stroke-width="2"/>`).join('')}
 <path d="M178 8H470" stroke="#26334f" stroke-width="2"/>
 <text x="470" y="13" text-anchor="end" fill="#8b97b3" font-family="Inter,'Malgun Gothic',Arial,sans-serif" font-size="12" letter-spacing="3" font-weight="700">MOTORSPORT TEAM SIMULATION</text>
</g>
<g transform="translate(222,0) skewX(-9)">
 <text x="34" y="128" font-family="'Arial Black','Segoe UI Black',Impact,'Malgun Gothic',sans-serif" font-weight="900" font-style="italic" font-size="100" fill="#000" opacity=".45" textLength="448" lengthAdjust="spacingAndGlyphs">RACING</text>
 <text x="30" y="124" font-family="'Arial Black','Segoe UI Black',Impact,'Malgun Gothic',sans-serif" font-weight="900" font-style="italic" font-size="100" fill="url(#lgT)" textLength="448" lengthAdjust="spacingAndGlyphs">RACING</text>
 <rect x="32" y="140" width="446" height="4" fill="url(#lgA)"/>
 <text x="32" y="190" font-family="'Arial Black','Segoe UI Black',Impact,'Malgun Gothic',sans-serif" font-weight="900" font-style="italic" font-size="46" fill="url(#lgA)" textLength="446" lengthAdjust="spacing">MANAGER</text>
</g></svg>`}

/* ================= 배경: 흐릿하게 달리는 인게임 풍경 ================= */
function hmBg(){const cv=$('#hmBg');if(!cv)return;const x=cv.getContext('2d');if(!x)return;
 const cand=CIRC.filter(t=>t.p&&t.p.length>=60);if(!cand.length)return;
 const T=cand[Math.floor(Math.random()*cand.length)],P=[];for(let i=0;i+1<T.p.length;i+=2)P.push([T.p[i],T.p[i+1]]);
 const n=P.length,cum=[0];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}const TL=cum[n];
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
 const cx=(x0+x1)/2,cy=(y0+y1)/2,bw=x1-x0,bh=y1-y0,diag=Math.hypot(bw,bh),rw=diag*.024;
 const path=new Path2D();path.moveTo((P[n-1][0]+P[0][0])/2,(P[n-1][1]+P[0][1])/2);for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];path.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}path.closePath();
 const at=s=>{s=((s%TL)+TL)%TL;let lo=0,hi=n;while(lo<hi-1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}const a=P[lo],b=P[(lo+1)%n],f=(s-cum[lo])/Math.max(1e-6,cum[lo+1]-cum[lo]);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]};
 const cols=[...AI.map(a=>a[1]),'#2f58b8','#ffb43a'],cars=Array.from({length:18},(_,i)=>({s:TL*i/18+Math.random()*30,v:TL/(26+Math.random()*3)*(1+(Math.random()-.5)*.05),c:cols[i%cols.length]}));
 let last=performance.now(),tt=Math.random()*50;
 const fr=now=>{if(document.getElementById('hmBg')!==cv)return;
  if(now-last>=32&&!document.hidden){const dt=Math.min(.1,(now-last)/1000);last=now;tt+=dt;
   const W=Math.max(320,Math.round(cv.clientWidth*.6)),H=Math.max(200,Math.round(cv.clientHeight*.6));if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
   const g=x.createRadialGradient(W*.6,H*.5,10,W*.6,H*.5,Math.max(W,H)*.8);g.addColorStop(0,'#17301f');g.addColorStop(1,'#080d16');x.fillStyle=g;x.fillRect(0,0,W,H);
   const z=Math.min(W/bw,H/bh)*.82*(1+.04*Math.sin(tt*.2)),ang=Math.sin(tt*.05)*.35;
   x.save();x.translate(W*.62,H*.52);x.rotate(ang);x.scale(z,z);x.translate(-cx,-cy);x.lineJoin='round';x.lineCap='round';
   x.strokeStyle='#e8ecf4';x.lineWidth=rw*1.45;x.stroke(path);
   x.strokeStyle='#c9382c';x.lineWidth=rw*1.45;x.setLineDash([rw*.9,rw*.9]);x.stroke(path);x.setLineDash([]);
   x.strokeStyle='#2b3552';x.lineWidth=rw;x.stroke(path);
   x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=rw*.07;x.setLineDash([rw*.8,rw*.8]);x.stroke(path);x.setLineDash([]);
   {const a=at(0),b=at(6),an=Math.atan2(b[1]-a[1],b[0]-a[0]);x.save();x.translate(a[0],a[1]);x.rotate(an);x.fillStyle='#fff';x.fillRect(-rw*.12,-rw*.55,rw*.24,rw*1.1);x.restore()}
   cars.forEach(c=>{c.s+=c.v*dt;const a=at(c.s),b=at(c.s+rw*.9),an=Math.atan2(b[1]-a[1],b[0]-a[0]);
    x.save();x.translate(a[0],a[1]);x.rotate(an);x.shadowColor=c.c;x.shadowBlur=rw*.9;x.fillStyle=c.c;x.fillRect(-rw*.5,-rw*.2,rw,rw*.4);x.shadowBlur=0;x.fillStyle='rgba(0,0,0,.35)';x.fillRect(rw*.05,-rw*.12,rw*.2,rw*.24);x.restore()});
   x.restore()}
  requestAnimationFrame(fr)};
 requestAnimationFrame(fr)}

/* ================= 시작 화면 ================= */
function home(){HOME.last='home';document.body.classList.remove('rc','notw','noside','nost');cleanSandbox();HOME.sandbox=0;
 const ls=lastSlot(),cnt=[1,2,3].filter(i=>slotInfo(i)).length;
 const it=[
  ['▶','이어하기',ls?`${E(ls.n)} · 시즌 ${ls.s} · ${ls.r>=ls.k?'시즌 종료':'R'+(ls.r+1)+'/'+ls.k} · 💰 ${ls.m}`:'저장된 게임이 아직 없어요',ls?`loadSlot(${ls.slot})`:'',!ls,'pri'],
  ['＋','새로운 게임','팀 · 시즌 · 룰을 세밀하게 정하고 시작','newGameView()',0,''],
  ['📂','불러오기',`저장 슬롯 ${cnt}/3 · JSON 파일로 불러오기 · 내보내기`,'loadView()',0,''],
  ['🗺','트랙 편집기','나만의 서킷 만들기 · 고치기 · 가져오기 (트랙 도감)','openEditor()',0,'']];
 $('#app').innerHTML=`<div id="home"><canvas id="hmBg"></canvas><div class="hm-shade"></div><div class="hm-wrap"><div class="hm-main">${logoSVG()}<div class="hm-menu">${it.map(([ic,t,s,f,off,c])=>`<button class="hm-b ${c}" ${off?'disabled':`onclick="${f}"`}><span class="hm-ic">${ic}</span><span class="hm-t"><b>${t}</b><small>${s}</small></span><span class="hm-ar">›</span></button>`).join('')}</div></div><div class="hm-foot"><span>저장은 이 브라우저에 보관돼요 (슬롯 3개) · 다른 기기로 옮길 땐 JSON 내보내기</span><span>Racing Manager</span></div></div></div>`;
 hmBg()}

/* ================= 새로운 게임 ================= */
const NGP={
 std:{n:'표준',d:'기본 규정 · 예전과 같은 밸런스',s:{diff:'normal',money:300,dOff:0,carOff:0,circ:'any',fixed:false},r:{}},
 easy:{n:'입문',d:'쉬움 · 넉넉한 자금 · 관대한 규정',s:{diff:'easy',money:500,dOff:6,carOff:6,circ:'nost',fixed:false},r:{pit:0,cmp:1,pen:.5,eng:99,engPen:3,fail:.5,spCut:5,debt:5,rain:.5}},
 hard:{n:'현실 레이싱',d:'어려움 · 엄격한 규정 · 적은 자금',s:{diff:'hard',money:200,dOff:0,carOff:0,circ:'any',fixed:false},r:{pit:2,cmp:2,pen:2,cutf:1,eng:2,engPen:10,fail:1.5,spCut:3,debt:2,rain:1.5}},
 free:{n:'자유 경영',d:'자금 많음 · 고장·파산 없이 편하게',s:{diff:'normal',money:800,dOff:0,carOff:0,circ:'any',fixed:true},r:{eng:99,fail:0,debt:99,spCut:5}}};
function ngPreset(k){const p=NGP[k];Object.assign(SU,p.s);SU.rules={...RDEF,...p.r};ngRender()}
function ngSet(k,v){if(k.startsWith('r.'))SU.rules[k.slice(2)]=v;else SU[k]=v;ngRender()}
function ngColor(k,v){SU[k]=v;suDraw()}
function ngRender(){const y=window.scrollY;newGameView();window.scrollTo(0,y)}
function newGameView(){HOME.last='new';document.body.classList.remove('rc','notw','noside','nost');
 const o=(k,vals,cur)=>vals.map(([v,n])=>`<button class="${cur===v?'on':''}" onclick="ngSet('${k}',${typeof v=='string'?`'${v}'`:v})">${n}</button>`).join('');
 const row=(l,h,k,vals,cur)=>`<div class="ng-r"><div class="ng-l"><b>${l}</b><span class="mut">${h}</span></div><div class="ng-o">${o(k,vals,cur)}</div></div>`,
  S=(l,h,k,vals)=>row(l,h,k,vals,SU[k]),Rr=(l,h,k,vals)=>row(l,h,'r.'+k,vals,SU.rules[k]);
 const nch=Object.keys(RDEF).filter(k=>SU.rules[k]!==RDEF[k]).length,ci=(k,n)=>`${n} <input type="color" value="${SU[k]}" oninput="ngColor('${k}',this.value)">`;
 $('#app').innerHTML=`<div class="ng-top"><button onclick="home()">← 시작 화면</button><h1>새로운 게임</h1><span class="mut">여기서 고른 설정은 세이브에 함께 저장돼요</span></div>
<div class="card ng-pre"><b>프리셋</b>${Object.entries(NGP).map(([k,p])=>`<button onclick="ngPreset('${k}')" title="${p.d}">${p.n} <span class="mut">${p.d}</span></button>`).join('')}</div>
<div class="ng-grid">
<div class="card"><h3>① 팀 · 드라이버</h3><p class="ng-in"><label>팀 이름</label><input value="${SU.name}" maxlength="20" oninput="suT('name',this.value)"></p><p class="ng-in"><label>드라이버</label><input placeholder="1번 (비우면 랜덤)" maxlength="16" value="${SU.d1}" oninput="suT('d1',this.value)"><input placeholder="2번 (비우면 랜덤)" maxlength="16" value="${SU.d2}" oninput="suT('d2',this.value)"></p>
<div class="cp">${ci('b','바디')} ${ci('p','패턴')} ${ci('a','포인트')} ${[['gloss','광택'],['matte','무광'],['metal','메탈']].map(([k,n])=>`<button class="${SU.fin==k?'on':''}" onclick="ngSet('fin','${k}')">${n}</button>`).join('')}<button class="${SU.num?'on':''}" onclick="ngSet('num',${!SU.num})">번호 ${SU.num?'표시':'숨김'}</button></div>
<canvas id="sup" width="400" height="150" style="max-width:100%;background:linear-gradient(135deg,#2b3446,#1d2433)"></canvas><div id="spg" class="pgrid" style="margin-top:8px">${PAT.map((n,i)=>`<canvas width="64" height="36" title="${n}" class="${SU.pat==i?'on':''}" onclick="ngSet('pat',${i})"></canvas>`).join('')}</div></div>
<div class="card"><h3>② 시즌 설정</h3>
${S('참가 팀 수','내 팀 포함, 팀당 2대','teams',[[6,'6팀'],[8,'8팀'],[10,'10팀']])}
${S('시즌당 경기 수','많을수록 시즌이 길어요','races',[[6,'6'],[8,'8'],[10,'10'],[12,'12'],[16,'16'],[20,'20'],[24,'24']])}
${S('난이도','AI 팀의 판단력 (전략·세팅·개발)','diff',[['easy','쉬움'],['normal','보통'],['hard','어려움']])}
<p class="mut" style="margin:-2px 0 8px;font-size:12px">${Object.keys(DIF).map(x=>`<span style="display:block;margin-bottom:4px;${x==SU.diff?'color:#f5d142':''}">${x==SU.diff?'▶ ':''}<b>${DIF[x].n}</b><br>${difLines(x).map(l=>'· '+l).join('<br>')}</span>`).join('')}난이도는 AI 팀의 판단력만 바꾸고, AI 속도와 내 타이어 마모는 바꾸지 않아요. 플레이 중 허브의 ⚖ 버튼으로 바꿀 수도 있어요.</p>
${S('시작 자금','💰','money',[[200,'200'],[300,'300'],[500,'500'],[800,'800']])}
${S('시작 드라이버 수준','내 두 드라이버의 능력치','dOff',[[-6,'신인'],[0,'보통'],[6,'에이스']])}
${S('시작 차량 · 크루 수준','차량 성능과 피트 크루','carOff',[[-6,'낮음'],[0,'보통'],[6,'높음']])}
${S('서킷 구성','일정에 들어갈 서킷','circ',[['any','랜덤'],['nost','시가지 제외'],['st','시가지 위주']])}
${S('일정','다음 시즌에도 같은 서킷 순서','fixed',[[false,'매 시즌 새로'],[true,'고정']])}</div>
<div class="card"><h3>③ 룰 설정 <span class="mut" style="font-weight:400">${nch?`· 기본값에서 ${nch}개 변경`:'· 모두 기본값'}</span></h3>
${Rr('의무 피트스톱','경기 중 최소 피트인 횟수','pit',[[0,'없음'],[1,'1회'],[2,'2회']])}
${Rr('타이어 2종 사용','마른 타이어를 2종류 이상 써야 함','cmp',[[1,'자유'],[2,'필수']])}
${Rr('페널티 강도','가산 시간 배율 (경고만 = 시간 가산 없음)','pen',[[0,'경고만'],[.5,'관대'],[1,'표준'],[2,'엄격']])}
${Rr('트랙 리미트 경고 횟수','이 횟수까지는 경고만','cutf',[[1,'1회'],[2,'2회'],[3,'3회']])}
${Rr('엔진 사용 한도','시즌당 드라이버별 엔진 수','eng',[[2,'2기'],[3,'3기'],[4,'4기'],[99,'무제한']])}
${Rr('한도 초과 시 그리드 후퇴','초과 1기마다','engPen',[[3,'−3'],[5,'−5'],[10,'−10']])}
${Rr('부품 고장','마모된 부품이 고장 나는 빈도','fail',[[0,'없음'],[.5,'낮음'],[1,'보통'],[1.5,'높음']])}
${Rr('스폰서 해지 기준','경기 목표 연속 미달 횟수','spCut',[[3,'3회'],[4,'4회'],[5,'5회']])}
${Rr('파산 기준','연속 적자 경기 수 (이 횟수면 팀 해체)','debt',[[2,'2경기'],[3,'3경기'],[5,'5경기'],[99,'없음']])}
${Rr('비 오는 빈도','서킷 기후의 비 확률 배율','rain',[[.5,'적게'],[1,'보통'],[1.5,'많이']])}
<p class="mut" style="margin:8px 0 0"><button onclick="SU.rules={...RDEF};ngRender()">룰 기본값으로</button></p></div></div>
<div class="card ng-go"><h3>④ 시작할 슬롯</h3><p class="mut">${SU.teams}팀 · ${SU.races}경기 · ${DIF[SU.diff].n} · 💰 ${SU.money}${nch?` · 룰 ${nch}개 변경`:''} — 슬롯을 고르면 이 설정으로 시작해요.</p><div class="ng-sl">${[1,2,3].map(i=>{const v=slotInfo(i);return`<button class="big" onclick="newSlot(${i})">슬롯 ${i}에서 시작<small>${v?'사용 중: '+E(v.n)+' · 시즌 '+v.s+' (덮어씀)':'비어 있음'}</small></button>`}).join('')}</div></div>`;
 suDraw()}

/* ================= 불러오기 ================= */
function loadView(){HOME.last='load';document.body.classList.remove('rc','notw','noside','nost');
 $('#app').innerHTML=`<div class="ng-top"><button onclick="home()">← 시작 화면</button><h1>불러오기</h1><span class="mut">슬롯에서 이어하거나, JSON 파일로 불러오고 내보낼 수 있어요</span></div>
<div class="ld-grid">${[1,2,3].map(i=>{const v=slotInfo(i);return`<div class="card ld-c"><h3>슬롯 ${i}</h3>${v?`<h2><span class="dot" style="background:${CL(v.c)}"></span>${E(v.n)}</h2><p class="mut">시즌 ${v.s} · ${v.r>=v.k?'시즌 종료':'R'+(v.r+1)+'/'+v.k} · 💰 ${v.m}</p>${v.new?`<p style="font-size:12px;color:var(--bad)">더 새 버전(cv${v.cv})의 세이브라 열 수 없어요</p>`:''}<div class="ld-a"><button class="big" ${v.new?'disabled':''} onclick="loadSlot(${i})">▶ 이어하기</button><button onclick="exportJSON(${i})">📤 JSON 내보내기</button><button onclick="importPick(${i})">📥 JSON으로 덮어쓰기</button><button class="danger" onclick="delSlot(${i})">🗑 삭제</button></div>`:`<p class="mut">비어 있음</p><div class="ld-a"><button class="big" onclick="importPick(${i})">📥 JSON 파일 불러오기</button><button onclick="newGameView()">＋ 새로운 게임</button></div>`}</div>`}).join('')}</div>`;
 try{saveInfoCard()}catch(e){}
 if(typeof dbgOpen=='function')$('#app').insertAdjacentHTML('beforeend','<div class="card"><h3>개발자 도구</h3><p class="mut">사건 기록, 세이브 점검, 테스트용 도구를 볼 수 있어요.</p><button onclick="dbgOpen()">🐞 디버그 화면 열기</button></div>')}

/* 부팅 · 기존 setup() 호출(삭제·백업 복원 등)은 시작 화면 / 불러오기 화면으로 */
setup=function(){HOME.last=='load'?loadView():home()};
