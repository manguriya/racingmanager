/* APP_VER 올리기 도구 (K-11 방지)
 * 사용: node tools/bump-ver.js          → index.html 의 APP_VER 를 한 단계 올림
 *       node tools/bump-ver.js --dry    → 바꾸지 않고 결과만 표시
 * 규칙: 형식은 YYYYMMDD + 알파벳. 오늘 날짜와 같으면 알파벳만 다음 글자(b→c), 날짜가 다르면 오늘 날짜 + 'a'.
 * 파일을 고쳐 올리기 직전에 한 번 실행하면 서비스 워커(sw.js)가 새 js·css 를 받습니다. */
const fs=require('fs'),path=require('path');
const f=path.join(__dirname,'..','index.html'),dry=process.argv.includes('--dry');
const s=fs.readFileSync(f,'utf8'),m=s.match(/var APP_VER='(\d{8})([a-z])';/);
if(!m){console.error("index.html 에서 APP_VER='YYYYMMDDx' 를 찾지 못했습니다");process.exit(1)}
const d=new Date(),today=''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
let next;
if(m[1]>=today){/* 파일 날짜가 오늘 이후여도 버전이 내려가지 않게 */if(m[2]==='z'){console.error('오늘 알파벳이 z 까지 모두 사용됨 — 직접 정해 주세요');process.exit(1)}next=m[1]+String.fromCharCode(m[2].charCodeAt(0)+1)}
else next=today+'a';
console.log('APP_VER '+m[1]+m[2]+' → '+next+(dry?' (미적용)':''));
if(!dry)fs.writeFileSync(f,s.replace(m[0],"var APP_VER='"+next+"';"));
