// 黑子：第二天起躲在後院柴堆旁。收留之後會跑來迎你，夜裡能牽去叩門的人面前聞一聞
import * as THREE from 'three';
import D from './errand_data.js';
import { loadActor } from './actor.js';
import { note, isIn, here, fakesIn } from './day.js';
import { tip } from './tips.js';
import SND from './sound.js';

const S = D.dog, HOME = [2.72, 4.62, -2.55], rnd = Math.random, V = (x, y, z) => new THREE.Vector3(x, y, z), sleep = ms => new Promise(r => setTimeout(r, ms)), plain = t => t.replace(/（心神[^）]*）/g, ''), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HINT = '後院傳來幾聲低低的嗚咽，斷斷續續的。\n好像有什麼東西，縮在柴堆底下。';

export function makeDog(E) {
  const { X } = E, { say, acts, view, SFX, P, st } = X, g = () => E.G, alive = () => !!g()?.dog?.alive, corpse = () => g()?.dog && !g().dog.alive && g().dog.dead === g().day, here1 = () => alive() || corpse() || !g().dog && g().day >= S.dayFound;
  let d = null, tok = 0; async function stage(night) {
    if (d || !here1()) return; const my = ++tok; let a; try { a = await loadActor('heizi', X.texCap()); } catch (e) { console.error(e); return; } if (my !== tok) return; const z = E.zn('yard'), p = z.w(HOME[0], HOME[1]); X.put(E.pl.sc.sc, a); a.group.position.set(p.x, 0, p.z); a.group.rotation.set(0, HOME[2] + z.ang, 0); a.play(corpse() ? 'dead' : 'lie', 0); a.glow(night ? .12 : 2.7); d = { a, pos: a.group.position, home: p, yaw: HOME[2] + z.ang, m: 'home', night, w: 0 };
  }
  function clear() { tok++; if (!d) return; X.drop(d.a); d.a.group.removeFromParent(); d.a.group.rotation.set(0, 0, 0); d = null; }
  const go = (x, z) => { const n = E.navs.dn, r = n.route(d.pos, n.push({ x, z }, .22)); return r && r.length > 1 ? r.slice(1) : null; }, rest = () => { d.path = null; d.a.play('lie', .5); d.m = 'home'; };
  function tick(dt) {
    if (!d) return; const a = d.a, F = E.F; a.group.visible = E.W.vis.has('yard') && !E.cut; if (!a.group.visible || d.busy) return; const dist = Math.hypot(F.x - d.pos.x, F.z - d.pos.z), yard = E.whereN() === 'yard' && E.live, me = alive() && !d.night; a.look = me && dist < 4 && d.m !== 'home' ? E.eye : null; a.lookK = 4; a.lookMax = 1.0; if (!me) return;
    if (d.m === 'home' && yard && dist < 5.2 && dist > 1.5) { d.path = go(F.x + (d.pos.x - F.x) / dist * 1.15, F.z + (d.pos.z - F.z) / dist * 1.15); if (d.path) { d.m = 'come'; if (!d.hi) { d.hi = 1; SND.one('pant', d.pos.x, .5, d.pos.z, .7); } } }
    else if (d.m === 'sit') { d.w = dist > 2.6 || !yard ? d.w + dt : 0; if (d.w > 1.2) { d.w = 0; d.m = 'home'; if (!yard || dist > 5.2) { d.path = go(d.home.x, d.home.z); d.m = d.path ? 'back' : 'home'; if (!d.path) rest(); } } }
    if (d.path) { const q = d.path[0], dx = q.x - d.pos.x, dz = q.z - d.pos.z, l = Math.hypot(dx, dz), fast = d.m === 'come' && dist > 3, v = fast ? 1.7 : .85; if (d.m === 'come' && dist < 1.25) d.path = []; else if (l < .08) d.path.shift(); else { const ty = Math.atan2(dx, dz), k = wrap(ty - d.yaw); d.yaw += k * (1 - Math.exp(-dt * 7)); const s = Math.min(l, v * dt * Math.max(.15, Math.cos(k))); d.pos.x += dx / l * s; d.pos.z += dz / l * s; if (d.g !== fast || a.move !== (fast ? 'run' : 'walk')) { d.g = fast; a.gait(fast ? 'run' : 'walk', v); } } if (!d.path.length) { d.path = null; if (d.m === 'back') { rest(); d.turn = HOME[2] + E.zn('yard').ang; } else { d.m = 'sit'; a.play('sit', .4); } } }
    const t = d.m === 'sit' ? Math.atan2(F.x - d.pos.x, F.z - d.pos.z) : d.m === 'home' ? d.turn : null; if (t != null) d.yaw += wrap(t - d.yaw) * (1 - Math.exp(-dt * 3.5)); a.group.rotation.y = d.yaw;
  }
  const circles = () => d && E.W.vis.has('yard') ? [['c', d.pos.x, d.pos.z, .20]] : [];
  function spots() { if (E.whereN() !== 'yard' || !d || d.night) return []; const o = (n, v, act, y) => [{ id: 'dog', n, v, pos: V(d.pos.x, y, d.pos.z), r: .42, at: E.navs.dn.push({ x: d.pos.x + Math.sin(d.yaw) * .9, z: d.pos.z + Math.cos(d.yaw) * .9 }, .3), lv: 'dn', act }]; if (corpse()) return o('黑子', '看看', body, .15); if (!g().dog) return o('柴堆底下', '好像有動靜', found, .28); return o('黑子', g().dog.pet === g().day ? '（今天摸過了）' : S.petLabel, pet, d.m === 'home' ? .25 : .5); }
  // 鏡頭蹲低，看著牠；s 偏一邊、r 距離
  const cam = (h, y, r = 1.35, s = .45, f = 42, o = {}) => { const n = [Math.sin(d.yaw), Math.cos(d.yaw)]; view([d.pos.x + n[0] * r + n[1] * s, h, d.pos.z + n[1] * r - n[0] * s], [d.pos.x + n[0] * .12, y - (y < .3 ? .24 : .07), d.pos.z + n[1] * .12], f, { k: 2.6, par: .4, sway: .5, ...o }); }, light = i => { const k = E.pl.sc.peek, n = [Math.sin(d.yaw), Math.cos(d.yaw)]; k.position.set(d.pos.x + n[0] * 1.1 - n[1] * .7, 1.2, d.pos.z + n[1] * 1.1 + n[0] * .7); k.distance = 3.6; k.intensity = i; }, end = () => { d.busy = 0; light(0); E.pl.sc.peek.distance = 2.6; return E.end1({ pos: V(d.pos.x, .5, d.pos.z), n: '' }); };
  async function found() {
    E.begin(); d.busy = 1; const a = d.a; light(3.4); cam(.95, .16); SND.one('whine', d.pos.x, .3, d.pos.z, 1.2); const l = E.cond(S.found).split('\n'); await say('', l[0], true); a.play('sit', .8); cam(.85, .42, 1.5, .4); await say('', l.slice(1).join('\n').replace('叩門時可以', '夜裡叩門時可以'), true);
    a.play('bark', .25); SFX.sting(); SND.one('growl', d.pos.x, .4, d.pos.z, 1); SND.one('bark', d.pos.x, .5, d.pos.z, 1.1); cam(1.15, .50, 1.75, .35); const b = E.cond(E.truth.T.dogLine).split('\n'); await say('', b[0], true); a.play('sit', .6); await say('', b.slice(1).join('\n'), true); g().dog = { d: g().day, alive: 1 }; E.truth.clue('dog'); tip('dog'); d.m = 'sit'; return end();
  }
  async function pet() {
    const G = g(); E.begin(); d.busy = 1; d.path = null; const a = d.a; a.look = null; light(3); if (G.dog.pet === G.day) { cam(.9, d.m === 'home' ? .2 : .5); await say(S.tag, S.petDone, true); return end(); } if (d.m === 'home') { a.play('sit', .6); d.m = 'sit'; } d.yaw = d.a.group.rotation.y; cam(.92, .52, 1.12, .34, 40); await sleep(500); a.play('pet', .4); SND.one('pant', d.pos.x, .5, d.pos.z, .8); await say('', '黑子抬起頭看你，尾巴在地上掃了兩下。', true); G.dog.pet = G.day; if (G.uneasy !== G.day) G.calm = G.day; await say('', plain(S.pet) + (G.calm === G.day ? '\n（今晚不會做噩夢。）' : ''), true); a.play('sit', .5); return end();
  }
  async function body() { E.begin(); d.busy = 1; light(2.4); cam(1.25, .05, 1.2, .5); await say('', S.poison.split('\n').slice(1).join('\n'), true); return end(); }

  // ---------- 夜裡叩門：牽來聞 ----------
  const label = () => alive() ? { t: g().sniff === g().day ? `${S.label}（聞過了）` : S.label, off: g().sniff === g().day } : null;
  async function sniff(p) {
    const G = g(), R = st.street; G.sniff = G.day; acts([]); let a; try { a = await loadActor('heizi', X.texCap()); } catch (e) { console.error(e); X.toast('黑子不肯過來。'); G.sniff = -1; return; } X.put(R.sc, a); const o = a.group, A = V(1.15, 0, 2.1), B = V(.50, 0, -.66); o.position.copy(A); o.rotation.set(0, Math.atan2(B.x - A.x, B.z - A.z), 0); a.glow(2.7); a.look = null; view([-.42, 1.50, 1.62], [.16, .50, -1.05], 54, { k: 2.2, par: .6 }); say('', '你把黑子牽到門前。'); a.gait('walk', .95); const y0 = o.rotation.y, y1 = Math.atan2(-B.x * .75, -1.0); await X.tween(2.4, k => { o.position.lerpVectors(A, B, k); o.rotation.y = y0 + wrap(y1 - y0) * k; }, k => k); a.walk = 0; p.f.look = a.headAt(V(0, 0, 0)).clone(); a.play('sniff', .35); SND.one('sniff', null, 0, 0, .9); await sleep(1500); SND.one('sniff', null, 0, 0, .7); await sleep(1100);
    const bark = p.fake ? rnd() < S.accuracy : rnd() < S.falseBark; if (bark) { a.play('bark', .15); SFX.jolt(); SND.one('bark', null, 0, 0, 1); const z0 = p.f.group.position.z; X.tween(.4, k => p.f.group.position.z = z0 - .16 * k); setTimeout(() => SND.one('growl', null, 0, 0, .8), 1900); await say('', S.bark, true); note(p, S.barkNote); X.tween(.6, k => p.f.group.position.z = z0 - .16 * (1 - k)); } else { a.play('idle', .4); await say('', S.quiet, true); }
    p.f.look = X.cp; X.hideDialog(); a.gait('walk', .95); const y2 = o.rotation.y; X.tween(1.6, k => { o.position.lerpVectors(B, A, k); o.rotation.y = y2 + wrap(y0 + Math.PI - y2) * Math.min(1, k * 2.4); }, k => k).then(() => { X.drop(a); o.removeFromParent(); o.rotation.set(0, 0, 0); a.walk = 0; });
  }
  // 清晨：有人餵了牠；或是還沒發現牠，聽見聲音
  function dawn(G) { if (G.dog?.alive && fakesIn(G).length && rnd() < S.poisonChance) { G.dog.alive = 0; G.dog.dead = G.day; return [S.poison.split('\n')[0]]; } if (!G.dog && G.day >= S.dayFound && G.dogHint !== G.day) { G.dogHint = G.day; return [HINT]; } return []; }
  return { stage, clear, tick, spots, circles, found, pet, sniff, label, dawn, get d() { return d; }, get alive() { return alive(); } };
}
