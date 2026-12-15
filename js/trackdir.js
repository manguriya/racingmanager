/* ---------- 트랙 폴더 직접 관리 (Chrome·Edge: File System Access API) ----------
   게임 폴더를 연결하면 편집기에서 data/tracks/<id>.json 을 만들고·고치고·지운다.
   index.json 과 tracks-builtin.js 도 같이 갱신한다. 연결은 새로고침하면 풀린다. */
const TD={data:null,dir:null},TD_MIN=16;/* 시즌 최대 경기 수 */
async function tdConnect(){
 if(!window.showDirectoryPicker){alert('이 브라우저는 폴더 저장을 지원하지 않아요. PC의 Chrome 또는 Edge에서 열어 주세요.');return}
 try{const root=await showDirectoryPicker({mode:'readwrite'}),data=await root.getDirectoryHandle('data'),dir=await data.getDirectoryHandle('tracks');
  await dir.getFileHandle('index.json');TD.data=data;TD.dir=dir;atlHd();atlBody()}
 catch(e){if(e.name!=='AbortError')alert('연결하지 못했어요. index.html 이 들어 있는 게임 폴더를 골라 주세요.\n('+e.message+')')}}
async function tdWrite(h,name,text){const w=await(await h.getFileHandle(name,{create:true})).createWritable();await w.write(text);await w.close()}
const tdText=t=>'{\n'+Object.entries(t).map(([k,v])=>JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n';
/* 목록 파일과 내장 사본을 현재 목록으로 다시 쓴다 */
async function tdIndex(list){
 await tdWrite(TD.dir,'index.json',JSON.stringify({version:TRACK_SCHEMA,tracks:list.map(t=>t.id)})+'\n');
 await tdWrite(TD.data,'tracks-builtin.js','/* 자동 생성 파일 — 직접 고치지 말고 data/tracks/ 수정 후 node tools/build-builtin.js */\nwindow.TRACKS_BUILTIN='+JSON.stringify({version:TRACK_SCHEMA,tracks:list})+';\n')}
async function tdSave(t){/* 추가 또는 덮어쓰기 */
 const list=BASE_T.map(trackFromLegacy),k=list.findIndex(x=>x.id===t.id);if(k>=0)list[k]=t;else list.push(t);
 await tdWrite(TD.dir,t.id+'.json',tdText(t));await tdIndex(list);
 BASE_T=list.map(trackToLegacy);trkRebuild()}
async function tdRemove(id){const list=BASE_T.map(trackFromLegacy).filter(t=>t.id!==id);
 await tdIndex(list);await TD.dir.removeEntry(id+'.json');
 BASE_T=list.map(trackToLegacy);trkRebuild()}
/* 브라우저에만 있는 사용자 트랙을 폴더로 옮긴다 */
async function tdMove(){const t=CUSTOM.find(x=>x.id===ATL.sel);if(!t||!TD.dir)return;
 try{await tdSave(t);trkRemove(t.id)}catch(e){alert('폴더에 저장하지 못했어요: '+e.message);return}
 if(!CUSTOM.length)ATL.src='all';atlHd();atlBody()}
