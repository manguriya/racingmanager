/* ---------- 시작 ---------- */
loadBaseTracks().then(()=>{try{trkLoadCustom()}catch(e){console.warn('사용자 트랙을 불러오지 못했습니다:',e)}}).then(()=>typeof hmPreload==='function'?hmPreload().catch(()=>{}):0).then(()=>setup()).catch(e=>{
 document.getElementById('app').innerHTML='<div class="card"><h2>트랙 데이터 오류</h2><p>'+e.message+'</p><p class="mut">data/tracks 폴더와 data/tracks-builtin.js 가 index.html 옆 data 폴더에 있는지 확인해 주세요.</p></div>'});
