/* ---------- 대륙별 투어 일정 · 월 단위 시즌 달력 ----------
   1·2월 프리시즌 → 3~6월 전반기 → 7월 여름 휴식 → 8~11월 후반기 → 12월 시즌 종료.
   일정(G.cal = 트랙 id 배열)은 그대로 쓰고, 몇 월 몇 주차인지는 라운드 번호와 경기 수로 계산한다(세이브 필드 없음).
   새 시즌 일정은 실제 F1처럼 짠다. 진행 중인 시즌의 일정은 바꾸지 않는다. */
const CONT={oc:['오세아니아','🌏'],as:['아시아','🌏'],me:['중동','🕌'],af:['아프리카','🌍'],eu:['유럽','🏰'],na:['북미','🗽'],sa:['남미','🌎']};
/* 기본 트랙: 대륙별 목록 */
const CONT_T={
 oc:['albert-park'],
 as:['sepang','shanghai','suzuka','fuji','singapore'],
 me:['bahrain','jeddah','lusail','yas-marina'],
 af:['ain-diab'],
 eu:['imola','monaco','barcelona-catalunya','jarama','dijon','zolder','aintree','red-bull-ring','silverstone','brands-hatch','donington-park','spa-francorchamps','hungaroring','zandvoort','monza','madrid','baku','portimao','istanbul'],
 na:['miami','detroit','montreal','austin','mexico-city','las-vegas'],
 sa:['interlagos']};
/* 사용자 트랙: 이름 끝의 (나라)로 판단 */
const CONT_N={oc:'호주 뉴질랜드',as:'대한민국 한국 일본 중국 말레이시아 싱가포르 태국 인도 인도네시아 베트남',me:'바레인 카타르 아랍에미리트 사우디 사우디아라비아 쿠웨이트 이스라엘',af:'모로코 남아공 남아프리카공화국 이집트 케냐 르완다',eu:'영국 이탈리아 모나코 스페인 프랑스 벨기에 네덜란드 헝가리 오스트리아 독일 포르투갈 스위스 스웨덴 핀란드 노르웨이 덴마크 폴란드 체코 튀르키예 터키 러시아 그리스 아제르바이잔 아일랜드',na:'미국 캐나다 멕시코',sa:'브라질 아르헨티나 칠레 콜롬비아 페루 우루과이'};
function contOf(t){if(!t)return null;for(const k in CONT_T)if(CONT_T[k].includes(t.id))return k;
 const m=/\(([^()]+)\)\s*$/.exec(t.n||''),nat=m&&m[1].trim();if(nat)for(const k in CONT_N)if(CONT_N[k].split(' ').includes(nat))return k;return null}
const contName=t=>{const k=contOf(t);return k?CONT[k][0]:'기타'};

/* ---------- 새 시즌 일정 짜기 (실제 F1 방식) ----------
   · 개최지는 해마다 대부분 유지하고 1~2곳만 바뀐다. 호주·모나코·몬차·실버스톤·아부다비 같은 고정 개최지는 빠지지 않는다.
   · 순서는 실제 F1 흐름(호주/바레인 개막 → 아시아 → 북미 → 유럽 → 아제르바이잔·싱가포르 → 아메리카 → 카타르·아부다비 최종전)을 따르고, 이웃한 경기끼리만 가끔 자리를 바꾼다. */
const F1_ORDER=['albert-park','shanghai','suzuka','sepang','fuji','bahrain','jeddah','miami','detroit','montreal','imola','monaco','portimao','barcelona-catalunya','jarama','dijon','zolder','aintree',
 'red-bull-ring','silverstone','brands-hatch','donington-park','spa-francorchamps','hungaroring','zandvoort','monza','madrid','ain-diab','istanbul','baku','singapore','austin','mexico-city','interlagos','las-vegas','lusail','yas-marina'];
/* 지금 F1 달력에 있는 서킷(먼저 뽑는다) · 고정 개최지(10경기 이상이면 항상 포함) */
const F1_NOW=['albert-park','shanghai','suzuka','bahrain','jeddah','miami','portimao','istanbul','montreal','monaco','barcelona-catalunya','red-bull-ring','silverstone','spa-francorchamps','hungaroring','zandvoort','monza','madrid','baku','singapore','austin','mexico-city','interlagos','las-vegas','lusail','yas-marina'];
const F1_KEEP=['albert-park','monaco','monza','silverstone','yas-marina'];
/* 해마다 순서가 바뀔 수 있는 이웃 경기 */
const F1_SWAP=[['shanghai','suzuka'],['detroit','montreal'],['red-bull-ring','silverstone'],['spa-francorchamps','hungaroring'],['monza','madrid'],['austin','mexico-city'],['interlagos','las-vegas']];
const TOUR_W={eu:9,na:5,as:4,me:3,sa:1,oc:1,af:.5,etc:.5};/* 대륙별 경기 비중 */
const shuf=a=>a.map(t=>[Math.random(),t]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
const contK=t=>contOf(t)||'etc';
/* mode: any · nost(시가지 제외) · st(시가지 위주). prev = 지난 시즌 일정(있으면 대부분 유지) */
function tourCal(mode,prev){const ok=CIRC.filter(t=>mode!='nost'||!t.st),by=new Map(ok.map(t=>[t.id,t])),pick=[],has=t=>pick.includes(t),add=t=>{if(t&&!has(t)&&pick.length<RACES)pick.push(t)};
 const old=(prev||[]).map(id=>by.get(id)).filter(Boolean);
 if(old.length){const keep=new Set(F1_KEEP),drop=new Set(shuf(old.filter(t=>!keep.has(t.id))).slice(0,RACES<=8?(Math.random()<.7?1:0):1+(Math.random()<.5?1:0)));
  old.filter(t=>!drop.has(t)).forEach(add);
  /* 빠진 자리: 같은 대륙에서 새 개최지, 없으면 아무 곳 */
  drop.forEach(d=>{const free=shuf(ok.filter(t=>!old.includes(t)&&!has(t)));add(free.find(t=>contK(t)==contK(d))||free[0])})}
 else{if(mode=='st')shuf(ok.filter(t=>t.st)).sort((a,b)=>F1_NOW.includes(b.id)-F1_NOW.includes(a.id)).slice(0,Math.ceil(RACES/2)).forEach(add);
  if(RACES>=10)F1_KEEP.forEach(id=>add(by.get(id)))}
 /* 남은 자리는 대륙 비중대로, 지금 F1 서킷부터 */
 const pool={},n={};shuf(ok.filter(t=>!has(t)&&(mode!='st'||old.length||!t.st))).sort((a,b)=>F1_NOW.includes(a.id)-F1_NOW.includes(b.id)).forEach(t=>(pool[contK(t)]||=[]).push(t));
 pick.forEach(t=>n[contK(t)]=(n[contK(t)]||0)+1);
 while(pick.length<RACES){let best=null,bs=0;for(const k in pool){if(!pool[k].length)continue;const s=TOUR_W[k]/((n[k]||0)+1)*(.6+Math.random()*.8);if(s>bs){bs=s;best=k}}
  if(!best)break;add(pool[best].pop());n[best]=(n[best]||0)+1}
 /* 그래도 모자라면(조건에 맞는 서킷 부족) 남은 서킷에서 채운다 */
 shuf(ok).forEach(add);
 return tourOrder(pick).map(t=>t.id)}
function tourOrder(list){
 /* 사용자 트랙은 같은 대륙의 마지막 경기 뒤에 */
 const rank=t=>{const i=F1_ORDER.indexOf(t.id);if(i>=0)return i;const k=contK(t);let last=F1_ORDER.length-3;F1_ORDER.forEach((id,j)=>{if(k!='etc'&&(CONT_T[k]||[]).includes(id)&&k!='me')last=j});return last+.5};
 const out=[...list].sort((a,b)=>rank(a)-rank(b)),at=id=>out.findIndex(t=>t.id==id),swap=(i,j)=>{[out[i],out[j]]=[out[j],out[i]]};
 F1_SWAP.forEach(([a,b])=>{const i=at(a),j=at(b);if(i>=0&&j>=0&&Math.random()<.3)swap(i,j)});
 /* 개막전: 가끔 바레인 (2027 시즌처럼) */
 const bh=at('bahrain');if(bh>0&&Math.random()<.4)out.unshift(...out.splice(bh,1));
 return out}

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
