/* ---------- 이벤트 연결 (Phase 0-D ①) ----------
   기존 함수는 고치지 않고, 감싸서 '끝난 뒤' 사건을 알린다 (save.js 가 화면 함수를 감싸는 것과 같은 방식).
   감싼 함수가 오류를 내면 사건은 보내지 않고 오류가 그대로 올라간다. 동작은 바뀌지 않는다.
   main.js 직전에 불러와야 한다.
   0-D ③ 이후 한 경기의 순서: race:start → (레이스 안 사건들) → race:finish → race:result → record:race → race:settle → [season:end] */
(()=>{
 const wrap=(fn,after)=>function(...a){const r=fn.apply(this,a);try{after(r,a)}catch(e){console.error('EV 연결 오류:',e)}return r};
 const T=()=>{try{return TK()}catch(e){return null}};
 let _new=false;/* 새 게임을 만드는 중에는 버전 표시 없는 세이브 변환(save:migrate)을 알리지 않는다 */
 { const f=newGame;newGame=function(name,color,o){_new=true;try{var r=f.apply(this,arguments)}finally{_new=false}EV.emit('game:new',{slot:CUR,team:name,teams:(o&&o.teams)||8,races:RACES});return r} }
 { const f=loadSlot;loadSlot=function(i){const b=G;const r=f.apply(this,arguments);if(G&&G!==b)EV.emit('game:load',{slot:i,season:G.season,race:G.race,cv:G.cv});return r} }
 save=wrap(save,()=>EV.emit('save:write',{slot:CUR}));
 { const f=migrateSave;migrateSave=function(g){const v=g.cv;const r=f.apply(this,arguments);if(g.cv!==v&&!_new)EV.emit('save:migrate',{from:v==null?'none':v,to:g.cv,slot:CUR});return r} }
 startRace=wrap(startRace,()=>{const t=T();EV.emit('race:start',{track:t&&t.id,round:G.race+1,laps:LAPS,season:G.season})});
 { const f=step;step=function(dt){const was=R&&R.done;const r=f.apply(this,arguments);if(R&&!was&&R.done){const t=T(),w=R.fin&&R.fin[0];EV.emit('race:finish',{track:t&&t.id,round:G.race+1,winner:w?w.drv.name:'',finished:R.fin.length,dnf:R.dnf.length})}return r} }
 recordRace=wrap(recordRace,(r,[tp])=>{const t=T();EV.emit('record:race',{track:t&&t.id,season:G.season,round:G.race+1})});
 /* race:settle · race:result 는 0-D ③부터 settle() 안에서 직접 알린다 (records.js) */
 { const f=finalizeSeason;finalizeSeason=function(){const n=G.db&&G.db.seasons?G.db.seasons.length:0;const r=f.apply(this,arguments);if(G.db&&G.db.seasons&&G.db.seasons.length>n)EV.emit('season:end',{season:G.season});return r} }
 nextSeason=wrap(nextSeason,()=>EV.emit('season:next',{season:G.season}));
 trkApply=wrap(trkApply,(r)=>EV.emit('track:import',{added:r.add,replaced:r.rep,total:CUSTOM.length}));
 trkRemove=wrap(trkRemove,(r,[id])=>EV.emit('track:remove',{id,total:CUSTOM.length}));
})();
