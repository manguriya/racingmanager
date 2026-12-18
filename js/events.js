/* ---------- 이벤트 버스 (Phase 0-D ①) ----------
   모듈끼리 서로의 함수를 직접 부르지 않고 '사건'을 알리고 받는 통로.
     EV.on('race:settle', (data, name)=>{…}, 우선순위)   → 해제 함수를 돌려줌 (우선순위가 클수록 먼저, 기본 0)
     EV.once(name, fn)  ·  EV.off(name, fn)  ·  EV.emit(name, data)
     EV.on('*', fn)  : 모든 사건을 받음 (디버그용)
   - 받는 쪽이 오류를 내도 다른 받는 쪽과 보내는 쪽은 영향받지 않는다 (콘솔에 기록).
   - 사건 이름은 아래 EV.NAMES 에 등록해 둔다. 등록되지 않은 이름은 오타일 수 있어 콘솔에 한 번 경고한다.
   - data 는 작은 객체로 (id·숫자·이름 정도). G·R 같은 큰 객체를 통째로 싣지 말 것.
   - EV.log() = 최근 사건 기록(최대 200개), EV.errors = 받는 쪽 오류 기록, EV.debug=true 면 콘솔에도 출력.
   - EV.subs() = 사건별 구독자 목록, EV.counts() = 불러온 뒤 사건별로 알린 횟수 (디버그 화면용, 0-D ②)
   - 구독할 때 4번째 인자로 이름을 붙이면 디버그 화면에 그 이름으로 보인다: EV.on(name, fn, pri, '기록 저장') */
const EV=(()=>{
 const NAMES={
  'game:new':'새 게임 시작','game:load':'슬롯에서 세이브 불러옴','save:write':'세이브 저장','save:migrate':'세이브 버전 변환',
  'race:start':'레이스 시작','race:finish':'레이스 종료(전 차량 결선)','race:settle':'경기 정산 완료','record:race':'경기 기록 저장',
  'season:end':'시즌 종료 처리','season:next':'다음 시즌 시작','track:import':'트랙 가져오기','track:remove':'사용자 트랙 삭제','track:edit':'트랙 에디터로 저장',
  /* 0-D ③ : 정산 안의 단계 */
  'race:result':'경기 결과 확정 (정산 시작, 수입 계산 전)',
  /* Phase 1 : 정산 수입 항목 모으기. data.add(이름, 금액, 분류) 로 항목을 넣는다 */
  'settle:income':'경기 정산 수입 항목 모으기',
  /* 0-D ③ : 레이스 안의 사건 (race.js · core.js 의 rEv 로 알림. msg 가 있으면 레이스 화면 한 줄 메시지로 표시) */
  'race:penalty':'페널티·경고','race:spin':'스핀','race:dnf':'리타이어','race:sc':'세이프티카 시작/종료','race:pit':'피트 관련 알림','race:msg':'기타 레이스 메시지','race:inc':'사고 (충돌·파손·수습)',
  'debug:action':'디버그 도구 사용'};
 const H=new Map(),LOG=[],errors=[],warned=new Set(),CNT=new Map();let seq=0,depth=0;
 const known=n=>n==='*'||n in NAMES||(warned.has(n)||(warned.add(n),console.warn('EV: 등록되지 않은 사건 이름 "'+n+'" (오타가 아닌지 확인하고 EV.NAMES 에 추가하세요)')),false);
 const brief=d=>{if(d==null)return'';if(typeof d!=='object')return String(d);try{return Object.entries(d).slice(0,8).map(([k,v])=>k+'='+(typeof v==='function'?'ƒ':v&&typeof v==='object'?'[…]':String(v).slice(0,24))).join(' ')}catch(e){return'?'}};
 function on(name,fn,pri=0,label){if(typeof fn!=='function')throw new TypeError('EV.on: 함수가 필요합니다');known(name);
  const L=H.get(name)||[];L.push({fn,pri,i:++seq,label:label||fn.name||''});L.sort((a,b)=>b.pri-a.pri||a.i-b.i);H.set(name,L);return()=>off(name,fn)}
 function off(name,fn){const L=H.get(name);if(!L)return false;const k=L.findIndex(h=>h.fn===fn);if(k<0)return false;L.splice(k,1);return true}
 function once(name,fn,pri,label){const un=on(name,function w(d,n,e){un();return fn(d,n,e)},pri,label||fn.name);return un}
 function emit(name,data){known(name);
  const ev={n:++seq,t:Date.now(),name,sum:brief(data)};LOG.push(ev);CNT.set(name,(CNT.get(name)||0)+1);if(LOG.length>200)LOG.shift();
  if(EV.debug)console.log('[EV]',name,ev.sum);
  if(depth>=8){console.warn('EV: 사건 안에서 사건이 너무 깊게 이어져 '+name+' 을(를) 건너뜁니다');return 0}
  const L=[...(H.get(name)||[]),...(name==='*'?[]:H.get('*')||[])];let n=0;depth++;
  try{for(const h of L){try{h.fn(data,name,ev);n++}catch(e){errors.push({t:Date.now(),name,who:h.label||'(이름 없음)',msg:String(e&&e.message||e),at:String(e&&e.stack||'').split('\n').slice(1,3).join(' | ').trim()});if(errors.length>50)errors.shift();console.error('EV 받는 쪽 오류 ('+name+'):',e)}}}
  finally{depth--}
  return n}
 const subs=()=>[...H.entries()].filter(([,L])=>L.length).map(([name,L])=>({name,list:L.map(h=>({pri:h.pri,label:h.label||'(이름 없음)'}))})).sort((a,b)=>a.name<b.name?-1:1);
 return{NAMES,on,off,once,emit,debug:false,errors,log:()=>LOG.slice(),clearLog:()=>{LOG.length=0},count:n=>(H.get(n)||[]).length,subs,counts:()=>Object.fromEntries(CNT)}})();
