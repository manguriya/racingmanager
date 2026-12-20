/* 로고 이미지 파일 만들기 (2026-12-21)
 * 사용: node tools/gen-brand.js            → img/team · img/sponsor 에 없는 파일만 만든다(이미 있는 파일은 건드리지 않음 = 직접 바꾼 그림 보호)
 *       node tools/gen-brand.js --force    → 전부 다시 만든다
 *       node tools/gen-brand.js --list     → 만들 파일 목록만 보기
 * 게임은 img/team/<이름>.svg(없으면 .png, 그것도 없으면 그 자리에서 생성)를 쓰므로, 만들어진 파일을 같은 이름의 그림으로 바꾸기만 하면 게임에 반영된다.
 * 파일 이름은 img/README.txt 에 정리된다. */
const fs=require('fs'),path=require('path'),BG=require('../js/brandgen.js');
const root=path.join(__dirname,'..'),force=process.argv.includes('--force'),list=process.argv.includes('--list');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const SPX=new Function('return '+read('js/sponsordata.js').match(/const SPX=(\[[\s\S]*?\]);\nSPX\.slice/)[1])();
const PTG=new Function('return '+read('js/sponsordata.js').match(/const PTG=(\{[\s\S]*?\]\]\});/)[1])();
const TI=new Function('return '+read('js/identity.js').match(/const TI_POOL=(\[\[[\s\S]*?\]\]);/)[1])();
const TEAMS={'스쿠데리아 로사 코르사':'rossa','유니언 실버 GP':'silver','에투알 블뢰 레이싱':'etoile','알펜 불 레이싱':'alpen','사쿠라 모터스포츠':'sakura','오라녀 레이싱':'oranje','스타 스트라이프 레이싱':'star','로호 이베리아 팀':'rojo','브리티시 레이싱 그린':'green'};
const jobs=[];
for(const n in TEAMS)jobs.push(['team',TEAMS[n],n,BG.bgTeamSVG(BG.bgTeamAuto(n),n.charAt(0))]);
SPX.forEach((x,i)=>jobs.push(['sponsor','sp'+String(i).padStart(2,'0'),x[0],BG.bgSponsorSVG(BG.bgSponsorAuto(x[0],x[2]))]));
for(const s in PTG)PTG[s].forEach((p,j)=>jobs.push(['sponsor','pt-'+s+'-'+j,p[0],BG.bgSponsorSVG(BG.bgSponsorAuto(p[0],s))]));
TI.forEach((p,j)=>jobs.push(['sponsor','ti-'+j,p[0],BG.bgSponsorSVG(BG.bgSponsorAuto(p[0],BG.bgSectOf(p[0])))]));
let made=0,kept=0;const rows=[];
for(const[dir,key,name,svg]of jobs){const d=path.join(root,'img',dir),f=path.join(d,key+'.svg');rows.push(dir+'/'+key+'.svg\t'+name);
 if(list)continue;fs.mkdirSync(d,{recursive:true});
 if(!force&&(fs.existsSync(f)||fs.existsSync(path.join(d,key+'.png')))){kept++;continue}fs.writeFileSync(f,svg);made++}
if(list)console.log(rows.join('\n'));
else{fs.writeFileSync(path.join(root,'img','README.txt'),`로고 이미지 (게임 안에서 생성된 그림을 저장한 것)\n\n· 게임은 img/team/<이름>.svg → 없으면 .png → 그것도 없으면 그 자리에서 새로 생성합니다.\n· 마음에 드는 그림으로 바꾸려면 같은 이름의 파일로 덮어쓰기만 하면 됩니다(svg 또는 png, 정사각형 권장. 팀 64×64 · 스폰서 48×48 비율).\n· 원래 그림으로 되돌리려면 파일을 지우세요. 다시 생성할 때는: node tools/gen-brand.js\n· 내 팀 로고는 게임의 🎨 꾸미기에서 직접 만들거나 이미지 파일을 올릴 수 있습니다(저장 안에 들어갑니다).\n\n[파일 → 이름]\n`+rows.join('\n')+'\n');
 console.log('만듦 '+made+' · 그대로 둠 '+kept+' · 총 '+jobs.length)}
