// 難度：每一局開始時選，跟著存檔走。舊存檔沒有這一項，當作「尋常」
// rate 每個叩門的人是畫皮的機率；sly 三端破綻都不露的機率；take 每張畫皮每夜動手換人的機率；tax 稅的倍數；food 每人每天的伙食錢
export const DIFF = {
  easy: { n: '平靜', d: '畫皮比較少，行動和燈油都比較多，稅也輕。適合第一次玩，或想好好看故事。', ap: 10, night: 230, oil: 3, salt: 3, coins: 400, lock: 2, talisman: 2, rate: .32, sly: .15, take: .08, tax: .5, food: 6, tell: .8 },
  normal: { n: '尋常', d: '叩門的人大約四成是畫皮，資源剛好夠用。', ap: 8, night: 165, oil: 2, salt: 2, coins: 300, lock: 1, talisman: 1, rate: .4, sly: .28, take: .13, tax: .7, food: 7, tell: .7 },
  hard: { n: '兇險', d: '叩門的人有一半是畫皮，資源很少，沒有硃砂符，稅更重。秦嬸也數不清剩了幾碗飯。', ap: 6, night: 120, oil: 1, salt: 1, coins: 200, lock: 1, talisman: 0, rate: .5, sly: .42, take: .19, tax: .8, food: 7, tell: .55, vague: true }
};
export const rule = G => DIFF[G?.diff] || DIFF.normal;
export const NIGHTS = 12, NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
