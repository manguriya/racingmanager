/* ---------- 📻 피트 월 ----------
   레이스 중 팀 감독·레이스 엔지니어 자리: 무전 지시 · 실시간 데이터 · 기상 레이더.
   지시는 아래쪽 조작판과 같은 값(c.pit · c.nt · c.mode · c.em)을 바꾼다 → 시뮬레이션 규칙·세이브 변경 없음.
   트랙 위의 피트 월 부스 그림은 js/render.js(pitWallStand) */
const PW={timer:0,tab:'cmd',max:60};
const pwLog=(who,t)=>{if(!R)return;(R.pwL||=[]).unshift({lap:Math.max(1,Math.min(LAPS,R.lead)),who,t});if(R.pwL.length>PW.max)R.pwL.pop();pwRadio()};
/* 중계·엔지니어 메시지 중 우리 팀 것(세이프티카는 전체)을 무전 기록에 모은다 */
for(const n of RACE_EV)EV.on(n,d=>{if(R&&d&&d.msg&&(d.me||n==='race:sc'))pwLog(d.kind==='radio'?'엔지니어':'레이스 컨트롤',d.msg.replace('📻 ',''))},0,'피트 월 무전 기록');
/* 드라이버가 먼저 거는 무전: 랩이 바뀔 때 점검 (타이어 · 비) */
{const f=step;step=function(dt){const r=f.apply(this,arguments);
  if(R&&!R.done&&R.pl)for(const c of R.pl)if(!c.dnf&&!c.fin&&!c.ps&&c.lap!==c.pwLap){c.pwLap=c.lap;const k=c.stops+c.tire,who=c.code+' (드라이버)';
   if(life(c)<30&&c.pwTyre!==k){c.pwTyre=k;pwLog(who,'타이어가 끝나가요. 언제 들어가죠?')}
   const wet=c.tire==='I'||c.tire==='W';if(R.rain>.12&&!wet&&c.pwWet!==k){c.pwWet=k;pwLog(who,'노면이 젖었어요. 미끄러워요!')}
   else if(R.rain<.03&&wet&&c.pwDry!==k){c.pwDry=k;pwLog(who,'노면이 말라가요. 타이어가 과열돼요.')}}
  return r}}
/* 다음 피트 입구를 이번 랩에 지날 수 있는지 */
const pwThisLap=c=>((c.d%TL)+TL)%TL<TL+pitG().a-54/GS;
function pwCmd(i,k,v){const c=R&&R.pl[i];if(!c)return;const me='피트 월 → '+c.code,dr=c.code+' (드라이버)';
  if(c.dnf||c.fin){pwLog(dr,c.dnf?'차가 멈췄어요.':'체커기 받았어요. 수고했어요!');return}
  if(k==='box'){if(c.ps){pwLog(dr,'이미 피트 레인이에요.');return}c.pit=true;pwLog(me,'박스, 박스! '+TIRE[c.nt].n+' 준비됐다.');
    pwLog(dr,Math.floor(Math.max(0,c.d)/TL)+1>=endL(c)?'마지막 랩이에요, 그냥 달릴게요.':pwThisLap(c)?'알겠어요, 이번 랩에 들어갈게요.':'입구를 지났어요. 다음 랩에 들어갈게요.')}
  else if(k==='stay'){if(c.ps){pwLog(dr,'이미 피트 레인이에요.');return}c.pit=false;pwLog(me,'스테이 아웃, 스테이 아웃.');pwLog(dr,life(c)<30?'알겠어요… 타이어가 많이 닳았어요.':'알겠어요, 계속 달릴게요.')}
  else if(k==='nt'){if(!tsHas(c,v)){pwLog(me,TIRE[v].n+' 세트가 남아 있지 않아요.');pwLog(dr,'다른 타이어로 골라 주세요.');return}c.nt=v;pwLog(me,'다음 타이어는 '+TIRE[v].n+'.');pwLog(dr,'확인.')}
  else if(k==='mode'){c.mode=v;if(c.nuSv)c.nuSv.mode=v;pwLog(me,{push:'푸시! 지금부터 밀어붙여.',norm:'균형 있게 가자.',def:'뒤차 막아! 라인 지켜.',save:'타이어 아껴서 달려.'}[v]);pwLog(dr,v==='push'?(life(c)<35?'해볼게요, 타이어는 얼마 안 남았어요.':'좋아요, 갑니다!'):v==='save'?'알겠어요, 관리할게요.':v==='def'?'알겠어요, 안쪽을 지킬게요.':'확인.')}
  else if(k==='em'){c.em=v;if(c.nuSv)c.nuSv.em=v;pwLog(me,'에너지 모드 '+{auto:'자동',atk:'공격',str:'부스트',off:'충전'}[v]+'.');pwLog(dr,'확인, 배터리 '+Math.round(c.bat)+'%.')}
  else if(k==='gap'){/* 조작판과 같은 간격 계산(gapTx)을 그대로 읽어 준다 */
    pwLog(me,'현재 P'+(order().indexOf(c)+1)+'. 간격 '+(c.ps?'피트 레인 안':gapTx(c).replace(/<[^>]+>/g,''))+', 타이어 '+Math.round(life(c))+'%.');pwLog(dr,'고마워요.')}
  pwDraw()}
function pwRadio(){const el=$('#pwr');if(!el)return;const L=(R&&R.pwL)||[];
  el.innerHTML=L.map(m=>`<div class="pwm" style="border-color:${m.who.startsWith('피트 월')?'#ffb43a':'#6fd3ff'}"><span class="mut">L${m.lap}</span> <b style="color:${m.who.startsWith('피트 월')?'#ffb43a':m.who.includes('드라이버')?'#6fd3ff':'#9fb0c8'}">${E(m.who)}</b> ${E(m.t)}</div>`).join('')||'<p class="mut">아직 교신이 없어요</p>'}
const pwBtn=(i,k,v,t)=>`<button data-pw="${i}.${k}.${v}" onclick="pwCmd(${i},'${k}','${v}')" style="padding:4px 9px;font-size:12px">${t}</button>`;
const pwRow=(l,h)=>`<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:5px"><span class="mut" style="width:44px">${l}</span>${h}</div>`;
/* ---------- 🤝 팀 오더 (S3-2) ----------
   R.tord = 'free'(기본) | 'hold'(순위 유지) | 'swap'(자리 교환). 내 팀 두 차에만 적용, 세이브 없음. 드라이버는 항상 따름(불이행은 S3-3) */
const pwOrd=()=>R.tord||'free';
const pwSay=(t,sec)=>rEv('race:msg',null,{kind:'order',mine:true},'팀 오더: '+t,sec);
function pwOrder(k){if(!R||R.done||R.pl.length<2)return;const[a,b]=R.pl,me='피트 월 → '+a.code+'·'+b.code;
  if(a.dnf||a.fin||b.dnf||b.fin)return;
  const o=order(),f=o.indexOf(a)<o.indexOf(b)?a:b,r=f===a?b:a;
  if(pwOrd()===k)return;
  R.pl.forEach(c=>{c.toY=null;c.toYt=0});R.tord=k;
  if(k==='free'){pwLog(me,'자유 경쟁이다. 깨끗하게 싸워.');pwSay('자유 경쟁',5)}
  else if(k==='hold'){pwLog(me,'순위 유지. 팀 동료와는 싸우지 마.');pwSay('순위 유지 ('+f.code+' 앞 · '+r.code+' 뒤)',5)}
  else{f.toY=r;f.ys=f.off>=0?1:-1;pwLog('피트 월 → '+f.code,r.code+' 가 붙으면 비켜 줘.');pwSay(f.code+' → '+r.code+' 자리 교환',5)}
  pwLog(f.code+' (드라이버)','확인.');pwDraw()}
function pwSwapEnd(c,a,ok){if(!R||R.tord!=='swap')return;R.tord=ok?'hold':'free';
  pwSay(ok?'교환 완료, '+a.code+' 앞으로 · 이후 순위 유지':'교환 실패, 자유 경쟁으로',6);pwDraw()}
const pwOrdHTML=()=>`<div class="mut" style="margin:0 0 4px">🤝 팀 오더 <span id="pwoT"></span></div><div class="dkb">${[['free','자유 경쟁'],['hold','순위 유지'],['swap','자리 교환']].map(([k,t])=>`<button data-pwo="${k}" onclick="pwOrder('${k}')">${t}</button>`).join('')}</div>`;
function pwOrdDraw(el){if(R.pl.length<2)return;const o=pwOrd(),off=R.done||R.pl.some(c=>c.dnf||c.fin),y=R.pl.find(c=>c.toY);
  el.querySelectorAll('[data-pwo]').forEach(b=>{b.classList.toggle('on',b.dataset.pwo===o);b.disabled=off});
  const t=$('#pwoT');if(t)t.textContent='· '+(off?'지금은 지시할 수 없어요':o==='hold'?'두 차 사이 추월 안 함':o==='swap'&&y?y.code+' 가 '+y.toY.code+' 에게 양보':'지시 없음')}
function pwCmdHTML(){return pwOrdHTML()+'<div class="dkb">'+R.pl.map((c,i)=>pwBtn(i,'gap','','📻 '+c.code+' 상황 전달')).join('')+'</div><div id="pwr"></div>'}
function pwData(o){const me=R.pl.find(c=>c===R.sel)||R.pl[0];
  return`<p class="mut" style="margin:0 0 6px">Δ = 직전 랩을 ${E(me.code)} 와 비교 (<span style="color:#e5604d">−는 상대가 더 빠름</span>) · 순위표에서 내 드라이버를 누르면 기준이 바뀌어요</p><table class="rt" style="width:100%"><tr><th>P<th>드라이버<th>직전<th>Δ<th>베스트<th>타이어<th>피트</tr>${o.map((c,i)=>{const d=c!==me&&c.last&&me.last?(c.last-me.last)*K:null;
   return`<tr class="${c.pl?'me':''}"><td>${i+1}<td><span class="dot" style="background:${c.team.color}"></span> ${c.code}<td>${c.dnf?'DNF':c.last?ft(c.last):'–'}<td style="color:${d<0?'#e5604d':'#4cc38a'}">${d==null?'':(d>0?'+':'')+d.toFixed(2)}<td>${c.best?ft(c.best):'–'}<td>${tg(c)} ${Math.round(life(c))}%<td>${c.stops}</tr>`}).join('')}</table>`}
function pwWx(){const l0=Math.max(1,Math.min(LAPS,R.lead)),L=[];for(let l=l0;l<=Math.min(LAPS,l0+7);l++)L.push(l);const w=wxInfo(),
  next=L.find(l=>l>l0&&!!wetTyre(G.plan[l-1]||0)!==!!wetTyre(R.rain));
  return`<p style="margin:0 0 6px">현재 <b>${WX(R.rain,R.cl)}</b>${R.rain>.03?' · '+mmFmt(wxMM(R.rain)):''} · 노면 <b>${Math.round(R.tt)}°</b></p>
  <p style="margin:0 0 8px">${next?`<b style="color:#f5d142">⚠ 랩 ${next}쯤 ${wetTyre(G.plan[next-1]||0)?'비 — '+TIRE[wetTyre(G.plan[next-1])].n+' 타이어 검토':'노면이 마를 예보 — 슬릭 타이어 검토'}</b>`:'<span class="mut">앞으로 몇 랩은 타이어를 바꿀 만한 날씨 변화 예보가 없어요</span>'}</p>
  <table class="rt" style="width:100%"><tr><th>랩<th>날씨<th>강수<th>노면</tr>${L.map(l=>{const v=G.plan[l-1]||0,x=WXL[wxLvF(l)];return`<tr class="${l===l0?'me':''}"><td>${l}<td>${x.ic} ${x.n}<td>${v?mmFmt(wxMM(v)):'–'}<td>${Math.round(wxFore(l))}°</tr>`}).join('')}</table>
  <p class="mut">예보가 틀릴 확률 약 ${w.e}% · 기상 레이더 Lv ${w.lv}</p>`}
function pwDraw(){const el=$('#pwp');if(!el)return;if(!R||!$('#pwb')){pwClose();return}
  for(const k of['cmd','data','wx']){$('#pwt_'+k).classList.toggle('on',PW.tab===k);$('#pwv_'+k).style.display=PW.tab===k?'':'none'}
  if(PW.tab==='cmd'){pwOrdDraw(el);const o=order();R.pl.forEach((c,i)=>{const d=$('#pwd'+i);if(d)d.innerHTML=`<span class="mut">${c.dnf?'리타이어':c.fin?'완주':c.ps?'피트 작업 중':'P'+(o.indexOf(c)+1)+' · 랩 '+c.lap}</span> · 타이어 ${lifeTx(life(c))} (${tyLeft(c)}) · 세트 ${tsRaceTx(c)} · 배터리 ${Math.round(c.bat)}% · 간격 ${gapTx(c)}${c.pit?' · <b style="color:#ffb43a">피트인 예약</b>':''}`;
     el.querySelectorAll(`[data-pw^="${i}."]`).forEach(b=>{const[,k,v]=b.dataset.pw.split('.');b.classList.toggle('on',k==='box'?!!c.pit:k==='nt'?c.nt===v:k==='mode'?c.mode===v:k==='em'?c.em===v:false);b.disabled=!!(c.fin||c.dnf)})})}
  else if(PW.tab==='data')$('#pwv_data').innerHTML=pwData(order());
  else $('#pwv_wx').innerHTML=pwWx()}
/* 카메라를 우리 팀 피트 월로 */
function pwLook(){const c=R.pl[0],p=pt(boxS(c),47);setCam(false);R.zoom=$('#cv').width/(520*R.fs);clampCam();R.cx=p[0];R.cy=p[1];clampCam()}
function pwClose(){clearInterval(PW.timer);const el=$('#pwp');if(el)el.remove()}
function pwToggle(){if($('#pwp'))return pwClose();const el=document.createElement('div');el.id='pwp';
  el.style.cssText='position:fixed;right:8px;top:var(--ht,56px);width:430px;max-width:calc(100vw - 16px);max-height:calc(100vh - var(--ht,56px) - 8px);overflow:auto;box-sizing:border-box;background:#131b2ef5;border:1px solid #2a3555;border-radius:10px;padding:10px;z-index:40;font-size:12px';
  el.innerHTML=`<div class="dkh"><b style="font-size:14px">📻 피트 월</b><span style="flex:1"></span><button onclick="pwLook()" title="트랙에서 우리 팀 피트 월 보기">🎥 위치</button><button onclick="pwClose()">✕</button></div>
  <div class="dkb">${[['cmd','무전'],['data','실시간 데이터'],['wx','기상 레이더']].map(([k,n])=>`<button id="pwt_${k}" onclick="PW.tab='${k}';pwDraw()">${n}</button>`).join('')}</div>
  <div id="pwv_cmd">${pwCmdHTML()}</div><div id="pwv_data"></div><div id="pwv_wx"></div>`;
  document.body.appendChild(el);pwRadio();pwDraw();PW.timer=setInterval(pwDraw,500)}
