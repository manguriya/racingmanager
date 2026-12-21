/* ---------- 디버그 화면 (Phase 0-D ②) ----------
   여는 법: 주소 뒤에 ?debug 를 붙이면 화면 왼쪽 아래에 🐞 버튼이 생긴다. 슬롯 화면 맨 아래 '개발자 도구' 카드에서도 열 수 있다.
   탭: 사건 기록 · 구독자 · 오류 · 세이브 점검 · 도구
   - 사건 기록/구독자/오류는 EV(js/events.js)가 모은 것을 보여 주기만 한다 (게임에 영향 없음).
   - 세이브 점검은 읽기만 한다. 고치는 것은 불러올 때의 마이그레이션·일정 검증이 맡는다.
   - 도구(자금·명성·시즌 건너뛰기·강제 고장 등)는 세이브를 바꾼다. 쓰면 세이브에 G.dbg(사용 횟수)가 남는다.
   save.js 뒤, events-wire.js 앞에 불러온다. */
const DBG={open:false,tab:'log',q:'',hideRace:false,paused:false,timer:null,src:'cur'};
const DBG_TABS=[['log','사건 기록'],['subs','구독자'],['err','오류'],['save','세이브 점검'],['perf','성능'],['tool','도구']];
const dbgTime=t=>{const d=new Date(t);return[d.getHours(),d.getMinutes(),d.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':')};
const dbgRacing=()=>!!(R&&!R.done&&R.cars&&document.body.classList.contains('rc'));
function dbgFab(){if(document.getElementById('dbgFab'))return;
 const b=document.createElement('button');b.id='dbgFab';b.textContent='🐞';b.title='디버그 화면 (Esc 로 닫기)';b.onclick=()=>DBG.open?dbgClose():dbgOpen();document.body.appendChild(b)}
function dbgOpen(tab){if(tab)DBG.tab=tab;DBG.open=true;dbgFab();
 let p=document.getElementById('dbg');if(!p){p=document.createElement('div');p.id='dbg';document.body.appendChild(p)}
 dbgRender();clearInterval(DBG.timer);DBG.timer=setInterval(dbgTick,1000)}
function dbgClose(){DBG.open=false;clearInterval(DBG.timer);const p=document.getElementById('dbg');if(p)p.remove()}
function dbgTab(t){DBG.tab=t;dbgRender()}
function dbgTick(){if(!DBG.open)return;const e=document.getElementById('dbgErrN');if(e)e.textContent=EV.errors.length?' ('+EV.errors.length+')':'';
 if(DBG.tab=='log'&&!DBG.paused)dbgLogBody();if(DBG.tab=='tool')dbgToolState();if(DBG.tab=='perf'){const e=document.getElementById('dbgPerf');if(e)e.innerHTML=dbgPerfBody()}}
function dbgRender(){const p=document.getElementById('dbg');if(!p)return;
 const tabs=DBG_TABS.map(([k,n])=>`<button class="${k==DBG.tab?'on':''}" onclick="dbgTab('${k}')">${n}${k=='err'?`<span id="dbgErrN">${EV.errors.length?' ('+EV.errors.length+')':''}</span>`:''}</button>`).join('');
 const body={log:dbgLogHTML,subs:dbgSubsHTML,err:dbgErrHTML,save:dbgSaveHTML,perf:dbgPerfHTML,tool:dbgToolHTML}[DBG.tab]();
 p.innerHTML=`<div class="dbgh"><b>🐞 디버그</b><span class="mut">cv${SAVE_VERSION}${G?' · '+E(G.teams[0].name)+' · 시즌 '+G.season+' R'+Math.min(G.race+1,RACES):' · 게임 없음'}</span><button onclick="dbgClose()" title="닫기 (Esc)">✕</button></div><div class="dbgt">${tabs}</div><div class="dbgb">${body}</div>`;
 if(DBG.tab=='log')dbgLogBody();if(DBG.tab=='tool')dbgToolState()}

/* --- 성능 (Phase 2 ①, js/perf.js) --- */
function dbgPerfBody(){const f=PERF.fps(),b=PERF.spec.budget,rows=['frame','step','draw','track','car','ui','mon'],fx=v=>v.toFixed(1);
 return`<p>${dbgRacing()?'레이스 진행 중 · 최근 '+PERF.N+'프레임':'<span class="mut">레이스 중에만 측정돼요 (마지막 값이 남아 있을 수 있음)</span>'} · <b>${f?f.toFixed(0)+' fps':'-'}</b> <span class="mut">(목표 ${PERF.spec.fps}, 하한 ${PERF.spec.minFps})</span></p>
 <table class="rt rt2 dbgtbl"><thead><tr><th>구간<th>평균 ms<th>p95 ms<th>최대 ms<th>기준(평균/p95)<th></tr></thead><tbody>${rows.map(k=>{const s=PERF.stat(k),q=b[k]||{},bad=(q.avg&&s.avg>q.avg)||(q.p95&&s.p95>q.p95);return`<tr class="${bad?'dbgw':''}"><td><b>${k}</b><td>${fx(s.avg)}<td>${fx(s.p95)}<td>${fx(s.max)}<td class="mut">${q.avg||q.p95?(q.avg||'-')+' / '+(q.p95||'-'):''}<td>${bad?'⚠ 초과':''}</tr>`}).join('')}</tbody></table>
 <p class="mut">frame=프레임 간격, step=시뮬, draw=그리기 전체(track 트랙층 · car 차량층 · ui 효과층), mon=순위표 갱신(0.2초마다). 레이스 중 P 키로 화면 표시. 측정은 <code>python3 tools/fps-bench.py</code>.</p>`}
function dbgPerfHTML(){return'<div id="dbgPerf">'+dbgPerfBody()+'</div><div class="dbgc"><button onclick="PERF.reset();dbgRender()">기록 지우기</button><button onclick="PERF.toggle()">화면 표시 켬/끔 (P)</button></div>'}
/* --- 사건 기록 --- */
const dbgIsRace=n=>/^race:(penalty|spin|dnf|sc|pit|msg)$/.test(n);
function dbgLogHTML(){const c=EV.counts(),names=Object.keys(c).sort();
 return`<div class="dbgc"><input id="dbgQ" placeholder="이름·내용 검색" value="${E(DBG.q)}" oninput="DBG.q=this.value;dbgLogBody()">
 <label><input type="checkbox" ${DBG.hideRace?'checked':''} onchange="DBG.hideRace=this.checked;dbgLogBody()"> 레이스 안 사건 숨기기</label>
 <button onclick="DBG.paused=!DBG.paused;dbgRender()">${DBG.paused?'▶ 다시 갱신':'⏸ 멈춤'}</button><button onclick="EV.clearLog();dbgLogBody()">지우기</button>
 <label title="EV.debug : 사건을 브라우저 콘솔에도 찍는다"><input type="checkbox" ${EV.debug?'checked':''} onchange="EV.debug=this.checked"> 콘솔 출력</label></div>
 <p class="mut">최근 200개까지 보관 (새것이 위). 아래 숫자는 페이지를 연 뒤 사건별로 알린 횟수예요.</p>
 <div class="dbgchips">${names.map(n=>`<span title="${E(EV.NAMES[n]||'등록 안 된 이름')}" onclick="DBG.q='${n}';dbgRender()">${n} <b>${c[n]}</b></span>`).join('')||'<span class="mut">아직 사건이 없어요</span>'}</div>
 <div style="overflow:auto"><table class="rt rt2 dbgtbl"><thead><tr><th>시각<th>사건<th>내용</tr></thead><tbody id="dbgLog"></tbody></table></div>`}
function dbgLogBody(){const el=document.getElementById('dbgLog');if(!el)return;const q=DBG.q.trim().toLowerCase();
 const L=EV.log().reverse().filter(e=>(!DBG.hideRace||!dbgIsRace(e.name))&&(!q||e.name.toLowerCase().includes(q)||e.sum.toLowerCase().includes(q)));
 el.innerHTML=L.map(e=>`<tr class="${/:(dnf|spin)$/.test(e.name)?'dbgw':e.name=='debug:action'?'dbgd':''}"><td class="mut">${dbgTime(e.t)}<td title="${E(EV.NAMES[e.name]||'')}"><b>${E(e.name)}</b><td class="dbgsum">${E(e.sum)}</tr>`).join('')||'<tr><td colspan="3" class="mut">표시할 사건이 없어요</tr>'}

/* --- 구독자 --- */
function dbgSubsHTML(){const S=EV.subs(),c=EV.counts(),has=new Set(S.map(x=>x.name));
 const rows=S.map(x=>`<tr><td><b>${E(x.name)}</b><div class="mut">${E(EV.NAMES[x.name]||(x.name=='*'?'모든 사건':'등록 안 된 이름'))}</div><td>${x.list.map(h=>`${E(h.label)} <span class="mut">(우선순위 ${h.pri})</span>`).join('<br>')}<td>${c[x.name]||0}</tr>`).join('');
 const none=Object.keys(EV.NAMES).filter(n=>!has.has(n));
 return`<p class="mut">사건을 받아서 쓰는 코드(구독자) 목록이에요. 우선순위가 큰 것부터 실행돼요.</p>
 <div style="overflow:auto"><table class="rt rt2 dbgtbl"><tr><th>사건<th>구독자<th>알린 횟수</tr>${rows||'<tr><td colspan="3" class="mut">구독자가 없어요</tr>'}</table></div>
 <h3>아직 아무도 받지 않는 사건 ${none.length}개</h3><p class="mut" style="font-size:12px">${none.map(n=>`${E(n)} <span title="${E(EV.NAMES[n])}">(${E(EV.NAMES[n])})</span>`).join(' · ')||'없음'}</p>`}

/* --- 오류 --- */
function dbgErrHTML(){const L=[...EV.errors].reverse();
 return`<div class="dbgc"><button onclick="EV.errors.length=0;dbgRender()" ${L.length?'':'disabled'}>오류 기록 지우기</button></div>
 <p class="mut">구독자가 오류를 내도 게임과 다른 구독자는 계속 돌아가요. 여기 쌓인 오류는 그 사건에서 빠진 처리가 있다는 뜻이에요 (최근 50개).</p>
 ${L.length?L.map(e=>`<div class="dbgerr"><div><b>${E(e.name)}</b> <span class="mut">${dbgTime(e.t)} · ${E(e.who||'')}</span></div><div>${E(e.msg)}</div>${e.at?`<div class="mut" style="font-size:12px">${E(e.at)}</div>`:''}</div>`).join(''):'<p class="ok">오류가 없어요 ✓</p>'}`}

/* --- 세이브 점검 (읽기만 함) --- */
function dbgCheck(g){const out=[],add=(lv,item,msg)=>out.push({lv,item,msg});
 if(!g||!Array.isArray(g.teams)||!g.teams[0]){add('er','형식','이 게임의 세이브 구조가 아니에요 (teams 없음)');return out}
 const races=g.races||10,cv=g.cv;
 if(cv===SAVE_VERSION)add('ok','버전','cv'+cv+' (현재 버전)');
 else if(cv==null)add('wr','버전','버전 표시 없음 — 불러올 때 일정을 새로 짜요');
 else if(cv>SAVE_VERSION)add('er','버전','cv'+cv+' — 이 게임(cv'+SAVE_VERSION+')보다 새 버전이라 열 수 없어요');
 else add('wr','버전','cv'+cv+' — 불러올 때 cv'+SAVE_VERSION+'로 자동 변환돼요 (변환 전 원본은 자동 백업)');
 if(Number.isInteger(g.race)&&g.race>=0&&g.race<=races)add('ok','진행',`시즌 ${g.season} · ${g.race>=races?'시즌 종료':'R'+(g.race+1)+'/'+races}`);
 else add('er','진행',`경기 번호가 범위 밖이에요 (race=${g.race}, 경기 수 ${races})`);
 /* 일정 */
 if(!Array.isArray(g.cal))add(cv>=5?'er':'wr','일정','일정(cal)이 없어요 — 불러올 때 새로 짜요');
 else{const ids=new Set(CIRC.map(t=>t.id)),seen=new Set(),dup=[],miss=[],num=[];
  g.cal.forEach(x=>{if(typeof x=='number')num.push(x);else if(!ids.has(x))miss.push(x);if(seen.has(x))dup.push(x);seen.add(x)});
  if(g.cal.length!==races)add('er','일정',`일정 길이 ${g.cal.length} ≠ 경기 수 ${races}`);
  if(num.length)add(cv<5?'ok':'er','일정',cv<5?'옛 번호 일정 — 불러올 때 id로 바뀌어요':'cv'+cv+'인데 번호로 된 일정이 있어요: '+num.join(', '));
  if(miss.length)add('wr','일정','지금 없는 트랙 id: '+miss.map(E).join(', ')+' — 불러올 때 안 쓴 트랙으로 바뀌어요');
  if(dup.length)add('wr','일정','중복 트랙: '+dup.map(E).join(', ')+' — 불러올 때 바뀌어요');
  if(g.cal.length===races&&!num.length&&!miss.length&&!dup.length)add('ok','일정',`트랙 ${races}개, 모두 id로 등록된 트랙`)}
 /* 기록 키 */
 const db=g.db;
 if(!db||!db.trk)add('ok','기록 키','서킷 기록이 아직 없어요');
 else if(cv<6)add('ok','기록 키','cv'+cv+' — 이름 키. 불러올 때 id 키로 바뀌어요');
 else{const ids=new Set(CIRC.map(t=>t.id)),bad=[],gone=[],old=[];
  for(const[k,r]of Object.entries(db.trk)){if(k[0]=='~'){old.push(k.slice(1));continue}if(!r||r.id!==k)bad.push(k);else if(!ids.has(k))gone.push(k)}
  if(bad.length)add('er','기록 키','키와 기록 안의 id가 다름: '+bad.map(E).join(', '));
  if(gone.length)add('wr','기록 키','지금 등록되지 않은 트랙의 기록: '+gone.map(E).join(', ')+' — 같은 id로 트랙을 다시 가져오면 이어져요');
  if(old.length)add('ok','기록 키','이름으로 보관된 옛 기록 '+old.length+'개 (~키): '+old.map(E).join(', '));
  if(!bad.length)add('ok','기록 키',`서킷 기록 ${Object.keys(db.trk).length-old.length}개, 키 이상 없음`)}
 if(db&&Array.isArray(db.races)){const nt=cv>=6?db.races.filter(x=>!x.tid).length:0;
  add(nt?'wr':'ok','경기 기록',`${db.races.length}경기 기록`+(nt?` · 트랙 id(tid) 없는 기록 ${nt}개 (서킷 이름으로만 연결)`:''))}
 /* 팀·자금·스폰서 */
 const me=g.teams[0],tb=[];
 if(!me.me)tb.push('첫 팀이 내 팀(me)이 아니에요');
 g.teams.forEach(t=>{if(!Array.isArray(t.drivers)||t.drivers.length!==2)tb.push(E(t.name)+' 드라이버 수 '+(t.drivers?t.drivers.length:0))});
 if(!Number.isFinite(me.money))tb.push('자금이 숫자가 아니에요 ('+me.money+')');
 add(tb.length?'er':'ok','팀',tb.length?tb.join(' · '):`${g.teams.length}팀 · 자금 ${Math.round(me.money)} · 명성 ${Math.round(me.rep||0)}`);
 if(g.debt)add('wr','부채',`적자 ${g.debt}/3경기 연속`);
 if(Array.isArray(g.sp)){const bs=g.sp.filter(c=>!SP[c.i]);add(bs.length?'er':'ok','스폰서',bs.length?'없는 스폰서 번호: '+bs.map(c=>c.i).join(', '):`계약 ${g.sp.length}건`)}
 if(g.race>=races&&db&&Array.isArray(db.seasons))add(db.seasons.some(x=>x.s==g.season)?'ok':'wr','시즌 결산',db.seasons.some(x=>x.s==g.season)?'이번 시즌 결산 완료':'시즌이 끝났는데 결산 기록이 없어요');
 let kb=0;try{kb=JSON.stringify(g).length/1024}catch(e){}add(kb>1500?'wr':'ok','크기',kb.toFixed(0)+'KB'+(kb>1500?' — 브라우저 저장 한도(보통 5MB)에 주의':''));
 if(g.dbg)add('wr','디버그','디버그 도구를 '+g.dbg+'번 쓴 세이브예요');
 return out}
function dbgSaveHTML(){let g=null,label='';
 if(DBG.src=='cur'){g=G;label='현재 불러온 게임'}
 else{const i=+DBG.src;label='슬롯 '+i+' (저장된 그대로, 변환 전)';try{g=JSON.parse(localStorage.getItem(slotKey(i)))}catch(e){g={}}}
 const src=`<div class="dbgc">${[['cur','현재 게임'],['1','슬롯 1'],['2','슬롯 2'],['3','슬롯 3']].map(([k,n])=>`<button class="${DBG.src==k?'on':''}" onclick="DBG.src='${k}';dbgRender()">${n}</button>`).join('')}<button onclick="dbgRender()">다시 점검</button></div>`;
 if(!g)return src+`<p class="mut">${DBG.src=='cur'?'불러온 게임이 없어요. 슬롯을 골라 저장된 그대로 점검할 수 있어요.':'이 슬롯은 비어 있어요.'}</p>`;
 const L=dbgCheck(g),n={er:0,wr:0};L.forEach(x=>n[x.lv]!=null&&n[x.lv]++);
 const IC={ok:'✓',wr:'!',er:'✕'};
 return src+`<p><b>${label}</b> — ${n.er?`<span class="er">오류 ${n.er}</span>`:'<span class="ok">오류 없음</span>'}${n.wr?` · <span class="wr">주의 ${n.wr}</span>`:''}</p>
 <table class="rt rt2 dbgtbl">${L.map(x=>`<tr class="dbg${x.lv}"><td style="width:22px;text-align:center"><b>${IC[x.lv]}</b><td style="white-space:nowrap">${x.item}<td>${x.msg}</tr>`).join('')}</table>
 <p class="mut" style="font-size:12px">점검은 읽기만 해요. 슬롯을 고르면 변환 전 원본을 보기 때문에 옛 버전 표시가 나오는 게 정상이에요.</p>`}

/* --- 도구 (세이브를 바꿈) --- */
function dbgToolHTML(){if(!G)return'<p class="mut">게임을 불러온 뒤에 쓸 수 있어요.</p>';
 return`<p class="mut">아래 도구는 세이브를 바꿔요. 쓰면 세이브에 디버그 사용 횟수(G.dbg)가 남아요.</p>
 <h3>자금 · 명성</h3><div class="dbgc"><button onclick="dbgMoney(100)">💰 +100</button><button onclick="dbgMoney(1000)">💰 +1000</button><button onclick="dbgMoney(-500)">💰 −500</button><button onclick="dbgAct('debt',()=>{G.debt=0})">적자 연속 0으로</button><button onclick="dbgAct('rep',()=>{repAdd(ME(),100,'디버그')})">명성 +100</button></div>
 <h3>시즌</h3><div class="dbgc" id="dbgSea"></div>
 <h3>레이스 중</h3><div class="dbgc" id="dbgRace"></div>
 <h3>세이브</h3><div class="dbgc"><button onclick="trkDownload('racingmanager_debug_S'+G.season+'_R'+(G.race+1)+'.json',JSON.stringify(G,null,1))">현재 G 내려받기 (JSON)</button></div>`}
function dbgToolState(){const s=document.getElementById('dbgSea'),r=document.getElementById('dbgRace');if(!s||!r||!G)return;const racing=dbgRacing();
 const sh=G.race>=RACES?'<span class="mut">시즌이 끝났어요. 시즌 화면에서 다음 시즌으로 넘어가세요.</span>':`<button ${racing?'disabled':''} onclick="dbgSkip()">⏭ 남은 ${RACES-G.race}경기 빠르게 처리 → 시즌 종료</button><span class="mut" style="font-size:12px">순위·포인트만 처리 (상금·수입·기록·개발 진행은 건너뜀)</span>`;
 const me=racing?R.pl:[],rh=racing?`${me.map((c,i)=>`<button ${c.dnf||c.fin?'disabled':''} onclick="dbgDnf(${i})">#${c.num} ${E(c.code)} 리타이어</button><button ${c.dnf||c.fin||c.stopT>0?'disabled':''} onclick="dbgSpin(${i})">#${c.num} ${E(c.code)} 스핀</button>${[['eng','엔진 블로우'],['gbx','기어박스 고장'],['chs','섀시 손상'],['bat','배터리 고장']].map(([n,l])=>`<button ${c.dnf||c.fin||!c.pA||(c.fl&&c.fl[n])?'disabled':''} onclick="dbgFail(${i},'${n}')">#${c.num} ${E(c.code)} ${l}</button>`).join('')}<button ${c.dnf||c.fin||!c.pA?'disabled':''} onclick="dbgWear(${i})">#${c.num} ${E(c.code)} 섀시 40%로 마모</button>`).join('')}<button ${R.flag==2?'disabled':''} onclick="dbgSC()">🚨 세이프티카</button><button onclick="dbgDnf(-1)">무작위 상대 리타이어</button>`:'<span class="mut">레이스 화면에서 쓸 수 있어요.</span>';
 if(s.dataset.h!==sh){s.innerHTML=sh;s.dataset.h=sh}if(r.dataset.h!==rh){r.innerHTML=rh;r.dataset.h=rh}}
function dbgAct(act,fn,data){if(!G)return;fn();G.dbg=(G.dbg||0)+1;save();EV.emit('debug:action',{act,...(data||{})});
 if(!dbgRacing()&&document.querySelector('.mnav'))try{goTab(NS.tab,NS.sub)}catch(e){}dbgRender()}
function dbgMoney(v){dbgAct('money',()=>{ME().money+=v},{v})}
function dbgSkip(){if(!G||G.race>=RACES||dbgRacing())return;const n=RACES-G.race;
 if(!confirm(`남은 ${n}경기를 빠르게 처리하고 시즌을 끝낼까요?\n\n차량·드라이버 능력에 무작위를 더해 순위와 포인트만 정해요. 상금·수입·서킷 기록·개발 진행은 처리하지 않아요.`))return;
 dbgAct('skip',()=>{for(let k=0;k<n;k++){const L=G.teams.flatMap(t=>t.drivers.map(d=>({t,d,v:(t.car||50)*.6+(d.pace||50)*.4+rnd(-12,12)}))).sort((a,b)=>b.v-a.v);
   L.forEach((x,i)=>{const p=PTS[i]||0;x.d.pts+=p;x.t.pts+=p});G.race++;if(typeof progSnap=='function')progSnap(G.season,G.race)}
  G.wk=null;delete G.grid;finalizeSeason()},{races:n});
 if(!dbgRacing())hub()}
function dbgRaceAct(act,fn,data){if(!dbgRacing())return;fn();G.dbg=(G.dbg||0)+1;EV.emit('debug:action',{act,...(data||{})});dbgToolState()}
function dbgDnf(i){const L=i<0?R.cars.filter(c=>!c.pl&&!c.dnf&&!c.fin):[R.pl[i]],c=L[Math.floor(Math.random()*L.length)];if(!c||c.dnf||c.fin)return;
 dbgRaceAct('dnf',()=>{c.dnf=true;c.v=0;R.dnf.push(c);rEv('race:dnf',c,{why:'debug',lap:c.lap},'#'+c.num+' '+c.code+' 리타이어 (디버그)',6)},{code:c.code})}
function dbgSpin(i){const c=R.pl[i];if(!c||c.dnf||c.fin)return;dbgRaceAct('spin',()=>{if(!incStart(c,'spin','디버그')){c.stopT=6;rEv('race:spin',c,{sc:false,lap:c.lap,debug:true},'#'+c.num+' '+c.code+' 스핀 (디버그)',6)}},{code:c.code})}
function dbgSC(){dbgRaceAct('sc',()=>{R.flag=2;R.scT=30;rEv('race:sc',null,{on:true,why:'debug',t:30},'세이프티카 출동 (디버그)',5)})}

/* --- 여는 곳 --- */
addEventListener('keydown',e=>{if(e.key=='Escape'&&DBG.open)dbgClose()});
if(/[?&]debug\b/.test(location.search))dbgFab();
{const _s=setup;setup=function(){_s.apply(this,arguments);const a=$('#app');if(a)a.insertAdjacentHTML('beforeend',`<div class="card"><h3>개발자 도구</h3><p class="mut">사건 기록, 구독자 오류, 세이브 점검, 테스트용 도구(자금·시즌 건너뛰기·강제 고장)를 볼 수 있어요. 주소 뒤에 <code>?debug</code>를 붙여 열면 어느 화면에서나 🐞 버튼이 보여요.</p><button onclick="dbgOpen()">🐞 디버그 화면 열기</button></div>`)}}

/* S2-6: 강제 부품 고장(피트 수리 흐름 시험용) */
function dbgFail(i,n){const c=R&&R.pl[i];if(!c||c.dnf||c.fin||!c.pA)return;dbgRaceAct('fail',()=>partFail(c,n),{code:c.code,part:n})}
/* 성능 저하 단계: 섀시 내구도를 40% 로 낮춘다(60 미만 = 저하) */
function dbgWear(i){const c=R&&R.pl[i];if(!c||c.dnf||c.fin||!c.pA)return;partLive(c);dbgRaceAct('wear',()=>{c.pA.chs-=Math.max(0,c.pv.chs-40);partLive(c)},{code:c.code})}
