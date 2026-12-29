// 樓裡的人：找路、走動、坐下、各做各的事。每個地點一份 Nav（障礙、範圍、站位、樓層高）
import * as THREE from 'three';
import { ACTORS, GAIT } from './actor.js';

// 每個人在不同站位會做的事（第一個最常做）；go 是偶爾改用的走法
export const DO = {
  zhou: { fire: ['warm', 'palms'], stand: ['tip', 'sweat', 'idle'], pref: ['fire', 'seat', 'stand'], go: 'haul' }, liu: { story: ['tell', 'fan', 'stroke', 'laugh2'], stand: ['fan', 'stroke'], pref: ['story', 'seat', 'stand'] },
  mother: { stand: ['lull', 'look', 'cry2'], fire: ['lull', 'look'], pref: ['fire', 'seat', 'stand'] }, su: { seat: ['play', 'sit'], stand: ['hold', 'cry', 'idle'], pref: ['seat', 'stand'] },
  doctor: { seat: ['grind', 'sit', 'pulse'], stand: ['give', 'pain', 'idle'], pref: ['seat', 'stand'] }, shen: { stand: ['cross', 'idle'], pref: ['stand', 'seat'] }, han: { stand: ['rest', 'cross', 'idle'], pref: ['stand', 'seat'] },
  yun: { stand: ['whisk', 'seal', 'talis'], pref: ['stand', 'seat'] }, qian: { seat: ['thread', 'sit'], stand: ['peer', 'lamp'], pref: ['seat', 'fire', 'stand'], go: 'lwalk' }, tou: { stand: ['squat', 'whistle', 'eat', 'hop'], fire: ['squat', 'hold2'], pref: ['stand', 'fire', 'seat'] },
  he: { counter: ['count', 'idle'], stand: ['rub', 'laugh', 'idle'], pref: ['counter', 'seat', 'stand'], go: 'swalk' }, chen: { stand: ['wipe', 'look2', 'idle'], pref: ['stand', 'seat'] }, ye: { seat: ['sew', 'sit'], stand: ['listen', 'show', 'idle'], pref: ['seat', 'stand'] },
  gu: { seat: ['scarve', 'sit'], stand: ['view', 'blow', 'back', 'carve'], pref: ['seat', 'fire', 'stand'] }, afu: { stand: ['sweep', 'idle'], counter: ['idle'], stove: ['idle'], pref: ['stand', 'counter', 'stove'], go: 'carry' }, qin: { stand: ['laugh', 'scold', 'idle'], counter: ['idle'], work: ['chop', 'carry2'], stove: ['idle', 'scold', 'carry2'], pref: ['work', 'stove', 'counter', 'stand', 'seat'] },
  wang: { seat: ['sit'], stand: ['read', 'worry', 'idle'], pref: ['seat', 'stand'] }, yagu: { stand: ['sweep', 'write', 'sign'], seat: ['sit'], pref: ['stand', 'seat'] }
};
const pick = a => a[Math.random() * a.length | 0], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- 找路：20 公分一格的 A* ----------
const C = .2;
export class Nav {
  constructor({ solid, bound, stations, y = 0, name }) {
    Object.assign(this, { solid, bound, stations, y, name }); this.NX = Math.ceil((bound[1] - bound[0]) / C); this.NZ = Math.ceil((bound[3] - bound[2]) / C); const { NX, NZ } = this; this.free = new Uint8Array(NX * NZ);
    // 逐個障礙物把靠太近的格子塗掉（比每格檢查全部障礙物快得多）
    const r = .24, F = this.free, I = x => Math.floor((x - bound[0]) / C - .5), J = z => Math.floor((z - bound[2]) / C - .5); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = this.X(i), z = this.Z(j); F[j * NX + i] = x >= bound[0] + r && x <= bound[1] - r && z >= bound[2] + r && z <= bound[3] - r ? 1 : 0; }
    for (const s of solid) { const circ = s[0] === 'c', c = circ ? 0 : Math.cos(s[5]), n = circ ? 0 : Math.sin(s[5]), ex = circ ? s[3] + r : Math.abs(c) * s[3] + Math.abs(n) * s[4] + r, ez = circ ? s[3] + r : Math.abs(n) * s[3] + Math.abs(c) * s[4] + r; for (let j = Math.max(0, J(s[2] - ez)); j <= Math.min(NZ - 1, J(s[2] + ez) + 1); j++) for (let i = Math.max(0, I(s[1] - ex)); i <= Math.min(NX - 1, I(s[1] + ex) + 1); i++) { if (!F[j * NX + i]) continue; const dx = this.X(i) - s[1], dz = this.Z(j) - s[2]; let d; if (circ) d = Math.hypot(dx, dz) - s[3]; else { const lx = dx * c - dz * n, lz = dx * n + dz * c; d = Math.hypot(Math.max(0, Math.abs(lx) - s[3]), Math.max(0, Math.abs(lz) - s[4])); } if (d < r - 1e-3) F[j * NX + i] = 0; } }
  }
  X(i) { return this.bound[0] + (i + .5) * C; } Z(j) { return this.bound[2] + (j + .5) * C; }
  push(p, r, extra = []) { // 把點推出障礙物
    const B = this.bound; for (let n = 0; n < 2; n++) for (const s of [...this.solid, ...extra]) {
      if (s[0] === 'c') { const dx = p.x - s[1], dz = p.z - s[2], d = Math.hypot(dx, dz) || 1e-4, m = s[3] + r; if (d < m) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); } }
      else { const c = Math.cos(s[5]), n2 = Math.sin(s[5]), dx = p.x - s[1], dz = p.z - s[2], lx = dx * c - dz * n2, lz = dx * n2 + dz * c, qx = Math.max(-s[3], Math.min(s[3], lx)), qz = Math.max(-s[4], Math.min(s[4], lz)); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), nx = lx, nz = lz; if (d >= r) continue; if (d > 1e-5) { nx = qx + ex / d * r; nz = qz + ez / d * r; } else { const px = s[3] + r - Math.abs(lx), pz = s[4] + r - Math.abs(lz); if (px < pz) nx += Math.sign(lx || 1) * px; else nz += Math.sign(lz || 1) * pz; } p.x = s[1] + nx * c + nz * n2; p.z = s[2] - nx * n2 + nz * c; }
    }
    p.x = Math.max(B[0] + r, Math.min(B[1] - r, p.x)); p.z = Math.max(B[2] + r, Math.min(B[3] - r, p.z)); return p;
  }
  cell(x, z) { const { NX, NZ, free } = this; let bi = -1, bd = 1e9; const i0 = (x - this.bound[0]) / C - .5, j0 = (z - this.bound[2]) / C - .5; for (let j = Math.max(0, Math.floor(j0) - 5); j < Math.min(NZ, j0 + 6); j++) for (let i = Math.max(0, Math.floor(i0) - 5); i < Math.min(NX, i0 + 6); i++) if (free[j * NX + i]) { const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; bi = j * NX + i; } } return bi; }
  clear(a, b) { const { NX, NZ, free, bound } = this, d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .1); for (let k = 0; k <= n; k++) { const i = Math.round((a.x + (b.x - a.x) * k / n - bound[0]) / C - .5), j = Math.round((a.z + (b.z - a.z) * k / n - bound[2]) / C - .5); if (i < 0 || j < 0 || i >= NX || j >= NZ || !free[j * NX + i]) return false; } return true; }
  route(a, b) {
    const { NX, NZ, free } = this, s = this.cell(a.x, a.z), t = this.cell(b.x, b.z); if (s < 0 || t < 0) return null; const g = new Float32Array(NX * NZ).fill(1e9), from = new Int32Array(NX * NZ).fill(-1), done = new Uint8Array(NX * NZ), open = [s], tx = t % NX, tz = t / NX | 0, h = n => Math.hypot(n % NX - tx, (n / NX | 0) - tz); g[s] = 0;
    while (open.length) {
      let k = 0; for (let i = 1; i < open.length; i++) if (g[open[i]] + h(open[i]) < g[open[k]] + h(open[k])) k = i; const n = open[k]; open[k] = open.at(-1); open.pop(); if (n === t) break; if (done[n]) continue; done[n] = 1; const x = n % NX, z = n / NX | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = x + dx, j = z + dz; if (!dx && !dz || i < 0 || j < 0 || i >= NX || j >= NZ) continue; const m = j * NX + i; if (!free[m] || dx && dz && (!free[z * NX + i] || !free[j * NX + x])) continue; const c = g[n] + (dx && dz ? 1.414 : 1); if (c < g[m]) { g[m] = c; from[m] = n; open.push(m); } }
    }
    if (from[t] < 0 && s !== t) return null; const P = []; for (let n = t; n >= 0; n = from[n]) P.unshift({ x: this.X(n % NX), z: this.Z(n / NX | 0) });
    const o = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !this.clear(P[i], P[j])) j--; o.push(P[j]); i = j; } return o;
  }
  // 挑一個空的站位：照各人的喜好；r 是隨便挑一個的機會
  choose(id, r = .15) { const open = this.stations.filter(s => !s.by && !s.hold), pf = DO[id].pref; if (Math.random() > r) for (const k of pf) { const l = open.filter(s => s.k === k); if (l.length) return pick(l); } const l = open.filter(s => pf.includes(s.k)); return l.length ? pick(l) : open.length ? pick(open) : null; }
  clearStations() { this.stations.forEach(s => { s.by = null; s.hold = false; }); }
  pairSeats() { const t = {}; for (const s of this.stations) if (s.k === 'seat' && !s.by) (t[s.t] ||= []).push(s); return Object.values(t).filter(l => l.length >= 2); }
}

// 關在柴房裡的人做什麼：有哪個動作就用哪個
const LOCKED = ['fear2', 'fear', 'beg2', 'beg', 'worry', 'pain', 'cry', 'look2', 'cross', 'idle'];
// ---------- 一個人 ----------
export class Npc {
  constructor(p, actor, st, nav) { this.nav = nav; this.p = p; this.a = actor; this.id = p.id; this.mode = 'at'; this.wait = 0; this.talk = false; this.glance = 3 + Math.random() * 8; this.settle(st, true); }
  get pos() { return this.a.group.position; }
  acts(k = this.st.k) { const d = DO[this.id]; if (k === 'lock') { const l = (this.p.known ? ['lurk'] : LOCKED).filter(n => this.a.len(n)); return l.length ? l.slice(0, 3) : ['idle']; } return (k === 'seat' ? d.seat ?? ['sit'] : d[k] ?? d.stand ?? ['idle']).filter(n => this.a.len(n)); }
  settle(st, first) { this.st = st; this.mode = 'at'; st.by = this; this.pos.set(st.x, this.nav.y, st.z); this.a.group.rotation.y = this.yaw = st.ry; this.left = 1 + Math.random() * 3 | 0; this.next(first); }
  next(first) { const l = this.acts(), n = first || Math.random() < .55 ? l[0] : pick(l); this.a.play(n, .5); this.t = Math.max(6, this.a.len(n) * Math.ceil((first ? Math.random() : 1) * 9 / this.a.len(n))); }
  go(st) { const r = this.nav.route(this.pos, st); if (!r) return false; this.st.by = null; st.by = this; this.st = st; this.path = r.slice(1); if (!this.path.length) this.path = [{ x: st.x, z: st.z }]; this.mode = 'walk'; const g = DO[this.id].go; if (g && Math.random() < .5) this.a.gait(g, GAIT[this.id][g] * 1.15); else this.a.walk = Math.max(.42, ACTORS[this.id].pace) * 1.15; this.v = this.a.walk; this.ph = 0; return true; }
  face(yaw, dt, k = 5) { this.yaw += wrap(yaw - this.yaw) * (1 - Math.exp(-dt * k)); this.a.group.rotation.y = this.yaw; }
  stop() { this.talk = true; this.keep = this.a.move; if (this.a.seated(this.a.move)) this.a.play('sit', .4); else if (this.mode === 'at') this.a.play('idle', .4); else { this.a.walk = 0; } }
  resume() { this.talk = false; this.watch = null; this.a.look = null; if (this.mode === 'walk') { this.a.walk = this.v = Math.max(.42, ACTORS[this.id].pace) * 1.15; } else { this.left++; this.next(true); } }
  update(dt, eye, all, me) {
    const a = this.a, P = this.pos, d = Math.hypot(eye.x - P.x, eye.z - P.z) + (Math.abs(eye.y - 1.5 - P.y) > 1.6 ? 20 : 0);
    if (this.freeze) { a.look = null; this.face(Math.atan2(eye.x - P.x, eye.z - P.z), dt, 4); return; }   // 正在撕臉皮
    if (this.talk) { a.look = this.watch || eye; a.lookK = 5; if (!a.seated(a.move)) this.face(Math.atan2(eye.x - P.x, eye.z - P.z), dt, 4); return; }
    // 一部分的畫皮：你走到哪裡，臉就跟到哪裡。活人只會偶爾瞥你一眼
    if (this.p.fake && this.p.dtell === 'stare') { a.look = d < 9 ? eye : null; a.lookK = 1.6; a.lookMax = 1.75; }
    else { this.glance -= dt; if (this.glance < 0) { this.glance = a.look ? 7 + Math.random() * 12 : 1.4 + Math.random() * 1.6; a.look = a.look || d > 3.2 || this.p.blind ? null : eye; a.lookK = 4; } }
    if (this.mode === 'walk') {
      const q = this.path[0], dx = q.x - P.x, dz = q.z - P.z, L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz); let hold = false;
      if (!(this.ghost > 0)) for (const o of all) if (o !== this && o.nav === this.nav && Math.hypot(o.pos.x - P.x, o.pos.z - P.z) < .72 && Math.abs(wrap(Math.atan2(o.pos.x - P.x, o.pos.z - P.z) - this.yaw)) < 1) hold = true;
      if (me && d < .85 && Math.abs(wrap(Math.atan2(eye.x - P.x, eye.z - P.z) - this.yaw)) < 1.1) hold = true;
      this.ghost = Math.max(0, (this.ghost || 0) - dt);
      if (hold) { this.wait += dt; if (this.wait > 1.8) { this.wait = 0; this.ghost = 1.6; } if (!this.held) { this.held = true; this.keepMove = a.move; a.play('idle', .25); } return; }
      if (this.held) { this.held = false; a.play(this.keepMove, .25); } this.wait = 0; this.face(yaw, dt, 7);
      const s = Math.min(L, this.v * dt * Math.max(.25, Math.cos(wrap(yaw - this.yaw)))); if (L > 1e-3) { P.x += dx / L * s; P.z += dz / L * s; }
      if (L < .06 || L - s < .03) { this.path.shift(); if (!this.path.length) { this.mode = 'arrive'; this.k = 0; this.from = { x: P.x, z: P.z, y: this.yaw }; a.play(this.acts()[0], .55); } } return;
    }
    if (this.mode === 'arrive') { this.k = Math.min(1, this.k + dt / .7); const e = this.k * this.k * (3 - 2 * this.k), f = this.from; P.x = f.x + (this.st.x - f.x) * e; P.z = f.z + (this.st.z - f.z) * e; this.yaw = f.y + wrap(this.st.ry - f.y) * e; a.group.rotation.y = this.yaw; if (this.k >= 1) { this.mode = 'at'; this.t = Math.max(6, a.len(a.move)); this.left = 1 + Math.random() * 3 | 0; } return; }
    this.t -= dt; if (this.t > 0) return;
    if (!this.pinned && this.left-- <= 0) { const s = this.nav.choose(this.id, .6); if (s && this.go(s)) return; this.left = 1; } this.next();
  }
}
