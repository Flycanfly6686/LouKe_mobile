// 託付：每個人心裡放不下的一件事。台詞與步驟來自原作（day_data.js 的 quests），這裡管條件、地點、道具、演出和回報
import * as THREE from 'three';
import S from './day_data.js';
import { loadActor } from './actor.js';
import { questProp, nightify } from './rooms.js';
import { UPY, STATIONS } from './world.js';
import { tip } from './tips.js';

const TIP = 1;   // 好感到 1 就會開口（原作是 2；這裡只有三天）
// 要去某個地方做的步驟：at 站的位置，pos 東西在哪裡。room2 用房間自己的座標
const SPOT = {
  shen1: ['yard', [-3.75, .3, -2.55], [-3.15, -2.0]], zhou1: ['yard', [-1.15, .8, -4.75], [-1.2, -3.7]], he1: ['yard', [3.9, .6, 4.55], [2.85, 4.4]], tou1: ['yard', [-2.45, .12, -3.75], [-1.95, -3.3]], gu1: ['woodshed', [-1.76, .5, 1.1], [-1.2, .8]], ye1: ['room2', [-2.5, .85, 1.45], [-1.3, 1.45]],
  han1: ['hall', [3.45, 1.15, -3.9], [2.7, -3.9]], doctor2: ['hall', [3.45, 1.15, -3.9], [2.7, -3.9]], liu2: ['hall', [-.35, 1.0, -3.35], [.35, -2.5]], qin1: ['kitchen', [-.78, 1.0, -2.68], [-.78, -1.72]], qin2: ['hall', [-1.75, .9, -1.9], [-.7, -1.2]]
};
// 東西擺在哪裡：[地點, 種類, 位置, 轉向, 什麼時候看得到]
const PROPS = [
  ['yard', 'tomb', [-3.75, 0, -2.55], .5, q => q('shen') >= 2], ['yard', 'hole', [-2.45, 0, -3.75], .4, q => q('tou') >= 2], ['yard', 'salt', [3.1, 0, 3.55], .3, q => q('he') === 1], ['room2', 'dress', [-2.5, .77, 1.45], .2, q => q('ye') === 1],
  ['hall', 'mask', [3.55, 1.72, -2.76], 0, q => q('gu') >= 3], ['hall', 'birds', [-2.1, .79, -5.05], .1, q => q('tou') >= 4]
];
const crowd = [[0, -.35], [1, .35], [2, -.2], [3, .3], [4, -.4]].map(([i]) => { const s = STATIONS[i]; return [s.x, s.z]; });
// 完成時的一幕：at 地點、cast [人, x, z, 面向, 動作]、cam [從, 看, 視角, 慢慢移到]、on 'choice' 表示選完才演、only 只在選第幾個時演
const L0 = [-.62, -3.35], VIG = {
  su: { at: 'hall', on: 'choice0', cast: [['su', -.35, -3.35, .15, 'play']], cam: [[1.05, 1.35, -1.35], [-.3, .92, -3.35], 38, [.55, 1.2, -1.75]] },
  shen: { at: 'yard', night: [-3.9, 1.5, -1.5], cast: [['shen', -2.95, -2.7, -1.15, 'idle']], cam: [[-3.75, 1.65, .15], [-3.4, .72, -2.6], 42, [-3.7, 1.5, -.35]] },
  yun: { at: 'hall', cast: [['yun', -.35, -3.35, .5, 'idle']], cam: [[.42, 1.52, -2.35], [-.33, 1.36, -3.35], 34, [.28, 1.5, -2.5]] },
  ye: { at: 'room2', cast: [['ye', -1.45, .8, -1.5, 'sew']], cam: [[-2.8, 1.35, -.35], [-1.5, .92, .75], 42, [-2.7, 1.28, -.15]] },
  gu: { at: 'hall', cast: [['gu', -.35, -3.35, .2, 'scarve']], cam: [[.9, 1.3, -1.6], [-.3, .9, -3.35], 38, [.6, 1.2, -1.95]] },
  chen: { at: 'kitchen', cast: [['chen', -1.35, .55, .75, 'fear2']], cam: [[.55, 1.5, 2.3], [-1.3, 1.0, .5], 42, [.2, 1.4, 2.0]] },
  wang: { at: 'hall', cast: [['wang', 2.3, -3.1, 1.1, 'read']], cam: [[3.0, 1.55, -.9], [2.3, 1.15, -3.1], 40, [2.95, 1.45, -1.3]] },
  yagu: { at: 'kitchen', cast: [['yagu', .95, -1.0, .35, 'write']], cam: [[1.7, 1.5, 1.05], [.95, 1.1, -1.0], 40, [1.6, 1.4, .7]] },
  zhou: { at: 'up', on: 'choice', only: 0, cast: [['zhou', 4.0, -7.0, 2.1, 'palms'], ['mother', 4.85, -7.65, -.75, 'look']], cam: [[5.0, 4.95, -5.1], [4.35, 4.35, -7.3], 46, [4.95, 4.85, -5.5]] },
  mother: { at: 'hall', cast: [['mother', 2.13, -1.57, .1, 'lull']], cam: [[1.1, 1.45, .55], [2.1, 1.0, -1.5], 40, [1.2, 1.35, .2]] },
  han: { at: 'hall', cast: [['han', 2.5, -3.75, -.55, 'rest']], cam: [[1.35, 1.6, -1.95], [2.55, 1.25, -3.75], 42, [1.5, 1.55, -2.2]] },
  qian: { at: 'hall', cast: [['qian', -.35, -3.35, .25, 'peer']], cam: [[.75, 1.35, -1.75], [-.33, .98, -3.35], 38, [.55, 1.3, -1.95]] },
  doctor: { at: 'hall', cast: [['doctor', 2.45, -3.75, -.4, 'pain']], cam: [[1.4, 1.55, -1.7], [2.4, 1.2, -3.7], 40, [1.5, 1.5, -2.0]] },
  liu: { at: 'hall', crowd: 5, cast: [['liu', -.35, -3.35, -.1, 'tell']], cam: [[1.5, 1.95, .9], [-.5, 1.0, -3.35], 50, [.6, 1.6, -.6]] },
  he: { at: 'kitchen', cast: [['he', -1.35, .55, .75, 'rub']], cam: [[.5, 1.55, 2.3], [-1.3, 1.1, .5], 42, [.2, 1.5, 2.0]] },
  tou: { at: 'hall', prop: 'birds', cast: [['tou', -2.1, -4.42, Math.PI, 'idle']], cam: [[-1.55, 1.35, -6.4], [-2.1, .88, -4.8], 38, [-1.7, 1.25, -6.1]] },
  qin: { at: 'hall', crowd: 5, cast: [['qin', -.35, -3.1, -.1, 'idle']], cam: [[1.5, 1.95, .9], [-.5, 1.0, -3.2], 50, [.8, 1.7, -.2]] },
  afu: { at: 'yard', cast: [['afu', 2.55, 1.35, .35, 'idle'], ['yagu', 2.95, 2.3, -2.75, 'idle']], need: 'yagu', cam: [[.75, 1.55, 2.6], [2.75, 1.1, 1.85], 42, [1.0, 1.45, 2.45]] }
};

export function makeQuests(E) {
  const { X } = E, { $, st, say, acts, view, SFX, toast, fade, sleep, P, esc } = X, nm = E.nm, g0 = () => E.G, by = id => S.quests.find(q => q.id === id), Q = () => g0().quests ||= {}, qs = id => Q()[id] ||= { step: 0 }, ppl = id => g0().ppl[id], isIn = id => ppl(id)?.st === 'in', stay = id => ['in', 'locked'].includes(ppl(id)?.st), F = () => g0().flags ||= {};
  const later = id => ppl(id)?.st === 'out' && g0().order.slice(g0().day).some(l => l.includes(id));
  const loc = t => t.startsWith('loc:'), need = q => [...q.steps.slice(1).map(s => s.at).filter(l => !l.some(loc)), ...(q.needs || []).map(k => [k])];
  // 對誰（或在哪裡）現在可以推進哪一件
  function at(t) {
    return S.quests.filter(q => { const s = qs(q.id), o = ppl(q.owner), step = q.steps[s.step]; if (s.done || s.broken || !step || !step.at.includes(t) || !stay(q.owner)) return false; if (q.id === 'yagu' && F().afuYagu || q.id === 'afu' && (g0().lovers || []).includes('yagu')) return false; if (s.step === 0) return o.st === 'in' && !o.known && o.aff >= Math.min(step.minAff || 0, TIP) && need(q).every(l => l.some(stay)); return true; });
  }
  const price = s => s.cost?.coins || 0;
  // ---- 說話選單裡的選項 ----
  const options = n => n.p.st !== 'in' ? [] : at(n.id).map(q => { const s = q.steps[qs(q.id).step], c = price(s), first = qs(q.id).step === 0; return { t: `【${q.title}】${s.label}${c ? `（${c} 文）` : ''}`, c: 'yes', off: g0().coins < c || !first && g0().ap < 1, v: () => run(q, n) }; });
  // ---- 地點 ----
  function spots() {
    const l = [], G = g0(); if (!G || G.phase !== 'day') return l; for (const q of S.quests) { const s = Q()[q.id]; if (!s || s.done || s.broken || !stay(q.owner)) continue; const step = q.steps[s.step], sp = SPOT[q.id + s.step]; if (!step || !sp) continue; const [where, pos, to] = sp, r = E.places.hall?.rooms.find(r => r.id === where); if (r ? !(E.pl.id === 'hall' && r.open > .5) : E.pl.id !== where) continue;
      const w = r ? r.w(pos[0], pos[2]) : { x: pos[0], z: pos[2] }, a = r ? r.w(to[0], to[1]) : { x: to[0], z: to[1] }; l.push(s.spot?.k === s.step ? s.spot.o : hold(s, { n: `【${q.title}】`, v: step.label, g: 1, pos: E.V3(w.x, pos[1] + (r ? UPY : 0), w.z), r: .5, at: a, lv: r ? 'up' : 'dn', act: () => run(q, null) })); } return l;
  }
  const hold = (s, o) => { Object.defineProperty(s, 'spot', { value: { k: s.step, o }, enumerable: false, configurable: true, writable: true }); return o; };
  // ---- 道具 ----
  const dressed = {};
  function dress(id) {
    for (const o of dressed[id] || []) { o.removeFromParent(); o.traverse(m => m.geometry?.dispose()); } const l = dressed[id] = [], n = k => { const s = Q()[k]; return s ? s.done ? 9 : s.step : 0; }; if (!g0()) return; const r = E.places.hall?.rooms.find(r => r.id === id), par = r ? r.g : E.places[id]?.sc.sc; if (!par) return;
    for (const [w, k, p, ry, f] of PROPS) if (w === id && f(n)) { const o = questProp(X.mats(), k); o.position.set(...p); o.rotation.y = ry; par.add(o); l.push(o); }
  }
  const dressAll = () => { for (const id of ['hall', 'yard']) if (E.places[id]) dress(id); for (const r of E.places.hall?.rooms || []) if (r.ready) dress(r.id); };

  // ---- 推進一步 ----
  async function run(q, n) {
    const G = g0(), s = qs(q.id), step = q.steps[s.step], who = n?.p, owner = ppl(q.owner), first = s.step === 0, last = s.step === q.steps.length - 1, c = price(step);
    if (!n) { E.begin(); const sp = spots().find(o => o.n === `【${q.title}】`), B = sp.pos, d = E.eye.clone().sub(B).setY(0).normalize(); view([B.x + d.x * 1.5, B.y + .95, B.z + d.z * 1.5], [B.x, B.y, B.z], 46, { k: 2.6, par: .5, sway: .5 }); if (!await E.ask1('', `【${q.title}】\n${step.label}？`, [{ t: `動手（1 行動${c ? `，${c} 文` : ''}）`, off: G.coins < c, v: 1 }, { t: '等一下再說', e: 1, v: 0 }])) return E.end1(sp); acts([]); E.snd.one({ shen1: 'dig', tou1: 'dig', zhou1: 'dig', gu1: 'cloth', he1: 'cloth', ye1: 'cloth', han1: 'paper', doctor2: 'paper' }[q.id + s.step] || 'cloth'); await body(q, s, step, null, last); return E.end1(sp); }
    acts([]); if (!first) E.spend(); if (who === owner && owner.fake && !first) { s.broken = true; E.note(owner, '自己託付的事，全都忘了'); await say('', S.questForget.replace(/\{t\}/g, q.title).replace(/\{n\}/g, nm(owner)), true); return; }
    if (who !== owner && who.fake) { E.note(who, '問起別人託付的事，停了很久，什麼也答不上來'); await say('', S.questTargetFake.replace(/\{n\}/g, nm(who)), true); return; }
    await body(q, s, step, n, last); return n && !E.npcs.includes(n) ? true : undefined;
  }
  async function body(q, s, step, n, last) {
    const G = g0(), who = n?.p, v = { n: who ? nm(who) : '' }, vig = last && VIG[q.id], owner = ppl(q.owner); if (!n) E.spend(); G.coins -= price(step); let on = false; const open = async w => { if (vig && !on && !(vig.need && !isIn(vig.need))) { on = true; await show(vig); } };
    if (vig && !vig.on) await open(); await E.lines(who?.fake && step.fakeLines ? step.fakeLines : step.lines, v);
    if (step.choices) {
      const l = step.choices.filter(c => !c.needIn || isIn(c.needIn)), c = await E.ask1('', '你要怎麼回答？', l.map(c => ({ t: c.label, v: c }))); acts([]); s.choice = step.choices.indexOf(c); if (vig?.on && (vig.only === undefined || vig.only === s.choice)) { await open(); } if (c.flag) F()[c.flag] = 1; for (const [k, d] of Object.entries(c.aff || {})) if (isIn(k)) E.aff(ppl(k), d); give(c); if (c.lover) { (G.lovers ||= []).push(q.owner); setTimeout(() => toast(`${nm(owner)}把心意，留在這間樓裡了`), 2600); } if (c.lines) await E.lines(c.lines, v); for (const k of c.leave || []) if (isIn(k)) leave(k);
    }
    if (step.flag) F()[step.flag] = 1; if (step.special === 'porridge') await porridge(); if (step.after) await E.lines(step.after, v); if (on) await hide();
    s.step++; if (s.step >= q.steps.length) { s.done = true; s.day = G.day; await reward(q, s); } else toast(E.cond(step.hint).replace('{any:he,ye,yagu}', ['he', 'ye', 'yagu'].filter(isIn).map(k => P[k].name).join('、') || '樓裡的人')); dressAll();
  }
  function give(c) { const G = g0(); if (c.item?.talisman) { G.talisman += c.item.talisman; toast(`得到硃砂符 ${c.item.talisman} 張`); } if (c.item?.peach) { G.peach = (G.peach || 0) + c.item.peach; toast(`得到桃木釘 ${c.item.peach} 根`); } if (c.coins) G.coins += c.coins; if (c.fillSalt) { G.saltUp = 2; toast('往後每夜多兩份鹽'); } E.hud(); }
  function leave(id) { const p = ppl(id); p.st = 'left'; p.endDay = g0().day; for (const q of Object.values(E.places)) { const n = q.npcs.find(n => n.p === p); if (n) { q.npcs.splice(q.npcs.indexOf(n), 1); if (n.st) n.st.by = null; X.drop(n.a); n.a.group.removeFromParent(); for (const b of q.blobs) if (b[1] === n) b[0].removeFromParent(); } for (const b of q.bags) if (b.p === p) b.g.removeFromParent(); q.bags = q.bags.filter(b => b.p !== p); } }
  async function porridge() {
    const X1 = S.porridge, l = E.here(g0()), no = l.filter(p => p.fake && Math.random() < .7), yes = l.filter(p => !no.includes(p)), names = l => l.map(nm).join('、'); if (yes.length) await say('', X1.drank.replace('{names}', names(yes)), true); if (no.length) { no.forEach(p => E.note(p, X1.note)); await say('', X1.refused.replace('{names}', names(no)), true); } else await say('', X1.none, true); if (isIn('qin')) await say('', X1.after, true);
  }
  // 完成：好感、一點錢，還有一句真話——託付你的人一定是活人，他說的可以信
  const COIN = { han: 50, zhou: 30, afu: 47, he: 30, doctor: 30, qian: 30, tou: 20, mother: 20, qin: 0 };
  async function reward(q, s) {
    const G = g0(), o = ppl(q.owner), c = q.id === 'he' && s.choice ? 0 : COIN[q.id] || 0; G.coins += c; if (c) E.snd.one('coin'); if (isIn(q.owner)) E.aff(o, 2); E.hud(); await say('', `【${q.title}】完成了。${c ? `\n得到 ${c} 文。` : ''}`, true); if (!isIn(q.owner)) return; const f = E.pick(E.here(G).filter(p => p.fake && p !== o && !p.known)), mute = q.owner === 'yagu';
    if (f) { const t = E.pick(S.askAboutFake.filter(x => !mute || !/說話/.test(x))).replace(/\{b\}/g, nm(f)); E.note(f, `${nm(o)}私下告訴你：${mute ? '這個人的臉不對' : t}`); await say(mute ? '' : nm(o), mute ? `啞姑拉住你，在紙上畫了一張臉，寫上「${nm(f)}」，\n然後用炭筆，把那張臉整個塗黑。` : `「掌櫃的，有件事我只跟你說。」\n${t}`, true); } else await say(mute ? '' : nm(o), mute ? '啞姑在紙上畫了一屋子的人，每一個都有臉。\n她指了指畫，對你點點頭。' : '「掌櫃的，我這幾天一直在看。\n……樓裡現在，都是活人。」', true);
  }

  // ---- 演出：換到那個地方，把人擺好，鏡頭慢慢推 ----
  let saved = null;
  async function show(v) {
    await fade(1, .45); X.hideDialog(); E.cut = true; X.hold(3); const hall = ['hall', 'up', 'room2'].includes(v.at), q = E.place(hall ? 'hall' : v.at), room = v.at === 'room2' && q.rooms.find(r => r.id === 'room2'), y = room || v.at === 'up' ? UPY : 0; saved = { sc: E.pl.sc, vis: [], back: [], add: [], C: { p: X.C.p.clone(), l: X.C.l.clone(), f: X.C.f, par: X.C.par, sway: X.C.sway, k: X.C.k }, room: null, q };
    for (const pl of Object.values(E.places)) for (const n of pl.npcs) { saved.vis.push([n.a.group, n.a.group.visible]); n.a.group.visible = false; for (const b of pl.blobs) b[0].visible = false; } for (const s of q.stools || []) { saved.vis.push([s, s.visible]); s.visible = true; }
    if (room) { saved.room = [room, room.open]; st.hall.lightRoom(room); room.set(1); } const cast = v.cast.filter(c => ppl(c[0]) && isIn(c[0])).map(c => { if (!room) return c; const w = room.w(c[1], c[2]); return [c[0], w.x, w.z, c[3] - Math.PI / 2, c[4]]; });
    if (v.crowd) for (const p of E.here(g0()).filter(p => !cast.some(c => c[0] === p.id)).slice(0, v.crowd)) { const i = cast.length - v.cast.length, s = STATIONS[i]; if (s) cast.push([p.id, s.x, s.z, s.ry, 'sit']); }
    for (const [id, x, z, ry, mv] of cast) { let a; try { a = await loadActor(id, X.texCap()); } catch { continue; } const pl = Object.values(E.places).find(p => p.npcs.some(n => n.a === a)), n = pl?.npcs.find(n => n.a === a), gr = a.group; if (n) { saved.back.push({ a, parent: gr.parent, p: gr.position.clone(), r: gr.rotation.y, m: a.move, drop: pl !== E.pl }); if (pl !== E.pl) X.keep(a); } else { X.put(q.sc.sc, a); saved.add.push(a); } q.sc.sc.add(gr); gr.position.set(x, y, z); gr.rotation.set(0, ry, 0); gr.visible = true; a.look = null; a.walk = 0; a.play(a.len(mv) ? mv : 'idle', 0); a.glow(v.night ? 1.25 : 1.95); if (mv === 'sit') { const s = (q.seats || []).findIndex(s => Math.hypot(s.x - x, s.z - z) < .1); if (s >= 0 && q.stools[s]) q.stools[s].visible = false; } }
    if (v.at === 'yard') dress('yard'); if (v.prop) { const o = questProp(X.mats(), v.prop), p = PROPS.find(p => p[1] === v.prop); if (!(dressed.hall || []).length) { o.position.set(...p[2]); o.rotation.y = p[3]; q.sc.sc.add(o); saved.prop = o; } } if (v.night) { const key = nightify(X.mats(), q.sc, true); key.position.set(...v.night); key.target.position.set(v.cast[0][1], .6, v.cast[0][2]); if (hall) q.sc.hand = 30; else key.intensity = 30; q.sc.peek.position.set(...v.night); q.sc.peek.distance = 5; q.sc.peek.intensity = 3.2; saved.night = q.sc; }
    const W = a => { if (!room) return a; const w = room.w(a[0], a[2]); return [w.x, a[1] + UPY, w.z]; }, [p, l, f, to] = [W(v.cam[0]), W(v.cam[1]), v.cam[2], W(v.cam[3])]; $('hud').classList.remove('on'); { const sad = ['shen', 'wang', 'chen', 'qian', 'doctor', 'tou', 'han'].some(k => VIG[k] === v); E.snd.where(room ? 'room1' : v.at); E.snd.tune(v === VIG.su ? 'quiet' : `town:${sad ? 'elegy' : 'vow'}:day`); E.cast = cast.map(c => ({ id: c[0], p: ppl(c[0]), mode: 'at', pos: { x: c[1], y, z: c[2] }, a: { move: c[4] } })); } X.setCur(q.sc); view(p, l, f, { cut: 1, par: .5, sway: .5 }); await sleep(60); view(to, l, f, { k: .22, par: .5, sway: .5 }); await fade(0, .8);
  }
  async function hide() {
    if (!saved) return; const s = saved; saved = null; await fade(1, .45); X.hideDialog(); if (s.night) nightify(X.mats(), s.night, false); if (s.prop) s.prop.removeFromParent(); for (const b of s.back) { b.parent ? b.parent.add(b.a.group) : b.a.group.removeFromParent(); b.a.group.position.copy(b.p); b.a.group.rotation.set(0, b.r, 0); b.a.play(b.m, 0); b.a.glow(1.95); if (b.drop) X.drop(b.a); } for (const a of s.add) { X.drop(a); a.group.removeFromParent(); } for (const [o, v] of s.vis) o.visible = v; if (s.room) s.room[0].set(s.room[1]);
    X.setCur(s.sc); view([s.C.p.x, s.C.p.y, s.C.p.z], [s.C.l.x, s.C.l.y, s.C.l.z], s.C.f, { cut: 1, par: s.C.par, sway: s.C.sway }); E.cut = false; E.cast = null; E.snd.place(E.pl.id, false, g0().half); $('hud').classList.add('on'); await fade(0, .5);
  }

  // ---- 頭上的記號、住客簿、隔天與結局 ----
  const pool = []; function marks(seen, head, put) {
    let k = 0; if (seen && g0()?.phase === 'day') for (const n of E.npcs) { if (k >= 4 || n.p.st !== 'in' || !at(n.id).length || Math.hypot(n.pos.x - E.eye.x, n.pos.z - E.eye.z) > 9 || !seen(head(n))) continue; const el = pool[k] ||= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tag qt' })); put(el, n, qs(at(n.id)[0].id).step ? '託付' : '有事相求', .60); k++; tip('quest'); } for (; k < pool.length; k++) pool[k].classList.remove('on');
  }
  const html = () => { const l = S.quests.filter(q => { const s = Q()[q.id]; return s && (s.step > 0 || s.broken); }); return l.length ? `<h3>託付</h3><div class="res">${l.map(q => { const s = Q()[q.id], h = s.done ? '完成了。' : s.broken ? '辦不成了。' : E.cond(q.steps[s.step - 1].hint || '').replace(/樓裡的人/, ['he', 'ye', 'yagu'].filter(isIn).map(k => P[k].name).join('、') || '樓裡的人'); return `<div class="${s.done ? 'k' : ''}"><b>${esc(q.title)}</b><span>${esc(nm(ppl(q.owner)))}</span><p>${esc(h)}</p></div>`; }).join('')}</div><h3>住客</h3>` : ''; };
  // 當天完成的託付，在晚飯桌上的後續
  function after() { const o = []; for (const q of S.quests) { const s = Q()[q.id], a = S.questAfter[q.id]; if (!s?.done || s.day !== g0().day || s.told || !a) continue; if (![...a.who, ...((a.whoChoice || {})[s.choice || 0] || [])].every(isIn)) continue; s.told = 1; const t = Array.isArray(a.text) ? a.text[q.id === 'ye' ? 1 : s.choice || 0] : a.text; if (t) o.push(t.replace(/【秦：(.*?)】/g, isIn('qin') ? '$1' : '')); } return o; }
  // 清晨：要找的人不在了，事情就辦不成
  function lost(G) { const o = []; for (const q of S.quests) { const s = (G.quests ||= {})[q.id]; if (!s || s.done || s.broken || !s.step) continue; const st = id => ['in', 'locked'].includes(G.ppl[id]?.st) || G.ppl[id]?.st === 'out' && G.order.slice(G.day).some(l => l.includes(id)), l = [...q.steps.slice(s.step).map(x => x.at).filter(l => !l.some(loc)), ...(q.needs || []).map(k => [k])], m = !st(q.owner) ? [q.owner] : l.find(g => !g.some(st)); if (!m) continue; s.broken = true; o.push(S.questLost.replace(/\{t\}/g, q.title).replace(/\{n\}/g, nm(G.ppl[q.owner])).replace(/\{x\}/g, nm(G.ppl[m[0]]))); } return o; }
  function epilogues(G) {
    const ok = id => G.ppl[id]?.st === 'in' && !G.ppl[id].fake, f = G.flags || {}, lv = (G.lovers || []).filter(ok), o = []; for (const e of S.epilogues) if (e.flag && f[e.flag] && e.need.every(ok)) o.push((e.title ? `〈${e.title}〉\n` : '') + (e.lover && lv.find(k => e.lover[k]) ? e.lover[lv.find(k => e.lover[k])] : e.text)); if (f.wangGrave && ok('wang')) o.push('雨停以後，你陪王嫂去了一趟亂葬崗。\n她在一棵老槐樹下站了很久，把那顆桂花糖，埋進了土裡。'); for (const k of lv) if (S.loverEnd[k]) o.push(S.loverEnd[k]); return o.map(t => E.cond(t));
  }
  return { options, spots, dress, marks, html, after, lost, epilogues, at, run, show, hide, VIG, SPOT, PROPS, get busy() { return !!saved; } };
}
