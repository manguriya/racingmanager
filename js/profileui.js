/* ---------- 선수·팀 정보창 배치 : 머리말 + 요약 + 탭 ----------
   기존 tlDrvHTML·tlTeamHTML 결과를 h3 제목 단위로 다시 묶기만 한다(계산·저장 변경 없음).
   선수 '능력치' 탭은 능력치 바로 아래에 성장 그래프. 이 파일을 files.js 에서 빼면 예전 배치로 돌아간다. */
const PU_TABS={d:[['ab','능력치'],['trk','서킷 숙련도'],['rec','기록']],t:[['main','드라이버 · 차량'],['ops','크루 · 시설'],['rec','기록']]};
const PU={d:'ab',t:'main'};
function puTabOf(k,title){
  if(k=='d')return/성장/.test(title)?'ab':/서킷/.test(title)?'trk':/통산|최근|시즌별/.test(title)?'rec':'ab';
  return/피트|스태프/.test(title)?'ops':/통산|최근|시즌|드라이버 기록/.test(title)?'rec':'main'}
function puLayout(k,html){const box=document.createElement('template');box.innerHTML=html;const root=box.content;
  root.querySelectorAll('.rpb').forEach(e=>e.replaceWith(...e.childNodes));
  const nodes=[...root.children],first=nodes.findIndex(e=>e.tagName=='H3');if(first<0)return html;
  const head=nodes.slice(0,first),sec=[];let foot=null,cur;
  for(const e of nodes.slice(first)){if(e.tagName=='P'&&e.querySelector('[data-cmp]'))foot=e;else if(e.tagName=='H3')sec.push(cur={t:e.textContent,el:[e]});else if(e.textContent.startsWith('아직 출전 기록'))sec.push({t:'통산 기록',el:[e]});else cur.el.push(e)}
  /* 이름·소속 줄은 얼굴 옆으로 */
  const hm=head[0]&&head[0].classList.contains('brhd')&&head[0].querySelector('.brhm'),h2=head.find(e=>e.tagName=='H2');
  if(hm&&h2){const i=head.indexOf(h2),meta=head[i+1]&&head[i+1].matches('p.mut')?head[i+1]:null;
    if(k=='d'){const s=hm.lastElementChild;if(s&&s.tagName=='SPAN')s.remove()}
    hm.prepend(...[h2,meta].filter(Boolean))}
  const ord=s=>/능력치/.test(s.t)?0:/성장/.test(s.t)?1:2;sec.sort((a,b)=>ord(a)-ord(b));
  const tabs=PU_TABS[k].map(([id,n])=>({id,n,s:sec.filter(s=>puTabOf(k,s.t)==id)})).filter(x=>x.s.length);
  const on=tabs.some(x=>x.id==PU[k])?PU[k]:tabs[0].id;
  const out=document.createElement('div');out.className='pu pu-'+k;out.append(...head.filter(e=>e.parentNode===root));
  if(tabs.length>1)out.insertAdjacentHTML('beforeend',`<div class="pu-tabs" role="tablist">${tabs.map(x=>`<button role="tab" data-pu="${k}:${x.id}" aria-selected="${x.id==on}">${x.n}</button>`).join('')}</div>`);
  for(const x of tabs){const p=document.createElement('div');p.dataset.pane=x.id;p.hidden=x.id!=on;
    for(const s of x.s){const d=document.createElement('section');d.append(...s.el);p.append(d)}out.append(p)}
  if(foot)out.append(foot);return out.outerHTML}
{const f=tlDrvHTML;tlDrvHTML=function(n){const h=f.apply(this,arguments);try{return puLayout('d',h)}catch(e){console.error(e);return h}}}
{const f=tlTeamHTML;tlTeamHTML=function(n){const h=f.apply(this,arguments);try{return puLayout('t',h)}catch(e){console.error(e);return h}}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pu]');if(!b)return;const[k,id]=b.dataset.pu.split(':'),root=b.closest('.pu');PU[k]=id;
  root.querySelectorAll('[data-pu]').forEach(x=>x.setAttribute('aria-selected',x===b));root.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!=id)});
