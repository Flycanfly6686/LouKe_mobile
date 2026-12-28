// 從原作 story.js 取出白天大堂需要的台詞 → js/day_data.js
const fs=require('fs'),p=require('path'),R=p.join(__dirname,'../..');global.window={};require(p.join(R,'story.js'));const S=window.STORY;
const take=(o,ks)=>Object.fromEntries(ks.filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
const people={};for(const[k,v]of Object.entries(S.people))if(['guest','staff'].includes(v.kind))people[k]=take(v,['kind','prefs','room','chat','fakeChat','chatIf','opinions','secret','follow','dayTells','belongings']);
// 託付：葉姑娘的託付是友情版：不放戀愛選項，結局也沒有戀人那一段
const Q=[...S.quests,...S.questsExtra.filter(q=>!S.quests.includes(q))].map(q=>({...q,steps:q.steps.map(s=>s.choices&&q.id==='ye'?{...s,choices:s.choices.filter(c=>!c.lover)}:s)}));for(const q of Q)if(q.id==='wang')delete q.steps[2].after;
const{ye:_,...LE}=S.loverEpilogue||S.loveEnd;
const M=S.mute,o={dates:S.dates,people,scenes:S.scenes.map(s=>take(s,['id','who','night','need','lines','fake'])),locs:Object.fromEntries(Object.entries(S.locations).map(([k,v])=>[k,v.name])),
 ...take(S,['dayTells','dayNormal','fakeChat','askFake','askAboutFake','opinionsDefault','teaReal','teaFake','overhearReal','overhearFake','followFake','followMore','fakeSecrets','fakeTwist','nightEvents','searchFake','eavesReal','eavesFake','pay','payRepeat','dispose','knownTaunt','knownReact','rebut','warnQuiet','chatCap']),
 mute:take(M,['wrap','tea','teaFake','overhear','overhearFake','opinions','nightQuiet','eaves']),blind:take(S.blind,['expelText','muteOverhear']),heart:S.special.heart,dusk:S.dinner.call,quiet:S.dinner.quiet,bowls:take(S.food,['bowls','bowlsFirst','num']),items:take(S.items,['lock','talisman','peach','salt','oil']),quests:Q,questAfter:S.questAfter,questForget:S.questForget,questLost:S.questLost,questTargetFake:S.questTargetFake,porridge:S.porridge,epilogues:S.epilogues,loverEnd:LE,returns:take(S.returns,['neutral'])};
fs.writeFileSync(p.join(__dirname,'../js/day_data.js'),'// 由 tools/build_day.cjs 產生，台詞出自原作 story.js\nexport default '+JSON.stringify(o,null,1)+';\n');console.log(Object.keys(people).length,o.scenes.length);
