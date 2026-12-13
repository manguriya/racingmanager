/* UI-4 차량 데이터 화면 (참고 21): 내 차 2대의 상태 · 타이어 · 부품. 읽기 전용, 게임에 있는 값만 표시 */
const CD={timer:0};
const cdBar=(v,col)=>`<span style="display:inline-block;width:110px;height:8px;background:#1c2740;vertical-align:middle"><i style="display:block;height:8px;width:${Math.max(0,Math.min(100,v))}%;background:${col}"></i></span>`;
const cdCol=v=>v<PRT.fail?'#e5604d':v<PRT.slow?'#f5d142':'#4cc38a';
const cdRow=(n,v)=>`<div style="display:flex;justify-content:space-between;gap:8px"><span class="mut">${n}</span><span>${v}</span></div>`;
function cdTyre(c){const o=TIRE[c.tire].opt,t=R.tt,pen=tempPen(c.tire,t),state=!o||t==null?'–':t<o[0]?'낮음':t>o[1]?'높음':'적정';
  return cdRow('종류',tg(c)+' '+TIRE[c.tire].n+' · '+c.age+'랩 사용')+cdRow('남은 수명',cdBar(life(c),life(c)<25?'#e5604d':'#4cc38a')+' '+Math.round(life(c))+'%')+
   cdRow('예상 남은 랩',tyLeft(c))+cdRow('노면 온도',t==null?'–':Math.round(t)+'° ('+state+(o?' · 적정 '+o[0]+'~'+o[1]+'°':'')+')')+cdRow('온도 접지 손실',pen?'-'+(pen*100).toFixed(1)+'%':'없음')}
/* 최근 12랩 랩타임 막대: 길수록 느림 */
function cdLaps(c){const h=c.hist.slice(-12);if(!h.length)return'<p class="mut">랩 기록 대기 중</p>';const mn=Math.min(...h.map(x=>x.t)),mx=Math.max(...h.map(x=>x.t));
  return`<div style="display:flex;align-items:flex-end;gap:3px;height:48px">${h.map(x=>`<i title="L${x.l} ${ft(x.t)}" style="flex:1;max-width:18px;height:${12+(mx>mn?(x.t-mn)/(mx-mn):0)*36}px;background:${x.t==mn?'#b266ff':'#5a6a90'}"></i>`).join('')}</div><div class="mut">최근 ${h.length}랩 · 최고 ${ft(mn)}</div>`}
function cdCar(c,o){const air=(c.vis||0)>.2?'물보라 (시야 방해)':(c.tow||0)>.05?'슬립스트림':c.dirty>.05?'더티 에어':'클린 에어';
  const parts=c.pv?Object.keys(PRT.list).map(n=>{const v=c.pv[n],f=c.fl&&c.fl[n]||c.dnf&&n=='eng';return cdRow(PNK[n],cdBar(v,f?'#e5604d':cdCol(v))+' '+(f?'<b style="color:#e5604d">고장</b>':Math.floor(v)))}).join(''):'<p class="mut">출발 후 표시</p>';
  return`<div style="flex:1;min-width:280px"><h3>${c.code} <span class="mut">${c.drv.name}</span></h3>`+
   cdRow('상태',c.dnf?'리타이어':c.fin?'완주':c.ps?'피트':'P'+(o.indexOf(c)+1)+' · '+Math.round(c.v*1.8)+' km/h')+cdRow('간격',gapTx(c))+
   cdRow('에어로 · 공기',(c.xm?'X-모드':'Z-모드')+' · '+air)+cdRow('배터리',cdBar(c.bat,'#6fd3ff')+' '+Math.round(c.bat)+'%'+(c.ot?' · 사용 중':''))+
   '<h4>타이어</h4>'+cdTyre(c)+'<h4>부품 내구도</h4>'+parts+'<h4>랩타임 흐름</h4>'+cdLaps(c)+'</div>'}
function cdDraw(){const el=$('#cdc');if(!el)return;if(!$('#cdb')){cdClose();return}const o=order(),r=R.rubL||0;
  el.innerHTML=R.pl.map(c=>cdCar(c,o)).join('')+`<p class="mut" style="width:100%">트랙 고무 ${Math.round(r*100)}% · 마른 타이어 접지 +${evoGrip(r).toFixed(1)}%</p>`}
function cdClose(){clearInterval(CD.timer);const el=$('#cdp');if(el)el.remove()}
function cdToggle(){if($('#cdp'))return cdClose();stClose();const el=document.createElement('div');el.id='cdp';
  el.style.cssText='position:fixed;left:3%;right:3%;top:56px;max-height:75vh;overflow:auto;background:#131b2ef5;border:1px solid #2a3555;padding:12px;z-index:50';
  el.innerHTML='<div style="display:flex;justify-content:space-between"><b>차량 데이터</b><button onclick="cdClose()">✕</button></div><div id="cdc" style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start"></div>';
  document.body.appendChild(el);cdDraw();CD.timer=setInterval(cdDraw,500)}
