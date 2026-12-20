/* ---------- 마우스 오버 설명 (툴팁) ----------
   읽기 전용. 세이브·게임 동작에 영향 없음. index.html 의 script 한 줄을 지우면 꺼진다.
   설명 고치기: TIP_CSS(요소 선택자) · TIP_TX(버튼·제목·표머리·항목의 글자 앞부분). 기존 title 도 같은 모양으로 보여 준다. */
(()=>{
const TIP_CSS=[
 ['#lp','현재 랩 · 날씨 · 강수량 · 노면 온도'],['#fl','깃발 상태와 최신 레이스 메시지'],['#camb','전체 화면 보기와 추적 카메라를 전환'],
 ['#stgb','피트스톱 전략 패널 열기/닫기'],['#cdb','차량 상태 패널 열기/닫기'],['#pb1','왼쪽 순위표 보이기/숨기기'],['#pb3','차량 상태 목록 보이기/숨기기'],['#pb2','내 드라이버의 속도·페달·배터리 패널 보이기/숨기기'],
 ['#sp0','일시정지 / 계속 (스페이스 바). 멈춘 동안에도 전략·타이어·피트인을 바꿀 수 있습니다'],['#sp1','실시간 속도'],['#sp2','2배속'],['#sp4','4배속'],['#sp8','8배속'],
 ['#tw','실시간 순위표: 순위 · 드라이버 · 앞차(또는 선두)와의 격차'],['#st','차량별 상태: 피트, 페널티, 리타이어, 접전, 블루플래그 등'],
 ['#tel .tl','내 드라이버의 실시간 데이터. THR 가속 · BRK 제동 · 횡/종 G · 연료 잔량(무거울수록 코너·제동 한계↓) · 후반 피로 · AERO 공력 모드'],
 ['#ctl .pitb','누르면 다음에 피트 입구를 지날 때 들어옵니다. 다시 누르면 취소'],
 ['.csb i','칸을 눌러 세팅 값을 조절'],
 ['.rb','구단 명성 등급과 점수. 높을수록 혜택이 커집니다'],['.cstrip button','시즌 일정의 한 경기']];
const TIP_TX={
 /* 메뉴 */
 '시즌':'시즌 개요, 순위표, 경기 결과','일정':'이번 시즌 경기 일정과 서킷 정보','구단':'내 팀의 현황, 명성, 구단 랭킹','선수':'내 드라이버 관리와 이적 시장','차량':'차량 성능, 개발, 부품, 리버리','차량 개발':'연구개발(R&D)로 차량 성능 올리기 · 개발 슬롯 확인','시설':'R&D 센터·기상 레이더, 스태프, 피트 크루 관리','순위':'드라이버·컨스트럭터 순위표와 그래프','이적 시장':'드라이버 영입','부품':'부품 상태와 교체','재정':'수입·지출 내역','스폰서':'스폰서 계약과 수입·지출','기록실':'트랙·드라이버·구단의 역대 기록','트랙 도감':'모든 서킷 보기, 트랙 가져오기/내보내기',
 '개요':'핵심 정보 요약','순위표':'드라이버·컨스트럭터 점수 순위','순위 그래프':'경기별 순위 변화 그래프','경기 결과':'지난 경기의 결과','구단 개요':'팀의 현재 상태','명성 시스템':'명성을 얻는 방법과 등급 혜택','구단 랭킹':'팀별 명성 순위','내 선수':'소속 드라이버의 능력과 계약','이적 시장':'드라이버 영입·교체','차량 현황':'현재 차량 성능','부품':'부품 내구도·교체와 엔진 사용 횟수','리버리':'차량 색상과 패턴 꾸미기','스폰서 계약':'계약 조건과 경기 목표','수입 · 지출':'자금 흐름 내역','트랙 기록':'서킷별 베스트 기록',
 /* 버튼 */
 'JSON 저장':'현재 저장을 파일로 내려받기','불러오기':'저장 파일(JSON)에서 불러오기','슬롯':'세이브 슬롯 화면으로 이동','데이터':'타이어·랩 등 레이스 데이터 보기','인터벌/리더':'격차 기준 전환: 바로 앞차 / 선두',
 '보통':'표준 설정','공격':'더 빠르지만 타이어가 빨리 닳습니다','절약':'조금 느리지만 타이어를 아낍니다','자동':'드라이버 능력에 따라 공격·부스트·충전을 알아서 선택. 점선 표시가 지금 쓰는 모드','부스트':'배터리를 써서 가속을 높임','충전':'배터리를 모음',
 'Q1 관전':'예선을 라이브 타이밍으로 지켜보기','바로 결과':'재생 없이 결과만 확인',
 /* 카드 제목 */
 '준비 체크리스트':'경기 시작 전에 확인할 항목','차량 세팅':'서킷에 맞춰 조절하면 랩타임이 달라집니다','피트스톱 전략':'언제 들어오고 어떤 타이어를 끼울지 계획','랩별 날씨 예보':'예보이며 실제와 다를 수 있습니다','스타팅 그리드':'예선 결과에 따른 출발 순서','라이브 타이밍':'구간 기록과 임시 순위','부품 내구도':'낮을수록 느려지거나 고장 날 수 있습니다','엔진 공급 계약':'엔진 사용 한도를 넘기면 그리드가 뒤로 밀립니다','스태프':'팀 직원과 효과','피트 크루':'피트스톱 속도와 실수에 영향','스페어 부품':'교체용으로 보관 중인 부품','레이스 컨트롤':'경고와 페널티 기록','자유 계약 선수':'소속 팀이 없어 영입할 수 있는 드라이버',
 /* 표 머리글·항목 */
 '그립':'타이어 접지력','수명':'성능을 유지하는 정도','적정 온도':'타이어가 제 성능을 내는 노면 온도','랩당 마모':'한 랩에 닳는 예상량','섀시':'차체 기본 성능(주로 코너)','공력':'공기역학 성능(다운포스)','냉각':'고온 경기에서 엔진·배터리 마모를 줄이는 정도. 팀 종합보다 높을수록 유리','배터리':'전기 에너지 관련 성능','S1':'1구간 기록','S2':'2구간 기록','S3':'3구간 기록','FL':'패스트랩(가장 빠른 랩) 횟수','DNF':'완주 실패','폴':'예선 1위(폴 포지션)','포디움':'3위 안에 든 횟수','패스트랩':'경기 중 가장 빠른 랩','그리드':'출발 위치','잠재력':'성장할 수 있는 최대 능력','종합':'전체 능력 평균','급여':'드라이버에게 지급하는 돈','계약금':'계약할 때 받거나 내는 돈','팬':'팬 수. 수입에 영향','필요 명성':'이용하려면 필요한 명성','격차':'기준 차량과의 시간 차','페이스':'랩을 도는 속도 수준','MVP':'경기에서 가장 활약한 선수',
 '앞 윙':'높이면 코너에 유리, 직선 속도는 손해','뒤 윙':'높이면 안정적이지만 직선이 느려짐','차고':'차체 높이','기어비':'짧으면 가속, 길면 최고속도 위주','브레이크 밸런스':'제동력의 앞뒤 배분','타이어 압력':'접지와 마모에 영향',
 '소프트':'가장 빠르지만 빨리 닳음','미디움':'속도와 수명의 균형','하드':'느리지만 오래감','인터':'비가 약할 때 쓰는 타이어','웨트':'폭우용 타이어'};
const KEYS=Object.keys(TIP_TX).sort((a,b)=>b.length-a.length);
/* 앞의 이모지·기호를 떼고 첫 줄만 비교 */
const norm=s=>(s||'').split('\n')[0].replace(/^[^0-9A-Za-z가-힣]+/,'').trim();
function byText(el){if(!el.matches('button,th,h3,.cl,.csn,td:first-child,label,.tag'))return'';const t=norm(el.textContent);if(!t)return'';
 if(TIP_TX[t])return TIP_TX[t];
 if(el.matches('h3,.csn,th')){const k=KEYS.find(k=>k.length>1&&t.startsWith(k));if(k)return TIP_TX[k]}return''}
function find(el){for(;el&&el!==document.body;el=el.parentElement){
  if(el.getAttribute('title')){el.dataset.tip=el.getAttribute('title');el.removeAttribute('title')}
  if(el.dataset&&el.dataset.tip)return el.dataset.tip;
  for(const[s,d]of TIP_CSS)if(d&&el.matches(s))return d;
  const t=byText(el);if(t)return t}return''}
const box=document.createElement('div');box.id='tip';box.setAttribute('role','tooltip');document.body.appendChild(box);
let cur='',tm=0,x=0,y=0;
const hide=()=>{clearTimeout(tm);cur='';box.style.display='none'};
function place(){const w=box.offsetWidth,h=box.offsetHeight;let l=x+14,t=y+18;
 if(l+w>innerWidth-6)l=x-w-10;if(t+h>innerHeight-6)t=y-h-10;box.style.left=Math.max(6,l)+'px';box.style.top=Math.max(6,t)+'px'}
addEventListener('pointermove',e=>{if(e.pointerType!='mouse'||e.buttons)return hide();x=e.clientX;y=e.clientY;
 const s=e.target instanceof Element?find(e.target):'';if(s===cur){if(s&&box.style.display=='block')place();return}
 hide();cur=s;if(s)tm=setTimeout(()=>{box.textContent=s;box.style.display='block';place()},300)},{passive:true});
for(const ev of['pointerdown','wheel','scroll','keydown','blur'])addEventListener(ev,hide,{capture:true,passive:true});
document.documentElement.addEventListener('mouseleave',hide);
})();
