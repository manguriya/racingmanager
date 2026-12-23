/* ---------- 선수 목록 · 순위표의 이름 옆 명성 등급 배지 ----------
   표 칸(td) · 선수 제목(h2)에 나오는 드라이버 이름 뒤에 붙인다. 문장(소식 · 수입 내역 등)에는 붙이지 않는다.
   색은 기존 .rb.t0~t17, 이름은 fame.js 의 DF.n */
(function(){
  function run(){if(typeof G=='undefined'||!G||!G.teams||typeof DF=='undefined')return;
    const M=new Map([...G.teams.flatMap(t=>t.drivers),...(G.mk||[])].filter(Boolean).map(d=>[d.name,d]));
    const add=(box,after,name)=>{const d=M.get(name);if(!d||box.querySelector('.fmb')||box.textContent.split(name)[0].includes('('))return;/* 괄호 안에 이름이 있는 문장은 제외 */
      const k=dfTier(dfGet(d)),row=box.closest('tr')||box;
      if([...row.querySelectorAll('.rb')].some(e=>e.textContent==DF.n[k]))return;/* 이미 등급 칸이 있는 표 */
      const b=document.createElement('span');b.className='rb fmb t'+k;b.textContent=DF.n[k];b.title=`명성 ${k+1}/${DF.t.length}단계 · ${fmtN(dfGet(d))}점`;after.after(b)};
    document.querySelectorAll('.nl[data-k="d"]').forEach(s=>{const box=s.closest('td,h2');if(box&&!box.classList.contains('mut'))add(box,s,s.dataset.n)});
    document.querySelectorAll('td:not(.mut)').forEach(td=>{let n=td.firstChild;if(n&&n.nodeName=='B')n=n.firstChild;/* 결과표는 <b>이름</b> */
      if(n&&n.nodeType==3&&M.has(n.nodeValue.trim()))add(td,n,n.nodeValue.trim())})}
  const obs=new MutationObserver(()=>{try{run()}catch(e){console.error(e)}});
  obs.observe(document.body,{childList:true,subtree:true});
})();
