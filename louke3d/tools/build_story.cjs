// 從原作 story.js 取出十二夜主線的台詞 → js/story_data.js
const fs = require('fs'), p = require('path'), R = p.join(__dirname, '../..'); global.window = {}; require(p.join(R, 'story.js')); const S = window.STORY;
const take = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const o = { ...take(S, ['plot', 'master', 'masterKnock', 'returns', 'grudges', 'traits', 'finalEve', 'lastSupper', 'finalBurn', 'past', 'pastTitle', 'titles', 'assembly', 'relief', 'inspect', 'events', 'taxWarn', 'spots', 'truth']),
  notes: S.nights.map(n => n.note || ''), taxBy: S.economy.taxBy, endings: take(S.endings, ['massacre', 'seized', 'jailed', 'defended', 'burned', 'returning', 'shuraOne', 'shuraNone', 'shuraAll', 'faceless', 'massacreStay', 'peel', 'result', 'human', 'give']),
  famine: S.famine.start, sealCopy: take(S.sealCopy, ['docOk', 'docBad']), quiet: S.doorEvents.list.filter(e => ['curfew', 'quiet'].includes(e.id)).map(e => e.text.split('\n')[0]),
  mute: take(S.mute, ['accuse', 'accuseWrong', 'ghostSpeak', 'guardLover', 'guardFriend', 'voiceKnown']), blindSupper: S.blind.lastSupper };
delete o.returns.special.afu; o.events.forEach(e => delete e.fake);
fs.writeFileSync(p.join(__dirname, '../js/story_data.js'), '// 由 tools/build_story.cjs 產生，台詞出自原作 story.js\nexport default ' + JSON.stringify(o, null, 1) + ';\n');
// 出門到鎮上：市集、渡口、最後一班船 → js/errand_data.js
{ const e = { town: take(S.town, ['trouble', 'rumors', 'rumorTail']), people: take(S.townPeople, ['xiaoqi', 'yu']), items: Object.fromEntries(['lock', 'talisman', 'peach', 'salt', 'oil', 'mirror', 'mugwort'].map(k => [k, take(S.items[k], ['name', 'price', 'desc'])])), mirror: S.mirror, outing: { lines: take(S.outing.lines, ['zhou', 'mother', 'doctor', 'gu', 'chen', 'tou', 'he', 'qin']), special: take(S.outing.special, ['zhou', 'chen']) }, fishing: S.fishing, cups: S.cups, ferry: S.ferry };
  fs.writeFileSync(p.join(__dirname, '../js/errand_data.js'), '// 由 tools/build_story.cjs 產生，台詞出自原作 story.js\nexport default ' + JSON.stringify(e, null, 1) + ';\n'); }
