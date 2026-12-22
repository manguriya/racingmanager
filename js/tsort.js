/* ---------- 표 정렬 (tsort.js) ----------
   화면(#app)과 정보창(.tlb) 안의 표는 머리글(제목 칸)을 누르면 그 열 기준으로 정렬된다.
     · 첫 번째 클릭 : 숫자 열은 큰 값부터(순위·그리드·시간 열은 작은 값부터), 글자 열(이름·팀 등)은 가나다순
     · 두 번째 클릭 : 반대 순서   · 세 번째 클릭 : 원래 순서
   숫자 읽는 법: '64' · '60–78'(가운데 값) · '75–??'(하한) · '3년' · '12%' · '1:32.456'(시간) · '~111–135💰'.
   '??–??' · '–' · 빈 칸은 어느 방향이든 맨 아래. 버튼이 든 열은 정렬 대상이 아니다.
   화면이 다시 그려져도 같은 표(같은 화면 · 같은 머리글)면 마지막으로 고른 정렬을 다시 적용한다.
   세이브·밸런스에는 영향 없음. index.html 에서 이 파일을 빼면 정렬 기능만 사라진다. */
(function(){
const SORT={};                                   /* 표 식별자 → {c:열 번호, d:'asc'|'desc'} */
const SKIP='#qltb,#ctl,#hd,#st,#tw,#dbg,.dbgtbl,.ov,.pn,.nosort';
const FIRST_ASC=/(순위|예상|그리드|랩타임|시간|갭|차이)|^(#|R|위)$/;
const txt=c=>(c.dataset&&c.dataset.sv!=null?c.dataset.sv:c.textContent).replace(/\s+/g,' ').trim();

/* 칸 하나 읽기 → {n:숫자} | {s:글자} | {m:1}(값 없음) */
function val(t){
  if(!t||/^[–—\-?]+$/.test(t)||/^\?\?/.test(t))return{m:1};
  if(/만료/.test(t))return{n:0};
  let m=t.match(/^(\d+):(\d+(?:\.\d+)?)/);if(m)return{n:+m[1]*60+ +m[2],time:1};
  m=t.replace(/,/g,'').match(/^[~≈+]?\s*([+\-−]?\d+(?:\.\d+)?)(?:\s*[–~\-]\s*(\d+(?:\.\d+)?|\?\?))?/);
  if(m){let a=parseFloat(m[1].replace('−','-'));if(m[2]&&m[2]!='??')a=(a+parseFloat(m[2]))/2;return{n:a}}
  return{s:t}}

/* 표를 살펴 정렬할 수 있으면 머리글에 표시를 붙인다 */
function prep(t){
  t.dataset.ts='0';
  if(document.body.classList.contains('rc')||t.closest(SKIP))return;
  const trs=[...t.rows];if(trs.length<4)return;
  const hr=trs[0];if(!hr.cells.length||![...hr.cells].every(c=>c.tagName=='TH'&&c.colSpan==1&&!c.getAttribute('onclick')))return;
  const hn=hr.cells.length,rows=trs.slice(1);
  if(!rows.every(r=>r.cells.length==hn&&[...r.cells].every(c=>c.colSpan==1)))return;
  const cols=[];
  for(let c=0;c<hn;c++){
    const cells=rows.map(r=>r.cells[c]),vs=cells.map(x=>val(txt(x)));
    const btn=cells.filter(x=>x.querySelector('button')).length;
    const nn=vs.filter(v=>v.n!=null).length,ns=vs.filter(v=>v.s!=null).length;
    if(btn*2>cells.length||nn+ns<2||!txt(hr.cells[c])){cols.push(null);continue}
    const num=nn>=ns,time=num&&vs.some(v=>v.time);
    cols.push({num,first:(time||!num||FIRST_ASC.test(txt(hr.cells[c])))?'asc':'desc',vs});
    hr.cells[c].classList.add('tsb');hr.cells[c].dataset.c=c;hr.cells[c].title='눌러서 정렬 (한 번 더: 반대로 · 세 번째: 원래대로)'}
  if(!cols.some(Boolean))return;
  const all=[...document.querySelectorAll('#app table,.tlb table')],
    sig=((typeof NS!='undefined'&&NS)?NS.tab+'/'+NS.sub:'')+'|'+(t.closest('.tlb')?'m':'a')+all.indexOf(t)+'|'+[...hr.cells].map(txt).join(',');
  t._ts={rows,cols,sig,cur:null};t.dataset.ts='1';
  const s=SORT[sig];if(s&&cols[s.c])apply(t,s)}

/* 정렬 적용 (cur 이 null 이면 원래 순서) */
function apply(t,cur){
  const ts=t._ts,tb=ts.rows[0].parentNode;ts.cur=cur;
  let order=ts.rows.map((r,i)=>({r,i}));
  if(cur){const col=ts.cols[cur.c],dir=cur.d=='asc'?1:-1;
    order.forEach(o=>{const v=col.vs[o.i];o.k=col.num?(v.n!=null?v.n:null):(v.s!=null?v.s:null)});
    order.sort((x,y)=>{const xm=x.k==null,ym=y.k==null;if(xm||ym)return xm&&ym?x.i-y.i:xm?1:-1;
      const c=col.num?x.k-y.k:String(x.k).localeCompare(String(y.k),'ko');return c?c*dir:x.i-y.i})}
  order.forEach(o=>tb.appendChild(o.r));
  [...t.rows[0].cells].forEach((h,i)=>{if(cur&&cur.c==i)h.dataset.dir=cur.d;else delete h.dataset.dir})}

document.addEventListener('click',e=>{
  const th=e.target.closest&&e.target.closest('th.tsb');if(!th)return;
  const t=th.closest('table');if(!t||!t._ts)return;
  const c=+th.dataset.c,col=t._ts.cols[c],cur=t._ts.cur,f=col.first;
  const next=!cur||cur.c!=c?{c,d:f}:cur.d==f?{c,d:f=='asc'?'desc':'asc'}:null;
  apply(t,next);if(next)SORT[t._ts.sig]=next;else delete SORT[t._ts.sig];
  if(ob)ob.takeRecords()});

/* 화면이 다시 그려질 때마다 새 표를 찾아 준비 */
let q=0,ob=null;
function scan(){q=0;document.querySelectorAll('#app table:not([data-ts]),.tlb table:not([data-ts])').forEach(prep);if(ob)ob.takeRecords()}
function kick(){if(!q&&!document.body.classList.contains('rc'))q=requestAnimationFrame(scan)}
if(typeof MutationObserver!='undefined'){ob=new MutationObserver(kick);ob.observe(document.body,{childList:true,subtree:true})}
kick();
})();
