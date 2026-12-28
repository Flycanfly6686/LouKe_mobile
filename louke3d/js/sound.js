// 有位置的聲音：每個地點的雨聲與回音、腳步、門、火，還有住客手上做的事。音量和左右依照你站的位置算
import { UPY } from './world.js';
const S = window.SFX, rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// far 隔牆的雨、roof 打在屋頂上、near 就在雨裡、verb [殘響秒數, 份量]、floor 地面、tune 曲子音量、mus 曲子
const PL = {
  hall: { far: .055, roof: .008, near: 0, verb: [1.5, .22], floor: 'stone', tune: 1 }, up: { far: .04, roof: .05, near: 0, verb: [1.3, .18], floor: 'wood', tune: .55 }, room: { far: .08, roof: .04, near: 0, verb: [.45, .12], floor: 'wood', tune: .28 },
  kitchen: { far: .045, roof: .02, near: 0, verb: [.7, .16], floor: 'stone', tune: 1, mus: 'town:stove:day' }, yard: { far: 0, roof: .05, near: .068, verb: [.5, .06], floor: 'wet', tune: 1, mus: 'town:court:day' }, woodshed: { far: .03, roof: .065, near: 0, verb: [.55, .16], floor: 'straw', tune: 1, mus: 'town:shed:day' },
  market: { far: 0, roof: .02, near: .055, verb: [.8, .05], floor: 'wet', tune: .9, mus: 'town:market:day' }, ferry: { far: 0, roof: 0, near: .060, verb: [.5, .03], floor: 'wood', tune: .9, mus: 'town:ferry:day' },
  temple: { far: 0, roof: .03, near: .040, verb: [1.4, .16], floor: 'stone', tune: 1, mus: 'town:temple:day' }, yamen: { far: .05, roof: .02, near: 0, verb: [1.6, .24], floor: 'stone', tune: .9, mus: 'town:yamen:day' },
  grave: { far: 0, roof: 0, near: .045, verb: [1.0, .06], floor: 'straw', tune: 1, mus: 'town:grave:day' },
  street: { far: 0, roof: .03, near: .065, verb: [1.0, .08], floor: 'wet', tune: 1, mus: 'town:gate:day' }, none: { far: .02, roof: 0, near: 0, verb: [1, .1], floor: 'wood', tune: 1 }
};
const FIRE = { hall: [2.15, .4, -.75, .055], kitchen: [-1.9, .4, -20.7, .16] };

let A = null, B = null, cur = 'none', night = false, half = 0, ear = { x: 0, y: 1.5, z: 0, yaw: 0 }, held = null;
function up() { // 第一次有聲音時才建立
  const g = S.graph?.(); if (!g || A) return A; A = g; const { ctx, fx, bed, noise } = A, G = v => { const n = ctx.createGain(); n.gain.value = v; return n; }, loop = (buf, dest) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(dest); s.start(0, rnd(0, buf.duration)); }, F = (type, f, q = .7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const drops = (sec, n, lo, hi, len) => { const b = ctx.createBuffer(2, ctx.sampleRate * sec, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n * sec; i++) { const at = Math.random() * d.length | 0, f = rnd(lo, hi) / ctx.sampleRate * 6.283, L = len * rnd(.5, 1.5) * ctx.sampleRate | 0, v = rnd(.15, 1) ** 2; for (let k = 0; k < L; k++) d[(at + k) % d.length] += Math.sin(k * f) * Math.exp(-k / L * 5) * v * .5; } } return b; };
  const far = G(0), roof = G(0), near = G(0), fire = G(0), fp = ctx.createStereoPanner ? ctx.createStereoPanner() : G(1), f1 = F('lowpass', 520), f2 = F('bandpass', 1500, .35), f3 = F('lowpass', 2600); loop(noise(4), f1); f1.connect(far).connect(bed); loop(noise(5), f2); f2.connect(near).connect(bed); loop(drops(5, 260, 1400, 4200, .010), near); loop(drops(6, 150, 500, 1500, .018), f3); f3.connect(roof).connect(bed);
  // 火：低低的呼呼聲，加上不規則的劈啪
  { const b = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .03 * rnd(-1, 1)) / 1.03; d[i] = l * 1.5; } for (let n = 0; n < 46; n++) { const at = Math.random() * d.length | 0, v = rnd(.1, 1) ** 2.2, L = rnd(60, 420) | 0; for (let k = 0; k < L; k++) d[(at + k) % d.length] += rnd(-1, 1) * Math.exp(-k / L * 6) * v; } loop(b, fire); fire.connect(fp).connect(bed); }
  const verb = ctx.createConvolver(), wet = G(.15), vin = G(1); verb.buffer = A.impulse(1.2, 3); vin.connect(verb).connect(wet).connect(fx); B = { far, roof, near, fire, fp, verb, wet, vin }; apply(true); return A;
}
const to = (p, v, k = .5) => p.setTargetAtTime(v, A.ctx.currentTime, k);
function apply(now) { if (!A) return; const p = PL[cur], k = now ? .05 : .45; to(B.far.gain, p.far, k); to(B.roof.gain, p.roof * 2.2, k); to(B.near.gain, p.near, k); to(A.tune.gain, held ? 1 : p.tune, .8); to(B.wet.gain, p.verb[1], .2); if (B.len !== p.verb[0]) { B.len = p.verb[0]; B.verb.buffer = A.impulse(p.verb[0], 3); } }

// ---------- 一次性的聲音 ----------
// 每個聲音都先算好遠近和左右；rv 是送進殘響的份量
function out(x, y, z, vol, rv = 1, reach = 9) {
  const g = A.ctx.createGain(); let pan = 0, v = vol, lp = null; if (x !== null) { const dx = x - ear.x, dz = z - ear.z, dy = (y - ear.y) * 1.8, d = Math.hypot(dx, dz, dy); if (d > reach) return null; const k = clamp(1 - d / reach, 0, 1); v *= k * k / (1 + d * .12); const h = Math.hypot(dx, dz); pan = h < .3 ? 0 : clamp(Math.sin(Math.atan2(dx, -dz) - ear.yaw) * .8, -1, 1); if (d > 3) { lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000 * k + 700; } }
  g.gain.value = v; const p = A.ctx.createStereoPanner ? A.ctx.createStereoPanner() : A.ctx.createGain(); if (p.pan) p.pan.value = pan; let n = g; if (lp) { n.connect(lp); n = lp; } n.connect(p).connect(A.fx); if (rv) { const s = A.ctx.createGain(); s.gain.value = rv; p.connect(s).connect(B.vin); setTimeout(() => s.disconnect(), 6000); } setTimeout(() => { g.disconnect(); p.disconnect(); }, 6000); return g;
}
let NB = null; const nbuf = () => NB ||= A.noise(2);
const nz = (o, at, d, type, f0, f1, q, v, a = .004) => { const t = A.ctx.currentTime + at, s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain(); s.buffer = nbuf(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(f).connect(g).connect(o); s.start(t, rnd(0, 1.5)); s.stop(t + d + .02); };
const tn = (o, at, d, type, f0, f1, v, a = .003) => { const t = A.ctx.currentTime + at, s = A.ctx.createOscillator(), g = A.ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(g).connect(o); s.start(t); s.stop(t + d + .02); };
const LOUD = { stone: 1.9, wood: 1.7, wet: 3.0, straw: 2.2 }, STEP = {
  stone: o => { tn(o, 0, .07, 'sine', rnd(120, 150), 70, .5); nz(o, 0, .045, 'bandpass', rnd(1500, 2100), 900, .9, .55); tn(o, 0, .035, 'triangle', rnd(420, 520), 330, .12); nz(o, .05, .05, 'bandpass', rnd(2400, 3000), 1800, 1.2, .10); },
  wood: o => { tn(o, 0, .13, 'sine', rnd(105, 130), 62, .75); tn(o, 0, .06, 'triangle', rnd(250, 320), 190, .42); nz(o, 0, .04, 'bandpass', 1050, 700, 1, .55); if (Math.random() < .10) creak(o, .04, .10); },
  wet: o => { tn(o, 0, .06, 'sine', 120, 68, .35); nz(o, 0, .11, 'bandpass', rnd(1700, 2300), 3600, .7, .30, .012); nz(o, .06, .09, 'highpass', 3000, 3600, .5, .10, .02); },
  straw: o => { tn(o, 0, .06, 'sine', 110, 66, .4); for (let i = 0; i < 4; i++) nz(o, i * .022 + rnd(0, .01), .035, 'bandpass', rnd(2600, 4200), 2400, 2, .16); }
};
function creak(o, at = 0, v = .3, f = rnd(170, 260)) { const n = 9 + rnd(0, 8) | 0; let t = at; for (let i = 0; i < n; i++) { const k = f * (1 + .35 * Math.sin(i / n * 3.1)); tn(o, t, .045, 'sawtooth', k, k * .92, v * .16 * Math.sin((i + .5) / n * 3.14)); nz(o, t, .03, 'bandpass', k * 5, k * 4, 7, v * .5 * Math.sin((i + .5) / n * 3.14)); t += rnd(.022, .046); } }
const chainS = (o, at = 0, n = 6, v = .3) => { for (let i = 0; i < n; i++) { const t = at + i * rnd(.03, .07), f = rnd(2100, 4300); tn(o, t, .10, 'sine', f, f * .99, v * .35); tn(o, t, .07, 'sine', f * 1.51, f * 1.5, v * .20); nz(o, t, .02, 'highpass', 4000, 4000, .7, v * .3); } };
const bird = (o, at, f, v) => { tn(o, at, .16, 'sine', f, f * 1.25, v, .02); tn(o, at + .16, .20, 'sine', f * 1.25, f * .9, v, .01); };
const pluck = (o, at, f, v, d = 1.1) => { tn(o, at, d, 'triangle', f * 1.01, f, v); tn(o, at, d * .45, 'sine', f * 2, f * 2, v * .35); tn(o, at, d * .22, 'sine', f * 3.01, f * 3, v * .22); nz(o, at, .012, 'highpass', 2500, 2500, .7, v * .5); };
const SC = [0, 2, 4, 7, 9], hz = (r, d) => r * 2 ** ((Math.floor(d / 5) * 12 + SC[((d % 5) + 5) % 5]) / 12);
// 住客手上的事：回傳下一次的間隔（秒）
const DOING = {
  chop: o => { const n = 3 + rnd(0, 4) | 0; for (let i = 0; i < n; i++) { tn(o, i * .26, .07, 'sine', 210, 95, .8); nz(o, i * .26, .03, 'bandpass', 1900, 1200, 1.2, .55); } return n * .26 + rnd(.5, 1.4); },
  sweep: o => { nz(o, 0, .42, 'bandpass', 2600, 4200, .8, .22, .14); nz(o, .62, .36, 'bandpass', 3800, 2500, .8, .16, .12); return 1.45; },
  grind: o => { nz(o, 0, .5, 'bandpass', 700, 1000, 2.5, .5, .15); tn(o, .12, .05, 'triangle', 420, 330, .12); return .95; },
  carve: o => { for (let i = 0; i < 2; i++) nz(o, i * .45, .22, 'bandpass', 1500, 2700, 2.2, .3, .05); return rnd(1.2, 2.6); }, count: o => { for (let i = 0, t = 0; i < 6; i++) { t += rnd(.06, .16); tn(o, t, .035, 'triangle', rnd(1500, 2100), 1300, .32); nz(o, t, .012, 'highpass', 3000, 3000, 1, .22); } return rnd(.9, 2.4); },
  play: (o, n) => { const s = n.mel ||= { d: 2 }; let t = 0; const k = 5 + rnd(0, 4) | 0; for (let i = 0; i < k; i++) { s.d = clamp(s.d + pick([-1, 1, -1, 1, 2, -2]), -1, 7); const f = hz(293.66, s.d), v = rnd(.26, .36); pluck(o, t, f, v); if (Math.random() < .22) for (let j = 1; j < 5; j++) pluck(o, t + j * .085, f, v * .6, .4); if (i % 3 === 0) pluck(o, t, hz(146.83, pick([0, 3])), v * .6, 1.6); t += pick([.34, .34, .68, .51]); } return t + rnd(.7, 2.0); },
  tell: o => { tn(o, 0, .05, 'triangle', 900, 620, .8); nz(o, 0, .03, 'bandpass', 2300, 1700, 2, .6); return rnd(7, 13); }, lull: (o, n) => { const b = [4, 3, 2, 3, 1, 0]; b.forEach((d, i) => tn(o, i * .62, .60, 'sine', hz(220, d), hz(220, d) * .995, .10, .12)); return rnd(6, 9); },
  whistle: o => { bird(o, 0, 1500, .16); bird(o, .55, 1750, .13); return rnd(3.5, 6); }, eat: o => { tn(o, 0, .06, 'sine', 1900, 1850, .10); nz(o, .3, .16, 'bandpass', 700, 1200, 1.5, .12, .05); return rnd(2, 4); }, rub: o => { nz(o, 0, .3, 'bandpass', 1700, 2300, .8, .06, .1); return 1.3; }, count2: () => 9
};
const GAIN = { play: .85, tell: .55, chop: .7, sweep: .8, count: .9, grind: 1.7, carve: 1.9, lull: 1.7, whistle: 1.2, eat: 1.6, rub: 1.4 }, ALIAS = { scarve: 'carve', carve: 'carve', hold2: 'eat', beg3: 'eat' };

// ---------- 給遊戲用 ----------
const api = {
  // 換地方。n 是不是夜裡巡樓；h 上午 0、午後 1
  place(id, n = false, h = 0) { night = n; half = h; held = null; api.where(id === 'hall' ? 'hall' : id, true); const p = PL[cur]; S.setAmbience(n ? 'town:patrol:day' : id === 'hall' ? h ? 'town:inn:dusk' : 'indoor' : p.mus || 'quiet'); },
  // 同一個場景裡換了位置（樓下、二樓、房裡）
  where(id, force) { const k = /^room/.test(id) ? 'room' : PL[id] ? id : 'none'; if (k === cur && !force) return; cur = k; up(); apply(); },
  // 演出或結局時暫時換一首；null 還原
  tune(m) { if (m) { held = m; S.setAmbience(m); apply(); } else if (held) { held = null; } },
  ear(x, y, z, yaw) { ear.x = x; ear.y = y; ear.z = z; ear.yaw = yaw; },
  step(floor = PL[cur].floor, v = .20) { if (!up()) return; const o = out(null, 0, 0, v * LOUD[floor] * rnd(.8, 1.1), .5); STEP[floor](o); },
  one(kind, x = null, y = 0, z = 0, v = .5) { if (!up()) return; const o = out(x, y, z, v * (BOOST[kind] || 1), 1, 14); if (o) ONE[kind]?.(o); },
  // 每一格：住客的腳步、手上的事、火、屋子的聲音
  tick(dt, npcs, place, floorOf) {
    if (!up()) return; const f = FIRE[place]; api.T = (api.T || 0) + dt; if (api.T > .12) { api.T = 0; if (f) { const dx = f[0] - ear.x, dz = f[2] - ear.z, d = Math.hypot(dx, dz, (f[1] - ear.y) * .8); to(B.fire.gain, f[3] * (night ? .5 : 1) * clamp(1.25 - d / 9, 0, 1) ** 2 * 3, .15); if (B.fp.pan) to(B.fp.pan, clamp(Math.sin(Math.atan2(dx, -dz) - ear.yaw) * .7, -1, 1), .1); } else to(B.fire.gain, 0, .2); }
    for (const n of npcs) { const s = n.snd ||= { t: rnd(0, 1.5), w: 0 }, P = n.pos; if (n.mode === 'walk' && !n.held) { s.w += (n.v || .6) * (n.a.wk || 1) * dt; if (s.w > .56) { s.w = 0; const fl = floorOf(n), o = out(P.x, P.y, P.z, .30 * LOUD[fl], .6, 8); if (o) STEP[fl](o); } continue; }
      s.t -= dt; if (s.t > 0) continue; if (n.mode === 'sleep') { if (n.p.fake) { s.t = 3; continue; } const o = out(P.x, P.y + .4, P.z, 2.6, .3, 4.6); if (o) { nz(o, 0, 1.25, 'bandpass', 420, 620, 1.6, .15, .7); nz(o, 1.75, 1.5, 'bandpass', 560, 330, 1.4, .11, .5); if ((n.id === 'zhou' || n.id === 'he' || n.id === 'liu')) for (let i = 0; i < 9; i++) tn(o, .15 + i * .11, .10, 'sawtooth', 74, 66, .10); } s.t = rnd(3.9, 4.6); continue; }
      const m = n.a.move, k = ALIAS[m] || m, d = DOING[k]; if (!d || n.talk && k !== 'play') { s.t = .5; continue; } const o = out(P.x, P.y + 1, P.z, GAIN[k] || .6, .8, k === 'play' ? 13 : 8.5); s.t = o ? d(o, s) : 1.2; if (k === 'play' && o) api.duck = 3.5; }
    if (api.duck > 0) { api.duck -= dt; if (!api.dk) { api.dk = 1; to(A.tune.gain, .12, .5); } } else if (api.dk) { api.dk = 0; to(A.tune.gain, held ? 1 : PL[cur].tune, 1.2); }
    // 老房子的吱嘎聲，夜裡和柴房比較常
    if ((api.c = (api.c ?? 9) - dt) < 0) { api.c = night || cur === 'woodshed' ? rnd(7, 18) : rnd(24, 50); if (cur !== 'yard' && cur !== 'street') { const a = rnd(0, 6.28), o = out(ear.x + Math.sin(a) * 4, ear.y + 1.2, ear.z + Math.cos(a) * 4, night ? .8 : .5, 1.4, 10); if (o) cur === 'woodshed' && Math.random() < .5 ? chainS(o, 0, 3, .4) : creak(o, 0, .9); } }
  },
  stop() { held = null; if (A) { to(B.fire.gain, 0, .2); api.duck = 0; api.dk = 0; } }
};
const BOOST = { open: 2.4, gate: 1.9, cloth: 2.6, tea: 2.4, coin: 1.8, paper: 1.7, chain: 1.3, lock: .9 }, ONE = {
  open: o => { nz(o, 0, .03, 'bandpass', 1800, 1200, 2, .5); creak(o, .08, 1.3, 210); creak(o, .42, .9, 260); }, close: o => { creak(o, 0, .7, 230); tn(o, .38, .16, 'sine', 120, 58, 1.0); nz(o, .38, .05, 'lowpass', 900, 500, .7, .8); },
  gate: o => { nz(o, 0, .05, 'bandpass', 1300, 900, 2, .7); tn(o, .02, .10, 'triangle', 330, 210, .3); creak(o, .15, 1.7, 130); creak(o, .60, 1.4, 160); }, lock: o => { chainS(o, 0, 9, .55); nz(o, .62, .02, 'highpass', 3500, 3500, .8, .7); tn(o, .62, .09, 'triangle', 1300, 1150, .35); }, chain: o => chainS(o, 0, 5, .5),
  paper: o => { nz(o, 0, .16, 'highpass', 2600, 4200, .6, .16, .04); nz(o, .13, .10, 'highpass', 3600, 3000, .6, .12, .02); }, coin: o => { for (const [a, f] of [[0, 3300], [.07, 4100], [.15, 3650], [.21, 4400]]) { tn(o, a, .22, 'sine', f, f * .998, .10); tn(o, a, .10, 'sine', f * 1.47, f * 1.47, .05); } },
  plop: o => { tn(o, 0, .10, 'sine', 420, 150, .5); nz(o, .02, .18, 'bandpass', 900, 500, 1.2, .25, .01); }, splash: o => { nz(o, 0, .55, 'bandpass', 1500, 700, .7, .55, .01); tn(o, .03, .16, 'sine', 300, 90, .5); for (let i = 0; i < 5; i++) tn(o, .18 + i * .08, .05, 'sine', 900 + 160 * (i % 3), 600, .10); }, cast: o => { nz(o, 0, .28, 'bandpass', 1200, 3600, 1.4, .22, .06); }, bowl: o => { tn(o, 0, .30, 'sine', 1750, 1730, .22); tn(o, 0, .18, 'sine', 2890, 2870, .10); nz(o, 0, .02, 'highpass', 3000, 3000, .8, .4); }, slide: o => { nz(o, 0, .16, 'bandpass', 1300, 1900, 1.2, .22, .03); }, drum: o => { for (let i = 0; i < 7; i++) { tn(o, i * .11, .08, 'triangle', i % 2 ? 330 : 370, 200, .45); nz(o, i * .11, .02, 'bandpass', 1800, 1400, 1, .3); } },
  sword: o => { nz(o, 0, .30, 'bandpass', 2600, 6800, 3, .5, .02); tn(o, .22, .9, 'sine', 3150, 3090, .22); tn(o, .23, .7, 'sine', 4870, 4820, .13); tn(o, .22, .4, 'triangle', 1890, 1850, .10); }, cloth: o => { nz(o, 0, .22, 'bandpass', 1500, 2400, .7, .16, .07); nz(o, .24, .18, 'bandpass', 2200, 1300, .7, .12, .05); }, dig: o => { for (let i = 0; i < 3; i++) { nz(o, i * .62, .20, 'bandpass', 900, 1900, .8, .5, .03); tn(o, i * .62, .07, 'sine', 140, 70, .5); nz(o, i * .62 + .28, .18, 'highpass', 2200, 2800, .6, .12, .05); } }, tea: o => { nz(o, 0, .9, 'bandpass', 900, 2100, 3, .16, .2); tn(o, 1.0, .25, 'sine', 2300, 2290, .10); }, incense: o => { nz(o, 0, .5, 'highpass', 3500, 5000, .7, .14, .02); },
  // 狗叫：短促的喉音往下掉，帶一點氣聲；n 是叫幾聲
  bark: o => { let t = 0; for (let i = 0; i < 5; i++) { const f = rnd(330, 400); tn(o, t, .15, 'sawtooth', f * 1.15, f * .55, .34, .012); tn(o, t, .13, 'square', f * .62, f * .34, .16, .012); nz(o, t, .13, 'bandpass', 1100, 620, 1.1, .8, .01); t += i % 2 ? .48 : .30; } },
  dig1: o => { nz(o, 0, .20, 'bandpass', 900, 1900, .8, .5, .03); tn(o, 0, .07, 'sine', 140, 70, .5); nz(o, .34, .20, 'highpass', 2200, 2800, .6, .12, .05); }, growl: o => { for (let i = 0; i < 26; i++) { tn(o, i * .045, .06, 'sawtooth', rnd(78, 96), 70, .20, .012); } nz(o, 0, 1.2, 'bandpass', 380, 300, 1.4, .30, .15); }, sniff: o => { for (const [a, l] of [[0, .10], [.17, .09], [.32, .12], [.62, .10], [.78, .15]]) nz(o, a, l, 'bandpass', 2100, 3000, 1.2, .24, .03); }, whine: o => { tn(o, 0, .55, 'sine', 620, 880, .16, .10); tn(o, .52, .40, 'sine', 860, 560, .14, .04); }, pant: o => { for (let i = 0; i < 6; i++) nz(o, i * .26, .12, 'bandpass', i % 2 ? 1500 : 2100, 1200, .9, .16, .04); },
  lots: o => { for (let i = 0; i < 34; i++) { const t = i * .062 + rnd(0, .03), f = rnd(1100, 2100); tn(o, t, .05, 'triangle', f, f * .9, .20); nz(o, t, .02, 'bandpass', 3200, 2400, 1.5, .28); } }, stick: o => { tn(o, 0, .09, 'triangle', 1750, 1500, .4); tn(o, .10, .06, 'triangle', 1620, 1450, .25); tn(o, .17, .05, 'triangle', 1580, 1450, .14); }, stamp: o => { tn(o, 0, .14, 'sine', 170, 70, .8); nz(o, 0, .05, 'lowpass', 1200, 500, .7, .6); }, fire: o => { nz(o, 0, .8, 'bandpass', 700, 1500, .6, .35, .15); for (let i = 0; i < 7; i++) nz(o, .15 + i * .09, .02, 'highpass', 2500, 2500, 1, .3); }, gong: o => { for (const [m, v] of [[1, .42], [1.48, .24], [2.17, .15], [2.9, .08]]) tn(o, 0, 3.2 / m + .5, 'sine', 128 * m * .97, 128 * m, v, .02); },
  // 打更：梆子一聲接一聲，最後三下鑼
  geng: o => { for (let i = 0; i < 3; i++) { tn(o, i * .9, .08, 'triangle', 880, 700, .5); nz(o, i * .9, .03, 'bandpass', 2000, 1500, 2, .4); } for (let i = 0; i < 3; i++) { const t = 3.2 + i * 1.1; for (const [m, v] of [[1, .32], [1.48, .20], [2.17, .14], [2.9, .08]]) tn(o, t, 1.9 / m + .5, 'sine', 392 * m * .97, 392 * m, v, .01); } },
  bell: o => { for (const [m, v] of [[1, .3], [2.76, .13], [5.4, .06]]) tn(o, 0, 3.5 / m + .6, 'sine', 262 * m, 262 * m, v, .006); }
};
export default api;
