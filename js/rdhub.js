/* 차량 설계 화면 탭 구성 (다른 rdView 덧붙임이 모두 끝난 뒤 마지막에 실행)
   - 부품 개발 / 연구·풍동·규정 / 경쟁 비교 세 탭으로 나눠 세로 길이를 줄임
   - DZ(설계 중점)를 그리기 전에 미리 정해 parts.js 의 다시 그리기(카드·메뉴 중복 원인)를 막음 */
let RDTAB='dev';
function rdTab(k){RDTAB=k;rdHubShow()}
function rdHubShow(){const R=document.querySelector('#app .rdx');if(!R)return;
  R.querySelectorAll('[data-rdp]').forEach(e=>e.hidden=e.dataset.rdp!=RDTAB);
  R.querySelectorAll('.rdtabs button').forEach(b=>b.classList.toggle('on',b.dataset.k==RDTAB))}
function rdHub(){const R=document.querySelector('#app .rdx');if(!R||R.querySelector('.rdtabs'))return;
  const sum=R.querySelector(':scope>.rdx-sum'),dev=R.querySelector(':scope>.rdl'),cmp=R.querySelector(':scope>.rdl-low');
  if(!sum||!dev||!cmp)return;
  const info=document.createElement('div');info.className='rdinfo';info.dataset.rdp='info';
  R.querySelectorAll(':scope>.card').forEach(c=>info.append(c));
  dev.dataset.rdp='dev';cmp.dataset.rdp='cmp';R.append(info);
  const todo=info.querySelector('button[onclick^="doResearch"]:not([disabled])'),
    nav=document.createElement('div');nav.className='rdtabs';
  nav.innerHTML=[['dev','🚗 부품 개발'],['info','🔬 연구 · 풍동 · 규정'+(todo?'<i title="지금 할 수 있는 연구가 있어요"></i>':'')],['cmp','🆚 경쟁 팀 비교']]
    .map(([k,n])=>`<button data-k="${k}" onclick="rdTab('${k}')">${n}</button>`).join('');
  sum.after(nav);rdHubShow()}
{const rv=rdView;rdView=function(){
  if(!DZ){const m=ME(),k=Object.keys(PART)[0];DZ={k,mode:dzOld(m,k)?'up':'new',f:{...(m.foc&&m.foc[k]),_lv:rdFacLv(m)}}}
  rv.apply(this,arguments);rdHub()}}
