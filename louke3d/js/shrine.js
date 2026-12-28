// 城隍廟、縣衙、亂葬崗的事：老溫的籤、香、紙錢、夜審，鄒主簿的戶籍，衙門側門的門縫，孟婆子和那些墳。台詞在 errand_data.js
import * as THREE from 'three';
import D from './errand_data.js';
import { loadActor } from './actor.js';
import { note, isIn, here, fakesIn } from './day.js';
import { TEMPLE, YAMEN, TERR } from './civic.js';
import { wraith } from './grave.js';
import { HILL, ground, coffin } from './hill.js';
import { SIDE } from './town.js';
import SND from './sound.js';

const T = D.town, rnd = Math.random, one = a => a[rnd() * a.length | 0], V = (x, y, z) => new THREE.Vector3(x, y, z), sleep = ms => new Promise(r => setTimeout(r, ms)), plain = t => t.replace(/（心神[^）]*）/g, '').trimEnd(), HP = Math.PI / 2;
const WHO = { temple: ['wen', TEMPLE.wen, TERR, 'idle'], yamen: ['zou', YAMEN.zou, .05, 'write'], grave: ['meng', [HILL.meng[0], HILL.meng[1], -2.35], 0, 'dig'] }, NAME = { wen: '老溫', zou: '鄒主簿', meng: '孟婆子' };

export function makeCivic(E) {
  const { X } = E, { $, say, acts, view, SFX, fade, P, toast, tw } = X, g = () => E.G, nm = p => P[p.id].name, zn = id => E.zn(id), st = () => E.errand.state;
  // 區塊自己的座標 → 世界座標；鏡頭用陣列、燈和人用向量
  const at = (id, x, y, z) => { const p = zn(id).w(x, z); return [p.x, y, p.z]; }, vec = (id, x, y, z) => V(...at(id, x, y, z)), look = (id, a, b, f, o) => view(at(id, ...a), at(id, ...b), f, o), L = async l => { for (const [w, t] of l) await say(NAME[w] || P[w]?.name || w, E.cond(t), true); };

  // ---------- 廟祝、主簿 ----------
  const folk = {}; let tok = {}; async function stage(id) {
    const w = WHO[id]; if (!w || folk[id]) return; const my = tok[id] = {}, [who, [x, z, ry], y, mv] = w; let a; try { a = await loadActor(who, X.texCap()); } catch (e) { console.error(e); return; } if (tok[id] !== my) return; X.put(E.pl.sc.sc, a); const p = zn(id).w(x, z); a.group.position.set(p.x, y, p.z); a.group.rotation.set(0, ry + zn(id).ang, 0); a.play(mv, 0); a.glow(1.9); folk[id] = { id: who, a, mv, pos: a.group.position, x, z, ry };
  }
  function clear(id) { tok[id] = null; const f = folk[id]; if (!f) return; X.drop(f.a); f.a.group.removeFromParent(); f.a.group.rotation.set(0, 0, 0); delete folk[id]; }
  function tick() { for (const id in folk) { const f = folk[id], d = Math.hypot(E.F.x - f.pos.x, E.F.z - f.pos.z); f.a.group.visible = E.W.vis.has(id) && !E.cut; f.a.look = d < 4 ? E.eye : null; f.a.lookK = 3; f.a.lookMax = .9; if (id === 'grave' && !E.cut) dig1(f, d); } }
  // 沒人的時候孟婆子在挖坑；你走近了，她拄著鐵鍬轉過來
  let hit = 0; function dig1(f, d) { const near = d < 3.4 || !E.live, y = near ? HILL.meng[2] : -2.35, k = Math.atan2(Math.sin(y - f.ry), Math.cos(y - f.ry)); f.ry += k * .045; f.a.group.rotation.y = f.ry + zn('grave').ang; const m = near ? 'idle' : 'dig'; if (f.mv !== m && Math.abs(k) < .5) { f.mv = m; f.a.play(m, .6); } if (f.mv === 'dig' && performance.now() > hit) { hit = performance.now() + 2200; SND.one('dig1', f.pos.x, .3, f.pos.z, .8); } }
  // 對著這個人說話的鏡頭：站在他正前方偏一邊
  const face = (id, d = 1.4, s = .16, h = 1.44, low = .10, f = 40) => { const o = folk[id], y = WHO[id][2], n = [Math.sin(o.ry), Math.cos(o.ry)]; look(id, [o.x + n[0] * d + n[1] * s, y + h, o.z + n[1] * d - n[0] * s], [o.x, y + h - low, o.z], f, { k: 2.8, par: .5, sway: .5 }); }, end = (id, x, y, z) => { const p = zn(id).w(x, z); return E.end1({ pos: V(p.x, y, p.z), n: '' }); };
  async function chat(id) { const t = st(), l = D.people[id].chat, i = t.chat[id] = (t.chat[id] || 0) + 1; t.chatted[id] = 1; await L([[id, l[(i - 1) % l.length]]]); if (i === l.length) E.truth.clue(id); }

  // ---------- 可以互動的地方 ----------
  function spots() {
    const o = [], w = E.whereN(), t = st(), add = (id, n, v, x, y, z, ax, az, act, r = .5) => { const a = zn(w === 'ferry' ? 'market' : w), p = a.w(x, z); o.push({ id, n, v, pos: V(p.x, y, p.z), r, at: a.w(ax, az), lv: 'dn', act }); };
    if (w === 'temple') { if (folk.temple) add('wen', '老溫', '說話', TEMPLE.wen[0], 1.75, TEMPLE.wen[1], -1.15, 11.55, wen, .55); add('pot', '香爐', t.inc ? '（今天上過香了）' : `上香（1 行動、${T.incensePrice} 文）`, TEMPLE.pot[0], 1.15, TEMPLE.pot[1], .1, 4.75, incense, .6); if (g().half) add('back', '神像後面', t.trial ? '（今天聽過了）' : '躲起來聽夜審（1 行動）', TEMPLE.back[0], 1.75, TEMPLE.back[1], 2.72, 13.35, trial, .55); }
    else if (w === 'yamen') { if (folk.yamen) add('zou', '鄒主簿', '說話', YAMEN.zou[0], 1.15, YAMEN.zou[1], 2.6, 4.2, zou, .55); }
    else if (w === 'grave') { const tr = E.truth.state, y = ground(0, 14); if (folk.grave) add('meng', '孟婆子', '說話', HILL.meng[0], 1.05, HILL.meng[1], -1.55, 7.05, meng, .55); if (tr.grave && !tr.tag) add('tag', '樹根底下', '挖腰牌（1 行動）', HILL.root[0], y + .15, HILL.root[1], -.75, 12.35, tag, .5); if (tr.grave) add('tomb', '梁長生的墳', '看看', HILL.tomb[0], y + .5, HILL.tomb[1], .5, 12.2, tomb, .42); if (g().half) add('bare', '沒有名字的墳', t.bare ? '（挖過了）' : '趁天色暗挖開（1 行動）', HILL.bare[0], ground(0, HILL.bare[1]) + .4, HILL.bare[1], 2.75, 10.55, bare, .55); }
    else if (w === 'market') { const z = SIDE.yamen - 1.52, k = E.truth.canOffice?.(); if (k) add('office', '衙門側門', '推門進去（2 行動）', 6.95, 1.2, z, 6.15, z, office, .42); else if (g().half) add('peek', '衙門側門', t.peek ? '（門關緊了）' : '湊近門縫看看', 6.95, 1.2, z, 6.15, z, peek, .42); } return o;
  }

  // ---------- 老溫 ----------
  async function wen() {
    E.begin(); const f = folk.temple, a = f.a, t = st(), G = g(); face('temple'); if (!t.met.wen) { t.met.wen = 1; const I = D.people.wen.intro; await say('', I[0][1], true); a.play('laugh2', .4); await L([I[1]]); a.play('idle', .5); }
    for (;;) {
      const r = Math.floor((G.paper || 0) / T.paperRate), k = await E.ask1('老溫', '他抱著籤筒，笑瞇瞇地等你開口。', [...(G.file === 1 ? [{ t: D.outing.dossierLabel, c: 'yes', v: 'file' }] : []), { t: t.lot ? '求籤（今天求過了）' : `求籤（1 行動、${T.lotPrice} 文）`, off: t.lot || G.coins < T.lotPrice || G.ap < 1, v: 'lot' }, ...(G.paper ? [{ t: r ? T.paperLabel.replace('{p}', r * T.paperRate).replace('{c}', r) : T.paperNone, off: !r, v: 'paper' }] : []), { t: t.chatted.wen ? '閒聊（今天聊過了）' : '閒聊', off: t.chatted.wen, v: 'chat' }, { t: '離開', e: 1, v: null }]); acts([]); if (!k) break;
      if (k === 'chat') await chat('wen'); else if (k === 'lot') await lot(); else if (k === 'paper') { G.paper -= r * T.paperRate; G.coins += r; SND.one('paper'); E.hud(); await say('老溫', T.paperDo.replace('{c}', r).split('\n')[0], true); SND.one('fire'); await say('', T.paperDo.replace('{c}', r).split('\n').slice(1).join('\n'), true); if (!G.paperAsked) { G.paperAsked = 1; await say('', T.paperAsk, true); } }
      else { G.file = 2; SND.one('paper'); a.play('idle', .3); const l = D.outing.dossierDone; await L([l[0]]); SND.one('fire'); await L([l[1], l[2]]); G.coins += D.outing.dossierCoins; E.hud(); const h = G.ppl.han; if (isIn(h)) E.aff(h, D.outing.dossierAff); }
    } X.hideDialog(); return end('temple', f.x, 1.9, f.z);
  }
  // 求籤：搖到一支籤跳出來，落在地上
  let stick = null; async function lot() {
    const G = g(), t = st(), f = folk.temple, a = f.a; t.lot = t.out = 1; E.spend(); G.coins -= T.lotPrice; E.hud(); if (!stick) { const M = X.mats(); stick = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.020, .26, .005), M.straw), r = new THREE.Mesh(new THREE.BoxGeometry(.0205, .06, .0055), M.waxr); r.position.y = .10; b.castShadow = true; stick.add(b, r); }
    a.play('shake', .3); face('temple', 1.25, .12, 1.36, .20); SND.one('lots'); say('', '老溫把籤筒遞給你，你捧著它，慢慢地搖。'); await sleep(3000); SND.one('stick'); const n = [Math.sin(f.ry), Math.cos(f.ry)], p0 = vec('temple', f.x + n[0] * .42, TERR + 1.18, f.z + n[1] * .42), p1 = vec('temple', f.x + n[0] * .92 + .10, TERR + .012, f.z + n[1] * .92), q = p0.clone(); E.pl.sc.sc.add(stick); const pk = E.pl.sc.peek; pk.position.copy(p1).add(V(.2, 1.0, .1)); pk.distance = 3; pk.intensity = 3;
    look('temple', [f.x + n[0] * 1.45, TERR + 1.05, f.z + n[1] * 1.45], [f.x + n[0] * .90 + .06, TERR, f.z + n[1] * .90], 38, { k: 2.4, par: .4 }); await X.tween(.75, k => { q.lerpVectors(p0, p1, k); q.y += Math.sin(k * Math.PI) * .22; stick.position.copy(q); stick.rotation.set(-HP * k - (1 - k) * 5, k * 1.1, 0); }, k => k); SND.one('stick'); await sleep(900); a.play('idle', .5);
    const k = fakesIn(G).length, r = rnd(); if (r < .35) { const [x, y] = (k ? T.lotGood.replace(/\{k\}/g, '零一二三四五六七八九十'[Math.min(k, 10)]) : T.lotGoodNone).split('\n'); SFX.sting(); await say('籤詩', x, true); face('temple'); await say('', y, true); if (k) E.clue(`城隍廟的籤說，樓裡有 ${k} 盞燈是紙糊的`); } else if (r < .7) { await say('籤詩', plain(T.lotMid), true); face('temple'); } else { G.uneasy = G.day; G.calm = 0; const [x, y] = plain(T.lotBad).split('\n'); await say('籤詩', x, true); face('temple'); await say('', `${y}\n（今晚恐怕會做噩夢。）`, true); } pk.intensity = 0; pk.distance = 2.6; stick.removeFromParent();
  }

  // ---------- 上香 ----------
  let inc = null; async function incense() {
    const G = g(), t = st(), [x, z] = TEMPLE.pot; E.begin(); look('temple', [x + .25, 1.52, z - 1.35], [x, 1.12, z], 42, { k: 2.4, par: .5 }); if (t.inc) { await say('', '你的三炷香還插在爐裡，煙直直地往上飄。', true); return end('temple', x, 1.2, z); } if (G.coins < T.incensePrice || G.ap < 1) { await say('', G.ap < 1 ? '今天沒有力氣了。' : '你摸了摸錢袋，連香油錢都不夠。', true); return end('temple', x, 1.2, z); }
    t.inc = t.out = 1; E.spend(); G.coins -= T.incensePrice; E.hud(); if (!inc) { const M = X.mats(); inc = new THREE.Group(); for (let i = -1; i < 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .36, 6), M.waxr), e = new THREE.Mesh(new THREE.SphereGeometry(.010, 8, 6), M.ember); s.position.set(i * .032, 0, 0); e.position.set(i * .032, .185, 0); inc.add(s, e); } } E.pl.sc.sc.add(inc); const a = vec('temple', x + .12, 1.36, z - .85), b = vec('temple', x, 1.26, z - .12); inc.rotation.set(0, zn('temple').ang, 0); inc.position.copy(a); SND.one('incense'); await sleep(700);
    for (let i = 0; i < 3; i++) await X.tween(.7, k => { inc.position.y = a.y - .07 * Math.sin(k * Math.PI); inc.rotation.x = .28 * Math.sin(k * Math.PI); }); await X.tween(1.1, k => { inc.position.lerpVectors(a, b, k); inc.position.y += .12 * Math.sin(k * Math.PI); }); SND.one('bell', null, 0, 0, .25); look('temple', [x + .1, 1.55, z - 1.6], [x, 1.75, z], 44, { k: .7 }); G.calm = G.day; G.uneasy = 0; await say('', plain(T.incense) + '\n（今晚不會做噩夢。）', true); return end('temple', x, 1.2, z);
  }

  // ---------- 換成夜裡的樣子演一幕：廟和衙門都用 ----------
  async function dark(id, cam, f, tune, night = true) {
    const S = E.pl.sc, W = E.W, pk = S.peek, c0 = pk.color.getHex(), was = E.whereN(), F = E.F; E.begin(); acts([]); await fade(1, .7); X.hideDialog(); E.cut = true; X.hold(3); $('hud').classList.remove('on'); for (const k in folk) folk[k].a.group.visible = false; if (!zn(id).ready) zn(id).g.visible = true; if (night) W.setNight(true); W.look(id); W.snap(); SND.where(id, true); if (tune) SND.tune(tune); view(at(id, ...cam[0]), at(id, ...cam[1]), cam[2], { cut: 1, par: .6, sway: .7 }); await fade(0, 1.2);
    const hand = (i, x, y, z, tx, ty, tz) => { W.hand = i ? { p: vec(id, x, y, z), t: vec(id, tx, ty, tz), i } : null; }, lamp = (i, x, y, z, col = c0, d = 5) => { pk.color.setHex(col); pk.distance = d; pk.intensity = i; if (x !== undefined) pk.position.copy(vec(id, x, y, z)); }; try { await f({ hand, lamp, sc: S.sc }); } finally { await fade(1, .7); X.hideDialog(); if (night) W.setNight(false); pk.color.setHex(c0); pk.distance = 2.6; pk.intensity = 0; E.cut = false; $('hud').classList.add('on'); W.look(S.zoneAt(F.x, F.z, 0)); W.snap(); SND.place(was, false, g().half); X.hold(1.5); await fade(0, .6); }
  }
  // 城隍夜審：供桌前沒有人，只有聲音
  async function trial() {
    const t = st(); if (t.trial) { toast('今天聽過了，那些聲音不會再來。'); return; } if (g().ap < 1) { toast('今天沒有力氣了。'); return; } t.trial = t.out = 1; E.spend(); await dark('temple', [[1.95, 2.02, 14.0], [-.35, 1.10, 11.0], 52], async ({ lamp }) => {
      let on = 1, T0 = 0; const fl = dt => { T0 += dt; lamp(on * (4.2 + Math.sin(T0 * 7) * 1.2 + Math.sin(T0 * 17) * .8), 0, 2.05, 12.7, 0x6fe8b8, 7); }; tw.add(fl); SND.one('gong', null, 0, 0, .7); await sleep(1500); await say('', T.trial, true); SFX.sting(); look('temple', [1.0, 1.95, 14.35], [-.1, 1.15, 11.6], 46, { k: .5, par: .6 }); SFX.whisper?.(); const c = E.story.clue(); if (c) { await say('', T.trialClue, true); await say('線索', E.story.T.master.clueIntro.replace('線索簿', '住客簿'), true); await say('', c, true); } else await say('', T.trialNone, true); on = 0; SND.one('gong', null, 0, 0, .5); await sleep(700); tw.delete(fl); }, 'town:temple:dusk'); g().uneasy = g().day; g().calm = 0; return end('temple', 1.4, 1.6, 11.5);
  }

  // ---------- 鄒主簿：查戶籍 ----------
  async function zou() {
    E.begin(); const f = folk.yamen, a = f.a, G = g(), t = st(), cam = up => look('yamen', [f.x - .30, up ? 1.60 : 1.50, f.z - 1.72], [f.x, up ? 1.34 : 1.02, f.z], 40, { k: 2.8, par: .5, sway: .5 }); cam(); if (!t.met.zou) { t.met.zou = 1; await L(D.people.zou.intro); }
    for (;;) {
      const han = isIn(G.ppl.han) && !G.ppl.han.fake, c = han ? T.registerHan : T.registerPrice, l = here(G).filter(p => P[p.id].kind === 'guest' && !p.known), off = G.coins < c || G.ap < 1 || !l.length, after = t.chat.zou > D.people.zou.chat.length ? '（鄒主簿翻著冊子，頭也不抬。）' : '他的眼睛幾乎貼在冊子上。';
      const k = await E.ask1('鄒主簿', after, [{ t: `${T.registerLabel.replace('{c}', c).replace('（', '（1 行動、')}`, off, v: 'reg' }, { t: t.chatted.zou ? '閒聊（今天聊過了）' : '閒聊', off: t.chatted.zou, v: 'chat' }, { t: '離開', e: 1, v: null }]); acts([]); if (!k) break; if (k === 'chat') { await chat('zou'); continue; }
      const p = await E.ask1('鄒主簿', T.registerAsk, [...l.map(p => ({ t: nm(p), v: p })), { t: '算了', e: 1, v: null }]); acts([]); if (!p) continue; E.spend(); G.coins -= c; t.out = 1; E.hud(); if (han) await say('', T.registerHanNote, true); a.play('leaf', .5); cam(1); SND.one('paper'); say('', '鄒主簿翻開冊子，一頁一頁往下找。'); await sleep(1500); SND.one('paper'); await sleep(1500); const d = P[p.id].doc, dead = p.fake && rnd() < .65; if (dead) SFX.sting(); a.play('idle', .5); const s = (dead ? T.registerDead : T.registerOk).replace(/\{n\}/g, d.name).replace(/\{f\}/g, d.from), i = s.indexOf('\n'); await say('', s.slice(0, i), true); await say('', s.slice(i + 1), true); if (dead) note(p, T.registerNote); a.play('write', .6); cam();
    } X.hideDialog(); return end('yamen', f.x, 1.1, f.z);
  }

  // ---------- 孟婆子 ----------
  const lift = () => { E.F.y = ground(0, 14); };
  async function meng() {
    E.begin(); const f = folk.grave, a = f.a, G = g(), t = st(), tr = E.truth.state, M = D.people.meng; f.mv = 'idle'; a.play('idle', .4); f.ry = HILL.meng[2]; await X.tween(.5, k => a.group.rotation.y += (f.ry + zn('grave').ang - a.group.rotation.y) * k); face('grave', 1.45, .14, 1.27, .11);
    if (!t.met.meng) { t.met.meng = 1; a.play('startle', .3); SFX.sting(); await say('', M.intro[0][1], true); await L([M.intro[1]]); a.play('idle', .6); }
    for (;;) {
      const go = E.truth.canGrave(), after = tr.layer >= 3 || (t.chat.meng || 0) >= M.chat.length, k = await E.ask1('孟婆子', '她拄著鐵鍬，腰上的木牌輕輕碰在一起。', [...(go ? [{ t: E.truth.T.graveLabel + '（1 行動）', c: 'yes', off: G.ap < 1, v: 'tomb' }] : []), { t: t.dug ? '幫孟婆子挖坑（今天挖過了）' : '幫孟婆子挖坑（1 行動）', off: t.dug || G.ap < 1, v: 'dig' }, { t: t.chatted.meng ? '閒聊（今天聊過了）' : '閒聊', off: t.chatted.meng, v: 'chat' }, { t: '離開', e: 1, v: null }]); acts([]); if (!k) break;
      if (k === 'chat') { if (after) { t.chatted.meng = 1; await say('孟婆子', one(M.chatAfter), true); if (!E.truth.has('meng')) E.truth.clue('meng'); } else await chat('meng'); } else if (k === 'dig') await dig(); else { E.spend(); await visit(); return; }
    } X.hideDialog(); return end('grave', f.x, 1.2, f.z);
  }
  // 挖坑：鐵鍬下去，看挖到什麼
  let bits = null; async function dig() {
    const G = g(), t = st(), f = folk.grave; t.dug = t.out = 1; E.spend(); const [px, pz] = HILL.pit, pk = E.pl.sc.peek; f.ry = -2.35; f.a.group.rotation.y = f.ry + zn('grave').ang; f.a.play('dig', .4); look('grave', [px + 1.9, 1.62, pz - 1.75], [px + .25, .30, pz + .15], 46, { k: 2.2, par: .5 }); say('', '你接過另一把鐵鍬，跟孟婆子一起往下挖。'); for (let i = 0; i < 3; i++) { SND.one('dig1'); await sleep(950); }
    const c = rnd() < .3 ? E.story.clue() : '', coin = !c && rnd() < .57; if (!bits) { const M = X.mats(), mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; }; bits = { tag: mk(new THREE.BoxGeometry(.13, .30, .018), M.rail), bag: mk(new THREE.SphereGeometry(.075, 14, 10).scale(1.1, .7, .9), M.linen), bone: new THREE.Group() }; for (let i = 0; i < 5; i++) { const o = mk(new THREE.CapsuleGeometry(.013, .12 + .03 * (i % 3), 4, 8), M.slab); o.position.set((i - 2) * .06, .01 * (i % 2), .03 * Math.sin(i * 3)); o.rotation.set(0, i * 1.3, HP); bits.bone.add(o); } }
    const o = c ? bits.tag : coin ? bits.bag : bits.bone, p = vec('grave', px + .70, .10, pz - .62); o.position.copy(p); o.rotation.set(c ? -HP + .25 : 0, zn('grave').ang + 2.4, 0); E.pl.sc.sc.add(o); pk.position.copy(p).add(V(.2, .9, .3)); pk.distance = 3; pk.intensity = 3; look('grave', [px + 1.55, 1.05, pz - 1.30], [px + .70, .02, pz - .62], 34, { k: 2.2, par: .3 }); SND.one(coin ? 'coin' : 'stick'); await sleep(500); await say('', c ? T.digClue : coin ? T.digCoins : T.digNone, true); if (c) { await say('線索', E.story.T.master.clueIntro.replace('線索簿', '住客簿'), true); await say('', c, true); } if (coin) { G.coins += 15; E.hud(); }
    o.removeFromParent(); pk.intensity = 0; pk.distance = 2.6; f.a.play('idle', .5); f.ry = HILL.meng[2]; f.a.group.rotation.y = f.ry + zn('grave').ang; face('grave', 1.45, .14, 1.27, .11);
  }
  // 真相：孟婆子提著燈，帶你到最深處的老槐樹下
  const B = ground(0, 14), TREE = [[1.75, B + 1.70, 10.3], [-.45, B + .95, 13.9], 50];
  async function visit() {
    const C = E.truth.T.grave, tr = E.truth.state; await dark('grave', TREE, async ({ lamp }) => {
      const f = folk.grave, a = f?.a, p0 = a?.group.position.clone(), r0 = a?.group.rotation.y; if (a) { a.group.visible = true; a.group.position.copy(vec('grave', -.75, B, 12.75)); a.group.rotation.y = 2.75 + zn('grave').ang; a.play('lamp', 0); a.look = X.cp; } lamp(5, -1.0, B + .95, 12.35, 0xffb468, 4.5); look('grave', [1.35, B + 1.62, 10.9], TREE[1], 48, { k: .2, par: .6 });
      await L(C.slice(0, 1)); look('grave', [.75, B + 1.15, 11.75], [.30, B + .34, 13.6], 42, { k: .8, par: .5 }); await L(C.slice(1, 2)); look('grave', [-.15, B + 1.40, 11.05], [-.70, B + 1.14, 12.75], 38, { k: .9, par: .5 }); await L(C.slice(2, 5)); look('grave', [.55, B + 1.55, 11.0], [-1.0, B + .35, 13.6], 46, { k: .6 }); await L(C.slice(5, 6)); look('grave', [-.15, B + 1.40, 11.05], [-.70, B + 1.14, 12.75], 38, { k: .9, par: .5 }); await L(C.slice(6)); const q = g().ppl.qin; await say('', q?.st === 'in' && !q.fake && !q.known ? E.truth.T.graveAfter : '（回客棧去，好好睡一覺。）', true); tr.grave = g().day; if (a) { a.group.position.copy(p0); a.group.rotation.y = r0; a.look = null; a.play('idle', 0); f.mv = 'idle'; } place(.5, 11.9); }, 'town:elegy:day', false); return end('grave', HILL.tomb[0], B + .6, HILL.tomb[1]);
  }
  const place = (x, z) => { const p = zn('grave').w(x, z); E.F.x = p.x; E.F.z = p.z; lift(); };
  async function tomb() { E.begin(); look('grave', [.75, B + 1.15, 11.75], [.30, B + .34, 13.6], 42, { k: 2, par: .5 }); await say('', E.truth.T.grave[1][1], true); return end('grave', HILL.tomb[0], B + .5, HILL.tomb[1]); }
  // 樹根底下的腰牌
  let plate = null; async function tag() {
    if (g().ap < 1) { toast('今天沒有力氣了。'); return; } E.begin(); E.spend(); const [x, z] = HILL.root, pk = E.pl.sc.peek, o = plate ||= (() => { const M = X.mats(), q = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.085, .13, .008), new THREE.MeshStandardMaterial({ color: 0x86a37c, roughness: .55, metalness: .25, emissive: 0x2c3a26 })), r = new THREE.Mesh(new THREE.TorusGeometry(.012, .004, 6, 14), M.iron); r.position.y = .073; q.add(b, r); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(.030, .004, .002), M.hole); s.position.set(0, .035 - i * .022, .005); q.add(s); } return q; })(); look('grave', [x + .75, B + 1.35, z - 1.35], [x, B + .02, z], 42, { k: 2, par: .4 }); for (let i = 0; i < 3; i++) { SND.one('dig1'); await sleep(800); } o.position.copy(vec('grave', x + .06, B + .06, z - .14)); o.rotation.set(-HP + .3, zn('grave').ang + .5, 0, 'YXZ'); E.pl.sc.sc.add(o); pk.position.copy(vec('grave', x + .4, B + .9, z - .6)); pk.distance = 3; pk.intensity = 3.2; look('grave', [x + .28, B + .62, z - .62], [x + .06, B + .03, z - .14], 34, { k: 1.8, par: .3 }); SND.one('stick'); await say('', E.truth.T.relicTag, true); E.truth.state.tag = 1; o.removeFromParent(); pk.intensity = 0; pk.distance = 2.6; return end('grave', x, B + .2, z);
  }
  // 趁天色暗，挖開沒有名字的墳
  let box = null; async function bare() {
    const G = g(), t = st(); if (t.bare) { toast('那座墳已經挖開過了。'); return; } if (G.ap < 1) { toast('今天沒有力氣了。'); return; } t.bare = t.out = 1; E.spend(); const [x, z] = HILL.bare, y = ground(0, z), c = rnd() < .6 ? E.story.clue() : '', fol = rnd() < .35; await dark('grave', [[x - 1.5, y + 1.60, z - 1.7], [x, y + .25, z + .4], 48], async ({ hand, sc }) => {
      hand(18, x - 1.2, y + 1.7, z - 1.4, x + .1, y, z + .8); for (let i = 0; i < 3; i++) { SND.one('dig1'); await sleep(900); } await fade(1, .35); const o = box ||= coffin(X.mats()); o.position.copy(vec('grave', x, y + .02, z + .55)); o.rotation.y = zn('grave').ang - .2; sc.add(o); view(at('grave', x - 1.15, y + 1.75, z - .70), at('grave', x + .25, y + .18, z + .60), 46, { cut: 1, par: .4 }); SND.one('gate', null, 0, 0, .5); await fade(0, .5); if (c) { look('grave', [x - .25, y + 1.62, z - .25], [x + .72, y + .50, z + .62], 40, { k: .9, par: .3 }); SFX.sting(); await say('', T.nightDigClue, true); await say('線索', E.story.T.master.clueIntro.replace('線索簿', '住客簿'), true); await say('', c, true); } else await say('', T.nightDigNone, true); o.removeFromParent();
      if (fol) { const w = sit(sc); w.position.copy(vec('grave', -.35, 0, 7.4)); w.rotation.y = zn('grave').ang + Math.atan2(x - .35, z - 7.4); view(at('grave', x - 1.0, y + 1.5, z - .9), at('grave', -.2, .95, 7.2), 38, { cut: 1, par: .3 }); hand(16, x - 1.1, y + 1.5, z - 1.0, -.35, .9, 7.4); await sleep(1500); hand(0); SFX.jolt(); await sleep(420); w.removeFromParent(); hand(11, x - 1.1, y + 1.5, z - 1.0, -.35, .5, 7.4); G.bold = G.day; await say('', T.followed, true); } }, 'town:grave:dusk'); return end('grave', x, y + .4, z);
  }

  // ---------- 衙門側門 ----------
  const slit = document.createElement('div'); $('c').after(slit); slit.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;transition:opacity .8s;background:linear-gradient(90deg,#000 0,#000 38%,#0009 41.5%,#0000 44%,#0000 55%,#0009 57.5%,#000 61%,#000 100%)';
  let clerk = null; const sit = sc => { clerk ||= wraith(X.mats()); clerk.position.copy(vec('yamen', 0, .02, 11.52)); clerk.rotation.y = Math.PI + zn('yamen').ang; sc.add(clerk); return clerk; }, LAMP = [.62, 1.72, 10.62];
  async function peek() {
    const t = st(); if (t.peek) { toast('門縫裡一片漆黑。'); return; } t.peek = 1; const i = rnd() * T.peek.length | 0; await dark('yamen', [[.35, 1.35, 2.4], [0, 1.15, 10.8], 34], async ({ lamp, sc }) => {
      slit.style.opacity = 1; const w = sit(sc); lamp(4.5, ...LAMP); look('yamen', [.18, 1.42, 4.4], [0, 1.18, 10.8], 30, { k: .35, par: .5 }); let n = 0; const iv = setInterval(() => { if (++n < 9) SND.one('stamp', null, 0, 0, .4); }, 850); await sleep(1400); await say('', T.peek[i], true); clearInterval(iv); if (i === 2) { lamp(0); SFX.jolt(); await sleep(600); } slit.style.opacity = 0; w.removeFromParent(); }, 'town:yamen:dusk'); return end('market', 7, 1.3, SIDE.yamen - 1.5);
  }
  // 案上攤開的帳冊和一疊告示
  let papers = null; const desk = sc => { if (!papers) { const M = X.mats(), q = papers = new THREE.Group(), m = (g, mt, x, y, z, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, mt); o.position.set(x, y, z); o.rotation.set(0, ry, rz); o.castShadow = o.receiveShadow = true; q.add(o); return o; }, pg = new THREE.BoxGeometry(.17, .008, .25), page = M._page ||= new THREE.MeshStandardMaterial({ color: 0xd8c9a2, roughness: .9 }), ink = M._inkp ||= new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: .9 }); m(new THREE.BoxGeometry(.37, .012, .27), M.indigo, 0, .006, 0); for (const s of [-1, 1]) { m(pg, page, s * .086, .018, 0, 0, s * .05); for (let i = 0; i < 6; i++) { const n = 3 + (i * 7 + s) % 4; for (let k = 0; k < n; k++) m(new THREE.BoxGeometry(.008, .001, .014 + .006 * ((k * 5 + i) % 3)), ink, s * .086 - .062 + i * .025, .0245 + s * (i - 2.5) * .00125 * s, -.095 + k * .032); } } for (let i = 0; i < 9; i++) m(new THREE.BoxGeometry(.25, .003, .34), page, -.46, .003 + i * .0035, .0, .10 * Math.sin(i * 2.3)); for (let i = 0; i < 5; i++) for (let k = 0; k < 7 - i % 2; k++) m(new THREE.BoxGeometry(.012, .001, .020), ink, -.46 - .08 + i * .036, .0345, -.12 + k * .036, .10 * Math.sin(8 * 2.3)); m(new THREE.BoxGeometry(.05, .001, .05), M.waxr, -.41, .0350, .12, .2); } papers.position.copy(vec('yamen', .18, 1.385, 10.53)); papers.rotation.y = Math.PI + zn('yamen').ang + .12; sc.add(papers); return papers; };
  // 真相：推開衙門，看見寫告示的人
  async function office() {
    if (g().ap < 2) { toast('今天沒有力氣做這件事了。'); return; } E.spend(2); const Y = E.truth.T.yamen; await dark('yamen', [[.2, 1.5, 1.15], [0, 1.2, 9], 48], async ({ lamp, hand, sc }) => {
      SND.one('gate', null, 0, 0, .6); const w = sit(sc); lamp(4.5, ...LAMP); hand(9, .3, 1.3, 1.2, 0, .6, 8); look('yamen', [.15, 1.52, 3.6], [0, 1.2, 10.5], 44, { k: .45, par: .6 }); await say('', Y[0][1], true); look('yamen', [.10, 1.62, 7.1], [0, 1.30, 11.2], 40, { k: .6, par: .5 }); hand(9, .3, 1.4, 5.4, 0, .8, 11); await say('', Y[1][1], true); SFX.sting(); look('yamen', [.05, 1.78, 8.9], [0, 1.55, 11.5], 30, { k: 1.2, par: .4 }); await sleep(500); await say('', Y[2][1], true); await say(Y[3][0], Y[3][1], true);
      lamp(0); hand(0); SFX.jolt(); SND.one('incense'); await sleep(1100); w.removeFromParent(); const o = desk(sc); lamp(4.2, .55, 1.95, 10.2); hand(8, .1, 1.9, 9.1, .2, 1.3, 10.8); look('yamen', [.30, 2.12, 9.92], [.38, 1.12, 10.72], 44, { cut: 1, par: .4 }); SND.one('paper'); await say('', Y[4][1], true); await say('', E.truth.T.sawAfter, true); E.truth.state.saw = 1; o.removeFromParent(); }, 'town:yamen:dusk'); return end('market', 7, 1.3, SIDE.yamen - 1.5);
  }
  return { stage, clear, tick, spots, folk, bare, visit, office, trial, peek, lot, incense, dark };
}
