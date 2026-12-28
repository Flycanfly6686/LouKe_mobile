// 場景建模：木構件、屋瓦、格窗、燈籠都是程式生成的實體幾何，最後依材質合併
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { Reflector } from '../vendor/Reflector.js';

// ---------- 亂數與雜訊 ----------
let seed = 7; export const setSeed = v => { seed = v; }; export const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
export const pick = a => a[Math.floor(R() * a.length)];
const N = 256, lat = new Float32Array(N * N).map(() => R());
const ns = (x, y, p) => { // 可無縫拼貼的雜訊，p＝週期
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), m = (a, b) => lat[(((b % p) + p) % p) * N + (((a % p) + p) % p)];
  return (m(i, j) * (1 - u) + m(i + 1, j) * u) * (1 - v) + (m(i, j + 1) * (1 - u) + m(i + 1, j + 1) * u) * v;
};
const fbm = (x, y, p, o = 4) => { let s = 0, a = .5, t = 0; for (let k = 0; k < o; k++) { s += a * ns(x, y, p); t += a; x *= 2; y *= 2; p = Math.min(N, p * 2); a *= .5; } return s / t; };

// ---------- 程式材質 ----------
function tex(size, fn, { rep = true, nrm = 0, rough = false } = {}) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const c = mk(), g = c.getContext('2d'), im = g.createImageData(size, size), H = new Float32Array(size * size), Rg = rough ? new Uint8ClampedArray(size * size) : null;
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) { const r = fn(x / size, y / size); im.data[k * 4] = r[0] * 255; im.data[k * 4 + 1] = r[1] * 255; im.data[k * 4 + 2] = r[2] * 255; im.data[k * 4 + 3] = 255; H[k] = r[3]; if (rough) Rg[k] = r[4] * 255; }
  g.putImageData(im, 0, 0);
  const T = (cv, s) => { const t = new THREE.CanvasTexture(cv); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 12; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const o = { map: T(c, true) };
  if (nrm) {
    const c2 = mk(), g2 = c2.getContext('2d'), n = g2.createImageData(size, size);
    for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) { const dx = (H[y * size + (x + 1) % size] - H[y * size + (x + size - 1) % size]) * nrm, dy = (H[((y + 1) % size) * size + x] - H[((y + size - 1) % size) * size + x]) * nrm, l = 1 / Math.hypot(dx, dy, 1); n.data[k * 4] = (-dx * l * .5 + .5) * 255; n.data[k * 4 + 1] = (dy * l * .5 + .5) * 255; n.data[k * 4 + 2] = (l * .5 + .5) * 255; n.data[k * 4 + 3] = 255; }
    g2.putImageData(n, 0, 0); o.normalMap = T(c2);
  }
  if (rough) { const c3 = mk(), g3 = c3.getContext('2d'), n = g3.createImageData(size, size); for (let k = 0; k < Rg.length; k++) { n.data[k * 4] = n.data[k * 4 + 1] = n.data[k * 4 + 2] = Rg[k]; n.data[k * 4 + 3] = 255; } g3.putImageData(n, 0, 0); o.rough = T(c3); }
  return o;
}
const st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function makeMats(big) {
  const S = big ? 1024 : 512;
  const wood = (base, planks) => tex(S, (u, v) => {
    const pl = v * planks, id = Math.floor(pl), f = pl - id, off = lat[id * 37 + 5] * 9;
    const warp = fbm(u * 4 + off, v * 6, 64, 3), g = ns(u * 6 + off * 3, (v + warp * .012) * 230, 230 > N ? N : 230), g2 = ns(u * 3 + off, (v + warp * .03) * 70, 70);
    const gap = planks > 1 ? Math.min(f, 1 - f) * S / planks : 99, ink = st(1, 3.4, gap), crack = st(.86, .93, g2) * st(.45, .7, fbm(u * 5 + off, v * 9, 9, 2));
    const wear = fbm(u * 6, v * 6 + off, 64, 4), k = (.55 + .35 * g2 + .22 * g) * (.72 + .5 * lat[id * 91 + 3]) * (.6 + .75 * wear) * ink * (1 - crack * .8);
    return [base[0] * k, base[1] * k, base[2] * k, (g * .25 + g2 * .5) * ink - crack * .7 + ink];
  }, { nrm: 3.2 });
  const w1 = wood([.62, .5, .4], 6), w2 = wood([.5, .39, .31], 1);
  const plaster = tex(S, (u, v) => {
    const a = fbm(u * 5, v * 5, 5, 6), b = fbm(u * 14 + 3, v * 3, 14, 4), c = Math.abs(fbm(u * 6 + 9, v * 6 + 2, 6, 5) - .5), cr = 1 - st(.0, .012, c), k = (.42 + .5 * a) * (.65 + .5 * b) * (1 - cr * .5);
    return [k * .82, k * .85, k * .8, a * 1.2 - cr];
  }, { nrm: 4 });
  // 石板路：不規則石塊＋水窪（第五個值是粗糙度，水窪＝光滑）
  const G = 9, cell = (u, v) => {
    const y = v * G, r = Math.floor(y), sh = lat[r * 13 + 7] * .9, x = u * 6 + sh, c = Math.floor(x), fx = x - c, fy = y - r, id = lat[((r % G) * 17 + (((c % 6) + 6) % 6) * 31 + 11) % 60000];
    const j = (fbm(u * 24, v * 24, 24, 3) - .5) * .16; return [Math.min(Math.min(fx, 1 - fx) * 1.5, Math.min(fy, 1 - fy)) + j, id];
  };
  const stone = tex(S, (u, v) => {
    const [d, id] = cell(u, v), e = st(.03, .12, d), a = fbm(u * 18, v * 18, 18, 5), w = fbm(u * 3 + .5, v * 3, 3, 4), hgt = e * (.6 + .4 * id) + a * .35, pud = st(.47, .56, w + (1 - e) * .1 - a * .06), k = (.28 + .5 * a) * (.55 + .6 * id) * (.25 + .75 * e) * (1 - .5 * pud);
    return [k * .92, k * .97, k, hgt * (1 - pud * .93), 1 - pud];
  }, { nrm: 5, rough: true });
  const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normalMap, roughness: .78, ...o });
  const M = {
    plank: std(w1), beam: std(w2, { color: 0xa89a90 }), dark: std(w2, { color: 0x5c5450 }), rail: std(w2, { color: 0xcbb8a6 }), plaster: std(plaster, { roughness: .95 }),
    stone: std(stone, { roughness: .5 }), tile: std(plaster, { color: 0x59666a, roughness: .5 }), clay: std(plaster, { color: 0x9c8470, roughness: .38 }), glaze: std(plaster, { color: 0xb4cfcc, roughness: .16 }), iron: new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .4, metalness: .7 }),
    straw: std(w1, { color: 0xd8c08c }), cloth: std(plaster, { color: 0xc9c3b0, side: THREE.DoubleSide, roughness: 1 }), rope: new THREE.MeshStandardMaterial({ color: 0x4a4034, roughness: 1 }),
    paper: new THREE.MeshStandardMaterial({ color: 0x1b1a16, emissive: 0xffc887, emissiveIntensity: .85, map: plaster.map, emissiveMap: plaster.map, side: THREE.DoubleSide }),
    paperDim: new THREE.MeshStandardMaterial({ color: 0x8a8674, map: plaster.map, emissive: 0x9fd8cc, emissiveMap: plaster.map, emissiveIntensity: .1, side: THREE.DoubleSide }),
    lantern: new THREE.MeshStandardMaterial({ color: 0x332a1c, emissive: 0xffb562, emissiveIntensity: 2.3, side: THREE.DoubleSide }), flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4, 1.6) })
  };
  M._stone = stone; return M;
}

// ---------- 積木 ----------
const V = new THREE.Vector3(), QI = new THREE.Quaternion(), EU = new THREE.Euler();
export class Kit {
  constructor(M) { this.M = M; this.b = {}; this.st = [new THREE.Matrix4()]; this.boxes = {}; }
  get m() { return this.st.at(-1); }
  push(x, y, z, ry = 0, rx = 0, rz = 0) { this.st.push(this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)))); return this; }
  pop() { this.st.pop(); return this; }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(new THREE.Matrix4().compose(V.set(x, y, z), QI.setFromEuler(EU.set(rx, ry, rz)), new THREE.Vector3(1, 1, 1))).applyMatrix4(this.m);
    for (const k in g.attributes) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); (this.b[mat] ||= []).push(g); return this;
  }
  // 方塊：UV 依實際尺寸展開，木紋順著最長邊；邊角微微內縮，避免過度銳利
  box(mat, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.attributes.position, No = g.attributes.normal, U = g.attributes.uv, ou = R(), ov = R(), dim = [w, h, d], L = dim.indexOf(Math.max(...dim)), sc = .55;
    for (let i = 0; i < P.count; i++) { const n = [Math.abs(No.getX(i)), Math.abs(No.getY(i)), Math.abs(No.getZ(i))], ax = [0, 1, 2].filter(a => n[a] < .5), p = [P.getX(i), P.getY(i), P.getZ(i)], [a, b] = ax[0] === L ? ax : [ax[1], ax[0]]; U.setXY(i, p[a] * sc + ou, p[b] * sc + ov); }
    return this.add(mat, g, x, y, z, rx, ry, rz);
  }
  cyl(mat, r1, r2, h, x, y, z, seg = 12, rx = 0, rz = 0, open = false) { const g = new THREE.CylinderGeometry(r1, r2, h, seg, 1, open); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, U.getY(i) * h * .55 + x, U.getX(i) * r1 * 3.4); return this.add(mat, g, x, y, z, rx, 0, rz); }
  lathe(mat, pts, x, y, z, seg = 20) { return this.add(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), x, y, z); }
  build(shadow = true) { const g = new THREE.Group(); for (const k in this.b) { const m = new THREE.Mesh(mergeGeometries(this.b[k]), this.M[k]); m.castShadow = shadow && !['paper', 'lantern', 'flame'].includes(k); m.receiveShadow = true; g.add(m); } this.b = {}; return g; }

  // ---- 構件 ----
  lattice(w, h, lit, nx = 4, ny = 5) { // 格窗，中心在原點，面向 +z
    const t = .028; this.box(lit ? 'paper' : 'paperDim', w, h, .01, 0, 0, -.03);
    for (const s of [-1, 1]) { this.box('dark', .07, h + .14, .09, s * (w / 2 + .035), 0, 0); this.box('dark', w, .07, .09, 0, s * (h / 2 + .035), 0); }
    for (let i = 1; i < nx; i++) this.box('dark', t, h, .035, -w / 2 + w * i / nx, 0, 0);
    for (let i = 1; i < ny; i++) this.box('dark', w, t, .035, 0, -h / 2 + h * i / ny, .004);
    for (let i = 0; i < nx; i++) if (i % 2) this.box('dark', w / nx, t * .8, .03, -w / 2 + w * (i + .5) / nx, 0, .002, 0, 0, .6);
    return this;
  }
  door(w, h) { this.box('plank', w, h, .06, 0, h / 2, 0, 0, 0, 0); for (const y of [.12, .5, .88]) this.box('dark', w - .04, .1, .03, 0, h * y, .045); for (const s of [-1, 1]) this.box('dark', .07, h, .03, s * (w / 2 - .035), h / 2, .045); return this; }
  roof(len, dep, rise, tiles = true) { // 單坡瓦頂：沿 x 長 len，由 z=0 高處往 +z 低處；簷口微翹
    const n = 10, cur = t => rise * Math.pow(1 - t, 1.35) + Math.pow(t, 6) * .1; 
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, y0 = cur(a), y1 = cur(b), dz = dep / n, L = Math.hypot(dz, y1 - y0); this.box('dark', len, .05, L + .03, 0, (y0 + y1) / 2 - .05, dep * (a + b) / 2, Math.atan2(y0 - y1, dz)); }
    if (tiles) for (let x = -len / 2 + .1; x < len / 2; x += .23) {
      const pts = []; for (let i = 0; i <= n; i++) pts.push(new THREE.Vector3(x + R(-.008, .008), cur(i / n) + .02, dep * i / n)); this.add('tile', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, .068, 6));
      for (let i = 1; i <= 7; i++) { const t = i / 7; this.add('tile', new THREE.CylinderGeometry(.082, .082, .035, 7), x, cur(t) + .025, dep * t - .02, Math.PI / 2 + Math.atan2(cur(Math.max(0, t - .1)) - cur(t), dep * .1), 0, 0); }
    } else this.box('tile', len, .04, dep, 0, rise * .45, dep / 2, Math.atan2(rise, dep));
    this.box('dark', len, .14, .06, 0, cur(1) - .07, dep - .04); this.add('tile', new THREE.CylinderGeometry(.13, .13, len, 8), 0, rise + .08, 0, 0, 0, Math.PI / 2);
    for (let x = -len / 2 + .2; x < len / 2; x += .5) this.box('beam', .07, .09, dep * .9, x, rise * .32, dep * .52, Math.atan2(rise, dep) * .75);
    return this;
  }
  railing(len, h = .85) { this.box('rail', len, .07, .09, 0, h, 0).box('rail', len, .05, .06, 0, .14, 0).box('rail', len, .04, .05, 0, h * .72, 0); for (let x = -len / 2; x <= len / 2 + .01; x += len / Math.round(len / .17)) this.box('rail', .035, h, .035, x, h / 2, 0); for (let x = -len / 2; x <= len / 2 + .01; x += len / Math.max(1, Math.round(len / 1.5))) this.box('beam', .11, h + .16, .11, x, h / 2 + .05, 0); return this; }
  lantern(x, y, z, s = 1, rope = .5) { // 六角宮燈
    this.push(x, y, z, R(0, 1)); const r = .15 * s, h = .36 * s; this.cyl('lantern', r, r * .86, h, 0, 0, 0, 6, 0, 0, true);
    for (const k of [1, -1]) this.cyl('dark', r * (k > 0 ? 1.28 : 1), r * (k > 0 ? 1.1 : 1.15), .045 * s, 0, k * h / 2, 0, 6); this.cyl('dark', r * .3, r * 1.25, .1 * s, 0, h / 2 + .06 * s, 0, 6);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; this.box('dark', .018 * s, h, .018 * s, Math.sin(a) * r * .95, 0, Math.cos(a) * r * .95); } this.box('dark', .012, rope, .012, 0, h / 2 + rope / 2 + .1 * s, 0); this.cyl('rope', .018 * s, .03 * s, .16 * s, 0, -h / 2 - .1 * s, 0, 6); return this.pop();
  }
  jar(x, y, z, s = 1, mat = 'clay', cover = false) { this.lathe(mat, [[0, 0], [.17, 0], [.25, .12], [.27, .26], [.22, .4], [.15, .46], [.17, .5], [.14, .5], [.12, .44]].map(p => [p[0] * s, p[1] * s]), x, y, z); if (cover) this.lathe('cloth', [[.17, .44], [.18, .5], [.1, .56], [0, .57]].map(p => [p[0] * s, p[1] * s]), x, y, z, 12); return this; }
  barrel(x, z, s = 1) { this.lathe('plank', [[0, 0], [.26, 0], [.32, .35], [.27, .7], [.25, .7], [.24, .62], [0, .62]].map(p => [p[0] * s, p[1] * s]), x, 0, z, 16); for (const y of [.12, .35, .58]) this.add('iron', new THREE.TorusGeometry((.325 - Math.abs(y - .35) * .13) * s, .012, 5, 18), x, y * s, z, Math.PI / 2); return this; }
  crate(x, y, z, s, ry = 0) { this.push(x, y, z, ry).box('plank', s, s, s, 0, s / 2, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('beam', .06, s + .02, .06, a * s / 2, s / 2, b * s / 2).box('beam', s, .06, .06, 0, s / 2 + a * s / 2, b * s / 2); return this.pop(); }
  basket(x, z, s = 1) { for (let i = 0; i < 7; i++) this.add('straw', new THREE.TorusGeometry((.2 + i * .017) * s, .025 * s, 5, 16), x, (.03 + i * .05) * s, z, Math.PI / 2); return this; }
  table(x, z, ry, sides = [-1, 1], w = 1.5, d = .9) { this.push(x, 0, z, ry); for (let i = 0; i < 4; i++) this.box('rail', w, .055, d / 4 - .008, 0, .76, (i - 1.5) * d / 4); this.box('beam', w - .2, .09, .05, 0, .68, d / 2 - .1).box('beam', w - .2, .09, .05, 0, .68, -d / 2 + .1); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('beam', .075, .74, .075, a * (w / 2 - .12), .37, b * (d / 2 - .1), 0, 0, a * .03); for (const b of sides) this.bench(0, b * (d / 2 + .32), w * .92); 
    this.lathe('glaze', [[0, 0], [.055, 0], [.09, .07], [.08, .15], [.03, .22], [.035, .27], [.045, .28]], -.62, .79, .02, 16); for (let i = 0; i < 3; i++) this.lathe('glaze', [[0, 0], [.03, 0], [.065, .05], [.06, .05], [.025, .01]], R(-.05, .5), .79, R(-.25, .25), 12); return this.pop(); }
  bench(x, z, w) { this.box('rail', w, .05, .24, x, .45, z); for (const a of [-1, 1]) for (const b of [-1, 1]) this.box('beam', .05, .45, .05, x + a * (w / 2 - .12), .22, z + b * .08, b * .12); return this; }
}
function signTex(txt, bg, fg, w, h, vert) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${R(0, .16)})`; g.fillRect(R(0, w), R(0, h), R(1, 5), R(10, 130)); }
  g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24); g.globalAlpha = .92; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = txt.length, s = vert ? Math.min(w * .7, h / n * .85) : Math.min(h * .7, w / n * .85); g.font = `900 ${s}px "LXGW WenKai TC","DFKai-SB","KaiTi","BiauKai",serif`;
  [...txt].forEach((ch, i) => vert ? g.fillText(ch, w / 2, h * (i + .5) / n) : g.fillText(ch, w * (n - i - .5) / n, h / 2));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const sign = (g, txt, w, h, pos, ry, vert = true, lit = .15) => { const t = signTex(txt, '#4a3a2b', '#e9dcc0', vert ? 192 : 512, vert ? 512 : 192, vert); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .05), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: lit, roughness: .8 })); m.position.set(...pos); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
export const cloth = (g, txt, w, h, pos, ry) => { const t = signTex(txt, '#b9b096', '#1c1712', 256, 640, true), geo = new THREE.PlaneGeometry(w, h, 10, 24), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 1, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .05 })); m.position.set(...pos); m.rotation.y = ry; m.castShadow = true; m.userData.b = geo.attributes.position.array.slice(); m.userData.h = h; g.add(m); return m; };
export const waveCloth = (m, t, amp = 1) => { const p = m.geometry.attributes.position, b = m.userData.b, h = m.userData.h; for (let i = 0; i < p.count; i++) { const y = b[i * 3 + 1], k = (h / 2 - y) / h; p.setZ(i, (Math.sin(t * 1.9 + y * 3 + b[i * 3] * 4) * .06 + Math.sin(t * .8) * .09) * k * amp); } p.needsUpdate = true; m.geometry.computeVertexNormals(); };

// 光暈：便宜的體積光
const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(.25, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export const glow = (g, x, y, z, s, col, o = .5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };

// 濕地倒影
export function wet(M, w, d, rep, size, strength, ripples) {
  const m = new Reflector(new THREE.PlaneGeometry(w, d), {
    textureWidth: size, textureHeight: size, clipBias: .002, multisample: 0,
    shader: {
      name: 'Wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tR: { value: null }, tN: { value: null }, uT: { value: 0 }, uS: { value: strength }, uRep: { value: new THREE.Vector2() }, uRip: { value: ripples ? 1 : 0 } },
      vertexShader: `uniform mat4 textureMatrix;varying vec4 vP;varying vec2 v;varying vec3 vW;void main(){v=uv;vP=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D tDiffuse,tR,tN;uniform vec2 uRep;uniform float uT,uS,uRip;varying vec4 vP;varying vec2 v;varying vec3 vW;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        void main(){float pud=1.-texture2D(tR,v*uRep).r;vec2 n=(texture2D(tN,v*uRep).xy-.5)*(1.-pud*.9)*.16;float d=distance(cameraPosition,vW);
        if(uRip>.5&&d<16.)for(int i=0;i<3;i++){vec2 q=vW.xz*(1.7+float(i)*.9)+float(i)*5.3;vec2 c=floor(q);float ph=fract(uT*.9+h(c+float(i)));vec2 o=fract(q)-.5-(vec2(h(c+3.1),h(c+7.7))-.5)*.5;float r=length(o);n+=normalize(o+1e-4)*sin((r-ph*.45)*70.)*smoothstep(.07,.0,abs(r-ph*.45))*(1.-ph)*.02;}
        vec2 u=vP.xy/vP.w+n*vec2(1.,1.6);vec3 c=texture2D(tDiffuse,u).rgb*.5+texture2D(tDiffuse,u+vec2(.002,.006)).rgb*.25+texture2D(tDiffuse,u-vec2(.002,.006)).rgb*.25;
        vec3 V=normalize(cameraPosition-vW);float f=.06+.94*pow(1.-max(V.y,0.),4.);gl_FragColor=vec4(min(c,vec3(3.))*f*uS*(.3+.7*pud)*smoothstep(45.,18.,d),1.);}`
    }
  });
  Object.assign(m.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); const u = m.material.uniforms; u.tR.value = M._stone.rough; u.tN.value = M._stone.normalMap; u.uRep.value.copy(rep); m.rotation.x = -Math.PI / 2; return m;
}
export function ground(M, w, d, m) { const g = new THREE.PlaneGeometry(w, d), mt = M.stone.clone(), rep = new THREE.Vector2(w / m, d / m); for (const k of ['map', 'normalMap']) { mt[k] = mt[k].clone(); mt[k].repeat.copy(rep); } const o = new THREE.Mesh(g, mt); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; return [o, rep]; }

// ============ 雨夜長街 ============
const RAINV = `attribute vec4 a;uniform float t;varying float v,o;void main(){float y=mod(a.y-t*9.*a.w,9.);vec3 p=vec3(a.x+y*.09,y,a.z);vec4 m=viewMatrix*modelMatrix*vec4(p,1.);float d=-m.z;m.xy+=vec2(position.x*(.0035+d*.0009)+position.y*.036,position.y*.42*a.w);v=position.y+.5;o=smoothstep(.6,2.,d)*smoothstep(26.,8.,d);gl_Position=projectionMatrix*m;}`, RAINF = `varying float v,o;void main(){gl_FragColor=vec4(vec3(.42,.85,.77)*.34*o*v,1.);}`;
export function makeStreet(M, q) {
  seed = 4242; const sc = new THREE.Scene(); sc.background = new THREE.Color(0x07201f); sc.fog = new THREE.FogExp2(0x0c3230, .036); const K = new Kit(M), flick = [];
  const [gr, rep] = ground(M, 26, 80, 3.4); gr.position.set(0, 0, -36); sc.add(gr);
  const wt = wet(M, 26, 80, rep, q.refl, 1.5, true); wt.position.set(0, .006, -36); sc.add(wt);
  const words = ['米行', '當舖', '藥鋪', '茶', '酒', '布莊', '鐵匠', '香燭', '棺木', '客舍', '豆腐', '雜貨'], lights = [];
  const house = (side, z, w, i) => { // 面向街心的兩層樓
    const h1 = R(2.7, 3.1), h2 = R(2.2, 2.7), x = side * R(3.7, 4.3), over = R(.35, .75), lit = R() < .6;
    K.push(x, 0, z, -side * Math.PI / 2 + R(-.03, .03), 0, R(-.012, .012)); // 局部 +z 朝街心
    K.box('plaster', w, h1, .2, 0, h1 / 2, -.12).box('stone', w + .1, .22, .7, 0, .11, .1); const nb = Math.max(2, Math.round(w / 1.5));
    for (let k = 0; k <= nb; k++) K.box('beam', .17, h1, .19, -w / 2 + w * k / nb, h1 / 2, 0);
    K.box('beam', w + .3, .2, .24, 0, h1 - .1, 0).box('dark', w, .12, .1, 0, 1, .02);
    for (let k = 0; k < nb; k++) { const cx = -w / 2 + w * (k + .5) / nb, bw = w / nb - .25; K.push(cx, 0, .06); if (k === (i % nb)) { for (const s of [-1, 1]) K.push(s * bw / 4, .2, 0).door(bw / 2 - .02, 2.05).pop(); K.push(0, h1 - .42, 0).lattice(bw, .3, lit, 6, 2).pop(); } else { K.box('plank', bw, .78, .05, 0, .58, 0); K.push(0, 1.72, 0).lattice(bw - .1, 1.2, lit && R() < .75, 5, 6).pop(); } K.pop(); }
    // 二樓外挑
    K.push(0, h1, over); K.box('plank', w + .1, .12, over * 2 + .3, 0, .06, -over); for (let k = 0; k <= nb; k++) K.box('beam', .12, .14, over * 2 + .5, -w / 2 + w * k / nb, -.05, -over).box('beam', .1, over * 1.3, .1, -w / 2 + w * k / nb, -.4, -over / 2, -.75);
    K.box('plaster', w, h2, .14, 0, h2 / 2, -.4); for (let k = 0; k <= nb; k++) K.box('beam', .13, h2, .15, -w / 2 + w * k / nb, h2 / 2, -.32);
    for (let k = 0; k < nb; k++) K.push(-w / 2 + w * (k + .5) / nb, h2 * .55, -.29).lattice(w / nb - .4, h2 * .55, R() < .55, 4, 5).pop(); K.push(0, .1, 0).railing(w, .75).pop();
    K.push(0, h2, -.9).roof(w + .7, 1.9 + R(0, .4), 1, z > -34).pop().pop();
    // 一樓披簷
    if (i % 3 !== 1) K.push(0, h1 - .5, .05).roof(w * .7, 1.05, .35, z > -26).pop();
    K.pop(); const wd = words[(i * 5 + (side > 0 ? 3 : 0)) % words.length]; sign(sc, wd, .46, 1.35, [side * (Math.abs(x) - 1.35 - over), h1 + .35, z + w * .32], R(-.12, .12), true, .22); if (i % 2) sign(sc, wd, 1.5, .5, [side * (Math.abs(x) - .3), h1 - .35, z - w * .1], -side * Math.PI / 2, false, .16);
    const lx = side * (Math.abs(x) - 1.15), ly = h1 - .75; if (i % 2 === (side > 0 ? 1 : 0) || z > -8) { K.lantern(lx, ly, z + w * .36, 1.15, .4); glow(sc, lx, ly, z + w * .36, 2.6, 0xffb060, .42); lights.push([lx, ly - .1, z + w * .36]); }
    // 門前雜物
    const ex = side * (Math.abs(x) - .85); for (let k = 0; k < 3; k++) { const zz = z + R(-w / 2, w / 2), t = R(); t < .3 ? K.barrel(ex + R(-.2, .2), zz, R(.85, 1.15)) : t < .55 ? K.crate(ex, 0, zz, R(.4, .65), R(0, 1)) : t < .8 ? K.jar(ex, 0, zz, R(1, 1.6), 'clay', R() < .5) : K.basket(ex, zz, R(.9, 1.3)); }
  };
  for (const s of [-1, 1]) { let z = -3.4 - (s > 0 ? .8 : 0), i = 0; while (z > -52) { const w = R(4.2, 5.8); house(s, z - w / 2, w, i++); z -= w + R(.05, .6); } }
  // 橫街繩燈、板車、街底牌樓與遠塔
  for (const z of [-14, -25, -37]) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector3(-3 + 6 * t, 4.5 - Math.sin(Math.PI * t) * .6, z)); } K.add('rope', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .015, 4)); for (const t of [.25, .5, .75]) { const p = pts[t * 12]; K.lantern(p.x, p.y - .45, z, 1, .15); glow(sc, p.x, p.y - .45, z, 2, 0xffb060, .3); } }
  K.push(2.1, .1, -9.5, .5, 0, .07); K.box('plank', 1.1, .07, 2, 0, .62, 0); for (const a of [-1, 1]) { K.box('beam', .07, .07, 3.2, a * .5, .6, .7); K.add('beam', new THREE.TorusGeometry(.48, .045, 6, 24), a * .62, .48, -.2, 0, Math.PI / 2, 0); for (let i = 0; i < 6; i++) K.box('beam', .03, .9, .04, a * .62, .48, -.2, i * Math.PI / 6); } K.crate(-.15, .66, -.4, .5, .2).crate(.25, .66, .3, .4, .6).pop();
  K.push(0, 0, -55); for (const x of [-3.2, -1.7, 1.7, 3.2]) K.cyl('beam', .2, .24, 6, x, 3, 0); K.box('beam', 7.4, .5, .4, 0, 4.7, 0).box('beam', 7, .3, .3, 0, 3.9, 0); K.push(0, 5.5, 0).roof(8.4, 1.6, 1.1, false).pop().push(0, 5.5, 0, Math.PI).roof(8.4, 1.6, 1.1, false).pop().pop();
  K.push(5, 0, -78); for (let i = 0; i < 6; i++) { const r = 4.2 - i * .5; K.cyl('dark', r * .7, r * .75, 3, 0, 2 + i * 3.4, 0, 8); K.cyl('tile', r * .55, r * 1.25, .9, 0, 4 + i * 3.4, 0, 8); } K.cyl('iron', .05, .4, 4, 0, 24, 0, 8).pop();
  sc.add(K.build());
  const flags = [cloth(sc, '茶', .7, 1.6, [-2.45, 3.1, -6.2], .25), cloth(sc, '酒', .65, 1.7, [2.25, 3.2, -11.5], -.3), cloth(sc, '當', .7, 1.5, [-2.3, 3.5, -18], .15)];

  // 客棧大門：門框、雙開門、門檻、簷下燈籠
  const D = new Kit(M); for (const s of [-1, 1]) D.box('beam', .3, 3.2, .34, s * 1.33, 1.6, 0).box('plaster', 2.6, 3.4, .26, s * 2.75, 1.7, 0).box('stone', .5, .4, .55, s * 1.35, .2, -.05); D.box('beam', 3.4, .34, .36, 0, 2.95, 0).box('dark', 2.5, .18, .22, 0, .09, 0); D.push(0, 3.4, -.1, Math.PI).roof(6, 1.5, .55).pop(); sc.add(D.build());
  const lk = new Kit(M); lk.lantern(0, 0, 0, 1.15, .4); const doorLan = lk.build(); doorLan.position.set(-1.0, 2.33, -.55); sc.add(doorLan); const dgl = glow(sc, -1.0, 2.33, -.55, 1.7, 0xffa850, .35);
  const leaf = s => { const k = new Kit(M); k.push(-s * .59, 0, 0).door(1.18, 2.72); k.push(0, 0, 0, Math.PI).door(1.18, 2.72).pop(); k.add('iron', new THREE.TorusGeometry(.09, .014, 6, 20), -s * .42, 1.28, .09); k.pop(); const g = new THREE.Group(); g.add(k.build()); g.position.set(s * 1.18, .1, .04); sc.add(g); return g; };
  const dl = leaf(-1), dr = leaf(1);

  // 光
  const sky = new THREE.HemisphereLight(0x5fc9b8, 0x06201d, .55); sc.add(sky);
  const moon = new THREE.DirectionalLight(0x74e0cc, 1.1); moon.position.set(6, 14, -30); moon.target.position.set(0, 0, -8); sc.add(moon, moon.target);
  const key = new THREE.SpotLight(0xd2f3de, 16, 12, .75, .7, 1.7); key.position.set(-1.0, 2.45, .35); key.target.position.set(.05, 1.25, -1.5); key.castShadow = true; key.shadow.mapSize.setScalar(q.shadow); key.shadow.bias = -.0012; key.shadow.normalBias = .012; key.shadow.camera.near = .3; key.shadow.camera.far = 9; key.shadow.radius = 4; sc.add(key, key.target);
  const rim = new THREE.SpotLight(0x7ff5dd, 60, 14, .7, .8, 1.6); rim.position.set(2.6, 3.4, -5.6); rim.target.position.set(0, 1.3, -1.4); sc.add(rim, rim.target);
  const rim2 = new THREE.SpotLight(0x7ff5dd, 34, 12, .7, .8, 1.6); rim2.position.set(-3, 2.6, -4.6); rim2.target.position.set(0, 1.2, -1.4); sc.add(rim2, rim2.target);
  lights.sort((a, b) => b[2] - a[2]).slice(0, q.lights).forEach(p => { const l = new THREE.PointLight(0xffa552, 7, 9, 1.8); l.position.set(...p); sc.add(l); flick.push(l); });
  // 街心的青光（原作街景最亮的那一塊）
  for (const [z, i] of [[-13, 26], [-26, 60], [-42, 130]]) { const l = new THREE.PointLight(0x63e6cd, i, 26, 1.6); l.position.set(0, 5, z); sc.add(l); }
  glow(sc, 0, 3.5, -48, 26, 0x3fae9c, .55); glow(sc, 0, 1, -30, 14, 0x3fae9c, .2);

  // 雨
  const nR = q.rain, rg = new THREE.InstancedBufferGeometry(); const qd = new THREE.PlaneGeometry(1, 1); rg.index = qd.index; rg.attributes.position = qd.attributes.position; const a = new Float32Array(nR * 4); for (let i = 0; i < nR; i++) { a[i * 4] = R(-7, 7); a[i * 4 + 1] = R(0, 9); a[i * 4 + 2] = -(R() ** 1.4) * 26 - .75; a[i * 4 + 3] = R(.7, 1.3); } rg.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); rg.instanceCount = nR;
  const rm = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: RAINV, fragmentShader: RAINF });
  const rain = new THREE.Mesh(rg, rm); rain.frustumCulled = false; rain.renderOrder = 5; sc.add(rain);

  return { sc, key, rim, rim2, doors: [dl, dr], setDoor(o) { dl.rotation.y = -o * 1.75; dr.rotation.y = o * 1.75; this.keyI = 3 + 15 * o; this.inn.intensity = 9 - 8.4 * o; key.position.z = .35 + .5 * (1 - o); }, wet: wt,
    expo: 1.12, tick(t) { rm.uniforms.t.value = t; wt.material.uniforms.uT.value = t; flags.forEach((f, i) => waveCloth(f, t + i * 2)); const f = 1 + Math.sin(t * 9) * .04 + Math.sin(t * 23.7) * .035; key.intensity = this.keyI * f; dgl.material.opacity = .33 * f; doorLan.rotation.z = Math.sin(t * 1.3) * .035; flick.forEach((l, i) => l.intensity = 7 * (1 + Math.sin(t * 7 + i * 4) * .06 + Math.sin(t * 17 + i) * .05)); }, keyI: 16 };
}

// 座位上的圓凳：有人坐下時收起來（人物模型自己帶凳子）
export const stool = (M, sc, p) => { const k = new Kit(M); k.cyl('rail', .165, .165, .035, 0, .385, 0, 18).cyl('beam', .15, .16, .05, 0, .345, 0, 18); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; k.box('beam', .038, .34, .038, Math.sin(a) * .115, .17, Math.cos(a) * .115, Math.cos(a) * -.1, 0, Math.sin(a) * .1); } k.cyl('beam', .12, .12, .025, 0, .12, 0, 14); const g = k.build(); g.position.set(p.x, 0, p.z); g.rotation.y = p.ry; sc.add(g); return g; }
// 雨絲：x、z 範圍 [x0, x1]、[z0, z1]
export function makeRain(n, x0, x1, z0, z1, dry = () => false) { // dry：屋頂底下不下雨
  const rg = new THREE.InstancedBufferGeometry(), qd = new THREE.PlaneGeometry(1, 1), a = new Float32Array(n * 4); rg.index = qd.index; rg.attributes.position = qd.attributes.position; for (let i = 0; i < n; i++) { let x, z; do { x = R(x0, x1); z = R(z0, z1); } while (dry(x, z)); a.set([x, R(0, 9), z, R(.7, 1.3)], i * 4); } rg.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); rg.instanceCount = n;
  const m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: RAINV, fragmentShader: RAINF })); m.frustumCulled = false; m.renderOrder = 5; return m;
}
// ============ 歸雁樓大堂 ============
// 樓梯：梯腳 x0、梯頂 x1，中線 z；二樓地板高 UPY
export const STAIR = { x0: -1.35, x1: 3.95, z: -10.5 }, UPY = 3.3;
const TABLES = [[-1.75, -1.9, .12], [-2.2, -5.2, -.08], [1.0, -4.3, .1], [-2.3, -13.1, .05], [.6, -7.2, -.12]], FIRE = [2.15, -.75];
// 不能走的地方：['b', 中心 x, z, 半寬, 半深, 轉角] 或 ['c', x, z, 半徑]
export const SOLID = [...TABLES.map(([x, z, r]) => ['b', x, z, .77, z < -8 ? .95 : .47, r]), ...[-1, 1].flatMap(s => [0, -3, -6, -9, -12, -15].map(z => ['c', s * 3.55, z, .27])), ['b', 3.45, -4.4, .42, 2.36, 0], ['b', 5.15, -4.4, .24, 2.3, 0], ['b', 1.25, STAIR.z, 2.25, .74, 0], ['c', FIRE[0], FIRE[1], .36],
  ...[[-4.7, -1.1, .42], [-4.9, -2, .36], [-4.8, -7.8, .44], [4.7, -9.5, .47], [4.9, -10.6, .4], [3, -12.8, .42], [-4.8, -4.4, .36], [-4.7, -5.3, .33], [-4.75, -6.3, .42], [4.8, -1.3, .48], [-4.3, -10, .4]].map(a => ['c', ...a])];
// 二樓三間客房的門
export const UPDOORS = [{ id: 'room3', z: -1.0, s: -1.08, n: '雅間' }, { id: 'room2', z: -7.6, s: -1.08, n: '地字房' }, { id: 'room1', z: -14.2, s: 1.08, n: '天字房' }];   // s 門牌在門的哪一側
// 二樓迴廊：中間挑空
export const UPSOLID = [['b', 0, -5.7, 3.66, 6.42, 0], ...[-1, 1].flatMap(s => [-12, -15].map(z => ['c', s * 3.55, z, .22])), ['c', -4.95, -13.9, .4], ['c', -4.95, -13.05, .42],
  // 走廊前後的盡頭，還有跟客房之間的牆（留門洞）
  ['b', 0, 3, 5.4, 3.25, 0], ['b', 0, -17.7, 5.4, 3, 0], ...[[4, -.35], [-1.65, -6.95], [-8.25, -13.55], [-14.85, -20]].map(([a, b]) => ['b', 5.45, (a + b) / 2, .25, (a - b) / 2, 0])], UPBOUND = [-5.2, 10.62, -18.55, .55];
export const UPSTATIONS = [{ k: 'stand', x: 3.95, z: -3, ry: -Math.PI / 2 }, { k: 'stand', x: -4.0, z: -5.6, ry: Math.PI / 2 }, { k: 'stand', x: -1.6, z: -12.45, ry: 0 }, { k: 'stand', x: 1.4, z: -13.6, ry: .4 }, { k: 'stand', x: -4.7, z: -10.4, ry: 1.2 }];
export const BOUND = [-5.15, 5.15, -14.6, 3.5];
// 站位：k 種類（seat 坐、fire 烤火、story 說書、counter 櫃台後、stand 站）、位置、面向（0 朝大門）、t 桌號（同桌兩人可以交談）
const seat = (t, sx, sz) => { const [x, z, r] = TABLES[t], c = Math.cos(r), n = Math.sin(r); return { k: 'seat', t, x: x + sx * c + sz * n, z: z - sx * n + sz * c, ry: r + (sz > 0 ? Math.PI : 0) }; };
export const STATIONS = [seat(0, -.3, -.83), seat(0, .3, .83), seat(1, .3, -.83), seat(1, -.3, .83), seat(2, .28, -.83), seat(2, -.3, .83), seat(4, -.3, -.83), seat(4, .3, .83),
  { k: 'fire', x: FIRE[0] - .02, z: FIRE[1] - .82, ry: 0 }, { k: 'fire', x: FIRE[0] - .8, z: FIRE[1] + .25, ry: 1.9 }, { k: 'story', x: -.35, z: -3.35, ry: -.15 }, { k: 'counter', x: 4.4, z: -3.7, ry: -Math.PI / 2 }, { k: 'counter', x: 4.4, z: -5.3, ry: -Math.PI / 2 },
  { k: 'stand', x: 2.5, z: -3.3, ry: 1.3 }, { k: 'stand', x: -2.9, z: -.55, ry: .5 }, { k: 'stand', x: -4.75, z: -3.25, ry: -Math.PI / 2 + .5 }, { k: 'stand', x: 2.75, z: -6.6, ry: -.9 }, { k: 'stand', x: -2.75, z: 1.9, ry: 1.9 }, { k: 'stand', x: 3.7, z: 1.5, ry: -1.3 }, { k: 'stand', x: -3.6, z: -7.3, ry: 1.1 }, { k: 'stand', x: -.2, z: -6.1, ry: .2 }];
export function makeHall(M, q) {
  seed = 991; const sc = new THREE.Scene(); sc.background = new THREE.Color(0x020807); sc.fog = new THREE.FogExp2(0x06201d, .03); const K = new Kit(M), W = 11, L = 15, F = 3.25, T = 6.4, lan = [];
  const [gr, rep] = ground(M, W, L + 4, 3.2); gr.position.z = -L / 2 + 2; sc.add(gr); const wt = wet(M, W, L + 4, rep, q.refl, .5, false); wt.position.set(0, .006, -L / 2 + 2); sc.add(wt);
  const lamp = (x, y, z, s = 1, r = .6) => { K.lantern(x, y, z, s, r); lan.push([x, y, z]); glow(sc, x, y, z, 2.6 * s, 0xffa850, .42); };
  // 牆與樑柱
  for (const s of [-1, 1]) K.box('plaster', W / 2 - .75, T, .2, s * (W / 4 + .375), T / 2, -L); K.box('plaster', 1.5, T - 2.3, .2, 0, (T + 2.3) / 2, -L); K.box('plaster', .2, T, L + 4, -W / 2, T / 2, -L / 2 + 2).box('plaster', .2, UPY, L + 4, W / 2, UPY / 2, -L / 2 + 2);
  { let a = 4; for (const d of [...UPDOORS, null]) { const b = d ? d.z + .65 : -L; K.box('plaster', .2, T - UPY, a - b, W / 2, (T + UPY) / 2, (a + b) / 2); if (d) { K.box('plaster', .2, T - UPY - 2.2, 1.3, W / 2, (T + UPY + 2.2) / 2, d.z).box('dark', .3, .06, 1.3, W / 2, UPY - .01, d.z); a = d.z - .65; } } }
  for (const s of [-1, 1]) for (let z = 0; z >= -L; z -= 3) { K.cyl('beam', .17, .19, T, s * 3.55, T / 2, z, 14); K.cyl('stone', .25, .3, .22, s * 3.55, .11, z, 14); K.box('beam', .22, T, .22, s * (W / 2 - .15), T / 2, z); K.box('beam', 2.1, .22, .2, s * 4.55, F - .15, z); K.box('beam', .12, .7, .12, s * 3.25, F - .5, z, 0, 0, s * .8); }
  for (let z = 1; z >= -L; z -= 3) { K.box('beam', W, .34, .28, 0, T - .35, z); K.box('beam', .16, .8, .16, 0, T - .1, z); K.box('beam', 3.6, .16, .16, -1.7, T + .02, z, 0, 0, .28).box('beam', 3.6, .16, .16, 1.7, T + .02, z, 0, 0, -.28); }
  for (let x = -5; x <= 5; x += 1) K.box('dark', .1, .12, L + 4, x, T - .1, -L / 2 + 2); K.box('plank', W, .05, L + 4, 0, T + .4, -L / 2 + 2);
  // 二樓迴廊（兩側＋後方）
  for (const s of [-1, 1]) { K.box('plank', 2, .1, L, s * 4.5, F, -L / 2); K.box('beam', .22, .3, L, s * 3.55, F - .05, -L / 2); if (s < 0) K.push(s * 3.52, F + .05, -L / 2, Math.PI / 2).railing(L, .9).pop(); else for (const [a, b] of [[0, STAIR.z + .72], [STAIR.z - .72, -L + 3]]) K.push(3.52, F + .05, (a + b) / 2, Math.PI / 2).railing(a - b, .9).pop(); K.push(s * 4.5, F + .05, -.03).railing(1.95, .9).pop();
    for (let z = -1.5, i = 0; z > -L; z -= 3, i++) { if (s > 0 && UPDOORS.some(d => Math.abs(d.z - z) < 1.55)) continue; K.push(s * (W / 2 - .12), F + 1.45, z, -s * Math.PI / 2).lattice(1.5, 1.1, R() < .5, 6, 5).pop(); } }
  for (const d of UPDOORS) { for (const q of [-1, 1]) K.box('beam', .3, 2.3, .13, W / 2, UPY + 1.12, d.z + q * .70); K.box('beam', .32, .15, 1.56, W / 2, UPY + 2.26, d.z); }
  K.box('plank', 7.2, .1, 3, 0, F, -L + 1.5).box('beam', 7.2, .32, .24, 0, F - .05, -L + 3); K.push(0, F + .05, -L + 3).railing(7, .9).pop();
  for (const x of [-2.3, 0, 2.3]) K.push(x, F + 1.45, -L + .14).lattice(1.5, 1.3, x !== 0, 6, 6).pop(); for (const x of [-2.4, 2.6]) K.push(x, 1.7, -L + .14).lattice(1.7, 1.5, true, 7, 6).pop(); for (const s of [-1, 1]) K.box('beam', .16, 2.4, .34, s * .82, 1.2, -L); K.box('beam', 1.8, .16, .34, 0, 2.38, -L).box('stone', 1.5, .03, .3, 0, .0, -L);
  // 左牆窗、板壁
  for (const s of [-1, 1]) for (let z = -1.5; z > -L; z -= 3) { K.push(s * (W / 2 - .12), 0, z, -s * Math.PI / 2); K.box('plank', 2.7, 1, .05, 0, .5, .02); if (s < 0) K.push(0, 1.85, 0).lattice(1.7, 1.3, false, 7, 6).pop(); K.pop(); }
  // 前牆、大門（掌櫃房在櫃台後，客人從這裡進來）
  K.push(0, 0, 3.98, Math.PI); for (const s of [-1, 1]) K.box('plaster', W / 2 - 1.24, T, .2, s * (W / 4 + .62), T / 2, -.05); K.box('plaster', 2.48, T - 2.76, .2, 0, (T + 2.76) / 2, -.05).box('stone', 2.48, .03, .4, 0, .0, -.05); for (const s of [-1, 1]) { K.box('beam', .26, 3.1, .3, s * 1.36, 1.55, .06).box('beam', .22, T, .24, s * 3.55, T / 2, .05); K.push(s * 2.5, 1.85, .1).lattice(1.5, 1.4, false, 6, 6).pop(); K.box('plank', 1.9, 1, .05, s * 2.5, .5, .07); } K.box('beam', W, .3, .28, 0, 3.05, .06); for (const x of [-2.4, 0, 2.4]) K.push(x, 4.55, .1).lattice(1.7, 1.3, false, 7, 5).pop(); K.pop();
  // 火盆
  K.push(FIRE[0], 0, FIRE[1]); K.lathe('iron', [[0, .2], [.2, .2], [.3, .32], [.33, .42], [.3, .42], [.26, .34], [0, .3]], 0, 0, 0, 22); for (let i = 0; i < 3; i++) { const a = i * 2.1; K.box('iron', .035, .34, .035, Math.sin(a) * .22, .15, Math.cos(a) * .22, Math.cos(a) * -.25, 0, Math.sin(a) * .25); } for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .05 * Math.sqrt(i); K.add('dark', new THREE.DodecahedronGeometry(R(.028, .045), 0), Math.sin(a) * q, .36 + R(0, .035), Math.cos(a) * q, a); } K.pop();
  // 樓梯
  K.push(1.3, 0, STAIR.z); const ns2 = 15, run = 4.3; for (let i = 0; i < ns2; i++) { const x = 1.9 - run * 0 + (i - ns2) * .0, X = -2.2 + i * run / ns2, Y = (i + 1) * F / ns2; K.box('rail', run / ns2 + .05, .06, 1.25, X, Y - .03, 0).box('plank', .03, F / ns2, 1.2, X - run / ns2 / 2, Y - F / ns2 / 2, 0); for (const z of [-.62, .62]) if (i % 1 === 0) K.box('rail', .035, .85, .035, X, Y + .42, z); }
  const ang = Math.atan2(F, run), sl = Math.hypot(F, run); for (const z of [-.64, .64]) K.box('beam', sl, .3, .07, -.15, F / 2 - .02, z, 0, 0, ang).box('rail', sl, .07, .09, -.15, F / 2 + .95, z, 0, 0, ang).box('beam', .14, 1.35, .14, -2.4, .67, z); K.pop();
  // 櫃台與後方酒架
  K.push(4.0, 0, -4.4); K.box('plank', .12, 1.02, 4.4, -.75, .51, 0).box('rail', .75, .07, 4.7, -.55, 1.06, 0); for (let z = -2.1; z <= 2.1; z += .84) K.box('beam', .06, 1, .09, -.82, .5, z); K.box('beam', .06, .1, 4.4, -.82, .93, 0).box('beam', .06, .12, 4.4, -.82, .08, 0);
  K.push(1.12, 0, 0, -Math.PI / 2); for (let i = 0; i < 5; i++) K.box('rail', 4.4, .05, .36, 0, .7 + i * .5, 0); for (let x = -2.2; x <= 2.21; x += 1.1) K.box('beam', .07, 2.8, .38, x, 1.4, 0); for (let i = 0; i < 5; i++) for (let x = -2; x <= 2.05; x += .37) if (R() < .82) K.jar(x + R(-.03, .03), .725 + i * .5, 0, R(.5, .74), pick(['clay', 'glaze', 'glaze', 'dark']), R() < .4); K.pop();
  K.jar(-.55, 1.1, 1.5, .5, 'glaze', true).box('plaster', .26, .05, .36, -.55, 1.12, .5, 0, .3).box('dark', .34, .03, .2, -.5, 1.11, -.3, 0, .2); for (let i = 0; i < 9; i++) this_bead(K, -.62 + i * .03, 1.14, -.3); K.pop();
  function this_bead(k, x, y, z) { for (const d of [-.05, 0, .05]) k.add('rail', new THREE.SphereGeometry(.012, 6, 5), x, y, z + d); }
  // 桌椅
  const spots = []; for (const [x, z, r] of TABLES) { K.table(x, z, r, z < -8 ? [-1, 1] : []); spots.push([x, z]); }
  for (const [x, z, s] of [[-4.7, -1.1, 1.5], [-4.9, -2, 1.2], [-4.8, -7.8, 1.6], [4.7, -9.5, 1.7], [4.9, -10.6, 1.4], [3, -12.8, 1.5]]) K.jar(x, 0, z, s, 'clay', true); K.barrel(-4.8, -4.4, 1.1).barrel(-4.7, -5.3).crate(-4.75, 0, -6.3, .6, .3).crate(4.8, 0, -1.3, .7, .2).basket(-4.3, -10, 1.3);
  K.jar(-4.95, F + .05, -13.9, 1.3, 'clay', true).crate(-4.95, F + .05, -13.05, .6, .3); lamp(4.55, F + 2.35, -6, .85, .5); lamp(-4.55, F + 2.35, -9, .85, .5); lamp(4.55, F + 2.35, -12.2, .85, .5);
  lamp(0, 4.5, -3.2, 1.5, 1.4); lamp(.2, 4.4, -8.6, 1.2, 1.4); lamp(-3.2, 2.45, -3, 1); lamp(3.0, 2.45, -3, 1); lamp(3.0, 2.45, -6.05, 1); lamp(-3.2, 2.4, -9, 1); lamp(-2, 2.4, -12.2, .9); lamp(2, 2.4, -12.2, .9);
  K.push(-1.55, .79, -1.75).cyl('iron', .05, .07, .03, 0, .015, 0).cyl('cloth', .016, .02, .14, 0, .09, 0, 8).pop(); const fl = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 8), M.flame); fl.scale.y = 2.4; fl.position.set(-1.55, .99, -1.75); sc.add(fl); glow(sc, -1.55, 1, -1.75, .9, 0xffa850, .5);
  const ember = new THREE.Group(); for (let i = 0; i < 9; i++) { const e = new THREE.Mesh(new THREE.DodecahedronGeometry(R(.02, .034), 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, .9, .16) })); const a = i * 2.4, q = .055 * Math.sqrt(i); e.position.set(FIRE[0] + Math.sin(a) * q, .395, FIRE[1] + Math.cos(a) * q); ember.add(e); } sc.add(ember); const fgl = glow(sc, FIRE[0], .5, FIRE[1], 1.7, 0xff8a3c, .5), fl2 = new THREE.PointLight(0xff8a3c, 3.4, 4.2, 1.7); fl2.position.set(FIRE[0], .75, FIRE[1]); sc.add(fl2);
  // 座位上的圓凳：有人坐下時收起來（人物模型自己帶凳子）
  const stools = STATIONS.filter(p => p.k === 'seat').map(p => stool(M, sc, p));
  sc.add(K.build()); const flags = [cloth(sc, '客棧', .75, 1.8, [-1.9, 5.0, -2.1], 0), cloth(sc, '歸雁', .6, 1.6, [1.9, 5.1, -5.1], 0)]; sign(sc, '歸雁樓', 2.1, .62, [0, F - .02, -L + 3.16], 0, false, .3); for (const d of UPDOORS) sign(sc, d.n, .3, .78, [W / 2 - .22, F + 1.62, d.z + d.s], -Math.PI / 2, true, .3); sign(sc, '灶房', .62, .24, [0, 2.62, -L + .2], 0, false, .25); sign(sc, '不賒帳', .3, 1, [5.33, 1.6, -1.6], -Math.PI / 2, true, .1);
  const hemi = new THREE.HemisphereLight(0x6fe0cc, 0x123f39, 1.25); sc.add(hemi); const fk = []; const key = new THREE.SpotLight(0xcdf2dc, 60, 20, 1.15, .7, 1.7); key.position.set(0, 4.35, -3.2); key.target.position.set(-.3, 0, -3.8); key.castShadow = true; key.shadow.mapSize.setScalar(q.shadow); key.shadow.bias = -.001; key.shadow.normalBias = .02; key.shadow.radius = 4; sc.add(key, key.target);
  if (q.lights > 3) for (const [x, z] of [[4.5, -6], [-4.5, -9], [4.5, -12.2]]) { const l = new THREE.PointLight(0xffa552, 2.6, 4.6, 1.6); l.position.set(x, F + 2.2, z); sc.add(l); } [[0, 4.5, -3.2, 14], [.2, 4.3, -8.6, 26], [-3.1, 2.3, -3, 7], [2.9, 2.3, -4.4, 12], [-3.1, 2.3, -9, 9], [0, 2.4, -12.2, 12]].slice(0, q.lights + 1).forEach(p => { const l = new THREE.PointLight(0xc4efdc, p[3], 12, 1.7); l.position.set(p[0], p[1], p[2]); l.userData.i = p[3]; sc.add(l); fk.push(l); }); for (const p of [[-3.2, 2.2, -2.9], [2.9, 2.2, -3], [0, 4.2, -3.2]]) { const l = new THREE.PointLight(0xff9a3c, 3.2, 2.6, 1.6); l.position.set(...p); sc.add(l); }
  const fill = new THREE.PointLight(0x9af5e0, 24, 12, 1.5); fill.position.set(.9, 2.5, 2.7); sc.add(fill);
  // 白天：窗紙透亮，左側和大門的窗子斜斜照進來
  const sun = new THREE.DirectionalLight(0xc9f3e6, 0); sun.position.set(-7, 6.5, -1); sun.target.position.set(0, 0, -4); sc.add(sun, sun.target); const dayL = [[-4.6, 2, -1.5], [-4.6, 2, -7.5], [0, 2.4, 3.2]].map(p => { const l = new THREE.PointLight(0xbff0e2, 0, 9, 1.5); l.position.set(...p); sc.add(l); return l; });
  const bm = new THREE.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float o;void main(){float a=smoothstep(0.,.25,v.x)*smoothstep(1.,.75,v.x)*pow(v.y,1.6)*(.75+.25*sin(v.x*38.));gl_FragColor=vec4(vec3(.42,.8,.7)*a*o,1.);}' });
  const beams = new THREE.Group(); for (const z of [-1.5, -4.5, -7.5, -10.5, -13.5]) { const g = new THREE.PlaneGeometry(1.6, 3.4), m = new THREE.Mesh(g, bm); g.translate(0, -1.7, 0); m.rotation.set(0, Math.PI / 2, 0); const h = new THREE.Group(); h.position.set(-5.3, 2.45, z); h.rotation.z = .86; h.add(m); beams.add(h); } beams.visible = false; sc.add(beams);
  return { sc, spots, key, hemi, wet: wt, seats: STATIONS.filter(p => p.k === 'seat'), stools, ember, light: 0, setDay(k) { this.light = k; hemi.intensity = 1.25 + .75 * k; sun.intensity = 1.15 * k; dayL.forEach(l => l.intensity = 13 * k); bm.uniforms.o.value = .5 * k; beams.visible = k > .01; M.paperDim.emissiveIntensity = .1 + 1.15 * k; this.warmH = 1 - .1 * k; this.lamp = 1 - .55 * k; }, lamp: 1, tick(t) { const ff = 1 + Math.sin(t * 9) * .1 + Math.sin(t * 23) * .08; fl2.intensity = 3.4 * ff; fgl.material.opacity = .42 * ff; flags.forEach((f, i) => waveCloth(f, t * .5 + i * 3, .35)); fk.forEach((l, i) => l.intensity = l.userData.i * this.dim * this.lamp * (1 + Math.sin(t * 6 + i * 4) * .05 + Math.sin(t * 15 + i) * .04)); key.intensity = this.hand ?? 60 * this.dim * (1 - .25 * this.light); }, dim: 1, warm: 1, warmH: 1, expo: 1.2 };
}

// ============ 掌櫃房的小窗 ============
export function makeRoom(M, q) {
  seed = 77; const sc = new THREE.Scene(); sc.background = new THREE.Color(0x010303); const K = new Kit(M);
  K.push(0, 0, 0); for (const s of [-1, 1]) K.box('plaster', 2.6, 3.4, .16, s * 2.15, 1.7, 0); K.box('plaster', 1.7, .84, .16, 0, .42, 0).box('plaster', 1.7, 1.1, .16, 0, 2.85, 0);
  for (const s of [-1, 1]) K.box('beam', .14, 1.62, .26, s * .85, 1.57, .02).box('beam', 1.9, .14, .28, 0, 1.57 + s * .78, .02); for (const x of [-.27, .27]) K.box('dark', .05, 1.5, .06, x, 1.57, .02); K.box('dark', 1.6, .05, .06, 0, 1.45, .02); K.pop();
  K.box('plank', 7, .1, 5, 0, -.05, 2); K.box('rail', 1.5, .06, .6, -1.7, .82, .5); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box('beam', .07, .8, .07, -1.7 + a * .66, .4, .5 + b * .22); K.jar(-2.1, .85, .45, .5, 'glaze').cyl('iron', .06, .08, .03, -1.45, .865, .5).cyl('cloth', .02, .024, .16, -1.45, .95, .5, 8);
  for (let i = -5; i <= 5; i++) K.box('straw', .035, .62, .012, -1.75 + Math.sin(i * .13) * .32, 1.9 + Math.cos(i * .13) * .32, .1, 0, 0, -i * .13); for (const x of [-2.6, 2.6]) K.box('beam', .2, 3.4, .2, x, 1.7, .1); K.box('beam', 7, .22, .24, 0, 3, .1);
  for (const [x, h, w] of [[-2.1, 2.3, 1.6], [-.75, 1.7, 1.1], [.9, 1.9, 1.2], [2.2, 2.6, 1.7]]) K.push(x, 0, -3.3).box('dark', w, h, .2, 0, h / 2, 0).push(0, h, -.2).roof(w + .3, .9, .45, true).pop().push(w * .15, h * .62, .13).lattice(.4, .45, true, 3, 3).pop().pop();
  sc.add(K.build()); const fl = new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 8), M.flame); fl.scale.y = 2.4; fl.position.set(-1.45, 1.07, .5); sc.add(fl); const gl = glow(sc, -1.45, 1.07, .5, 1.1, 0xffa850, .6);
  sc.add(new THREE.HemisphereLight(0x3f9f90, 0x021210, .7)); const c = new THREE.PointLight(0xffa552, 2.2, 5, 1.7); c.position.set(-1.45, 1.2, .62); sc.add(c);
  const bk = new THREE.PointLight(0x7ff5dd, 7, 9, 1.6); bk.position.set(1.4, 2.6, -2.2); sc.add(bk); const face = new THREE.SpotLight(0xffd9b0, 0, 5, .6, .8, 1.5); face.position.set(-.3, 1.0, 1.1); face.target.position.set(0, 1.6, -.4); face.castShadow = false; face.shadow.mapSize.setScalar(1024); face.shadow.bias = -.002; sc.add(face, face.target);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ color: 0x2a8a7c })); sky.position.set(0, 2, -4); sc.add(sky);
  return { sc, face, sky, back: bk, tick(t) { const f = (1 + Math.sin(t * 8) * .1 + Math.sin(t * 21) * .08) * this.cand; c.intensity = 2.2 * f; gl.material.opacity = .55 * f; fl.visible = this.cand > .05; }, cand: 1, expo: 1.7 };
}
// ============ 圖鑑展示台 ============
export function makeStage(M, q) {
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x03100f); const K = new Kit(M); K.cyl('beam', .74, .78, .1, 0, -.05, 0, 56).cyl('dark', .84, .86, .07, 0, -.13, 0, 56); sc.add(K.build());
  const h = new THREE.HemisphereLight(0x8fe8d2, 0x0a2622, .8), key = new THREE.SpotLight(0xffb469, 58, 12, .6, .7, 1.6); key.position.set(-1.7, 2.4, 2.3); key.target.position.set(0, .8, 0); key.castShadow = true; key.shadow.mapSize.setScalar(q.shadow); key.shadow.bias = -.0012; key.shadow.normalBias = .01; const r1 = new THREE.PointLight(0x7ff5dd, 14, 8, 1.6); r1.position.set(2, 2, -1.4); const r2 = r1.clone(); r2.position.set(-2, 1.4, -1.5); sc.add(h, key, key.target, r1, r2);
  glow(sc, 0, 1, -1.6, 4.5, 0x2f8c7e, .5); return { sc, key, tick() { } };
}
export function handLantern(M) { const k = new Kit(M); k.lantern(0, 0, 0, .8, .2); k.add('dark', new THREE.CylinderGeometry(.012, .016, .7, 8), .12, .38, .2, 1.1, 0, .35); return k.build(false); }
