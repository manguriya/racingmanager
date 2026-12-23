/* ---------- 선수 목록 · 순위표의 '명성' 칸 ----------
   머리글에 '이름' · '드라이버' · '선수' 칸이 있는 표는 그 오른쪽에 '명성' 칸을 따로 만든다 (이름이 두 줄이 되지 않게).
   표가 아닌 선수 제목(h2)에는 이름 뒤에 배지. 색은 기존 .rb.t0~t17, 이름은 fame.js 의 DF.n.
   tsort.js(다음 화면 갱신 때 실행)보다 먼저 칸을 넣는다. data-sv = 등급 번호(정렬용) */
(function(){
  function badge(d){const k=dfTier(dfGet(d)),b=document.createElement('span');b.className='rb fmb t'+k;b.textContent=DF.n[k];
    b.title=`명성 ${k+1}/${DF.t.length}단계 · ${fmtN(dfGet(d))}점`;return b}
  function run(){if(typeof G=='undefined'||!G||!G.teams||typeof DF=='undefined')return;
    const M=new Map([...G.teams.flatMap(t=>t.drivers),...(G.mk||[])].filter(Boolean).map(d=>[d.name,d])),
      names=[...M.keys()].sort((a,b)=>b.length-a.length),find=c=>M.get(names.find(n=>c.textContent.includes(n)));
    document.querySelectorAll('table:not([data-fame])').forEach(t=>{const R=[...t.rows];if(R.length<2||t.matches('.ptb')||t.closest('.res-rc'))return;
      const H=[...R[0].cells];if(H.some(c=>c.tagName!='TH'||c.textContent.trim()=='명성'))return;
      const i=H.findIndex(c=>/^(이름|드라이버|선수)$/.test(c.textContent.trim()));if(i<0)return;
      const rows=R.slice(1),ds=rows.map(r=>r.cells.length==H.length&&r.cells[i]?find(r.cells[i]):null);if(!ds.some(Boolean))return;
      /* 이미 등급 칸이 있는 표(정산 화면 등)는 그대로 둔다 */
      if(rows.some((r,n)=>ds[n]&&[...r.cells].some((c,j)=>j!=i&&c.querySelector('.rb')&&c.textContent.trim()==DF.n[dfTier(dfGet(ds[n]))])))return;
      t.dataset.fame='1';
      const th=document.createElement('th');th.textContent='명성';th.className='fmc';H[i].after(th);
      rows.forEach((r,n)=>{if(!r.cells[i])return;const td=document.createElement('td');td.className='fmc';
        const d=ds[n];if(d){td.dataset.sv=dfTier(dfGet(d));td.append(badge(d))}else td.textContent='–';r.cells[i].after(td)})});
    document.querySelectorAll('h2 .nl[data-k="d"]').forEach(s=>{const h=s.closest('h2'),d=M.get(s.dataset.n);
      if(d&&!h.querySelector('.rb'))s.after(badge(d))})}
  const obs=new MutationObserver(()=>{try{run()}catch(e){console.error(e)}});
  obs.observe(document.body,{childList:true,subtree:true});
})();
