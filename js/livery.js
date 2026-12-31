/* ---------- 서킷별 색 (livery.js): 방호벽 · 연석 · 연석 바깥 도색 띠 (참고 사진 · 서킷 분위기) ---------- */
const LIV=(()=>{const R='#d8382b',W='#f1efea',G='#2f9a58',Y='#f2c21f',B='#1f5fbf',S='#8d929a',O='#f57c1f',C='#19b8cc',K='#26282d',M='#8e2248',N='#1d3f78';
/* [방호벽, 연석, 도색 띠] */
return{
'las-vegas':[[R,W,K],[R,W],[K,R]],'red-bull-ring':[[R,W,Y],[R,W],[G,Y]],lusail:[[M,W,B],[M,W],[M,C]],
singapore:[[R,S,Y],[R,W],[Y,B]],miami:[[C,'#ef6a5b',S],[R,W],[C]],monaco:[[R,W],[R,W]],
monza:[['#2f8f55',W],[R,W,G],[G,O]],baku:[[R,S,B],[R,W],[N]],suzuka:[[R,W],[R,W],[G]],
'spa-francorchamps':[[R,Y],[R,Y],[Y,R]],'albert-park':[[G,Y],[G,Y],[C]],'yas-marina':[['#54c3ee',R,W],[R,W],[C]],
austin:[[R,W,B],[R,W],[R,N]],interlagos:[[G,Y,W],[G,Y,W],[G,B]],zandvoort:[[O,W,B],[R,W],[O]],
jeddah:[[S,W,G],[G,W],[N]],
/* 표에 없는 서킷: 방호벽은 빨강·흰색 */
'ain-diab':[[R,W],['#c1272d',W],['#d9b77a']],aintree:[[R,W],[R,W]],bahrain:[[R,W],['#c8102e',W],['#c9a36a']],
'barcelona-catalunya':[[R,W],[R,Y]],'brands-hatch':[[R,W],[R,W],[G]],detroit:[[R,W],[B,W]],dijon:[[R,W],[B,W],[B]],
'donington-park':[[R,W],[R,W],[G]],everland:[[R,W],[B,W],[G]],fuji:[[R,W],[R,W],[B]],hungaroring:[[R,W],[R,W],[G]],
imola:[[R,W],[G,W,R]],inje:[[R,W],[R,W],[B]],istanbul:[[R,W],['#e30a17',W],['#19a7b8']],jarama:[[R,W],[R,Y]],
madrid:[[R,W],[R,W],[Y,R]],'mexico-city':[[R,W],['#0b7a4b',W,R],['#d6337a']],montreal:[[R,W],[R,W],[S]],
portimao:[[R,W],[R,W],['#2b6cb0']],sepang:[[R,W],[R,W],[B,Y]],shanghai:[[R,W],[R,W],[R]],silverstone:[[R,W],[R,W],[B,S]],
taebaek:[[R,W],[R,W],[G]],yeongam:[[R,W],[B,W],[R]],zolder:[[R,W],[R,Y]]}})();
/* 지금 트랙의 색: 트랙 데이터 colors(편집기에서 지정) → 위 표 → 기본 */
function trkCol(id=rsKey(),own=TK()&&TK().colors){const d=LIV[id]||[],o=own||{};
 return{b:o.b||d[0]||BR_TYRE.default,k:o.k||d[1]||KB.col[id]||KB.col.def,c:o.c||d[2]||[]}}
/* 연석 바깥 도색 띠: 색마다 한 줄. 벽·시설에 닿는 곳은 그리지 않는다 */
function livBand(x,a,b,sd,K,skip,clear){const c=trkCol().c;if(!c.length)return;x.save();x.lineCap='butt';x.lineJoin='round';
 c.forEach((col,i)=>{const o=K.out+2+i*3.6;x.strokeStyle=col;x.lineWidth=3.8;x.beginPath();let pen=false;
  for(let s=a;s<=b;s+=2){const p=ptE(s,sd*o);if(skip(s,sd)||ftZone(s)||famousIn(s)||!clear(p,o-3.5)||!brOk(p,s,o-3)){pen=false;continue}pen?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);pen=true}x.stroke()});x.restore()}
