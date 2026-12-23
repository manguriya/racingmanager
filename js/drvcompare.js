/* S4-6 ① 드라이버 비교: 정보창(tlModal k='cmp', n='A|B'). 파악도에 따른 가림은 tlShow/tlCap 을 그대로 씀. 저장·밸런스에는 영향 없음 */
const cmpAll=()=>[['내 선수',ME().drivers],['다른 팀',G.teams.filter(t=>!t.me).flatMap(t=>t.drivers)],['자유계약',G.mk||[]]].map(([g,l])=>[g,l.filter(Boolean)]);
function cmpOpen(a){tlInit();const mine=ME().drivers.filter(Boolean).map(d=>d.name);a=a||mine[0];
  const b=mine.find(n=>n!==a)||cmpAll().flatMap(x=>x[1]).map(d=>d.name).find(n=>n!==a);tlModal('cmp',a+'|'+b)}
/* 범위끼리 겹치지 않을 때만 우세를 표시 (추정치로 승패를 단정하지 않음) */
const cmpWin=(a,b)=>a.unk||b.unk?0:a.lo>b.hi?1:b.lo>a.hi?2:0;
const cmpBar=(s,v,side)=>s.unk?'<span class="cbar unk"></span>':`<span class="cbar ${side}"><i style="width:${s.lo}%;background:${tlCol(v)}"></i>${s.hi>s.lo?`<em style="${side=='l'?'right':'left'}:${s.lo}%;width:${s.hi-s.lo}%"></em>`:''}</span>`;
function cmpHTML(n){const [na,nb]=n.split('|'),A=tlFindD(na),B=tlFindD(nb);if(!A||!B)return'<p>비교할 선수를 찾을 수 없습니다.</p>';prof(A);prof(B);
  const D=[A,B],db=D.map(d=>(G.db&&G.db.drv&&G.db.drv[d.name])||{});
  const sel=(i)=>`<select aria-label="비교할 선수 ${i+1}" data-cmpsel="${i}">${cmpAll().map(([g,l])=>`<optgroup label="${g}">${l.map(d=>`<option value="${E(d.name)}"${d===D[i]?' selected':''}${d===D[1-i]?' disabled':''}>${E(d.name)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const head=(d,i)=>{const t=tlTeamOf(d),k=tlK(d);return`<div class="cmph">${sel(i)}<div>${natTag(natOf(d))} ${d.age}세 · ${tlStage(d.age)}</div><div class="mut">${t?tlNl(t.name,'t'):'자유계약'} · 파악도 ${k}%</div>${!tlOwn(d)&&k<100?`<button ${ME().money<TLT.scout?'disabled':''} onclick="tlScout(this.dataset.n)" data-n="${E(d.name)}">스카우트 ${TLT.scout}💰</button>`:''}</div>`};
  const row=(label,a,b,w)=>`<div class="cmpr"><span class="${w==1?'win':''}">${a}</span><b>${label}</b><span class="${w==2?'win':''}">${b}</span></div>`;
  let na1=0,nb1=0;
  const stats=STAT_GROUPS.map(g=>`<h3>${g}</h3>`+STATS.filter(x=>x[2]==g).map(([key,label])=>{const s=D.map(d=>tlShow(d,key,d[key]??50)),w=cmpWin(s[0],s[1]);if(w==1)na1++;if(w==2)nb1++;
    const cell=i=>{const v=s[i].ex?D[i][key]??50:s[i].mid,num=tlRt(s[i]),bar=cmpBar(s[i],v,i?'r':'l');return i?bar+num:num+bar};
    return row(stIco(key)+label,cell(0),cell(1),w)}).join('')).join('');
  const sal=D.map(d=>tlShow(d,'sal',tlSal(d),.08).t),cap=D.map(d=>tlRt(tlCapOf(d,'pace')));
  const pro=typeof proOf=='function'?D.map(d=>Math.round(proOf(d.name))):[0,0];
  const rec=[['출전','r'],['우승','w'],['포디움','p'],['폴','pl'],['패스트랩','fl'],['득점','pts'],['챔피언','ch']].map(([l,k])=>{const a=db[0][k]||0,b=db[1][k]||0;return row(l,a,b,k=='r'?0:a>b?1:b>a?2:0)}).join('');
  return`<h2>드라이버 비교</h2><div class="cmp"><div class="cmpt">${head(A,0)}${head(B,1)}</div>
<p class="cmpsum">확실히 앞서는 능력치: <b>${na1}</b>개 대 <b>${nb1}</b>개 <span class="mut">범위가 겹치거나 미확인이면 세지 않습니다.</span></p>${stats}
<h3>계약 · 성장</h3>${row('속도 잠재력',cap[0],cap[1])}${row('성장 타입',tlGrow(A),tlGrow(B))}${row('몸값 (경기당)',sal[0],sal[1])}${row('남은 계약',tlTeamOf(A)?A.yrs+'년':'없음',tlTeamOf(B)?B.yrs+'년':'없음')}${pro[0]||pro[1]?row('이번 서킷 숙련도',pro[0],pro[1],pro[0]>pro[1]?1:pro[1]>pro[0]?2:0):''}
<h3>통산 기록</h3>${rec}</div>`}
document.addEventListener('change',e=>{const i=e.target.dataset&&e.target.dataset.cmpsel;if(i==null||!TLX.open)return;const n=TLX.open.n.split('|');n[+i]=e.target.value;tlModal('cmp',n.join('|'),true)});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-cmp]');if(b&&G)cmpOpen(b.dataset.cmp)});
