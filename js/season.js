/* ---------- 대륙별 투어 일정 · 월 단위 시즌 달력 ----------
   1·2월 프리시즌 → 3~6월 전반기 → 7월 여름 휴식 → 8~11월 후반기 → 12월 시즌 종료.
   일정(G.cal = 트랙 id 배열)은 그대로 쓰고, 몇 월 몇 주차인지는 라운드 번호와 경기 수로 계산한다(세이브 필드 없음).
   새 시즌 일정은 대륙을 묶어 도는 순서로 짠다. 진행 중인 시즌의 일정은 바꾸지 않는다. */
const CONT={oc:['오세아니아','🌏'],as:['아시아','🌏'],me:['중동','🕌'],af:['아프리카','🌍'],eu:['유럽','🏰'],na:['북미','🗽'],sa:['남미','🌎']};
/* 기본 트랙: 대륙별 목록. 안의 순서 = 그 대륙을 도는 순서 */
const CONT_T={
 oc:['albert-park'],
 as:['sepang','shanghai','suzuka','fuji','singapore'],
 me:['bahrain','lusail','yas-marina'],
 af:['ain-diab'],
 eu:['imola','monaco','barcelona-catalunya','jarama','dijon','zolder','aintree','red-bull-ring','silverstone','brands-hatch','donington-park','spa-francorchamps','hungaroring','zandvoort','monza','madrid','baku'],
 na:['detroit','montreal','austin','mexico-city','las-vegas'],
 sa:['interlagos']};
/* 사용자 트랙: 이름 끝의 (나라)로 판단 */
const CONT_N={oc:'호주 뉴질랜드',as:'대한민국 한국 일본 중국 말레이시아 싱가포르 태국 인도 인도네시아 베트남',me:'바레인 카타르 아랍에미리트 사우디 사우디아라비아 쿠웨이트 이스라엘',af:'모로코 남아공 남아프리카공화국 이집트 케냐 르완다',eu:'영국 이탈리아 모나코 스페인 프랑스 벨기에 네덜란드 헝가리 오스트리아 독일 포르투갈 스위스 스웨덴 핀란드 노르웨이 덴마크 폴란드 체코 튀르키예 터키 러시아 그리스 아제르바이잔 아일랜드',na:'미국 캐나다 멕시코',sa:'브라질 아르헨티나 칠레 콜롬비아 페루 우루과이'};
function contOf(t){if(!t)return null;for(const k in CONT_T)if(CONT_T[k].includes(t.id))return k;
 const m=/\(([^()]+)\)\s*$/.exec(t.n||''),nat=m&&m[1].trim();if(nat)for(const k in CONT_N)if(CONT_N[k].split(' ').includes(nat))return k;return null}
const contName=t=>{const k=contOf(t);return k?CONT[k][0]:'기타'};
const contRank=t=>{const k=contOf(t),i=k?CONT_T[k].indexOf(t.id):-1;return i<0?99:i};

/* ---------- 새 시즌 일정 짜기 ---------- */
const TOUR_W={eu:9,na:5,as:4,me:3,sa:1,oc:1,af:.5,etc:.5};/* 대륙별 경기 비중 (실제 F1 일정 참고) */
function tourCal(mode){const sh=a=>a.map(t=>[Math.random(),t]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
 const pick=mode=='st'?sh(CIRC.filter(t=>t.st)).slice(0,Math.ceil(RACES/2)):[],pool={},n={};
 sh(CIRC.filter(t=>(mode!='nost'&&mode!='st')||!t.st)).forEach(t=>(pool[contOf(t)||'etc']||=[]).push(t));
 pick.forEach(t=>{const k=contOf(t)||'etc';n[k]=(n[k]||0)+1});
 while(pick.length<RACES){let best=null,bs=0;for(const k in pool){if(!pool[k].length)continue;const s=TOUR_W[k]/((n[k]||0)+1)*(.6+Math.random()*.8);if(s>bs){bs=s;best=k}}
  if(!best)break;pick.push(pool[best].pop());n[best]=(n[best]||0)+1}
 return tourOrder(pick).map(t=>t.id)}
/* 도는 순서: 오세아니아 → 아시아 → 중동 → 북미 → 아프리카 → 유럽(여름 휴식을 걸침) → 아시아 → 북미 → 남미 → 중동(최종전) */
function tourOrder(list){const by={};list.forEach(t=>(by[contOf(t)||'etc']||=[]).push(t));
 for(const k in by)by[k].sort((a,b)=>contRank(a)-contRank(b));
 const g=k=>by[k]||[],head=(k,f)=>g(k).slice(0,f(g(k).length)),tail=(k,f)=>g(k).slice(f(g(k).length));
 const half=l=>Math.floor(l/2),few=l=>Math.floor(l*.4);
 return[...g('oc'),...head('as',half),...head('me',half),...head('na',few),...g('af'),...g('eu'),...g('etc'),...tail('as',half),...tail('na',few),...g('sa'),...tail('me',half)]}

/* ---------- 월 · 주차 ---------- */
const HALF1=[3,4,5,6],HALF2=[8,9,10,11];
/* 라운드 i(0부터)의 {m: 월, w: 주차}. 전반기 = 경기 수의 절반(내림) → 여름 휴식이 그 뒤 (js/offseason.js 와 같은 기준) */
function seasonSlots(n=RACES){const out=[];
 [[HALF1,Math.floor(n/2)],[HALF2,n-Math.floor(n/2)]].forEach(([ms,k])=>{const base=Math.floor(k/4),ex=[[],[0],[0,2],[0,1,3]][k%4];
  ms.forEach((m,i)=>{const c=base+(ex.includes(i)?1:0),ws=[[],[2],[1,3],[1,2,4],[1,2,3,4]][c]||Array.from({length:c},(_,j)=>j+1);ws.forEach(w=>out.push({m,w}))})});
 return out}
const dateTx=(i,n)=>{const s=seasonSlots(n)[i];return s?`${s.m}월 ${s.w}주`:''};
/* 지금 시점: 휴식기면 1·2월 / 7월, 시즌이 끝나면 12월 */
function nowTx(){const o=typeof offState=='function'&&offState();if(o){const i=OFF[o.k].t-o.left;return o.k=='pre'?`${1+Math.floor(i/2)}월 ${i%2?'후반':'전반'}`:`7월 ${i?'후반':'전반'}`}
 return G.race>=RACES?'12월':dateTx(G.race)}
/* 경기 수별 월 배치 요약 (새 게임 화면) */
function monthPlanTx(n){const c={};seasonSlots(n).forEach(s=>c[s.m]=(c[s.m]||0)+1);const f=ms=>ms.map(m=>`${m}월 ${c[m]||0}`).join(' · ');
 return`전반기 ${f(HALF1)} / 후반기 ${f(HALF2)} (월별 경기 수)`}

/* ---------- 12개월 달력 ---------- */
const MONTH_OFF={1:['🌱','프리시즌'],2:['🌱','프리시즌'],7:['🏖️','여름 휴식'],12:['🏆','시즌 종료']};
function seasonBoard(rs){const slots=seasonSlots(G.cal.length),o=typeof offState=='function'&&offState(),end=G.race>=RACES,
  cur=o?(o.k=='pre'?1+Math.floor((OFF.pre.t-o.left)/2):7):end?12:(slots[G.race]||{}).m;
 return`<div class="card"><h3>시즌 ${G.season} 일정 <span class="mut">지금 ${nowTx()}</span></h3><div class="yrgrid">${Array.from({length:12},(_,k)=>{const m=k+1,off=MONTH_OFF[m];
  const list=slots.map((s,i)=>({s,i})).filter(x=>x.s.m==m).map(({s,i})=>{const t=trk(G.cal[i]),x=rs.find(q=>q.r==i+1),st=i<G.race?'dn':i==G.race&&!o?'nx':'';
   return`<button class="${st}" onclick="calendar(${i})" title="${E(t.n)}"><span class="mut">R${i+1} · ${s.w}주 · ${contName(t)}</span><b>${E(t.n)}</b><span class="mut">${x?'🏆 '+E(x.w):st=='nx'?'다음 경기':t.l+'랩'}</span></button>`}).join('');
  return`<div class="yrm${off?' off':''}${m==cur?' cur':''}"><div class="yrh">${m}월</div>${off?`<div class="yro">${off[0]} ${off[1]}</div>`:list||'<div class="yro">경기 없음</div>'}</div>`}).join('')}</div></div>`}
