/* ---------- 트랙 로더 (Phase 0-B 1차) ----------
   data/tracks/ 폴더(트랙 1개 = 파일 1개, 순서는 index.json)를 읽어 CIRC 형태로 변환한다.
   - http(s)로 열면 fetch 로 폴더의 파일들을 읽는다.
   - file:// 처럼 fetch 가 막히면 data/tracks-builtin.js(내장 사본)로 대체한다.
   내장 사본은 `node tools/build-builtin.js` 로 data/tracks/ 에서 다시 만든다. */
const TRACK_SCHEMA=1;
let BASE_T=[];/* 기본 트랙(tracks.json) 목록. 사용자 트랙을 빼고 CIRC 를 다시 만들 때 쓴다 */
function trackToLegacy(t){
 return{id:t.id,n:t.name,...(t.legacyName?{ln:t.legacyName}:{}),km:t.km,l:raceLaps(t.id,t.laps),bl:t.laps,/* bl = 트랙 파일의 기준 랩 수(내보내기용) */t:t.corners,dir:t.dir,st:t.street?1:0,...(t.night!=null?{nt:t.night?1:0}:{}),...(t.biome?{biome:t.biome}:{}),...(t.roStyle?{roStyle:t.roStyle}:{}),...(t.colors?{colors:t.colors}:{}),...(t.paint?{paint:t.paint}:{}),ab:t.abrasion??1,sh:t.sharp||0,cl:t.climate?{a:t.climate.air,s:t.climate.sun,r:t.climate.rain}:null,author:t.author||'base',
  p:t.points.flatMap(q=>q),bridges:t.bridges||[],...(typeof t.start==='number'?{start:t.start}:{}),...(Array.isArray(t.cornerAt)?{ca:t.cornerAt}:{}),...(t.pit?{pit:t.pit}:{}),...(t.stands?{stands:t.stands}:{}),...(t.runoff?{runoff:t.runoff}:{}),...(t.venue?{venue:t.venue}:{}),...(t.features?{features:t.features}:{})}}
async function loadBaseTracks(){
 let data=null,src='';
 if(location.protocol!=='file:'){try{const get=async f=>{const r=await fetch('data/tracks/'+f+'.json',{cache:'no-cache'});if(!r.ok)throw new Error(f+'.json '+r.status);return r.json()};
  const ix=await get('index');data={version:ix.version,tracks:await Promise.all(ix.tracks.map(get))};src='data/tracks/'}catch(e){console.warn('트랙 폴더 로드 실패, 내장 사본 사용:',e.message)}}
 if(!data&&window.TRACKS_BUILTIN){data=window.TRACKS_BUILTIN;src='내장 사본'}
 if(!data||!Array.isArray(data.tracks)||!data.tracks.length)throw new Error('트랙 데이터를 불러오지 못했습니다');
 if(data.version>TRACK_SCHEMA)console.warn('트랙 데이터 버전이 더 높습니다:',data.version);
 BASE_T=data.tracks.map(trackToLegacy);CIRC=BASE_T.slice();/* 사용자 트랙은 js/trackio.js 가 뒤에 붙인다 */
 console.info('트랙 '+CIRC.length+'개 로드 ('+src+')')}
/* 세이브 cv4 이하의 일정은 '트랙 번호(인덱스)'로 저장돼 있었다. 그 번호 → id 대응표.
   과거 세이브를 옮기는 용도이므로 트랙을 추가·삭제·재정렬해도 이 표는 고치지 말 것. */
const LEGACY_TRACK_IDS=["adelaide", "ain-diab", "albert-park", "mexico-city", "interlagos", "bahrain", "baku", "brands-hatch", "aintree", "zolder", "barcelona-catalunya", "magny-cours", "jarama", "dijon", "donington-park", "detroit", "fuji", "imola", "monaco", "monza", "mugello", "spa-francorchamps"];
