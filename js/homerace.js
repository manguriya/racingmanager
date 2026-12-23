/* ---------- 홈 경기 버프 ----------
   서킷 이름 끝의 (나라)와 국적이 같으면 주행 능력(페이스·코너·제동·타이어 온도)이 조금 오른다. 연습·예선·결승 공통, 저장 없음.
   선수 홈 +1, 구단 홈 +0.6, 겹치면 +1.6 (참고: '인생 경기'는 +4). 값은 HOMEB 한 곳에서 조절. */
const HOMEB={drv:1,team:.6};
function homeNat(T){const m=/\(([^()]+)\)\s*$/.exec((T&&T.n)||'');if(!m)return null;const n=m[1].trim();
  return n=='한국'?'KOR':Object.keys(NAT).find(k=>NAT[k][0]==n)||null}
function homeBonus(d){if(typeof G=='undefined'||!G||!G.cal||!d)return 0;const h=homeNat(TK());if(!h)return 0;
  const t=G.teams.find(t=>t.drivers.includes(d));
  return(natOf(d)==h?HOMEB.drv:0)+(t&&natOfT(t)==h?HOMEB.team:0)}
/* 시즌 개요 '다음 경기' 카드의 표시: 내 구단·내 선수가 홈일 때 강조, 아니면 홈 선수 수 */
function homeChip(T){const h=homeNat(T);if(!h)return'';const me=ME(),
  mine=[natOfT(me)==h?'우리 구단':'',...me.drivers.filter(d=>d&&natOf(d)==h).map(d=>d.name)].filter(Boolean),
  other=G.teams.filter(t=>!t.me).flatMap(t=>t.drivers).filter(d=>d&&natOf(d)==h).length;
  if(!mine.length&&!other)return'';
  return`<span class="nxp" title="홈 경기: 선수 +${HOMEB.drv} · 구단 +${HOMEB.team} (주행 능력)">🏠 ${mine.length?'홈 경기 · '+mine.map(E).join(', '):`홈 선수 ${other}명`}</span>`}
