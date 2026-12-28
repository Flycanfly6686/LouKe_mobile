// 把灶房、後院、柴房、三間客房接到大堂旁邊，成為同一張地圖。負責三件事：
// 1. 各區塊的位置和門　2. 只畫看得到的區塊　3. 燈光池：全部的燈太多，只點最要緊的幾盞，數量固定才不會卡
import * as THREE from 'three';
import { Kit, UPY, UPSOLID } from './world.js';
import { makeTown, SIDE } from './town.js';
import { makeTemple, makeYamen } from './civic.js';
import { makeHill, GATEX } from './hill.js';
import { makeKitchen, makeYard, makeShed, attachRooms, SHED, viewDim } from './rooms.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), HP = Math.PI / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 門 ----------
// 原點在門洞中央，+z 是 a 側，門往 b 側（-z）開
function doorSet(M, parent, { x, y = 0, z, ang, w, h, two, kind }) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ang; parent.add(g); const lw = two ? w / 2 : w;
  const leaves = (two ? [-1, 1] : [1]).map(s => { const k = new Kit(M); k.push(-s * lw / 2, .02, 0).door(lw - .012, h - .03); k.push(0, 0, 0, Math.PI).door(lw - .012, h - .03).pop().pop(); k.add('iron', new THREE.TorusGeometry(.05, .011, 6, 16), -s * (lw - .1), 1.05, .07).add('iron', new THREE.TorusGeometry(.05, .011, 6, 16), -s * (lw - .1), 1.05, -.07); const p = new THREE.Group(); p.add(k.build()); p.position.set(s * w / 2, 0, 0); g.add(p); return [p, s]; });
  return { g, set(k) { const e = k * k * (3 - 2 * k); for (const [p, s] of leaves) p.rotation.y = -s * e * 1.75; } };
}

// 靠門那一側的內牆：門關上、外面不畫的時候，裡面還是看得到牆
function innerWall(M, g, W, H, z, door, hw, h, mat = 'plaster') {
  const K = new Kit(M), X = W / 2, t = .04, y = z + t / 2; for (const [a, b] of [[-X, door - hw], [door + hw, X]]) if (b - a > .02) K.box(mat, b - a, H, t, (a + b) / 2, H / 2, y); K.box(mat, hw * 2, H - h, t, door, (H + h) / 2, y); for (const s of [-1, 1]) K.box('beam', .10, h, .07, door + s * (hw + .04), h / 2, z - .01); K.box('beam', hw * 2 + .18, .11, .07, door, h + .05, z - .01).box('beam', door - hw + X, .09, .05, (door - hw - X) / 2, .06, z - .02).box('beam', X - door - hw, .09, .05, (door + hw + X) / 2, .06, z - .02); g.add(K.build());
}

export function attachZones(M, q, hall, cam) {
  const sc = hall.sc; attachRooms(M, q, hall); const rooms = hall.rooms, up = hall.upSolid;
  // ---- 位置：w 把區塊自己的座標換成世界座標，ang 是轉的角度 ----
  const put = (id, b, x, z, ang) => { const c = Math.round(Math.cos(ang)), s = Math.round(Math.sin(ang)), w = (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c }), g = b.sc; g.position.set(x, 0, z); g.rotation.y = ang; g.visible = false; sc.add(g); const S = b.solid.map(o => { const p = w(o[1], o[2]); return o[0] === 'c' ? ['c', p.x, p.z, o[3]] : ['b', p.x, p.z, o[3], o[4], o[5] + ang]; }), st = b.stations.map(o => ({ ...o, ...w(o.x, o.z), ry: o.ry + ang })), B = b.bound, p = w(B[0], B[2]), r = w(B[1], B[3]);
    return { id, g, w, ang, y: 0, stations: st, stools: b.stools, seats: st.filter(s => s.k === 'seat'), solid: S, beds: (b.beds || []).map(o => ({ ...o, wx: w(o.x, o.z).x, wz: w(o.x, o.z).z, wat: o.at && w(o.at.x, o.at.z) })), box: [Math.min(p.x, r.x), Math.max(p.x, r.x), Math.min(p.z, r.z), Math.max(p.z, r.z)], src: b, env: { bg: g.background, fog: g.fog, expo: b.expo } }; };
  const Kz = -18.3, kit = put('kitchen', makeKitchen(M, q), -1.9, Kz, 0), yard = put('yard', makeYard(M, q), 8.15, -20.1, -HP), sh = yard.w(SHED.x, SHED.z), shed = put('woodshed', makeShed(M, q), sh.x, sh.z, -HP), TZ = 4.1, town = put('market', makeTown(M, q), 0, TZ, 0); town.src.setLights(V3(0, 0, TZ)); const GX = 7.3, zT = TZ + SIDE.temple, zY = TZ + SIDE.yamen, temple = put('temple', makeTemple(M, q), -GX, zT, -HP), yamen = put('yamen', makeYamen(M, q), GX, zY, HP), zG = TZ + SIDE.grave, zC = zG - GATEX, hill = put('grave', makeHill(M, q), -GX, zC, -HP);
  for (const r of rooms) Object.assign(r, { ang: -HP, y: UPY, env: null }); const zones = hall.zones = [...rooms, kit, yard, shed, town, temple, yamen, hill], Z = Object.fromEntries(zones.map(z => [z.id, z])); hall.Z = Z;
  for (const r of rooms) innerWall(M, r.g, 6.2, 2.9, 2.6, 1.4, .65, 2.2); innerWall(M, kit.g, 8, 3.1, 3.2, 1.9, .75, 2.3); innerWall(M, shed.g, SHED.W, 2.7, SHED.D / 2, SHED.door, .55, 2.15, 'plank');
  // ---- 門：a、b 是兩側的區塊 ----
  const sd = yard.w(SHED.x + SHED.door, -2.75), doors = hall.doors = [
    ...rooms.map(r => ({ id: r.id, a: 'hall', b: r.id, x: 5.5, z: r.z, y: UPY, hw: .66, h: 2.2, ax: 'x', dir: 1, set: k => r.set(k), solid: ['b', 5.45, r.z, .2, .66, 0], room: true })),
    { id: 'kitchen', a: 'hall', b: 'kitchen', x: 0, z: -15, y: 0, hw: .75, h: 2.3, ax: 'z', dir: -1, solid: ['b', 0, -15, .76, .12, 0], ...doorSet(M, sc, { x: 0, z: -15.04, ang: 0, w: 1.5, h: 2.3, two: true }) },
    { id: 'market', a: 'hall', b: 'market', x: 0, z: 3.93, y: 0, hw: 1.2, h: 2.7, ax: 'z', dir: 1, solid: ['b', 0, 3.9, 1.26, .2, 0], ...doorSet(M, sc, { x: 0, z: 3.93, ang: Math.PI, w: 2.46, h: 2.74, two: true }) },
    { id: 'temple', a: 'market', b: 'temple', x: -GX, z: zT, y: 0, hw: 1.08, h: 2.6, ax: 'x', dir: -1, solid: ['b', -GX, zT, .14, 1.1, 0], ...doorSet(M, sc, { x: -GX, z: zT, ang: HP, w: 2.2, h: 2.62, two: true }) },
    { id: 'yamen', a: 'market', b: 'yamen', x: GX, z: zY, y: 0, hw: 1.03, h: 2.6, ax: 'x', dir: 1, solid: ['b', GX, zY, .14, 1.05, 0], ...doorSet(M, sc, { x: GX, z: zY, ang: -HP, w: 2.1, h: 2.62, two: true }) },
    { id: 'grave', a: 'market', b: 'grave', x: -GX, z: zG, y: 0, hw: .92, h: 2.3, ax: 'x', dir: -1, solid: ['b', -GX, zG, .14, .95, 0], ...doorSet(M, sc, { x: -GX, z: zG, ang: HP, w: 1.9, h: 2.2, two: true }) },
    { id: 'yard', a: 'kitchen', b: 'yard', x: 2.24, z: -18.5, y: 0, hw: .55, h: 2.2, ax: 'x', dir: 1, solid: ['b', 2.24, -18.5, .12, .57, 0], ...doorSet(M, sc, { x: 2.30, z: -18.5, ang: -HP, w: 1.1, h: 2.2 }) },
    { id: 'woodshed', a: 'yard', b: 'woodshed', x: sd.x, z: sd.z, y: 0, hw: .55, h: 2.15, ax: 'x', dir: 1, solid: ['b', sd.x, sd.z, .12, .57, 0], ...doorSet(M, sc, { x: sd.x, z: sd.z, ang: -HP, w: 1.1, h: 2.15 }) }]; for (const d of doors) { d.open = 0; d.tgt = 0; const s0 = d.set; d.set = k => { d.open = k; s0(k); }; if (d.g) d.leaf = d.g; else d.leaf = rooms.find(r => r.id === d.id).leaves; }
  // ---- 一樓能走的範圍：大堂原本的障礙，加上牆（留門洞）和各區塊的障礙 ----
  const box = (x0, x1, z0, z1) => ['b', (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0], s0 = shed.box;
  hall.dnSolid = [box(-7.6, -5.15, -14.7, 3.6), box(-7.6, -1.24, 3.55, 4.2), box(1.24, 7.9, 3.55, 4.2), box(6.72, 7.9, 4, zY - 1.12), box(6.72, 7.9, zY + 1.12, 37.6), box(-7.9, -6.72, 4, zT - 1.12), box(-7.9, -6.72, zT + 1.12, zG - 1), box(-7.9, -6.72, zG + 1, 37.6), box(-24.5, -7.8, 4, temple.box[2] - .05), box(-25, -7.8, temple.box[3] + .05, hill.box[2] - .05), box(-25, -7.8, hill.box[3] + .05, 37.6), ...hill.solid, box(-24.5, -7.5, -25.4, 4.2), box(7.8, 23, yamen.box[3] + .05, 37.6), box(7.8, 23, -15.2, yamen.box[2] - .05), box(15.5, 23, -25.4, -15), ...town.solid, ...temple.solid, ...yamen.solid, box(5.15, 7.6, -15.2, 3.6), box(-6.4, -.75, -15.25, -14.6), box(.75, 5.2, -15.25, -14.6), box(1.9, 2.55, -17.95, -15.2), box(1.9, 2.55, -25.2, -19.05), box(2.5, 15.6, -15.5, -15.1), box(-6.4, 1.95, -25.2, -21.3), box(13.7, 15.6, -25.2, s0[2] - .1), box(2.5, 15.6, -25.4, -24.7), ...kit.solid, ...yard.solid, ...shed.solid]; hall.dnBound = [-24.2, 21, -24.9, TZ + 31.1];
  hall.upSolid = [...UPSOLID, ...up];
  // 這一點在哪個區塊；y 用來分樓層
  hall.floorAt = (x, z) => { if (x < -GX && z > 17.8) return hill.src.floor(z - zC, -GX - x); const o = x < -GX && z > 4 ? temple : x > GX && z > yamen.box[2] && z < yamen.box[3] ? yamen : null; return o ? o === temple ? temple.src.floor(z - zT, -GX - x) : yamen.src.floor(zY - z, x - GX) : 0; };
  hall.zoneAt = (x, z, y = 0) => { if (x < -GX && z > 4) return z > 17.8 ? 'grave' : 'temple'; if (x > GX && z > 2.2 && z < yamen.box[3] + .1 || x > GX && y < 2.9 && z > yamen.box[2] - .1 && z < 4) return 'yamen'; if (y > UPY - .4 && x > 5.45) return rooms.find(r => z > r.box[2] - .3 && z < r.box[3] + .3)?.id || 'hall'; if (y > UPY - .4 && z > -15) return 'hall'; if (z > 3.95) return 'market'; if (z > -15) return 'hall'; if (x < 2.24) return 'kitchen'; return x > sd.x && z > s0[2] - .35 && z < s0[3] + .35 ? 'woodshed' : 'yard'; };

  // ---- 大堂本身也收進一個群組，離開後可以整個不畫 ----
  const body = new THREE.Group(), keep = new Set([...zones.map(z => z.g), ...doors.flatMap(d => d.g || d.leaf)]); for (const o of [...sc.children]) if (!keep.has(o) && !(o.isLight && o === hall.peek)) body.add(o); sc.add(body); hall.body = body;
  // 每個區塊的燈都收起來當範本，實際發光的是燈光池裡固定數量的燈
  const T = { hall: { pts: [], spots: [], hemi: null, sun: null } }; const harvest = (id, root) => { root.updateWorldMatrix(true, true); const L = []; root.traverse(o => { if (o.isLight) L.push(o); }); const t = T[id] ||= { pts: [], spots: [], hemi: null, sun: null }; for (const o of L) { const p = o.getWorldPosition(V3()); if (o.isPointLight) { if (o !== hall.peek) t.pts.push({ o, p, z: id }); else continue; } else if (o.isSpotLight) { if (o.castShadow) t.spots.push({ o, p, t: o.target.getWorldPosition(V3()), z: id }); else if (id === 'hall') t.spots.push({ o, p, t: o.target.getWorldPosition(V3()), z: id }); } else if (o.isHemisphereLight) t.hemi = o; else if (o.isDirectionalLight) t.sun = { o, d: p.clone().sub(o.target.getWorldPosition(V3())).normalize() }; o.removeFromParent(); o.target?.removeFromParent(); } };
  for (const o of hall.rig || []) o.removeFromParent(); harvest('hall', body); for (const z of [kit, yard, shed, town, temple, yamen, hill]) harvest(z.id, z.g);
  for (const r of rooms) { const at = (x, y, z) => { const p = r.w(x, z); return V3(p.x, UPY + y, p.z); }, mk = (c, i, d, p) => { const o = new THREE.PointLight(c, i, d, 1.55); return { o, p, z: r.id }; }, s = new THREE.SpotLight(0xc9f3e6, 46, 14, .62, .6, 1.4); T[r.id] = { pts: [mk(0xffb060, 6.5, 6, at(.1, 2.1, -.2)), mk(0xbff0e2, 8, 5, at(-2.6, 1.7, -.3)), mk(0x9fe0d2, 4, 4.5, at(2, 2, 0))], spots: [{ o: s, p: at(-5.7, 3.4, 0), t: at(1.1, .1, -.5), z: r.id }], hemi: null }; }
  shed.main = T.woodshed.spots.at(-1); T.woodshed.spots = [shed.main];   // 柴房只用門外斜進來的那道光
  const NP = q.lights <= 3 ? 8 : q.lights === 4 ? 11 : 14, pool = Array.from({ length: NP }, () => { const l = new THREE.PointLight(0xffffff, 0, 6, 1.6); sc.add(l); return { l, s: null, k: 0 }; }), slots = [0, 1].map(() => { const l = new THREE.SpotLight(0xffffff, 0, 14, .6, .6, 1.4); l.castShadow = true; l.shadow.mapSize.setScalar(q.shadow); l.shadow.bias = -.0012; l.shadow.normalBias = .022; l.shadow.radius = 4; l.shadow.autoUpdate = false; sc.add(l, l.target); return { l, s: null, k: 0 }; }), hemi = new THREE.HemisphereLight(0x6fe0cc, 0x123f39, 1.25), sun = new THREE.DirectionalLight(0xffffff, 0); sc.add(hemi, sun, sun.target);
  const cur = { zone: 'hall', vis: new Set(['hall']), night: false, hand: null, t: 0, last: 0, bg: sc.background.clone(), snap: true }, bg = sc.background, fog = sc.fog, HE = { bg: bg.clone(), fog: { color: fog.color.clone(), density: fog.density }, expo: 1.2 }, C1 = new THREE.Color(), nightK = o => o.color.r > o.color.g * 3.5 ? .45 : o.color.r > o.color.g * 1.5 ? .02 : o.color.b > .6 * o.color.g && o.color.r < o.color.g ? .10 : .02, wp = V3();
  let back = 0; const tOf = z => T[z] || T.hall;
  function lights(dt) {
    const Zn = cur.zone, room = Z[Zn]?.y > 0, vis = cur.vis, snap = cur.snap; cur.snap = false; cam.getWorldPosition(wp);
    // 環境光、天空、霧：跟著所在的區塊慢慢變
    const e = Z[Zn]?.env || HE, th = tOf(Zn).hemi || T.hall.hemi, a = snap ? 1 : 1 - Math.exp(-dt * 3.2), nk = cur.night ? .27 : 1; hemi.intensity += (th.intensity * nk - hemi.intensity) * a; hemi.color.lerp(th.color, a); hemi.groundColor.lerp(th.groundColor, a); const inHall = Zn === 'hall' || room, sv = T.hall.sun; sun.intensity += ((inHall && sv && !cur.night ? sv.o.intensity : 0) - sun.intensity) * a; if (sv) { sun.color.copy(sv.o.color); sun.position.copy(sv.d).multiplyScalar(10); sun.target.position.set(0, 0, 0); }
    bg.lerp(C1.copy(e.bg || HE.bg).multiplyScalar(cur.night ? .28 : 1), a); const ef = e.fog || HE.fog; fog.color.lerp(C1.copy(ef.color).multiplyScalar(cur.night ? .3 : 1), a); fog.density += (ef.density - fog.density) * a; hall.expo += ((e.expo || 1.2) - hall.expo) * a; hall.warm += ((inHall ? hall.warmH : 1) - hall.warm) * a;
    // 點光：在看得到的區塊裡挑最近、最亮的；換燈時淡入淡出
    if ((cur.t -= dt) < 0 || snap) { cur.t = .12; const c = []; for (const z of vis) for (const s of tOf(z).pts) { const o = s.o, i = o.intensity * (cur.night ? nightK(o) : 1); if (i < .02) continue; const d = s.p.distanceTo(wp); c.push([i / (1 + (d / 3.6) ** 2) * (pool.some(p => p.s === s) ? 1.35 : 1) * (z === Zn ? 1.4 : 1), s]); } c.sort((a, b) => b[0] - a[0]); const want = new Set(c.slice(0, NP).map(x => x[1])); for (const p of pool) if (p.s && !want.has(p.s)) p.out = true; else if (p.s) { p.out = false; want.delete(p.s); } for (const s of want) { const p = pool.find(p => !p.s); if (p) { p.s = s; p.k = snap ? 1 : 0; p.out = false; } } }
    { const bk = clamp(cam.matrixWorld.elements[10] * -1.4 + .1, 0, 1); back += (bk - back) * (snap ? 1 : 1 - Math.exp(-dt * 5)); }   // 門口那兩盞是替往裡看時打的光，回頭看大門時要收掉，不然牆會過亮
    for (const p of pool) { if (!p.s) { p.l.intensity = 0; continue; } p.k = clamp(p.k + (p.out ? -1 : 1) * dt / .35, 0, 1); if (p.out && p.k <= 0) { p.s = null; p.l.intensity = 0; continue; } const o = p.s.o; p.l.position.copy(p.s.p); p.l.color.copy(o.color); p.l.distance = o.distance; p.l.decay = o.decay; p.l.intensity = o.intensity * p.k * (cur.night ? nightK(o) : 1) * (p.s.z === 'hall' && p.s.p.z > 2 ? 1 - .82 * back : 1); }
    // 會投影的兩盞：所在的區塊優先。夜裡第一盞借來當手上的燈籠
    const hand = cur.hand, wantS = []; if (!cur.night) { for (const z of [Zn, ...[...vis].filter(z => z !== Zn).sort((a, b) => (b === 'yard') - (a === 'yard'))]) if (tOf(z).spots[0] && !wantS.includes(tOf(z).spots[0])) wantS.push(tOf(z).spots[0]); wantS.length = Math.min(2, wantS.length); }
    if (hand) { const l = slots[0].l; slots[0].s = null; slots[0].k = 0; l.position.copy(hand.p); l.target.position.copy(hand.t); l.color.setHex(0xffc27a); Object.assign(l, { angle: .82, distance: 15, decay: 1.45, penumbra: .85, intensity: hand.i }); l.shadow.autoUpdate = true; slots[1].l.intensity = 0; slots[1].s = null; slots[1].l.shadow.autoUpdate = false; }
    else { for (const p of slots) if (p.s) { p.out = !wantS.includes(p.s); } for (const s of wantS) if (!slots.some(p => p.s === s)) { const p = slots.find(p => !p.s); if (p) { p.s = s; p.k = snap ? 1 : 0; p.out = false; } } for (const p of slots) { const l = p.l; if (!p.s) { l.intensity = 0; l.shadow.autoUpdate = false; continue; } p.k = clamp(p.k + (p.out ? -1 : 1) * dt / .3, 0, 1); if (p.out && (p.k <= 0 || snap)) { p.s = null; l.intensity = 0; continue; } const o = p.s.o; l.position.copy(p.s.p); l.target.position.copy(p.s.t); l.color.copy(o.color); Object.assign(l, { angle: o.angle, distance: o.distance, decay: o.decay, penumbra: o.penumbra }); l.intensity = o.intensity * p.k * (p.s.z === 'hall' || !Z[p.s.z]?.y ? 1 : 1); l.shadow.autoUpdate = true; } }
  }
  // ---- 給遊戲用 ----
  hall.world = {
    get zone() { return cur.zone; }, get vis() { return cur.vis; }, pool, slots,
    // 人在 zone，從這裡經過開著的門看得到哪些區塊
    look(zone, extra) { const v = new Set([zone]); for (const k of extra || []) v.add(k); let n; do { n = v.size; for (const d of doors) if (d.open > .001) { if (v.has(d.a)) v.add(d.b); else if (v.has(d.b)) v.add(d.a); } } while (v.size > n); cur.zone = zone; cur.vis = v; body.visible = v.has('hall'); for (const z of zones) z.g.visible = v.has(z.id); for (const d of doors) { const s = v.has(d.a) || v.has(d.b); for (const o of d.g ? [d.g] : d.leaf) o.visible = s; } if (hall.wet) hall.wet.visible = zone === 'hall'; yard.src.wet.visible = zone === 'yard'; town.src.wet.visible = zone === 'market'; temple.src.wet.visible = zone === 'temple'; town.src.bank.visible = !v.has('grave'); yard.src.lock.visible = !!yard.locked && doors.at(-1).open < .02; },
    only(zone) { for (const d of doors) { d.tgt = 0; d.set(0); } this.look(zone); cur.snap = true; }, snap() { cur.snap = true; }, get night() { return cur.night; },
    setNight(on) { if (cur.night === on) return; cur.night = on; cur.hand = null; cur.snap = true; viewDim(on ? .10 : 1); yard.src.dome.material.color.setHex(0x0b2b2b).multiplyScalar(on ? .28 : 1); sc.traverse(o => { if (!o.isSprite) return; if (on) { o.userData.dv = o.visible; o.visible = false; } else if (o.userData.dv !== undefined) { o.visible = o.userData.dv; delete o.userData.dv; } }); if (!on) { hall.peek.intensity = 0; hall.peek.distance = 2.6; } },
    set hand(v) { cur.hand = v; }
  };
  const t0 = hall.tick; let lt = 0; hall.tick = function (t) { const dt = clamp(t - lt, 0, .1); lt = t; t0.call(this, t); for (const z of [kit, yard, shed, town, temple, yamen, hill]) if (cur.vis.has(z.id)) z.src.tick(t); lights(dt); }; hall.world.only('hall');
}
