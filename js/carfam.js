/* Phase 3 ③ 차량 숙련도 0~100 (내 팀, 드라이버별): 부품 교체로 떨어지고 연습·경기로 회복 */
const CF={min:40,drop:{eng:10,gbx:8,chs:12,bat:6,fw:5,rw:5,fl:8,cool:5},fp:6,race:15,grip:.0001,q:.04};
const famArr=()=>ME().fam||=[100,100];
const famDrop=(i,n)=>{const a=famArr();a[i]=Math.max(CF.min,a[i]-CF.drop[n])};
/* 회복은 담당 레이스 엔지니어가 좋을수록 빠르다 */
const famGain=(i,v)=>{const a=famArr();a[i]=Math.min(100,Math.round(a[i]+v*(2-specF(stLv(ME(),'re'+i)))))};
const famK=c=>c.pl?1-(100-famArr()[c.di])*CF.grip:1;
const famQ=(t,d)=>t.me?(100-famArr()[t.drivers.indexOf(d)])*CF.q:0;
const famPit=c=>{if(c.pl)partSwaps(c).forEach(n=>famDrop(c.di,n))};
EV.on('race:finish',()=>{R.pl.forEach(c=>{if(!c.dnf)famGain(c.di,CF.race)});save()},0,'차량 숙련도');
{const pn=partNew;partNew=function(i,n){famDrop(i,n);return pn(i,n)};
 /* 차량 > 부품 탭 하단 카드 (parts.js의 viewParts가 불러 씀) */
 window.famCardHTML=()=>`<div class="card"><h3>차량 숙련도</h3>${ME().drivers.map((d,i)=>`<div class="famr"><b>차량 ${i+1} <span class="mut" style="font-weight:400">${E(d.name)}</span></b>${cdBar(famArr()[i],'#6fd3ff')}<span>${famArr()[i]}%</span></div>`).join('')}<p class="mut" style="font-size:12px">부품을 바꾸면 떨어지고, 연습주행·경기 완주로 회복합니다. 낮으면 예선·경기 속도가 조금 느려집니다.</p></div>`}
