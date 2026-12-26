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
 /* 경계를 선으로 자르지 않는다: 잡음으로 들쭉날쭉하게 하고, 보조 바이옴 층은 투명도를 서서히 올려 겹쳐 그린다 */
 const sg=far?1:-1,city=P.a==='city'||P.b==='city',F=city?70:190,
  edge=(a,b)=>sg*(ver?a-cx-wave(b):b-cy-wave(a))+(bnFbm(a/170,b/170,B.seed+611,3)-.5)*(city?190:380);
 B.inMix=(a,b)=>edge(a,b)+(bnHash(a|0,b|0,B.seed+612)-.5)*F*1.4>0;
 B.mixLine={ver,cx,cy,wave};
 const mask=R=>{const C=12,w=Math.ceil((R.x1-R.x0)/C),h=Math.ceil((R.y1-R.y0)/C),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h);
  for(let j=0,k=3;j<h;j++)for(let i=0;i<w;i++,k+=4)im.data[k]=255*bnSm(-F,F,edge(R.x0+(i+.5)*C,R.y0+(j+.5)*C));g.putImageData(im,0,0);return{c,w:w*C,h:h*C}};
 const paint=(g,lo,rect,k)=>{const t=document.createElement('canvas');t.width=g.canvas.width;t.height=g.canvas.height;const q=t.getContext('2d');q.setTransform(g.getTransform());q.lineJoin='round';
  bnPaint(q,B2,{lo,rect,rn:seeded(B2.seed*5+k)});if(B2.id==='desert')bnDesertExtra(q,B2);if(B2.id==='mountain')bnStreams(q,B2);if(B2.id==='forest')bnTrailsPaint(q,B2);bnMarina(q,B2);bnAccessPaint(q,B);bnPaintUser(q,B);
  const m=mask(rect);q.globalCompositeOperation='destination-in';q.imageSmoothingEnabled=true;q.drawImage(m.c,rect.x0,rect.y0,m.w,m.h);
  g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(t,0,0);g.restore();t.width=t.height=m.c.width=m.c.height=0};
 const rect={x0:B.fx,y0:B.fy,x1:B.fx+B.fw,y1:B.fy+B.fh},mx=B.mid.cv.getContext('2d');paint(mx,true,rect,1);bnFade(mx,B,rect,170);
 x.save();x.beginPath();x.rect(B.near.x0,B.near.y0,B.near.x1-B.near.x0,B.near.y1-B.near.y0);x.clip();paint(x,false,B.near,2);x.restore();
 const w=B.wd;B.wd=(a,b)=>B.inMix(a,b)?B2.wd(a,b):w(a,b);if(B2.sea)B.sea=B2.sea;B.mix=B2;return B}}
{const props=biomeProps;biomeProps=function(B,E){if(!B.mix)return props(B,E);const f=E.free;
 props(B,{...E,free:(a,b,r,h)=>!B.inMix(a,b)&&f(a,b,r,h)});props(B.mix,{...E,free:(a,b,r,h)=>B.inMix(a,b)&&f(a,b,r,h)});
 /* 경계를 따라 흩어진 나무띠: 두 지형이 만나는 자리를 입체적으로 덮는다 */
 if(B.id==='desert'||B.mix.id==='desert'||TK().st)return;
 const L=B.mixLine,rn=seeded(B.seed+613),N=B.near;
 for(let t=-4000;t<=4000;t+=9){const u=(L.ver?L.cy:L.cx)+t,v=(L.ver?L.cx:L.cy)+L.wave(u)+(rn()+rn()-1)*170,a=L.ver?v:u,b=L.ver?u:v,r=4.5+rn()*6;
  if(a<N.x0||a>N.x1||b<N.y0||b>N.y1||bnFbm(a/140,b/140,B.seed+614,2)<.47||B.wd(a,b)<r+20||bnNear(bnAccess(B),a,b,r+12)||!f(a,b,r+3,r*2.4)||E.inRo(a,b,r+8))continue;
  bnBroad(E.sc,a,b,r,rn()<.5?['#2c5e32','#427f3f','#66a152']:['#285a31','#397a3f','#55964f'])}}}
/* 편집기: 주 바이옴 + 섞을 바이옴 + 방향 */
function teBiomePick(cur){const P=bioParse(cur)||{a:BIO_REAL[TE.id]?'':cur||'',b:'',dir:''};if(P.a===P.b)P.b='';const op=(v,n,s)=>`<option value="${v}" ${v===s?'selected':''}>${n}</option>`,all=BIOMES.map(b=>[b.id,b.ic+' '+b.n]);
 const sel=(id,L,s)=>`<select id="${id}" onchange="teBioMix()">${L.map(q=>op(q[0],q[1],s)).join('')}</select>`;
 return `<div class="tetb teBio">${sel('bmA',[['','✨ 자동 (실제 지형)'],...all],P.a)} + ${sel('bmB',[['','섞지 않음'],...all],P.b)} ${sel('bmD',[['','방향 자동'],['n','위쪽'],['s','아래쪽'],['w','왼쪽'],['e','오른쪽']],P.dir)}</div>`}
function teBioMix(){const a=$('#bmA').value,b=$('#bmB').value,d=$('#bmD').value;teIn('biome',a?a+'+'+(b||a)+(d&&b?'@'+d:''):'')}
