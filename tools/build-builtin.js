// data/tracks/*.json -> data/tracks/index.json + data/tracks-builtin.js (file:// 로 열 때 쓰는 내장 사본)
// 사용: node tools/build-builtin.js   (트랙 파일을 직접 추가·삭제·수정한 뒤 실행)
// 기존 순서는 유지하고, 새 파일은 뒤에 붙이고, 없어진 파일은 목록에서 뺀다. 파일 이름 = 트랙 id.
const fs=require('fs'),path=require('path');
const data=path.join(__dirname,'..','data'),dir=path.join(data,'tracks'),ixf=path.join(dir,'index.json');
const read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){console.error(f+': '+e.message);process.exit(1)}};
const have=fs.readdirSync(dir).filter(f=>f.endsWith('.json')&&f!=='index.json').map(f=>f.slice(0,-5)).sort();
const old=fs.existsSync(ixf)?read(ixf).tracks:[];
const ids=old.filter(id=>have.includes(id)).concat(have.filter(id=>!old.includes(id)));
const tracks=ids.map(id=>{const t=read(path.join(dir,id+'.json'));if(t.id!==id){console.error(id+'.json: id("'+t.id+'")가 파일 이름과 달라요');process.exit(1)}return t});
fs.writeFileSync(ixf,JSON.stringify({version:1,tracks:ids})+'\n');
fs.writeFileSync(path.join(data,'tracks-builtin.js'),'/* 자동 생성 파일 — 직접 고치지 말고 data/tracks/ 수정 후 node tools/build-builtin.js */\nwindow.TRACKS_BUILTIN='+JSON.stringify({version:1,tracks})+';\n');
console.log('트랙 '+tracks.length+'개 → index.json, tracks-builtin.js 갱신');
