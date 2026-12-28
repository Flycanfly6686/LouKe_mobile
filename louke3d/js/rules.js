// 難度：每一局開始時選，跟著存檔走。舊存檔沒有這一項，當作「尋常」
export const DIFF = {
  easy: { n: '平靜', d: '每夜兩張畫皮，行動和燈油都比較多。適合第一次玩，或想好好看故事。', ap: 10, night: 230, oil: 3, salt: 3, coins: 400, lock: 2, talisman: 2, fakes: [2, 2], sly: [.2, .3, .4], take: .18, tell: .8 },
  normal: { n: '尋常', d: '每夜兩到三張畫皮，資源剛好夠用。', ap: 8, night: 165, oil: 2, salt: 2, coins: 300, lock: 1, talisman: 1, fakes: [2, 3], sly: [.5, .6, .7], take: .3, tell: .7 },
  hard: { n: '兇險', d: '每夜三張畫皮，資源很少，沒有硃砂符。秦嬸也數不清剩了幾碗飯。', ap: 6, night: 120, oil: 1, salt: 1, coins: 200, lock: 1, talisman: 0, fakes: [3, 3], sly: [.7, .8, .9], take: .45, tell: .55, vague: true }
};
export const rule = G => DIFF[G?.diff] || DIFF.normal;
