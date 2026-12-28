// 白天：第一人稱在大堂、二樓、灶房、三間客房走動，跟客人閒聊、打聽、奉茶、觀察、旁聽、處置，也能貼門偷聽、翻行李、數碗
import * as THREE from 'three';
import S from './day_data.js';
import { loadActor, LOD } from './actor.js';
import { Npc, Nav } from './crowd.js';
import { SOLID, BOUND, STATIONS, UPSOLID, UPBOUND, UPSTATIONS, UPDOORS, STAIR, UPY } from './world.js';
import { luggage } from './rooms.js';

const pick = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clampA = v => Math.max(-3, Math.min(5, v)), hearts = n => n > 0 ? '♥'.repeat(n) + '♡'.repeat(5 - n) : n < 0 ? '記恨你' : '♡♡♡♡♡';
export const DAY = { ap: 8, tea: 10, cap: 2, mark: 1.1 };
const STARE = '你走到哪裡，{n}的臉就跟到哪裡。你走遠了再回頭，{n}還在看你。';
const TELLS = S.dayTells.filter(t => !/沒有影子|沒有眨眼/.test(t));   // 這兩句拿掉：畫面上人人都有影子、都會眨眼

// ---------- 規則：跟畫面無關 ----------
export const isIn = p => p.st === 'in', here = G => Object.values(G.ppl).filter(isIn), fakesIn = G => here(G).filter(p => p.fake);
export function makeFake(p, tell = null) { p.fake = true; p.tell = tell; p.dtell = Math.random() < .35 ? 'stare' : null; return p;   // 只有一部分會一直盯著你，其他的在大堂看不出來
 }
export function cond(G, t) { // 原作的條件文字：【id？在樓裡時的寫法｜不在時的寫法】
  const is = id => G.ppl[id]?.st === 'in' && !G.ppl[id].known, stay = id => ['in', 'locked'].includes(G.ppl[id]?.st), met = id => !!G.ppl[id]?.night; let o; do { o = t; t = t.replace(/【(met:|stay:)?(\w+)？([^｜【】]*)(?:｜([^【】]*))?】/g, (m, k, id, a, b) => (k === 'met:' ? met(id) : k === 'stay:' ? stay(id) : is(id)) ? a : b || ''); } while (o !== t); return t.replace(/\{any:([\w,]+)\}/g, '樓裡的人');
}
// 住哪裡：原作沒有分配房間的人補上。行李照這個順序放在各房間的 beds
const LODGE = { tou: 'kitchen', chen: 'kitchen', wang: 'room2' }, roomOf = id => LODGE[id] || S.people[id].room, PN = { hall: '大堂', up: '二樓', kitchen: '灶房', room1: '天字房', room2: '地字房', room3: '雅間' };
const lodgers = id => Object.keys(S.people).filter(k => S.people[k].kind === 'guest' && roomOf(k) === id);
export const note = (p, t) => { if (!p.notes.includes(t)) p.notes.push(t); };

// 腳下的影子：一塊柔邊的暗色，跟著人走
const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.45, 'rgba(0,0,0,.72)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), blobG = new THREE.PlaneGeometry(1.25, 1.7).rotateX(-Math.PI / 2).translate(.12, .012, -.3);
// ---------- 白天 ----------
export function makeDay(X) {
  const { P, $, st, view, C, cp, cl, cam, tw, say, acts, sleep, SFX, toast, post, esc } = X; let G, npcs, pl, on = false, live = false, end = null, loading = null, plan = null, hot = null, scene = null, busy = false, moved = 0, trip = 0;
  const nm = p => P[p.id].name, fill = (t, p, b) => cond(G, t.replace(/\{n\}/g, p ? nm(p) : '').replace(/\{b\}/g, b ? nm(b) : '')), aff = (p, n) => { const a = p.aff; p.aff = clampA(a + n); if (p.aff !== a) toast(`${nm(p)}的好感${n > 0 ? '上升' : '下降'}了`); };
  const daily = (p, n) => { const g = G.got[p.id] || 0, k = Math.min(n, DAY.cap - g); if (k > 0) { G.got[p.id] = g + k; aff(p, k); } };
  const speak = (p, t, wait = true) => { t = cond(G, t); if (p.id === 'yagu' && !p.fake && !t.startsWith('（')) t = S.mute.wrap.replace('{t}', t); return say(nm(p), t, wait); };
  const lines = async (l, v = {}) => { for (const [who, t] of l) { const n = npcs.find(n => n.id === who); if (n) look(n, .5); const s = cond(G, t.replace(/\{(\w)\}/g, (m, k) => v[k] ?? m)); await (who ? speak(G.ppl[who], s) : say('', s, true)); } };

  // ---- 地點 ----
  // 大堂和二樓迴廊是同一個場景的兩層；灶房和客房各是一個場景，第一次進去才搭起來
  const navDn = new Nav({ solid: SOLID, bound: BOUND, stations: STATIONS }), navUp = new Nav({ solid: UPSOLID, bound: UPBOUND, stations: UPSTATIONS, y: UPY }), places = {};
  function place(id) {
    if (places[id]) return places[id]; const sc = id === 'hall' ? st.hall : X.build(id), navs = id === 'hall' ? [navDn, navUp] : [new Nav(sc)], q = places[id] = { id, sc, navs, seats: navs[0].stations.filter(s => s.k === 'seat'), npcs: [], blobs: [], bags: [], fixed: [], ready: false }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (id === 'hall') q.fixed.push({ n: '灶房', v: '進去', pos: V3(0, 1.25, -14.85), r: .8, at: { x: 0, z: -14.2 }, lv: 'dn', act: () => go('kitchen') }, { n: '樓梯', v: '上樓', pos: V3(-.6, .75, STAIR.z), r: .7, at: FOOT, lv: 'dn', act: () => climb('up') }, { n: '樓梯', v: '下樓', pos: V3(3.55, UPY + .55, STAIR.z), r: .55, at: TOP, lv: 'up', act: () => climb('dn') }, ...UPDOORS.map(d => ({ n: d.n, v: '看看', pos: V3(5.35, UPY + 1.2, d.z), r: .8, at: { x: 4.4, z: d.z }, lv: 'up', act: () => door(d) })));
    else q.fixed.push({ n: id === 'kitchen' ? '回大堂' : '回走廊', v: '出去', pos: V3(sc.door.x, 1.2, sc.door.z + .15), r: .65, at: { x: sc.door.x, z: sc.door.z - .35 }, lv: 'dn', act: () => go('hall') });
    if (sc.bowlAt) q.fixed.push({ n: '收回來的碗', v: '看看', pos: V3(sc.bowlAt.x, sc.bowlAt.y, sc.bowlAt.z), r: .42, at: { x: sc.bowlAt.sx, z: sc.bowlAt.sz }, lv: 'dn', act: () => bowls() }); return q;
  }
  const spots = () => pl.bags.length ? [...pl.fixed, ...pl.bags] : pl.fixed;

  // ---- 誰在哪裡 ----
  const AT = { counter: 'hall', woodshed: 'kitchen', yard: null };
  function assign() {
    const cap = X.crowd(), up = cap >= 7 ? 2 : 1, rc = X.roomCap(), lim = { hall: cap - up, corridor: up, kitchen: rc, room1: rc, room2: rc, room3: rc }, all = here(G), n = k => all.filter(p => p.loc === k).length, room = k => k && n(k) < lim[k];
    const sc = S.scenes.find(s => !G.done.includes(s.id) && s.night <= G.day * 3 && (!s.need || G.done.includes(s.need)) && s.who.every(id => all.some(p => p.id === id))); for (const p of all) p.loc = null;
    for (const p of all) if (sc?.who.includes(p.id)) p.loc = 'hall'; else if (p.id === 'qin') p.loc = 'kitchen';
    for (const p of shuffle(all).sort((a, b) => G.seen.includes(a.id) - G.seen.includes(b.id))) if (!p.loc) { const o = [...shuffle(S.people[p.id].prefs).map(k => k in AT ? AT[k] : k), roomOf(p.id), 'hall', ...shuffle(Object.keys(lim))]; p.loc = o.find(room) || 'yard'; }
    // 大堂至少要有一半左右的人，才不會冷冷清清
    const min = Math.min(lim.hall, Math.ceil(all.length * .45)), mv = shuffle(all).filter(p => p.loc !== 'hall' && p.id !== 'qin').sort((a, b) => hallish(b) - hallish(a)); while (n('hall') < min && mv.length) mv.shift().loc = 'hall';
    for (const p of Object.values(G.ppl)) if (p.st === 'locked') p.loc = 'woodshed'; for (const p of all) if (p.loc !== 'yard' && !G.seen.includes(p.id)) G.seen.push(p.id);
    return { at: id => here(G).filter(p => p.loc === id || id === 'hall' && p.loc === 'corridor'), sc };
  }
  const hallish = p => S.people[p.id].prefs.some(k => k === 'hall' || k === 'counter') ? 1 : 0;
  const load = async id => { const o = []; for (const p of plan.at(id)) { try { const a = await loadActor(p.id, X.texCap()); if (p.fake) a.fake().catch(() => { }); o.push([p, a]); } catch (e) { console.error(e); } } return o; };
  // 先決定、先下載，讓清晨的旁白蓋掉等待時間；其他地點的人在背景先抓好檔案
  function prepare(g) { G = g; plan = assign(); G.left = fakesIn(G).length; const me = plan; loading = load('hall'); loading.then(async () => { for (const p of here(G)) if (me === plan && p.loc !== 'hall' && p.loc !== 'corridor' && p.loc !== 'yard') await fetch(`models/${p.id}.glb`).then(r => r.arrayBuffer()).catch(() => { }); }).catch(() => { }); return loading; }
  function clear(q) { for (const n of q.npcs) { n.a.fk?.reset(); X.drop(n.a); n.a.group.removeFromParent(); } q.npcs.length = 0; q.blobs.forEach(b => b[0].removeFromParent()); q.blobs = []; q.bags.forEach(b => { b.g.removeFromParent(); b.g.traverse(o => o.geometry?.dispose()); }); q.bags = []; q.navs.forEach(v => v.clearStations()); q.ready = false; }
  const wipe = () => { for (const q of Object.values(places)) clear(q); X.clearFigs(); };
  async function stage(id) {
    const q = place(id), my = plan, l = await (id === 'hall' ? loading : load(id)), H = q.sc, seats = {}; if (my !== plan) return; clear(q); H.stools.forEach(s => s.visible = true); q.ready = true;
    if (id === 'hall') { scene = null; if (plan.sc && l.length) { const t = pick(navDn.pairSeats()); if (t) { plan.sc.who.slice(0, 2).forEach((id, i) => seats[id] = t[i]); scene = { ...plan.sc }; } } for (const s of Object.values(seats)) s.hold = true; }
    for (const [p, a] of l) { if (!isIn(p)) continue; const nv = p.loc === 'corridor' ? navUp : q.navs[0], s = seats[p.id] || nv.choose(p.id); if (!s) continue; X.put(H.sc, a); a.glow(1.95); p.blind = P[p.id].blind; const n = new Npc(p, a, s, nv); n.pinned = !!seats[p.id]; const b = new THREE.Mesh(blobG, blobM); b.renderOrder = 1; H.sc.add(b); q.blobs.push([b, n]); q.npcs.push(n); }
    if (id === 'hall' && scene && !scene.who.every(id => q.npcs.some(n => n.id === id))) scene = null;
    if (H.beds) lodgers(id).forEach((k, i) => { const p = G.ppl[k], b = H.beds[i]; if (!isIn(p) || !b) return; const g = luggage(X.mats(), H.sc, b), at = b.at || q.navs[0].push({ x: b.x, z: b.z }, .3); q.bags.push({ n: `${nm(p)}的行李`, v: '翻看', p, g, b, pos: new THREE.Vector3(b.x, b.y + .16, b.z), r: .3, at, lv: 'dn', act: () => search(q.bags.find(o => o.p === p)) }); });
    if (H.bowls) H.bowls.forEach((g, i) => g.visible = i < G.left);
  }
  // 換地方：畫面全黑時換場景。離開客房就收掉裡面的人，大堂的人留著
  async function go(id) {
    const from = pl.id, my = ++trip; live = false; busy = true; keys.clear(); F.path = null; goal = null; F.vx = F.vz = 0; $('hint').classList.remove('on'); X.hideDialog(); SFX.door(); X.hold(3); await X.fade(1, .35); const w = setTimeout(() => toast('你推開了門……'), 900);
    const old = pl, q = place(id); if (id !== 'hall') await stage(id); clearTimeout(w); if (my !== trip || !on) return; if (old.id === 'hall') old.npcs.forEach(n => X.drop(n.a)); else clear(old);
    pl = q; npcs = q.npcs; F.lv = 'dn'; F.y = 0; if (id === 'hall') { npcs.forEach(n => X.keep(n.a)); const d = UPDOORS.find(d => d.id === from); if (d) Object.assign(F, { x: 4.6, z: d.z, yaw: -Math.PI / 2, lv: 'up', y: UPY }); else Object.assign(F, { x: 0, z: -14, yaw: Math.PI }); } else Object.assign(F, q.sc.spawn); F.pitch = -.08; const c = nav().push({ x: F.x, z: F.z }, .25, circles()); F.x = c.x; F.z = c.z;
    X.setCur(q.sc); snap(); hud(); X.hold(2); await X.fade(0, .5); if (my !== trip || !on) return; if (id === 'kitchen' && G.left && npcs.some(n => n.id === 'qin') && G.bk !== G.day + '/' + G.half) { await bowls(); return; } busy = false; live = true;
  }

  // ---- 走動 ----
  const START = { x: .2, z: 2.5, yaw: 0, pitch: -.06, vx: 0, vz: 0, path: null, lv: 'dn', y: 0 }, FOOT = { x: -1.6, z: STAIR.z }, TOP = { x: 4.15, z: STAIR.z }, nav = () => pl.navs[F.lv === 'up' ? 1 : 0], lvOf = g => g.nav ? g.nav === navUp ? 'up' : 'dn' : g.lv, far = g => Math.hypot(g.pos.x - F.x, g.pos.z - F.z) + (lvOf(g) === F.lv ? 0 : 30);
  // lv 所在樓層：dn 樓下、st 樓梯上、up 二樓
  const F = { x: .2, z: 2.5, lv: 'dn', y: 0, yaw: 0, pitch: -.06, vx: 0, vz: 0, path: null, bob: 0 }, keys = new Set(), eye = new THREE.Vector3(), EY = 1.5; let goal = null;
  const dirv = o => o.set(Math.sin(F.yaw) * Math.cos(F.pitch), Math.sin(F.pitch), -Math.cos(F.yaw) * Math.cos(F.pitch)), D = new THREE.Vector3(), circles = () => npcs.filter(n => lvOf(n) === F.lv).map(n => ['c', n.pos.x, n.pos.z, .24]);
  const snap = () => { eye.set(F.x, EY + F.y, F.z); C.p.copy(eye); C.l.copy(eye).add(dirv(D)); cp.copy(C.p); cl.copy(C.l); Object.assign(C, { f: 56, par: 0, sway: .25, k: 9 }); };
  // 走一步：在大堂時順便處理上下樓梯
  function move(p) {
    if (pl.id === 'hall') { const o = F.lv, d = p.z - STAIR.z, on = Math.max(-.36, Math.min(.36, d)) + STAIR.z; if (o === 'dn' && Math.abs(d) < .5 && p.x > -1.26 && p.x < -.6 && F.vx > 0 || o === 'up' && Math.abs(d) < .45 && p.x < 3.93 && p.x > 3.3 && F.vx < 0) F.lv = 'st'; if (F.lv === 'st') { p.z = on; if (p.x < -1.3) F.lv = 'dn'; else if (p.x > 3.94) F.lv = 'up'; } if (o !== F.lv && F.lv !== 'st') hud(); if (F.lv === 'st') return p; } return nav().push(p, .24, circles());
  }
  // 走到某一層的某一點；不同層就先走到樓梯口
  function pathTo(t, lv) {
    if (pl.id !== 'hall') return navRoute(pl.navs[0], F, t); const N = { dn: navDn, up: navUp }, end = lv === 'up' ? TOP : FOOT; if (F.lv === lv) return navRoute(N[lv], F, t); const b = navRoute(N[lv], end, t); if (!b) return null; if (F.lv === 'st') return [{ ...end }, ...b]; const s = F.lv === 'up' ? TOP : FOOT, a = navRoute(N[F.lv], F, s); return a && [...a, { ...s }, { ...end }, ...b];
  }
  const navRoute = (n, a, b) => n.route(a, b)?.slice(1), climb = lv => { F.path = [lv === 'up' ? { ...TOP } : { ...FOOT }]; goal = null; };
  function step(dt) {
    if (!on) return; const H = pl.sc; npcs.forEach(n => n.update(dt, live ? eye : cp, npcs, live)); pl.blobs.forEach(([b, n]) => { b.position.set(n.pos.x, n.nav.y, n.pos.z); b.visible = npcs.includes(n) && n.a.group.visible; }); H.stools.forEach((s, i) => { const b = pl.seats[i]?.by; s.visible = !(b && (b.mode === 'at' || b.mode === 'arrive') && b.a.seated(b.a.move)); });
    if (live) {
      let f = 0, r = 0, t = 0; const k = c => keys.has(c); if (k('KeyW') || k('ArrowUp')) f++; if (k('KeyS') || k('ArrowDown')) f--; if (k('KeyD')) r++; if (k('KeyA')) r--; if (k('ArrowRight')) t++; if (k('ArrowLeft')) t--; F.yaw += t * dt * 1.9; const s = Math.sin(F.yaw), c = Math.cos(F.yaw); let wx = s * f + c * r, wz = -c * f + s * r, L = Math.hypot(wx, wz);
      if (L) { F.path = null; goal = null; const v = k('ShiftLeft') || k('ShiftRight') ? 2.7 : 1.75; wx *= v / L; wz *= v / L; }
      else if (F.path) { const q = F.path[0], dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz); if (goal?.a && far(goal) < 1.7) { const g = goal; goal = null; F.path = null; talk(g); return; } if (d < .12) { F.path.shift(); if (!F.path.length) { F.path = null; if (goal) { const g = goal; goal = null; if (far(g) < 2.6) { fire(g); return; } if (F.tries++ < 6) chase(g); } } } else { const v = F.lv === 'st' ? 1.5 : 2; wx = dx / d * v; wz = dz / d * v; F.yaw += wrap(Math.atan2(dx, -dz) - F.yaw) * (1 - Math.exp(-dt * 3)); } }
      const e = 1 - Math.exp(-dt * 10); F.vx += (wx - F.vx) * e; F.vz += (wz - F.vz) * e; const p = move({ x: F.x + F.vx * dt, z: F.z + F.vz * dt }), m = Math.hypot(p.x - F.x, p.z - F.z); if (F.path && m < .25 * dt) { F.stuck = (F.stuck || 0) + dt; if (F.stuck > .7) { const g = goal; F.path = null; goal = null; F.stuck = 0; if (g && F.tries++ < 6) { if (far(g) < 2.6) { fire(g); return; } chase(g); } } } else F.stuck = 0; F.x = p.x; F.z = p.z; const y = F.lv === 'up' ? UPY : F.lv === 'st' ? Math.max(0, Math.min(UPY, (F.x + 1.187) * .756)) : 0; F.y += (y - F.y) * (1 - Math.exp(-dt * 14)); moved += m; F.bob += m * 5.2; if (moved > 3) $('hint').classList.remove('on'); snap(); C.p.y += Math.sin(F.bob) * .012; cp.y = C.p.y;
    }
    tags();
  }
  // ---- 滑鼠 ----
  const cv = $('c'), ray = new THREE.Raycaster(), M2 = new THREE.Vector2(); let dr = null, ptr = null;
  const onUp = (x, z) => z > -15 && z < 0 && Math.abs(x) < 5.5 && (Math.abs(x) > 3.5 || z < -12), hidden = (o, d, t) => { if (pl.id !== 'hall' || Math.abs(d.y) < 1e-4) return false; const k = (UPY - o.y) / d.y; return k > 0 && k < t - .02 && onUp(o.x + d.x * k, o.z + d.z * k); };   // 被二樓地板擋住
  // 滑鼠指著什麼：n 人或東西、f 地面（lv 樓層）
  const aim = (x, y) => {
    M2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(M2, cam); const o = ray.ray.origin, d = ray.ray.direction, q = d.x * d.x + d.z * d.z; let best = null, bt = 99, f = null;
    for (const n of npcs) { const t = ((n.pos.x - o.x) * d.x + (n.pos.z - o.z) * d.z) / q; if (t < .2 || t > bt || hidden(o, d, t)) continue; const dx = o.x + d.x * t - n.pos.x, dz = o.z + d.z * t - n.pos.z, y = o.y + d.y * t - n.nav.y; if (dx * dx + dz * dz < .11 && y > -.05 && y < 1.65) { best = n; bt = t; } }
    if (!best) for (const s of spots()) { const v = hv.copy(s.pos).sub(o), t = v.dot(d); if (t < .2 || t > bt || v.lengthSq() - t * t > s.r * s.r || hidden(o, d, t)) continue; if (s.g || s.lv === F.lv) { best = s; bt = t; } }
    const hit = Y => { const t = (Y - o.y) / d.y; return t > 0 && d.y ? { x: o.x + d.x * t, z: o.z + d.z * t, t } : null; }; if (pl.id === 'hall') { const k = hit(UPY); if (k && d.y < 0 && onUp(k.x, k.z)) f = { ...k, lv: 'up' }; } if (!f && d.y < -.02 && (F.lv === 'dn' || pl.id === 'hall')) { const k = hit(0); if (k && !hidden(o, d, k.t)) f = { ...k, lv: 'dn' }; } return { n: best, t: bt, f };
  };
  cv.addEventListener('pointerdown', e => { if (!live) return; dr = { x: e.clientX, y: e.clientY, yaw: F.yaw, pitch: F.pitch, m: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!live) return; ptr = { x: e.clientX, y: e.clientY }; if (dr) { const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.m = Math.max(dr.m, Math.hypot(dx, dy)); if (dr.m > 5) { F.yaw = dr.yaw + dx * .0042; F.pitch = Math.max(-1.1, Math.min(.8, dr.pitch - dy * .0034)); } } });
  cv.addEventListener('pointerup', e => { const d = dr; dr = null; if (!live || !d || d.m > 5) return; const h = aim(e.clientX, e.clientY); if (h.n) approach(h.n); else if (h.f) { const p = pl.navs[h.f.lv === 'up' ? 1 : 0].push({ x: h.f.x, z: h.f.z }, .26); F.path = pathTo(p, h.f.lv) || null; if (F.path && !F.path.length) F.path = null; goal = null; } });
  addEventListener('keydown', e => { if (!on || $('panel').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return; if (live) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyE' && hot) approach(hot); } else if (/^Digit[1-9]$/.test(e.code)) [...$('acts').querySelectorAll('button')].filter(b => !b.disabled)[+e.code[5] - 1]?.click(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const fire = g => g.a ? talk(g) : live && !busy && g.act();
  function chase(n) { goal = n; F.path = pathTo(n.at || (n.st.k === 'counter' && n.mode === 'at' ? { x: 2.7, z: n.pos.z } : n.pos), lvOf(n)) || null; if (!F.path?.length) F.path = null; }   // 對方會走動，走到了人不在就重新找路
  function approach(n) { if (far(n) < (n.a ? 2.4 : n.g ? 1.5 : 1.35)) return fire(n); F.tries = 0; chase(n); if (!F.path) { goal = null; if (far(n) < 3 || n.a) fire(n); } }
  // ---- 頭上的名字 ----
  const hv = new THREE.Vector3(), put = (el, n, t, dy) => { if (n.a) n.a.headAt(hv); else hv.copy(n.pos); hv.y += dy; hv.project(cam); if (hv.z > 1 || Math.abs(hv.x) > 1.1) { el.classList.remove('on'); return; } el.style.transform = `translate(-50%,-100%) translate(${(hv.x + 1) / 2 * innerWidth}px,${(1 - hv.y) / 2 * innerHeight}px)`; if (el.textContent !== t) el.textContent = t; el.classList.add('on'); };
  function tags() {
    if (!live) { $('tag').classList.remove('on'); $('tag2').classList.remove('on'); hot = null; return; }
    let h = ptr && !dr ? aim(ptr.x, ptr.y).n : null; if (!h) { let b = .62; for (const n of npcs) { const dx = n.pos.x - F.x, dz = n.pos.z - F.z, d = far(n), a = Math.abs(wrap(Math.atan2(dx, -dz) - F.yaw)); if (d < 2.6 && a < b) { b = a; h = n; } } if (!h) { b = .5; for (const s of spots()) if (far(s) < (s.g ? 1.7 : 2.1)) { const a = hv.copy(s.pos).sub(eye).angleTo(D); if (a < b) { b = a; h = s; } } } } hot = h; cv.style.cursor = h ? 'pointer' : '';
    if (h) put($('tag'), h, `${h.a ? nm(h.p) : h.n}　${far(h) < (h.a ? 2.6 : 2.1) ? `按 E ${h.a ? '說話' : h.v}` : '點一下走過去'}`, h.a ? .26 : h.g ? .2 : .3); else $('tag').classList.remove('on');
    const s = scene && pl.id === 'hall' && F.lv === 'dn' && npcs.find(n => n.id === scene.who[0]); if (s && s !== h && Math.hypot(s.pos.x - F.x, s.pos.z - F.z) < 8) put($('tag2'), s, '似乎在談什麼……', .3); else $('tag2').classList.remove('on');
  }

  // ---- 說話 ----
  const hp = new THREE.Vector3();
  function look(n, side = 0, d = 1.28, low = .2) { // 鏡頭移到對方面前
    n.a.headAt(hp); const seat = n.a.seated(n.a.move); let a = Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z); if (seat) a = n.yaw + Math.max(-.5, Math.min(.5, wrap(a - n.yaw)));
    // 別人擋在鏡頭前就換個角度
    const block = b => npcs.some(m => { if (m === n || lvOf(m) !== lvOf(n)) return false; const dx = m.pos.x - n.pos.x, dz = m.pos.z - n.pos.z, k = dx * Math.sin(b) + dz * Math.cos(b); return k > .15 && k < d + .35 && Math.abs(dx * Math.cos(b) - dz * Math.sin(b)) < .42; }); a += (seat ? [0, .35, -.35, .7, -.7] : [0, .5, -.5, 1, -1, 1.6, -1.6]).find(o => !block(a + o)) ?? 0; if (seat) { hp.y = Math.max(.8 + n.nav.y, hp.y); } let x = hp.x + Math.sin(a) * d, z = hp.z + Math.cos(a) * d; if (pl.id !== 'hall') { const B = n.nav.bound; x = Math.max(B[0] + .1, Math.min(B[1] - .1, x)); z = Math.max(B[2] + .1, Math.min(B[3] - .1, z)); } view([x, hp.y + .06, z], [hp.x, hp.y - low, hp.z], 38, { k: 3.2, par: .5, sway: .5 }); return { x, z };
  }
  async function talk(n) {
    if (!live || busy) return; live = false; busy = true; keys.clear(); F.path = null; $('hint').classList.remove('on'); cv.style.cursor = ''; n.stop(); if (scene?.who.includes(n.id)) for (const id of scene.who) { const o = npcs.find(m => m.id === id); if (o && o !== n) o.stop(); }
    const back = Math.abs(wrap(Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z) - n.yaw)) > 1.5; if (back && n.a.seated(n.a.move)) { await X.fade(.92, .16); const q = look(n); C.p.set(q.x, C.p.y, q.z); cp.copy(C.p); cl.copy(C.l); await sleep(60); X.fade(0, .3); } else look(n); let leave = false, first = true; const p = n.p;
    while (!leave && npcs.includes(n) && G.ap > 0) { npcs.forEach(m => m.watch = null); look(n); const c = await menu(n, first); first = false; if (!c) break; leave = await c(); }
    X.hideDialog(); npcs.forEach(m => m.talk && m.resume()); await afterTalk(n);
  }
  async function afterTalk(n) { // 回到走動：站在剛才鏡頭的位置，免得畫面跳一下
    if (n.a) { F.lv = lvOf(n); F.y = n.nav.y; } const q = nav().push(n.a ? { x: C.p.x, z: C.p.z } : { x: F.x, z: F.z }, .25, circles()); F.x = q.x; F.z = q.z; const tx = n.pos.x - F.x, tz = n.pos.z - F.z; F.yaw = Math.atan2(tx, -tz); F.pitch = n.g ? -.35 : -.08; F.vx = F.vz = 0;
    if (G.ap <= 0) { busy = false; return finish(); } if (G.ap <= DAY.ap / 2 && !G.half) { await noon(); busy = false; live = true; return; } C.p.set(F.x, EY + F.y, F.z); C.l.copy(C.p).add(dirv(D)); C.f = 56; await sleep(380); busy = false; if (on) live = true;
  }
  const spend = (n = 1) => { G.ap = Math.max(0, G.ap - n); hud(); };
  const ask1 = (who, t, l) => new Promise(r => { acts(l.map(o => ({ ...o, f: () => { acts([]); r(o.v); } }))); say(who, t); });
  function menu(n, first) {
    const p = n.p, staff = S.people[p.id].kind === 'staff', full = (G.got[p.id] || 0) >= DAY.cap, used = G.freeChat.includes(p.id), sc = scene?.who.includes(p.id) && scene, tb = !sc && n.st.k === 'seat' && npcs.find(m => m !== n && m.mode === 'at' && m.st.k === 'seat' && m.st.t === n.st.t);
    return ask1(`${nm(p)}　${hearts(p.aff)}`, first ? `你走到${nm(p)}身邊。` : `${nm(p)}看著你。`, [
      { t: full ? used ? S.chatCap.done : S.chatCap.free : '閒聊', off: full && used, v: () => chat(n, full) }, { t: '問起他人', v: () => askAbout(n) }, { t: `奉茶（${DAY.tea} 文）`, off: G.coins < DAY.tea, v: () => tea(n) }, { t: '觀察', v: () => observe(n) },
      ...(sc ? [{ t: '旁聽他們在談什麼', v: () => overhear(n, sc) }] : tb ? [{ t: `旁聽${nm(p)}和${nm(tb.p)}`, v: () => overhear2(n, tb) }] : []), { t: '跟蹤（2 行動）', off: G.ap < 2, v: () => follow(n) }, ...(p.id === 'qin' ? [{ t: '請秦嬸代買', v: () => shop() }] : []), ...(staff ? [] : [{ t: '處置……', v: () => dispose(n) }]), { t: '離開', e: 1, v: null }]);
  }
  async function chat(n, free) {
    const p = n.p, d = S.people[p.id]; if (free) G.freeChat.push(p.id); else spend(); acts([]); let t = p.fake ? pick([...(d.fakeChat || []), ...S.fakeChat]) : p.chat < d.chat.length ? d.chat[p.chat++] : pick(d.chat);
    const sp = !p.fake && Object.entries(d.chatIf || {}).find(([w]) => G.ppl[w]?.st === 'in' && !p.said.includes(w)); if (sp) { t = sp[1]; p.said.push(sp[0]); } if (!free) daily(p, 1); await speak(p, t);
  }
  async function askAbout(n) {
    const p = n.p, l = here(G).filter(o => o !== p && S.people[o.id].kind === 'guest'); if (!l.length) { await say('', '樓裡沒有別的客人可以問。', true); return; } const o = await ask1('', `要向${nm(p)}打聽誰？`, [...l.map(o => ({ t: nm(o), v: o })), { t: '算了', e: 1, v: null }]); if (!o) return; spend(); let t; const d = S.people[p.id];
    if (p.id === 'ye') { const k = p.id + G.day + o.id; G.ye ||= {}; if (G.ye[k] === undefined) G.ye[k] = p.fake ? Math.random() < .3 : Math.random() < S.heart.accuracy; t = o.fake === G.ye[k] ? S.heart.none : S.heart.some; if (t === S.heart.none) note(o, '葉姑娘說，聽不到心跳'); }
    else if (p.fake) t = pick(S.askFake); else if (o.fake && Math.random() < .6) { t = pick(p.id === 'yagu' ? S.askAboutFake.filter(x => !/說話/.test(x)) : S.askAboutFake); note(o, `${nm(p)}說：${fill(t, p, o)}`); } else t = d.opinions?.[o.id] || pick(p.id === 'yagu' ? S.mute.opinions : S.opinionsDefault);
    await speak(p, fill(t, p, o));
  }
  async function tea(n) {
    const p = n.p, d = S.people[p.id], drink = !p.fake || Math.random() < .25; spend(); G.coins -= DAY.tea; hud(); acts([]); await say('', p.id === 'yagu' ? drink ? S.mute.tea : S.mute.teaFake : fill(pick(drink ? S.teaReal : S.teaFake), p), true); if (!drink) note(p, '你端的茶，一口也沒有喝'); daily(p, 2);
    if (p.fake ? p.aff >= 3 && !p.secret && S.fakeSecrets[p.id] : p.aff >= 3 && !p.secret && d.secret) { p.secret = true; if (p.fake) note(p, '說的秘密，跟之前的說法對不上'); await speak(p, p.fake ? S.fakeSecrets[p.id] : d.secret); }
  }
  async function observe(n) { // 退開幾步，看看全身
    const p = n.p; spend(); acts([]); X.hideDialog(); n.a.headAt(hp); let a = Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z); const s = n.a.seated(n.a.move), y0 = n.nav.y, q = n.nav.push({ x: n.pos.x + Math.sin(a + .45) * 2.5, z: n.pos.z + Math.cos(a + .45) * 2.5 }, .25); if (!s) n.a.play('idle', .4); view([q.x, y0 + 1.95, q.z], [n.pos.x, y0 + .62, n.pos.z], 40, { k: 1.5, par: 1.4, sway: .4 }); await sleep(2600);
    const own = S.people[p.id].dayTells || [], fresh = p.night === G.day, pool = [...TELLS, ...own].filter(t => !(p.id === 'yagu' && /說話/.test(t)) && !(fresh && /飯菜|吃飯|鹹菜/.test(t))), hit = p.fake && Math.random() < .7, mine = p.dtell === 'stare' ? STARE : null, t = fill(hit ? mine && !p.notes.some(x => x.includes(fill(mine, p))) && Math.random() < .6 ? mine : pick(pool) : pick(S.dayNormal.filter(x => p.id !== 'yagu' || !/搭了幾句/.test(x))), p);
    if (hit) note(p, '你親眼看見：' + t); await say('', t, true);
  }
  const face2 = (...ids) => { const [a, b] = ids.map(id => npcs.find(n => n.id === id)); if (!a || !b) return; for (const [x, y] of [[a, b], [b, a]]) { if (!x.talk) x.stop(); x.watch = y.a.headAt(new THREE.Vector3()); } };   // 旁聽時兩個人看著對方
  async function overhear(n, sc) {
    spend(); acts([]); G.done.push(sc.id); if (scene?.id === sc.id) scene = null; face2(...sc.who); const f = sc.who.map(id => G.ppl[id]).find(p => p.fake); npcs.forEach(m => { if (sc.who.includes(m.id)) m.pinned = false; });
    if (f) { note(f, '旁聽時，說的話前後對不上'); await lines(sc.fake?.[f.id] || [sc.lines[0], ['', S.fakeTwist]], { f: nm(f) }); } else await lines(sc.lines); return true;
  }
  async function overhear2(n, m) {
    spend(); acts([]); face2(n.id, m.id); const a = n.p, b = m.p, f = [a, b].find(p => p.fake), r = f === a ? b : a, mu = [a, b].find(p => p.id === 'yagu'); let t;
    if (f && Math.random() < .6) { t = (r.id === 'yagu' ? pick(S.mute.overhearFake).replace(/\{m\}/g, nm(r)) : pick(S.overhearFake)).replace(/\{f\}/g, nm(f)).replace(/\{o\}/g, nm(r)); note(f, '旁聽：' + t); }
    else if (mu) { const o = mu === a ? b : a; t = (o.id === 'ye' ? S.blind.muteOverhear : pick(S.mute.overhear)).replace(/\{m\}/g, nm(mu)).replace(/\{o\}/g, nm(o)); } else t = pick(S.overhearReal).replace(/\{a\}/g, nm(a)).replace(/\{b\}/g, nm(b)); await say('旁聽', t, true);
  }
  async function follow(n) {
    const p = n.p; spend(2); acts([]); X.hideDialog(); await X.fade(1, .5); const odd = p.fake && Math.random() < .7, own = [S.people[p.id].follow, ...(S.followMore[p.id] || [])].filter(Boolean), t = fill(odd ? pick(S.followFake) : own.length ? pick(own) : pick(S.dayNormal), p); if (odd) note(p, '跟蹤時看見：' + t.replace(/\n/g, '')); await say('跟蹤', t, true); X.hideDialog(); await X.fade(0, .6);
  }
  async function shop() {
    for (;;) { const l = ['lock', 'talisman'].map(k => ({ k, n: S.items[k].name, c: Math.ceil(S.items[k].price * DAY.mark), d: S.items[k].desc })), k = await ask1('秦嬸', `「要買什麼，我順路帶回來。」\n${l.map(o => `${o.n}：${o.d}`).join('\n')}`, [...l.map(o => ({ t: `${o.n}（${o.c} 文，有 ${G[o.k]}）`, off: G.coins < o.c, v: o })), { t: '不用了', e: 1, v: null }]); if (!k) return; G.coins -= k.c; G[k.k]++; hud(); }
  }
  // ---- 門、行李、碗 ----
  const begin = () => { live = false; busy = true; keys.clear(); F.path = null; goal = null; F.vx = F.vz = 0; $('hint').classList.remove('on'); cv.style.cursor = ''; }, end1 = g => { X.hideDialog(); if (pl.sc.peek) pl.sc.peek.intensity = 0; return afterTalk(g); };
  async function door(d) {
    begin(); const g = pl.fixed.find(s => s.n === d.n); view([3.95, UPY + 1.55, d.z + 1.55], [5.35, UPY + 1.12, d.z - .1], 56, { k: 3, par: .5, sway: .4 }); const k = await ask1(d.n, '房門關著。', [{ t: '推門進去', v: 'in' }, { t: '貼在門上偷聽', v: 'ear' }, { t: '離開', e: 1, v: null }]); if (k === 'in') return go(d.id); if (k === 'ear') await eaves(d); return end1(g);
  }
  async function eaves(d) { // 房裡沒人就不花行動
    acts([]); view([4.95, UPY + 1.42, d.z + .3], [5.5, UPY + 1.36, d.z - .12], 44, { k: 2.4, par: .3, sway: .3 }); const l = here(G).filter(p => p.loc === d.id); await say('偷聽', `你把耳朵貼在${d.n}的門上。`, true); if (!l.length) return say('偷聽', '裡頭一點聲音也沒有。\n房裡沒有人。', true);
    const sc = S.scenes.find(s => !G.done.includes(s.id) && s.night <= G.day * 3 && (!s.need || G.done.includes(s.need)) && s.who.every(id => l.some(p => p.id === id))); if (sc) return overhear(null, sc);
    spend(); const f = l.find(p => p.fake), w = f && Math.random() < .7 ? f : pick(l), t = fill(w === f ? pick(S.eavesFake) : w.id === 'yagu' ? S.mute.eaves : pick(S.eavesReal), w); if (w === f) note(w, '偷聽：' + t); await say('偷聽', t, true);
  }
  async function search(b) { // 翻行李：本人在場不能翻；同一天再翻一次還是同樣的東西
    begin(); const p = b.p, B = nav().bound, dx = b.at.x - b.pos.x, dz = b.at.z - b.pos.z, L = Math.hypot(dx, dz) || 1, pk = pl.sc.peek; pk.position.set(b.pos.x + dx / L * .5, b.pos.y + .75, b.pos.z + dz / L * .5); pk.intensity = 1.6; view([Math.max(B[0], Math.min(B[1], b.pos.x + dx / L * .85)), b.pos.y + .75, Math.max(B[2], Math.min(B[3], b.pos.z + dz / L * .85))], [b.pos.x, b.pos.y, b.pos.z], 42, { k: 3, par: .4, sway: .4 });
    if (npcs.some(n => n.p === p)) { await say('', `${nm(p)}就在旁邊，不好伸手。`, true); return end1(b); } const old = p.bag?.d === G.day && p.bag;
    if (!old && !await ask1('', `這是${nm(p)}的行李。要翻開來看嗎？`, [{ t: '翻看（1 行動）', v: 1 }, { t: '算了', e: 1, v: 0 }])) return end1(b); acts([]);
    if (!old) { spend(); const odd = p.fake && Math.random() < .7; p.bag = { d: G.day, t: odd ? fill(pick(S.searchFake), p) : S.people[p.id].belongings }; if (odd) note(p, '搜房找到：' + p.bag.t); } await say('搜房', p.bag.t, true); return end1(b);
  }
  async function bowls() { // 收回來的碗：剩幾碗，樓裡就有幾個不吃飯的
    begin(); const g = pl.fixed.find(s => s.n === '收回來的碗'), k = G.left, q = npcs.find(n => n.id === 'qin'), T = S.bowls; G.bk = G.day + '/' + G.half; view([pl.sc.bowlAt.sx + .1, 1.62, pl.sc.bowlAt.sz], [g.pos.x - .1, .78, g.pos.z - .1], 46, { k: 2.6, par: .5, sway: .4 });
    if (!k) await say('', '桌上的碗都空了，疊得整整齊齊。\n這頓飯，大家都吃完了。', true); else if (q) { await say('秦嬸', `「${(G.bowlsSeen ? T.bowls : T.bowlsFirst).split('「')[1].replace('{k}', T.num[Math.min(k, 10)])}`, true); G.bowlsSeen = true; } else await say('', `桌上擺著${T.num[Math.min(k, 10)]}碗飯，筷子還插得好好的，碰都沒人碰。`, true);
    if (k) G.cnt = { d: G.day, h: G.half, k }; return end1(g);
  }
  // ---- 處置 ----
  const gone = async (n, st) => { n.a.fk?.reset(); n.p.st = st; n.st.by = null; npcs.splice(npcs.indexOf(n), 1); for (const b of pl.blobs) if (b[1] === n) b[0].removeFromParent(); if (scene?.who.includes(n.id)) scene = null; };
  async function dispose(n) {
    const p = n.p, k = await ask1('', `要怎麼處置${nm(p)}？\n${p.notes.length ? '你手上的疑點：' + p.notes.at(-1).replace(/\n/g, '') : '你手上還沒有任何疑點。'}`, [{ t: `關進柴房（銅鎖 ${G.lock}）`, off: !G.lock, v: 'lock' }, { t: '趕出去', c: 'no', v: 'out' }, { t: `貼硃砂符（${G.talisman}）`, off: !G.talisman, v: 'tal' }, { t: '算了', e: 1, v: null }]); if (!k) return;
    if (k === 'tal') return talisman(n);
    const r = S.rebut[p.id]?.[p.fake ? 'fake' : 'real']; if (r) await speak(p, pick(r)); if (!await ask1('', k === 'lock' ? `真的要把${nm(p)}關進柴房？` : `真的要把${nm(p)}趕出去？\n外頭的雨很大。`, [{ t: k === 'lock' ? '關起來' : '趕出去', c: 'no', v: 1 }, { t: '再想想', e: 1, v: 0 }])) return; return remove(n, k);
  }
  async function remove(n, k, known) {
    const p = n.p; if (!known) spend(); if (k === 'lock') G.lock--; if (known) await say(`${nm(p)}（畫皮）`, pick(S.knownReact[k === 'lock' ? 'lockTaunt' : 'expelTaunt']), true); SFX.door(); await X.fade(1, .5); (known || n.a).group.removeFromParent(); X.drop(known || n.a); await gone(n, k === 'lock' ? 'locked' : 'expelled'); p.endDay = G.day; for (const b of pl.bags) if (b.p === p) b.g.removeFromParent(); pl.bags = pl.bags.filter(b => b.p !== p);
    await say('', fill(k === 'lock' ? S.dispose.lockText : p.id === 'ye' ? S.blind.expelText : S.dispose.expelText, p), true); if (known) { const w = npcs.find(m => !m.p.fake && m.id !== 'yagu'); if (w) await say(nm(w.p), pick(S.knownReact[k === 'lock' ? 'lockSee' : 'expelSee']).replace(/\{w\}/g, nm(w.p)), true); } X.hideDialog(); hud(); await X.fade(0, .6); return true;
  }
  async function talisman(n) {
    const p = n.p; spend(); G.talisman--; hud(); acts([]); if (!p.fake) { aff(p, -2); await say('', fill(S.dispose.talismanReal, p), true); return; }
    p.known = true; let fk = null; try { fk = await n.a.fake(); } catch (e) { console.error(e); } const [t1, ...t2] = fill(S.dispose.talismanFake, p).split('。'), at = t => new Promise(r => { const g = () => { if (fk.time >= t || fk.time < 0) { tw.delete(g); r(); } }; tw.add(g); });
    if (fk) { // 符紙燒起來 → 眼睛先露餡 → 兩手扣住額頭 → 把臉皮撕下來，拎在手上
      npcs.forEach(m => { if (m !== n) { if (!m.talk) m.stop(); m.watch = n.a.headAt(new THREE.Vector3()); } }); if (n.a.seated(n.a.move)) { n.a.play('idle', .5); await sleep(500); } n.freeze = true; n.a.headAt(hp); look(n, 0, .98, .10); C.k = 2.6; SFX.sting(); const done = fk.peel(pl.sc.sc, true); say('', t1 + '。');
      await at(1.9); SFX.gasp?.(); await at(2.4); SFX.reveal(); X.jolt(.45); say('', t2.join('。')); look(n, 0, .92, .12); await at(3.75); X.jolt(1); SFX.jolt(); look(n, 0, 1.32, .30); C.k = 4; await done; n.freeze = false; await X.click();
    } else { SFX.reveal(); X.jolt(1); await say('', fill(S.dispose.talismanFake, p), true); }
    await say(`${nm(p)}（畫皮）`, S.knownTaunt[p.id] || pick(S.knownTaunt.passer), true);
    const k = await ask1('', `${nm(p)}看著你，嘴角一直掛著笑。\n現在，只剩下怎麼處置。`, [{ t: `關進柴房（銅鎖 ${G.lock}），等縣衙來領`, off: !G.lock, v: 'lock' }, { t: '趕出去', c: 'no', v: 'out' }]); return remove(n, k, n.a);
  }

  // ---- 時辰 ----
  const hud = () => { $('h-info').textContent = `${S.dates[G.day]}　${G.half ? '午後' : '上午'}　${PN[F.lv === 'up' ? 'up' : pl.id]}`; $('h-items').textContent = `行動 ${'●'.repeat(G.ap)}${'○'.repeat(DAY.ap - G.ap)}　銅錢 ${G.coins} 文　銅鎖 ${G.lock}　硃砂符 ${G.talisman}`; $('b-notice').textContent = '住客簿'; $('b-dusk').hidden = false; };
  const home = () => { trip++; pl = place('hall'); npcs = pl.npcs; X.setCur(pl.sc); Object.assign(F, START); };
  async function noon() { live = false; G.half = 1; X.hold(3); await X.fade(1, .6); wipe(); prepare(G); await loading; await stage('hall'); home(); snap(); hud(); await X.narrate(['午後，雨小了一陣，又大了起來。\n客人們四處走動，換了地方。']); await X.fade(0, .8); X.hold(1.5); }
  function book() {
    const l = Object.values(G.ppl).filter(p => p.night || S.people[p.id].kind === 'staff'), at = p => p.st === 'locked' ? '關在柴房' : p.st === 'expelled' ? '被你趕走了' : p.st === 'taken' ? '被縣衙帶走了' : p.loc === 'hall' ? '在大堂' : `在${S.locs[p.loc] || '房裡'}`; const o = { in: 0, locked: 1, expelled: 2, taken: 2 };
    return X.panel(`<h2>住客簿</h2><p class="lb">樓裡連你 ${here(G).length + 1} 人。你記下的疑點都在這裡。${G.cnt ? `<br>${S.dates[G.cnt.d]}${G.cnt.h ? '午飯' : '早飯'}，灶房剩了${S.bowls.num[Math.min(G.cnt.k, 10)]}碗沒人動過的飯。` : ''}</p><div class="res">${l.sort((a, b) => o[a.st] - o[b.st] || b.notes.length - a.notes.length).map(p => `<div class="${p.notes.length ? 'x' : 'k'}"><b>${esc(nm(p))}</b><span>${hearts(p.aff)}</span><em style="color:var(--dim)">${at(p)}</em>${p.notes.map(t => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('')}</div>`).join('')}</div><div class="row"><button data-x>闔上</button></div>`, 'wide');
  }
  async function finish() { live = false; busy = true; X.hideDialog(); const c = ['qin', 'yagu', 'afu'].find(id => G.ppl[id]?.st === 'in') || 'self'; await say('', S.dusk[c], true); X.hideDialog(); $('b-dusk').hidden = true; await X.fade(1, .9); trip++; on = false; busy = false; wipe(); st.hall.setDay(0); cv.style.cursor = ''; tags(); const e = end; end = null; e?.(); }
  $('b-dusk').onclick = async () => { if (!live || busy) return; live = false; keys.clear(); if (await ask1('', G.ap ? `今天還剩 ${G.ap} 次行動。要提早入夜嗎？` : '要入夜了嗎？', [{ t: '入夜', c: 'yes', v: 1 }, { t: '再待一會兒', e: 1, v: 0 }])) return finish(); X.hideDialog(); live = true; };

  tw.add(step);
  return {
    prepare, book, go, spots, get place() { return pl?.id; }, get on() { return on; }, get live() { return live; }, get npcs() { return npcs || []; }, F, talk, approach, get scene() { return scene; }, finish: () => finish(),
    // 開始新的一天（畫面已經全黑）；入夜時回傳
    async run(g) { G = g; X.hold(3); await loading; await stage('hall'); st.hall.dim = 1; st.hall.setDay(1); home(); on = true; snap(); hud(); $('hud').classList.add('on'); SFX.setAmbience('indoor'); SFX.setUnease(Math.min(1, fakesIn(G).length / (here(G).length + 1) * 2)); await X.fade(0, 1); if (fakesIn(G).length * 2 >= here(G).length) { await say('', S.warnQuiet, true); X.hideDialog(); } if (G.day === 1) { moved = 0; $('hint').classList.add('on'); } X.hold(1.5); live = true; return new Promise(r => end = r); },
    stop() { trip++; on = live = busy = false; end = null; wipe(); keys.clear(); st.hall.setDay(0); st.hall.stools.forEach(s => s.visible = true); $('b-dusk').hidden = true; $('hint').classList.remove('on'); tags(); }
  };
}
