/* 컴파운드 규정: 마른 타이어는 RULES.cmp.min 종 이상 사용. 인터·웨트를 한 번이라도 쓰면 면제 */
const cmpValid=a=>a.some(t=>t=='I'||t=='W')||new Set(a).size>=RULES.cmp.min;
const cmpUsed=c=>[...(c.pits||[]).map(p=>p.a),c.tire];
const cmpOK=c=>cmpValid(cmpUsed(c));
/* 상대 팀의 마른 타이어 선택: 규정을 못 채웠으면 아직 안 쓴 종류 */
function cmpPick(c,rem){const t=rem<=5*LAPX?'S':'M';return cmpValid([...cmpUsed(c),t])?t:t=='S'?'M':'S'}
