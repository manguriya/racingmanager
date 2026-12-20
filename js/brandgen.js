/* ---------- 로고 생성기 (2026-12-21) ----------
   팀 로고·스폰서 로고를 SVG 글자로 만들어 주는 순수 함수 모음. 화면(DOM)에 의존하지 않아서 게임(js/brand.js)과 파일 생성 도구(tools/gen-brand.js)가 같이 쓴다.
   · 팀 로고   : 모양 12 × 바탕 6 × 테두리 4 × 심볼 28 × 장식 6 × 색 3 × 글자.  bgTeamAuto(이름,색,국적,리버리) 가 이름·국적에 어울리는 설계를 고른다.
   · 스폰서 로고: 배지 6 × 스타일 3 × 아이콘 48.  bgSponsorAuto(이름,분야,번호) 가 이름의 뜻(타이어·커피·은행…)에 맞는 아이콘을 고른다.
   모든 선택은 이름의 해시로 정해져서 같은 이름이면 항상 같은 로고가 나온다. */
(function(){
const H=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const hex=c=>{c=String(c||'#888888');if(/^#[0-9a-f]{3}$/i.test(c))c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];return/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():'#888888'};
const mix=(a,b,t)=>{a=hex(a);b=hex(b);const f=k=>parseInt(a.slice(k,k+2),16),g=k=>parseInt(b.slice(k,k+2),16),m=k=>Math.round(f(k)+(g(k)-f(k))*t).toString(16).padStart(2,'0');return'#'+m(1)+m(3)+m(5)};
const dark=(c,t)=>mix(c,'#000000',t),lite=(c,t)=>mix(c,'#ffffff',t),lum=c=>{c=hex(c);const f=k=>parseInt(c.slice(k,k+2),16)/255;return .299*f(1)+.587*f(3)+.114*f(5)};
function hsl(h,s,l){h=((h%360)+360)%360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12,c=l-a*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(255*c).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
const hue=c=>{c=hex(c);const r=parseInt(c.slice(1,3),16)/255,g=parseInt(c.slice(3,5),16)/255,b=parseInt(c.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;let h=mx==r?((g-b)/d)%6:mx==g?(b-r)/d+2:(r-g)/d+4;return(h*60+360)%360};

/* 나라 대표색 (국기 느낌의 3색) — 팀 로고 장식 · 선수 헬멧 기본색 */
const FLAG={GBR:['#012169','#ffffff','#c8102e'],ITA:['#009246','#ffffff','#ce2b37'],FRA:['#0055a4','#ffffff','#ef4135'],USA:['#3c3b6e','#ffffff','#b22234'],BRA:['#009c3b','#ffdf00','#002776'],BEL:['#111111','#fae042','#ed2939'],NED:['#ae1c28','#ffffff','#21468b'],JPN:['#ffffff','#bc002d','#111111'],AUS:['#00008b','#ffcd00','#e4002b'],ESP:['#aa151b','#f1bf00','#aa151b'],CAN:['#d80621','#ffffff','#d80621'],AUT:['#ed2939','#ffffff','#ed2939'],MEX:['#006847','#ffffff','#ce1126'],KOR:['#ffffff','#cd2e3a','#0047a0'],MON:['#ce1126','#ffffff','#ce1126'],HUN:['#ce2939','#ffffff','#477050'],CHN:['#de2910','#ffde00','#de2910'],MAS:['#010066','#cc0001','#ffcc00'],SGP:['#ef3340','#ffffff','#ef3340'],UAE:['#00732f','#ffffff','#ff0000'],QAT:['#8a1538','#ffffff','#8a1538'],BRN:['#ce1126','#ffffff','#ce1126'],AZE:['#00b5e2','#ef3340','#509e2f'],MAR:['#c1272d','#006233','#c1272d']};

/* ====================== 팀 로고 ====================== */
const T_SHAPE=['방패','히터 방패','원','육각','마름모','배지','팔각','둥근 사각','오각','타원','제비꼬리','문장'],
 T_FILL=['단색','세로 분할','대각 분할','가로 줄무늬','윗띠','방사'],T_BORDER=['외곽선','이중선','굵은 외곽','광택'],T_EXTRA=['없음','별 3개','날개','월계수','국기 띠','링'],
 T_SYM=['이니셜','별','번개','날개','셰브런','링','산','불꽃','왕관','태양','컴퍼스','꽃','뿔','발톱','체커 깃발','휠','화살표','보석','원자','십자','서킷','탑','잎','삼성','말굽','게이지','달','파도'];
const T_SHP=['M32 4 L58 12 V32 C58 46 46 56 32 61 C18 56 6 46 6 32 V12Z','M8 8 H56 V34 C56 48 44 56 32 62 C20 56 8 48 8 34Z','M32 4 A28 28 0 1 1 31.9 4Z','M32 4 L56 18 V46 L32 60 L8 46 V18Z','M32 3 L60 32 L32 61 L4 32Z','M8 8 H56 V44 L32 60 L8 44Z','M20 4 H44 L60 20 V44 L44 60 H20 L4 44 V20Z','M14 6 H50 Q58 6 58 14 V50 Q58 58 50 58 H14 Q6 58 6 50 V14 Q6 6 14 6Z','M32 4 L60 25 L50 58 H14 L4 25Z','M32 4 A22 28 0 1 1 31.9 4Z','M8 6 H56 V54 L32 46 L8 54Z','M10 6 H54 V36 C54 48 44 54 38 58 L32 62 L26 58 C20 54 10 48 10 36Z'];
function star(cx,cy,R,r,n){n=n||5;let p=[];for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,q=i%2?r:R;p.push((cx+q*Math.cos(a)).toFixed(1)+','+(cy+q*Math.sin(a)).toFixed(1))}return p.join(' ')}
function tSym(sy,c,ch,c2){switch(sy){
 case 1:return`<polygon fill="${c}" points="${star(32,33,19,8)}"/>`;
 case 2:return`<path fill="${c}" d="M37 11 L19 36 H30 L26 54 L45 27 H34Z"/>`;
 case 3:return`<path fill="${c}" d="M8 40 C18 27 34 22 56 25 C45 29 38 33 36 40 C30 35 19 35 8 40Z"/><path fill="${c}" opacity=".7" d="M15 47 C24 38 35 35 48 38 C41 41 37 45 35 50 C29 46 22 45 15 47Z"/>`;
 case 4:return`<path fill="none" stroke="${c}" stroke-width="6.5" d="M14 27 L32 14 L50 27 M14 43 L32 30 L50 43"/>`;
 case 5:return`<circle cx="32" cy="33" r="15" fill="none" stroke="${c}" stroke-width="6.5"/><circle cx="32" cy="33" r="5" fill="${c}"/>`;
 case 6:return`<path fill="${c}" d="M9 49 L26 19 L34 33 L40 24 L55 49Z"/><path fill="#fff" opacity=".85" d="M26 19 L30 27 L26 25 L22 27Z"/>`;
 case 7:return`<path fill="${c}" d="M32 9 C42 25 49 31 49 41 C49 51 41 56 32 56 C23 56 15 51 15 41 C15 32 27 27 32 9Z"/><path fill="${c2}" opacity=".55" d="M32 31 C37 39 40 42 40 46 C40 51 36 53 32 53 C28 53 24 51 24 46 C24 42 29 40 32 31Z"/>`;
 case 8:return`<path fill="${c}" d="M11 45 L13 21 L24 32 L32 14 L40 32 L51 21 L53 45Z"/><rect x="11" y="47" width="42" height="6" rx="2" fill="${c}"/>`;
 case 9:return`<circle cx="32" cy="33" r="9" fill="${c}"/>`+Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return`<path d="M${(32+13*Math.cos(a)).toFixed(1)} ${(33+13*Math.sin(a)).toFixed(1)} L${(32+(k%2?19:22)*Math.cos(a)).toFixed(1)} ${(33+(k%2?19:22)*Math.sin(a)).toFixed(1)}" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`}).join('');
 case 10:return`<polygon fill="${c}" points="32,9 36,29 56,33 36,37 32,57 28,37 8,33 28,29"/><polygon fill="${c}" opacity=".6" points="46,19 36,30 34,28 40,26"/><polygon fill="${c}" opacity=".6" points="18,19 28,29 30,31 24,40"/>`;
 case 11:return Array.from({length:5},(_,k)=>`<ellipse cx="32" cy="21" rx="7.5" ry="11.5" fill="${c}" transform="rotate(${k*72} 32 33)"/>`).join('')+`<circle cx="32" cy="33" r="4.2" fill="${c2}"/>`;
 case 12:return`<path fill="${c}" d="M21 31 Q32 42 43 31 L40 47 Q32 54 24 47Z"/><path fill="${c}" d="M20 30 C9 30 7 18 11 13 C13 22 19 24 25 26Z"/><path fill="${c}" d="M44 30 C55 30 57 18 53 13 C51 22 45 24 39 26Z"/><circle cx="28" cy="38" r="1.8" fill="${c2}"/><circle cx="36" cy="38" r="1.8" fill="${c2}"/>`;
 case 13:return[0,12,24].map(o=>`<path fill="${c}" d="M${14+o} 12 Q${27+o} 33 ${20+o} 54 Q${10+o} 33 ${14+o} 12Z"/>`).join('');
 case 14:{let s=`<path d="M17 12 V54" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`;for(let i=0;i<4;i++)for(let j=0;j<3;j++)s+=`<rect x="${20+i*8.5}" y="${13+j*8.5+Math.sin(i*1.2)*1.6}" width="8.5" height="8.5" fill="${(i+j)%2?c:c2}"${(i+j)%2?'':' opacity=".9"'}/>`;return s}
 case 15:return`<circle cx="32" cy="33" r="19" fill="none" stroke="${c}" stroke-width="6"/><circle cx="32" cy="33" r="5.5" fill="${c}"/><path d="M32 33 V15 M32 33 L16 42 M32 33 L48 42" stroke="${c}" stroke-width="4.5"/>`;
 case 16:return`<path fill="${c}" d="M12 38 L32 12 L52 38 L40 38 L40 54 L24 54 L24 38Z"/>`;
 case 17:return`<path fill="${c}" d="M20 16 H44 L55 29 L32 55 L9 29Z"/><path fill="none" stroke="${c2}" stroke-opacity=".7" stroke-width="2" d="M9 29 H55 M20 16 L26 29 L32 55 L38 29 L44 16"/>`;
 case 18:return[0,60,120].map(a=>`<ellipse cx="32" cy="33" rx="22" ry="8.5" fill="none" stroke="${c}" stroke-width="3.6" transform="rotate(${a} 32 33)"/>`).join('')+`<circle cx="32" cy="33" r="5.5" fill="${c}"/>`;
 case 19:return`<path fill="${c}" d="M32 8 Q37 22 40 26 Q45 30 56 33 Q45 36 40 40 Q37 44 32 58 Q27 44 24 40 Q19 36 8 33 Q19 30 24 26 Q27 22 32 8Z"/>`;
 case 20:return`<path d="M16 50 C14 36 46 38 46 27 C46 18 26 18 20 26" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M16 50 C14 36 46 38 46 27 C46 18 26 18 20 26" fill="none" stroke="${c2}" stroke-opacity=".6" stroke-width="1.6" stroke-dasharray="3 3"/>`;
 case 21:return`<path fill="${c}" d="M17 52 V24 H23 V17 H29 V24 H35 V17 H41 V24 H47 V52Z"/><path fill="${c2}" opacity=".75" d="M28 52 V40 Q32 34 36 40 V52Z"/>`;
 case 22:return`<path fill="${c}" d="M14 50 C10 28 24 12 52 12 C54 38 40 52 14 50Z"/><path d="M14 50 C24 36 34 26 46 18" fill="none" stroke="${c2}" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/>`;
 case 23:return`<polygon fill="${c}" points="${star(32,22,10,4.2)}"/><polygon fill="${c}" points="${star(20,44,10,4.2)}"/><polygon fill="${c}" points="${star(44,44,10,4.2)}"/>`;
 case 24:return`<path d="M19 15 V36 A13 13 0 0 0 45 36 V15" fill="none" stroke="${c}" stroke-width="7.5" stroke-linecap="round"/>`+[[19,23],[19,32],[45,23],[45,32]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.8" fill="${c2}"/>`).join('');
 case 25:return`<path d="M13 46 A21 21 0 1 1 51 46" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M32 40 L42 24" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="40" r="4.5" fill="${c}"/>`;
 case 26:return`<path fill="${c}" d="M42 12 A21 21 0 1 0 42 54 A16.5 16.5 0 1 1 42 12Z"/>`;
 case 27:return[0,1,2].map(k=>`<path d="M10 ${25+k*11} Q18 ${17+k*11} 26 ${25+k*11} T42 ${25+k*11} T58 ${25+k*11}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`).join('');
 default:return`<text x="32" y="44" text-anchor="middle" font-family="Arial Black,Impact,Arial,sans-serif" font-weight="900" font-size="32" fill="${c}">${esc(ch||'R')}</text>`}}
function tExtra(ex,s){const c2=hex(s.c2);switch(ex){
 case 2:return`<g fill="${c2}" opacity=".95"><path d="M2 34 C6 24 12 20 18 20 L16 30 C12 31 8 33 5 38Z"/><path d="M62 34 C58 24 52 20 46 20 L48 30 C52 31 56 33 59 38Z"/><path d="M5 41 C9 35 14 33 19 33 L17 40 C13 41 10 43 8 46Z" opacity=".7"/><path d="M59 41 C55 35 50 33 45 33 L47 40 C51 41 54 43 56 46Z" opacity=".7"/></g>`;
 case 3:return`<g fill="${c2}" opacity=".9">`+[-1,1].map(sg=>Array.from({length:6},(_,k)=>`<ellipse cx="${32+sg*(24-Math.sin(k*.5)*2)}" cy="${48-k*6.4}" rx="2.4" ry="4.6" transform="rotate(${sg*(-25+k*9)} ${32+sg*(24-Math.sin(k*.5)*2)} ${48-k*6.4})"/>`).join('')).join('')+`</g>`;
 case 5:return`<circle cx="32" cy="32" r="30" fill="none" stroke="${c2}" stroke-width="1.6" stroke-dasharray="2 3" opacity=".8"/>`;
 default:return''}}
function bgTeamSVG(s,label){s={sh:0,fl:0,bd:0,sy:0,ex:0,c1:'#2f58b8',c2:'#f2f2f2',c3:'#15181d',...s};const c1=hex(s.c1),c2=hex(s.c2),c3=hex(s.c3),id=H(JSON.stringify(s)).toString(36),sh=T_SHP[s.sh%12],sc=(s.ex==2||s.ex==3||s.ex==5)?.8:1,tr=sc<1?` transform="translate(${(32*(1-sc)).toFixed(1)} ${(33*(1-sc)).toFixed(1)}) scale(${sc})"`:'',fg=FLAG[s.fg]||null,lb=(s.tx&&String(s.tx).trim())?String(s.tx).trim().slice(0,2):label;
 let o=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lite(c1,.2)}"/><stop offset="1" stop-color="${dark(c1,.32)}"/></linearGradient><clipPath id="c${id}"><path d="${sh}"/></clipPath><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
 o+=tExtra(s.ex,s);
 o+=`<g${tr}><g clip-path="url(#c${id})"><rect width="64" height="64" fill="url(#a${id})"/>`;
 switch(s.fl%6){case 1:o+=`<rect x="32" width="32" height="64" fill="${c3}"/>`;break;case 2:o+=`<polygon points="64,0 64,64 0,64" fill="${c3}"/>`;break;case 3:o+=`<rect y="21" width="64" height="11" fill="${c3}"/><rect y="43" width="64" height="11" fill="${c3}"/>`;break;case 4:o+=`<rect width="64" height="23" fill="${c3}"/>`;break;case 5:o+=Array.from({length:8},(_,k)=>`<polygon points="32,33 ${(32+60*Math.cos(k*Math.PI/4)).toFixed(1)},${(33+60*Math.sin(k*Math.PI/4)).toFixed(1)} ${(32+60*Math.cos((k+.5)*Math.PI/4)).toFixed(1)},${(33+60*Math.sin((k+.5)*Math.PI/4)).toFixed(1)}" fill="${c3}" opacity=".5"/>`).join('')}
 o+=`<rect width="64" height="32" fill="url(#g${id})"/></g>`;
 const b=s.bd%4;o+=`<path d="${sh}" fill="none" stroke="${b==2?dark(c2,.55):c2}" stroke-width="${b==2?5:3}" stroke-linejoin="round"/>`;
 if(b==1)o+=`<path d="${sh}" fill="none" stroke="${c3==c2?dark(c2,.4):c3}" stroke-width="1.2" stroke-linejoin="round" transform="translate(32 33) scale(.86) translate(-32 -33)"/>`;
 else if(b==3)o+=`<path d="${sh}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" transform="translate(32 33) scale(.9) translate(-32 -33)"/>`;
 else o+=`<path d="${sh}" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="1" transform="translate(32 33) scale(.88) translate(-32 -33)"/>`;
 if(s.ex==4&&fg)o+=`<g clip-path="url(#c${id})"><rect y="50" width="64" height="5" fill="${fg[0]}"/><rect y="55" width="64" height="5" fill="${fg[1]}"/><rect y="60" width="64" height="6" fill="${fg[2]}"/></g>`;
 if(s.ex==1)o+=`<polygon fill="${c2}" points="${star(20,15,3.8,1.6)}"/><polygon fill="${c2}" points="${star(32,12,4.4,1.8)}"/><polygon fill="${c2}" points="${star(44,15,3.8,1.6)}"/>`;
 const gy=s.ex==1?'translate(32 36) scale(.72) translate(-32 -33)':'translate(32 33) scale(.78) translate(-32 -33)';
 o+=`<g transform="${gy}"><g fill="#000" opacity=".28" transform="translate(1.6 2)">${tSym(s.sy%28,'#000',lb,'#000')}</g>${tSym(s.sy%28,c2,lb,c1)}</g></g></svg>`;
 return o}

/* 팀 이름·국적에 어울리는 로고 설계 */
const T_HAND={'스쿠데리아 로사 코르사':{sh:0,fl:0,bd:1,sy:24,ex:4,c1:'#d02a22',c2:'#ffd23a',c3:'#7a0f0c',fg:'ITA'},
 '유니언 실버 GP':{sh:2,fl:2,bd:1,sy:1,ex:5,c1:'#aeb6c4',c2:'#12285a',c3:'#c8102e'},
 '에투알 블뢰 레이싱':{sh:1,fl:1,bd:0,sy:10,ex:0,c1:'#1f4fc4',c2:'#ffffff',c3:'#e23b72'},
 '알펜 불 레이싱':{sh:11,fl:4,bd:1,sy:6,ex:0,c1:'#1c2a5e',c2:'#ffcc00',c3:'#e5242b'},
 '사쿠라 모터스포츠':{sh:2,fl:0,bd:2,sy:11,ex:5,c1:'#f4f1f2',c2:'#c8102e',c3:'#1a1a1a'},
 '오라녀 레이싱':{sh:0,fl:0,bd:1,sy:8,ex:3,c1:'#f28a1f',c2:'#1b2f6e',c3:'#ffffff'},
 '스타 스트라이프 레이싱':{sh:1,fl:3,bd:0,sy:1,ex:0,c1:'#1c3f94',c2:'#ffffff',c3:'#c8102e'},
 '로호 이베리아 팀':{sh:6,fl:4,bd:1,sy:9,ex:0,c1:'#ffc400',c2:'#c60b1e',c3:'#c60b1e'},
 '브리티시 레이싱 그린':{sh:9,fl:0,bd:1,sy:3,ex:0,c1:'#0b6b4f',c2:'#c9e265',c3:'#f2f2f2'}};
const T_KEY=[[/별|스타|star/i,1],[/알펜|산|마운|peak/i,6],[/태양|해|로호|sun/i,9],[/왕|킹|크라운|오라녀|crown/i,8],[/꽃|벚|사쿠라/,11],[/불꽃|플레임|파이어|inferno/i,7],[/번개|볼트|썬더|라이트닝/i,2],[/날개|윙|그린|wing/i,3],[/불$|불 |황소|bull/,12],[/발톱|호랑|늑대|매|독수리|팔콘|이글/,13],[/체커|깃발|플래그/,14],[/휠|바퀴|기어/,15],[/화살|애로|로켓|스피드|벨로시티/,16],[/다이아|보석|주얼|크리스탈/,17],[/에투알|컴퍼스|노스|북극/,10],[/달|문|문라이트/,26],[/파도|웨이브|오션|마린/,27],[/서킷|트랙|라인/,20],[/탑|캐슬|성|타워/,21],[/잎|리프|숲/,22],[/말굽|이베리아/,24],[/게이지|터보/,25],[/원자|아톰|퀀텀/,18]];
const T_POOLSY=[1,2,3,4,6,7,9,10,14,15,16,17,20,25,26,27,5,18];
function bgTeamAuto(name,color,nat,liv,salt){name=String(name||'');if(T_HAND[name]&&!salt)return{...T_HAND[name]};
 const h=H(name+'#lg'+(salt||'')),L=liv||{},c1=hex(color||L.b||'#2f58b8'),light=lum(c1)>.58;let sy=-1;for(const[re,i]of T_KEY)if(re.test(name)){sy=i;break}if(sy<0)sy=T_POOLSY[(h>>>3)%T_POOLSY.length];
 const c2=light?(lum(L.a||'#15181d')<.4?L.a:'#15181d'):(lum(L.p||'#f2f2f2')>.6?L.p:'#f2f2f2'),c3=[L.a,L.p,mix(c1,'#000000',.45),mix(c1,'#ffffff',.5)].filter(x=>x&&hex(x)!=c1&&hex(x)!=hex(c2))[(h>>>9)%3]||dark(c1,.4),fg=FLAG[nat]?nat:null;
 return{sh:h%12,fl:[0,0,1,2,3,4,5][(h>>>5)%7],bd:(h>>>8)%4,sy,ex:fg&&(h>>>12)%3==0?4:[0,0,0,1,2,3,5][(h>>>14)%7],c1,c2:hex(c2),c3:hex(c3),fg}}
function bgTeamRandom(){const r=n=>Math.floor(Math.random()*n),col=()=>hsl(r(360),45+r(40),35+r(25));const c1=col();return{sh:r(12),fl:r(6),bd:r(4),sy:r(28),ex:r(6),c1,c2:lum(c1)>.55?'#15181d':'#f2f2f2',c3:col(),fg:Object.keys(FLAG)[r(24)]}}

/* ====================== 스폰서 로고 ====================== */
const S_ICON=['기어','휠','물방울','번개','플러그','태양','풍력','신호','폰','지구','비행기','로켓','배','닻','별','기둥','우산','차트','코인','칩','네트워크','화면','구름','카트','가방','연꽃','스우시','시계','왕관','보석','십자','하트','잎','DNA','상자','트럭','건물','잉곳','로봇팔','컵','밀','가게','자동차','방패','파도','불꽃','책','이니셜'];
function sIcon(i,c,ch){const k=c;switch(i){
 case 0:return`<circle cx="24" cy="24" r="12" fill="none" stroke="${k}" stroke-width="7" stroke-dasharray="4.7 4.7"/><circle cx="24" cy="24" r="9" fill="none" stroke="${k}" stroke-width="4"/><circle cx="24" cy="24" r="3" fill="${k}"/>`;
 case 1:return`<circle cx="24" cy="24" r="15" fill="none" stroke="${k}" stroke-width="6"/><circle cx="24" cy="24" r="4" fill="${k}"/><path stroke="${k}" stroke-width="3" d="M24 24V12M24 24L14 30M24 24L34 30"/>`;
 case 2:return`<path fill="${k}" d="M24 5 C32 16 38 23 38 30 C38 38 31 43 24 43 C17 43 10 38 10 30 C10 23 16 16 24 5Z"/>`;
 case 3:return`<path fill="${k}" d="M28 4 L13 26 H22 L19 44 L35 21 H26Z"/>`;
 case 4:return`<path fill="${k}" d="M15 6 H20 V15 H28 V6 H33 V15 H35 V24 C35 29 31 32 27 32 V44 H21 V32 C17 32 13 29 13 24 V15 H15Z"/>`;
 case 5:return`<circle cx="24" cy="24" r="8" fill="${k}"/>`+Array.from({length:8},(_,j)=>{const a=j*Math.PI/4;return`<path d="M${(24+12*Math.cos(a)).toFixed(1)} ${(24+12*Math.sin(a)).toFixed(1)} L${(24+18*Math.cos(a)).toFixed(1)} ${(24+18*Math.sin(a)).toFixed(1)}" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`}).join('');
 case 6:return`<path d="M24 24 V44" stroke="${k}" stroke-width="3"/>`+[0,120,240].map(a=>`<path fill="${k}" d="M24 24 L21.5 5 Q24 3 26.5 5Z" transform="rotate(${a} 24 24)"/>`).join('')+`<circle cx="24" cy="24" r="3.2" fill="${k}"/>`;
 case 7:return`<path fill="none" stroke="${k}" stroke-width="3.6" stroke-linecap="round" d="M9 19 A21 21 0 0 1 39 19 M14 26 A13 13 0 0 1 34 26 M19 33 A5.5 5.5 0 0 1 29 33"/><circle cx="24" cy="39" r="2.8" fill="${k}"/>`;
 case 8:return`<rect x="13" y="5" width="22" height="38" rx="5" fill="none" stroke="${k}" stroke-width="3.6"/><circle cx="24" cy="37" r="2.4" fill="${k}"/><path d="M20 10 H28" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`;
 case 9:return`<circle cx="24" cy="24" r="17" fill="none" stroke="${k}" stroke-width="3.2"/><ellipse cx="24" cy="24" rx="7.5" ry="17" fill="none" stroke="${k}" stroke-width="2.6"/><path d="M7 24 H41 M10 15 H38 M10 33 H38" stroke="${k}" stroke-width="2.4"/>`;
 case 10:return`<path fill="${k}" d="M5 22 L43 7 L33 41 L23 29 L16 34 L18 25Z"/>`;
 case 11:return`<path fill="${k}" d="M24 3 C31 10 33 19 31 31 H17 C15 19 17 10 24 3Z"/><path fill="${k}" d="M17 25 L9 34 L17 32Z M31 25 L39 34 L31 32Z"/><circle cx="24" cy="18" r="3.2" fill="rgba(0,0,0,.45)"/><path fill="${k}" opacity=".7" d="M20 34 H28 L24 45Z"/>`;
 case 12:return`<path fill="${k}" d="M6 29 H42 L37 39 H11Z"/><path fill="${k}" d="M23 7 V27 H11Z M26 12 V27 H37Z"/>`;
 case 13:return`<circle cx="24" cy="10" r="4" fill="none" stroke="${k}" stroke-width="3"/><path d="M24 14 V41 M16 22 H32 M9 30 C10 38 17 42 24 42 C31 42 38 38 39 30" fill="none" stroke="${k}" stroke-width="3.4" stroke-linecap="round"/>`;
 case 14:return`<polygon fill="${k}" points="24,5 29,18 43,18 32,27 36,41 24,33 12,41 16,27 5,18 19,18"/>`;
 case 15:return`<path fill="${k}" d="M24 6 L42 15 V19 H6 V15Z M10 22 H16 V35 H10Z M21 22 H27 V35 H21Z M32 22 H38 V35 H32Z M6 38 H42 V42 H6Z"/>`;
 case 16:return`<path fill="${k}" d="M24 6 C13 6 6 15 6 25 H42 C42 15 35 6 24 6Z"/><path d="M24 25 V38 C24 42 18 42 18 38" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`;
 case 17:return`<path d="M7 40 H42" stroke="${k}" stroke-width="3"/><rect x="9" y="26" width="6" height="12" fill="${k}"/><rect x="19" y="18" width="6" height="20" fill="${k}"/><rect x="29" y="22" width="6" height="16" fill="${k}"/><path d="M8 20 L20 10 L28 15 L40 6" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
 case 18:return`<circle cx="24" cy="24" r="17" fill="none" stroke="${k}" stroke-width="3.6"/><circle cx="24" cy="24" r="11" fill="none" stroke="${k}" stroke-width="1.8"/><path d="M24 15 V33 M28 18.5 H21.5 Q19.5 18.5 19.5 21 Q19.5 23.5 22 23.5 H26 Q28.5 23.5 28.5 26 Q28.5 28.5 26 28.5 H19.5" fill="none" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`;
 case 19:return`<rect x="13" y="13" width="22" height="22" rx="3" fill="none" stroke="${k}" stroke-width="3.4"/><rect x="19" y="19" width="10" height="10" fill="${k}"/><path stroke="${k}" stroke-width="3" d="M18 5V11M24 5V11M30 5V11M18 37V43M24 37V43M30 37V43M5 18H11M5 24H11M5 30H11M37 18H43M37 24H43M37 30H43"/>`;
 case 20:return`<g stroke="${k}" stroke-width="2.6"><path d="M24 10 L10 22 M24 10 L38 22 M10 22 L18 38 M38 22 L30 38 M18 38 H30 M24 10 L24 26 M10 22 L24 26 M38 22 L24 26"/></g>`+[[24,10],[10,22],[38,22],[18,38],[30,38],[24,26]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${k}"/>`).join('');
 case 21:return`<rect x="6" y="9" width="36" height="24" rx="3" fill="none" stroke="${k}" stroke-width="3.6"/><path d="M24 33 V40 M15 41 H33" stroke="${k}" stroke-width="3.4" stroke-linecap="round"/><path d="M12 26 L19 18 L25 24 L32 15" fill="none" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`;
 case 22:return`<path fill="${k}" d="M14 38 C7 38 5 29 11 26 C10 17 20 12 26 17 C32 12 42 17 40 26 C45 28 44 38 37 38Z"/>`;
 case 23:return`<path d="M5 8 H11 L15 30 H37 L41 14 H13" fill="none" stroke="${k}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="38" r="3.4" fill="${k}"/><circle cx="34" cy="38" r="3.4" fill="${k}"/>`;
 case 24:return`<path fill="${k}" d="M9 17 H39 L41 42 H7Z"/><path fill="none" stroke="${k}" stroke-width="3.4" d="M16 21 V13 A8 8 0 0 1 32 13 V21"/>`;
 case 25:return Array.from({length:5},(_,j)=>`<ellipse cx="24" cy="15" rx="5.5" ry="10" fill="${k}" transform="rotate(${j*72} 24 25)"/>`).join('')+`<circle cx="24" cy="25" r="4" fill="rgba(0,0,0,.3)"/>`;
 case 26:return`<path fill="${k}" d="M5 29 C13 38 30 43 43 14 C36 24 22 28 5 29Z"/>`;
 case 27:return`<circle cx="24" cy="25" r="13" fill="none" stroke="${k}" stroke-width="4"/><path d="M24 25 V17 M24 25 L30 29" stroke="${k}" stroke-width="3" stroke-linecap="round"/><path d="M19 4 H29 L28 11 H20Z M19 44 H29 L28 37 H20Z" fill="${k}"/>`;
 case 28:return`<path fill="${k}" d="M7 34 L9 15 L18 24 L24 9 L30 24 L39 15 L41 34Z"/><rect x="7" y="37" width="34" height="5" rx="1.5" fill="${k}"/>`;
 case 29:return`<path fill="${k}" d="M14 8 H34 L44 19 L24 42 L4 19Z"/><path fill="none" stroke="rgba(0,0,0,.4)" stroke-width="2" d="M4 19 H44 M14 8 L19 19 L24 42 L29 19 L34 8"/>`;
 case 30:return`<path fill="${k}" d="M18 6 H30 V18 H42 V30 H30 V42 H18 V30 H6 V18 H18Z"/>`;
 case 31:return`<path fill="${k}" d="M24 42 C8 30 4 20 8 13 C12 7 20 8 24 15 C28 8 36 7 40 13 C44 20 40 30 24 42Z"/><path d="M8 25 H18 L21 18 L26 32 L29 25 H40" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
 case 32:return`<path fill="${k}" d="M8 38 C8 18 22 8 42 8 C42 28 32 42 12 42Z"/><path fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2.4" stroke-linecap="round" d="M10 40 C18 28 26 20 36 14"/>`;
 case 33:return`<path d="M14 6 C14 18 34 18 34 30 C34 38 28 42 24 44 M34 6 C34 18 14 18 14 30 C14 38 20 42 24 44" fill="none" stroke="${k}" stroke-width="3.4" stroke-linecap="round"/><path d="M17 12 H31 M17 24 H31 M17 36 H31" stroke="${k}" stroke-width="2.4"/>`;
 case 34:return`<path fill="${k}" d="M5 15 L24 6 L43 15 V33 L24 42 L5 33Z"/><path fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2.4" d="M5 15 L24 24 L43 15 M24 24 V42"/>`;
 case 35:return`<rect x="3" y="14" width="25" height="18" rx="2" fill="${k}"/><path fill="${k}" d="M30 19 H38 L45 26 V32 H30Z"/><circle cx="13" cy="35" r="4.6" fill="${k}" stroke="rgba(0,0,0,.5)" stroke-width="1.6"/><circle cx="36" cy="35" r="4.6" fill="${k}" stroke="rgba(0,0,0,.5)" stroke-width="1.6"/>`;
 case 36:return`<path fill="${k}" d="M6 42 V20 H17 V42Z M20 42 V11 H31 V42Z M34 42 V25 H43 V42Z"/><path d="M26 11 V5 H44 M44 5 V10" fill="none" stroke="${k}" stroke-width="2.4"/>`;
 case 37:return`<path fill="${k}" d="M3 40 L8 29 H22 L27 40Z M21 40 L26 29 H40 L45 40Z M12 28 L17 17 H31 L36 28Z"/>`;
 case 38:return`<rect x="6" y="36" width="20" height="7" rx="2" fill="${k}"/><path d="M14 36 L20 20 L36 12" fill="none" stroke="${k}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="36" r="4" fill="${k}" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/><circle cx="20" cy="20" r="3.6" fill="${k}" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/><path d="M34 6 L42 10 L38 17 M34 6 L30 14" fill="none" stroke="${k}" stroke-width="3" stroke-linecap="round"/>`;
 case 39:return`<path fill="${k}" d="M8 17 H34 V28 C34 35 29 40 21 40 C13 40 8 35 8 28Z"/><path d="M34 20 H38 C42 20 42 30 36 30" fill="none" stroke="${k}" stroke-width="3"/><path d="M14 4 C12 8 16 10 14 13 M21 4 C19 8 23 10 21 13 M28 4 C26 8 30 10 28 13" fill="none" stroke="${k}" stroke-width="2.4" stroke-linecap="round"/>`;
 case 40:return`<path d="M24 44 V10" stroke="${k}" stroke-width="2.6"/>`+[0,1,2,3].map(j=>`<ellipse cx="17" cy="${14+j*8}" rx="3.4" ry="6" fill="${k}" transform="rotate(-35 17 ${14+j*8})"/><ellipse cx="31" cy="${14+j*8}" rx="3.4" ry="6" fill="${k}" transform="rotate(35 31 ${14+j*8})"/>`).join('');
 case 41:return`<path fill="${k}" d="M5 10 H43 L46 20 C46 24 40 24 38 21 C36 24 30 24 28 21 C26 24 20 24 18 21 C16 24 10 24 8 21 C6 24 2 24 2 20Z"/><path fill="${k}" d="M8 27 H40 V43 H28 V33 H20 V43 H8Z"/>`;
 case 42:return`<path fill="${k}" d="M4 31 L8 22 C9 19 11 18 14 18 H27 C29 18 30 19 32 21 L35 26 L42 28 C44 29 45 30 45 32 V34 H4Z"/><circle cx="14" cy="35" r="5" fill="${k}" stroke="rgba(0,0,0,.55)" stroke-width="1.8"/><circle cx="35" cy="35" r="5" fill="${k}" stroke="rgba(0,0,0,.55)" stroke-width="1.8"/>`;
 case 43:return`<path fill="${k}" d="M24 4 L41 10 V24 C41 34 34 41 24 45 C14 41 7 34 7 24 V10Z"/><path d="M15 24 L22 31 L34 17" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
 case 44:return[0,1,2].map(j=>`<path d="M4 ${16+j*10} Q10 ${8+j*10} 16 ${16+j*10} T28 ${16+j*10} T44 ${16+j*10}" fill="none" stroke="${k}" stroke-width="4" stroke-linecap="round"/>`).join('');
 case 45:return`<path fill="${k}" d="M24 4 C31 13 38 18 38 28 C38 37 32 43 24 43 C16 43 10 37 10 28 C10 24 12 21 14 19 C14 24 18 26 20 24 C18 17 20 10 24 4Z"/>`;
 case 46:return`<path fill="${k}" d="M7 9 H22 Q24 9 24 11 V42 Q20 38 7 38Z M41 9 H26 Q24 9 24 11 V42 Q28 38 41 38Z"/>`;
 default:return`<text x="24" y="35" text-anchor="middle" font-family="Arial Black,Impact,Arial,sans-serif" font-weight="900" font-size="28" fill="${k}">${esc(ch||'S')}</text>`}}
const S_BADGE=['M12 2 H36 Q46 2 46 12 V36 Q46 46 36 46 H12 Q2 46 2 36 V12 Q2 2 12 2Z','M24 2 A22 22 0 1 1 23.9 2Z','M24 2 L44 13 V35 L24 46 L4 35 V13Z','M24 2 L44 8 V26 C44 36 35 43 24 47 C13 43 4 36 4 26 V8Z','M24 2 L46 24 L24 46 L2 24Z','M15 2 H33 L46 15 V33 L33 46 H15 L2 33 V15Z'];
const S_SECT={auto:['#f28a1f',42],energy:['#00c9a0',3],telecom:['#2f8cff',7],travel:['#17b5a0',10],finance:['#8a9bb8',15],tech:['#9b6cf0',19],consumer:['#ff7aa8',24],industry:['#e8a33d',0],health:['#3fbf7f',30],logistics:['#5c8df0',34],luxury:['#d4af37',29],food:['#e8794a',40]};
const S_KEY=[[/타이어/,1],[/모터스|오토|카센터|정비|렌터|자동차|드라이브|세차/,42],[/모빌리티|페달/,16],[/정유|페트롤|가스|펌프|하이드로/,2],[/충전|일렉트릭|플러그|전기/,4],[/솔라리스|태양광|썬플로우|선셋/,5],[/윈드|풍력/,6],[/에너지솔루션|볼트|배터리|파워셀|이온|네오젠|에너지|스톰/,3],[/모바일|핑 |스파크|폰/,8],[/통신|텔레콤|네트|와이파이|위성|웨이브|보이스/,7],[/클라우드|데이터/,22],[/세미|칩|퀀텀|로직/,19],[/AI|넥서스|뉴럴|센서|바이트/,20],[/디스플레이|비전|엔터|픽셀|스튜디오|소프트|라이팅/,21],[/에어로|오비탈|로켓/,11],[/에어라인|에어웨이|항공|제트|에어포트|리오|라운지/,10],[/크루즈|마린|해운|하버|오션|요트/,12],[/호스피탈|스카이라인|호스텔|리조트|스테이|호텔|시브리즈/,14],[/투어|여행|글로브/,9],[/은행|뱅크|트러스트|자산/,15],[/보험|세이프|안심|해상|유니온/,43],[/라이프$|생명|카이로스|엠파이어/,43],[/증권|캐피|파이낸|베가|퍼스트/,17],[/카드|페이|핀테크|머니|코인|홀딩스|대부/,18],[/스포츠웨어|에이스|스타일웨이/,26],[/코스메틱|뷰티|루나|모닝글로우/,25],[/타임피스|크로노|시계|마에스트로|크라운/,27],[/럭셔리|아우라|다이아|주얼|쥬얼|엘리트|벨벳|프레스티지|아틀리에/,29],[/로봇|로보틱스|시그마|아크|크레인/,38],[/건설|빌드|그라닛|대원|모노리스|자재|스틸웍스/,36],[/철강|스틸|코어스틸|노던/,37],[/중공업|아틀라스|엔지니어|볼트앤너트/,0],[/바이오|에버그린|헬릭스|퓨어|바이탈|영양/,33],[/헬스|라이프원|메디|클리닉|웰니스|제약|하트|진단/,31],[/커피|이든|바리스타|음료|쿨드링크/,39],[/푸드|식품|도시락|브레드|한빛|프레시|스파이스|한상|팜/,40],[/마트|청솔|프라임|데일리|리테일|쇼핑|스마트카트|홈앤리빙/,41],[/택배|배송|스피드박스|패스트레인|카고|포트라인/,34],[/로지스|퀵런|운수|로드캐리|익스프레스/,35]];
function bgSectOf(n){n=String(n);
 if(/타이어|오토|카센터|모빌리티|모터스|정비|렌터|세차|페달|휠|드라이브/.test(n))return'auto';
 if(/에너지|전기|일렉트릭|페트롤|정유|충전|태양|가스|배터리|윈드|이온|볼트|스톰/.test(n))return'energy';
 if(/통신|텔레콤|모바일|네트|와이파이|위성|보이스|핑/.test(n))return'telecom';
 if(/에어|항공|라운지|투어|여행|호스피|크루즈|리조트|호스텔|웨이즈|제트/.test(n))return'travel';
 if(/파이낸|캐피|뱅크|은행|보험|증권|카드|자산|핀테크|페이|생명|해상|머니|코인|홀딩스/.test(n))return'finance';
 if(/소프트|AI|세미|디스플레이|디자인|로직|센서|뉴럴|엔터|스튜디오|칩|라이팅|클라우드|데이터|바이트/.test(n))return'tech';
 if(/리테일|스포츠웨어|코스메틱|패션|뷰티|마켓|쇼핑|하우스|라이프스타일/.test(n))return'consumer';
 if(/건설|철강|스틸|중공업|로보|엔지니어|펌프|중장비|산업|공구|자재/.test(n))return'industry';
 if(/바이오|헬스|클리닉|제약|영양|진단|웰니스/.test(n))return'health';
 if(/로지스|물류|배송|택배|카고|운수|해운|익스프레스|마린|패스트레인/.test(n))return'logistics';
 if(/럭셔리|타임피스|크로노|쥬얼|주얼|시계|요트|클럽|벨벳/.test(n))return'luxury';
 if(/푸드|커피|식품|도시락|음료|브레드|마트|팜|스파이스/.test(n))return'food';
 return Object.keys(S_SECT)[H(n)%12]}
function bgSponsorAuto(name,sect,idx){name=String(name);sect=sect||bgSectOf(name);const h=H(name+'#sp'),P=S_SECT[sect]||S_SECT.tech;let ic=-1;for(const[re,i]of S_KEY)if(re.test(name)){ic=i;break}if(ic<0)ic=P[1];
 const c1=hsl(hue(P[0])+((h%9)-4)*7,62+(h>>>4)%25,52+(h>>>8)%10),st=(h>>>3)%3;
 return{bs:(h>>>6)%6,st,ic,c1,c2:st==1?'#ffffff':lite(c1,.35),ch:name.replace(/\s/g,'').charAt(0)}}
function bgSponsorSVG(s){s={bs:0,st:0,ic:0,c1:'#2f8cff',c2:'#ffffff',ch:'S',...s};const c1=hex(s.c1),id='s'+H(JSON.stringify(s)).toString(36),sh=S_BADGE[s.bs%6],ic=sIcon(s.ic%48,s.st==2?dark(c1,.25):s.st==1?'#ffffff':hex(s.c2),s.ch);
 const fill=s.st==0?`url(#f${id})`:s.st==1?`url(#h${id})`:'#f3f5fa',strk=s.st==2?dark(c1,.1):c1;
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="f${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27345a"/><stop offset="1" stop-color="#111a30"/></linearGradient><linearGradient id="h${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lite(c1,.18)}"/><stop offset="1" stop-color="${dark(c1,.3)}"/></linearGradient></defs><path d="${sh}" fill="${fill}" stroke="${strk}" stroke-width="2.4" stroke-linejoin="round"/><g transform="translate(9.5 9.5) scale(.6)">${ic}</g></svg>`}
function bgSponsorRandom(){const r=n=>Math.floor(Math.random()*n),c1=hsl(r(360),60+r(25),50+r(12));return{bs:r(6),st:r(3),ic:r(48),c1,c2:lite(c1,.35),ch:'S'}}

const BG={H,hex,mix,dark,lite,lum,hsl,hue,FLAG,T_SHAPE,T_FILL,T_BORDER,T_EXTRA,T_SYM,S_ICON,S_SECT,bgTeamSVG,bgTeamAuto,bgTeamRandom,bgSponsorAuto,bgSponsorSVG,bgSponsorRandom,bgSectOf};
if(typeof module!='undefined'&&module.exports)module.exports=BG;else(typeof window!='undefined'?window:globalThis).BG=BG;
})();
