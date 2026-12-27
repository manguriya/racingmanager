/* 편집기 화면: 도구 막대 재배치 · 표시 켜기끄기 · 겹침 검사 */
const TEV={ro:true,stand:true,hit:true,auto:{k:'',v:null}};
try{Object.assign(TEV,JSON.parse(localStorage.getItem('teView')||'{}'))}catch(e){}
function tevSet(k,v){TEV[k]=v;try{localStorage.setItem('teView',JSON.stringify({ro:TEV.ro,stand:TEV.stand,hit:TEV.hit}))}catch(e){}teDraw()}
/* 게임이 실제로 만들 안전지대 폭을 구해 온다 (게임 상태는 잠시 바꿨다가 되돌림) */
function tevAuto(){const k=TE.id+':'+TE.ver;if(TEV.auto.k===k||TE.drag)return TEV.auto.v;
 /* 코스 전체를 다시 만드는 무거운 계산(≈250ms): 먼저 이전 결과로 화면을 그리고, 손을 멈춘 뒤에 계산한다 (그 사이 다시 끌면 건너뜀) */
 if(!TEV.now){clearTimeout(TEV.t);TEV.t=setTimeout(()=>{if(!teAlive()||TE.drag)return;TEV.now=true;try{teDraw()}finally{TEV.now=false}},220);return TEV.auto.v}
 const keep=[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,G.cal];let v=null;
 try{const c=teCheck();CIRC=[trackToLegacy(teBtTrack(c))];buildTrack(0);G.cal=G.cal.slice();G.cal[G.race%RACES]='te-preview';v={TL,b:[-1,1].map(sd=>Array.from({length:241},(_,i)=>roB(i*TL/240,sd)))}}catch(e){}
 finally{[CIRC,TR,TL,S0,KN,CORN,BB,XZONE,TW,BR,G.cal]=keep;RO.key=null}TEV.auto={k,v};return v}
{const f=teRoSvg;teRoSvg=function(B,k){if(!B.pit||(!TEV.ro&&TE.tool!=='ro'))return'';let o='';const a=tevAuto(),T=B.pit;
 if(a)[-1,1].forEach((sd,j)=>{const L=roLoopCut(a.b[j].map((d,i)=>tePitAt(T,sWrap(i*a.TL/240,T.TL),sd*d)),72).map(q=>q[0]+' '+q[1]);o+=`<path d="M${L.join('L')}" fill="none" stroke="#e0c27a" stroke-opacity=".55" stroke-dasharray="4 3" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`});
 return o+f(B,k)}}
{const f=teStandSvg;teStandSvg=function(B,k){return TEV.stand||TE.tool==='stand'?f(B,k):''}}
let _tevH={k:'',v:[]};
function tevHits(){const T=TE.build?.pit;if(!T)return[];if(TE.drag&&_tevH.v)return _tevH.v;const hk=[TE.ver,TE.build.key,JSON.stringify(TE.stands||0),JSON.stringify(TE.runoff||0),JSON.stringify(TE.pit||0)].join('|');if(_tevH.k===hk)return _tevH.v;return(_tevH={k:hk,v:tevHits0(T)}).v}
function tevHits0(T){const out=[],road=[];
 const rw=TE.build.rw||40,bridge=TE.br.length&&!teCross().some(c=>!c.br); /* 다리(입체교차)는 겹침이 아님 */for(let i=0;i<T.S.length;i+=1)road.push([-T.TL/2+i*T.step,T.S[i][0],T.S[i][1]]);
 /* 도로 표본을 격자에 넣어 가까운 칸만 검사 — 예전엔 모든 점마다 도로 전체를 훑어 드래그할 때마다 20ms 넘게 걸렸다 */
 const CS=Math.max(rw,40)+2,grid=new Map(),gk=(x,y)=>Math.floor(x/CS)+','+Math.floor(y/CS);for(const q of road){const key=gk(q[1],q[2]);let a=grid.get(key);if(!a)grid.set(key,a=[]);a.push(q)}
 const onRoad=(p,s,skip,r)=>{const cx=Math.floor(p[0]/CS),cy=Math.floor(p[1]/CS);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=grid.get((cx+i)+','+(cy+j));if(a)for(const q of a)if(Math.abs(sWrap(q[0]-s,T.TL))>skip&&Math.hypot(q[1]-p[0],q[2]-p[1])<r)return true}return false};
 const add=(p,n)=>out.push({p,n}),at=(s,o)=>tePitAt(T,sWrap(s,T.TL),o);
 for(let s=-T.TL/2;s<T.TL/2;s+=12){const p=at(s,0);if(!bridge&&onRoad(p,s,260,rw))add(p,'도로끼리')}
 const stand=[];teStands().forEach((q,n)=>{const so=standOff(q);for(let s=q.at-q.len/2;s<=q.at+q.len/2;s+=14)for(const o of[so[0],(so[0]+so[1])/2,so[1]]){const p=at(s,q.side*o);
   if(onRoad(p,s,120,40))add(p,'관중석↔도로');else if(stand.some(v=>v.n!==n&&Math.hypot(v.p[0]-p[0],v.p[1]-p[1])<14))add(p,'관중석끼리');stand.push({p,n})}});
 for(const z of TE.runoff||[]){const P=z.pts;for(let i=1;i<P.length;i++)for(let j=0;j<=8;j++){const t=j/8,s=P[i-1][0]+(P[i][0]-P[i-1][0])*t,d=P[i-1][1]+(P[i][1]-P[i-1][1])*t,p=at(s,z.side*d);
   if(onRoad(p,s,150,40))add(p,'안전지대↔도로');else if(stand.some(v=>Math.hypot(v.p[0]-p[0],v.p[1]-p[1])<16))add(p,'안전지대↔관중석')}}
 const P=tePitPos(),h=T.nT*PS/GS/2;for(let s=P.c-h;s<=P.c+h;s+=14)for(const o of[78,112,145]){const p=at(s,P.side*o);if(onRoad(p,s,150,40))add(p,'차고↔도로');else if(stand.some(v=>Math.hypot(v.p[0]-p[0],v.p[1]-p[1])<16))add(p,'차고↔관중석')}
 return out}
{const draw=teDraw;teDraw=function(){draw();const sv=$('#teSv');if(!sv||!teAlive())return;const H=TEV.hit?tevHits():[],k=TE.vb.k;
 sv.insertAdjacentHTML('beforeend',H.map(h=>`<circle cx="${h.p[0]}" cy="${h.p[1]}" r="${6*k}" fill="#ff2d2d" fill-opacity=".75" style="pointer-events:none"/>`).join(''));
 const e=$('#tevMsg');if(e){const n=[...new Set(H.map(h=>h.n))];e.textContent=!TEV.hit?'':n.length?'🔴 겹침: '+n.join(', '):'✔ 겹침 없음';e.style.color=n.length?'#ff6b6b':'#4cc38a'}}}
function tevLayout(){const sv=$('#teSv');if(!sv||$('#tevRail'))return;const card=sv.closest('.card'),el=(c,id)=>{const d=document.createElement('div');d.className=c;if(id)d.id=id;return d};
 const old=[...card.children].filter(c=>c.classList.contains('tetb')&&c.compareDocumentPosition(sv)&4),rail=el('tev-rail','tevRail'),top=el('tetb'),body=el('tev-body'),main=el('tev-main');
 const q=s=>card.querySelector(s),grp=(to,name,list)=>{const L=list.filter(Boolean);if(!L.length)return;const g=el(to===rail?'tev-grp':'tetb');if(name)g.innerHTML=`<small>${name}</small>`;g.append(...L);to.append(g)};
 const t=k=>q('#teT_'+k),on=f=>q(`button[onclick^="${f}("]`);
 grp(rail,'선 그리기',['move','add','draw','select','bg'].map(t));
 grp(rail,'경기 설정',['start','corner'].map(t));
 grp(rail,'배치',['feat','ro','stand','venue'].map(t));
 const checks=[...card.querySelectorAll('.tetb label.tecb')];
 top.append(...[q('#teUndo'),q('#teRedo'),...card.querySelectorAll('.tetb button[onclick^="teZoom("]'),q('button[onclick^="teFit()"]'),...checks].filter(Boolean));
 for(const[k,n]of[['ro','안전지대'],['stand','관중석'],['hit','겹침 검사']])top.insertAdjacentHTML('beforeend',`<label class="mut"><input type="checkbox" ${TEV[k]?'checked':''} onchange="tevSet('${k}',this.checked)"> ${n}</label>`);
 grp(top,'',[on('teSimOpen'),on('teRacePreview')]);
 top.insertAdjacentHTML('beforeend','<b id="tevMsg"></b>');
 card.insertBefore(top,sv);card.insertBefore(body,sv);main.append(sv,$('#teInfo'));body.append(rail,main);old.forEach(o=>o.remove());teDraw()}
{const mount=teMount;teMount=function(f){mount(f);tevLayout()}}
document.head.insertAdjacentHTML('beforeend',`<style>body:not(.rc) #app:has(.ted){max-width:none}
.ted{grid-template-columns:minmax(0,1fr) 380px}.tev-body{display:flex;gap:8px}.tev-rail{width:128px;flex:none;display:flex;flex-direction:column;gap:12px}
.tev-grp{display:flex;flex-direction:column;gap:4px}.tev-grp small{opacity:.6}.tev-grp button{text-align:left;width:100%}.tev-main{flex:1;min-width:0}
.ted .tesv{aspect-ratio:auto;height:max(480px,calc(100vh - 290px))}.ted-side{max-height:calc(100vh - 130px);overflow:auto;position:sticky;top:8px}</style>`);
