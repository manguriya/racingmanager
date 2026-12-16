/* index-test.html 전용 시작 코드 (main.js 대신). 게임 본편에는 영향 없음 */
(function(){
const C=Object.assign({},window.TEST_START);
new URLSearchParams(location.search).forEach((v,k)=>{if(k in C&&k!=='save')C[k]=typeof C[k]=='number'?+v:v});
if(C.seed){let a=C.seed>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
hmBg=function(){};/* 시작 화면의 움직이는 배경 끄기 */
function start(){
 if(C.screen=='home'){home();return}
 if(C.save){const g=C.save.game||C.save;localStorage.setItem(slotKey(1),JSON.stringify(g));loadSlot(1);if(!G)throw new Error('TEST_START.save 를 불러오지 못했습니다')}
 else{CUR=1;newGame(C.team,SU.b,{teams:C.teams,races:C.races,money:C.money,diff:C.diff})}
 ensure();
 if(C.track){if(!CIRC.some(t=>t.id===C.track))throw new Error('없는 트랙 id: '+C.track);G.cal[G.race%RACES]=C.track;if(G.wk&&G.wk.race==G.race&&!C.save)G.wk=null;save()}
 hub();
 if(C.screen=='hub')return;
 if(C.screen=='editor'){viewAtlas();return}
 if(!['fp','q','st','race'].includes(C.screen))throw new Error('알 수 없는 screen: '+C.screen);
 prep();
 if(C.screen=='fp')return;
 wkGo('q');
 if(C.screen=='q')return;
 qAuto();wkGo('st');
 if(C.screen=='race'){startRace();setSp(C.speed)}
}
/* 화면이 준비되면 TEST_READY=true (레이스는 배경 굽기가 끝난 뒤). 자동화 도구는 이 값을 기다리면 됩니다 */
function ready(){if(C.screen=='race'&&R&&R.loading){setTimeout(ready,50);return}window.TEST_READY=true}
loadBaseTracks().then(()=>{start();ready()}).catch(e=>{__errors.push(String(e.stack||e));
 document.getElementById('app').innerHTML='<div class="card"><h2>테스트 시작 실패</h2><p>'+E(e.message)+'</p></div>'});
})();
