/* ---------- 세이브 버전 · 마이그레이션 (Phase 0-C ①) ----------
   G.cv = 세이브 형식 버전. ensure() 가 불러올 때마다 migrateSave(G) 를 불러, 현재 버전(SAVE_VERSION)까지 올린다.
   MIGRATIONS[v] = {to, run} : cv v 세이브를 cv to 로 올리는 함수. 새 형식을 만들 때는
     ① SAVE_VERSION 을 올리고 ② MIGRATIONS 에 한 줄 추가한다. (옛 단계는 고치지 말 것)
   cv 가 없거나 2 미만인 아주 오래된 세이브는 0 으로 취급한다.
   SAVE_VERSION 보다 높은 세이브(더 새 버전에서 만든 것)는 건드리지 않고 경고만 남긴다. */
const SAVE_VERSION=9;
/* cv2·cv3 세이브의 일정은 '그 시절 트랙 이름 목록의 번호'였다. 번호 → 이름 대응표 (과거 세이브용, 고치지 말 것) */
const LEGACY_TRACK_NAMES={2:["애들레이드","아인 디아브","앨버트 파크","멕시코시티","인터라고스","바레인","바쿠","브랜즈 해치","에인트리","졸더","바르셀로나-카탈루냐","마니쿠르","하라마","디종","도닝턴 파크","디트로이트","후지","이몰라","헤레스","폴 리카르","모나코","몬차","무젤로","스파-프랑코샹"],
 3:["애들레이드","앨버트 파크","멕시코시티","인터라고스","바레인","브랜즈 해치","에인트리","졸더","바르셀로나-카탈루냐","마니쿠르","하라마","디종","도닝턴 파크","후지","헤레스","폴 리카르","몬차","무젤로"]};
/* 번호 일정 → id 일정. 현재 트랙에 없는 이름은 안 쓴 트랙 중 무작위로 대체 */
function calFromNames(g,names){const u=new Set(),c=g.cal.map(i=>CIRC.findIndex(x=>x.n==names[i]||x.ln==names[i])).map(i=>{if(i>=0)u.add(i);return i});
 g.cal=c.map(i=>{if(i>=0)return i;const f=CIRC.map((_,k)=>k).filter(k=>!u.has(k));const k=f[Math.floor(Math.random()*f.length)];u.add(k);return k}).map(i=>CIRC[i].id)}
const MIGRATIONS={
 8:{to:9,run:g=>{(g.teams||[]).forEach(t=>{const r=t.rd;if(!r)return;const a=r.aero;r.fw??=a;r.rw??=a;r.fl??=a;r.cool??=t.car??Math.round((r.eng+a+r.chs+r.bat)/4)})}},/* cv9: R&D 에 프론트윙 fw·리어윙 rw·플로어 fl·냉각 cool 추가 (fw=rw=fl=기존 aero, cool=팀 종합 — 같은 값이라 레이스는 그대로) */
 7:{to:8,run:g=>{if(g.rules&&g.rules.cutf===2)g.rules.cutf=3}},/* 트랙 리미트 기본 경고 2회 → 3회 */
 6:{to:7,run:g=>{(g.sp||[]).forEach(c=>spFill(c,g))}},/* 스폰서 3단계 계약 (계약금 소급 없음) */
 0:{to:5,run:g=>{g.cal=newCal()}},/* 버전 표시가 없던 시절: 일정을 새로 짠다 */
 2:{to:5,run:g=>calFromNames(g,LEGACY_TRACK_NAMES[2])},
 3:{to:5,run:g=>calFromNames(g,LEGACY_TRACK_NAMES[3])},
 5:{to:6,run:g=>{/* 서킷 기록(db.trk)의 키: 트랙 이름 → 트랙 id */
  const db=g.db;if(!db||!db.trk)return;
  const byName=new Map(CIRC.flatMap(t=>t.ln?[[t.n,t],[t.ln,t]]:[[t.n,t]])),out={};
  for(const[k,r]of Object.entries(db.trk)){const t=byName.get(r&&r.n!=null?r.n:k);
   if(t&&!out[t.id]){r.id=t.id;r.n=t.n;out[t.id]=r}
   else out['~'+k]=r}/* 지금 없는 트랙의 기록은 '~이름' 키로 보관 (사라지지 않음) */
  db.trk=out;
  if(Array.isArray(db.races))db.races.forEach(x=>{const t=byName.get(x.tn);if(t&&!x.tid)x.tid=t.id})}},
 4:{to:5,run:g=>{/* 일정: 트랙 번호 → 트랙 id */
  g.cal=g.cal.map(i=>LEGACY_TRACK_IDS[i])}}
};
/* 변환 전 원본 백업. 저장소의 슬롯 원본이 바로 이 버전(v)일 때만 'pwm_bak<v>_<슬롯키>' 에 한 번 보관한다 (이미 있으면 그대로 둠).
   버전 표시가 없던 세이브(v<2)는 백업하지 않는다. */
function backupBeforeMigrate(v){if(!(v>=2))return;
 try{const k=slotKey(CUR),raw=localStorage.getItem(k),bk='pwm_bak'+v+'_'+k;if(!raw||localStorage.getItem(bk))return;const o=JSON.parse(raw);if(o&&o.cv===v)localStorage.setItem(bk,raw)}catch(e){}}
/* 이 게임보다 새 버전에서 만든 세이브인가 (불러오기·가져오기 입구에서 막는 데 쓴다) */
const saveTooNew=g=>!!g&&g.cv>SAVE_VERSION;
const tooNewMsg=g=>`이 세이브는 더 새 버전(cv${g.cv})에서 만들어졌어요. 이 게임은 cv${SAVE_VERSION}까지 열 수 있어요. 게임 파일을 최신으로 교체한 뒤 다시 열어 주세요.`;
function migrateSave(g){let v=g.cv;
 if(v>SAVE_VERSION){console.warn('세이브 버전(cv'+v+')이 이 게임(cv'+SAVE_VERSION+')보다 높습니다. 변환하지 않습니다.');return g}
 if(!MIGRATIONS[v]&&v!==SAVE_VERSION)v=0;
 for(let n=0;v!==SAVE_VERSION&&MIGRATIONS[v]&&n<20;n++){const s=MIGRATIONS[v];backupBeforeMigrate(v);s.run(g);g.cv=v=s.to}
 return g}
