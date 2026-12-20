/* ---------- JSON 저장 / 불러오기 ---------- */
function exportJSON(slot){slot=slot||CUR;let g=null;
 try{g=(slot==CUR&&G)?G:JSON.parse(localStorage.getItem(slotKey(slot)))}catch(e){}
 if(!g||!g.teams){alert('내보낼 저장 데이터가 없습니다.');return}
 if(slot==CUR&&G)save();
 const m=g.teams[0],pack={app:'RACING-MANAGER',format:1,exportedAt:new Date().toISOString(),meta:{team:m.name,season:g.season,race:g.race,races:g.races||10,money:Math.round(m.money),rep:m.rep||0},game:g};
 const blob=new Blob([JSON.stringify(pack)],{type:'application/json'}),a=document.createElement('a'),nm=String(m.name).replace(/[\\/:*?"<>|\s]+/g,'_');
 a.href=URL.createObjectURL(blob);a.download=`racingmanager_${nm}_S${g.season}_R${Math.min((g.race||0)+1,g.races||10)}.json`;document.body.appendChild(a);a.click();
 setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
function importPick(slot){let f=document.getElementById('jfile');if(!f){f=document.createElement('input');f.type='file';f.id='jfile';f.accept='.json,application/json';f.style.display='none';document.body.appendChild(f)}
 f.value='';f.onchange=()=>{const fl=f.files&&f.files[0];if(fl)importFile(fl,slot)};f.click()}
function importFile(file,slot){const r=new FileReader();
 r.onerror=()=>alert('파일을 읽을 수 없습니다.');
 r.onload=()=>{let o;try{o=JSON.parse(r.result)}catch(e){alert('올바른 JSON 파일이 아닙니다.');return}
  const g=o&&o.game?o.game:o;
  if(!g||!Array.isArray(g.teams)||g.teams.length<2||typeof g.season!='number'||typeof g.race!='number'||!g.teams[0]||!g.teams[0].me||!Array.isArray(g.teams[0].drivers)){alert('이 게임의 저장 파일이 아닙니다.');return}
  if(saveTooNew(g)){alert(tooNewMsg(g));return}
  const m=g.teams[0];if(slotInfo(slot)&&!confirm(`슬롯 ${slot}의 저장 데이터를 "${E(m.name)}" (시즌 ${g.season}) 파일로 덮어쓸까요?`))return;
  try{localStorage.setItem(slotKey(slot),JSON.stringify(g))}catch(e){alert('브라우저 저장소에 쓰지 못했습니다. 저장 공간을 확인해 주세요.');return}
  CUR=slot;G=g;R=null;hub()};
 r.readAsText(file)}
function jsonCard(){const a=$('#app');if(!a)return;
 a.insertAdjacentHTML('beforeend',`<div class="card"><h3>JSON 저장 파일</h3><p class="mut">슬롯의 저장 데이터를 JSON 파일로 내려받거나, 내려받은 파일을 슬롯으로 불러올 수 있습니다. 다른 기기로 옮기거나 백업할 때 쓰세요. (게임 중에는 상단 메뉴의 📤 JSON 저장 / 📥 불러오기)</p><div class="row">${[1,2,3].map(i=>{const v=slotInfo(i);return`<div><b>슬롯 ${i}</b> <span class="mut">${v?E(v.n)+' · 시즌 '+v.s:'비어 있음'}</span><br><button ${v?'':'disabled'} onclick="exportJSON(${i})">📤 내보내기</button> <button onclick="importPick(${i})">📥 이 슬롯으로 불러오기</button></div>`}).join('')}</div></div>`)}

/* ---------- 세이브 정보 · 자동 백업 (Phase 0-C ④) ----------
   슬롯 화면 맨 아래 카드. 슬롯별 상태·버전과, 마이그레이션 때 자동으로 만들어진 백업('pwm_bak<cv>_<슬롯키>')을
   보여 주고 복원·삭제·원본 내려받기를 할 수 있다. */
const BAK_RE=/^pwm_bak(\d+)_(pwm1|pwm_s[23])$/;
const slotOfKey=k=>[1,2,3].find(i=>slotKey(i)===k);
function saveStat(raw){if(raw==null)return{st:'empty',kb:0};const kb=raw.length/1024;let g;
 try{g=JSON.parse(raw)}catch(e){return{st:'bad',kb}}
 if(!g||!Array.isArray(g.teams)||!g.teams[0])return{st:'bad',kb};
 return{st:saveTooNew(g)?'new':'ok',cv:g.cv,team:g.teams[0].name,season:g.season,race:g.race,races:g.races||10,kb}}
const svCv=v=>v==null?'표시 없음':'cv'+v;
const svWhat=x=>x.team?`${E(x.team)} · 시즌 ${x.season} · ${x.race>=x.races?'시즌 종료':'R'+(x.race+1)+'/'+x.races}`:'';
function listBackups(){const L=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i),m=BAK_RE.exec(k);if(m)L.push({k,cv:+m[1],slot:slotOfKey(m[2]),...saveStat(localStorage.getItem(k))})}}catch(e){}
 return L.sort((a,b)=>a.slot-b.slot||b.cv-a.cv)}
function saveInfoCard(){const a=$('#app');if(!a)return;
 let used=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^pwm/.test(k))used+=k.length+(localStorage.getItem(k)||'').length}}catch(e){}
 const ST={empty:'비어 있음',ok:'정상',new:'더 새 버전 — 열 수 없음',bad:'읽을 수 없음'};
 const rows=[1,2,3].map(i=>{let raw=null;try{raw=localStorage.getItem(slotKey(i))}catch(e){}const x=saveStat(raw);
  const act=x.st=='bad'?`<button onclick="saveRawDl(${i})">원본 내려받기</button> <button class="danger" onclick="delSlot(${i})">삭제</button>`:x.st=='new'?`<button onclick="saveRawDl(${i})">원본 내려받기</button>`:'';
  return`<tr><td>슬롯 ${i}<td${x.st=='bad'||x.st=='new'?' style="color:var(--bad)"':''}>${ST[x.st]}<td>${x.st=='empty'||x.st=='bad'?'–':svCv(x.cv)}<td>${svWhat(x)}<td>${x.kb?x.kb.toFixed(0)+'KB':''}<td>${act}</tr>`}).join('');
 const B=listBackups(),brows=B.map(b=>`<tr><td>슬롯 ${b.slot}<td>${svCv(b.cv)}<td>${b.st=='ok'||b.st=='new'?svWhat(b):'<span style="color:var(--bad)">읽을 수 없음</span>'}<td>${b.kb.toFixed(0)}KB<td><button ${b.st=='ok'?'':'disabled'} data-k="${b.k}" onclick="bakRestore(this.dataset.k)">복원</button> <button class="danger" data-k="${b.k}" onclick="bakDelete(this.dataset.k)">삭제</button></tr>`).join('');
 a.insertAdjacentHTML('beforeend',`<div class="card"><h3>세이브 정보 · 자동 백업</h3><p class="mut">이 게임의 세이브 형식은 <b>cv${SAVE_VERSION}</b>예요. 옛 버전 세이브를 불러와 변환할 때, 변환 직전의 원본이 자동 백업으로 한 번 남아요. 저장 공간 사용량 약 ${(used/1024).toFixed(0)}KB (브라우저 한도는 보통 5MB 안팎).</p>
 <div style="overflow:auto"><table class="rt rt2"><tr><th>슬롯<th>상태<th>버전<th>내용<th>크기<th></tr>${rows}</table></div>
 <h3 style="margin-top:12px">자동 백업 ${B.length}개</h3>${B.length?`<div style="overflow:auto"><table class="rt rt2"><tr><th>슬롯<th>원본 버전<th>내용<th>크기<th></tr>${brows}</table></div>`:'<p class="mut">자동 백업이 없어요. 옛 버전 세이브를 불러와서 변환될 때 자동으로 생겨요.</p>'}</div>`)}
function saveRawDl(i){let raw=null;try{raw=localStorage.getItem(slotKey(i))}catch(e){}if(raw==null)return;trkDownload(`racingmanager_slot${i}_raw.json`,raw)}
function bakDelete(k){const m=BAK_RE.exec(k);if(!m||!confirm(`슬롯 ${slotOfKey(m[2])}의 cv${m[1]} 백업을 삭제할까요? 되돌릴 수 없어요.`))return;
 try{localStorage.removeItem(k)}catch(e){}setup()}
function bakRestore(k){const m=BAK_RE.exec(k);if(!m)return;let raw=null,cur=null;const slot=slotOfKey(m[2]),sk=slotKey(slot);
 try{raw=localStorage.getItem(k);cur=localStorage.getItem(sk)}catch(e){}
 const b=saveStat(raw),c=saveStat(cur);if(b.st!='ok'){alert('이 백업은 읽을 수 없어 복원할 수 없어요.');return}
 const keepKey=c.st=='ok'&&c.cv>=2?'pwm_bak'+c.cv+'_'+sk:null,keep=keepKey&&keepKey!==k&&!localStorage.getItem(keepKey);
 const msg=`슬롯 ${slot}을(를) ${svCv(b.cv)} 백업으로 되돌릴까요?\n\n백업: ${b.team} · 시즌 ${b.season}\n`+(c.st=='empty'?'지금 슬롯은 비어 있어요.':`지금 슬롯: ${c.team||'읽을 수 없음'} · ${c.st=='ok'?'시즌 '+c.season:''}\n`+(keep?`현재 내용은 ${svCv(c.cv)} 백업으로 남겨 둘게요.`:'현재 내용은 사라져요 (같은 버전 백업이 이미 있거나 읽을 수 없는 데이터예요).'))+'\n\n되돌린 세이브는 다음에 불러올 때 현재 버전으로 다시 변환돼요.';
 if(!confirm(msg))return;
 try{if(keep)localStorage.setItem(keepKey,cur);localStorage.setItem(sk,raw)}catch(e){alert('브라우저 저장소에 쓰지 못했어요. 저장 공간을 확인해 주세요.');return}
 if(CUR===slot){G=null;R=null}setup()}

/* ---------- 기존 화면에 메뉴 연결 ---------- */
const _cal=calendar,_tr=transfer,_rd=rdView,_lv=lvUI,_res=results,_setup=setup;
calendar=function(sel){_cal(sel);injectNav('sched');trkCard(sel);try{schedLayout(sel)}catch(e){console.error(e)}};
transfer=function(){_tr();injectNav('drv','mkt')};
rdView=function(){_rd();injectNav('car','dev')};
lvUI=function(){_lv();injectNav('car','liv')};
results=function(){_res();try{repCard();
 /* 결과 화면 맨 위에 붙은 명성 카드를 오른쪽 열(정산 아래)로 옮긴다 */
 const c=$('#app').firstElementChild,col=document.querySelector('.res-main>.res-col:last-child');if(c&&col&&c.classList.contains('card'))col.insertBefore(c,col.children[1]||null)}catch(e){console.error(e)}};
setup=function(){_setup();jsonCard();saveInfoCard()};
