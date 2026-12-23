/* 바이옴 혼합: biome = '주+보조' 또는 '주+보조@n|s|e|w'. 주 바이옴을 깔고 한쪽 절반에 보조 바이옴을 덧그린다 */
const bioParse=v=>{const m=/^(\w+)\+(\w+)(?:@([nsew]))?$/.exec(v||'');return m&&BIOME_MAP[m[1]]&&BIOME_MAP[m[2]]?{a:m[1],b:m[2],dir:m[3]||''}:null};
/* 내장 서킷의 실제 지형 (편집기에서 고른 값은 '주+보조'로 저장되어 이보다 우선한다) */
const bioBase=id=>id==='te-preview'?String(TE.id):id;
const BIO_REAL=(()=>{const o={};('ain-diab coast+desert,bahrain desert,lusail desert+city,yas-marina city+coast,austin meadow+rural,barcelona-catalunya meadow+rural,brands-hatch forest+rural,dijon rural+forest,donington-park meadow+rural,fuji mountain+forest,hungaroring rural+forest,imola rural+forest,jarama desert+rural,red-bull-ring mountain+rural,spa-francorchamps forest+mountain,suzuka forest+city,zolder forest+meadow,aintree meadow+city,sepang tropical+rural,shanghai lake+city,silverstone meadow+rural,zandvoort coast+meadow,albert-park lake+city,interlagos lake+city,mexico-city city+meadow,montreal lake+forest,baku city+coast,detroit city+lake,las-vegas city+desert,madrid city+meadow,monaco city+coast,singapore city+coast,jeddah city+coast,miami city+tropical,portimao rural+mountain,istanbul meadow+forest').split(',').forEach(s=>{const[k,v]=s.split(' ');o[k]=v});return o})();
{const bake=biomeBake;biomeBake=function(x,id){const P=bioParse(id);if(!P)return bake(x,id);if(P.a===P.b)return bake(x,P.a);
 const B=bake(x,P.a),B2=biomeSetup(P.b);bnGridInit(B2);bnField(B2);B2.out=B.out;
 /* 바다는 물이 있는 쪽, 그 밖에는 고른 방향(없으면 코스마다 정해진 쪽) */
 const sea=B2.sea?String(B2.sea):B.sea?{r:'l',l:'r',b:'t',t:'b'}[String(B.sea)]:'',side=(B2.sea&&sea)||{n:'t',s:'b',e:'r',w:'l'}[P.dir]||sea||'rltb'[B.seed%4];
 const cx=BB.x+BB.w/2,cy=BB.y+BB.h/2,wave=t=>Math.sin(t/260)*90+Math.sin(t/97+2)*35,ver=side==='r'||side==='l',far=side==='r'||side==='b';
 B.inMix=(a,b)=>{const d=ver?a-cx-wave(b):b-cy-wave(a);return far?d>0:d<0};
 const clip=g=>{const E=1e5,L=[];for(let t=-8000;t<=8000;t+=40){const u=(ver?cy:cx)+t,v=(ver?cx:cy)+wave(u);L.push(ver?[v,u]:[u,v])}
  const end=far?E:-E;g.beginPath();L.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));const a=L[L.length-1],z=L[0];
  if(ver){g.lineTo(end,a[1]);g.lineTo(end,z[1])}else{g.lineTo(a[0],end);g.lineTo(z[0],end)}g.closePath();g.clip()};
 const paint=(g,lo,rect,k)=>{g.save();clip(g);bnPaint(g,B2,{lo,rect,rn:seeded(B2.seed*5+k)});if(B2.id==='desert')bnDesertExtra(g,B2);if(B2.id==='mountain')bnStreams(g,B2);if(B2.id==='forest')bnTrailsPaint(g,B2);bnMarina(g,B2);bnAccessPaint(g,B);bnPaintUser(g,B);g.restore()};
 const rect={x0:B.fx,y0:B.fy,x1:B.fx+B.fw,y1:B.fy+B.fh},mx=B.mid.cv.getContext('2d');paint(mx,true,rect,1);bnFade(mx,B,rect,170);
 x.save();x.beginPath();x.rect(B.near.x0,B.near.y0,B.near.x1-B.near.x0,B.near.y1-B.near.y0);x.clip();paint(x,false,B.near,2);x.restore();
 const w=B.wd;B.wd=(a,b)=>B.inMix(a,b)?B2.wd(a,b):w(a,b);if(B2.sea)B.sea=B2.sea;B.mix=B2;return B}}
{const props=biomeProps;biomeProps=function(B,E){if(!B.mix)return props(B,E);const f=E.free;
 props(B,{...E,free:(a,b,r,h)=>!B.inMix(a,b)&&f(a,b,r,h)});props(B.mix,{...E,free:(a,b,r,h)=>B.inMix(a,b)&&f(a,b,r,h)})}}
/* 편집기: 주 바이옴 + 섞을 바이옴 + 방향 */
function teBiomePick(cur){const P=bioParse(cur)||{a:BIO_REAL[TE.id]?'':cur||'',b:'',dir:''};if(P.a===P.b)P.b='';const op=(v,n,s)=>`<option value="${v}" ${v===s?'selected':''}>${n}</option>`,all=BIOMES.map(b=>[b.id,b.ic+' '+b.n]);
 const sel=(id,L,s)=>`<select id="${id}" onchange="teBioMix()">${L.map(q=>op(q[0],q[1],s)).join('')}</select>`;
 return `<div class="tetb teBio">${sel('bmA',[['','✨ 자동 (실제 지형)'],...all],P.a)} + ${sel('bmB',[['','섞지 않음'],...all],P.b)} ${sel('bmD',[['','방향 자동'],['n','위쪽'],['s','아래쪽'],['w','왼쪽'],['e','오른쪽']],P.dir)}</div>`}
function teBioMix(){const a=$('#bmA').value,b=$('#bmB').value,d=$('#bmD').value;teIn('biome',a?a+'+'+(b||a)+(d&&b?'@'+d:''):'')}
