/* S4-6 ② 선수 프로필: 정보창에 서킷 숙련도 · 능력치 성장 그래프. 시즌별 경력 표는 recpop.js 가 담당.
   저장 필드 d.gh(없으면 그때부터 쌓음): [시즌, 라운드, TLT.ST 순서 능력치…], 내 선수만 최근 60경기. 밸런스 영향 없음 */
const GH_MAX=60;
EV.on('race:finish',function ghRecord(){const m=ME();if(!m)return;let add=false;
  for(const d of m.drivers){if(!d)continue;prof(d);const h=d.gh||=[],r=G.race+1,row=[G.season,r,...TLT.ST.map(k=>d[k]??50)],z=h[h.length-1];
    if(z&&z[0]==G.season&&z[1]==r)h[h.length-1]=row;else h.push(row);
    if(h.length>GH_MAX)h.splice(0,h.length-GH_MAX);add=true}
  if(add)save()},500,'선수 성장 기록');
function pfGraph(d){const h=d.gh||[];
  if(h.length<2)return`<h3>📉 성장 그래프</h3><p class="mut">경기를 ${2-h.length}번 더 치르면 그래프가 나타납니다.</p>`;
  const avg=h.map(x=>x.slice(2).reduce((a,v)=>a+v,0)/(x.length-2)),pace=h.map(x=>x[2+TLT.ST.indexOf('pace')]),all=[...avg,...pace],
    lo=Math.floor(Math.min(...all))-2,hi=Math.ceil(Math.max(...all))+2,X=i=>2+i*(576/(h.length-1)),Y=v=>112-(v-lo)/(hi-lo)*100,
    line=(a,c)=>`<polyline fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" points="${a.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}"/>`,
    a=h[0],z=h[h.length-1],
    ch=TLT.ST.map((k,i)=>[TLN[k],z[i+2]-a[i+2]]).filter(x=>x[1]).map(([n,v])=>`<span class="${v>0?'up':'dn'}">${n} ${v>0?'+':''}${v}</span>`).join(' ');
  return`<h3>📉 성장 그래프 <span class="mut">최근 ${h.length}경기</span></h3>
<p class="pfk"><span style="color:#6fd3ff">━ 종합 평균 ${avg[0].toFixed(1)} → ${avg[avg.length-1].toFixed(1)}</span><span style="color:#ffc857">━ 속도 ${pace[0]} → ${pace[pace.length-1]}</span></p>
<svg class="pfg" viewBox="0 0 580 124" preserveAspectRatio="none" role="img" aria-label="종합 평균과 속도의 변화"><path d="M2 12H578M2 112H578" stroke="currentColor" opacity=".15"/>${line(avg,'#6fd3ff')}${line(pace,'#ffc857')}</svg>
<div class="pfx mut"><span>S${a[0]} R${a[1]}</span><span>세로 범위 ${lo}~${hi}</span><span>S${z[0]} R${z[1]}</span></div>
<p class="pfc">${ch||'<span class="mut">이 기간에 변한 능력치가 없습니다.</span>'}</p>`}
function pfTracks(name){const L=Object.keys(proData().t).map(id=>({n:trk(id).n,v:Math.round(proOf(name,id))})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  return L.length?`<h3>🗺️ 서킷 숙련도 <span class="mut">시즌이 지나면 줄어듭니다</span></h3><div class="pft">${L.map(x=>`<div><span>${E(x.n)}</span><span class="bar"><i style="width:${x.v}%;background:#6fd3ff"></i></span><b>${x.v}</b></div>`).join('')}</div>`:''}
{const f=tlDrvHTML;tlDrvHTML=function(name){let h=f.apply(this,arguments);try{const d=tlFindD(name),add=(d&&tlOwn(d)?pfGraph(d):'')+pfTracks(name);if(!add)return h;const i=h.lastIndexOf('<p><button');return i>=0?h.slice(0,i)+add+h.slice(i):h+add}catch(e){console.error(e);return h}}}
