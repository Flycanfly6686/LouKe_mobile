// 從原作 story.js 取出十二夜主線的台詞 → js/story_data.js
const fs = require('fs'), p = require('path'), R = p.join(__dirname, '../..'); global.window = {}; require(p.join(R, 'story.js')); const S = window.STORY;
const take = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const o = { ...take(S, ['plot', 'master', 'masterKnock', 'returns', 'grudges', 'traits', 'finalEve', 'lastSupper', 'finalBurn', 'past', 'pastTitle', 'titles', 'assembly', 'relief', 'inspect', 'events', 'taxWarn', 'spots', 'truth']),
  notes: S.nights.map(n => n.note || ''), taxBy: S.economy.taxBy, endings: take(S.endings, ['massacre', 'seized', 'jailed', 'defended', 'burned', 'returning', 'shuraOne', 'shuraNone', 'shuraAll', 'faceless', 'massacreStay', 'peel', 'result', 'human', 'give']),
  famine: S.famine.start, sealCopy: take(S.sealCopy, ['docOk', 'docBad']), quiet: S.doorEvents.list.filter(e => ['curfew', 'quiet'].includes(e.id)).map(e => e.text.split('\n')[0]),
  mute: take(S.mute, ['accuse', 'accuseWrong', 'ghostSpeak', 'guardLover', 'guardFriend', 'voiceKnown']), blindSupper: S.blind.lastSupper };
delete o.returns.special.afu; o.events.forEach(e => delete e.fake);
fs.writeFileSync(p.join(__dirname, '../js/story_data.js'), '// 由 tools/build_story.cjs 產生，台詞出自原作 story.js\nexport default ' + JSON.stringify(o, null, 1) + ';\n');
