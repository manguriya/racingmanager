/* 부품 화면 배치 개선: 차량 장착 칸 + 부품 창고를 한 화면에 (계산·세이브 형식 변화 없음) */
const PX={cat:'all',sel:'sp:eng',view:'part'};
const PXCAT=[['all','전체'],['eng','엔진'],['gbx','기어박스'],['chs','섀시'],['bat','배터리'],['wing','윙'],['fl','플로어'],['cool','냉각']];
const pxName=n=>(PRT.list[n]||WSP[n])[0];
const pxIn=n=>PX.only?n==PX.only:PX.cat=='all'||(PX.cat=='wing'?n in WSP:PX.cat==n);
const pxFoc=(k,f)=>(FOC[k]||[]).filter(([a])=>f[a]).map(([a,l,r])=>(f[a]>0?r:l)+' '+Math.abs(f[a])).join(', ')||'균형';
const pxOn=(m,k,x)=>x.v==m.rd[k]&&focKey(x.f)==focKey((m.foc||{})[k]);
function pxVers(){const m=ME();specSync(m);return SLOTK.filter(k=>m.rd[k]!=null&&!(k=='aero'&&m.rd.fw!=null)).flatMap(k=>(m.pspec[k]||[]).map((x,i)=>({id:'ver:'+k+':'+i,n:k,type:'ver',i,x,on:pxOn(m,k,x),tag:'Mk.'+(i+1),val:'성능 '+x.v})))}
function pxView(v){PX.only=null;PX.view=v;PX.cat='all';PX.sel=v=='ver'?(pxVers()[0]||{}).id||'':'sp:eng';pxDraw()}
function pxSpec(){const m=ME(),[,k,i]=PX.sel.split(':'),x=(m.pspec[k]||[])[+i];if(slotRacing()||slotBusy(m,k)||!x)return;m.rd[k]=x.v;(m.foc||={})[k]={...x.f};rdDerive(m);sync(m);save();viewParts()}
function pxItems(){if(PX.view=='ver')return pxVers();const m=ME(),sp=spares(),L=[];
 for(const n of Object.keys(PRT.list))L.push({id:'sp:'+n,n,type:'sp',q:sp[n],tag:'새 부품',val:'×'+sp[n]});
 (m.pinv||[]).forEach((x,j)=>L.push({id:'used:'+j,n:x.n,type:'used',j,v:x.v,tag:'중고',val:x.v+'%'}));
 m.build.forEach((b,j)=>L.push({id:'mk:'+j,n:b.n,type:'mk',left:b.left,tag:'제작 중',val:b.left+'경기'}));
 return L}
const pxStock=n=>(spares()[n]||0)+(ME().pinv||[]).filter(x=>x.n==n).length;
function pxTile(i,n){const m=ME(),v=Math.floor(parts(i)[n]),s=PST(v),sp=spares(),c=partCost(i,n),id='eq:'+i+':'+n;
 return`<div class="pxt${PX.sel==id?' sel':''}" style="--sc:${s.c}"><button class="pxt-m" onclick="pxSel('${id}')">${partArt(n,'pxa')}<span><b>${pxName(n)}</b><small>${s.n}</small><em class="${pxStock(n)?'has':''}">${pxStock(n)?'창고 '+pxStock(n)+'개':'창고 없음'}</em></span><strong>${v}%</strong></button>${pdBar(v,Math.max(0,v-Math.round(partRate(m,n,34)*(1.3-m.st.mech*.006))))}
 <button class="pxt-b" ${!c||(m.money<c&&!sp[n])?'disabled':''} onclick="partFix(${i},'${n}')">${c?(sp[n]?'스페어 교체':'교체 '+c+'💰'):'새 부품'}</button></div>`}
function pxCar(d,i){const m=ME(),sp=spares(),keys=Object.keys(PRT.list),p=parts(i),mn=Math.floor(Math.min(...keys.map(n=>p[n]))),tot=keys.reduce((a,n)=>a+(sp[n]>0?0:partCost(i,n)),0);
 return`<div class="pxc"><div class="pxc-h"><b>차량 ${i+1}</b><select aria-label="차량 ${i+1} 드라이버" onchange="carAssign(${i},+this.value)">${m.drivers.map((x,k)=>`<option value="${k}" ${k==i?'selected':''}>${E(x.name)}</option>`).join('')}</select><span class="mut">성능 ${(100-Math.max(0,PRT.slow-mn)*PRT.slowK*100).toFixed(1)}%</span><button ${keys.some(n=>partCost(i,n)>0)?'':'disabled'} onclick="partFixAll(${i})">모두 교체${tot?' · '+tot+'💰':''}</button></div><div class="pxg">${keys.map(n=>pxTile(i,n)).join('')}</div></div>`}
function pxVerDetail(){const m=ME(),L=pxVers().filter(x=>pxIn(x.n)),it=L.find(x=>x.id==PX.sel)||L[0];
 if(!it)return'<div class="pxd"><p>이 부품은 설계 버전이 없습니다. 차량 설계에서 개발하면 쌓입니다.</p></div>';
 PX.sel=it.id;const k=it.n,busy=slotBusy(m,k),d=it.x.v-m.rd[k];
 return`<div class="pxd"><div class="pxd-h">${partArt(k,'pxa')}<div><b>${slotNm(k)} ${it.tag}</b><small>${it.on?'두 차에 장착 중':'보관 중인 설계'}</small></div></div><dl><dt>성능</dt><dd>${it.x.v}${d?' ('+(d>0?'+':'')+d+')':''}</dd><dt>설계 중점</dt><dd>${pxFoc(k,it.x.f)}</dd></dl><div class="pxact"><button ${it.on||busy?'disabled':''} onclick="pxSpec()">${it.on?'장착 중':busy?'개발 중에는 변경 불가':'두 차에 장착'}</button></div></div>`}
function pxDetail(){if(PX.view=='ver')return pxVerDetail();const m=ME(),sp=spares(),L=pxItems();
 let it=L.find(x=>x.id==PX.sel),car=null;
 if(PX.sel.startsWith('eq:')){const[,i,n]=PX.sel.split(':');car=+i;it={n,type:'eq',v:Math.floor(parts(car)[n])}}
 if(!it){it=L.find(x=>pxIn(x.n))||L[0];PX.sel=it.id}
 const n=it.n,wing=n in WSP,rows=[],act=[];
 const b=(t,f,off)=>`<button ${off?'disabled':''} onclick="${f}">${t}</button>`;
 const state={eq:'차량 '+(car+1)+'에 장착 중',sp:'스페어 '+it.q+'개 보유',used:'보관 중인 중고',mk:'제작 중 · '+it.left+'경기 뒤 입고'}[it.type];
 if(it.type=='eq'||it.type=='used'){rows.push(['내구도',it.v+'% · '+PST(it.v).n])}else rows.push(['내구도','100%']);
 if(wing){rows.push(['경기당 예상 마모',Math.round(partRate(m,n,34)*(1.3-m.st.mech*.006))+'%'],['내구도 고장 시','핸들링 저하'],['파손 시 랩타임 손해',WDM[n]*100+'%'],['임시 수리 후',WDM[n]*WDM.temp*100+'%'],['피트 교체',WDM.t+'초'])}
 else{rows.push(['경기당 예상 마모',Math.round(partRate(m,n,34)*(1.3-m.st.mech*.006))+'%'],['고장 나면',PEFF[n].split('→')[1].trim()],['피트 교체','+'+PRT.swapT+'초 (고장 수리 +'+PRT.repT+'초)'])}
 if((it.type=='sp'||it.type=='used'))[0,1].forEach(i=>{const cur=Math.floor(parts(i)[n]),off=it.type=='sp'?!it.q||cur>=100:false;act.push(b(`차량 ${i+1}에 장착 <small>현재 ${cur}%</small>`,`pxEquip(${i})`,off))});
 if(it.type=='eq')act.push(b(sp[n]?'스페어로 교체':'새 부품으로 교체 '+partCost(car,n)+'💰',`partFix(${car},'${n}')`,!partCost(car,n)||(!sp[n]&&m.money<partCost(car,n))));
 act.push(b('스페어 구매 '+spBuyCost(n)+'💰',`spBuy('${n}')`,m.money<spBuyCost(n)),b('스페어 제작 '+spMkCost(n)+'💰 · '+PRT.mkN+'경기',`spMake('${n}')`,m.money<spMkCost(n)||m.build.length>=PRT.mkMax));
 return`<div class="pxd"><div class="pxd-h">${partArt(n,'pxa')}<div><b>${pxName(n)}</b><small>${state}</small></div></div>
 <p>${wing?PDESC[n]+' · 접촉 사고로 부러질 수 있음':PDESC[n]}</p><dl>${rows.map(([a,v])=>`<dt>${a}</dt><dd>${v}</dd>`).join('')}</dl>
 ${n=='eng'&&it.type=='sp'?'<p class="pxw">새 엔진을 달면 시즌 사용 횟수가 1기 늘어납니다.</p>':''}<div class="pxact">${act.join('')}</div></div>`}
function pxInv(){const m=ME(),all=pxItems().filter(x=>pxIn(x.n)),det=pxDetail(),ver=PX.view=='ver';
 const card=x=>`<button class="pxs ${x.type}${x.type=='sp'&&!x.q?' none':''}${x.on?' eq':''}${PX.sel==x.id?' sel':''}" onclick="pxSel('${x.id}')">${partArt(x.n,'pxa')}<b>${slotNm(x.n)}</b><small>${x.type=='sp'&&!x.q?'구매 '+spBuyCost(x.n)+'💰':x.tag+' '+x.val}</small></button>`;
 const grp=(t,L)=>L.length?`<h4>${t} <span>${L.length}</span></h4><div class="pxl">${L.map(card).join('')}</div>`:'';
 const list=ver?grp('장착 중인 설계',all.filter(x=>x.on))+grp('보관 중인 설계',all.filter(x=>!x.on))
  :grp('바로 장착 가능',all.filter(x=>x.type=='used'||x.type=='sp'&&x.q))+grp('제작 중',all.filter(x=>x.type=='mk'))+grp('재고 없음 · 눌러서 구매/제작',all.filter(x=>x.type=='sp'&&!x.q));
 let pick='';if(PX.sel.startsWith('eq:')){const[,i,n]=PX.sel.split(':');pick=`<div class="pxpick">차량 ${+i+1}의 <b>${pxName(n)}</b> 칸을 선택했습니다. 바꿔 끼울 부품을 고르세요. <button onclick="pxCat('all')">전체 보기</button></div>`}
 return`<div class="card pxi" id="pxi"><h3>부품 창고 <span class="mut">제작 대기 ${m.build.length}/${PRT.mkMax}</span></h3><div class="pxf pxtab">${[['part','부품 (내구도 관리)'],['ver','설계 버전 (성능 교체)']].map(([k,t])=>`<button class="${PX.view==k?'on':''}" onclick="pxView('${k}')">${t}</button>`).join('')}</div>
 <div class="pxf">${PXCAT.map(([k,t])=>`<button class="${PX.cat==k?'on':''}" onclick="pxCat('${k}')">${t}</button>`).join('')}</div>${pick}<div class="pxb"><div class="pxscroll">${list||'<p class="mut">표시할 항목이 없습니다.</p>'}</div>${det}</div></div>`}
const pxGuide='<ol class="pxgd"><li><b>칸 선택</b>왼쪽 차량에서 바꿀 부품을 누릅니다</li><li><b>부품 고르기</b>창고에서 새 부품이나 중고를 누릅니다</li><li><b>장착 · 보충</b>차량에 장착하고, 없으면 구매(즉시)나 제작(2경기)을 합니다</li></ol>';
const pxHTML=()=>`<div id="px">${pxGuide}<div class="pxw-g"><div class="pxcars">${ME().drivers.map(pxCar).join('')}</div>${pxInv()}</div></div>`;
function pxDraw(){const e=document.getElementById('px');if(e)e.outerHTML=pxHTML()}
function pxSel(id){PX.sel=id;if(id.startsWith('eq:')){const n=id.split(':')[2];PX.view='part';PX.only=n;PX.cat=n=='fw'||n=='rw'?'wing':n}pxDraw()}
function pxCat(c){PX.only=null;PX.cat=c;if(PX.sel.startsWith('eq:'))PX.sel='';const f=pxItems().find(x=>pxIn(x.n));if(f)PX.sel=f.id;pxDraw()}
function pxEquip(i){const m=ME(),s=PX.sel,sp=spares();if(typeof R!='undefined'&&R&&R.run)return;
 if(s.startsWith('sp:')){const n=s.slice(3);if(!(sp[n]>0)||parts(i)[n]>=100)return;sp[n]--;partNew(i,n)}
 else{const j=+s.split(':')[1],x=m.pinv[j];if(!x)return;PX.last=x.n;const p=parts(i),old=p[x.n];m.pinv.splice(j,1);if(typeof famDrop=='function')famDrop(i,x.n);p[x.n]=x.v;invKeep(m,x.n,old)}
 PX.sel='eq:'+i+':'+(s.startsWith('sp:')?s.slice(3):PX.last);save();viewParts()}
{const vp=viewParts;viewParts=function(){vp.apply(this,arguments);const app=document.querySelector('#app'),top=app&&app.querySelector('.top');if(!top)return;
 app.querySelector('.spinv')?.closest('.card').remove();app.querySelector('.pdw')?.remove();top.insertAdjacentHTML('afterend',pxHTML())}}
/* 장착은 부품 생산에서만: 차량 설계 화면의 장착 슬롯 카드는 없앰 */
{const rv=rdView;rdView=function(){rv.apply(this,arguments);document.querySelector('#app .card.slc')?.remove()}}
