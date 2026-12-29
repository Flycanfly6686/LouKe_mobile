// 過路客：每晚湊滿叩門的人數，只住一晚，隔天傍晚就走。姓名、籍貫、年歲、來意、長相、衣服顏色都是隨機的
// 三個模型（pm 男、pf 婦人、py 年輕女子）共用；定義跟著存檔走（G.pass）
import D from './passer_data.js';
import DATA from './data.js';
import DAY from './day_data.js';
import { ACTORS } from './actor.js';
import { DO } from './crowd.js';

const rnd = Math.random, one = a => a[rnd() * a.length | 0], P = DATA.people, MODEL = { passer_m: 'pm', passer_f: 'pf', passer_fy: 'py' };
// 衣服的色調：素、褐、靛、青、紫
const TINT = [[.84, .95, 1.06], [1.16, .90, .66], [.62, .90, 1.22], [.72, 1.04, .80], [1.02, .80, .96]];
// 閒聊的話跟著來意走（原作只有一句，這裡補上）。[白天聊的, 跟蹤時看到的, 行李]
const WHY = {
  投親: [['我舅舅在南邊開磨坊，信上說讓我過去。……信是半年前寫的了。', '不知道他還認不認得我。我離開那年，才這麼高。'], '{n}坐在門檻上，把一封舊信翻來覆去看了好幾遍，又收回懷裡。', '兩件換洗衣裳，一封折得快斷掉的家書，還有半塊乾糧。'],
  趕考: [['書全讓雨泡了。我背得出來，沒關係……背得出來的。', '今年還考不考，誰也說不準。可是不走，就什麼都沒有了。'], '{n}躲在樓梯底下，閉著眼睛默背文章，背到一半卡住了，懊惱地敲自己的頭。', '一方舊硯，幾本泡爛的書，和一支捨不得用的新筆。'],
  送信: [['信是替人送的，封著口，我也不曉得寫了什麼。', '收信的人住太原。我聽說，太原那條街已經燒沒了。'], '{n}把懷裡的信拿出來，用袖子擦乾封口的雨水，又小心收好。', '一個油紙包，裡面是一封沒拆過的信。'],
  販布: [['布最怕潮。這趟，怕是要賠到底了。', '掌櫃的要不要扯兩尺？便宜算你。……也是，這年頭誰還做新衣裳。'], '{n}把幾塊布攤在火邊烤，翻一面，嘆一口氣。', '幾塊受潮的粗布，一把尺，一本密密麻麻的小帳。'],
  奔喪: [['我娘走了。等我到家，大概連頭七都過了。', '人死了要入土。我得趕回去，親手替她蓋上。'], '{n}對著北邊跪下，磕了三個頭，額頭上全是泥。', '一套白麻衣，疊得整整齊齊，還有一小包紙錢。'],
  逃荒: [['村子裡能吃的都吃完了。能走的，也都走了。', '你這兒的粥真稠。我好久沒看見粥裡有米了。'], '{n}把分到的半塊餅掰開，吃一半，另一半用布包好，塞進懷裡。', '一個破碗，一把乾掉的樹皮，還有半塊沒捨得吃的餅。'],
  做工: [['聽說渡口缺人扛貨，一天給三十文，還管一頓飯。', '有力氣就餓不死。我爹是這麼說的。'], '{n}看見柴堆歪了，捲起袖子就去堆好，也沒跟誰說。', '一副磨破的墊肩，一捆麻繩，幾文零錢。'],
  尋夫: [['他說打完仗就回來。仗沒打完，我等不下去了。', '他左邊眉毛上有道疤。掌櫃的，你見過嗎？'], '{n}攔住每一個人，比劃著眉毛上的疤，問見過沒有。每個人都搖頭。', '一雙新做的男鞋，鞋底納得很密，沒有穿過。'],
  尋子: [['他才十二歲，被兵帶走的。說是去挑水，就沒有再回來。', '有人說在渡口看過他。有人說，不是他。'], '{n}站在後院門口，每聽見小孩的聲音，就抬起頭看一眼。', '一件小小的棉襖，袖口補了又補。'],
  賣繡品: [['這是我自己繡的。鴛鴦，你看，眼睛是用米粒大的珠子釘的。', '一條帕子換兩個餅。路上，我已經吃掉一床被面了。'], '{n}湊在火光旁邊繡花，繡錯了一針，拆掉，又重新來過。', '一疊繡帕，幾束絲線，一只磨得發亮的頂針。']
};
const FAKE = ['我只住一晚。一晚就夠了。', '這裡的人……都睡得很熟嗎？', '你們一共有幾個人？我數了三遍，每次都不一樣。'];

function register(d) {
  const w = WHY[d.why], f = t => t.replace(/\{n\}/g, d.name); P[d.id] = { name: d.name, fullName: d.doc.name, kind: 'guest', pass: 1, knock: d.knock, doc: d.doc, questions: d.q, refusedReal: D.refusedReal, refusedFake: D.refusedFake, admittedFake: D.dream.replace(/\{n\}/g, d.name), hands: d.src === 'pm' ? 'passer_m' : 'generic_a', blind: false };
  DAY.people[d.id] = { kind: 'guest', prefs: ['hall', 'kitchen', 'hall'], room: 'kitchen', chat: d.chat, fakeChat: FAKE, opinions: {}, follow: f(w[1]), belongings: w[2] }; ACTORS[d.id] = { ...ACTORS[d.src], src: d.src, tint: TINT[d.tint], h: d.h }; DO[d.id] = d.src === 'pm' ? { stand: ['cold', 'look2', 'tip', 'idle'], fire: ['cold', 'idle'], seat: ['sit'], pref: ['fire', 'stand', 'seat'] } : { stand: ['cold', 'look2', 'idle'], fire: ['cold', 'idle'], seat: ['sit'], pref: ['fire', 'seat', 'stand'] };
}
export const isPass = p => !!P[p.id]?.pass;
export function clear() { for (const k of Object.keys(P)) if (P[k].pass) { delete P[k]; delete DAY.people[k]; delete ACTORS[k]; delete DO[k]; } }
export function load(G) { clear(); G.pass ||= { seq: 0, defs: {} }; for (const d of Object.values(G.pass.defs)) register(d); }

let last = ''; function make(G, person) {
  const s = G.pass.seq++, sex = rnd() < .5 ? 'm' : 'f'; let look = one(D.looks[sex]); if (look.art === last && sex === 'f') look = D.looks.f.find(l => l.art !== last); last = look.art; const [from, seal] = one(D.from), [face, faceBad] = one(look.faces), purpose = one(D.purposes[sex]), why = purpose.split('　')[0], fill = t => t.replace(/\{f\}/g, from.replace('　', '')).replace(/\{p\}/g, why), id = 'pass' + (s + 1), src = MODEL[look.art], used = Object.values(G.pass.defs).slice(-3).filter(d => d.src === src).map(d => d.tint), free = TINT.map((_, i) => i).filter(i => !used.includes(i)), n = G.day;
  const d = { id, src, why, name: D.tag + D.seq[s % D.seq.length], knock: one(D.knock[sex]), tint: one(free), h: +(.965 + rnd() * .07).toFixed(3), doc: { name: one(D.surnames) + one(D.given[sex]), from, age: one(look.ages), face, faceBad, purpose, date: one(D.dates), dateBad: DAY.dates[Math.min(DAY.dates.length - 1, n + 2)], seal }, q: D.questions.map(q => ({ q: q.q, real: fill(one(q.real)), fake: one(q.fake) })), chat: [D.shy, ...WHY[why][0]] };
  G.pass.defs[id] = d; register(d); G.ppl[id] = person(id); return { id };
}
// 今晚還要來幾位過客；have 是已經排定的人數。頭兩夜先讓玩家認識住客
export function tonight(G, have, person) { if (G.day < 2) return []; load(G); const n = Math.max(1, (G.diff === 'easy' ? 2 : 3) - have); return Array.from({ length: n }, () => make(G, person)); }
// 傍晚：昨晚住進來的走了。回傳旁白。已經現形、鎖著等縣衙的留下
export function leave(G) {
  const o = []; for (const p of Object.values(G.ppl)) { if (!isPass(p) || p.night > G.day || !['in', 'locked'].includes(p.st) || p.known) continue; const n = P[p.id].name, lk = p.st === 'locked'; o.push((lk ? p.fake ? D.leaveLocked : D.leaveLockedReal : p.fake ? D.leaveFake : D.leaveReal).replace(/\{n\}/g, n)); if (lk) G.lock++; p.st = 'gone'; p.endDay = G.day; }
  const pg = []; for (let i = 0; i < o.length; i += 2) pg.push(o.slice(i, i + 2).join('\n\n')); return pg;
}
