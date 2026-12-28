// 四層真相：掌櫃（你）到底是誰。疑點從日常裡撿，夠了就往下掘一層；秦嬸、沈姑娘、葉姑娘、王嫂各有一場戲。台詞在 story_data.js 的 truth
import DATA from './story_data.js';
import { loadActor } from './actor.js';
import { note, isIn, here } from './day.js';
import { makeGrave, wraith, cart } from './grave.js';
import { tip } from './tips.js';
import { POST } from './town.js';
import SND from './sound.js';

const T = DATA.truth, rnd = Math.random;
const NEED = [0, 2, 4, 5], DAY = [0, 4, 6, 9];   // 原作還有黑狗、銅鏡和鎮上的人可以問，這裡疑點的來源少，門檻跟著降
const MENG = '天還沒全亮，有個提燈的老婆子站在門外，沒有進來。\n「我是看墳的孟婆子。亂葬崗上有座墳，你該來看一看。」';
// 說出真相時的一幕：人、站的位置、動作依台詞換、鏡頭
const TELL = {
  shen: { cast: ['shen', -.35, -3.35, .12, 'idle'], cam: [[.12, 1.50, -1.62], [-.33, .98, -3.35], 42, [.06, 1.48, -1.76]], mv: { 0: 'guard', 2: 'idle' }, fx: { 0: 'sword' }, near: { 2: [[.0, 1.56, -1.95], [-.34, 1.16, -3.35], 40], 3: [[-.10, 1.56, -2.18], [-.34, 1.26, -3.35], 36] } },
  ye: { cast: ['ye', -.35, -3.35, .10, 'idle'], cam: [[.10, 1.46, -1.80], [-.33, 1.06, -3.35], 40, [.03, 1.44, -1.95]], mv: { 0: 'grope', 1: 'idle', 2: 'listen' }, near: { 1: [[-.14, 1.46, -2.16], [-.34, 1.17, -3.35], 36], 2: [[-.08, 1.44, -1.95], [-.38, 1.06, -3.35], 40] } },
  wang: { cast: ['wang', 2.3, -3.1, .35, 'read'], cam: [[2.75, 1.55, -1.35], [2.32, 1.12, -3.1], 40, [2.68, 1.52, -1.55]], mv: { 1: 'worry', 3: 'idle' }, bad: { 2: 'cry' } },
  su: { cast: ['su', -.35, -3.35, .15, 'play'], cam: [[.55, 1.3, -1.6], [-.3, .95, -3.35], 38, [.35, 1.25, -1.9]], mv: {} },
  yun: { cast: ['yun', -.35, -3.35, .2, 'idle'], cam: [[.2, 1.55, -1.8], [-.33, 1.36, -3.35], 38, [.1, 1.52, -2.0]], mv: {} },
  yagu: { cast: ['yagu', -.35, -3.35, .2, 'write'], cam: [[.25, 1.5, -1.7], [-.33, 1.12, -3.35], 38, [.15, 1.45, -1.95]], mv: {} }
};

export function makeTruth(E, quest) {
  const { X } = E, { $, st, say, acts, view, SFX, fade, sleep, P, narrate, esc, toast } = X, nm = p => P[p.id].name, g = () => E.G, ppl = id => g().ppl[id], ok = id => ppl(id)?.st === 'in' && !ppl(id).fake && !ppl(id).known, t0 = () => g().truth ||= { pts: [], layer: 1, told: [] };
  const has = id => t0().pts.includes(id), n = () => t0().pts.length, ready = k => n() >= NEED[k] && g().day >= DAY[k], run = async l => { for (const [w, t] of l) { const s = E.cond(t); if (!w) await say('', s, true); else if (P[w] && ppl(w)) await E.speak(ppl(w), s); else await say(w === 'meng' ? '孟婆子' : w, s, true); } };
  function clue(id) { if (!T.clues[id] || has(id)) return; t0().pts.push(id); toast(T.toast); tip('truth'); }

  // ---------- 疑點從哪裡來 ----------
  // 閒聊：錢婆婆、雲道長、啞姑、顧老會說到你身上
  function chat(p) { const t = T.chatLines[p.id]; if (!t || p.fake || has(p.id) || g().day < T.chatNight || rnd() > .85) return null; return { t: t.replace('{h}', here(g()).filter(o => o !== p).slice(0, 4).map(nm).join('、')), done: () => clue(p.id) }; }
  const met = p => { if (p.id === 'wang' && !p.ret) clue('wang'); };
  // 清晨：香灰上的腳印，還有第二層、第三層自己想通的時候
  function dawn(G) {
    const tr = t0(), pg = []; if (!has('ash') && G.day >= 3 && rnd() < .4) { pg.push(`你讓阿福夜裡在二樓走廊撒了一層香灰。\n${T.ashLine}`.replace('你讓阿福', isIn(ppl('afu')) ? '你讓阿福' : '你')); clue('ash'); }
    if (tr.layer === 1 && ready(1)) { tr.layer = 2; pg.push(...T.l2); } else if (tr.layer === 2 && tr.grave && !ok('qin') && tr.grave < G.day) { tr.layer = 3; pg.push(T.selfThird, ...T.l3); } if (tr.layer === 2 && !tr.grave && !tr.meng && ready(2)) { tr.meng = 1; pg.push(MENG); } return pg;
  }
  // 住客簿：自己的名字閃成別人的
  function book() { const G = g(); if (has('name') || G.day < 3 || rnd() > .5) return ''; setTimeout(() => { const e = $('own'); if (!e) return; e.textContent = T.name; SND.one('paper'); setTimeout(() => { if ($('own')) $('own').textContent = '……'; clue('name'); }, 1100); }, 900); return '<br>掌櫃：<b id="own">你</b>'; }

  // ---------- 三更：大堂裡背對著你的人 ----------
  let self = null; function night(G) { self?.o.removeFromParent(); self = null; if (has('self') || G.day < 2 || rnd() > .5) return; const o = wraith(X.mats()); o.position.set(2.55, 0, -6.2); o.rotation.y = Math.PI + .25; E.pl.sc.sc.add(o); self = { o }; }
  function nightTick() { if (!self || !E.live) return; const F = E.F, d = Math.hypot(F.x - self.o.position.x, F.z - self.o.position.z), v = E.V3(self.o.position.x, 1.4, self.o.position.z); self.o.visible = E.W.vis.has('hall'); if (F.lv === 'dn' && d < 3.4 && E.seen(v)) meet(); }
  async function meet() { const o = self.o; self = null; E.begin(); SFX.sting(); view([E.eye.x, 1.55, E.eye.z], [o.position.x, 1.45, o.position.z], 40, { k: 3, par: .4 }); await sleep(1300); await fade(1, .1); o.removeFromParent(); SFX.jolt(); await sleep(500); await fade(0, .5); await say('', T.selfText, true); clue('self'); return E.end1({ pos: E.V3(o.position.x, 0, o.position.z), n: '' }); }
  const nightEnd = () => { self?.o.removeFromParent(); self = null; };

  // ---------- 亂葬崗 ----------
  let gr = null; const place = () => gr ||= makeGrave(X.mats(), X.quality());
  async function out(f, v) { // 出門：換到亂葬崗，演完回大堂
    const G = place(); E.begin(); acts([]); E.cut = true; await fade(1, .6); X.hideDialog(); $('hud').classList.remove('on'); X.hold(3); X.setCur(G); SND.where('yard'); SND.tune('town:elegy:day'); view(v[0], v[1], v[2], { cut: 1, par: .7, sway: .8 }); await sleep(80); view(v[3], v[1], v[2], { k: .16, par: .7, sway: .8 }); await fade(0, 1.2); await f(G); await fade(1, .7); X.hideDialog(); X.setCur(E.pl.sc); E.cut = false; SND.place('market', false, g().half); $('hud').classList.add('on'); X.hold(1.5); await fade(0, .6); return E.end1({ pos: E.V3(POST[0], 1.2, POST[1] + 4.1), n: '' });
  }
  const TREE = [[1.7, 1.85, 2.4], [-.50, .62, -2.2], 50, [1.05, 1.65, 1.3]], DIG = [[.75, 1.35, .1], [-.95, .05, -2.0], 46, [.45, 1.2, -.35]];
  const grave = () => out(async G => { G.cart.visible = false; await run(T.grave.slice(0, 2)); view([.35, 1.15, .15], [.05, .32, -2.2], 42, { k: .9, par: .5 }); await run(T.grave.slice(2, 5)); view(...TREE.slice(0, 3), { k: .5 }); await run(T.grave.slice(5)); await say('', ok('qin') ? T.graveAfter : '（回客棧去，好好睡一覺。）', true); t0().grave = g().day; }, TREE);
  const tag = () => out(async () => { SND.one('dig'); await say('', T.relicTag, true); t0().tag = 1; }, DIG);
  // 衙門：只有聲音和字
  async function yamen() { E.begin(); acts([]); await fade(1, .6); X.hideDialog(); SND.one('gate', null, 0, 0, .5); const L = T.yamen; await narrate([L[0][1], L[1][1], L[2][1], `「${L[3][1]}」`, L[4][1], T.sawAfter]); t0().saw = 1; await fade(0, .8); return E.end1({ pos: E.V3(POST[0], 1.2, POST[1] + 4.1), n: '' }); }

  // ---------- 白天的去處 ----------
  function spots() {
    const o = [], tr = t0(), G = g(), hall = E.whereN() === 'hall', road = E.whereN() === 'market', gate = (v, ap, act) => o.push({ id: 'gate', n: '路牌', v: `${v}（${ap} 行動）`, pos: E.V3(POST[0], 1.8, POST[1] + 4.1), r: .6, at: { x: POST[0] - .95, z: POST[1] + 4.75 }, lv: 'dn', act: async () => { if (G.ap < ap) { toast('今天沒有力氣走那麼遠了。'); return; } E.spend(ap); return act(); } });
    if (road && tr.layer === 2 && !tr.grave && ready(2)) gate('去亂葬崗', 2, grave); else if (road && tr.grave && !tr.tag) gate('去挖槐樹底下的腰牌', 1, tag); else if (road && tr.layer === 3 && !tr.saw && ready(3)) gate('去推開衙門', 2, yamen);
    if (hall && tr.layer === 3 && tr.saw) o.push({ id: 'ledger', n: '帳本', v: T.ledgerLabel, pos: E.V3(3.45, 1.12, -3.75), r: .42, at: { x: 2.72, z: -3.75 }, lv: 'dn', act: ledger });
    if (E.whereN() === 'woodshed' && tr.layer >= 3 && tr.qin && !tr.cart) { const z = E.zn('woodshed'), w = z.w(-1.45, .85), a = z.w(-.75, .7); o.push({ id: 'cart', n: '柴堆底下', v: T.relicCartLabel, pos: E.V3(w.x, .5, w.z), r: .5, at: a, lv: 'dn', act: async () => { E.begin(); const c = cart(X.mats()), pk = E.pl.sc.peek, q = z.w(-.95, .55), e = z.w(.75, .95); X.hideDialog(); await fade(1, .35); c.position.set(q.x, 0, q.z); c.rotation.y = z.ang - .9; E.pl.sc.sc.add(c); pk.position.set(e.x, 1.5, e.z); pk.distance = 4.5; pk.intensity = 5; view([e.x, 1.55, e.z], [q.x, .28, q.z], 48, { cut: 1, par: .5 }); SND.one('chain'); await fade(0, .5); await say('', T.relicCart, true); tr.cart = 1; await fade(1, .35); c.removeFromParent(); pk.distance = 2.6; pk.intensity = 0; X.hideDialog(); await fade(0, .4); return E.end1({ pos: E.V3(w.x, .4, w.z), n: '' }); } }); } return o;
  }
  async function ledger() { E.begin(); view([2.55, 1.70, -3.8], [3.45, .82, -3.72], 42, { k: 2.4, par: .4 }); SFX.sting(); SND.one('paper'); await run(T.ledger); X.hideDialog(); t0().layer = 4; await fade(1, .6); await narrate(T.l4); await fade(0, .8); return E.end1({ pos: E.V3(3.45, 1, -3.75), n: '' }); }

  // ---------- 說話時的選項 ----------
  function options(n) {
    const p = n.p, tr = t0(), l = []; if (p.st !== 'in' || p.known) return l;
    if (p.id === 'qin' && !p.fake && tr.layer === 2 && tr.grave) l.push({ t: T.qinLabel, c: 'yes', v: qin }); if (p.id === 'han' && !p.fake && tr.layer === 3 && !tr.saw && ready(3)) l.push({ t: T.hanLabel, c: 'yes', v: async () => { E.spend(); acts([]); await run(T.han); await say('', T.sawAfter, true); tr.saw = 1; } });
    if (tr.layer >= 3 && !tr.told.includes(p.id) && (p.id === 'wang' ? has('wang') || has('letter') : T.tell[p.id] && (p.aff >= T.humanAff || (g().lovers || []).includes(p.id)))) l.push({ t: p.id === 'wang' ? T.tellWang.label : T.tellLabel.replace('{n}', nm(p)), c: 'yes', v: () => tell(n) }); return l;
  }
  const actor = id => loadActor(id, X.texCap());
  async function qin() { // 秦嬸：在灶房放下菜刀，說出二十年的事
    E.spend(); acts([]); const L = T.qin; await quest.show({ at: 'kitchen', cast: [['qin', -1.35, .55, .75, 'chop']], cam: [[.55, 1.5, 2.3], [-1.3, 1.0, .5], 42, [.1, 1.42, 1.85]] }); SND.tune('town:elegy:day'); const a = await actor('qin'); await sleep(900); a.play('idle', .8); await run(L.slice(0, 2)); const k = E.zn('kitchen'), at = (x, y, z) => { const w = k.w(x, z); return [w.x, y, w.z]; };
    view(at(-.45, 1.52, 1.55), at(-1.33, 1.36, .56), 36, { k: .8, par: .4 }); await run(L.slice(2, 4)); view(at(.1, 1.42, 1.85), at(-1.3, 1.05, .5), 42, { k: .8 }); await run(L.slice(4)); X.hideDialog(); await quest.hide(true); t0().layer = 3; t0().qin = 1; await narrate(T.l3); SND.place('kitchen', false, g().half); $('hud').classList.add('on'); await fade(0, .8); toast('柴房的柴堆底下，好像藏著什麼。'); return true;
  }
  async function tell(n) { // 把真相告訴一個人
    const p = n.p, tr = t0(), v = TELL[p.id]; E.spend(); acts([]); if (p.fake) { tr.told.push(p.id); note(p, T.tellNote); await say('', T.tellFake.replace(/\{n\}/g, nm(p)), true); return; }
    const W = T.tellWang, stay = p.id !== 'wang' || p.aff >= W.stayAff, L = p.id === 'wang' ? [...W.intro, ...(stay ? W.stay : W.leave)] : T.tell[p.id], [c, l, f, to] = v.cam; await quest.show({ at: 'hall', cast: [v.cast], cam: [c, l, f, to] }); SND.tune('town:elegy:day'); const a = await actor(p.id);
    for (let i = 0; i < L.length; i++) { const m = !stay && v.bad?.[i] || v.mv[i]; if (m && a.len(m)) a.play(m, .45); if (v.fx?.[i]) { SND.one('sword', null, 0, 0, .8); SFX.sting(); } if (v.near?.[i]) view(...v.near[i], { k: 1.1, par: .4, sway: .4 }); await run([L[i]]); } X.hideDialog(); await quest.hide(); tr.told.push(p.id); if (stay) E.aff(p, 1); else { quest.leave(p.id); p.back = null; } return !stay;
  }

  // ---------- 第十二夜：門主來收答案 ----------
  const human = () => t0().told.some(id => ok(id)) || here(g()).filter(p => !p.fake && p.aff >= T.humanAff).length >= T.humanNeed, relics = () => t0().tag && t0().cart;
  async function final() {
    const F = T.final, S = st.street, w = wraith(X.mats(), { mask: true }); await fade(1, .4); X.hideDialog(); w.position.set(0, .02, -1.55); S.sc.add(w); S.setDoor(0); X.setCur(S); SND.where('street', true); SND.tune('town:gate:day'); view([0, 1.45, 3.1], [0, 1.5, 0], 40, { cut: 1 }); await fade(0, 1); await say('', F.knock[0], true); SFX.knock(); await sleep(900); SFX.door(); view([0, 1.52, .75], [0, 1.32, -1.5], 38, { k: 1.4, par: .8 }); await X.tween(1.6, k => S.setDoor(k)); SFX.reveal(); await say('', F.knock[1], true); view([.05, 1.62, -.10], [0, 1.52, -1.5], 36, { k: .8, par: .6 });
    const [a, b] = F.knock[2].split('\n'); await say('門主', a.replace(/^「(.*)，」牠說，「/, '「$1。').replace(/^「|」$/g, ''), true); const h = human(), r = relics(), k = await E.ask1('門主', b.replace(/^「|」$/g, ''), [{ t: F.peel, v: 'peel' }, { t: F.result, c: 'no', v: 'result' }, { t: h ? F.human : F.humanLocked, off: !h, v: 'human' }, { t: r ? F.give : F.giveLocked, off: !r, v: 'give' }]); acts([]); if (k === 'human') { await say('掌櫃', '我是人。', true); await sleep(600); view([0, 1.52, .75], [0, 1.32, -2.2], 38, { k: 1.2 }); X.hideDialog(); await X.tween(3.2, t => { w.rotation.y = Math.PI * Math.min(1, t * 3); w.position.z = -1.55 - Math.max(0, t - .3) * 6; }); } else if (k === 'peel') { SFX.setDread(true); await sleep(700); SFX.reveal(); X.jolt(1); await sleep(500); }
    await fade(1, .7); X.hideDialog(); SFX.setDread(false); w.removeFromParent(); S.setDoor(0); return k;
  }
  // 結局的畫面。回傳 true 表示已經擺好，不用一般的大堂
  const props = []; function clear() { for (const o of props.splice(0)) o.removeFromParent(); } async function scene(k) {
    clear(); if (!['peel', 'result', 'give'].includes(k)) return false; X.clearFigs(); if (k === 'give') { const G = place(); G.cart.visible = true; X.setCur(G); SND.where('yard'); SND.tune('town:endGive:day'); view([.1, 1.75, 2.9], [.35, .55, -2.1], 48, { cut: 1, par: 1 }); await sleep(60); view([.2, 1.55, 1.9], [.35, .55, -2.1], 48, { k: .2, par: 1 }); await fade(0, 1.4); return true; }
    const H = st.hall; H.world.only('hall'); H.setDay(k === 'peel' ? 1 : 0); H.dim = k === 'peel' ? .8 : .55; const put = (o, x, z, ry) => { o.position.set(x, 0, z); o.rotation.y = ry; H.sc.add(o); props.push(o); }; if (k === 'peel') put(wraith(X.mats(), { head: false }), 4.35, -4.4, -Math.PI / 2 + .2); else for (const [x, z] of [[0, -1.2], [-1.5, -2.7], [1.55, -3.0], [-.2, -5.4], [-3.0, -5.9], [2.6, -6.4]]) put(wraith(X.mats()), x, z, Math.atan2(.4 - x, 3.4 - z)); X.setCur(H); H.world.snap(); SND.place('hall'); SND.tune(k === 'peel' ? 'town:endMind:day' : 'town:endResult:day');
    if (k === 'peel') { view([1.3, 1.65, -2.7], [4.2, 1.15, -4.45], 44, { cut: 1, par: 1 }); await sleep(60); view([1.8, 1.6, -3.1], [4.2, 1.15, -4.45], 44, { k: .2, par: 1 }); } else { view([.4, 1.75, 3.3], [-.1, 1.15, -4], 46, { cut: 1, par: 1.4 }); await sleep(60); view([.25, 1.65, 2.2], [-.1, 1.2, -4], 46, { k: .25, par: 1.4 }); } await fade(0, 1.4); return true;
  }

  // ---------- 住客簿裡的「真相」 ----------
  function html() {
    const tr = t0(), H = T.hint, L = tr.layer; if (!tr.pts.length && L < 2) return ''; const left = k => Math.max(0, NEED[k] - n()), h = L === 1 ? H.l2.replace('{d}', DAY[1]) : L === 2 ? tr.grave ? E.cond(H.l3c).replace('回客棧', '去灶房') : ready(2) ? '出大門，街口有塊路牌。到亂葬崗看那座墳。' : left(2) ? `還差 ${left(2)} 個疑點。第 ${DAY[2]} 天以後，也許有人會來找你。` : `第 ${DAY[2]} 天以後，也許有人會來找你。` : L === 3 ? tr.saw ? H.l4c : ready(3) ? '從街口的路牌去推開衙門，或把告示的事告訴韓捕快。' : `${left(3) ? `還差 ${left(3)} 個疑點。` : ''}第 ${DAY[3]} 天以後，去查查那些告示是誰寫的。` : H.done;
    const rel = tr.grave ? `<p class="lb">${H.relic}<br>${tr.tag ? '✓' : '　'} ${tr.tag ? '梁長生的腰牌' : '梁長生的腰牌（亂葬崗老槐樹下，從街口的路牌去挖）'}${tr.qin || tr.cart ? `<br>${tr.cart ? '✓ 桃木推車' : '　 桃木推車（柴房的柴堆底下）'}` : ''}</p>` : '';
    return `<h3>真相</h3><div class="res one">${T.layers.slice(0, L).map(l => `<div class="k"><b>${esc(l.title)}</b><p>${esc(l.desc)}</p></div>`).join('')}</div><p class="lb">${esc(h)}${L >= 3 ? '<br>好感夠高的人，可以把真相告訴他。' : ''}</p>${rel}<p class="lb">${T.cluesTitle}（${n()}）${tr.pts.map(c => `<br>・${esc(T.clues[c])}`).join('')}</p>`;
  }
  return { clue, has, chat, met, dawn, book, night, nightTick, nightEnd, spots, options, final, scene, clear, html, human, relics, tell, TELL, T, get state() { return t0(); }, place };
}
