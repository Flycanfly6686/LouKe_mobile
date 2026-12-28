// 三更巡樓：樓裡熄了燈，只剩你手上的燈籠。走動、開門、換場景借用白天的引擎（day.engine），這裡只管夜裡發生什麼事
import * as THREE from 'three';
import S from './day_data.js';
import { loadActor } from './actor.js';
import { fakesIn, here, isIn, note, makeFake } from './day.js';
import { nightMats, SLEEP, bedding, torch } from './rooms.js';
import { UPY } from './world.js';
import { rule } from './rules.js';
import { tip } from './tips.js';
import SND from './sound.js';

export const NIGHT = { first: 4, gap: 6, take: 50, wait: 48 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = Math.random, NM = { hall: '大堂', kitchen: '灶房', yard: '後院', up: '二樓走廊' };
// 事件發生的位置；ry 是大致面向，讓你從入口進來時看到側臉
const AT = { hall: { x: -.9, z: -6.6, ry: -1.35 }, kitchen: { x: -1.35, z: -1.62, ry: -2.15 }, yard: { x: -.42, z: .1, ry: 1.95 }, up: { x: 3.95, z: -3.4, ry: -Math.PI / 2 } };
const HEAR = { peel: ['rip', '布料撕開的聲音'], take: ['drag', '拖東西的聲音'], hall: ['step', '走動的聲音'], kitchen: ['bowl', '碗筷碰撞的聲音'], yard: ['water', '打水的聲音'], up: ['cough', '咳嗽的聲音'] };

export function makeNight(E) {
  const { X, F } = E, { $, st, say, acts, view, SFX, toast, sleep, fade, cam, P } = X; let N = null; const nm = p => P[p.id].name, vis = V(0, 0, 0), dir = V(0, 0, 0), right = V(0, 0, 0), up = V(0, 0, 0);

  // 事件位置：各區塊自己的座標 → 世界座標
  const spot = k => { const a = AT[k], z = E.zn(k); if (!z) return a; const w = z.w(a.x, a.z); return { x: w.x, z: w.z, ry: a.ry + z.ang }; }, zid = () => { const z = E.whereN(); return z === 'up' || /^room/.test(z) ? 'hall' : z; };
  // ---- 夜裡的人 ----
  // 躺在鋪位上睡覺的人。介面跟白天的 Npc 一樣，走動引擎才認得
  class Sleeper {
    constructor(p, a, nv, pos) { Object.assign(this, { p, a, id: p.id, nav: nv, pos, mode: 'sleep', st: { k: 'sleep' }, yaw: 0 }); }
    update(dt, eye) { const a = this.a; a.look = this.p.fake && this.p.wide && !this.wake && Math.hypot(eye.x - this.pos.x, eye.z - this.pos.z) < 2.8 || this.wake ? eye : null; a.lookK = 1.2; a.lookMax = .8; } stop() { } resume() { }
  }
  // 站在外面的人
  class Cast {
    constructor(p, a, nv, at, ev) { Object.assign(this, { p, a, id: p.id, nav: nv, ev, mode: 'cast', st: { k: 'cast' }, yaw: at.ry }); a.group.position.set(at.x, nv.y, at.z); a.group.rotation.set(0, at.ry, 0); }
    get pos() { return this.a.group.position; } update(dt, eye) { if (this.stare) { this.a.look = eye; this.a.lookMax = 2.1; this.a.lookK = 1.1; } else if (this.talk) { this.a.look = eye; this.a.lookK = 4; const y = Math.atan2(eye.x - this.pos.x, eye.z - this.pos.z), d = Math.atan2(Math.sin(y - this.yaw), Math.cos(y - this.yaw)); this.yaw += d * (1 - Math.exp(-dt * 3)); this.a.group.rotation.y = this.yaw; } } stop() { this.talk = true; } resume() { }
  }
  const putIn = (q, n) => { X.put(q.sc.sc, n.a); q.npcs.push(n); return n; };
  const drop = n => { const l = E.pl.npcs, i = l.indexOf(n); if (i < 0) return; l.splice(i, 1); n.a.fk?.reset(); X.drop(n.a); n.a.group.removeFromParent(); for (const b of E.pl.blobs) if (b[1] === n) b[0].removeFromParent(); };

  // ---- 排今晚的事 ----
  function plan(G) {
    const guest = here(G).filter(p => P[p.id].kind === 'guest'), fk = E.shuffle(guest.filter(p => p.fake)), real = E.shuffle(guest.filter(p => !p.fake)), l = []; const pt = E.story.tonightPlot(G); let took = null; if (pt) { took = pt; real.splice(real.indexOf(pt.v), 1); } else for (const f of fk) if (!took && real.length && rnd() < E.story.take(G)) took = { f, v: real.pop() };
    const free = fk.filter(f => f !== took?.f), spot = E.shuffle(['hall', 'kitchen', 'yard', 'up']); if (free.length && rnd() < .8) l.push({ k: 'peel', p: free.shift(), at: spot.splice(spot.findIndex(s => s !== 'up'), 1)[0] }); const calm = rnd() < .3 && free.length ? free.shift() : real.pop() || free.shift(); if (calm) l.push({ k: 'calm', p: calm, at: spot[0] }); const o = E.shuffle(l); if (took) o[pt ? 'unshift' : 'push']({ k: 'take', p: took.f, v: took.v, at: E.roomOf(took.v.id) });
    for (const p of guest) p.wide = p.fake && !P[p.id].blind && rnd() < .45; return { list: o, took };
  }
  const isOut = p => N.ev && !N.ev.back && N.ev.p === p, abed = id => E.lodgers(id).map(k => N.G.ppl[k]).filter(p => isIn(p) && N.bed.has(p.id));

  // ---- 鋪床、把人放好 ----
  async function fill(id, q, l, r) {
    if (id === 'woodshed') { for (const [p, a] of l) await E.seat1(q, p, a, q.navs[0]); return; } const nv = r ? r.nav : q.navs[0], ang = r?.ang || 0, M = X.mats(), beds = N.beds[id] = []; const all = SLEEP[id] ? abed(id).slice(0, SLEEP[id].length) : [];
    all.forEach((p, i) => {
      const s = SLEEP[id][i], got = l.find(o => o[0] === p), out = !got || isOut(p); let tall = 1.6; const w = r ? r.w(s.x, s.z) : { x: s.x, z: s.z }, yaw = (s.f ? Math.PI : 0) + ang, y = nv.y + s.y, c = V(w.x, nv.y, w.z);
      if (got && !out) { const a = got[1], n = new Sleeper(p, a, nv, c); putIn(q, n); a.update(0, .01); tall = a.headAt(vis).y + .10; const g = a.group; g.rotation.order = 'YXZ'; g.rotation.set(-Math.PI / 2, yaw, 0); g.position.set(w.x + Math.sin(yaw) * tall / 2, y + .13, w.z + Math.cos(yaw) * tall / 2); a.shut(p.wide ? -1 : 1); n.head = V(w.x - Math.sin(yaw) * tall * .42, y + .2, w.z - Math.cos(yaw) * tall * .42); n.foot = V(Math.sin(yaw), 0, Math.cos(yaw)); }
      const b = bedding(M, r ? r.g : q.sc.sc, s, tall, i); b.set(!out); beds.push({ ...b, p, out, pos: V(w.x, y + .15, w.z), at: nv.push({ x: w.x - (id === 'kitchen' ? .6 : 0), z: w.z }, .5), lv: nv.y ? 'up' : 'dn' });
    });
    const ev = N.ev; if (ev && !ev.back && (ev.at === id || id === 'hall' && ev.at === 'up')) await cast(q, ev, r);
  }
  // 讓事件裡的人出現在現場
  async function cast(q, ev, r) {
    if (ev.n && q.npcs.includes(ev.n)) return; let a; try { a = await loadActor(ev.p.id, X.texCap()); if (ev.p.fake) await a.fake(); } catch (e) { console.error(e); if (ev.k !== 'calm') ev.p = null; ev.back = true; return; } if (N?.ev !== ev || ev.back) return;
    let at = ev.k === 'take' ? null : spot(ev.at), nv = ev.at === 'up' ? E.navs.up : r ? r.nav : q.navs[0]; if (ev.door) { const d = E.pl.doors.find(d => d.b === ev.at), s = .62 * d.dir; at = d.ax === 'x' ? { x: d.x + s, z: d.z } : { x: d.x, z: d.z + s }; at.ry = Math.atan2(F.x - at.x, F.z - at.z); if (d.open < 1) { d.tgt = 1; SND.one('open', d.x, d.y + 1, d.z, .7); } } else if (ev.k === 'take') { const b = N.beds[ev.at]?.find(b => b.p === ev.v), up = r.y > 0, p = nv.push({ x: b.pos.x + (up ? .1 : -.75), z: b.pos.z + (up ? .72 : 0) }, .2); at = { ...p, ry: Math.atan2(b.pos.x - p.x, b.pos.z - p.z) }; }
    const n = ev.n = putIn(q, new Cast(ev.p, a, nv, at, ev)); if (ev.k === 'take') { a.fk?.set(1); a.play(a.fk ? 'lurk' : 'idle', 0); } else if (ev.k === 'calm') a.play(['cry2', 'cry', 'worry', 'read', 'look2', 'sweat', 'stroke', 'pain', 'eat', 'cross', 'peer', 'whisk', 'idle'].find(m => a.len(m)), 0); else a.play('idle', 0); a.glow(.06); E.blob(n);
  }

  // ---- 燈籠 ----
  function lamp(dt) {
    const T = N.T += dt, q = E.pl.sc; const k = N.lampK += ((N.dark ? 0 : 1) - N.lampK) * (1 - Math.exp(-dt * 6)), low = N.oil < 25 ? .55 + .45 * Math.sin(T * 13) * Math.sin(T * 5.3) : 1, f = k * low * (1 + Math.sin(T * 8.3) * .05 + Math.sin(T * 19.7) * .035);
    cam.updateMatrixWorld(); dir.set(0, 0, -1).applyQuaternion(cam.quaternion); right.set(1, 0, 0).applyQuaternion(cam.quaternion); up.set(0, 1, 0).applyQuaternion(cam.quaternion); const c = cam.position, sw = Math.sin(F.bob * .5) * .02;
    const H = N.hand; H.p.copy(c).addScaledVector(right, .30).addScaledVector(up, -.16); H.t.copy(c).addScaledVector(dir, 6).addScaledVector(up, -.5); H.i = 36 * f * N.near; E.W.hand = H; q.peek.distance = 5.5; q.peek.intensity = 2.6 * f; q.peek.position.copy(H.p).addScaledVector(dir, .25);
    const m = N.model, w = Math.min(.40, .30 * cam.aspect); m.visible = k > .05; m.position.copy(c).addScaledVector(right, w + sw).addScaledVector(up, -.33 + Math.abs(sw)).addScaledVector(dir, .82); m.rotation.set(0, Math.atan2(-dir.x, -dir.z), Math.sin(T * 1.9) * .05 + sw); N.lm.emissiveIntensity = 2.0 * f; if (m.parent !== q.sc) q.sc.add(m);
    let near = 1; for (const n of E.npcs) { n.a.headAt(vis); vis.sub(c); const d = vis.length(), a = vis.dot(dir) / (d || 1); if (a > .8) near = Math.min(near, Math.max(.30, d / 2.8)); n.a.glow(.05 + f * Math.min(1.5, 2.3 * Math.max(0, 1.12 - d / 7.5) ** 1.5) * Math.min(1, Math.max(.12, (a - .35) * 2.2))); } N.near += (near - N.near) * (1 - Math.exp(-dt * 6));   // 湊近看人時燈光收一點，臉才不會一片白
  }

  // ---- 聲音：在哪裡、多遠 ----
  function hear(ev) {
    const [kind, txt] = HEAR[ev.k === 'calm' ? ev.at : ev.k], z = E.zn(ev.at), on = ev.n && E.npcs.includes(ev.n), a = on ? ev.n.pos : z ? { ...(ev.k === 'take' ? z.w(0, 0) : spot(ev.at)), y: z.y } : { ...spot(ev.at), y: ev.at === 'up' ? UPY : 0 }, dx = a.x - F.x, dz = a.z - F.z, d = Math.hypot(dx, dz, (a.y - F.y) * 2), pan = Math.sin(Math.atan2(dx, -dz) - F.yaw) * .85, v = Math.max(.14, 1 - d / 20) * (E.W.vis.has(ev.at === 'up' ? 'hall' : ev.at) ? 1 : .62); SFX.far(kind, pan, v); return txt;
  }
  const where = ev => ev.at.startsWith('room') || ev.k === 'take' && ev.at !== 'kitchen' ? E.PN[ev.at] : NM[ev.at];

  // ---- 時間往前走 ----
  function tick(dt) {
    lamp(dt); if (!E.live) return; E.truth.nightTick(); N.oil -= dt; const s = Math.ceil(N.oil / N.full * 8); if (s !== N.seg) { N.seg = s; hud(); } if (N.oil <= 0) return burnt(); const ev = N.ev;
    if (!ev) { N.wait -= dt; if (N.wait < 0) next(); return; }
    ev.t += dt; ev.s -= dt; if (ev.s < 0 && !ev.go && !ev.back) { ev.s = ev.k === 'take' ? 3.6 - Math.min(1.2, ev.t / 40) : 6; hear(ev); }
    if (ev.k === 'peel') return peel(ev, dt); if (ev.k === 'take') { if (ev.hold) return; if (ev.n && E.npcs.includes(ev.n) && Math.hypot(F.x - ev.n.pos.x, F.z - ev.n.pos.z) < 5.6 && E.seen(vis.copy(ev.n.pos).setY(ev.n.pos.y + 1.2))) return rescue(ev); if (ev.t > NIGHT.take) { ev.back = true; N.lost = ev.v; drop(ev.n); toast('有扇門開了，又關上。'); SFX.far('step', 0, .2); done(); } return; }
    if (ev.t > NIGHT.wait && !(ev.n && E.npcs.includes(ev.n) && E.seen(vis.copy(ev.n.pos).setY(ev.n.pos.y + 1.1)))) { drop(ev.n); toast('聲音停了。'); done(); }
  }
  function next() {
    const ev = N.ev = N.list.shift() || null; if (!ev) { if (!N.quiet) { N.quiet = true; toast('樓裡靜下來了，只剩雨聲。'); hud(); } N.wait = 1e9; return; } ev.t = 0; ev.s = 5; const txt = hear(ev); N.cue = `${where(ev)}傳來${txt}`; toast(N.cue + '。'); hud();
    const id = ev.at === 'up' ? 'hall' : ev.at; for (const b of N.beds[E.roomOf(ev.p.id)] || []) if (b.p === ev.p && !b.out) { const n = E.npcs.find(n => n.p === ev.p); if (n && E.seen(vis.copy(n.pos).setY(n.pos.y + .6))) { N.ev = null; N.cue = ''; N.wait = 4; hud(); return; } if (n) drop(n); b.out = true; b.set(false); }   // 你正看著他睡，就換下一件事
    if (ev.k === 'take') { const z = E.zn(ev.at), b = N.beds[ev.at]?.find(b => b.p === ev.v); if (z?.ready) { ev.door = E.whereN() === ev.at || b && Math.hypot(b.pos.x - F.x, b.pos.z - F.z) < 6 && E.seen(vis.copy(b.pos).setY(b.pos.y + .9)); arrive(ev, z); } return; }
    if (AT[ev.at]) { const p = spot(ev.at); if (ev.k !== 'take' && E.W.vis.has(id) && Math.hypot(p.x - F.x, p.z - F.z) < 6 && (ev.at === 'up') === (F.lv === 'up')) { N.list.push({ ...ev, at: E.shuffle(['hall', 'kitchen', 'yard'].filter(k => k !== zid()))[0] }); N.ev = null; N.wait = .5; return; } const z = E.zn(id); if (!z) cast(E.pl, ev); else if (z.ready) cast(E.pl, ev, z); }
  }
  // 你已經在那間房裡：牠推門進來，被燈照個正著
  async function arrive(ev, z) { if (ev.door) { ev.hold = true; await sleep(2600); SFX.far('step', 0, .5); await sleep(1200); while (N?.ev === ev && !E.live) await sleep(120); if (N?.ev !== ev) return; } await cast(E.pl, ev, z); ev.hold = false; if (ev.door && ev.n && N?.ev === ev && !ev.back) rescue(ev); }
  const done = () => { SFX.setDread(false); if (N.ev) N.ev.back = true; N.ev = null; N.cue = ''; N.wait = NIGHT.gap; hud(); };

  // ---- 撞見換臉 ----
  function peel(ev, dt) {
    const n = ev.n, on = n && E.npcs.includes(n); if (!ev.go) { if (ev.t > NIGHT.wait + 10 && !on) { toast('聲音停了。'); return done(); } if (!on || !n.a.fk) return; const d = Math.hypot(n.pos.x - F.x, n.pos.z - F.z), k = F.lv !== 'dn' ? 7 : 5.2; if (d < k && E.seen(vis.copy(n.pos).setY(n.pos.y + 1.2))) { ev.go = 1; ev.g = 0; n.a.fk.peel(E.pl.sc.sc, false); SFX.setDread(true); SFX.far('rip', 0, .9); } return; }
    if (!on) { if (ev.saw) saw(ev); return done(); } ev.g += dt; if (!ev.saw && ev.g > 2.5) { ev.saw = true; SFX.reveal(); } if (ev.go === 1 && ev.g > 6.4) { ev.go = 2; n.stare = true; SFX.sting(); } if (ev.go === 2 && ev.g > 8.2) { const d = Math.hypot(n.pos.x - F.x, n.pos.z - F.z); if (d < 7.5 && F.lv !== 'up') return caught(ev); saw(ev); drop(n); toast('你往後退了一步。再看的時候，那裡已經沒有人了。'); done(); }
  }
  const saw = ev => { if (ev.noted) return; ev.noted = true; note(ev.p, `你親眼看見：三更時在${NM[ev.at]}，把自己的臉皮撕了下來`); };
  async function caught(ev) {
    const n = ev.n, G = N.G, w = `${nm(ev.p)}（畫皮）`; E.begin(); saw(ev); E.look(n, 0, 1.25, .18); await say(w, E.pick(['「掌櫃的，這麼晚了，還沒睡？」', '「……你看見了。」', '「別出聲。別的客人，都睡著了。」']), true);
    const k = await E.ask1('', '牠提著自己的臉皮，朝你走了一步。', [{ t: `貼硃砂符（${G.talisman}）`, off: !G.talisman, v: 'tal' }, { t: '轉身就跑', c: 'no', v: 'run' }]); acts([]);
    if (k === 'tal') { G.talisman--; ev.p.known = true; SFX.reveal(); X.jolt(.6); await say('', `符紙拍在${nm(ev.p)}的額頭上，冒起青煙。\n牠退了兩步，靠著牆，不動了。`, true); const c = await E.ask1('', '現在，只剩下怎麼處置。', [{ t: `關進柴房（銅鎖 ${G.lock}），等縣衙來領`, off: !G.lock, v: 'lock' }, { t: '趕出去', c: 'no', v: 'out' }]); await E.remove(n, c, n.a); done(); return E.end1({ pos: V(F.x, 0, F.z - 1), n: '' }); }
    N.dark = true; SFX.jolt(); X.jolt(1); await fade(1, .1); X.hideDialog(); drop(n); N.oil -= 45; G.tired = 1; await sleep(900); await X.narrate([`燈滅了。\n有什麼東西貼著你的耳朵，吸了一口氣。`, `等你把燈重新點起來，${NM[ev.at]}裡什麼人也沒有。\n地上只有一灘黃油。\n（你受了驚，明天少一次行動。）`]); N.dark = false; done(); E.busy = false; await fade(0, .8); E.live = true;
  }
  // ---- 趕上了 ----
  async function rescue(ev) {
    const n = ev.n, v = ev.v; ev.back = true; E.begin(); const h = n.a.headAt(V(0, 0, 0)), ex = E.eye.clone(), d = ex.clone().sub(h).setY(0).normalize(); view([h.x + d.x * 2.3, n.nav.y + 1.55, h.z + d.z * 2.3], [h.x, h.y - .3, h.z], 46, { k: 2.4, par: .4, sway: .8 }); await say('', ev.door ? '門軸輕輕響了一聲。\n門口站著一個人影。' : `門一開，${nm(v)}的床邊站著一個人影。`, true); X.hideDialog(); n.stare = true; SFX.setDread(true); SFX.sting(); await sleep(1500); view([h.x + d.x * 1.0, h.y + .03, h.z + d.z * 1.0], [h.x, h.y - .06, h.z], 38, { k: 5, par: .3 }); X.jolt(1); SFX.jolt(); await sleep(750); N.dark = true; await fade(1, .1); drop(n);
    note(ev.p, ev.door ? `三更時摸進${E.PN[ev.at]}，臉上不是原來的臉` : `三更時站在${nm(v)}的床邊，臉上不是原來的臉`); E.aff(v, 2); const s = E.npcs.find(o => o.p === v); if (s && !ev.door) { s.wake = true; s.a.shut(-1); } await sleep(700); await X.narrate([ev.door ? '燈滅了。\n等你把燈重新點亮，門口已經沒有人了。' : `一陣風從你身邊擠了過去。\n等你把燈重新點亮，床邊已經沒有人了。`, ev.door ? `${nm(v)}翻了個身，什麼也不知道。\n今晚，你守對了地方。` : v.id === 'yagu' || P[v.id].blind ? `${nm(v)}抓著被子坐了起來，渾身都在發抖。\n今晚，你來得剛好。` : `${nm(v)}抓著被子，牙齒直打顫：\n「剛剛……有人在摸我的臉。」`]); N.dark = false; N.saved = v; done(); E.busy = false; await fade(0, .8); E.live = true;
  }

  // ---- 說話、照臉 ----
  const CALM = ['「睡不著。」', '「雨聲太大了，躺著反而心慌。」', '「掌櫃的也還沒睡？……我坐一會兒就回去。」', '「剛剛好像聽見有人叫我的名字。……是您嗎？」'];
  async function talk(n) {
    const p = n.p; E.begin(); if (n.mode === 'cast') { if (n.ev.k === 'peel') { if (n.ev.go) return caught(n.ev); E.live = true; E.busy = false; F.path = null; return; } n.talk = true; n.a.play('idle', .5); E.look(n); if (n.ev.k === 'calm') { const t = p.id === 'yagu' ? '（啞姑指了指耳朵，又指了指窗外的雨，搖搖頭。）' : p.fake ? `「睡不著。」${nm(p)}說。\n「睡不著。」又說了一次。\n「睡不著。」三次，一字不差，連聲調都一樣。` : E.pick(CALM); if (p.fake) note(p, '三更不睡，同一句話說了三遍，一字不差'); await say(p.fake ? '' : nm(p), t, true); await say('', `${nm(p)}朝你點點頭，回房去了。`, true); await fade(1, .3); X.hideDialog(); drop(n); done(); await fade(0, .4); } return E.end1({ pos: V(F.x + Math.sin(F.yaw), 0, F.z - Math.cos(F.yaw)), n: '' }); }
    if (n.mode !== 'sleep') { E.look(n); await say(p.known ? `${nm(p)}（畫皮）` : '', p.known ? E.pick(S.knownReact.lockTaunt) : `${nm(p)}靠著牆，縮成一團，沒有抬頭。`, true); return E.end1(n); }
    const h = n.head, f = n.foot, sx = E.eye.clone().sub(h).setY(0).normalize(); view([h.x + f.x * .42 + sx.x * .22, h.y + .98, h.z + f.z * .42 + sx.z * .22], [h.x + f.x * .06, h.y, h.z + f.z * .06], 40, { k: 3, par: .5, sway: .5 }); N.oil -= 6; let t = N.look[p.id];
    if (!t) { if (p.wide) { t = `你把燈湊近，才發現${nm(p)}的眼睛是睜著的。\n一直睜著，看著你。`; note(p, '三更時睜著眼睛躺在床上，一眨也不眨'); } else if (p.fake && rnd() < .5) { t = `你把燈湊近，看了很久。\n${nm(p)}的胸口，一次也沒有起伏。`; note(p, '睡著的時候沒有呼吸'); } else if (!p.fake && rnd() < .22) { t = p.id === 'yagu' ? `${nm(p)}被燈光照醒，瞪了你一眼，翻過身去。` : `${nm(p)}被燈光照醒了：「……掌櫃的？大半夜的，您這是做什麼？」`; n.wake = true; n.a.shut(0); N.woke = p; } else t = E.pick([`${nm(p)}睡得很沉。`, `${nm(p)}翻了半個身，又睡著了。`, `${nm(p)}的呼吸很輕，很勻。`]); N.look[p.id] = t; }
    await say('', t, true); if (N.woke === p) { E.aff(p, -1); N.woke = null; } return E.end1({ pos: V(h.x, 0, h.z), n: '', g: 1 });
  }
  const spots = () => { const l = []; for (const k in N.beds) if (E.W.vis.has(k)) for (const b of N.beds[k]) if (b.out && isIn(b.p)) l.push(b.spot ??= { n: `${nm(b.p)}的被窩`, v: '摸一摸', g: b.g, pos: b.pos, r: .42, at: b.at, lv: b.lv, act: () => bed(b) }); return l; };
  async function bed(b) { E.begin(); const B = b.pos, sx = E.eye.clone().sub(B).setY(0).normalize(); view([B.x + sx.x * .9, B.y + 1.1, B.z + sx.z * .9], [B.x, B.y, B.z], 44, { k: 3, par: .4 }); const cold = b.cold ??= b.p.fake && rnd() < .75; if (cold) note(b.p, '三更時不在房裡，被窩是冷的，像沒有人睡過'); await say('', `${nm(b.p)}不在。\n${cold ? '被窩是冷的，像從來沒有人睡過。' : '被窩還是溫的，剛離開不久。'}`, true); return E.end1({ pos: B, n: '', g: 1 }); }

  // ---- 開始與結束 ----
  let place0 = ''; function hud(p) { if (p) place0 = p; const k = Math.max(0, Math.ceil(N.oil / N.full * 8)); $('h-info').textContent = `三更　${place0}`; $('h-items').textContent = `燈油 ${'▮'.repeat(k)}${'▯'.repeat(8 - k)}${N.cue ? `　聽見：${N.cue}` : ''}`; $('b-dusk').textContent = matchMedia('(pointer: coarse)').matches ? '回房' : '回房（N）'; $('b-dusk').hidden = false; }
  function enter() { nightMats(X.mats(), true); E.W.setNight(true); }
  function tidy() { E.truth.nightEnd(); E.W.setNight(false); nightMats(X.mats(), false); N.model.removeFromParent(); }
  function gone(id) { for (const b of N.beds[id] || []) { b.g.removeFromParent(); b.g.traverse(o => { o.geometry?.dispose(); }); } delete N.beds[id]; if (N.ev?.n && (id === N.ev.at || id === 'hall' && N.ev.at === 'up')) { const n = N.ev.n; N.ev.n = null; if (N.ev.go) { if (N.ev.saw) saw(N.ev); N.ev.back = true; N.ev = null; N.cue = ''; N.wait = NIGHT.gap; } void n; } }
  async function finish() { SFX.setDread(false); E.live = false; E.busy = true; X.hideDialog(); if (E.pl) await fade(1, .8); const r = { lost: N.lost || (N.took && !N.saved && isIn(N.took.v) && isIn(N.took.f) ? N.took.v : null), saved: N.saved }; const f = N.res; E.stop(); tidy(); N = null; f(r); }
  async function burnt() { E.begin(); N.dark = true; SFX.lamp(); await say('', '燈籠晃了兩下，滅了。\n你摸著牆，慢慢走回房裡。', true); finish(); }
  const rules = {
    tick, fill, enter, talk, spots, hud, gone, verb: h => h.mode === 'sleep' ? '照一照' : '說話',
    async leave() { E.begin(); if (await E.ask1('', N.ev ? `${N.cue}。\n真的要回房去睡嗎？` : '要回房去睡了嗎？', [{ t: '回房', v: 1 }, { t: '再看看', e: 1, v: 0 }])) return finish(); X.hideDialog(); E.busy = false; E.live = true; },
    abort() { SFX.setDread(false); if (N) { tidy(); N = null; } }
  };
  return {
    get state() { return N; }, finish,
    async run(G) { // 回傳 { lost 被換掉的人, saved 救下的人 }
      const p = plan(G), { g: src, m: lm } = torch(X.mats()); src.scale.setScalar(.66); const model = new THREE.Group(); model.add(src);
      N = { G, ...p, took: p.took, oil: rule(G).night, full: rule(G).night, wait: NIGHT.first, ev: null, cue: '', beds: {}, look: {}, bed: new Set(here(G).filter(p => P[p.id].kind === 'guest').map(p => p.id)), T: 0, lampK: 0, near: 1, hand: { p: V(0, 0, 0), t: V(0, 0, 0), i: 0 }, model, lm, seg: 8 };
      X.hold(3); await E.run(G, rules, { at: id => id === 'woodshed' ? Object.values(G.ppl).filter(p => p.st === 'locked').slice(0, 4) : id === 'hall' || id === 'yard' ? [] : abed(id).slice(0, SLEEP[id].length).filter(p => !isOut(p)), sc: null });
      for (const e of p.list) loadActor(e.p.id, X.texCap()).then(a => e.p.fake && a.fake()).catch(() => { }); E.truth.night(G); await fade(0, 1.4); X.hold(1.5); E.busy = false; E.live = true; tip('patrol'); return new Promise(r => N.res = r);
    }
  };
}
