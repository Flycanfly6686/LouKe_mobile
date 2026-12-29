// 十二夜的主線：誰哪一夜來、離開的人會不會回來、收稅、密函預告、召集指認、門主、團圓飯、攻城夜。台詞在 story_data.js
// 夜的編號：G.day 是「已經過了幾個早上」，所以第一夜是 0、第十二夜是 11；白天時 G.day 是第幾天
import T from './story_data.js';
import D from './data.js';
import { makeFake, isIn, here, fakesIn, note } from './day.js';
import { UPY, STATIONS } from './world.js';
import { SLEEP } from './rooms.js';
import { rule, NIGHTS, NUM } from './rules.js';
import { tip } from './tips.js';
import SND from './sound.js';

const rnd = Math.random, one = a => a[rnd() * a.length | 0], LAST = NIGHTS - 1;
const PLAN = [3, 3, 2, 2, 2, 1, 1, 1, 0, 0, 0, 0];
const FROM = { han: 2 }, TILL = { mother: 2, zhou: 3, liu: 6 };   // 路引上的日期：韓捕快初十才簽發；其他三位太晚來，假日期就不假了
const BADDATE = { mother: 3, zhou: 4, liu: 7, su: 8, chen: 10 };
// 密函可能藏的地方：[區塊, 東西的位置, 站的位置]；客房用床鋪的位置
const HIDE = { counter: ['hall', [3.45, 1.15, -3.9], [2.7, -3.9], '大堂的櫃台後面'], kitchen: ['kitchen', [-.78, 1.0, -2.68], [-.78, -1.72], '灶房的灶台後面'], corridor: ['up', [-4.95, .55, -13.4], [-4.3, -12.9], '二樓走廊盡頭'], yard: ['yard', [-2.45, .3, -3.75], [-1.95, -3.3], '後院的樹下'], woodshed: ['woodshed', [-1.45, .5, .85], [-.75, .7], '柴房的柴堆後面'], room1: ['room1', null, null, '天字房的床底下'], room2: ['room2', null, null, '地字房的床底下'], room3: ['room3', null, null, '雅間的鋪蓋底下'] };
const ROOM = { room1: '天字房', room2: '地字房', room3: '雅間', kitchen: '灶房的通鋪' };
// 站在大堂前半，圍成半圈；最多九個人
const RING = [[-.45, .15, .1], [.5, .1, -.1], [-1.4, .5, .45], [1.4, .45, -.5], [-2.3, 1.15, .85], [2.35, 1.2, -.9], [0, -1.0, 0], [-1.0, -.75, .15], [1.0, -.85, -.2]];
const PAIR = { ze: ['hall', 'rub', 'idle'], dq2: ['kitchen', 'pain', 'point'], hs2: ['hall', 'cross', 'idle'], ss2: ['up', 'cry', 'idle'], ch2: ['hall', 'fear2', 'idle'], ly2: ['hall', 'idle', 'idle'] };

export function makeStory(E, quest) {
  const { X } = E, { $, st, say, acts, view, SFX, fade, sleep, P, panel, narrate, esc } = X, nm = p => P[p.id].name, g = () => E.G, ppl = id => g().ppl[id], guest = p => P[p.id].kind === 'guest' && !P[p.id].pass, mute = p => p.id === 'yagu', fillP = (t, x = {}) => { const o = g().plot; return t.replace(/\{r\}/g, ROOM[o?.room] || '').replace(/\{n\}/g, x.n ?? '').replace(/\{b\}/g, x.b ?? ''); };
  const sub = (t, m) => t.replace(/\{(\w+)\}/g, (a, k) => m[k] ?? a), list = l => l.map(nm).join('、');

  // ---------- 新的一局 ----------
  function order(ids) {
    const o = PLAN.map(() => []), left = ids.filter(id => !(id in FROM) && !(id in TILL)), put = (id, a, b) => { const l = []; for (let i = a; i <= b; i++) if (o[i].length < PLAN[i]) l.push(i); o[one(l)].push(id); };
    const first = one(['zhou', 'su']); o[0].push(first); for (const [id, b] of Object.entries(TILL)) if (id !== first) put(id, 0, b); for (const [id, a] of Object.entries(FROM)) put(id, a, 7); for (const id of left) if (id !== first) put(id, 0, 7); return o.map(E.shuffle);
  }
  function setup(G) { // 補上主線要用的欄位；三夜版的舊存檔也從這裡接下去
    while (G.order.length < NIGHTS) G.order.push([]); G.mclue ||= []; G.mem ||= 0; G.wrong ||= 0; G.paidTax ||= 0;
    if (!G.big) { const a = 4 + (rnd() * 3 | 0); G.big = { relief: a, inspect: a + 1 + (rnd() * 2 | 0), famine: 8 + (rnd() * 2 | 0) }; }
    if (G.master === undefined) { const l = G.order.slice(Math.max(1, G.day), 6).flat().filter(id => G.ppl[id].st === 'out'), f = fakesIn(G).filter(guest); G.master = (l.length ? one(l) : f.length ? one(f).id : null); }
    return G;
  }

  // ---------- 今夜誰來叩門 ----------
  function tonight(G) {
    const n = G.day, back = Object.values(G.ppl).filter(p => p.back <= n && ['refused', 'expelled', 'left'].includes(p.st)), come = back.slice(0, Math.max(0, 4 - G.order[n].length)); for (const p of back) if (!come.includes(p)) p.back = n + 1 < LAST ? n + 1 : null;
    const l = [...G.order[n].map(id => ({ id })), ...come.map(p => ({ id: p.id, ret: p.how || 'left', fake: p.backFake }))];
    if (n === LAST - 1) { const d = Object.values(G.ppl).filter(p => guest(p) && !l.some(o => o.id === p.id) && (p.st === 'dead' || p.died)); if (d.length) { const p = one(d); if (p.fake === false) p.was = p.st === 'dead' ? '死了' : '死在門外'; l.push({ id: p.id, ret: 'ghost', fake: true }); } }
    if (n < LAST) l.push(...E.pass.tonight(G, l.length, E.person)); return E.shuffle(l);
  }
  // 今夜哪些人是畫皮、露哪一端破綻
  function roll(G, l) {
    const n = G.day, R = rule(G), out = []; for (const o of l) { const f = o.ret ? !!o.fake : o.id === G.master || rnd() < R.rate * (P[o.id].pass ? 1.1 : 1); if (f) out.push(o.id); } if (!n && !out.length) out.push(one(l).id);
    const k = E.shuffle(['eye', 'hand', 'doc']); return id => { if (!out.includes(id)) return undefined; if (rnd() < (id === G.master ? .7 : R.sly)) return null; let i = k.findIndex(t => !(t === 'eye' && P[id].blind) && !(t === 'doc' && G.tells.doc.id === 'date' && n >= (BADDATE[id] ?? 99))); return i < 0 ? null : k.splice(i, 1)[0]; };
  }
  const knock = p => p.ret === 'ghost' ? (mute(p) ? T.mute.ghostSpeak + '\n' : '') + one(T.masterKnock.lines) : p.ret && T.returns.special[p.id] && p.how === 'left' ? E.cond(T.returns.special[p.id].replace(/^叩、叩。\n/, '')) : p.ret ? one(T.returns.knock[p.ret === 'refused' ? 'refused' : 'left']).replace(/\{n\}/g, nm(p)) : P[p.id].knock;
  const askBack = p => p.ret && p.ret !== 'ghost' ? { q: T.returns.askLabel, a: () => one(T.returns[p.fake ? 'fake' : 'real'][p.ret]).replace(/\{n\}/g, nm(p)) } : null;
  // 離開客棧：決定會不會回來、回來的是不是本人。同一個人最多回來一次
  function leave(p, how) {
    const G = g(), R = T.returns; if (!guest(p) || p.id !== G.master && p.returned) return; p.how = how; const at = G.day + R.delay[0] + (rnd() * (R.delay[1] - R.delay[0] + 1) | 0); if (at >= LAST - (p.id === G.master ? 0 : 1)) return; const r = rnd(), go = f => { p.back = at; p.backFake = f; };
    if (p.fake) { if (p.known) return; if (p.id === G.master || r < (how === 'refused' ? R.refusedFakeBack : .5)) go(true); return; }
    if (how === 'refused') { if (r < R.refusedDie) p.died = 1; else go(r < R.refusedDie + R.refusedFake); } else if (r > R.leftNone) go(rnd() < R.leftFake * 2);
  }

  // ---------- 三更 ----------
  const take = G => G.mug === G.day ? 0 : rule(G).take * (G.exposed ? .5 : 1) * (G.bold >= G.day ? 1.7 : 1);
  function tonightPlot(G) { // 今晚是預告的那一夜：回傳 { f 兇手, v 要換掉的人 }
    const o = G.plot; if (G.mug === G.day) return null; if (!o || o.kill !== G.day) return null; const f = G.ppl[o.c], l = here(G).filter(p => guest(p) && !p.fake && E.roomOf(p.id) === o.room); if (!isIn(f) || !l.length) return null; return { f, v: o.v && isIn(G.ppl[o.v]) ? G.ppl[o.v] : (o.v = one(l).id, G.ppl[o.v]) };
  }
  // 沒有出去巡樓時，預告的事照樣發生。回傳要多說的話
  function settle(G) { const t = tonightPlot(G); if (!t) return null; if (rnd() < T.plot.replaceChance) return { took: t.v, by: t.f }; t.v.st = 'dead'; t.v.endDay = G.day + 1; t.v.killed = 1; return { dead: t.v }; }
  function afterNight(G, r) { // r：{ took, dead, saved, out }。清晨旁白要加的幾句
    const o = G.plot, pg = []; if (!o || o.kill !== G.day) return pg; if (G.mug === G.day && isIn(G.ppl[o.c])) { o.kill++; return o.found ? [fillP(T.plot.foiledMugwort)] : []; } const c = G.ppl[o.c]; if (r?.dead) pg.push(T.plot.murderMorning.replace('{v}', nm(r.dead))); else if (o.found && c.st === 'locked') pg.push(fillP(T.plot.foiledLocked)); else if (o.found && c.st !== 'in') pg.push(fillP(T.plot.off)); else if (r?.took) pg.push(o.found ? fillP(T.plot.replacedFound) : T.plot.replacedVague); if (!o.found && !r?.dead && c.st === 'in') pg.push(T.plot.notFound); G.plot = null; return pg;
  }

  // ---------- 清晨 ----------
  function dawn(G) { // 回傳旁白；會動到錢、好感。付不出稅時設 G.over
    const pg = [], n = G.day; for (const p of G.g || []) if (p.st === 'refused') leave(p, 'refused');
    if (G.mem < T.past.length && n >= 3 && rnd() < .6) pg.push(remember());
    return pg;
  }
  const remember = () => { const G = g(); return G.mem < T.past.length ? `${T.pastTitle}\n\n${T.past[G.mem++]}` : ''; };
  const outside = p => P[p.id].pass || p.died || p.fake && !p.back ? null : one(T.returns.neutral).replace(/\{n\}/g, nm(p));   // 還會回來的人，不能先說死了
  function bills(G) { // 伙食、稅
    const pg = [], R = rule(G), n = G.day, k = here(G).length + 1, c0 = Math.round(k * R.food * (n >= G.big.famine ? 2 : 1)), rc = Math.min(G.rice || 0, c0), c = c0 - rc; G.rice = (G.rice || 0) - rc; if (n === G.big.famine) pg.push(T.famine); if (G.coins >= c) { G.coins -= c; pg.push(`伙食：樓裡連你 ${k} 個人，花了 ${c} 文${rc ? `（余老篙的米抵了 ${rc} 文）` : ''}${n > G.big.famine ? '（糧價翻了一倍）' : ''}。\n你手上還有 ${G.coins} 文。`); } else { G.coins = 0; for (const p of here(G)) p.aff = E.clampA(p.aff - 1); pg.push('錢不夠買米。今天每個人只分到一碗稀湯。\n大家看你的眼神，有點不一樣了。'); }
    const t = tax(G, n); if (t && G.paidTax < n) { if (G.coins < t) { G.over = 'seized'; pg.push(`縣衙的差役來收稅了：${t} 文。\n你把抽屜倒過來，只數出 ${G.coins} 文。`); return pg; } G.paidTax = n; G.coins -= t; pg.push(`縣衙的差役來收稅，拿走了 ${t} 文。\n你手上還有 ${G.coins} 文。`); } const w = tax(G, n + 1); if (w) pg.push(T.taxWarn.text.replace('{c}', w) + (G.coins < w ? '\n' + T.taxWarn.short.replace('{h}', G.coins).replace('{d}', w - G.coins) : '')); return pg;
  }
  const tax = (G, n) => T.taxBy[n] ? Math.round(T.taxBy[n] * rule(G).tax / 10) * 10 : 0, nextTax = G => [3, 6, 9].find(n => n > G.day);
  function rumor(G) { // 殺人預告：先只知道樓裡藏了一封密函
    const n = G.day; if (G.plot || n < 3 || n > 9 || rnd() > T.plot.chance) return []; const fk = fakesIn(G).filter(p => guest(p) && !p.known), c = fk.length && one(fk), rooms = c ? [...new Set(here(G).filter(p => guest(p) && !p.fake).map(p => E.roomOf(p.id)))] : []; if (!rooms.length) return [];
    const cand = E.shuffle(Object.keys(HIDE)).slice(0, rnd() < .3 ? 4 : 3); G.plot = { c: c.id, room: one(rooms), kill: n + 1, found: false, at: one(cand), cand, seen: [] }; setTimeout(() => tip('letter'), 100); return [one(T.plot.rumor), `可能藏著密函的地方：\n${cand.map(k => HIDE[k][3]).join('、')}。\n只有一個地方是真的。`];
  }

  // ---------- 白天開始前要先處理的事 ----------
  const talk = async (l, v = {}) => { for (const [w, t] of l) { const s = E.cond(sub(t, v)); if (!w) await say('', s, true); else if (ppl(w)) await E.speak(ppl(w), s); else await say(w, s, true); } };
  const ok = id => ppl(id)?.st === 'in' && !ppl(id).fake && !ppl(id).known;
  async function morning() {
    const G = g(); if (G.mornd === G.day) return; G.mornd = G.day; if (G.day === 10) await E.errand.lastBoat(); if (G.big.relief === G.day) await relief(); if (G.big.inspect === G.day) await inspect(); const e = T.events.find(e => !G.done.includes(e.id) && e.night <= G.day + 1 && G.done.includes(e.need) && e.who.every(ok)); if (e) await event(e); X.hideDialog();
  }
  async function relief() {
    const G = g(), R = T.relief, real = rnd() < .5; SND.one('gate', null, 0, 0, .5); await say('公文', R.intro, true); await panel(R.doc.replace('{date}', D.era + E.dates[G.day]).replace('{seal}', `<div class="seal ${real ? '' : 'bad'}">霜渡<br>縣印</div>`) + '<button class="ok" data-x>收起</button>', 'paper'); if (G.flags?.sealCopy) await say('', real ? T.sealCopy.docOk : T.sealCopy.docBad, true);
    const b = await E.ask1('', R.ask, [{ t: R.believe, v: 1 }, { t: R.doubt, v: 0 }]); if (b && real) { for (const p of here(G)) p.aff = E.clampA(p.aff + 1); await say('', R.trueBelieve.replace('（心神回復）', '（樓裡每個人的好感上升了）'), true); } else if (b) { G.bold = G.day + 1; await say('', R.fakeBelieve, true); await say('', R.fakeAfter, true); } else await say('', real ? R.trueDoubt : R.fakeDoubt, true);
  }
  async function inspect() {
    const G = g(), R = T.inspect; await say('官差', R.intro, true); const l = Object.values(G.ppl).filter(p => p.st === 'locked'); if (!l.length) return say('', G.wrong ? '官差在樓裡轉了一圈，在一間空房的門口停了很久。\n「這間房裡，死過人吧？」他在帳本上記了一筆，沒有再問。' : R.clean, true);
    for (const p of l.slice(0, 2)) { const b = await E.ask1('官差', sub(R.locked, { n: nm(p) }), [{ t: R.explain, v: 0 }, { t: R.bribe, off: G.coins < 30, v: 1 }]); if (b) { G.coins -= 30; await say('', R.bribed, true); } else if (p.fake) { note(p, '官差湊近看過，說「關好，別放出來」'); await say('', sub(R.explainFake, { n: nm(p) }), true); } else { G.coins = Math.max(0, G.coins - 40); await say('', R.explainReal, true); } E.hud(); }
  }
  // 兩個人的事：原作的白天事件
  async function event(e) {
    const G = g(), [a, b] = e.who, [at, ma, mb] = PAIR[e.id], pos = at === 'up' ? [[4.0, -6.6], [4.75, -7.3]] : at === 'kitchen' ? [[-1.45, .3], [-.65, .75]] : [[-.62, -3.2], [.28, -3.3]], face = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]), cam = at === 'up' ? [[4.95, UPY + 1.65, -4.9], [4.35, UPY + 1.1, -7.0], 46, [4.9, UPY + 1.55, -5.2]] : at === 'kitchen' ? [[.7, 1.55, 2.3], [-1.05, 1.1, .5], 44, [.4, 1.5, 2.0]] : [[.75, 1.6, -.6], [-.15, 1.15, -3.25], 42, [.5, 1.5, -1.0]];
    await quest.show({ at, cast: [[a, ...pos[0], face(pos[0], pos[1]) - .25, ma], [b, ...pos[1], face(pos[1], pos[0]) + .25, mb]], cam }); await talk(e.lines); const l = e.choices, c = await E.ask1('', '你要怎麼做？', l.map(c => ({ t: c.label + (c.coins ? `（${-c.coins} 文）` : ''), off: G.coins < -(c.coins || 0), v: c }))); acts([]);
    G.done.push(e.id); if (c.flag) (G.flags ||= {})[c.flag] = 1; if (c.coins) G.coins += c.coins; for (const [k, d] of Object.entries(c.aff || {})) if (ppl(k)?.st === 'in') E.aff(ppl(k), d); if (c.item?.talisman) G.talisman += c.item.talisman; await talk(c.lines); await quest.hide(); for (const id of c.leave || []) if (isIn(ppl(id))) quest.leave(id); if (c.lock && isIn(ppl(c.lock))) shut(ppl(c.lock)); E.hud();
  }

  // ---------- 密函 ----------
  const cands = () => { const o = g().plot; return o && !o.found && isIn(ppl(o.c)) ? o.cand.filter(k => !o.seen.includes(k)) : []; };
  function spots() {
    const o = [], G = g(), W = E.W; for (const k of cands()) { let [z, pos, at] = HIDE[k]; const up = z === 'up', r = up ? null : E.zn(z); if (up ? E.whereN() !== 'up' : z === 'hall' ? E.whereN() !== 'hall' : E.whereN() !== z) continue; if (!pos) { const s = SLEEP[z][0]; pos = [s.x, s.y + .1, s.z]; at = [s.x, s.z]; }
      const w = r ? r.w(pos[0], pos[2]) : { x: pos[0], z: pos[2] }, a0 = r ? r.w(at[0], at[1]) : { x: at[0], z: at[1] }, y = r?.y || (up ? UPY : 0), nv = r ? r.nav : up ? E.navs.up : E.navs.dn, a = HIDE[k][1] ? a0 : nv.push(a0, .3); o.push({ id: 'letter', n: HIDE[k][3], v: '找密函', pos: E.V3(w.x, pos[1] + y, w.z), r: .55, at: a, lv: y ? 'up' : 'dn', act: () => search(k, w, pos[1] + y) }); }
    if (E.whereN() === 'hall' && G.asm !== G.day && G.day >= 2) o.push({ id: 'bell', n: '櫃台', v: '召集大家', pos: E.V3(3.45, 1.12, -4.9), r: .42, at: { x: 2.72, z: -4.9 }, lv: 'dn', act: () => bell() }); return o;
  }
  async function search(k, w, y) {
    E.begin(); const G = g(), o = G.plot, F = E.F, q = { pos: E.V3(w.x, y, w.z), n: '' }, s = HIDE[k][3]; const dx = F.x - w.x, dz = F.z - w.z, L = Math.hypot(dx, dz) || 1; view([w.x + dx / L * 1.0, y + .75, w.z + dz / L * 1.0], [w.x, y, w.z], 44, { k: 2.6, par: .4 });
    if (!await E.ask1('', `要在${s}仔細找一遍嗎？`, [{ t: '找找看（1 行動）', v: 1 }, { t: '算了', e: 1, v: 0 }])) return E.end1(q); E.spend(); SND.one('cloth'); if (k === o.at) { o.found = true; SFX.sting(); SND.one('paper'); await say('', T.plot.searchHit.replace('{s}', s), true); await say('密函', fillP(one(T.plot.notice)).replace(/明晚/g, o.kill === G.day ? '今晚' : '明晚'), true); await say('', `（三更時，去${ROOM[o.room]}守著，就能撞見牠。\n要是能在那之前找出是誰，更好。）`, true); } else { o.seen.push(k); await say('', one(T.plot.searchMiss).replace(/\{s\}/g, s), true); } E.hud(); return E.end1(q);
  }
  // 行兇證據：找到密函後，查到兇手身上時會多一條。kind：search follow observe ask
  function evid(p, kind, by) { const o = g().plot; if (!o?.found || o.c !== p.id || o[kind] || rnd() > .8) return null; o[kind] = 1; const t = fillP(kind === 'search' ? one(T.plot.evidenceSearch) : T.plot[{ follow: 'evidenceFollow', observe: 'evidenceObserve', ask: 'evidenceAsk' }[kind]], { n: nm(p), b: nm(p) }); note(p, (kind === 'ask' ? `${nm(by)}說：` : '行兇的證據：') + t.replace(/\n/g, '')); return t; }

  // ---------- 召集大家 ----------
  const closeup = (c, d = 1.45) => { if (c) view([c[1] + Math.sin(c[3]) * d, 1.62, c[2] + Math.cos(c[3]) * d], [c[1], 1.36, c[2]], 38, { k: 3, par: .4, sway: .4 }); }, WIDE = [[0, 1.95, 3.25], [0, 1.1, -.2], 52, [0, 1.8, 2.95]];
  const ring = (l, mv = 'idle') => l.slice(0, RING.length).map((p, i) => [p.id, ...RING[i], mv]);
  async function bell() {
    const G = g(); E.begin(); const l = E.shuffle(here(G).filter(p => !p.known)).slice(0, 7); if (l.length < 3) { await say('', '樓裡剩沒幾個人了，不用召集。', true); return E.end1({ pos: E.V3(3.45, 1, -4.9), n: '' }); }
    if (!await E.ask1('', '敲櫃台，把大家叫到大堂來，當面把話說開？\n他們說的不一定都是真的。', [{ t: '召集（1 行動）', c: 'yes', v: 1 }, { t: '算了', e: 1, v: 0 }])) return E.end1({ pos: E.V3(3.45, 1, -4.9), n: '' }); E.spend(); G.asm = G.day; acts([]); SND.one('bell', null, 0, 0, .5); await assembly(l); return E.end1({ pos: E.V3(3.45, 1, -4.9), n: '' });
  }
  async function assembly(l) {
    const G = g(), A = T.assembly, cast = ring(l), at = p => cast.find(c => c[0] === p.id), wide = () => view(...WIDE.slice(0, 3), { k: 2, par: .6 }), staff = p => P[p.id].kind === 'staff', b1 = (t, m) => t.replace(/\{(\w)\}/g, (a, k) => m[k] ? nm(m[k]) : a), votes = new Map(), spoke = new Set(), def = new Set(), who = new Map(), cul = G.plot?.found && ppl(G.plot.c); let jail = null;
    await quest.show({ at: 'hall', cast, cam: WIDE }); await say('掌櫃', A.open.split('\n').slice(1).join('\n').replace(/[「」]/g, ''), true); const tell = async (p, t) => { closeup(at(p)); if (mute(p) && !p.fake) await say('', t, true); else await say(nm(p), t, true); };
    for (const a of E.shuffle(l).slice(0, rnd() < .5 ? 2 : 3)) {
      if (spoke.has(a)) continue; const o = l.filter(p => p !== a); let b, t; if (a.fake) { const r = o.filter(p => !p.fake); if (!r.length) continue; b = one(r); t = b1(one(A.accuseFake), { b }); if (rnd() < .4) { t += '\n' + b1(one(A.fakeTell.filter(x => !/眨眼/.test(x))), { a }); note(a, '召集時指著別人，說話的樣子很不自然'); } }
      else { const pool = o.filter(p => !staff(a) || !staff(p)), fk = pool.filter(p => p.fake), gr = (T.grudges[a.id] || []).map(ppl).filter(p => pool.includes(p)); b = cul && pool.includes(cul) && rnd() < .7 ? cul : fk.length && rnd() < .55 ? one(fk) : gr.length && rnd() < .6 ? one(gr) : pool.length && rnd() < .5 ? one(pool) : null; if (!b) continue; if (gr.includes(b) && !b.fake) t = b1(one(A.grudge), { b }); else { const no = x => (a.id === 'ye' ? !/看見|看人|碰鹹菜/.test(x) : true) && (b.id === 'yagu' || a.id === 'yagu' ? !/說話/.test(x) : true); t = b1(one(A.accuseReal.filter(no)).replace('{r}', one(A.reasons.filter(no))), { b }); } if (mute(a)) t = b1(T.mute.accuse, { a, b }); note(b, `召集時，${nm(a)}指認了${mute(a) ? '她' : '這個人'}`.replace('她', '這個人')); }
      spoke.add(a); votes.set(b, (votes.get(b) || 0) + 1); who.set(b, [...(who.get(b) || []), a]); await tell(a, t);
      if (def.size < 2 && !def.has(b)) { const c = l.filter(p => !spoke.has(p) && p !== b), d = staff(b) && c.find(p => !p.fake && staff(p) && rnd() < .7) || b.fake && c.find(p => p.fake && rnd() < .4) || c.find(p => !p.fake && !(T.grudges[p.id] || []).includes(b.id) && rnd() < .22); if (d) { spoke.add(d); def.add(b); await tell(d, b1(one((mute(d) ? A.defendMute : staff(b) && staff(d) ? A.defendStaff : A.defendIn).filter(x => d.id !== 'ye' || !/眼皮/.test(x))), { a, b, d })); } }
    }
    wide(); if (!votes.size) await say('', A.nobody, true); else {
      const top = E.shuffle([...votes]).sort((a, b) => b[1] - a[1]), b = top[0][0]; if (top.length > 1 && top[1][1] === top[0][1]) await say('', A.tie.replace('{list}', top.map(t => nm(t[0])).join('、')), true); else await say('', b1(A.verdict, { b }), true);
      const cand = [...votes.keys()], k = await E.ask1('', '要怎麼處理？', [...cand.map(p => ({ t: `把${nm(p)}關進柴房（銅鎖 ${G.lock}）`, off: !G.lock, c: 'no', v: ['lock', p] })), { t: b1(A.choices.defend, { b }), v: ['def', b] }, { t: A.choices.dismiss, e: 1, v: ['no', b] }]), p = k[1]; acts([]);
      if (k[0] === 'lock') { G.lock--; closeup(at(p), 1.7); SND.one('lock', null, 0, 0, .6); if (!p.fake) p.aff = E.clampA(p.aff - 3); await say('', b1(A.lockText, { b: p }), true); jail = p; } else if (k[0] === 'def') { closeup(at(p)); E.aff(p, 2); for (const a of who.get(p) || []) if (!a.fake) a.aff = E.clampA(a.aff - 1); await say('', b1(A.defendText, { b: p }), true); } else await say('', b1(A.dismissText, { b: p }), true);
    }
    X.hideDialog(); await quest.hide(); if (jail) shut(jail); E.hud();
  }
  const shut = p => { quest.leave(p.id); p.st = 'locked'; p.loc = 'woodshed'; p.back = null; p.died = 0; };   // 關進柴房

  // ---------- 門主 ----------
  function clue() { // 多知道一件門主的事
    const G = g(), m = G.master && ppl(G.master), t = T.traits[G.master]; if (!m?.night || G.exposed) return ''; const C = T.master.clue, l = [['sex', C.sex.replace('{v}', t.sex)], ['age', C.age[t.age]], ['local', C.local[String(!!t.local)]], ['night', C.night.replace('{v}', NUM[(m.first || m.night) - 1])], ['room', C.room.replace('{v}', ROOM[E.roomOf(m.id)])]].filter(x => !G.mclue.some(c => c[0] === x[0])); if (!l.length) return ''; const c = one(l); G.mclue.push(c); tip('master'); return c[1];
  }
  // 畫皮現形或被釘死之後：可能是門主，不然就有機會問出線索
  async function unmask(p, dead) {
    const G = g(); if (!p.fake) return; if (p.id === G.master) return expose(p, dead); if (p.clued || !dead && rnd() < .35) return; p.clued = 1; const c = clue(); if (c) { await say('', T.master.dying.replace('牠的皮塌下去之前', dead ? '牠的皮塌下去之前' : '牠被符紙壓著').replace('{c}', c), true); await say('線索', T.master.clueIntro.replace('線索簿', '住客簿'), true); }
  }
  async function expose(p, dead) { const G = g(); if (G.exposed) return; G.exposed = 1; p.known = true; await say('', (dead ? T.master.killedEffect : T.master.exposedEffect).replace(/\{n\}/g, nm(p)), true); const t = remember(); X.hideDialog(); if (t) await narrate([t]); }
  const options = n => { const G = g(); return guest(n.p) && n.p.st === 'in' && G.master && !G.exposed && G.mclue.length >= 2 && G.accd !== G.day ? [{ t: T.master.accuseLabel, c: 'no', v: () => accuse(n) }] : []; };
  async function accuse(n) {
    const G = g(), p = n.p; if (!await E.ask1('', `你手上關於門主的線索：\n${G.mclue.map(c => c[1]).join('')}\n要當面指認${nm(p)}嗎？`, [{ t: `${nm(p)}就是門主`, c: 'no', v: 1 }, { t: '再想想', e: 1, v: 0 }])) return; E.spend(); G.accd = G.day; acts([]);
    if (p.id !== G.master) { await talk((mute(p) ? T.mute.accuseWrong : T.master.accuseWrong), { n: nm(p) }); E.aff(p, -3); return; }
    SFX.setDread(true); SFX.sting(); const L = T.master.accuseRight; await talk([L[0]], { n: nm(p) }); let fk = null; try { fk = await n.a.fake(); } catch (e) { console.error(e); } if (fk) { if (n.a.seated(n.a.move)) { n.a.play('idle', .5); await sleep(500); } n.freeze = true; E.look(n, 0, 1.25, .2); const d = fk.peel(E.pl.sc.sc, true); say('', sub(L[1][1], { n: nm(p) })); await sleep(2400); SFX.reveal(); X.jolt(.8); await d; n.freeze = false; await X.click(); } else await talk([L[1]], { n: nm(p) });
    await talk(L.slice(2, 4), { n: nm(p) }); await fade(1, .25); SFX.killFake(); await E.vanish(n, 'dead'); await sleep(500); await say('', L[4][1], true); await expose(p, true); SFX.setDread(false); X.hideDialog(); E.hud(); await fade(0, .8); return true;
  }

  // ---------- 團圓飯：第十一夜前的黃昏 ----------
  const supAt = l => { const seats = STATIONS.filter(s => s.k === 'seat'), o = []; l.forEach((p, i) => { const s = seats[i]; if (s) o.push([p.id, s.x, s.z, s.ry, 'sit']); else { const r = [[-.35, -3.3, -.1], [2.4, -2.9, .9], [-3.0, -3.3, .7], [2.55, -5.9, -.7], [-.4, -5.9, .2], [-3.0, .1, .7]][i - seats.length]; if (r) o.push([p.id, ...r, 'idle']); } }); return o; };
  const near = c => { if (!c) return; const s = c[4] === 'sit', a = c[3] + (c[1] > 0 ? -.5 : .5), h = s ? 1.18 : 1.5; view([c[1] + Math.sin(a) * 1.5, h + .22, c[2] + Math.cos(a) * 1.5], [c[1], h - .1, c[2]], 38, { k: 2.6, par: .5, sway: .5 }); };
  async function supper() {
    const G = g(), L = T.lastSupper, first = ['qin', 'afu', 'yagu'], l = (E.ready(), here(G)).filter(p => !p.known && L.lines[p.id]).sort((a, b) => first.includes(b.id) - first.includes(a.id)), cast = supAt(l), lov = G.lovers || []; await quest.show({ at: 'hall', cast, cam: [[.7, 2.15, 2.2], [-.5, .9, -4], 52, [.5, 1.95, 1.5]] }); SND.tune('town:vow:day'); await talk(isIn(ppl('qin')) ? L.open.qin : L.open.other);
    for (const p of l) { near(cast.find(c => c[0] === p.id)); if (!p.fake && p.aff < 0) { await say('', (p.id === 'ye' ? T.blindSupper : L.grudge).replace(/\{n\}/g, nm(p)), true); continue; } await E.speak(p, !p.fake && lov.includes(p.id) && L.lover[p.id] ? L.lover[p.id] : L.lines[p.id][p.fake ? 1 : 0]); }
    view([.7, 2.15, 2.2], [-.5, .9, -4], 52, { k: 1.4 }); for (const p of Object.values(G.ppl)) if (p.st === 'locked') await say('', L.locked.replace(/\{n\}/g, nm(p)).replace('{c}', isIn(ppl('qin')) ? '秦嬸' : '你'), true); for (const p of l) if (!p.fake && p.aff >= 0) p.aff = E.clampA(p.aff + 1); await say('', L.close[0], true); await say('', L.close[1].replace('（心神 +{s}）', ''), true); X.hideDialog(); await quest.hide(true);
  }

  // ---------- 第十二夜 ----------
  async function final() { // 回傳結局
    const G = g(), F = T.finalEve, S1 = l => l.sort((a, b) => b.aff - a.aff); if (fakesIn(G).length * 2 > here(G).length + 1) return 'massacre'; E.ready(); SND.where('hall', true); await narrate([T.notes[LAST], F.edictText]); await panel(F.edict + '<button class="ok" data-x>收起</button>', 'paper');
    const l = S1(here(G)), gone = Object.values(G.ppl).filter(p => p.night && ['dead', 'expelled', 'left', 'taken'].includes(p.st)), lock = Object.values(G.ppl).filter(p => p.st === 'locked'), cast = ring(l); await quest.show({ at: 'hall', cast, cam: WIDE }); SND.tune('town:gate:day'); await say('', F.rollIntro, true); await say('', l.length ? F.rollIn.replace('{l}', list(l)) : F.rollNone, true); if (lock.length) await say('', F.rollLocked.replace('{l}', list(lock)), true); if (gone.length) await say('', F.rollGone.replace('{l}', list(gone)), true);
    for (const p of l.slice(0, F.rollMax + 1)) { closeup(cast.find(c => c[0] === p.id)); if (p.fake && rnd() < .5) await say('', F.lastFake.replace(/\{n\}/g, nm(p)), true); else await E.speak(p, F.last[p.id]); } X.hideDialog(); await quest.hide(true);
    // 守門
    const lv = (G.lovers || []).map(ppl).find(p => isIn(p) && !p.fake), fr = lv || S1(here(G).filter(p => !p.fake && p.aff >= F.guardAff))[0], cam = [[1.15, 1.45, .1], [-.15, 1.15, 3.2], 46, [.85, 1.4, .5]]; await quest.show({ at: 'hall', cast: fr ? [[fr.id, -.75, 2.05, .35, 'idle']] : [], cam }); E.W.hand = null; E.W.setNight(true); E.W.hand = { p: E.V3(.7, 1.5, .9), t: E.V3(-.4, .9, 3), i: 26 }; SND.tune('town:patrol:day');
    await say('', fr ? (mute(fr) ? T.mute : F)[lv ? 'guardLover' : 'guardFriend'].replace(/\{n\}/g, nm(fr)) : F.guardAlone, true); await say('', F.drums, true); view([0, 1.5, 1.5], [0, 1.4, 3.5], 42, { k: 1.4 }); if (G.truth?.layer >= 4) { X.hideDialog(); await quest.hide(true); E.W.setNight(false); return E.truth.final(); } await sleep(900); SFX.knock(); await say('', F.knock, true);
    const all = Object.values(G.ppl), dead = all.filter(p => p.night && (p.st === 'dead' || p.died)), ref = all.filter(p => p.st === 'refused'), w = dead.length ? one(dead) : ref.length ? one(ref) : null; await say('', w ? F.voiceKnown.replace(/\{n\}/g, nm(w)).replace('{why}', (dead.includes(w) ? F.whyDead : F.whyRefused).replace(/\{n\}/g, nm(w))) + (mute(w) ? T.mute.voiceKnown.replace(/\{n\}/g, nm(w)) : '') : F.voiceUnknown, true);
    if (await E.ask1('', F.choose, [{ t: F.stay, v: 0 }, { t: F.listen, v: 1 }])) { acts([]); view([0, 1.42, 2.75], [0, 1.4, 3.5], 36, { k: 1.6 }); await sleep(1200); SFX.sting(); await say('', F.listenText, true); } acts([]); await say('', F.stayText, true);
    const fk = fakesIn(G); let burn = 0; if (fk.length) { burn = await E.ask1('', T.finalBurn.ask, [{ t: T.finalBurn.yes, c: 'no', v: 1 }, { t: T.finalBurn.no, v: 0 }]); acts([]); if (burn) { SFX.lamp(); SFX.setDread(true); } } X.hideDialog(); await quest.hide(true); E.W.setNight(false); SFX.setDread(false); if (fk.length) return burn ? 'burned' : 'massacreStay';
    if (G.exposed && G.mem >= T.past.length) return 'faceless'; const lo = (G.lovers || []).map(ppl).filter(p => isIn(p) && !p.fake), full = lo.filter(p => p.aff >= 5); if (lo.length > 1) { for (const p of lo) if (full.length !== 0 ? !full.includes(p) : true) p.st = 'left'; if (full.length > 1) return 'shuraAll'; if (full.length === 1) { G.lover = full[0].id; return 'shuraOne'; } return 'shuraNone'; } if (lo.length) { G.lover = lo[0].id; return 'returning'; } return 'defended';
  }
  const end = (k, G) => { const e = T.endings[k]; return { bad: e.bad, title: e.title, desc: e.desc.replace(/\{l\}/g, G.lover ? P[G.lover].name : '') }; };
  function titles(G, k) { const t = T.titles, o = [], good = ['defended', 'returning', 'faceless', 'shuraAll', 'shuraOne', 'human'].includes(k); if (good && !G.wrong && !fakesIn(G).length) o.push(t.sharp); if ((G.nails || 0) >= 2) o.push(t.hunter); if ((G.shut || 0) >= 4) o.push(t.cold); if (!G.shut && G.day >= LAST) o.push(t.open); if ((G.paper || 0) >= 100) o.push(t.paper); if (G.wrong) o.push(t.killer); if (G.exposed) o.push(t.master); if (G.mem >= T.past.length) o.push(t.past); if (Object.values(G.quests || {}).filter(q => q.done).length >= 3) o.push(t.helper); return o; }

  // ---------- 顯示 ----------
  const cue = () => { const G = g(), o = G.plot; if (!o || !isIn(ppl(o.c))) return ''; return o.found ? `　預告：${o.kill === G.day ? '今晚' : '明晚'}三更，${ROOM[o.room]}` : cands().length ? '　樓裡藏著一封密函' : ''; };
  const book = () => { const G = g(), o = G.plot, n = nextTax(G), l = []; l.push(n ? `下次收稅：第${NUM[n - 1]}夜後的早上，${tax(G, n)} 文。` : T.taxWarn.none + '。'); if (o && !o.found && cands().length) l.push(`還沒找過的藏信處：${cands().map(k => HIDE[k][3]).join('、')}。`); if (G.mclue.length) l.push(`門主的線索：${G.mclue.map(c => c[1]).join('')}${G.exposed ? '（已經揭穿了）' : ''}`); if (G.mem) l.push(`你想起了 ${G.mem}／${T.past.length} 段往事。`); return l.map(t => `<br>${esc(t)}`).join(''); };
  const nightText = G => { const n = G.day, t = T.notes[n]; return (n === LAST - 1 ? T.masterKnock.note : t) || ''; };
  return { clue, setup, order, tonight, roll, knock, askBack, leave, take, tonightPlot, settle, afterNight, dawn, outside, bills, rumor, remember, morning, spots, options, evid, unmask, supper, final, end, titles, cue, book, nightText, assembly, T, HIDE, event, relief, inspect, get cands() { return cands(); } };
}
