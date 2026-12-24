/* Phase 4 ① 차량 세팅 6종(5분류) · 트랙별 숨은 이상값 · 드라이버 피드백 (G.wk.su · ideal · fb · suLog, 상수는 CSC)
   - 세팅: 앞 윙 · 뒤 윙 · 차고 · 기어비 · 브레이크 밸런스 · 타이어 압력, 각각 -5~+5
   - 이상값은 주말마다 정해지는 숨은 값(트랙 형상·시가지·노면·실제 날씨 + 주말 변동). 화면에는 나오지 않고 피드백으로만 방향을 알 수 있다
   - 효과: 연습주행 '세팅 개선' 진행도(w.set)에 완성도 보정을 더한 값 csEff 가 예선 기록·경기 중 그립(sup)에 쓰인다
   - 세이브 변경 없음(cv7): 위 필드는 처음 쓸 때 만들어지고, 없으면 예전과 똑같이 w.set 만 쓴다 */
const CSC={lim:5,k:20,mid:40,spread:1.5,gain:.5,lo:-25,hi:125,noise:2.3,thr:1.5,log:12};
const CS=[['fw','앞 윙','낮음','높음',.9],['rw','뒤 윙','낮음','높음',1.1],['rh','차고','낮음','높음',.9],['gr','기어비','짧음','긺',.8],['bb','브레이크 밸런스','리어','프런트',.8],['tp','타이어 압력','낮음','높음',.7]];
/* 증상 문장: [이상값보다 높을 때, 낮을 때] */
const CST={fw:['앞 다운포스가 과해 코너 진입에서 리어가 가볍습니다(오버스티어)','앞 그립이 모자라 코너 진입에서 앞이 밀립니다(언더스티어)'],
 rw:['직선 끝에서 속도가 안 붙습니다(뒤 윙 항력 과다)','코너 출구에서 리어가 불안정합니다(뒤 다운포스 부족)'],
 rh:['차가 떠서 노면 접지가 모자랍니다','바닥이 노면을 긁고 차가 튑니다'],
 gr:['코너 출구 가속이 둔합니다','직선 끝에서 회전 한계에 걸립니다'],
 bb:['제동 때 앞바퀴가 잠깁니다','제동 때 리어가 흔들립니다'],
 tp:['타이어가 미끄럽고 중앙만 닳는 느낌입니다','타이어가 과열되고 반응이 무딥니다']};
const csHash=s=>{let h=7;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))%2147483629;return h+1};
const csZero=()=>({fw:0,rw:0,rh:0,gr:0,bb:0,tp:0});
function csIdealCalc(t,rain){const tw=trackWear(t),R=seeded(csHash(t.id)),b=m=>(R()-.5)*m,hi=(tw.hi-.083)*10,km=(t.km||5)-5,st=t.st||t.street?1:0,ab=(tw.ab||1)-1,j=()=>(Math.random()-.5)*1.2,o={};
 o.fw=b(3)+hi*.8+st*.6+rain*2.5+j();
 o.rw=b(3)+hi*.8+st*.6+rain*3-km*.4+j();
 o.rh=b(2.4)+st+rain*1.5+ab*2+j();
 o.gr=b(3)-hi*1.2+km*.5+j();
 o.bb=b(3)+hi*.5+j();
 o.tp=b(2.4)-rain*2+ab*1.5+j();
 for(const k in o)o[k]=Math.max(-4,Math.min(4,Math.round(o[k]*CSC.spread)));return o}
function csEnsure(){const w=G&&G.wk;if(!w||w.su&&w.ideal)return;
 const act=(G.wx&&G.wx.act&&G.wx.act.length?G.wx.act:G.plan)||[0],rain=Math.min(1,act.reduce((s,v)=>s+(v||0),0)/Math.max(1,act.length)/.9);
 w.su||=[csZero(),csZero()];w.ideal=csIdealCalc(TK(),rain);w.fb||=[null,null];w.suLog||=[];save()}
/* 개발 윙 연동(S2-2): 앞·뒤 윙 개발치 차이만큼 윙 이상값이 움직인다. 앞 윙이 더 강하면 앞 각도는 덜, 뒤 각도는 더 세워야 균형. 조정값 WLK(임시, 통합 밸런스 때 확인) */
const WLK={per:10,cap:2};
const wlShift=()=>{const r=ME().rd;if(!r||r.fw==null||r.rw==null)return 0;return Math.max(-WLK.cap,Math.min(WLK.cap,Math.round((r.fw-r.rw)/WLK.per)))};
const csIdeal=()=>{const id=G.wk.ideal,k=wlShift(),c=v=>Math.max(-CSC.lim,Math.min(CSC.lim,v));return{...id,fw:c(id.fw-k),rw:c(id.rw+k)}};
/* 엔지니어 예상 범위: 이상값을 반드시 포함하되 가운데가 정답은 아님. 주행이 쌓이거나 엔지니어가 좋으면 좁아진다 */
function csRange(di,k){const t=ME(),n=G.wk.suLog.filter(l=>l.di==di).length,h=Math.max(1,3-Math.min(2,n)-(stLv(t,'re'+di)>=60?1:0)),
 off=csHash([TK().id,G.season,G.race,di,k].join('|'))%(2*h+1)-h,v=csIdeal()[k],c=x=>Math.max(-CSC.lim,Math.min(CSC.lim,x));return[c(v+off-h),c(v+off+h)]}
const csBand=(di,k)=>{if(k!='fw'&&k!='rw')return'';const[a,b]=csRange(di,k),x=v=>(v+CSC.lim)/(CSC.lim*2)*100;return`<em title="예상 범위 ${csFmt(a)} ~ ${csFmt(b)}" style="position:absolute;top:0;bottom:0;left:${x(a)}%;width:${x(b)-x(a)}%;background:rgba(111,211,255,.35);border-radius:3px;pointer-events:none"></em>`};
function csWingNote(di){const r=ME().rd,k=wlShift(),f=n=>{const[a,b]=csRange(di,n);return`${csFmt(a)} ~ ${csFmt(b)}`};
 return`<p class="mut" style="font-size:12px;margin:4px 0">윙 예상 범위 · 앞 <b>${f('fw')}</b> · 뒤 <b>${f('rw')}</b>${r&&r.fw!=null?`<br>개발 윙 앞 ${Math.round(r.fw)} / 뒤 ${Math.round(r.rw)} → ${k?`앞 각도 ${csFmt(-k)}, 뒤 각도 ${csFmt(k)} 보정 반영`:'보정 없음'}`:''}</p>`}
/* 완성도 0~100 (숨김). 이상값과의 차이 제곱 합이 작을수록 높다 */
const csAcc=(su,id)=>100*Math.exp(-CS.reduce((s,[k,,,,wt])=>s+wt*Math.pow(su[k]-id[k],2),0)/CSC.k);
/* 예선·경기에 쓰이는 세팅 값: 연습 진행도 + 완성도 보정. 세팅 정보가 없는 옛 주말은 예전 값 그대로 */
function csEff(di){const w=G&&G.wk;if(!w)return 0;const s=w.set[di]||0;if(!w.su||!w.ideal)return s;
 return Math.max(CSC.lo,Math.min(CSC.hi,s+(csAcc(w.su[di],csIdeal())-CSC.mid)*CSC.gain-WGK*Math.abs(wgOf(di)-wgIdeal())))}
/* 드라이버 피드백: 실제 오차 + 잡음. 엔지니어·분석가·트랙 숙련도가 높고 '세팅 개선' 프로그램이면 더 정확 */
function csFeedback(di,prog){const w=G.wk,t=ME(),su=w.su[di],id=csIdeal(),lv=(stLv(t,'re'+di)+stLv(t,'ana'))/2,q=Math.max(0,Math.min(1,(lv-20)/80)),
 nz=CSC.noise*(1.25-q*.7)*(prog=='set'?.55:1)*(1-proOf(t.drivers[di].name)/100*.3),g=()=>(rnd(-1,1)+rnd(-1,1)+rnd(-1,1))/1.7,
 n=w.suLog.filter(l=>l.di==di).length+Math.min(3,csMem(di)?csMem(di).n:0),k0=1/(1+.8*n);/* 이 트랙에서 모은 주행이 많을수록 조언이 정확 */
 const p=CS.map(([k])=>({k,e:su[k]-id[k]+g()*nz*k0,d:su[k]-id[k]})).filter(x=>x.e*x.d>0&&Math.abs(x.e)>=CSC.thr).sort((a,b)=>Math.abs(b.e)-Math.abs(a.e)).slice(0,prog=='set'?3:2);
 const hint=stLv(t,'re'+di)>=60;
 return p.map(x=>({k:x.k,up:x.e>0,w:Math.abs(x.e)>=3.5?'심하게':Math.abs(x.e)>=2.5?'꽤':'약간',h:hint}))}
/* 프랙티스 1회가 끝날 때(fpRun) 내 드라이버의 피드백과 기록을 남긴다 */
function csFpDone(res,only){csEnsure();const w=G.wk;ME().drivers.forEach((d,di)=>{if(only!=null&&di!=only)return;const prog=w.fpp[di],x=res.find(r=>r.ti==0&&r.di==di),items=csFeedback(di,prog);
 w.fb[di]={n:w.fp+1,prog,items};const sat=Math.round(csAcc(w.su[di],csIdeal()));csRemember(di,sat);w.suLog.push({sat,n:w.fp+1,di,su:{...w.su[di]},t:x?x.t:0,prog,bad:items.length});if(w.suLog.length>CSC.log)w.suLog.shift()})}
/* --- 화면 --- */
const csFmt=v=>(v>0?'+':'')+v;
function csFbHTML(di){const f=G.wk.fb[di];if(!f)return'<p class="mut" style="font-size:12px;margin:4px 0">프랙티스를 진행하면 드라이버 피드백이 나옵니다.</p>';
 if(!f.items.length)return`<p style="margin:4px 0;font-size:12px"><b style="color:#4cc38a">FP${f.n} 피드백</b> — 밸런스가 좋습니다. 큰 문제가 느껴지지 않습니다.${f.prog=='set'?'':' <span class="mut">(세팅 개선 프로그램이면 더 정확합니다)</span>'}</p>`;
 return`<div style="margin:4px 0;font-size:12px"><b style="color:#f5b942">FP${f.n} 피드백</b>${f.prog=='set'?'':' <span class="mut">(세팅 개선 프로그램이 아니면 큰 문제만 잡힙니다)</span>'}${f.items.map(x=>{const [nm]=CS.find(c=>c[0]==x.k).slice(1);return`<div>· ${x.w} — ${CST[x.k][x.up?0:1]}${x.h?` <span class="mut">→ 엔지니어: ${nm} ${x.up?'↓':'↑'}</span>`:''}</div>`}).join('')}</div>`}
function csLogHTML(di){const L=G.wk.suLog.filter(x=>x.di==di).slice(-4);if(!L.length)return'';const b=Math.min(...L.map(x=>x.t));
 return`<table style="font-size:12px;margin-top:4px"><tr><th>FP<th>세팅 (${CS.map(c=>c[1].replace('브레이크 밸런스','브레이크').replace('타이어 압력','압력')).join(' ')})<th>기록</tr>${L.map(x=>`<tr><td>${x.n}<td>${CS.map(([k])=>csFmt(x.su[k])).join(' ')}<td>${FQ(x.t)}${x.t==b?'':' <span class="mut">+'+(x.t-b).toFixed(2)+'</span>'}</tr>`).join('')}</table><p class="mut" style="font-size:12px;margin:2px 0 0">기록에는 타이어·주행 프로그램과 잡음이 섞여 있어 피드백과 함께 판단하세요.</p>`}
const CSX={fw:'+ 코너에서 앞이 잘 돎 · − 앞이 밀림',rw:'+ 코너 안정, 직선 느림 · − 직선 빠름, 뒤 불안',rh:'+ 덜 긁힘, 접지↓ · − 접지↑, 바닥 긁힘',gr:'+ 최고속 · − 가속',bb:'+ 앞 제동 · − 뒤 제동',tp:'타이어 반응과 접지의 균형'};
/* 트랙·드라이버별 세팅 기록 G.suMem: 지난 주말(또는 이번 주말)의 가장 만족스러웠던 값 */
const csKey=di=>ME().drivers[di].name,csMem=di=>G.suMem&&G.suMem[TK().id]&&G.suMem[TK().id][csKey(di)];
function csRemember(di,sat){const all=(G.suMem||={}),tr=(all[TK().id]||={}),o=tr[csKey(di)],wid=G.season+'-'+G.race,keep=o&&o.wid==wid&&o.sat>sat;
 tr[csKey(di)]={wid,su:keep?o.su:{...G.wk.su[di]},sat:keep?o.sat:sat,n:(o?o.n:0)+1}}
function csLoad(di){const m=csMem(di);if(!m)return;const w=G.wk;w.su[di]=csLock()?{...w.su[di],fw:m.su.fw}:{...m.su};save();csRedraw()}
const csLast=di=>G.wk.suLog.filter(l=>l.di==di).pop();
function csTip(di,k){const f=G.wk.fb[di],L=csLast(di),tag=(c,s,h)=>`<span class="cs2-t ${c}" title="${h}">${s}</span>`;
 if(!f||!L)return tag('','–','주행하면 조언이 나옵니다');
 if(L.su[k]!==G.wk.su[di][k])return tag('','↻ 재주행','바꾼 값은 다시 주행해 확인');
 const d=L.su[k]-csIdeal()[k];if(!d)return tag('done','✓ 만족','이 값은 그대로 두세요');
 const x=f.items.find(x=>x.k==k);if(x)return tag('fix',`${x.up?'▼ 낮춤':'▲ 높임'}`,`${x.w} — ${CST[k][x.up?0:1]}`);
 return Math.abs(d)<=1?tag('','≈ 거의','거의 맞습니다'):tag('','? 불확실','주행을 더 하면 드러납니다')}
function csHead(di){const L=csLast(di),s=L&&L.sat!=null?L.sat:null,m=csMem(di),
  bar=(n,v,c)=>`<div class="cs2-b"><span>${n}</span><span class="cs2-m"><i style="width:${v}%;background:${c}"></i></span><b>${v}%</b></div>`;
 const sc=s==null?'#888':s>=80?'#4cc38a':s>=50?'#f5b942':'#e5604d';
 return`<div class="cs2-s">${s==null?'<div class="cs2-b"><span>만족도</span><span class="mut">주행 전</span></div>':bar((s>=80?'😄':s>=50?'😐':'😟')+' 만족도',s,sc)}${bar('차량 숙련',Math.round(famArr()[di]),'#6fd3ff')}${bar('트랙 숙련',Math.round(proOf(csKey(di))),'#b58cff')}</div>
 ${m?`<button class="cs2-l" onclick="csLoad(${di})">📂 이 트랙 기록 세팅 불러오기 (만족도 ${m.sat}%)</button>`:'<button class="cs2-l" disabled>📂 이 트랙 저장 기록 없음</button>'}`}
function csDrv(di){const w=G.wk,d=ME().drivers[di];
 return`<div class="cs2-d"><p><b>#${di+1} ${d.name}</b></p>${csHead(di)}${csWingNote(di)}${CS.map(([k,nm,lo,hi])=>{const v=w.su[di][k],off=csLock()&&k!='fw',b=(s,l)=>`<button aria-label="${nm} ${l}" ${off||Math.abs(v+s)>CSC.lim?'disabled':''} onclick="csSet(${di},'${k}',${v+s})">${l}</button>`;
  return`<div class="cs2-r" title="${CSX[k]}"><span class="cs2-n">${off?'🔒':''}${nm.replace('브레이크 밸런스','브레이크').replace('타이어 압력','압력')}</span>${b(-1,'−')}<span class="cs2-g" style="position:relative">${csBand(di,k)}<i style="left:${(v+CSC.lim)/(CSC.lim*2)*100}%"></i></span>${b(1,'+')}<b>${csFmt(v)}</b>${csTip(di,k)}</div>`}).join('')}
  <div class="cp"><button onclick="csCopy(${di},${1-di})">${2-di}번 차에 복사</button><button onclick="csReset(${di})">초기화</button></div><details><summary>드라이버 피드백 · 지난 기록</summary>${csFbHTML(di)}${csLogHTML(di)}</details></div>`}
function csGuide(){const w=G.wk,q=w.ph=='q',has=w.fb.some(x=>x);
 const S=q?[['타이어와 주행 강도 고르기','소프트가 가장 빠릅니다. 강하게 달릴수록 빠르지만 실수 위험이 커집니다'],['어택 시도','Q1 → Q2 → Q3. 하위권은 단계마다 탈락합니다'],['전략 설정으로 이동','잠긴 세팅은 프론트 윙만 바꿀 수 있습니다']]
  :[['추천 윙 사양 선택','아래 차량 세팅 맨 위에서 고릅니다'],['‘세팅 개선’ 프로그램으로 주행','피드백이 가장 정확합니다'],['▲▼ 조언대로 조절 → 다시 주행','FP는 3번. 마지막 세팅이 예선·경기에 쓰입니다']];
 const now=q?(w.q.seg>=3?2:csLock()?1:0):(has?2:wgOf(0)==wgIdeal()&&wgOf(1)==wgIdeal()?1:0);
 return`<div class="card cs2-guide" id="cs-guide"><h3>${q?'예선':'프랙티스'} — 이렇게 하세요</h3><ol>${S.map(([a,b],i)=>`<li class="${i==now?'now':''}"><b>${a}</b><span class="mut">${b}</span></li>`).join('')}</ol><button onclick="document.getElementById('cs-card').scrollIntoView({behavior:'smooth'})">차량 세팅으로 ↓</button></div>`}
/* 타이어 데이터 (팀 공통): 프랙티스 세팅 카드 아래 */
function csTyreData(){const w=G.wk;if(document.querySelector('.qx'))return'';
 return`<div class="cs2-td"><b>타이어 데이터</b>${Object.keys(TIRE).map(k=>{const v=Math.round((w.kn[k]||0)/3*100);return`<span>${tg({tire:k})}<span class="cs2-m"><i style="width:${v}%;background:#6fd3ff"></i></span>${v}%</span>`}).join('')}</div>`}
function csCard(){csEnsure();const w=G.wk;if(!w||!w.su)return'';
 return`<div class="card" id="cs-card" style="margin-top:10px"><h3>차량 세팅</h3><p class="mut">정답은 숨겨져 있고, 윙만 엔지니어 예상 범위(파란 띠)를 보여 줍니다. <b>주행 → 조언 확인 → −/+ 조절</b>을 반복해 맞추세요.</p>${wgCard()}<details><summary>세팅 항목 설명 (− / + 의 뜻)</summary>${CS.map(([k,nm,lo,hi])=>`<div style="font-size:12px"><b>${nm}</b> (− ${lo} / + ${hi}) · ${CSX[k]}</div>`).join('')}</details><div class="row">${[0,1].map(csDrv).join('')}</div>${csTyreData()}</div>`}
function csRedraw(){const e=document.getElementById('cs-card');if(e)e.outerHTML=csCard();const g=document.getElementById('cs-guide');if(g)g.outerHTML=csGuide()}
/* 윙 사양(-1 저 · 0 중 · 1 고 다운포스, w.wg)과 파크 페르메: 예선 시작 뒤에는 프론트 윙 각도만 조정. 사양을 바꾸면 피트레인 출발(그리드 맨 뒤로 처리), 되돌리면 취소.
   추천 사양은 숨은 뒤 윙 이상값에서 정함. 한 단계 어긋날 때마다 세팅 값 −WGK */
const WGK=50,WGN={'-1':'저 다운포스',0:'중 다운포스',1:'고 다운포스'};
const csLock=()=>{const q=G&&G.wk&&G.wk.q;return!!q&&(q.seg>0||q.ai!=null)};
const wgOf=di=>(G.wk.wg&&G.wk.wg[di])||0,wgIdeal=()=>{const v=G.wk.ideal?csIdeal().rw:0;return v>=2?1:v<=-2?-1:0};
const wgPit=di=>{const w=G&&G.wk;return!!(w&&w.wgQ&&wgOf(di)!==w.wgQ[di])};
function wgSet(di,v){csEnsure();const w=G.wk;if(wgOf(di)===v)return;if(csLock()){w.wgQ||=[wgOf(0),wgOf(1)];if(v!==w.wgQ[di]&&!confirm('파크 페르메: 윙 사양을 바꾸면 피트레인에서 출발합니다. 바꿀까요?'))return}w.wg||=[0,0];w.wg[di]=v;save();csRedraw()}
const wgCard=()=>`<p class="mut" style="font-size:12px">윙 사양 · 엔지니어 추천: <b>${WGN[wgIdeal()]}</b>${csLock()?' · 🔒 파크 페르메(프론트 윙 각도만 조정 가능)':''}</p>${ME().drivers.map((d,i)=>`<div class="wgr"><span>${E(d.name)}</span><div class="fpb-seg">${[-1,0,1].map(v=>`<button class="${wgOf(i)===v?'on':''}" aria-pressed="${wgOf(i)===v}" onclick="${wgOf(i)===v?'':`wgSet(${i},${v})`}">${WGN[v]}</button>`).join('')}</div>${wgPit(i)?'<b>⚠️ 피트레인 출발</b>':''}</div>`).join('')}`;
function csSet(di,k,v){csEnsure();if(csLock()&&k!='fw')return;G.wk.su[di][k]=Math.max(-CSC.lim,Math.min(CSC.lim,v));save();csRedraw()}
function csCopy(a,b){csEnsure();G.wk.su[b]=csLock()?{...G.wk.su[b],fw:G.wk.su[a].fw}:{...G.wk.su[a]};save();csRedraw()}
function csReset(di){csEnsure();G.wk.su[di]=csLock()?{...G.wk.su[di],fw:0}:csZero();save();csRedraw()}
function csMount(){if(!G||!G.wk)return;const c=csCard(),h=document.getElementById('fp-set');if(h){if(c){h.outerHTML=c;document.querySelector('.fpx').insertAdjacentHTML('beforebegin',csGuide())}return}const r=document.querySelector('#app .row');if(r&&c){r.insertAdjacentHTML('afterend',c);r.insertAdjacentHTML('beforebegin',csGuide())}}
/* 새 주말·프랙티스/예선 화면에 연결 (기존 함수를 감싼다) */
{const nw=newWk;newWk=function(){const r=nw.apply(this,arguments);csEnsure();return r}}
{const f=fpView;fpView=function(){const r=f.apply(this,arguments);csMount();return r}}
{const q=qView;qView=function(){const r=q.apply(this,arguments);csMount();return r}}
