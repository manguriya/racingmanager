/* ---------- 드라이버 명성 · 등급 · 팬 수입 (Phase 1 ③) ----------
   d.fame = 명성 점수, d.fd = 직전 경기 변동. 숫자는 DF 한 곳에서 조정 */
const DF={t:[0,40,100,180,280,400,540,710,910,1150,1430,1760,2150,2610,3150,3790,4550,5450],max:7000,
 n:['연습생','신인','기대주','주목받는 신예','떠오르는 샛별','중위권 주자','포인트 헌터','실력파','포디엄 단골','팀 에이스','스타 드라이버','레이스 위너','타이틀 도전자','챔피언급','슈퍼스타','레전드','불멸의 레전드','GOAT'],
 pos:[35,24,18,12,10,8,6,5,4,3],pole:8,fl:6,come:2,comeMax:16,dnf:-6,spin:-3,pen:-2,title:[150,80,50],decay:.97,fan:.9};
const dfTier=v=>DF.t.reduce((k,t,i)=>v>=t?i:k,0);
/* 옛 세이브: 지금까지의 기록으로 시작 점수를 정한다 */
function dfGet(d){if(d.fame==null){const r=G.db&&G.db.drv&&G.db.drv[d.name];
  d.fame=Math.min(2600,Math.round(r?r.w*30+r.p*10+r.pts*.5+r.ch*150:Math.max(0,((d.pace||55)-55)*8)))}return d.fame}
function dfAdd(d,v){const o=dfGet(d);if(v>0)v=Math.round(v*Math.max(.6,1-.025*dfTier(o)));d.fame=Math.max(0,Math.min(DF.max,o+v));return d.fame-o}
const dfFan=d=>Math.round(dfTier(dfGet(d))*DF.fan);
const dfSpon=()=>1+Math.max(...ME().drivers.map(d=>dfTier(dfGet(d))))*.01;
EV.on('race:spin',function dfSpin(e){if(R)(R.spins||={})[e.num]=(R.spins[e.num]||0)+1},0,'드라이버 명성: 스핀 기록');
EV.on('race:result',function dfRace(){const fl=R.cars.filter(c=>c.best).sort((a,b)=>a.best-b.best)[0];
 R.cars.forEach((c,g)=>{const p=R.fin.indexOf(c)+1;let v=p?(DF.pos[p-1]||1):DF.dnf;
  if(g==0)v+=DF.pole;if(c===fl)v+=DF.fl;if(p&&g+1-p>=4)v+=Math.min(DF.comeMax,(g+1-p)*DF.come);
  v+=((R.spins||{})[c.num]||0)*DF.spin+R.rcl.filter(x=>x.c===c&&(x.s||x.k)).length*DF.pen;
  c.drv.fd=dfAdd(c.drv,v)})},50,'드라이버 명성 변동');
EV.on('settle:income',function dfIncome(e){ME().drivers.forEach(d=>{const v=dfFan(d);if(v)e.add('드라이버 팬 수입 ('+d.name+' · '+DF.n[dfTier(d.fame)]+')',v,'fan')})},50,'드라이버 팬 수입');
EV.on('race:settle',function dfTitle(e){if(!e.last)return;G.teams.flatMap(t=>t.drivers).sort((a,b)=>b.pts-a.pts).slice(0,3).forEach((d,i)=>dfAdd(d,DF.title[i]));save()},50,'드라이버 타이틀 명성');
/* 시즌이 바뀔 때: 명성 감쇠, 재계약 대상은 등급만큼 급여 요구 상승 */
{const f=nextSeason;nextSeason=function(){G.teams.forEach(t=>t.drivers.forEach(d=>{d.fame=Math.round(dfGet(d)*DF.decay);d.fd=0;if(t.me&&d.yrs<=1&&d.sal)d.sal=Math.round(d.sal*(1+dfTier(d.fame)*.015))}));return f.apply(this,arguments)}}
function dfCard(){const a=$('#app');if(!a)return;const bar=d=>{const v=dfGet(d),k=dfTier(v),nx=DF.t[k+1];
  return`<div style="margin-bottom:10px"><b>${d.name}</b> <span class="rb t${k}">${DF.n[k]}</span> <span class="mut">${k+1}/${DF.t.length}단계 · ${fmtN(v)}점${d.fd?' (직전 '+(d.fd>0?'+':'')+d.fd+')':''}</span><div class="rbar"><i style="width:${nx?Math.round((v-DF.t[k])/(nx-DF.t[k])*100):100}%"></i></div><span class="mut">${nx?'다음 '+DF.n[k+1]+'까지 '+fmtN(nx-v):'최고 등급'} · 경기당 팬 수입 +${dfFan(d)}💰</span></div>`};
 const top=G.teams.flatMap(t=>t.drivers.map(d=>({d,t}))).sort((x,y)=>dfGet(y.d)-dfGet(x.d)).slice(0,10);
 a.insertAdjacentHTML('beforeend',`<div class="card"><h3>⭐ 드라이버 명성</h3><div class="fmg">${ME().drivers.map(bar).join('')}</div><p class="mut">가장 높은 드라이버 등급에 따라 새 스폰서 계약금 +${Math.round((dfSpon()-1)*100)}%</p>
 <details><summary>명성 순위 TOP 10</summary><table class="rt">${top.map((x,i)=>`<tr class="${x.t.me?'me':''}"><td>${i+1}<td>${x.d.name}<td>${tNm(x.t)}<td><span class="rb t${dfTier(x.d.fame)}">${DF.n[dfTier(x.d.fame)]}</span><td>${fmtN(x.d.fame)}`).join('')}</table></details>
 <details><summary>전체 등급표</summary><table class="rt">${DF.t.map((v,i)=>`<tr><td><span class="rb t${i}">${DF.n[i]}</span><td>${fmtN(v)}점<td>팬 +${Math.round(i*DF.fan)}`).join('')}</table></details></div>`)}
{const f=viewDrivers;viewDrivers=function(){f.apply(this,arguments);try{dfCard()}catch(e){console.error(e)}}}
