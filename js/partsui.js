/* 부품 화면 배치 개선: 차량 장착 칸 + 부품 창고를 한 화면에 (계산·세이브 형식 변화 없음) */
const PX={cat:'all',sel:'sp:eng'};
const PXCAT=[['all','전체'],['eng','엔진'],['gbx','기어박스'],['chs','섀시'],['bat','배터리'],['wing','윙']];
const pxName=n=>(PRT.list[n]||WSP[n])[0];
const pxIn=n=>PX.cat=='all'||(PX.cat=='wing'?n in WSP:PX.cat==n);
function pxItems(){const m=ME(),sp=spares(),L=[];
 for(const n of [...Object.keys(PRT.list),...Object.keys(WSP)])L.push({id:'sp:'+n,n,type:'sp',q:sp[n],tag:'새 부품',val:'×'+sp[n]});
 (m.pinv||[]).forEach((x,j)=>L.push({id:'used:'+j,n:x.n,type:'used',j,v:x.v,tag:'중고',val:x.v+'%'}));
 m.build.forEach((b,j)=>L.push({id:'mk:'+j,n:b.n,type:'mk',left:b.left,tag:'제작 중',val:b.left+'경기'}));
 return L}
function pxTile(i,n){const m=ME(),v=Math.floor(parts(i)[n]),s=PST(v),sp=spares(),c=partCost(i,n),id='eq:'+i+':'+n;
 return`<div class="pxt${PX.sel==id?' sel':''}" style="--sc:${s.c}"><button class="pxt-m" onclick="pxSel('${id}')">${partArt(n,'pxa')}<span><b>${pxName(n)}</b><small>${s.n}</small></span><strong>${v}%</strong></button>${pdBar(v,Math.max(0,v-Math.round(partRate(m,n,34)*(1.3-m.st.mech*.006))))}
 <button class="pxt-b" ${!c||(m.money<c&&!sp[n])?'disabled':''} onclick="partFix(${i},'${n}')">${c?(sp[n]?'스페어 교체':'교체 '+c+'💰'):'새 부품'}</button></div>`}
function pxCar(d,i){const m=ME(),sp=spares(),keys=Object.keys(PRT.list),p=parts(i),mn=Math.floor(Math.min(...keys.map(n=>p[n]))),tot=keys.reduce((a,n)=>a+(sp[n]>0?0:partCost(i,n)),0);
 return`<div class="pxc"><div class="pxc-h"><b>차량 ${i+1}</b><select aria-label="차량 ${i+1} 드라이버" onchange="carAssign(${i},+this.value)">${m.drivers.map((x,k)=>`<option value="${k}" ${k==i?'selected':''}>${E(x.name)}</option>`).join('')}</select><span class="mut">성능 ${(100-Math.max(0,PRT.slow-mn)*PRT.slowK*100).toFixed(1)}%</span><button ${keys.some(n=>partCost(i,n)>0)?'':'disabled'} onclick="partFixAll(${i})">모두 교체${tot?' · '+tot+'💰':''}</button></div><div class="pxg">${keys.map(n=>pxTile(i,n)).join('')}</div></div>`}
function pxDetail(){const m=ME(),sp=spares(),L=pxItems();
 let it=L.find(x=>x.id==PX.sel),car=null;
 if(PX.sel.startsWith('eq:')){const[,i,n]=PX.sel.split(':');car=+i;it={n,type:'eq',v:Math.floor(parts(car)[n])}}
 if(!it){it=L.find(x=>pxIn(x.n))||L[0];PX.sel=it.id}
 const n=it.n,wing=n in WSP,rows=[],act=[];
 const b=(t,f,off)=>`<button ${off?'disabled':''} onclick="${f}">${t}</button>`;
 const state={eq:'차량 '+(car+1)+'에 장착 중',sp:'스페어 '+it.q+'개 보유',used:'보관 중인 중고',mk:'제작 중 · '+it.left+'경기 뒤 입고'}[it.type];
 if(it.type=='eq'||it.type=='used'){rows.push(['내구도',it.v+'% · '+PST(it.v).n])}else rows.push(['내구도','100%']);
 if(wing){rows.push(['파손 시 랩타임 손해',WDM[n]*100+'%'],['임시 수리 후',WDM[n]*WDM.temp*100+'%'],['피트 교체',WDM.t+'초'])}
 else{rows.push(['경기당 예상 마모',Math.round(partRate(m,n,34)*(1.3-m.st.mech*.006))+'%'],['고장 나면',PEFF[n].split('→')[1].trim()],['피트 교체','+'+PRT.swapT+'초 (고장 수리 +'+PRT.repT+'초)'])}
 if(!wing&&(it.type=='sp'||it.type=='used'))[0,1].forEach(i=>{const cur=Math.floor(parts(i)[n]),off=it.type=='sp'?!it.q||cur>=100:false;act.push(b(`차량 ${i+1}에 장착 <small>현재 ${cur}%</small>`,`pxEquip(${i})`,off))});
 if(it.type=='eq')act.push(b(sp[n]?'스페어로 교체':'새 부품으로 교체 '+partCost(car,n)+'💰',`partFix(${car},'${n}')`,!partCost(car,n)||(!sp[n]&&m.money<partCost(car,n))));
 act.push(b('스페어 구매 '+spBuyCost(n)+'💰',`spBuy('${n}')`,m.money<spBuyCost(n)),b('스페어 제작 '+spMkCost(n)+'💰 · '+PRT.mkN+'경기',`spMake('${n}')`,m.money<spMkCost(n)||m.build.length>=PRT.mkMax));
 return`<div class="pxd"><div class="pxd-h">${partArt(n,'pxa')}<div><b>${pxName(n)}</b><small>${state}</small></div></div>
 <p>${wing?'파손되면 피트에서 갈아 끼우는 공력 부품':PDESC[n]}</p><dl>${rows.map(([a,v])=>`<dt>${a}</dt><dd>${v}</dd>`).join('')}</dl>
 ${n=='eng'&&it.type=='sp'?'<p class="pxw">새 엔진을 달면 시즌 사용 횟수가 1기 늘어납니다.</p>':''}<div class="pxact">${act.join('')}</div></div>`}
function pxInv(){const m=ME(),L=pxItems().filter(x=>pxIn(x.n));
 const det=pxDetail();
 return`<div class="card pxi" id="pxi"><h3>부품 창고 <span class="mut">제작 ${m.build.length}/${PRT.mkMax}</span></h3><div class="pxf">${PXCAT.map(([k,t])=>`<button class="${PX.cat==k?'on':''}" onclick="pxCat('${k}')">${t}</button>`).join('')}</div>
 <div class="pxl">${L.map(x=>`<button class="pxs ${x.type}${x.type=='sp'&&!x.q?' none':''}${PX.sel==x.id?' sel':''}" onclick="pxSel('${x.id}')">${partArt(x.n,'pxa')}<b>${pxName(x.n)}</b><small>${x.tag} ${x.val}</small></button>`).join('')}</div>${det}</div>`}
const pxHTML=()=>`<div class="pxw-g" id="px"><div class="pxcars">${ME().drivers.map(pxCar).join('')}</div>${pxInv()}</div>`;
function pxDraw(){const e=document.getElementById('px');if(e)e.outerHTML=pxHTML()}
function pxSel(id){PX.sel=id;pxDraw()}
function pxCat(c){PX.cat=c;const f=pxItems().find(x=>pxIn(x.n));if(f)PX.sel=f.id;pxDraw()}
function pxEquip(i){const m=ME(),s=PX.sel,sp=spares();if(typeof R!='undefined'&&R&&R.run)return;
 if(s.startsWith('sp:')){const n=s.slice(3);if(!(sp[n]>0)||parts(i)[n]>=100)return;sp[n]--;partNew(i,n)}
 else{const j=+s.split(':')[1],x=m.pinv[j];if(!x)return;PX.last=x.n;const p=parts(i),old=p[x.n];m.pinv.splice(j,1);if(typeof famDrop=='function')famDrop(i,x.n);p[x.n]=x.v;invKeep(m,x.n,old)}
 PX.sel='eq:'+i+':'+(s.startsWith('sp:')?s.slice(3):PX.last);save();viewParts()}
{const vp=viewParts;viewParts=function(){vp.apply(this,arguments);const app=document.querySelector('#app'),top=app&&app.querySelector('.top');if(!top)return;
 app.querySelector('.spinv')?.closest('.card').remove();app.querySelector('.pdw')?.remove();top.insertAdjacentHTML('afterend',pxHTML())}}
