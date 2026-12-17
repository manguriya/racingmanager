/* UI-4 앞뒤 간격 그래프 — 결승선 통과 시각(hist.at) 차이로 계산. meta.js 의 그래프 함수를 감싼다 */
GT.push(['int','앞뒤 간격']);
/* 앞뒤 간격은 두 명까지: 직접 골랐으면 고른 순서의 앞 두 명, 아니면 내 팀 */
const intCars=()=>R.gpick?grCars().slice(0,2):R.pl;
const INTG={max:10,ot:1,front:'#ff9a4d',back:'#6fd3ff'};
/* 랩 l 에서 c 의 바로 앞(dir=-1)/뒤(dir=1) 차: {c, s(초)} 또는 null */
function intAt(c,l,dir){const me=c.hist.find(h=>h.l==l);if(!me)return null;let best=null;
 R.cars.forEach(o=>{if(o===c)return;const h=o.hist.find(h=>h.l==l);if(!h)return;const s=(h.at-me.at)*dir*K;
  if(s>=0&&(!best||s<best.s))best={c:o,s}});return best}
{const sc=showChart,rt=resTable,rv=resVal;
showChart=function(cv,lg,tab,cars){if(tab!='int')return sc(cv,lg,tab,cars);
 const series=[];intCars().forEach((c,i)=>[[-1,'앞차',INTG.front],[1,'뒤차',INTG.back]].forEach(([dir,n,col])=>series.push({
  name:c.code+' '+n+(i?' (점선)':''),col,dash:i?[6,4]:null,pred:true,
  pts:c.hist.map(h=>{const g=intAt(c,h.l,dir);return g?[h.l,Math.min(g.s,INTG.max)]:null}).filter(Boolean)})));
 if(series.some(s=>s.pts.length))series.push({name:'오버테이크 기준 '+INTG.ot+'초',col:'#8a97b0',dash:[2,4],pred:true,nodots:true,pts:[[1,INTG.ot],[LAPS,INTG.ot]]});
 chart($(cv),series,{xmax:LAPS,rain:R.plan,ymin:0,fmt:v=>v.toFixed(1)+'s'});
 $(lg).innerHTML=series.map(s=>`<span style="margin-right:12px"><i style="display:inline-block;width:14px;height:3px;background:${s.col};vertical-align:middle;margin-right:4px"></i>${s.name}</span>`).join('')+`<span class="mut" style="font-size:12px">${INTG.max}초 이상은 ${INTG.max}초로 표시${R.gpick&&R.gpick.length>2?' · 고른 선수 중 앞의 2명만 표시':''}</span>`};
const cell=(c,l,dir)=>{const g=intAt(c,l,dir);return g?g.c.code+' '+g.s.toFixed(1)+'s':'–'};
resTable=function(t){if(t!='int')return rt(t);const el=$('#rtab');if(!el)return;
 el.innerHTML=`<table class="rt"><tr><th>드라이버${Array.from({length:LAPS},(_,i)=>`<th>L${i+1}`).join('')}</tr>${intCars().map(c=>[[-1,'앞차'],[1,'뒤차']].map(([d,n])=>`<tr class="me"><td><b>${c.code}</b> ${n}${Array.from({length:LAPS},(_,i)=>`<td style="text-align:right">${cell(c,i+1,d)}`).join('')}</tr>`).join('')).join('')}</table>`};
resVal=function(t,l){if(t!='int')return rv(t,l);
 return`<b>랩 ${l}</b> · `+intCars().map(c=>`<b>${c.code}</b> 앞 ${cell(c,l,-1)} / 뒤 ${cell(c,l,1)}`).join(' · ')};
}
