/* ---------- 서킷별 색 (livery.js): 방호벽 · 연석 · 연석 바깥 도색 띠 (참고 사진 · 서킷 분위기) ---------- */
const LIV=(()=>{const R='#d8382b',W='#f1efea',G='#2f9a58',Y='#f2c21f',B='#1f5fbf',S='#8d929a',O='#f57c1f',C='#19b8cc',K='#26282d',M='#8e2248',N='#1d3f78';
/* [방호벽, 연석, 도색 띠] */
return{
'las-vegas':[[R,W,K],[R,W],[K,R]],'red-bull-ring':[[R,W,Y],[R,W],[G,Y]],lusail:[[M,W,B],[M,W],[M,C]],
singapore:[[R,S,Y],[R,W],[Y,B]],miami:[[C,'#ef6a5b',S],[R,W],[C]],monaco:[[R,W],[R,W]],
monza:[['#2f8f55',W],[R,W,G],[G,O]],baku:[[R,S,B],[R,W],[N]],suzuka:[[W,W],[R,W],[G]],
'spa-francorchamps':[[R,Y],[R,Y],[Y,R]],'albert-park':[[G,Y],[G,Y],[C]],'yas-marina':[['#54c3ee',R,W],[R,W],[C]],
austin:[[R,W,B],[R,W],[R,N]],interlagos:[[G,Y,W],[G,Y,W],[G,B]],zandvoort:[[O,W,B],[R,W],[O]],
jeddah:[[S,W,G],[G,W],[N]],
/* 참고 사진이 없는 서킷 */
'ain-diab':[['#c1272d','#e8d3a2'],['#c1272d',W],['#d9b77a']],aintree:[[G,W],[R,W]],bahrain:[['#c8102e',W],['#c8102e',W],['#c9a36a']],
'barcelona-catalunya':[[R,Y],[R,Y]],'brands-hatch':[[R,W,B],[R,W],[G]],detroit:[[B,W,S],[B,W]],dijon:[[B,W,R],[B,W],[B]],
'donington-park':[[N,W],[R,W],[G]],everland:[[O,W,G],[B,W],[G]],fuji:[[R,W],[R,W],[B]],hungaroring:[[R,W,G],[R,W],[G]],
imola:[[G,W,R],[G,W,R]],inje:[[B,W],[R,W],[B]],istanbul:[['#e30a17',W],['#e30a17',W],['#19a7b8']],jarama:[[Y,R],[R,Y]],
madrid:[[R,Y,K],[R,W],[Y,R]],'mexico-city':[['#0b7a4b',W,R],['#0b7a4b',W,R],['#d6337a']],montreal:[[R,W],[R,W],[S]],
portimao:[[G,R,Y],[R,W],['#2b6cb0']],sepang:[[B,Y,R],[R,W],[B,Y]],shanghai:[[R,S],[R,W],[R]],silverstone:[[R,W,N],[R,W],[B,S]],
taebaek:[[G,W],[R,W],[G]],yeongam:[[B,W,R],[B,W],[R]],zolder:[[R,Y,K],[R,Y]]}})();
for(const[id,[b,k]]of Object.entries(LIV)){BR_TYRE[id]=b;KB.col[id]=k}
/* 연석 바깥 도색 띠: 색마다 한 줄. 벽·시설에 닿는 곳은 그리지 않는다 */
function livBand(x,a,b,sd,K,skip,clear){const c=(LIV[rsKey()]||[])[2];if(!c)return;x.save();x.lineCap='butt';x.lineJoin='round';
 c.forEach((col,i)=>{const o=K.out+2+i*3.6;x.strokeStyle=col;x.lineWidth=3.8;x.beginPath();let pen=false;
  for(let s=a;s<=b;s+=2){const p=ptE(s,sd*o);if(skip(s,sd)||!clear(p,o-3.5)){pen=false;continue}pen?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]);pen=true}x.stroke()});x.restore()}
