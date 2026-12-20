#!/usr/bin/env node
/* 냉각 효과표 (개발 계획 S2-3). js/parts.js 의 COOL·coolF 를 그대로 불러 '냉각이 팀 종합보다 높거나 낮을 때 엔진·배터리 마모가 몇 % 변하는지'를 계산합니다(난수·교통 없음).
   사용: node tools/cool-table.js          (COOL.on 을 켠 상태로 계산)
   읽는 법: 열 = 노면 온도(℃), 행 = cool − car(냉각이 팀 종합보다 몇 점 높은가). 값 = 엔진·배터리 마모 배율 변화(%) (냉각만의 효과, 음수 = 마모 감소)
            '총'은 partK 의 기존 고온 항(+1%/℃)까지 곱한 상대 마모(34℃·cool=car 를 100 으로) */
const fs=require('fs'),src=fs.readFileSync(__dirname+'/../js/parts.js','utf8');
const a=src.indexOf('const COOL='),b=src.indexOf('const partScale=');
if(a<0||b<0){console.error('parts.js 에서 COOL·coolF 를 찾지 못했습니다');process.exit(1)}
const {COOL,coolF}=new Function(src.slice(a,b)+';return{COOL,coolF}')();COOL.on=true;
const T=[34,40,46,52,58,64],D=[-20,-10,0,10,20],mk=d=>({car:60,rd:{cool:60+d}});
const P=(x,w)=>((x>0.05?'+':'')+x.toFixed(1)).padStart(w);
console.log('냉각만의 효과(%)   노면온도 →  '+T.map(t=>String(t).padStart(7)).join(''));
for(const d of D)console.log(('cool−car '+(d>=0?'+':'')+d).padEnd(24)+T.map(t=>P((coolF(mk(d),t)-1)*100,7)).join(''));
console.log('\n총 상대 마모(34℃·cool=car = 100)  노면온도 →  '+T.map(t=>String(t).padStart(7)).join(''));
for(const d of D)console.log(('cool−car '+(d>=0?'+':'')+d).padEnd(34)+T.map(t=>(100*(1+Math.max(0,t-34)*.01)*coolF(mk(d),t)).toFixed(1).padStart(7)).join(''));
const ok=[],bad=[],chk=(n,c)=>(c?ok:bad).push(n);
chk('34℃ 이하는 cool 과 무관하게 1.00',[-20,20].every(d=>coolF(mk(d),34)===1&&coolF(mk(d),20)===1));
chk('cool=car 이면 어느 온도에서나 1.00',T.every(t=>coolF(mk(0),t)===1));
const g=t=>(1-coolF(mk(20),t))*100;
chk('냉각 +20: 고온 44℃ 에서 마모 5% 이상 감소 ('+g(44).toFixed(1)+'%)',g(44)>=5);
chk('냉각 +20: 가장 더운 64℃ 에서도 15% 이하 ('+g(64).toFixed(1)+'%)',g(64)<=15.001);
chk('냉각 −20: 64℃ 에서 마모 증가가 상한(+25%) 안 ('+((coolF(mk(-20),64)-1)*100).toFixed(1)+'%)',coolF(mk(-20),64)<=COOL.hi);
chk('COOL.on=false 면 항상 1.00',(()=>{COOL.on=false;const r=T.every(t=>D.every(d=>coolF(mk(d),t)===1));COOL.on=true;return r})());
console.log('\n'+ok.map(x=>'통과  '+x).concat(bad.map(x=>'실패  '+x)).join('\n'));process.exit(bad.length?1:0);
