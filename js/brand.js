/* ---------- 브랜드 (2026-12-21): 팀 로고 · 스폰서 로고 · 선수 얼굴 · 선수 헬멧 ----------
   · 팀 로고   : AI 9팀은 img/team/*.png (제공된 엠블럼). 내 팀·그 밖의 팀은 SVG 자동 엠블럼(모양 5 × 심볼 8 × 색 2).
   · 스폰서 로고: 0~9번은 img/sponsor/*.png, 그 밖의 스폰서·파트너·메인 스폰서는 분야별 SVG 자동 로고.
   · 선수 얼굴 : 16×16 픽셀 초상화. 이름으로 항상 같은 얼굴이 나오고(국적에 따라 피부·머리색 가중), 내 선수는 꾸미기로 바꾼 값 d.fc 가 우선.
   · 선수 헬멧 : 선수마다 고유(무늬 12 · 바탕/무늬/포인트색 · 바이저). 이름으로 고정, 내 선수는 d.hm 이 우선. 팀을 옮겨도 헬멧은 그대로.
   저장 필드는 모두 추가형이라 SAVE_VERSION 은 그대로: 선수 d.fc(얼굴) · d.hm(헬멧), 팀 t.lg(로고). 없으면 이름으로 만든 기본값을 쓴다. */
const brH=s=>{let h=2166136261;for(const ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return(h^h>>>16)>>>0};
const brUri=svg=>'data:image/svg+xml,'+encodeURIComponent(svg);
const brHex=c=>{c=String(c||'#888888');if(/^#[0-9a-f]{3}$/i.test(c))c='#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];return/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():'#888888'};
function brMix(a,b,t){a=brHex(a);b=brHex(b);const f=k=>parseInt(a.slice(k,k+2),16),g=k=>parseInt(b.slice(k,k+2),16),m=k=>Math.round(f(k)+(g(k)-f(k))*t).toString(16).padStart(2,'0');return'#'+m(1)+m(3)+m(5)}
const brDark=(c,t)=>brMix(c,'#000000',t),brLite=(c,t)=>brMix(c,'#ffffff',t);

/* ====================== 팀 로고 ====================== */
const BR_TEAM_IMG={'스쿠데리아 로사 코르사':'rossa','유니언 실버 GP':'silver','에투알 블뢰 레이싱':'etoile','알펜 불 레이싱':'alpen','사쿠라 모터스포츠':'sakura','오라녀 레이싱':'oranje','스타 스트라이프 레이싱':'star','로호 이베리아 팀':'rojo','브리티시 레이싱 그린':'green'};
const BR_ART=[['rossa','로사 코르사'],['silver','실버 GP'],['etoile','에투알 블뢰'],['alpen','알펜 불'],['sakura','사쿠라'],['oranje','오라녀'],['star','스타 스트라이프'],['rojo','로호 이베리아'],['green','브리티시 그린'],['magma','제네시스 마그마']];
const BR_SHAPE=['방패','원','육각','마름모','배지'],BR_SYM=['이니셜','별','번개','날개','셰브런','링','산','불꽃'];
const BR_SHP=['M32 4 L58 12 V32 C58 46 46 56 32 61 C18 56 6 46 6 32 V12Z','M32 4 A28 28 0 1 1 31.9 4Z','M32 4 L56 18 V46 L32 60 L8 46 V18Z','M32 3 L60 32 L32 61 L4 32Z','M8 8 H56 V44 L32 60 L8 44Z'];
function brSymSVG(sy,c,ch){switch(sy){
 case 1:return`<polygon fill="${c}" points="32,14 37,26 50,27 40,36 43,49 32,42 21,49 24,36 14,27 27,26"/>`;
 case 2:return`<path fill="${c}" d="M37 12 L19 36 H30 L26 52 L45 26 H34Z"/>`;
 case 3:return`<path fill="${c}" d="M10 40 C20 28 34 24 54 26 C44 30 38 34 36 40 C30 36 20 36 10 40Z"/><path fill="${c}" opacity=".7" d="M16 46 C24 38 34 36 46 38 C40 41 36 44 34 48 C28 45 22 44 16 46Z"/>`;
 case 4:return`<path fill="none" stroke="${c}" stroke-width="6" stroke-linejoin="miter" d="M16 28 L32 16 L48 28 M16 44 L32 32 L48 44"/>`;
 case 5:return`<circle cx="32" cy="32" r="14" fill="none" stroke="${c}" stroke-width="6"/><circle cx="32" cy="32" r="5" fill="${c}"/>`;
 case 6:return`<path fill="${c}" d="M12 48 L27 20 L35 33 L41 25 L54 48Z"/>`;
 case 7:return`<path fill="${c}" d="M32 11 C41 25 47 31 47 40 C47 49 40 53 32 53 C24 53 17 49 17 40 C17 31 27 27 32 11Z"/>`;
 default:return`<text x="32" y="43" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="30" fill="${c}">${E(ch||'R')}</text>`}}
function brEmblemSVG(o,ch){const c1=brHex(o.c1),c2=brHex(o.c2),id='bg'+brH(JSON.stringify(o)).toString(36),sh=BR_SHP[o.sh%5];
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${brLite(c1,.22)}"/><stop offset="1" stop-color="${brDark(c1,.35)}"/></linearGradient></defs><path d="${sh}" fill="url(#${id})" stroke="${c2}" stroke-width="3" stroke-linejoin="round"/><path d="${sh}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1" transform="translate(32 32) scale(.86) translate(-32 -32)"/>${brSymSVG(o.sy%8,c2,ch)}</svg>`}
function brLogoDef(t){const L=(t.liv||(typeof autoLiv=='function'?autoLiv(t):{b:t.color,p:'#f2f2f2',a:'#15181d'})),h=brH(t.name+'#lg');
 return{k:'gen',sh:h%5,sy:(h>>>4)%8,c1:L.b||t.color,c2:(brLum(L.b||t.color)>.55)?(L.a||'#15181d'):(L.p||'#f2f2f2')}}
const brLum=c=>{c=brHex(c);const f=k=>parseInt(c.slice(k,k+2),16)/255;return .299*f(1)+.587*f(3)+.114*f(5)};
const brTeamOf=x=>typeof x=='string'?(G&&G.teams&&G.teams.find(t=>t.name==x))||null:x;
/* 팀 로고 <img> (px = 한 변) */
function brTeam(x,px){const t=brTeamOf(x),n=typeof x=='string'?x:x&&x.name;px=px||22;
 let lg=t&&t.lg;if(!lg&&BR_TEAM_IMG[n])lg={k:'art',n:BR_TEAM_IMG[n]};
 if(lg&&lg.k=='art')return`<img class="bi bit" width="${px}" height="${px}" alt="" src="img/team/${E(lg.n)}.png">`;
 if(!lg||lg.k!='gen')lg=t?brLogoDef(t):{k:'gen',sh:brH(n||'')%5,sy:(brH(n||'')>>>4)%8,c1:'#2f58b8',c2:'#f2f2f2'};
 return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brUri(brEmblemSVG(lg,t?tShort(t).charAt(0):String(n||'R').charAt(0)))}">`}

/* ====================== 스폰서 로고 ====================== */
const BR_SP_IMG=['auto','energy','telecom','air','bank','mobility','solaris','insurance','global','luxury'];/* SPX 0~9번 */
const BR_SECT={auto:['#f28a1f','#ffd27a'],energy:['#00d2a0','#7dffe0'],telecom:['#2f8cff','#8fd0ff'],travel:['#17b5a0','#8ff0d8'],finance:['#9aa8c0','#e0e8f6'],tech:['#9b6cf0','#d9c2ff'],consumer:['#ff7aa8','#ffc4d9'],industry:['#e8a33d','#ffe0a0'],health:['#4cc38a','#b8f5d4'],logistics:['#5c8df0','#bcd0ff'],luxury:['#d4af37','#f6e49a'],food:['#e8794a','#ffc9a8']};
function brSectIcon(s,c){switch(s){
 case'auto':return`<circle cx="24" cy="24" r="12" fill="none" stroke="${c}" stroke-width="4"/><circle cx="24" cy="24" r="3.5" fill="${c}"/><path stroke="${c}" stroke-width="3" d="M24 12V20M24 28V36M12 24H20M28 24H36"/>`;
 case'energy':return`<path fill="${c}" d="M27 6 L13 27 H22 L19 42 L35 20 H26Z"/>`;
 case'telecom':return`<path fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round" d="M10 20 A20 20 0 0 1 38 20 M15 26 A12 12 0 0 1 33 26 M20 32 A5 5 0 0 1 28 32"/><circle cx="24" cy="38" r="2.6" fill="${c}"/>`;
 case'travel':return`<path fill="${c}" d="M6 22 L42 8 L32 40 L23 29 L16 33 L18 25Z"/>`;
 case'finance':return`<path fill="${c}" d="M24 6 L42 15 V19 H6 V15Z M10 22 H16 V35 H10Z M21 22 H27 V35 H21Z M32 22 H38 V35 H32Z M6 38 H42 V42 H6Z"/>`;
 case'tech':return`<rect x="13" y="13" width="22" height="22" rx="3" fill="none" stroke="${c}" stroke-width="3.4"/><rect x="19" y="19" width="10" height="10" fill="${c}"/><path stroke="${c}" stroke-width="3" d="M18 6V12M24 6V12M30 6V12M18 36V42M24 36V42M30 36V42M6 18H12M6 24H12M6 30H12M36 18H42M36 24H42M36 30H42"/>`;
 case'consumer':return`<path fill="${c}" d="M10 16 H38 L40 42 H8Z"/><path fill="none" stroke="${c}" stroke-width="3.4" d="M17 20 V13 A7 7 0 0 1 31 13 V20"/>`;
 case'industry':return`<circle cx="24" cy="24" r="12" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="4.7 4.7"/><circle cx="24" cy="24" r="9" fill="none" stroke="${c}" stroke-width="4"/>`;
 case'health':return`<path fill="${c}" d="M18 6 H30 V18 H42 V30 H30 V42 H18 V30 H6 V18 H18Z"/>`;
 case'logistics':return`<path fill="${c}" d="M6 16 L24 7 L42 16 V34 L24 43 L6 34Z"/><path fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2.4" d="M6 16 L24 25 L42 16 M24 25 V43"/>`;
 case'luxury':return`<path fill="${c}" d="M14 8 H34 L44 19 L24 42 L4 19Z"/><path fill="none" stroke="rgba(0,0,0,.4)" stroke-width="2" d="M4 19 H44 M14 8 L19 19 L24 42 L29 19 L34 8"/>`;
 case'food':return`<path fill="${c}" d="M8 38 C8 18 22 8 42 8 C42 28 32 42 12 42Z"/><path fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2.4" stroke-linecap="round" d="M10 40 C18 28 26 20 36 14"/>`;
 default:return`<circle cx="24" cy="24" r="12" fill="${c}"/>`}}
function brSectOf(name){const n=String(name);
 if(/타이어|오토|카센터|모빌리티|모터스|정비|렌터|세차|페달|휠|드라이브/.test(n))return'auto';
 if(/에너지|전기|일렉트릭|페트롤|정유|충전|태양|가스|배터리|윈드|이온|볼트/.test(n))return'energy';
 if(/통신|텔레콤|모바일|네트|와이파이|위성|보이스|클라우드|핑/.test(n))return'telecom';
 if(/에어|항공|라운지|투어|여행|호스피|크루즈|리조트|호스텔|웨이즈|항공/.test(n))return'travel';
 if(/파이낸|캐피|뱅크|은행|보험|증권|카드|자산|핀테크|페이|라이프$|생명|해상/.test(n))return'finance';
 if(/소프트|AI|세미|디스플레이|디자인|로직|센서|뉴럴|엔터|스튜디오|칩|라이팅/.test(n))return'tech';
 if(/리테일|스포츠웨어|코스메틱|패션|뷰티|마켓|쇼핑|하우스|라이프스타일/.test(n))return'consumer';
 if(/건설|철강|스틸|중공업|로보|엔지니어|펌프|중장비|산업|공구|자재|아틀라스/.test(n))return'industry';
 if(/바이오|헬스|클리닉|제약|영양|진단|웰니스/.test(n))return'health';
 if(/로지스|물류|배송|택배|카고|운수|해운|익스프레스|마린/.test(n))return'logistics';
 if(/럭셔리|타임피스|크로노|쥬얼|주얼|시계|요트|클럽|벨벳/.test(n))return'luxury';
 if(/푸드|커피|식품|도시락|음료|브레드|마트|팜|스파이스/.test(n))return'food';
 return Object.keys(BR_SECT)[brH(n)%12]}
function brSpGenSVG(name,sect,col){const P=BR_SECT[sect]||BR_SECT.tech,c=col||P[0],h=brH(name),id='bs'+h.toString(36),k=h%3;
 const shape=k==0?`<rect x="2" y="2" width="44" height="44" rx="10"/>`:k==1?`<circle cx="24" cy="24" r="22"/>`:`<path d="M24 2 L44 13 V35 L24 46 L4 35 V13Z"/>`;
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26324f"/><stop offset="1" stop-color="#121a2d"/></linearGradient></defs><g fill="url(#${id})" stroke="${c}" stroke-width="2.4">${shape}</g><g transform="translate(9.6 9.6) scale(.6)">${brSectIcon(sect,brLite(c,.15))}</g></svg>`}
const brSpCol=i=>typeof SPCOL!='undefined'?SPCOL[i%SPCOL.length]:null;
/* 스폰서 번호(SPX/SP 인덱스)로 로고 */
function brSp(i,px){px=px||22;i=+i;if(i>=0&&i<BR_SP_IMG.length)return`<img class="bi bit" width="${px}" height="${px}" alt="" src="img/sponsor/${BR_SP_IMG[i]}.png">`;
 const x=typeof SPX!='undefined'&&SPX[i],name=x?x[0]:'스폰서 '+i,sect=x?x[2]:'tech';return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brUri(brSpGenSVG(name,sect,brSpCol(i)))}">`}
/* 이름으로 스폰서 로고 (파트너 후원사 · AI 팀 메인 스폰서) */
function brSpN(name,px){const i=typeof SPX!='undefined'?SPX.findIndex(x=>x[0]==name):-1;if(i>=0)return brSp(i,px);px=px||22;
 return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brUri(brSpGenSVG(name,brSectOf(name),null))}">`}

/* ====================== 선수 얼굴 (픽셀 초상화) ====================== */
const BR_SKIN=['#fbe0c3','#f0c8a0','#e0a878','#c68a5a','#a8693f','#8a4f2e','#6b3a22','#4a2616'],
 BR_HAIR=['#1c1410','#3a2414','#5a3a1e','#8a5a2a','#c9923a','#e8c66a','#b5472a','#b8b8bc','#eeeeee'],
 BR_GLC=['#111111','#3a5a9a','#a03030','#c9a030','#e0e0e0'],
 BR_BG=['#fbe7a6','#bfe3f0','#cfe8c4','#f4c9c9','#d9cdf0','#f7d9b5','#c4d6e8','#e4e4d0','#f0c8dc','#bde0d6'];
const BR_HSN=['짧은 머리','옆으로 넘김','민머리','아프로','긴 머리','모히칸','곱슬','스포츠형','가르마','포니테일'],
 BR_FHN=['없음','수염 자국','콧수염','턱수염','염소수염','구레나룻'],BR_MON=['미소','무표정','활짝','놀람','씩 웃음'],BR_GLN=['없음','둥근 안경','선글라스','고글'];
const BR_HS=[
 {b:[],f:[[4,3,8,1],[3,4,10,2],[3,6,1,2],[12,6,1,2]]},
 {b:[],f:[[4,3,8,1],[3,4,10,2],[3,6,1,3],[12,6,1,2],[4,6,4,1]]},
 {b:[],f:[]},
 {b:[[2,1,12,2],[1,2,14,7]],f:[[4,4,8,2]]},
 {b:[[3,3,10,10]],f:[[4,3,8,2],[3,4,1,9],[12,4,1,9]]},
 {b:[],f:[[7,1,2,4],[6,3,4,1]]},
 {b:[],f:[[4,3,8,1],[3,4,10,2],[3,6,1,2],[12,6,1,2],[4,2,2,1],[7,2,2,1],[10,2,2,1],[3,3,1,1],[12,3,1,1]]},
 {b:[],f:[[4,4,8,1],[4,5,1,1],[11,5,1,1]]},
 {b:[],f:[[4,3,8,2],[3,4,1,4],[12,4,1,4],[4,5,3,1],[9,5,3,1]]},
 {b:[[12,5,2,1],[13,6,1,5]],f:[[4,3,8,1],[3,4,10,2],[3,6,1,2],[12,6,1,2]]}];
const BR_ASIA=['KOR','JPN','CHN','TWN','HKG','THA','VNM','SGP','MYS','IDN','IND','PHL'];
function brFaceDef(name,nat){const r=(k,n)=>brH(name+'#'+k)%n,as=BR_ASIA.includes(nat);
 return{sk:as?[0,1,1,2,2][r('s',5)]:r('s',8),hs:r('h',10),hc:as?[0,0,0,1,1,2][r('c',6)]:r('c',9),fh:[0,0,0,0,0,1,2,3,4,5,0,0][r('f',12)],mo:r('m',5),gl:[0,0,0,0,0,1,1,2,3][r('g',9)],gc:r('gc',5),bg:r('b',10)}}
function brFaceSVG(a,shirt){const g=Array.from({length:16},()=>Array(16).fill(null)),R=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<16&&j>=0&&j<16)g[j][i]=c};
 const sk=BR_SKIN[a.sk%8],sd=brDark(sk,.16),hc=BR_HAIR[a.hc%9],hs=BR_HS[a.hs%10],fh=a.fh%6,gl=a.gl%4,gc=BR_GLC[a.gc%5],ink='#1b1013';
 hs.b.forEach(r=>R(r[0],r[1],r[2],r[3],hc));
 R(2,14,12,2,shirt);R(6,13,4,1,sd);R(7,14,2,1,sd);R(2,14,1,1,brLite(shirt,.15));
 R(4,4,8,9,sk);if(a.hs%10!=4){R(3,8,1,2,sk);R(12,8,1,2,sk)}
 hs.f.forEach(r=>R(r[0],r[1],r[2],r[3],hc));
 const bm=brMix(sk,hc,.35);
 if(fh==1)R(5,10,6,3,bm);else if(fh==2)R(6,10,4,1,hc);else if(fh==3){R(4,10,8,3,hc);R(4,9,1,1,hc);R(11,9,1,1,hc)}else if(fh==4){R(6,10,4,1,hc);R(7,11,2,2,hc)}else if(fh==5){R(4,7,1,4,hc);R(11,7,1,4,hc)}
 const mc=(fh==3||fh==4)&&brLum(hc)<.35?'#d9a090':'#3b1d1d',mo=a.mo%5;
 if(mo==0){R(6,10,1,1,mc);R(9,10,1,1,mc);R(7,11,2,1,mc)}else if(mo==1)R(6,11,4,1,mc);else if(mo==2){R(6,10,4,2,'#f6f6f6');R(5,10,1,1,mc);R(10,10,1,1,mc);R(6,12,4,1,mc)}else if(mo==3)R(7,10,2,2,mc);else{R(6,11,3,1,mc);R(9,10,1,1,mc)}
 if(gl==0){R(6,8,1,2,ink);R(9,8,1,2,ink)}else if(gl==1){R(5,7,3,1,gc);R(5,9,3,1,gc);R(5,8,1,1,gc);R(7,8,1,1,gc);R(8,7,3,1,gc);R(8,9,3,1,gc);R(8,8,1,1,gc);R(10,8,1,1,gc);R(6,8,1,1,ink);R(9,8,1,1,ink)}
 else if(gl==2){R(5,7,6,2,gc);R(4,7,1,1,gc);R(11,7,1,1,gc);R(6,7,1,1,brLite(gc,.35));R(9,7,1,1,brLite(gc,.35))}
 else{R(4,7,8,2,gc);R(5,8,2,1,brLite(gc,.45));R(9,8,2,1,brLite(gc,.45))}
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="${BR_BG[a.bg%10]}"/>`;
 for(let y=0;y<16;y++){let x=0;while(x<16){const c=g[y][x];if(!c){x++;continue}let w=1;while(x+w<16&&g[y][x+w]==c)w++;s+=`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;x+=w}}
 return s+'</svg>'}
/* 선수 → 얼굴 속성 / 소속팀 색 */
function brFindD(x){if(x&&typeof x=='object')return x;try{return typeof tlFindD=='function'?tlFindD(x):null}catch(e){return null}}
const brNameOf=x=>typeof x=='string'?x:x&&x.name||'';
function brFaceOf(x){const d=brFindD(x),n=brNameOf(x);return(d&&d.fc)||brFaceDef(n,d&&d.nat)}
function brShirtOf(x){const d=brFindD(x);let t=null;try{t=d&&G&&G.teams?G.teams.find(t=>t.drivers.includes(d)):null}catch(e){}return t?brHex(t.color):'#6b7690'}
function brFace(x,px){px=px||18;return`<img class="bi bif" width="${px}" height="${px}" alt="" src="${brUri(brFaceSVG(brFaceOf(x),brShirtOf(x)))}">`}

/* ====================== 선수 헬멧 ====================== */
const BR_PATN=['단색','중앙 줄무늬','쌍줄무늬','셰브런','선버스트','체커 띠','대각선 분할','물결','점무늬','탑 캡','번개','링'],BR_VZN=['다크','블랙','골드 미러','블루 미러','레드'],BR_VZ=['#141c2b','#07090c','#c9a23a','#3a7ad9','#c93a3a'];
const BR_HCOMBO=[['#f4f4f4','#d02a22','#1a1a1a'],['#1c2a5e','#ffcc00','#e5242b'],['#0b6b4f','#c9e265','#f2f2f2'],['#f28a1f','#1b2f6e','#f2f2f2'],['#15181d','#f5b942','#f2f2f2'],['#c8102e','#f2f2f2','#15181d'],['#2f58b8','#f2f2f2','#ffcc00'],['#7a35c8','#ffd84a','#f2f2f2'],['#e8e8ee','#2a8fd8','#15181d'],['#ffc400','#15181d','#c60b1e'],['#1d8a8f','#f2f2f2','#f5b942'],['#d94f8a','#15181d','#f2f2f2'],['#2a2f3a','#4cc38a','#f2f2f2'],['#8a1f2f','#f2d36b','#f2f2f2']];
function brHelmDef(name,teamColor){const h=brH(name+'#h'),c=BR_HCOMBO[h%BR_HCOMBO.length];let o={pat:(h>>>5)%12,c1:c[0],c2:c[1],c3:c[2],vz:(h>>>9)%5};
 if(teamColor){const t=brHex(teamColor),light=brLum(t)>.6;o.c1=t;o.c2=light?'#15181d':'#f4f4f4';o.c3=BR_HCOMBO[(h>>>3)%BR_HCOMBO.length][1]}return o}
function brHelmPat(p,c2,c3){switch(p){
 case 1:return`<path d="M4 24 C20 2 50 2 64 26" fill="none" stroke="${c2}" stroke-width="7"/><path d="M4 24 C20 2 50 2 64 26" fill="none" stroke="${c3}" stroke-width="2"/>`;
 case 2:return`<path d="M4 20 C20 -2 50 -2 64 22" fill="none" stroke="${c2}" stroke-width="4"/><path d="M4 29 C20 7 50 7 64 31" fill="none" stroke="${c3}" stroke-width="4"/>`;
 case 3:return[0,1,2].map(k=>`<path d="M${8+k*13} 56 L${22+k*13} 28 L${36+k*13} 56" fill="none" stroke="${k==1?c3:c2}" stroke-width="5"/>`).join('');
 case 4:return Array.from({length:12},(_,k)=>{const a=k*Math.PI/6;return`<path d="M34 30 L${(34+60*Math.cos(a)).toFixed(1)} ${(30+60*Math.sin(a)).toFixed(1)}" stroke="${k%2?c3:c2}" stroke-width="4"/>`}).join('');
 case 5:{let s='';for(let i=0;i<9;i++)for(let j=0;j<2;j++)s+=`<rect x="${i*8-2}" y="${38+j*5}" width="5" height="5" fill="${(i+j)%2?c2:c3}"/>`;return s}
 case 6:return`<path d="M0 64 L64 0 V64Z" fill="${c2}"/><path d="M0 64 L64 0" stroke="${c3}" stroke-width="3"/>`;
 case 7:return`<path d="M0 34 Q10 24 21 34 T42 34 T64 34 V64 H0Z" fill="${c2}"/><path d="M0 34 Q10 24 21 34 T42 34 T64 34" fill="none" stroke="${c3}" stroke-width="2.4"/>`;
 case 8:{let s='';for(let i=0;i<6;i++)for(let j=0;j<5;j++)s+=`<circle cx="${8+i*10+(j%2?5:0)}" cy="${12+j*9}" r="2.3" fill="${(i+j)%3?c2:c3}"/>`;return s}
 case 9:return`<path d="M0 0 H64 V20 Q32 34 0 20Z" fill="${c2}"/><path d="M0 22 Q32 36 64 22" fill="none" stroke="${c3}" stroke-width="3"/>`;
 case 10:return`<path d="M34 8 L20 32 H31 L24 56 L46 26 H34 L40 8Z" fill="${c2}" stroke="${c3}" stroke-width="2" stroke-linejoin="round"/>`;
 case 11:return`<circle cx="26" cy="34" r="15" fill="none" stroke="${c2}" stroke-width="5"/><circle cx="26" cy="34" r="6" fill="${c3}"/>`;
 default:return''}}
function brHelmSVG(o){const c1=brHex(o.c1),c2=brHex(o.c2),c3=brHex(o.c3),vz=BR_VZ[o.vz%5],id=brH(JSON.stringify(o)).toString(36),
 P='M6 42 C5 22 20 8 38 9 C54 10 62 24 60 40 C59.5 46 56 50 50 50 L14 50 C9 50 6.5 47 6 42Z';
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="hc${id}"><path d="${P}"/></clipPath><linearGradient id="hg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><linearGradient id="hv${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${brLite(vz,.35)}"/><stop offset=".45" stop-color="${vz}"/><stop offset="1" stop-color="${brDark(vz,.4)}"/></linearGradient></defs>
<ellipse cx="33" cy="58" rx="24" ry="3.2" fill="#000" opacity=".25"/>
<path d="M14 50 H50 L47 56 H17Z" fill="#1a1d24"/>
<g clip-path="url(#hc${id})"><rect width="64" height="64" fill="${c1}"/>${brHelmPat(o.pat%12,c2,c3)}<rect width="64" height="64" fill="url(#hg${id})"/></g>
<path d="${P}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="1.6"/>
<path d="M33 26 C44 21 58 26 60.5 38 L60.5 41 C60.5 43 58 43.5 56 43.5 L33 43.5Z" fill="url(#hv${id})" stroke="rgba(0,0,0,.6)" stroke-width="1.4"/>
<path d="M38 28 C45 26 53 28 57 33" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="22" cy="17" rx="9" ry="3.4" transform="rotate(-24 22 17)" fill="#fff" opacity=".3"/></svg>`}
function brHelmOf(x,teamColor){const d=brFindD(x);return(d&&d.hm)||brHelmDef(brNameOf(x),null)}
function brHelm(x,px){px=px||22;return`<img class="bi bih" width="${px}" height="${px}" alt="" src="${brUri(brHelmSVG(brHelmOf(x)))}">`}

/* ====================== 화면 곳곳의 이름 앞에 아이콘 붙이기 ======================
   선수·팀 이름은 거의 모두 .nl(눌러서 정보창) 또는 .tn(약칭) 글자로 그려지므로, 화면이 바뀔 때마다 아직 아이콘이 없는 이름 앞에 얼굴·로고를 끼워 넣는다 */
function brPass(root){if(!G||!G.teams||document.body.classList.contains('rc'))return;
 root.querySelectorAll('.nl[data-k="d"]:not([data-bi]),.nl[data-k="t"]:not([data-bi]),.tn:not(.nl):not([data-bi])').forEach(el=>{el.dataset.bi=1;if(el.closest('[data-noicon],button,option,select,svg,canvas'))return;
  let h='';try{if(el.dataset.k=='d')h=brFace(el.dataset.n,17);else{let n=el.dataset.k=='t'?el.dataset.n:null;if(!n){const tt=el.getAttribute('title'),t=G.teams.find(t=>t.name==tt||(typeof tDisp=='function'&&tDisp(t,2)==tt));n=t&&t.name}if(n&&G.teams.some(t=>t.name==n))h=brTeam(n,18)}}catch(e){}
  if(h)el.insertAdjacentHTML('beforebegin',h)})}
function brRefresh(){document.querySelectorAll('img.bi.bif,img.bi.bit').forEach(x=>{if(x.nextElementSibling&&x.nextElementSibling.dataset&&x.nextElementSibling.dataset.bi)x.remove()});document.querySelectorAll('[data-bi]').forEach(e=>delete e.dataset.bi);brPass(document.body)}
{let q=0,obs=null;const run=()=>{q=0;obs.disconnect();try{brPass(document.body)}catch(e){console.error(e)}finally{obs.observe(document.body,{childList:true,subtree:true})}};
 if(window.MutationObserver){obs=new MutationObserver(()=>{if(!q&&!document.body.classList.contains('rc'))q=requestAnimationFrame(run)});obs.observe(document.body,{childList:true,subtree:true})}}

/* ====================== 정보창 머리말 (팀 · 선수) ====================== */
function brTeamHead(t){const tt=typeof tiTitleOf=='function'?tiTitleOf(t):'',own=t.me;
 const dr=t.drivers.filter(Boolean).map(d=>`<div class="brdc">${brFace(d,48)}${brHelm(d,48)}<span><b>${E(d.name)}</b><span class="mut">${d.age||''}${d.age?'세':''}</span></span></div>`).join('');
 return`<div class="brhd">${brTeam(t,84)}<div class="brhm"><div class="brsp">${tt?`<span class="mut">메인 스폰서</span> ${brSpN(tt,22)}<b>${E(tt)}</b>`:'<span class="mut">메인 스폰서 없음</span>'}</div><div class="brdrs">${dr}</div>${own?`<button class="brbtn" onclick="brStudio('game')">🎨 로고 · 드라이버 · 헬멧 꾸미기</button>`:''}</div></div>`}
function brDrvHead(d,name){const own=d&&typeof tlOwn=='function'&&tlOwn(d);
 return`<div class="brhd">${brFace(d||name,96)}${brHelm(d||name,96)}<div class="brhm">${own?`<button class="brbtn" onclick="brStudio('game',${ME().drivers.indexOf(d)+1})">🎨 얼굴 · 헬멧 꾸미기</button>`:''}<span class="mut" style="font-size:12px">${E(d?d.name:name)}</span></div></div>`}
{const f=tlTeamHTML;tlTeamHTML=function(n){let h=f.apply(this,arguments);try{const t=G.teams.find(x=>x.name===n);if(t)h=brTeamHead(t)+h}catch(e){console.error(e)}return h}}
{const f=tlDrvHTML;tlDrvHTML=function(n){let h=f.apply(this,arguments);try{h=brDrvHead(brFindD(n),n)+h}catch(e){console.error(e)}return h}}

/* ====================== 꾸미기 스튜디오 ======================
   BRS.mode 'game' = 진행 중인 내 팀(저장됨), 'setup' = 새 게임 설정(SU.br, 게임 시작 때 적용) */
const BRS={mode:'game',tab:0};
const BRO={f:{sk:8,hs:10,hc:9,fh:6,mo:5,gl:4,gc:5,bg:10},h:{pat:12,vz:5},l:{sh:5,sy:8}};
function brP(){if(BRS.mode=='setup'){const b=(SU.br||={lg:null,f:[null,null],h:[null,null]}),nm=[SU.d1||'드라이버 1',SU.d2||'드라이버 2'];
  return{names:nm,color:SU.b,name:SU.name,lg:()=>b.lg||{k:'gen',sh:brH(SU.name||'')%5,sy:(brH(SU.name||'')>>>4)%8,c1:SU.b,c2:brLum(SU.b)>.55?SU.a:SU.p},setLg:v=>{b.lg=v},
   f:i=>b.f[i]||brFaceDef(nm[i]+'#me','KOR'),setF:(i,v)=>{b.f[i]=v},h:i=>b.h[i]||brHelmDef(nm[i]+'#me',SU.b),setH:(i,v)=>{b.h[i]=v},save:()=>{}}}
 const m=ME();return{names:m.drivers.map(d=>d.name),color:m.color,name:m.name,lg:()=>m.lg||brLogoDef(m),setLg:v=>{m.lg=v},f:i=>brFaceOf(m.drivers[i]),setF:(i,v)=>{m.drivers[i].fc=v},h:i=>m.drivers[i].hm||brHelmDef(m.drivers[i].name,m.color),setH:(i,v)=>{m.drivers[i].hm=v},save:()=>{try{save()}catch(e){}}}}
const brArt=n=>`img/team/${n}.png`;
function brPreview(){const P=brP(),i=BRS.tab-1,sh=BRS.mode=='game'?brHex(ME().color):brHex(P.color);
 if(BRS.tab==0){const L=P.lg();return`<div class="brpv">${L.k=='art'?`<img class="brbig" src="${brArt(L.n)}" alt="">`:`<img class="brbig" src="${brUri(brEmblemSVG(L,(P.name||'R').charAt(0)))}" alt="">`}<div class="brpvr">${[16,28,44].map(s=>brTeamImgFor(L,P,s)).join('')}</div></div>`}
 const f=P.f(i),h=P.h(i);return`<div class="brpv"><div class="brpvr"><img class="brbig bif" src="${brUri(brFaceSVG(f,sh))}" alt=""><img class="brbig" src="${brUri(brHelmSVG(h))}" alt=""></div><b>${E(P.names[i])}</b></div>`}
function brTeamImgFor(L,P,s){return L.k=='art'?`<img class="bi bit" width="${s}" height="${s}" src="${brArt(L.n)}" alt="">`:`<img class="bi bit" width="${s}" height="${s}" src="${brUri(brEmblemSVG(L,(P.name||'R').charAt(0)))}" alt="">`}
function brRows(){const P=brP(),i=BRS.tab-1;
 const opt=(g,k,label,names,sw)=>{const v=cur(g,k),n=BRO[g][k];return`<div class="brr"><b>${label}</b><button onclick="brStep('${g}','${k}',-1)">‹</button><span class="brv">${sw?`<i class="brsw" style="background:${sw[v%sw.length]}"></i>`:''}${names?E(names[v%names.length]):(v+1)+' / '+n}</span><button onclick="brStep('${g}','${k}',1)">›</button></div>`},
 col=(g,k,label)=>`<div class="brr"><b>${label}</b><span class="brv"><input type="color" value="${brHex(cur(g,k))}" oninput="brCol('${g}','${k}',this.value)"></span></div>`;
 function cur(g,k){return g=='l'?P.lg()[k]:g=='f'?P.f(i)[k]:P.h(i)[k]}
 if(BRS.tab==0){const L=P.lg(),art=L.k=='art',names=['자동 엠블럼',...BR_ART.map(a=>a[1])],ix=art?1+BR_ART.findIndex(a=>a[0]==L.n):0;
  return`<div class="brr"><b>로고</b><button onclick="brLogoPick(-1)">‹</button><span class="brv">${E(names[ix])}</span><button onclick="brLogoPick(1)">›</button></div>`+(art?`<p class="mut brnt">'자동 엠블럼'을 고르면 모양·심볼·색을 직접 정할 수 있어요.</p>`:opt('l','sh','모양',BR_SHAPE)+opt('l','sy','심볼',BR_SYM)+col('l','c1','바탕색')+col('l','c2','심볼 · 테두리색'))}
 return`<div class="brsec">얼굴</div>`+opt('f','sk','피부',null,BR_SKIN)+opt('f','hs','머리',BR_HSN)+opt('f','hc','머리색',null,BR_HAIR)+opt('f','fh','수염',BR_FHN)+opt('f','mo','입',BR_MON)+opt('f','gl','안경',BR_GLN)+opt('f','gc','안경색',null,BR_GLC)+opt('f','bg','배경',null,BR_BG)
  +`<div class="brsec">헬멧</div>`+opt('h','pat','무늬',BR_PATN)+col('h','c1','바탕색')+col('h','c2','무늬색')+col('h','c3','포인트색')+opt('h','vz','바이저',BR_VZN)}
function brStudio(mode,tab){BRS.mode=mode||'game';BRS.tab=tab==null?0:tab;let el=document.getElementById('brsm');if(!el){el=document.createElement('div');el.id='brsm';el.className='tlm';document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))brClose()})}
 brDraw();el.style.display='flex'}
function brDraw(){const el=document.getElementById('brsm'),P=brP(),tabs=['🛡 팀 로고',...P.names.map((n,i)=>'👤 '+(n.length>9?n.slice(0,9)+'…':n))];
 el.innerHTML=`<div class="tlb brs"><button class="tlx" data-x="1">✕</button><h2>🎨 로고 · 드라이버 · 헬멧</h2>
 <div class="brtabs">${tabs.map((t,i)=>`<button class="${BRS.tab==i?'on':''}" onclick="brTab(${i})">${E(t)}</button>`).join('')}</div>
 <div class="brg"><div class="brl">${brRows()}</div><div class="brp" id="brPv">${brPreview()}</div></div>
 <div class="cp" style="margin-top:12px">${BRS.tab>0?`<button onclick="brRand('f')">🎲 얼굴 랜덤</button><button onclick="brRand('h')">🎲 헬멧 랜덤</button><button onclick="brRand('both')">🎲 둘 다</button>`:`<button onclick="brRand('l')">🎲 엠블럼 랜덤</button>`}<button class="big" data-x="1">완료</button></div>
 <p class="mut" style="font-size:12px;margin:8px 0 0">AI 팀·다른 선수의 얼굴과 헬멧은 이름으로 정해져서 항상 같아요. 내 선수는 여기서 바꾼 모습이 저장됩니다.</p></div>`}
function brClose(){const el=document.getElementById('brsm');if(el)el.style.display='none';if(BRS.mode=='game'){try{brRefresh()}catch(e){}try{if(TLX&&TLX.open)tlModal(TLX.open.k,TLX.open.n,true)}catch(e){}}else{try{setup()}catch(e){}}}
document.addEventListener('keydown',e=>{if(e.key=='Escape'){const el=document.getElementById('brsm');if(el&&el.style.display!='none')brClose()}});
const brTab=i=>{BRS.tab=i;brDraw()};
function brSet(g,fn,redraw){const P=brP(),i=BRS.tab-1;if(g=='l'){const v={...P.lg()};fn(v);P.setLg(v)}else if(g=='f'){const v={...P.f(i)};fn(v);P.setF(i,v)}else{const v={...P.h(i)};fn(v);P.setH(i,v)}P.save();
 if(redraw)brDraw();else{const pv=document.getElementById('brPv');if(pv)pv.innerHTML=brPreview()}}
const brStep=(g,k,d)=>brSet(g,v=>{v[k]=((v[k]|0)+d+BRO[g][k])%BRO[g][k]},1);
const brCol=(g,k,c)=>brSet(g,v=>{v[k]=c},0);
function brLogoPick(d){const P=brP(),L=P.lg(),n=BR_ART.length+1,ix=L.k=='art'?1+BR_ART.findIndex(a=>a[0]==L.n):0,j=(ix+d+n)%n;
 if(j==0){const t=BRS.mode=='game'?brLogoDef(ME()):{k:'gen',sh:brH(P.name||'')%5,sy:(brH(P.name||'')>>>4)%8,c1:P.color,c2:'#f2f2f2'};P.setLg(t)}else P.setLg({k:'art',n:BR_ART[j-1][0]});P.save();brDraw()}
function brRand(w){const P=brP(),i=BRS.tab-1,r=n=>Math.floor(Math.random()*n),col=()=>'#'+[0,0,0].map(()=>(40+r(200)).toString(16).padStart(2,'0')).join('');
 if(w=='l'){P.setLg({k:'gen',sh:r(5),sy:r(8),c1:col(),c2:r(2)?'#f2f2f2':'#15181d'})}
 if(w=='f'||w=='both')P.setF(i,{sk:r(8),hs:r(10),hc:r(9),fh:[0,0,0,1,2,3,4,5][r(8)],mo:r(5),gl:[0,0,0,1,2,3][r(6)],gc:r(5),bg:r(10)});
 if(w=='h'||w=='both'){const c=BR_HCOMBO[r(BR_HCOMBO.length)];P.setH(i,{pat:r(12),c1:c[0],c2:c[1],c3:c[2],vz:r(5)})}
 P.save();brDraw()}

/* ====================== 새 게임 설정 화면 · 게임 시작 ====================== */
{const f=setup;setup=function(){const r=f.apply(this,arguments);try{const P=(BRS.mode='setup',brP()),row=document.querySelector('#app .row'),L=P.lg();
  if(row){const d=document.createElement('div');d.className='card';d.innerHTML=`<h3>🎨 팀 브랜드 · 드라이버</h3><div class="brsu">${brTeamImgFor(L,P,56)}${[0,1].map(i=>`<span class="brdc">${(brFaceImg(P.f(i),P.color,44))}${brHelmImg(P.h(i),44)}</span>`).join('')}</div><p class="mut" style="font-size:12px">팀 로고 · 선수 얼굴 · 헬멧을 고를 수 있어요. 건드리지 않으면 자동으로 정해집니다.</p><button onclick="brStudio('setup',0)">🎨 로고 · 드라이버 · 헬멧 꾸미기</button>`;row.appendChild(d)}}catch(e){console.error(e)}return r}}
const brFaceImg=(a,sh,px)=>`<img class="bi bif" width="${px}" height="${px}" alt="" src="${brUri(brFaceSVG(a,brHex(sh)))}">`,brHelmImg=(o,px)=>`<img class="bi bih" width="${px}" height="${px}" alt="" src="${brUri(brHelmSVG(o))}">`;
function brApplySetup(){const m=ME(),b=typeof SU!='undefined'&&SU.br;if(b&&b.lg)m.lg=b.lg;m.drivers.forEach((d,i)=>{if(b&&b.f&&b.f[i])d.fc=b.f[i];d.hm=(b&&b.h&&b.h[i])||brHelmDef(d.name,m.color)})}
{const f=newGame;newGame=function(){const p=pre,w=function(){pre=p;try{brApplySetup();save()}catch(e){console.error(e)}return p.apply(this,arguments)};w.__br=1;pre=w;try{return f.apply(this,arguments)}finally{if(pre&&pre.__br)pre=p}}}
