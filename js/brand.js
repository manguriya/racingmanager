/* ---------- 브랜드 (2026-12-21): 팀 로고 · 스폰서 로고 · 선수 얼굴 · 선수 헬멧 ----------
   모든 그림은 게임 안에서 새로 만든다(js/brandgen.js 의 BG). 올려 준 참고 이미지는 쓰지 않는다.
   · 팀 로고   : 모양 12 × 바탕 6 × 테두리 4 × 심볼 28 × 장식 6 × 색 3 × 글자. 팀 이름·국적·리버리에 맞춰 자동 설계. 내 팀은 꾸미기에서 고치거나 이미지 파일을 올릴 수 있다(t.lg).
   · 스폰서 로고: 배지 6 × 스타일 3 × 아이콘 48. 이름의 뜻(타이어·커피·은행…)에 맞는 아이콘.
   · 이미지 파일 교체: AI 팀·스폰서는 img/team/*.svg · img/sponsor/*.svg 를 먼저 찾는다. 파일이 없으면 .png, 그것도 없으면 그 자리에서 생성한다.
     파일 만들기 = node tools/gen-brand.js (기존 파일은 덮어쓰지 않음, --force 로 전부 다시). 같은 이름의 파일로 바꾸기만 하면 게임에 적용된다.
   · 선수 얼굴 : 16×16 픽셀 초상화. 이름·국적으로 고정(국적별 피부·머리색·눈매·수염 분포), 나이가 들수록 흰머리·이마 넓어짐·주름. 내 선수는 d.fc 가 우선.
   · 선수 헬멧 : 무늬 28 · 바탕/무늬/포인트색 · 바이저 7. 이름으로 고정(국기색 헬멧도 나옴), 내 선수는 d.hm 이 우선. 팀을 옮겨도 그대로.
   저장 필드는 모두 추가형이라 SAVE_VERSION 은 그대로: 선수 d.fc · d.hm, 팀 t.lg({k:'g2',...설계} 또는 {k:'img',u:데이터주소}). 없으면 이름으로 만든 기본값. */
const brH=BG.H,brHex=BG.hex,brMix=BG.mix,brDark=BG.dark,brLite=BG.lite,brLum=BG.lum;
const brUri=svg=>'data:image/svg+xml,'+encodeURIComponent(svg);
const brTeamOf=x=>typeof x=='string'?(G&&G.teams&&G.teams.find(t=>t.name==x))||null:x;
const brNatName=k=>typeof NAT!='undefined'&&NAT[k]?NAT[k][0]:k;

/* ====================== 팀 로고 ====================== */
const BR_TEAM_IMG={'스쿠데리아 로사 코르사':'rossa','유니언 실버 GP':'silver','에투알 블뢰 레이싱':'etoile','알펜 불 레이싱':'alpen','사쿠라 모터스포츠':'sakura','오라녀 레이싱':'oranje','스타 스트라이프 레이싱':'star','로호 이베리아 팀':'rojo','브리티시 레이싱 그린':'green'};
const _brC=new Map();
function brLogoSrc(lg,label){if(lg&&lg.k=='img'&&lg.u)return lg.u;const key=JSON.stringify(lg)+'|'+label;let u=_brC.get(key);if(!u){if(_brC.size>500)_brC.clear();u=brUri(BG.bgTeamSVG(lg||{},label));_brC.set(key,u)}return u}
function brLogoDef(t,salt){const nat=t.nat||(typeof NAT_TEAM!='undefined'?NAT_TEAM[t.name]:null)||null;let L=t.liv;try{if(!L&&typeof autoLiv=='function')L=autoLiv(t)}catch(e){}
 return{k:'g2',...BG.bgTeamAuto(t.name,t.color,nat,L||{b:t.color},salt)}}
const brLabelOf=(t,n)=>{try{return t?tShort(t).charAt(0):String(n||'R').charAt(0)}catch(e){return'R'}};
/* 팀 로고 <img> (px = 한 변) */
function brTeam(x,px){const t=brTeamOf(x),n=typeof x=='string'?x:x&&x.name;px=px||22;const lg=t&&t.lg,key=!lg&&BR_TEAM_IMG[n];
 if(key)return`<img class="bi bit" width="${px}" height="${px}" alt="" src="img/team/${key}.svg" data-fb="t" data-n="${E(n)}" onerror="brFb(this)">`;
 const L=lg&&(lg.k=='g2'||lg.k=='img')?lg:(t?brLogoDef(t):{k:'g2',...BG.bgTeamAuto(n||'')});
 return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brLogoSrc(L,brLabelOf(t,n))}">`}
/* 팀 로고 이미지 주소(배경 등 <img> 가 아닌 곳에 쓸 때). img/team 파일이 있으면 그 파일, 없으면 생성 로고 */
function brTeamUrl(x){const t=brTeamOf(x),n=typeof x=='string'?x:x&&x.name,lg=t&&t.lg,key=!lg&&BR_TEAM_IMG[n];if(key)return'img/team/'+key+'.svg';
 const L=lg&&(lg.k=='g2'||lg.k=='img')?lg:(t?brLogoDef(t):{k:'g2',...BG.bgTeamAuto(n||'')});return brLogoSrc(L,brLabelOf(t,n))}
/* 파일이 없을 때: .svg → .png → 생성 */
function brFb(el){const s=(+el.dataset.s||0)+1;el.dataset.s=s;if(s==1&&/\.svg$/.test(el.src)){el.src=el.src.replace(/\.svg$/,'.png');return}el.onerror=null;
 try{if(el.dataset.fb=='t'){const t=brTeamOf(el.dataset.n);el.src=brLogoSrc(t?brLogoDef(t):{k:'g2',...BG.bgTeamAuto(el.dataset.n)},brLabelOf(t,el.dataset.n))}
 else el.src=brSpSrc(el.dataset.n,el.dataset.c)}catch(e){console.error(e)}}

/* ====================== 스폰서 로고 ====================== */
const _brS=new Map();
function brSpSrc(name,sect){const k=name+'|'+sect;let u=_brS.get(k);if(!u){u=brUri(BG.bgSponsorSVG(BG.bgSponsorAuto(name,sect||undefined)));_brS.set(k,u)}return u}
function brSpFile(key,name,sect,px){return`<img class="bi bit" width="${px}" height="${px}" alt="" src="img/sponsor/${key}.svg" data-fb="s" data-n="${E(name)}" data-c="${sect||''}" onerror="brFb(this)">`}
/* 스폰서 번호(SPX/SP 인덱스)로 로고 — 파일 이름 sp00.svg … */
function brSp(i,px){px=px||22;i=+i;const x=typeof SPX!='undefined'&&SPX[i];if(!x)return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brSpSrc('스폰서 '+i,'tech')}">`;return brSpFile('sp'+String(i).padStart(2,'0'),x[0],x[2],px)}
/* 이름으로 스폰서 로고 (파트너 후원사 pt-분야-번호.svg · AI 팀 메인 스폰서 ti-번호.svg) */
function brSpN(name,px){px=px||22;const i=typeof SPX!='undefined'?SPX.findIndex(x=>x[0]==name):-1;if(i>=0)return brSp(i,px);
 if(typeof PTG!='undefined')for(const s in PTG){const j=PTG[s].findIndex(p=>p[0]==name);if(j>=0)return brSpFile('pt-'+s+'-'+j,name,s,px)}
 const j=typeof TI_POOL!='undefined'?TI_POOL.findIndex(p=>p[0]==name):-1;const sect=BG.bgSectOf(name);if(j>=0)return brSpFile('ti-'+j,name,sect,px);
 return`<img class="bi bit" width="${px}" height="${px}" alt="" src="${brSpSrc(name,sect)}">`}

/* ====================== 선수 얼굴 (픽셀 초상화) ====================== */
const BR_SKIN=['#fbe0c3','#f0c8a0','#e0a878','#c68a5a','#a8693f','#8a4f2e','#6b3a22','#4a2616'],
 BR_HAIR=['#1c1410','#3a2414','#5a3a1e','#8a5a2a','#c9923a','#e8c66a','#b5472a','#b8b8bc','#eeeeee'],
 BR_GLC=['#111111','#3a5a9a','#a03030','#c9a030','#e0e0e0'],
 BR_BG=['#fbe7a6','#bfe3f0','#cfe8c4','#f4c9c9','#d9cdf0','#f7d9b5','#c4d6e8','#e4e4d0','#f0c8dc','#bde0d6'];
const BR_HSN=['짧은 머리','옆으로 넘김','민머리','아프로','긴 머리','모히칸','곱슬','스포츠형','가르마','포니테일','짧은 곱슬','가운데 가르마','단발','번(쪽머리)','크루컷','사선 앞머리'],
 BR_FHN=['없음','수염 자국','콧수염','턱수염','염소수염','구레나룻'],BR_MON=['미소','무표정','활짝','놀람','씩 웃음'],BR_GLN=['없음','둥근 안경','선글라스','고글'],BR_EYN=['보통','가는 눈'],BR_RCN=['보통','넓은 이마'];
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
 {b:[[12,5,2,1],[13,6,1,5]],f:[[4,3,8,1],[3,4,10,2],[3,6,1,2],[12,6,1,2]]},
 {b:[],f:[[4,2,8,2],[3,3,10,2],[3,5,1,2],[12,5,1,2]]},
 {b:[],f:[[4,3,3,1],[9,3,3,1],[3,4,4,2],[9,4,4,2],[3,6,1,2],[12,6,1,2]]},
 {b:[[2,2,12,10]],f:[[4,3,8,2],[3,4,1,5],[12,4,1,5]]},
 {b:[[6,0,4,3]],f:[[4,3,8,1],[3,4,10,1],[3,5,1,2],[12,5,1,2]]},
 {b:[],f:[[4,3,8,1],[3,4,1,1],[12,4,1,1],[4,4,8,1]]},
 {b:[],f:[[3,3,10,1],[3,4,6,2],[10,4,3,1],[3,6,1,3],[12,5,1,2]]}];
/* 국적 → 얼굴 분포: sk=피부(8단계) · hc=머리색(9) · bd=수염 확률 · ey=가는 눈 확률.  값을 고치려면 BR_NP 한 곳만 */
const BR_NP={
 N:{sk:[30,40,18,4,0,0,0,0],hc:[8,18,20,18,16,16,4,0,0],bd:.22,ey:0},
 S:{sk:[8,34,36,18,3,0,0,0],hc:[40,32,16,6,2,0,4,0,0],bd:.35,ey:0},
 F:{sk:[18,38,26,10,4,2,0,0],hc:[22,26,22,14,8,4,4,0,0],bd:.25,ey:0},
 U:{sk:[18,26,18,12,10,8,6,2],hc:[24,24,18,12,10,6,4,0,0],bd:.3,ey:.04},
 L:{sk:[3,22,34,26,10,4,1,0],hc:[48,28,14,4,2,0,2,0,0],bd:.3,ey:0},
 B:{sk:[6,22,24,22,12,8,4,2],hc:[38,28,16,8,4,2,4,0,0],bd:.28,ey:0},
 A:{sk:[34,48,16,2,0,0,0,0],hc:[84,14,2,0,0,0,0,0,0],bd:.08,ey:.85},
 T:{sk:[6,26,38,24,6,0,0,0],hc:[86,12,2,0,0,0,0,0,0],bd:.12,ey:.6},
 M:{sk:[2,16,36,32,12,2,0,0],hc:[78,18,4,0,0,0,0,0,0],bd:.55,ey:0}};
const BR_NG={GBR:'N',BEL:'N',NED:'N',AUT:'N',HUN:'N',AUS:'N',ITA:'S',ESP:'S',MON:'S',FRA:'F',USA:'U',CAN:'U',MEX:'L',BRA:'B',KOR:'A',JPN:'A',CHN:'A',SGP:'T',MAS:'T',UAE:'M',QAT:'M',BRN:'M',AZE:'M',MAR:'M'};
const BR_HPOOL=[0,0,0,1,1,7,7,8,8,11,14,14,15,15,10,6,9,12,13,4,2,5],BR_HDARK=[10,3,14,7,6,0,15,10,1],BR_HASIA=[0,0,1,1,7,7,8,8,11,14,14,15,15,9,12,13,4,2];
function brFaceDef(name,nat){const P=BR_NP[BR_NG[nat]||'U'],r=(k,n)=>brH(name+'#'+k)%n,
 wp=(k,w)=>{let t=0;for(const v of w)t+=v;let q=r(k,t);for(let i=0;i<w.length;i++){if(q<w[i])return i;q-=w[i]}return 0};
 const sk=wp('s',P.sk),dk=sk>=5,asia=P.ey>.5;
 return{sk,hs:(dk?BR_HDARK:asia?BR_HASIA:BR_HPOOL)[r('h',(dk?BR_HDARK:asia?BR_HASIA:BR_HPOOL).length)],hc:dk?[0,0,0,1][r('c',4)]:wp('c',P.hc),
  fh:r('f',100)<P.bd*100?[1,1,2,3,3,4,5][r('ft',7)]:0,mo:r('m',5),gl:r('g',100)<24?[1,1,2,3,2][r('gt',5)]:0,gc:r('gc',5),bg:r('b',10),rc:r('rc',4)==0?1:0,ey:r('ey',100)<P.ey*100?1:0}}
function brFaceSVG(a,shirt,age){age=age||26;const g=Array.from({length:16},()=>Array(16).fill(null)),R=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(i>=0&&i<16&&j>=0&&j<16)g[j][i]=c};
 const sk=BR_SKIN[a.sk%8],sd=brDark(sk,.16),sdl=brDark(sk,.09),hi=(a.hs|0)%16,hs=BR_HS[hi],fh=a.fh%6,gl=a.gl%4,gc=BR_GLC[a.gc%5],ink='#1b1013',hc0=BR_HAIR[a.hc%9],ey=(a.ey|0)?1:2;
 /* 나이: 흰머리(관자놀이부터 → 전체) · 이마 넓어짐 · 주름 */
 const gr=(x)=>{const t=x<=4||x>=11,f=age<36?0:age<44?(t?.55:0):age<54?(t?.9:.35):age<62?.85:1;return f&&a.hc%9<7?brMix(hc0,'#c4c4c8',f):hc0},
  RH=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)R(i,j,1,1,gr(i))};
 hs.b.forEach(r=>RH(r[0],r[1],r[2],r[3]));
 R(2,14,12,2,shirt);R(6,13,4,1,sd);R(7,14,1,1,sd);R(8,14,1,1,sd);R(2,14,1,1,brLite(shirt,.15));
 R(4,4,8,9,sk);if(hi!=4&&hi!=12){R(3,8,1,2,sk);R(12,8,1,2,sk)}
 if(age>=33)R(6,5,4,1,sdl);if(age>=40){R(5,10,1,1,sd);R(10,10,1,1,sd)}if(age>=50){R(5,9,1,1,sd);R(10,9,1,1,sd);R(7,6,2,1,sdl)}
 const lv=[2,3,4,5,12].includes(hi)?0:Math.min(3,(age>=62?3:age>=50?2:age>=40?1:0)+(a.rc&&age>=30?1:0)),
  gone=(x,y)=>lv==1?(y<=3&&x>=5&&x<=10):lv==2?((y<=4&&x>=4&&x<=11)||(y==5&&x>=6&&x<=9)):lv>=3?(y<=5&&x>=4&&x<=11):false;
 hs.f.forEach(r=>{for(let j=r[1];j<r[1]+r[3];j++)for(let i=r[0];i<r[0]+r[2];i++)if(gone(i,j)){if(j>=3)R(i,j,1,1,sk)}else R(i,j,1,1,gr(i))});
 const hc=gr(7),bm=brMix(sk,hc,.35);
 if(fh==1)R(5,10,6,3,bm);else if(fh==2)R(6,10,4,1,hc);else if(fh==3){R(4,10,8,3,hc);R(4,9,1,1,hc);R(11,9,1,1,hc)}else if(fh==4){R(6,10,4,1,hc);R(7,11,2,2,hc)}else if(fh==5){R(4,7,1,4,hc);R(11,7,1,4,hc)}
 const mc=(fh==3||fh==4)&&brLum(hc)<.35?'#d9a090':'#3b1d1d',mo=a.mo%5;
 if(mo==0){R(6,10,1,1,mc);R(9,10,1,1,mc);R(7,11,2,1,mc)}else if(mo==1)R(6,11,4,1,mc);else if(mo==2){R(6,10,4,2,'#f6f6f6');R(5,10,1,1,mc);R(10,10,1,1,mc);R(6,12,4,1,mc)}else if(mo==3)R(7,10,2,2,mc);else{R(6,11,3,1,mc);R(9,10,1,1,mc)}
 if(gl==0){R(6,8,1,ey,ink);R(9,8,1,ey,ink)}else if(gl==1){R(5,7,3,1,gc);R(5,9,3,1,gc);R(5,8,1,1,gc);R(7,8,1,1,gc);R(8,7,3,1,gc);R(8,9,3,1,gc);R(8,8,1,1,gc);R(10,8,1,1,gc);R(6,8,1,1,ink);R(9,8,1,1,ink)}
 else if(gl==2){R(5,7,6,2,gc);R(4,7,1,1,gc);R(11,7,1,1,gc);R(6,7,1,1,brLite(gc,.35));R(9,7,1,1,brLite(gc,.35))}
 else{R(4,7,8,2,gc);R(5,8,2,1,brLite(gc,.45));R(9,8,2,1,brLite(gc,.45))}
 let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" fill="${BR_BG[a.bg%10]}"/>`;
 for(let y=0;y<16;y++){let x=0;while(x<16){const c=g[y][x];if(!c){x++;continue}let w=1;while(x+w<16&&g[y][x+w]==c)w++;s+=`<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;x+=w}}
 return s+'</svg>'}
/* 선수 → 얼굴 속성 / 나이 / 소속팀 색 */
function brFindD(x){if(x&&typeof x=='object')return x;try{return typeof tlFindD=='function'?tlFindD(x):null}catch(e){return null}}
const brNameOf=x=>typeof x=='string'?x:x&&x.name||'';
function brFaceOf(x){const d=brFindD(x),n=brNameOf(x);return(d&&d.fc)||brFaceDef(n,d&&d.nat)}
const brAgeOf=x=>{const d=brFindD(x);return d&&d.age>0?d.age:26};
function brShirtOf(x){const d=brFindD(x);let t=null;try{t=d&&G&&G.teams?G.teams.find(t=>t.drivers.includes(d)):null}catch(e){}return t?brHex(t.color):'#6b7690'}
const _brF=new Map();
function brFaceSrc(a,shirt,age){const k=JSON.stringify(a)+shirt+age;let u=_brF.get(k);if(!u){if(_brF.size>600)_brF.clear();u=brUri(brFaceSVG(a,shirt,age));_brF.set(k,u)}return u}
function brFace(x,px){px=px||18;return`<img class="bi bif" width="${px}" height="${px}" alt="" src="${brFaceSrc(brFaceOf(x),brShirtOf(x),brAgeOf(x))}">`}

/* ====================== 선수 헬멧 ====================== */
const BR_PATN=['단색','중앙 줄무늬','쌍줄무늬','셰브런','선버스트','체커 띠','대각선 분할','물결','점무늬','탑 캡','번개','링','불꽃','별무늬','톱니 띠','세로 3줄','후프 밴드','지그재그','링 3개','십자','좌우 반반','이중 체커','왕관 띠','모서리 컷','사선 3줄','가로 3줄','물결 캡','점 그라데이션'],
 BR_VZN=['다크','블랙','골드 미러','블루 미러','레드','실버 미러','퍼플'],BR_VZ=['#141c2b','#07090c','#c9a23a','#3a7ad9','#c93a3a','#b8c4d2','#7a4fc9'];
const BR_HCOMBO=[['#f4f4f4','#d02a22','#1a1a1a'],['#1c2a5e','#ffcc00','#e5242b'],['#0b6b4f','#c9e265','#f2f2f2'],['#f28a1f','#1b2f6e','#f2f2f2'],['#15181d','#f5b942','#f2f2f2'],['#c8102e','#f2f2f2','#15181d'],['#2f58b8','#f2f2f2','#ffcc00'],['#7a35c8','#ffd84a','#f2f2f2'],['#e8e8ee','#2a8fd8','#15181d'],['#ffc400','#15181d','#c60b1e'],['#1d8a8f','#f2f2f2','#f5b942'],['#d94f8a','#15181d','#f2f2f2'],['#2a2f3a','#4cc38a','#f2f2f2'],['#8a1f2f','#f2d36b','#f2f2f2'],
 ['#14213d','#fca311','#e5e5e5'],['#3d0c11','#ff6b35','#f7f7f2'],['#0a3d62','#60a3bc','#f8c291'],['#2d6a4f','#d8f3dc','#ffb703'],['#6a040f','#faa307','#f2f2f2'],['#22223b','#c9ada7','#f2e9e4'],['#e63946','#f1faee','#1d3557'],['#003049','#d62828','#fcbf49']];
function brHelmDef(name,teamColor,nat){const h=brH(name+'#h'),c=BR_HCOMBO[h%BR_HCOMBO.length];let o={pat:(h>>>5)%28,c1:c[0],c2:c[1],c3:c[2],vz:(h>>>9)%7};
 const fl=BG.FLAG[nat];if(fl&&(h>>>11)%100<40){const x=fl.map(brHex),c1=x[(h>>>13)%3],alt=[...x,'#f2f2f2','#15181d'].filter(v=>v!=c1),c2=alt[0],c3=alt.find(v=>v!=c2)||'#15181d';o.c1=c1;o.c2=c2;o.c3=c3}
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
 case 12:return`<path d="M4 52 C14 38 10 30 18 24 C18 34 25 34 25 42 C29 32 34 30 31 20 C42 30 40 42 46 52Z" fill="${c2}"/><path d="M14 52 C20 44 18 40 24 36 C25 42 30 44 32 52Z" fill="${c3}"/>`;
 case 13:return`<polygon points="22,14 25,22 33,22 27,27 29,35 22,30 15,35 17,27 11,22 19,22" fill="${c2}"/><polygon points="42,22 44,28 50,28 45,32 47,38 42,34 37,38 39,32 34,28 40,28" fill="${c3}"/><polygon points="16,42 18,46 22,46 19,49 20,53 16,50 12,53 13,49 10,46 14,46" fill="${c2}"/>`;
 case 14:return Array.from({length:8},(_,k)=>`<path d="M${k*8-2} 52 L${k*8+2} 38 L${k*8+6} 52Z" fill="${k%2?c3:c2}"/>`).join('');
 case 15:return`<rect x="14" y="0" width="5" height="64" fill="${c2}"/><rect x="24" y="0" width="5" height="64" fill="${c3}"/><rect x="34" y="0" width="5" height="64" fill="${c2}"/>`;
 case 16:return`<rect x="20" y="0" width="9" height="64" fill="${c2}"/><rect x="32" y="0" width="3.5" height="64" fill="${c3}"/>`;
 case 17:return`<path d="M0 30 L8 22 L16 30 L24 22 L32 30 L40 22 L48 30 L56 22 L64 30" fill="none" stroke="${c2}" stroke-width="5"/><path d="M0 40 L8 32 L16 40 L24 32 L32 40 L40 32 L48 40 L56 32 L64 40" fill="none" stroke="${c3}" stroke-width="2.4"/>`;
 case 18:return`<circle cx="20" cy="24" r="7" fill="none" stroke="${c2}" stroke-width="3"/><circle cx="38" cy="20" r="7" fill="none" stroke="${c2}" stroke-width="3"/><circle cx="30" cy="38" r="7" fill="none" stroke="${c3}" stroke-width="3"/>`;
 case 19:return`<path d="M26 0 H34 V64 H26Z M0 24 H64 V32 H0Z" fill="${c2}"/><rect x="26" y="24" width="8" height="8" fill="${c3}"/>`;
 case 20:return`<rect x="32" width="32" height="64" fill="${c2}"/><rect x="31" width="2.4" height="64" fill="${c3}"/>`;
 case 21:{let s='';for(let i=0;i<14;i++)for(let j=0;j<2;j++)s+=`<rect x="${i*5-2}" y="${18+j*5}" width="5" height="5" fill="${(i+j)%2?c2:c3}"/>`;return s}
 case 22:return`<path d="M0 0 H64 V22 L56 12 L48 22 L40 12 L32 22 L24 12 L16 22 L8 12 L0 22Z" fill="${c2}" stroke="${c3}" stroke-width="2"/>`;
 case 23:return`<path d="M0 0 H40 L0 40Z" fill="${c2}"/><path d="M0 0 H22 L0 22Z" fill="${c3}"/>`;
 case 24:return`<path d="M-4 56 L44 -4" stroke="${c2}" stroke-width="5"/><path d="M8 62 L58 2" stroke="${c3}" stroke-width="5"/><path d="M22 66 L68 12" stroke="${c2}" stroke-width="5"/>`;
 case 25:return`<rect y="18" width="64" height="5" fill="${c2}"/><rect y="27" width="64" height="5" fill="${c3}"/><rect y="36" width="64" height="5" fill="${c2}"/>`;
 case 26:return`<path d="M0 0 H64 V24 Q56 32 48 24 T32 24 T16 24 T0 24Z" fill="${c2}"/><path d="M0 28 Q8 36 16 28 T32 28 T48 28 T64 28" fill="none" stroke="${c3}" stroke-width="2.4"/>`;
 case 27:return Array.from({length:6},(_,k)=>`<circle cx="${10+k*9}" cy="${22+k*5}" r="${1.2+k*.7}" fill="${k%2?c3:c2}"/>`).join('');
 default:return''}}
function brHelmSVG(o){const c1=brHex(o.c1),c2=brHex(o.c2),c3=brHex(o.c3),vz=BR_VZ[o.vz%7],id=brH(JSON.stringify(o)).toString(36),
 P='M6 42 C5 22 20 8 38 9 C54 10 62 24 60 40 C59.5 46 56 50 50 50 L14 50 C9 50 6.5 47 6 42Z';
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="hc${id}"><path d="${P}"/></clipPath><linearGradient id="hg${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><linearGradient id="hv${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${brLite(vz,.35)}"/><stop offset=".45" stop-color="${vz}"/><stop offset="1" stop-color="${brDark(vz,.4)}"/></linearGradient></defs>
<ellipse cx="33" cy="58" rx="24" ry="3.2" fill="#000" opacity=".25"/>
<path d="M14 50 H50 L47 56 H17Z" fill="#1a1d24"/>
<g clip-path="url(#hc${id})"><rect width="64" height="64" fill="${c1}"/>${brHelmPat((o.pat|0)%28,c2,c3)}<rect width="64" height="64" fill="url(#hg${id})"/></g>
<path d="${P}" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="1.6"/>
<path d="M33 26 C44 21 58 26 60.5 38 L60.5 41 C60.5 43 58 43.5 56 43.5 L33 43.5Z" fill="url(#hv${id})" stroke="rgba(0,0,0,.6)" stroke-width="1.4"/>
<path d="M38 28 C45 26 53 28 57 33" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.8" stroke-linecap="round"/>
<ellipse cx="22" cy="17" rx="9" ry="3.4" transform="rotate(-24 22 17)" fill="#fff" opacity=".3"/></svg>`}

/* ====================== 선수 헬멧 탑뷰 (위에서 본 모습) ======================
   차 위에서 내려다본 헬멧: 앞(+x)이 바이저, 무늬 28종을 위에서 본 모양으로 옮겼다. 단위원(반지름 1)에 그린 뒤 r 배로 확대 */
function brHelmTopPat(x,p,c2,c3){const R=(c,X,Y,W,H)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)},P=(c,q)=>{x.fillStyle=c;x.beginPath();q.forEach((t,i)=>i?x.lineTo(t[0],t[1]):x.moveTo(t[0],t[1]));x.closePath();x.fill()},
 C=(c,X,Y,r)=>{x.fillStyle=c;x.beginPath();x.arc(X,Y,r,0,7);x.fill()},S=(c,w,q)=>{x.strokeStyle=c;x.lineWidth=w;x.lineJoin='miter';x.beginPath();q.forEach((t,i)=>i?x.lineTo(t[0],t[1]):x.moveTo(t[0],t[1]));x.stroke()},
 star=(c,X,Y,r)=>{const q=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;q.push([X+d*Math.cos(a),Y+d*Math.sin(a)])}P(c,q)};
 switch(p){
 case 1:R(c2,-1.2,-.24,2.4,.48);R(c3,-1.2,-.05,2.4,.1);break;
 case 2:R(c2,-1.2,-.42,2.4,.2);R(c3,-1.2,.22,2.4,.2);break;
 case 3:for(let k=0;k<3;k++)S(k==1?c3:c2,.2,[[-.75+k*.5,-.85],[-.3+k*.5,0],[-.75+k*.5,.85]]);break;
 case 4:for(let k=0;k<12;k++){const a=k*Math.PI/6;S(k%2?c3:c2,.22,[[0,0],[1.4*Math.cos(a),1.4*Math.sin(a)]])}break;
 case 5:for(let i=0;i<12;i++)for(let j=0;j<2;j++)R((i+j)%2?c2:c3,-1.2+i*.2,-.2+j*.2,.2,.2);break;
 case 6:P(c2,[[-1.2,1.2],[1.2,-1.2],[1.2,1.2]]);S(c3,.07,[[-1.2,1.2],[1.2,-1.2]]);break;
 case 7:{const q=[[-1.2,-1.2]];for(let y=-1.2;y<=1.21;y+=.1)q.push([-.15+.12*Math.sin(y*7),y]);q.push([-1.2,1.2]);P(c2,q);S(c3,.05,q.slice(1,-1));break}
 case 8:for(let i=0;i<7;i++)for(let j=0;j<7;j++)C((i+j)%3?c2:c3,-1.05+i*.35,-1.05+j*.35,.09);break;
 case 9:R(c2,.28,-1.2,1,2.4);R(c3,.24,-1.2,.06,2.4);break;
 case 10:S(c2,.24,[[.85,-.3],[.2,-.06],[.4,.14],[-.3,0],[-.1,.22],[-.85,.32]]);S(c3,.05,[[.85,-.3],[.2,-.06],[.4,.14],[-.3,0],[-.1,.22],[-.85,.32]]);break;
 case 11:x.strokeStyle=c2;x.lineWidth=.22;x.beginPath();x.arc(0,0,.55,0,7);x.stroke();C(c3,0,0,.2);break;
 case 12:P(c2,[[1.2,-.75],[.35,-.55],[.55,-.28],[0,-.1],[.5,.02],[0,.18],[.55,.3],[.35,.55],[1.2,.75]]);P(c3,[[1.2,-.3],[.6,-.15],[.8,0],[.6,.15],[1.2,.3]]);break;
 case 13:star(c2,.15,-.4,.28);star(c3,.55,.25,.24);star(c2,-.45,.3,.22);star(c3,-.5,-.5,.16);break;
 case 14:R(c2,-.35,-1.2,.2,2.4);for(let k=0;k<8;k++)P(k%2?c3:c2,[[-.15,-1.1+k*.3],[.2,-.95+k*.3],[-.15,-.8+k*.3]]);break;
 case 15:R(c2,-.62,-1.2,.2,2.4);R(c3,-.27,-1.2,.2,2.4);R(c2,.08,-1.2,.2,2.4);break;
 case 16:R(c2,-.35,-1.2,.36,2.4);R(c3,.1,-1.2,.12,2.4);break;
 case 17:{const a=[],b=[];for(let i=0;i<=9;i++){const y=-1.1+i*.245;a.push([i%2?-.3:.0,y]);b.push([i%2?.05:.35,y])}S(c2,.17,a);S(c3,.08,b);break}
 case 18:[[-.3,-.4,c2],[.35,-.25,c2],[-.05,.45,c3]].forEach(q=>{x.strokeStyle=q[2];x.lineWidth=.12;x.beginPath();x.arc(q[0],q[1],.27,0,7);x.stroke()});break;
 case 19:R(c2,-.13,-1.2,.26,2.4);R(c2,-1.2,-.13,2.4,.26);R(c3,-.13,-.13,.26,.26);break;
 case 20:R(c2,-1.2,0,2.4,1.2);R(c3,-1.2,-.03,2.4,.06);break;
 case 21:for(let i=0;i<14;i++)for(let j=0;j<4;j++)R((i+j)%2?c2:c3,-1.3+i*.19,-.38+j*.19,.19,.19);break;
 case 22:{const q=[[1.3,-1.2]];for(let i=0;i<=8;i++)q.push([i%2?.55:.3,-1.2+i*.3]);q.push([1.3,1.2]);P(c2,q);S(c3,.05,q.slice(1,-1));break}
 case 23:P(c2,[[-1.2,-1.2],[.3,-1.2],[-1.2,.3]]);P(c3,[[-1.2,-1.2],[-.15,-1.2],[-1.2,-.15]]);break;
 case 24:x.save();x.rotate(-.75);R(c2,-1.5,-.46,3,.16);R(c3,-1.5,-.08,3,.16);R(c2,-1.5,.3,3,.16);x.restore();break;
 case 25:R(c2,-1.2,-.75,2.4,.14);R(c3,-1.2,-.5,2.4,.1);R(c3,-1.2,.4,2.4,.1);R(c2,-1.2,.61,2.4,.14);break;
 case 26:{const q=[[1.3,-1.2]];for(let y=-1.2;y<=1.21;y+=.1)q.push([.35+.12*Math.sin(y*6),y]);q.push([1.3,1.2]);P(c2,q);S(c3,.05,q.slice(1,-1));break}
 case 27:for(let k=0;k<6;k++)C(k%2?c3:c2,-.7+k*.28,Math.sin(k*1.3)*.35,.05+k*.03);break;
 }}
function brHelmTop(x,o,cx,cy,r){const c1=brHex(o.c1),c2=brHex(o.c2),c3=brHex(o.c3),vz=BR_VZ[(o.vz|0)%7];
 x.save();x.translate(cx,cy);x.scale(r,r);
 x.save();x.beginPath();x.arc(0,0,1,0,7);x.clip();x.fillStyle=c1;x.fillRect(-1.2,-1.2,2.4,2.4);brHelmTopPat(x,(o.pat|0)%28,c2,c3);
 const g=x.createRadialGradient(-.3,-.3,.05,0,0,1.1);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.55,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(0,0,0,.42)');x.fillStyle=g;x.fillRect(-1.2,-1.2,2.4,2.4);x.restore();
 x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=.09;x.beginPath();x.arc(0,0,1,0,7);x.stroke();
 const vg=x.createLinearGradient(.3,-.7,1,.7);vg.addColorStop(0,brLite(vz,.35));vg.addColorStop(.5,vz);vg.addColorStop(1,brDark(vz,.4));
 x.fillStyle=vg;x.beginPath();x.ellipse(.66,0,.4,.7,0,0,7);x.fill();x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=.07;x.stroke();
 x.fillStyle='rgba(255,255,255,.42)';x.beginPath();x.ellipse(.72,-.3,.1,.26,0,0,7);x.fill();
 x.restore()}
function brHelmOf(x){const d=brFindD(x);if(d&&d.hm)return d.hm;let tc=null;try{const m=typeof ME=='function'?ME():null;if(d&&m&&m.drivers.includes(d))tc=m.color}catch(e){}return brHelmDef(brNameOf(x),tc,d&&d.nat)}
const _brHm=new Map();
function brHelmSrc(o){const k=JSON.stringify(o);let u=_brHm.get(k);if(!u){if(_brHm.size>400)_brHm.clear();u=brUri(brHelmSVG(o));_brHm.set(k,u)}return u}
/* 선수 개인 헬멧을 쓴 차량 탑뷰 그림(정보창용). 팀 리버리 + 선수 헬멧, 같은 조합은 한 번만 만든다 */
const _brCar=new Map();
function brCarSrc(t,o,num){try{if(typeof drawLiv!='function'||typeof autoLiv!='function')return'';const L=t.liv||autoLiv(t),k=JSON.stringify([L,o,num]);let u=_brCar.get(k);if(!u){if(_brCar.size>80)_brCar.clear();
  const cv=document.createElement('canvas');cv.width=156;cv.height=88;drawLiv(cv,{...L,hm:o},5.6,num);u=cv.toDataURL('image/png');_brCar.set(k,u)}return u}catch(e){console.error(e);return''}}
function brDrvCar(d){try{const t=G.teams.find(t=>t.drivers.includes(d));if(!t)return'';const u=brCarSrc(t,brHelmOf(d),t.drivers.indexOf(d)+1);return u?`<img class="brcar" alt="" title="차량 탑뷰 · 개인 헬멧" src="${u}">`:''}catch(e){return''}}
function brHelm(x,px){px=px||22;return`<img class="bi bih" width="${px}" height="${px}" alt="" src="${brHelmSrc(brHelmOf(x))}">`}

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
 return`<div class="brhd">${brFace(d||name,96)}${brHelm(d||name,96)}${d?brDrvCar(d):''}<div class="brhm">${own?`<button class="brbtn" onclick="brStudio('game',${ME().drivers.indexOf(d)+1})">🎨 얼굴 · 헬멧 꾸미기</button>`:''}<span class="mut" style="font-size:12px">${E(d?d.name:name)}</span></div></div>`}
{const f=tlTeamHTML;tlTeamHTML=function(n){let h=f.apply(this,arguments);try{const t=G.teams.find(x=>x.name===n);if(t)h=brTeamHead(t)+h}catch(e){console.error(e)}return h}}
{const f=tlDrvHTML;tlDrvHTML=function(n){let h=f.apply(this,arguments);try{h=brDrvHead(brFindD(n),n)+h}catch(e){console.error(e)}return h}}


/* ====================== 꾸미기 스튜디오 ======================
   BRS.mode 'game' = 진행 중인 내 팀(저장됨), 'setup' = 새 게임 설정(SU.br, 게임 시작 때 적용) */
const BRS={mode:'game',tab:0};
const BRO={f:{sk:8,hs:16,hc:9,fh:6,mo:5,gl:4,gc:5,bg:10,ey:2,rc:2},h:{pat:28,vz:7},l:{sh:12,fl:6,bd:4,sy:28,ex:6}};
function brP(){if(BRS.mode=='setup'){const b=(SU.br||={lg:null,f:[null,null],h:[null,null]}),nm=[SU.d1||'드라이버 1',SU.d2||'드라이버 2'],nat=SU.nat||'KOR',auto=()=>({k:'g2',...BG.bgTeamAuto(SU.name||'R',SU.b,SU.nat||null,{b:SU.b,p:SU.p,a:SU.a})});
  return{names:nm,color:SU.b,name:SU.name,lgRaw:()=>b.lg,lg:()=>b.lg&&b.lg.k=='g2'?b.lg:auto(),auto,setLg:v=>{b.lg=v},age:()=>22,nat:()=>nat,
   f:i=>b.f[i]||brFaceDef(nm[i]+'#me',nat),setF:(i,v)=>{b.f[i]=v},h:i=>b.h[i]||brHelmDef(nm[i]+'#me',SU.b,nat),setH:(i,v)=>{b.h[i]=v},save:()=>{}}}
 const m=ME();return{names:m.drivers.map(d=>d.name),color:m.color,name:m.name,lgRaw:()=>m.lg,lg:()=>m.lg&&m.lg.k=='g2'?m.lg:brLogoDef(m),auto:()=>brLogoDef(m),setLg:v=>{m.lg=v},age:i=>m.drivers[i].age||24,nat:i=>m.drivers[i].nat,
  f:i=>brFaceOf(m.drivers[i]),setF:(i,v)=>{m.drivers[i].fc=v},h:i=>m.drivers[i].hm||brHelmDef(m.drivers[i].name,m.color,m.drivers[i].nat),setH:(i,v)=>{m.drivers[i].hm=v},save:()=>{try{save()}catch(e){}}}}
const brLabelP=P=>(P.name||'R').charAt(0);
function brTeamImgFor(P,s){return`<img class="bi bit" width="${s}" height="${s}" alt="" src="${brLogoSrc(P.lgRaw()||P.lg(),brLabelP(P))}">`}
function brPreview(){const P=brP(),i=BRS.tab-1,sh=BRS.mode=='game'?brHex(ME().color):brHex(P.color);
 if(BRS.tab==0)return`<div class="brpv"><img class="brbig" src="${brLogoSrc(P.lgRaw()||P.lg(),brLabelP(P))}" alt=""><div class="brpvr">${[16,28,44].map(s=>brTeamImgFor(P,s)).join('')}</div></div>`;
 const f=P.f(i),h=P.h(i),ag=P.age(i);return`<div class="brpv"><div class="brpvr"><img class="brbig bif" src="${brFaceSrc(f,sh,ag)}" alt=""><img class="brbig" src="${brHelmSrc(h)}" alt=""></div><div class="brtop"><canvas id="brTopH" width="112" height="112" title="헬멧 탑뷰"></canvas><canvas id="brTopC" width="240" height="112" title="차량 탑뷰"></canvas></div><span class="mut" style="font-size:11px">탑뷰 · 경기 중 차량에 이 헬멧이 보여요</span><b>${E(P.names[i])}</b><span class="mut" style="font-size:12px">${ag}세 · ${E(brNatName(P.nat(i)||'KOR'))}</span></div>`}
function brPvDraw(){if(BRS.tab<1)return;try{const P=brP(),i=BRS.tab-1,h=P.h(i),a=document.getElementById('brTopH'),c=document.getElementById('brTopC');
 if(a){const x=a.getContext('2d');x.clearRect(0,0,a.width,a.height);x.fillStyle='#2b2f37';x.fillRect(0,0,a.width,a.height);brHelmTop(x,h,a.width/2-8,a.height/2,40)}
 if(c){const m=BRS.mode=='game'?ME():null,L=m?(m.liv||autoLiv(m)):{pat:SU.pat|0,b:SU.b,p:SU.p,a:SU.a,fin:SU.fin||'gloss',num:true};
  drawLiv(c,{...L,hm:h},8.5,i+1)}}catch(e){console.error(e)}}
function brRows(){const P=brP(),i=BRS.tab-1;
 const opt=(g,k,label,names,sw)=>{const v=cur(g,k)|0,n=BRO[g][k];return`<div class="brr"><b>${label}</b><button onclick="brStep('${g}','${k}',-1)">‹</button><span class="brv">${sw?`<i class="brsw" style="background:${sw[v%sw.length]}"></i>`:''}${names?E(names[v%names.length]):(v+1)+' / '+n}</span><button onclick="brStep('${g}','${k}',1)">›</button></div>`},
  col=(g,k,label)=>`<div class="brr"><b>${label}</b><span class="brv"><input type="color" value="${brHex(cur(g,k))}" oninput="brCol('${g}','${k}',this.value)"></span></div>`;
 function cur(g,k){return g=='l'?P.lg()[k]:g=='f'?P.f(i)[k]:P.h(i)[k]}
 if(BRS.tab==0){const raw=P.lgRaw(),L=P.lg(),img=raw&&raw.k=='img',custom=raw&&raw.k=='g2';
  const top=`<div class="brr"><b>상태</b><span class="brv">${img?'📁 올린 이미지':custom?'✏️ 직접 만든 로고':'✨ 자동 추천 로고'}</span></div>`;
  const acts=`<div class="cp brfile"><button onclick="brLogoAuto(0)">✨ 자동 추천</button><button onclick="brLogoAuto(1)">🔁 다른 추천</button><button onclick="brRand('l')">🎲 랜덤</button><button onclick="brLogoDl()">💾 SVG 저장</button><label class="brup">📁 이미지 올리기<input type="file" accept="image/*" onchange="brLogoFile(this)" hidden></label></div>`;
  if(img)return top+acts+`<p class="mut brnt">올린 이미지를 쓰는 중이에요. 아래 '자동 추천' 이나 '랜덤'을 누르면 생성 로고로 돌아가요.</p>`;
  const nm=[...Object.keys(BG.FLAG)].map(brNatName);
  return top+opt('l','sh','모양',BG.T_SHAPE)+opt('l','fl','바탕',BG.T_FILL)+opt('l','bd','테두리',BG.T_BORDER)+opt('l','sy','심볼',BG.T_SYM)+opt('l','ex','장식',BG.T_EXTRA)
   +(L.ex==4?`<div class="brr"><b>국기 띠</b><button onclick="brFgStep(-1)">‹</button><span class="brv">${E(brNatName(L.fg||'KOR'))}</span><button onclick="brFgStep(1)">›</button></div>`:'')
   +(L.sy%28==0?`<div class="brr"><b>글자</b><span class="brv"><input id="brtx" maxlength="2" value="${E(L.tx||brLabelP(P))}" style="width:56px;text-align:center" oninput="brTx(this.value)"></span></div>`:'')
   +col('l','c1','바탕색')+col('l','c2','심볼 · 테두리색')+col('l','c3','보조색(분할·줄무늬)')+acts}
 return`<div class="brsec">얼굴</div>`+opt('f','sk','피부',null,BR_SKIN)+opt('f','hs','머리',BR_HSN)+opt('f','hc','머리색',null,BR_HAIR)+opt('f','rc','이마',BR_RCN)+opt('f','fh','수염',BR_FHN)+opt('f','mo','입',BR_MON)+opt('f','ey','눈매',BR_EYN)+opt('f','gl','안경',BR_GLN)+opt('f','gc','안경색',null,BR_GLC)+opt('f','bg','배경',null,BR_BG)
  +`<p class="mut brnt">나이(${P.age(i)}세)에 따라 흰머리·이마·주름이 자동으로 변해요.</p>`
  +`<div class="brsec">헬멧</div>`+opt('h','pat','무늬',BR_PATN)+col('h','c1','바탕색')+col('h','c2','무늬색')+col('h','c3','포인트색')+opt('h','vz','바이저',BR_VZN)}
function brStudio(mode,tab){BRS.mode=mode||'game';BRS.tab=tab==null?0:tab;let el=document.getElementById('brsm');if(!el){el=document.createElement('div');el.id='brsm';el.className='tlm';document.body.appendChild(el);
  el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))brClose()})}
 brDraw();el.style.display='flex'}
function brDraw(){const el=document.getElementById('brsm'),P=brP(),tabs=['🛡 팀 로고',...P.names.map((n,i)=>'👤 '+(n.length>9?n.slice(0,9)+'…':n))];
 el.innerHTML=`<div class="tlb brs"><button class="tlx" data-x="1">✕</button><h2>🎨 로고 · 드라이버 · 헬멧</h2>
 <div class="brtabs">${tabs.map((t,i)=>`<button class="${BRS.tab==i?'on':''}" onclick="brTab(${i})">${E(t)}</button>`).join('')}</div>
 <div class="brg"><div class="brl">${brRows()}</div><div class="brp" id="brPv">${brPreview()}</div></div>
 <div class="cp" style="margin-top:12px">${BRS.tab>0?`<button onclick="brRand('f')">🎲 얼굴 랜덤(국적에 맞게)</button><button onclick="brRand('h')">🎲 헬멧 랜덤</button><button onclick="brRand('both')">🎲 둘 다</button>`:''}<button class="big" data-x="1">완료</button></div>
 <p class="mut" style="font-size:12px;margin:8px 0 0">AI 팀·다른 선수의 로고·얼굴·헬멧은 이름으로 정해져서 항상 같아요. AI 팀·스폰서 로고는 img 폴더의 파일을 같은 이름으로 바꿔 끼울 수도 있어요(img/README.txt).</p></div>`;brPvDraw()}
function brClose(){const el=document.getElementById('brsm');if(el)el.style.display='none';if(BRS.mode=='game'){try{brRefresh()}catch(e){}try{if(TLX&&TLX.open)tlModal(TLX.open.k,TLX.open.n,true)}catch(e){}}else{try{setup()}catch(e){}}}
document.addEventListener('keydown',e=>{if(e.key=='Escape'){const el=document.getElementById('brsm');if(el&&el.style.display!='none')brClose()}});
const brTab=i=>{BRS.tab=i;brDraw()};
function brSet(g,fn,redraw){const P=brP(),i=BRS.tab-1;if(g=='l'){const v={...P.lg()};fn(v);v.k='g2';P.setLg(v)}else if(g=='f'){const v={...P.f(i)};fn(v);P.setF(i,v)}else{const v={...P.h(i)};fn(v);P.setH(i,v)}P.save();
 if(redraw)brDraw();else{const pv=document.getElementById('brPv');if(pv){pv.innerHTML=brPreview();brPvDraw()}}}
const brStep=(g,k,d)=>brSet(g,v=>{v[k]=((v[k]|0)+d+BRO[g][k])%BRO[g][k]},1);
const brCol=(g,k,c)=>brSet(g,v=>{v[k]=c},0);
const brTx=t=>brSet('l',v=>{v.tx=String(t).replace(/[<>&"']/g,'').slice(0,2)},0);
function brFgStep(d){const ks=Object.keys(BG.FLAG);brSet('l',v=>{const j=Math.max(0,ks.indexOf(v.fg));v.fg=ks[(j+d+ks.length)%ks.length]},1)}
function brLogoAuto(other){const P=brP();if(other){const t=BRS.mode=='game'?ME():{name:P.name||'R',color:P.color,liv:{b:SU.b,p:SU.p,a:SU.a},nat:SU.nat};P.setLg({...brLogoDef(t,String(Math.random()))})}else P.setLg(null);P.save();brDraw()}
function brLogoDl(){const P=brP(),L=P.lgRaw()||P.lg();let href,fn='team-logo';if(L.k=='img'){href=L.u;fn+='.png'}else{href=brUri(BG.bgTeamSVG(L,brLabelP(P)));fn+='.svg'}const a=document.createElement('a');a.href=href;a.download=fn;document.body.appendChild(a);a.click();a.remove()}
function brLogoFile(inp){const f=inp.files&&inp.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas'),S=128;cv.width=cv.height=S;const x=cv.getContext('2d'),k=Math.min(S/im.width,S/im.height),w=im.width*k,h=im.height*k;x.drawImage(im,(S-w)/2,(S-h)/2,w,h);
  const P=brP();P.setLg({k:'img',u:cv.toDataURL('image/png')});P.save();brDraw()};im.onerror=()=>alert('이미지를 읽지 못했어요');im.src=rd.result};rd.readAsDataURL(f)}
function brRand(w){const P=brP(),i=BRS.tab-1,r=n=>Math.floor(Math.random()*n);
 if(w=='l')P.setLg({k:'g2',...BG.bgTeamRandom()});
 if(w=='f'||w=='both')P.setF(i,brFaceDef(String(Math.random())+'#r',P.nat(i)));
 if(w=='h'||w=='both'){const c=BR_HCOMBO[r(BR_HCOMBO.length)];P.setH(i,{pat:r(28),c1:c[0],c2:c[1],c3:c[2],vz:r(7)})}
 P.save();brDraw()}

/* ====================== 새 게임 설정 화면 · 게임 시작 ====================== */
{const f=setup;setup=function(){const r=f.apply(this,arguments);try{const P=(BRS.mode='setup',brP()),row=document.querySelector('#app .row');
  if(row){const d=document.createElement('div');d.className='card';d.innerHTML=`<h3>🎨 팀 브랜드 · 드라이버</h3><div class="brsu">${brTeamImgFor(P,56)}${[0,1].map(i=>`<span class="brdc">${brFaceImg(P.f(i),P.color,P.age(i),44)}${brHelmImg(P.h(i),44)}</span>`).join('')}</div><p class="mut" style="font-size:12px">팀 로고(직접 만들기 · 이미지 올리기) · 선수 얼굴 · 헬멧을 고를 수 있어요. 건드리지 않으면 자동으로 정해집니다.</p><button onclick="brStudio('setup',0)">🎨 로고 · 드라이버 · 헬멧 꾸미기</button>`;row.appendChild(d)}}catch(e){console.error(e)}return r}}
const brFaceImg=(a,sh,age,px)=>`<img class="bi bif" width="${px}" height="${px}" alt="" src="${brFaceSrc(a,brHex(sh),age)}">`,brHelmImg=(o,px)=>`<img class="bi bih" width="${px}" height="${px}" alt="" src="${brHelmSrc(o)}">`;
function brApplySetup(){const m=ME(),b=typeof SU!='undefined'&&SU.br;if(b&&b.lg)m.lg=b.lg;m.drivers.forEach((d,i)=>{if(b&&b.f&&b.f[i])d.fc=b.f[i];d.hm=(b&&b.h&&b.h[i])||brHelmDef(d.name,m.color,d.nat)})}
{const f=newGame;newGame=function(){const p=pre,w=function(){pre=p;try{brApplySetup();save()}catch(e){console.error(e)}return p.apply(this,arguments)};w.__br=1;pre=w;try{return f.apply(this,arguments)}finally{if(pre&&pre.__br)pre=p}}}
