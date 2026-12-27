// 從原作 story.js / data.js 取出試玩版需要的台詞與眼睛座標 → js/data.js
const fs=require('fs'),p=require('path');const R=p.join(__dirname,'../..');global.window={};require(p.join(R,'story.js'));require(p.join(R,'assets/data.js'));
const S=window.STORY,A=window.ASSET_DATA.chars,art=p.join(__dirname,'meta');let fit={};for(const f of fs.readdirSync(art).filter(f=>/^meta_/.test(f)))Object.assign(fit,JSON.parse(fs.readFileSync(p.join(art,f))));
const EY=require('./eyes_px.json'); // 瞳孔在立繪上的像素位置（人工校正）
const o={};for(const[k,v]of Object.entries(S.people)){const m=fit[k];if(!m)continue;const[,s,x,y]=m.fit,q={};for(const f of['name','fullName','kind','knock','doc','questions','refusedReal','refusedFake','admittedFake'])if(v[f]!==undefined)q[f]=v[f];
 q.w=m.w;q.h=m.h;q.fit=[s,x,y];q.eyes=EY[k].map(e=>[+(e[0]/m.w).toFixed(4),+(e[1]/m.h).toFixed(4)]);q.hands=A[k].hands;q.blind=!!v.noEyes;o[k]=q;}
const H=S.handTalk;fs.writeFileSync(p.join(__dirname,'../js/data.js'),'// 由 tools/build_data.cjs 產生，台詞出自原作 story.js\nexport default '+JSON.stringify({era:S.era,date:S.dates[0],intro:S.intro,tells:S.tells,hand:{marks:H.marks,plain:H.plain,excuse:H.excuse,excuseBy:H.excuseBy},people:o},null,1)+';\n');console.log(Object.keys(o).length)
