// 白天：第一人稱在大堂、二樓、灶房、三間客房走動，跟客人閒聊、打聽、奉茶、觀察、旁聽、處置，也能貼門偷聽、翻行李、數碗
import * as THREE from 'three';
import S from './day_data.js';
import { loadActor, LOD, srcOf } from './actor.js';
import { prefetch } from './pack.js';
import { Npc, Nav } from './crowd.js';
import { SOLID, STATIONS, UPBOUND, UPSTATIONS, STAIR, UPY } from './world.js';
import { luggage } from './rooms.js';
import { makeQuests } from './quests.js';
import { rule } from './rules.js';
import { makeMap } from './map.js';
import SND from './sound.js';
import { tip, closeTip } from './tips.js';

const pick = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clampA = v => Math.max(-3, Math.min(5, v)), hearts = n => n > 0 ? '♥'.repeat(n) + '♡'.repeat(5 - n) : n < 0 ? '記恨你' : '♡♡♡♡♡';
export const DAY = { ap: 8, tea: 10, cap: 2, mark: 1.1 };
const TOUCH = matchMedia('(pointer: coarse)').matches;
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
const LODGE = { tou: 'kitchen', chen: 'kitchen', wang: 'room2' }, roomOf = id => LODGE[id] || S.people[id].room, PN = { hall: '大堂', up: '二樓', kitchen: '灶房', room1: '天字房', room2: '地字房', room3: '雅間', yard: '後院', woodshed: '柴房', market: '市集', ferry: '渡口', temple: '城隍廟', yamen: '縣衙', grave: '亂葬崗' };
const lodgers = id => Object.keys(S.people).filter(k => S.people[k].kind === 'guest' && roomOf(k) === id);
export const note = (p, t) => { if (!p.notes.includes(t)) { p.notes.push(t); tip(p.notes.length > 1 ? 'dispose' : 'book'); } };

// 腳下的影子：一塊柔邊的暗色，跟著人走
const blobT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.45, 'rgba(0,0,0,.72)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blobM = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), blobG = new THREE.PlaneGeometry(1.25, 1.7).rotateX(-Math.PI / 2).translate(.12, .012, -.3);
// ---------- 白天 ----------
export function makeDay(X) {
  const { P, $, st, view, C, cp, cl, cam, tw, say, acts, sleep, SFX, toast, post, esc } = X; let G, npcs, pl, night = null, on = false, live = false, end = null, loading = null, plan = null, hot = null, scene = null, busy = false, moved = 0, trip = 0;
  const nm = p => P[p.id].name, fill = (t, p, b) => cond(G, t.replace(/\{n\}/g, p ? nm(p) : '').replace(/\{b\}/g, b ? nm(b) : b === null ? '{b}' : '')), aff = (p, n) => { const a = p.aff; p.aff = clampA(a + n); if (p.aff !== a) toast(`${nm(p)}的好感${n > 0 ? '上升' : '下降'}了`); };
  const daily = (p, n) => { const g = G.got[p.id] || 0, k = Math.min(n, DAY.cap - g); if (k > 0) { G.got[p.id] = g + k; aff(p, k); } };
  const speak = (p, t, wait = true) => { t = cond(G, t); if (p.id === 'yagu' && !p.fake && !t.startsWith('（')) t = S.mute.wrap.replace('{t}', t); return say(nm(p), t, wait); };
  const lines = async (l, v = {}) => { for (const [who, t] of l) { const n = npcs.find(n => n.id === who); if (n) look(n, .5); const s = cond(G, t.replace(/\{(\w)\}/g, (m, k) => v[k] ?? m)); await (who ? speak(G.ppl[who], s) : say('', s, true)); } };

  // ---- 地點 ----
  // 整間客棧是同一張地圖。區塊（zone）：hall 大堂與二樓迴廊、room1～3、kitchen、yard、woodshed，中間用門（door）相連
  const places = {}, V3 = (x, y, z) => new THREE.Vector3(x, y, z); let navDn, navUp, W;
  function place() {
    if (places.hall) return places.hall; const sc = st.hall; W = sc.world; navDn = new Nav({ solid: [...SOLID, ...sc.dnSolid], bound: sc.dnBound, stations: STATIONS }); navUp = new Nav({ solid: sc.upSolid, bound: UPBOUND, stations: UPSTATIONS, y: UPY });
    const q = places.hall = { id: 'hall', sc, navs: [navDn, navUp], seats: STATIONS.filter(s => s.k === 'seat'), stools: [...sc.stools], npcs: [], blobs: [], bags: [], fixed: [], rooms: sc.zones, doors: sc.doors, ready: false };
    for (const r of q.rooms) { r.nav = Object.assign(Object.create(r.y ? navUp : navDn), { stations: r.stations, box: r.box, room: r }); r.n ||= PN[r.id]; r.ready = r.busy = false; r.doors = q.doors.filter(d => d.a === r.id || d.b === r.id); q.seats.push(...r.seats); q.stools.push(...r.stools); }   // 站位限在自己的區塊裡
    q.fixed.push({ n: '樓梯', v: '上樓', pos: V3(-.6, .75, STAIR.z), r: .7, at: FOOT, lv: 'dn', z: 'hall', act: () => climb('up') }, { n: '樓梯', v: '下樓', pos: V3(3.55, UPY + .55, STAIR.z), r: .55, at: TOP, lv: 'up', z: 'hall', act: () => climb('dn') });
    for (const r of q.rooms) if (r.region) { const [x, z] = r.src.post, p = r.w(x, z), a = r.w(x - .35, z - 1.1); q.fixed.push({ id: 'post', n: '路牌', v: '看霜渡鎮地圖', z: r.id, pos: V3(p.x, sc.floorAt(p.x, p.z) + 1.7, p.z), r: .7, at: a, lv: 'dn', act: () => openMap() }); }
    for (const d of q.doors) for (const [from, to, k] of [[d.a, d.b, -1], [d.b, d.a, 1]]) { if (!q.rooms.some(r => r.id === from) && from !== 'hall') continue; const o = (n, z) => d.ax === 'x' ? { x: d.x + d.dir * k * n, z: d.z } : { x: d.x, z: d.z + d.dir * k * n }, p = o(.14), a = o(.80); q.fixed.push({ n: d.map ? '大門' : PN[d.room && to === 'hall' ? 'up' : to], v: d.map ? '出門' : '開門', door: d, z: from, pos: V3(p.x, d.y + 1.2, p.z), r: .8, at: a, lv: d.y ? 'up' : 'dn', act: () => openDoor(d) }); }
    const kt = sc.Z.kitchen, b = kt.src.bowlAt, bp = kt.w(b.x, b.z), ba = kt.w(b.sx, b.sz); q.fixed.push({ id: 'bowls', n: '收回來的碗', v: '看看', z: 'kitchen', pos: V3(bp.x, b.y, bp.z), r: .42, at: ba, lv: 'dn', act: () => bowls() });
    const yd = sc.Z.yard, f = yd.src.footAt, fp = yd.w(f.x, f.z); q.feet = { id: 'feet', n: '濕腳印', v: '看看', z: 'yard', pos: V3(fp.x, .1, fp.z), r: .5, at: yd.w(f.ax, f.az), lv: 'dn', act: () => feet() }; q.fixed.push(q.feet); return q;
  }
  const inN = p => st.hall.zoneAt(p.x, p.z, p.y ?? 0), zoneOf = n => n.nav.room?.id || 'hall', zoneNow = () => st.hall.zoneAt(F.x, F.z, F.lv === 'dn' ? 0 : F.y), inRoom = () => pl.rooms.find(r => r.id === zoneNow()) || null, whereN = () => { const z = zoneNow(); return z === 'hall' && F.lv === 'up' ? 'up' : z; };
  // 門開著就不能點門，免得擋到後面的東西；只能碰到所在區塊、或開著門看得到的東西
  const spots = () => { const zn = zoneNow(), l = pl.fixed.filter(s => s.door ? !s.door.tgt && s.z === zn && !(night && s.door.map) : s.z === zn && (s.id !== 'feet' || !night && G.foot?.d !== G.day) && (s.id !== 'bowls' || !night)); if (night) return [...l, ...night.spots()]; return [...l, ...pl.bags, ...quest.spots(), ...engine.story.spots(), ...engine.truth.spots(), ...engine.errand.spots(), ...engine.civic.spots(), ...engine.dog.spots()]; };

  // ---- 誰在哪裡 ----
  const AT = { counter: 'hall', woodshed: 'yard' };
  function assign() {
    const cap = X.crowd(), up = cap >= 7 ? 2 : 1, rc = X.roomCap(), lim = { hall: cap - up, corridor: up, kitchen: rc, room1: rc, room2: rc, room3: rc, yard: rc }, all = here(G), n = k => all.filter(p => p.loc === k).length, room = k => k && n(k) < lim[k];
    const sc = S.scenes.find(s => !G.done.includes(s.id) && s.night <= G.day + 1 && (!s.need || G.done.includes(s.need)) && s.who.every(id => all.some(p => p.id === id))); for (const p of all) p.loc = null;
    for (const p of all) if (sc?.who.includes(p.id)) p.loc = 'hall'; else if (p.id === 'qin') p.loc = 'kitchen';
    for (const p of shuffle(all).sort((a, b) => G.seen.includes(a.id) - G.seen.includes(b.id))) if (!p.loc) { const o = [...shuffle(S.people[p.id].prefs).map(k => k in AT ? AT[k] : k), roomOf(p.id), 'hall', ...shuffle(Object.keys(lim))]; p.loc = o.find(room) || 'yard'; }
    // 大堂至少要有一半左右的人，才不會冷冷清清
    const min = Math.min(lim.hall, Math.ceil(all.length * .45)), mv = shuffle(all).filter(p => p.loc !== 'hall' && p.id !== 'qin').sort((a, b) => hallish(b) - hallish(a)); while (n('hall') < min && mv.length) mv.shift().loc = 'hall';
    { const out = new Set(shuffle(engine.errand.goers(G).filter(p => !sc?.who.includes(p.id) && p.id !== 'qin')).filter(() => Math.random() < .4).slice(0, rc)); for (const p of out) p.loc = engine.errand.dest(p); }   // 有些人會去趕集
    for (const p of Object.values(G.ppl)) if (p.st === 'locked') p.loc = 'woodshed'; for (const p of all) if (p.loc !== 'yard' && !G.seen.includes(p.id)) G.seen.push(p.id);
    return { at: id => id === 'woodshed' ? Object.values(G.ppl).filter(p => p.st === 'locked').slice(0, 4) : here(G).filter(p => p.loc === id || id === 'hall' && p.loc === 'corridor'), sc };
  }
  const hallish = p => S.people[p.id].prefs.some(k => k === 'hall' || k === 'counter') ? 1 : 0;
  const load = async id => { const o = []; for (const p of plan.at(id)) { try { const a = await loadActor(p.id, X.texCap()); if (p.fake) a.fake().catch(() => { }); o.push([p, a]); } catch (e) { console.error(e); } } return o; };
  // 先決定、先下載，讓清晨的旁白蓋掉等待時間；其他地點的人在背景先抓好檔案
  function prepare(g) { G = g; plan = assign(); G.left = fakesIn(G).length; const me = plan; loading = load('hall'); loading.then(async () => { for (const p of here(G)) if (me === plan && p.loc !== 'hall' && p.loc !== 'corridor') await prefetch(srcOf(p.id)); }).catch(() => { }); return loading; }
  function clearRoom(r) { // 收掉一個區塊：人、行李
    if (r.id === 'market' || r.id === 'ferry') engine.errand.clear(r.id); engine.civic.clear(r.id); if (r.id === 'yard') engine.dog.clear();
    const q = places.hall; night?.gone(r.id); r.tok = 0; r.busy = r.ready = false; for (const n of q.npcs.filter(n => n.nav === r.nav)) { n.a.fk?.reset(); X.drop(n.a); n.a.group.rotation.set(0, 0, 0); n.a.group.visible = true; n.a.group.removeFromParent(); q.npcs.splice(q.npcs.indexOf(n), 1); } q.blobs = q.blobs.filter(b => b[1].nav !== r.nav || void b[0].removeFromParent()); q.bags = q.bags.filter(b => b.room !== r || void dropBag(b)); r.nav.clearStations(); r.stools.forEach(s => s.visible = true);
  }
  const dropBag = b => { b.g.removeFromParent(); b.g.traverse(o => o.geometry?.dispose()); };
  function clear(q) { night?.gone(q.id); q.rooms.forEach(clearRoom); for (const d of q.doors) { d.tgt = 0; d.set(0); } for (const n of q.npcs) { n.a.fk?.reset(); X.drop(n.a); n.a.group.rotation.set(0, 0, 0); n.a.group.visible = true; n.a.group.removeFromParent(); } q.npcs.length = 0; q.blobs.forEach(b => b[0].removeFromParent()); q.blobs = []; q.bags.forEach(dropBag); q.bags = []; q.navs.forEach(v => v.clearStations()); q.ready = false; }
  const wipe = () => { for (const q of Object.values(places)) clear(q); X.clearFigs(); };
  async function stage() { // 大堂和二樓的人
    const q = place(), my = plan, l = await loading, seats = {}; if (my !== plan) return; clear(q); q.stools.forEach(s => s.visible = true); q.ready = true;
    scene = null; if (plan.sc && l.length) { const t = pick(navDn.pairSeats()); if (t) { plan.sc.who.slice(0, 2).forEach((id, i) => seats[id] = t[i]); scene = { ...plan.sc }; } } for (const s of Object.values(seats)) s.hold = true;
    if (night) { await night.fill('hall', q, l); return; } for (const [p, a] of l) if (isIn(p)) await seat1(q, p, a, p.loc === 'corridor' ? navUp : navDn, seats[p.id]);
    if (scene && !scene.who.every(id => q.npcs.some(n => n.id === id))) scene = null; quest.dress('hall');
  }
  async function seat1(q, p, a, nv, s) { // 把一個人放到站位上
    if (p.known) try { await a.fake(); } catch (e) { console.error(e); }
    s ||= nv.choose(p.id); if (!s) return; X.put(q.sc.sc, a); a.glow(nv.room?.id === 'woodshed' ? 1.5 : 1.95); if (p.known) a.fk?.set(1); p.blind = P[p.id].blind; const n = new Npc(p, a, s, nv); n.pinned = !!s.hold || s.k === 'lock'; const b = new THREE.Mesh(blobG, blobM); b.renderOrder = 1; q.sc.sc.add(b); q.blobs.push([b, n]); q.npcs.push(n);
  }
  function bags(q, id, beds, parent, nv, y, room) {
    lodgers(id).forEach((k, i) => { const p = G.ppl[k], b = beds[i]; if (!isIn(p) || !b) return; const at = b.wat || nv.push({ x: b.wx, z: b.wz }, .3), o = { n: `${nm(p)}的行李`, v: '翻看', p, g: luggage(X.mats(), parent, b), pos: V3(b.wx, y + b.y + .16, b.wz), r: .3, at, lv: y ? 'up' : 'dn', room, act: () => search(o) }; q.bags.push(o); });
  }
  // ---- 門與區塊 ----
  // 走近門口就先把門後的人載好；離遠了把門關上、收掉。大堂的人一直留著
  function props(r) { // 各區塊會變的東西：碗、腳印、鎖鍊
    const b = r.src; if (!b) return; if (b.bowls) b.bowls.forEach((g, i) => g.visible = !night && i < (rule(G).vague && G.left ? 4 : G.left)); if (b.feet) { b.feet.visible = !night && G.foot?.d !== G.day; r.locked = Object.values(G.ppl).some(p => p.st === 'locked'); } if (b.chains) b.chains.forEach((g, i) => { g.visible = !!r.stations[i].by; g.userData.empty.visible = !g.visible; });
  }
  async function stageRoom(r) {
    if (r.ready) return; if (r.busy) return r.busy; const tok = r.tok = {}, q = pl, my = plan; r.busy = (async () => { X.hold(2); const l = await load(r.id); if (r.tok !== tok || my !== plan || !on) return; if (night) await night.fill(r.id, q, l, r); else for (const [p, a] of l) if (isIn(p) && p.loc === r.id || r.id === 'woodshed' && p.st === 'locked') await seat1(q, p, a, r.nav); if (r.tok !== tok) return; if (!night) bags(q, r.id, r.beds, r.g, r.nav, r.y, r); props(r); quest.dress(r.id); if (r.id === 'market' || r.id === 'ferry') await engine.errand.stage(r.id); if (!night) await engine.civic.stage(r.id); if (r.id === 'yard') await engine.dog.stage(!!night); if (r.tok !== tok) return; r.ready = true; r.busy = false; X.hold(1.5); })(); return r.busy;
  }
  const zn = id => pl.rooms.find(r => r.id === id);
  async function openDoor(d) {
    if (d.map) return night ? 0 : openMap();
    if (d.tgt || d.wait) return; if (!mouse.look && F.path === null) F.turn = d.ax === 'x' ? (F.x < d.x ? 1 : -1) * Math.PI / 2 : F.z > d.z ? 0 : Math.PI; d.wait = true; const tok = plan, my = trip, here1 = zoneNow(), to = zn(here1 === d.a ? d.b : d.a), w = setTimeout(() => toast('門後面有一點動靜……'), 900); try { if (to) await stageRoom(to); } catch (e) { console.error(e); if (to) to.busy = false; } clearTimeout(w); d.wait = false; if (tok !== plan || my !== trip || !on) return; d.tgt = 1; if (d.id === 'woodshed') SND.one('chain', d.x, 1, d.z, .6); SND.one(d.room ? 'open' : 'gate', d.x, d.y + 1, d.z, .7); X.hold(1.5);
  }
  function tickRooms(dt) {
    const me = zoneNow(), lv = F.lv === 'dn' ? 0 : F.y; let mv = false; for (const d of pl.doors) { const dist = Math.hypot(F.x - d.x, F.z - d.z) + Math.abs(lv - d.y) * 3; d.dist = dist; if (d.open !== d.tgt) { d.set(Math.max(0, Math.min(1, d.open + Math.sign(d.tgt - d.open) * dt / .85))); mv = true; } if (live && d.tgt && dist > 4.4) { d.tgt = 0; SND.one('close', d.x, d.y + 1, d.z, .8); } if (live && dist < 3.4 && !d.wait && !d.map) { const to = me === d.a ? d.b : me === d.b ? d.a : null, r = to && zn(to); if (r && !r.ready && !r.busy) stageRoom(r).catch(e => { console.error(e); r.busy = false; }); } }
    if (me !== F.room || mv) W.look(me); for (const r of pl.rooms) if ((r.ready || r.busy) && r.id !== me && !W.vis.has(r.id) && r.doors.every(d => d.dist > 4.8)) clearRoom(r); for (const n of npcs) n.a.group.visible = W.vis.has(zoneOf(n));
    engine.errand.tick(); engine.civic.tick(); engine.dog.tick(dt); if (me !== F.room) { const g = z => /^room/.test(z || 'hall') ? 'hall' : z || 'hall', a = g(F.room), b = g(me); F.room = me; hud(); if (a !== b && b !== 'market' && b !== 'ferry') { SND.place(b, !!night, G.half); entered(b); } }
  }
  // 走進一個新的區塊時的小事
  function entered(z) { if (night) return; if (z === 'kitchen' && G.left && G.bk !== G.day + '/' + G.half && npcs.some(n => n.id === 'qin' && zoneOf(n) === 'kitchen')) { const k = countBowls(); toast(`秦嬸：「${k}」`); G.bowlsSeen = true; } if (z === 'woodshed') tip('shed'); }
  // 直接到某個區塊（測試用，遊戲裡都是走過去）
  async function go(id) { const r = zn(id), my = ++trip; live = false; F.path = null; goal = null; for (const d of pl.doors) { d.tgt = 0; d.set(0); } const b = r ? r.box : null, c = r ? { x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2 } : { x: 0, z: -14 }; if (r?.region) Object.assign(c, r.w(...r.src.start)); Object.assign(F, { ...c, lv: r?.y ? 'up' : 'dn', y: r?.y || 0, yaw: r ? 0 : Math.PI, pitch: -.08 }); if (r) await stageRoom(r); if (my !== trip) return; const p = nav().push(c, .25, circles()); F.x = p.x; F.z = p.z; F.vx = F.vz = 0; W.look(zoneNow()); W.snap(); snap(); busy = false; live = true; }

  // 霜渡鎮地圖：按大門或區域裡的路牌打開，選好要去的地方，讀條跑完就到
  const openMap = async () => { if (!live || busy) return; live = false; busy = true; keys.clear(); F.path = null; F.vx = F.vz = 0; goal = null; setLook(false); tags(); SND.one('gate', null, 0, 0, .5); const here1 = zoneNow(), to = await map.open(zn(here1)?.region ? here1 : 'hall', travel); void to; busy = false; live = true; };
  async function travel(id) {
    const my = ++trip; for (const d of pl.doors) { d.tgt = 0; d.set(0); } X.hold(3); const r = zn(id); if (!r) Object.assign(F, START); else { const [x, z] = r.src.start, p = r.w(x, z), a = r.w(x, z + 4); Object.assign(F, { x: p.x, z: p.z, y: st.hall.floorAt(p.x, p.z), lv: 'dn', yaw: Math.atan2(a.x - p.x, -(a.z - p.z)), pitch: -.02, vx: 0, vz: 0, path: null, turn: null }); await stageRoom(r); }
    if (my !== trip) return; W.look(zoneNow()); W.snap(); snap(); hud(); await sleep(260); X.hold(1.5);
  }

  // ---- 走動 ----
  const START = { x: .2, z: 2.5, yaw: 0, pitch: -.06, vx: 0, vz: 0, path: null, lv: 'dn', y: 0 }, FOOT = { x: -1.6, z: STAIR.z }, TOP = { x: 4.15, z: STAIR.z }, nav = () => pl.navs[F.lv === 'up' ? 1 : 0], lvOf = g => g.nav ? g.nav.y ? 'up' : 'dn' : g.lv, far = g => Math.hypot(g.pos.x - F.x, g.pos.z - F.z) + (lvOf(g) === F.lv ? 0 : 30);
  // lv 所在樓層：dn 樓下、st 樓梯上、up 二樓
  const F = { x: .2, z: 2.5, lv: 'dn', y: 0, yaw: 0, pitch: -.06, vx: 0, vz: 0, path: null, bob: 0 }, keys = new Set(), eye = new THREE.Vector3(), EY = 1.5; let goal = null, door1 = null;
  const dirv = o => o.set(Math.sin(F.yaw) * Math.cos(F.pitch), Math.sin(F.pitch), -Math.cos(F.yaw) * Math.cos(F.pitch)), D = new THREE.Vector3(), circles = () => npcs.filter(n => lvOf(n) === F.lv).map(n => ['c', n.pos.x, n.pos.z, .24]).concat(F.lv === 'dn' ? engine.dog.circles() : []);
  const snap = () => { eye.set(F.x, EY + F.y, F.z); C.p.copy(eye); C.l.copy(eye).add(dirv(D)); cp.copy(C.p); cl.copy(C.l); Object.assign(C, { f: 56, par: 0, sway: .25, k: 9 }); };
  // 走一步：在大堂時順便處理上下樓梯
  function move(p) {
    { const o = F.lv, d = p.z - STAIR.z, on = Math.max(-.36, Math.min(.36, d)) + STAIR.z; if (o === 'dn' && Math.abs(d) < .5 && p.x > -1.26 && p.x < -.6 && F.vx > 0 || o === 'up' && Math.abs(d) < .45 && p.x < 3.93 && p.x > 3.3 && F.vx < 0) F.lv = 'st'; if (F.lv === 'st') { p.z = on; if (p.x < -1.3) F.lv = 'dn'; else if (p.x > 3.94) F.lv = 'up'; } if (o !== F.lv && F.lv !== 'st') hud(); if (F.lv === 'st') return p; } return nav().push(p, .24, [...circles(), ...pl.doors.filter(d => d.open < .55 && (d.y > 0) === (F.lv === 'up')).map(d => d.solid)]);
  }
  // 走到某一層的某一點；不同層就先走到樓梯口
  function pathTo(t, lv) {
    const N = { dn: navDn, up: navUp }, end = lv === 'up' ? TOP : FOOT; if (F.lv === lv) return navRoute(N[lv], F, t); const b = navRoute(N[lv], end, t); if (!b) return null; if (F.lv === 'st') return [{ ...end }, ...b]; const s = F.lv === 'up' ? TOP : FOOT, a = navRoute(N[F.lv], F, s); return a && [...a, { ...s }, { ...end }, ...b];
  }
  const navRoute = (n, a, b) => { const r = n.route(a, b); return r && (r.length > 1 && !n.clear(a, r[1]) ? r : r.slice(1)); },   // 站在桌邊時先退回空地，免得切到桌角卡住
    climb = lv => { F.path = [lv === 'up' ? { ...TOP } : { ...FOOT }]; goal = null; };
  function step(dt) {
    wantLook(); if (!on) return; if (mouse.look && mouse.edge) turn(mouse.edge * dt * 620, 0); if (engine.cut) { if (hot) { hot = null; tags(); $('dot').classList.remove('hit'); } SND.ear(cp.x, cp.y, cp.z, Math.atan2(cl.x - cp.x, cp.z - cl.z)); SND.tick(dt, engine.cast || [], '', () => 'stone'); return; }
    if (live) SND.ear(F.x, EY + F.y, F.z, F.yaw); else SND.ear(cp.x, cp.y, cp.z, Math.atan2(cl.x - cp.x, cp.z - cl.z)); SND.where(whereN()); SND.tick(dt, npcs.filter(n => n.a.group.visible), /^room/.test(F.room) ? 'hall' : F.room || 'hall', n => n.nav.y ? 'wood' : zoneOf(n) === 'yard' ? 'wet' : 'stone'); tickRooms(dt); npcs.forEach(n => n.update(dt, live ? eye : cp, npcs, live)); pl.blobs.forEach(([b, n]) => { b.position.set(n.pos.x, n.nav.y, n.pos.z); b.visible = npcs.includes(n) && n.a.group.visible; }); pl.stools.forEach((s, i) => { const b = pl.seats[i]?.by; s.visible = !(b && (b.mode === 'at' || b.mode === 'arrive') && b.a.seated(b.a.move)); });
    if (live) {
      let f = 0, r = 0, t = 0; const k = c => keys.has(c); if (k('KeyW') || k('ArrowUp')) f++; if (k('KeyS') || k('ArrowDown')) f--; if (k('KeyD')) r++; if (k('KeyA')) r--; if (k('ArrowRight')) t++; if (k('ArrowLeft')) t--; F.yaw += t * dt * 1.9; const s = Math.sin(F.yaw), c = Math.cos(F.yaw); let wx = s * f + c * r, wz = -c * f + s * r, L = Math.hypot(wx, wz);
      if (L) { F.path = null; goal = null; const v = k('ShiftLeft') || k('ShiftRight') ? 2.7 : 1.75; wx *= v / L; wz *= v / L; }
      else if (F.path) { const q = F.path[0], dx = q.x - F.x, dz = q.z - F.z, d = Math.hypot(dx, dz); if (goal?.a && far(goal) < 1.7) { const g = goal; goal = null; F.path = null; talk(g); return; } if (d < .12) { F.path.shift(); if (!F.path.length) { F.path = null; if (goal) { const g = goal; goal = null; if (far(g) < 2.6) { fire(g); return; } if (F.tries++ < 6) chase(g); } } } else { const v = F.lv === 'st' ? 1.5 : 2; wx = dx / d * v; wz = dz / d * v; F.yaw += wrap(Math.atan2(dx, -dz) - F.yaw) * (1 - Math.exp(-dt * 3)); } }
      if (L || F.path || dr) F.turn = null; else if (F.turn != null) { const a = wrap(F.turn - F.yaw); F.yaw += a * (1 - Math.exp(-dt * 4)); if (Math.abs(a) < .02) F.turn = null; }   // 開門時轉向房門
      const e = 1 - Math.exp(-dt * 10); F.vx += (wx - F.vx) * e; F.vz += (wz - F.vz) * e; const p = move({ x: F.x + F.vx * dt, z: F.z + F.vz * dt }), m = Math.hypot(p.x - F.x, p.z - F.z); if (F.path && m < .25 * dt) { const dd = pl.doors.find(d => d.open < .55 && d.dist < 1.2 && !d.map); if (dd) { openDoor(dd); F.stuck = 0; } F.stuck = (F.stuck || 0) + dt; if (F.stuck > .7 && !dd) { const g = goal; F.path = null; goal = null; F.stuck = 0; if (g && F.tries++ < 6) { if (far(g) < 2.6) { fire(g); return; } chase(g); } } } else F.stuck = 0; if (L && m < .3 * dt) { const d = pl.doors.find(d => !d.room && !d.tgt && !(night && d.id === 'market') && d.dist < (d.id === 'market' ? 1.15 : .95) && (F.vx * (d.x - F.x) + F.vz * (d.z - F.z)) > 0); if (d) openDoor(d); } F.x = p.x; F.z = p.z; const y = F.lv === 'up' ? UPY : F.lv === 'st' ? Math.max(0, Math.min(UPY, (F.x + 1.187) * .756)) : st.hall.floorAt(F.x, F.z); F.y += (y - F.y) * (1 - Math.exp(-dt * 14)); moved += m; F.bob += m * 5.2; { const k = Math.floor(F.bob / Math.PI); if (k !== F.stp) { F.stp = k; SND.step(F.lv === 'dn' ? undefined : 'wood', keys.has('ShiftLeft') || keys.has('ShiftRight') ? .28 : .19); } } if (moved > 5) closeTip('walk'); snap(); C.p.y += Math.sin(F.bob) * .012; cp.y = C.p.y;
    }
    night?.tick(dt); tags();
  }
  // ---- 滑鼠 ----
  const cv = $('c'), ray = new THREE.Raycaster(), M2 = new THREE.Vector2(); let dr = null, ptr = null;
  const onUp = (x, z) => x > 5.5 ? st.hall.zoneAt(x, z, UPY) !== 'hall' : z > -15 && z < 0 && x > -5.5 && (Math.abs(x) > 3.5 || z < -12);
  // 從 o 往 d 走 t 這麼遠，中間有沒有被二樓地板、牆擋住。隔一道開著的門看得到
  const hidden = (o, d, t) => {
    const ey = o.y + d.y * t, a = st.hall.zoneAt(o.x, o.z, o.y), b = st.hall.zoneAt(o.x + d.x * t, o.z + d.z * t, ey), hallish = z => z === 'hall' || /^room/.test(z); if (hallish(a) && hallish(b) && Math.abs(d.y) > 1e-4) { const k = (UPY - o.y) / d.y; if (k > 0 && k < t - .02 && onUp(o.x + d.x * k, o.z + d.z * k)) return true; }
    if (a === b) return false; const D1 = pl.doors.find(q => q.a === a && q.b === b || q.a === b && q.b === a); if (!D1 || D1.open < .5) return true; const X = D1.ax === 'x', k = X ? (D1.x - o.x) / d.x : (D1.z - o.z) / d.z, y = o.y + d.y * k - D1.y, w = X ? o.z + d.z * k - D1.z : o.x + d.x * k - D1.x; return !(k > 0 && k < t && y > 0 && y < D1.h && Math.abs(w) < D1.hw);
  }, sv = new THREE.Vector3(), seen = p => { sv.copy(p).sub(eye); const L = sv.length(); return !hidden(eye, sv.divideScalar(L || 1), L); }, headOf = n => hq.set(n.pos.x, n.pos.y + 1.1, n.pos.z), hq = new THREE.Vector3();
  // 滑鼠指著什麼：n 人或東西、f 地面（lv 樓層）
  const aim = (x, y) => {
    M2.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(M2, cam); const o = ray.ray.origin, d = ray.ray.direction, q = d.x * d.x + d.z * d.z; let best = null, bt = 99, f = null;
    for (const n of npcs) { const t = ((n.pos.x - o.x) * d.x + (n.pos.z - o.z) * d.z) / q; if (t < .2 || t > bt || hidden(o, d, t)) continue; const dx = o.x + d.x * t - n.pos.x, dz = o.z + d.z * t - n.pos.z, y = o.y + d.y * t - n.nav.y; if (dx * dx + dz * dz < .11 && y > -.05 && y < 1.65) { best = n; bt = t; } }
    if (!best) for (const s of spots()) { const v = hv.copy(s.pos).sub(o), t = v.dot(d); if (t < .2 || t > bt || v.lengthSq() - t * t > s.r * s.r || hidden(o, d, s.door ? Math.max(.1, t - .3) : t)) continue; if (s.g || s.lv === F.lv) { best = s; bt = t; } }
    const hit = Y => { const t = (Y - o.y) / d.y; return t > 0 && d.y ? { x: o.x + d.x * t, z: o.z + d.z * t, t } : null; }; if (/^(hall|room.)$/.test(F.room || 'hall')) { const k = hit(UPY); if (k && d.y < 0 && onUp(k.x, k.z) && !hidden(o, d, k.t - .05)) f = { ...k, lv: 'up' }; else if (k && d.y < 0 && onUp(k.x, k.z)) return { n: best, t: bt, f: null }; } if (!f && d.y < -.02 && true) { const k = hit(F.lv === 'dn' ? F.y : 0); if (k && !hidden(o, d, k.t)) f = { ...k, lv: 'dn' }; } return { n: best, t: bt, f };
  };
  // 滑鼠直接轉視角：能鎖住游標就鎖；鎖不住（例如嵌在別的網頁裡）就看移動量，貼到邊上會繼續轉。按住 Alt 浮出游標
  const mouse = { look: false, alt: false, x: 0, y: 0, edge: 0, sens: +(X.store('louke3d_sens') || 1) }, LOOK = !TOUCH;
  const setLook = v => { v = v && LOOK; if (mouse.look === v) return; mouse.look = v; document.body.classList.toggle('look', v); mouse.edge = 0; if (v) { ptr = null; dr = null; try { cv.requestPointerLock?.()?.catch?.(() => { }); } catch { } } else if (document.pointerLockElement) document.exitPointerLock(); };
  const wantLook = () => setLook(live && on && !engine.cut && !mouse.alt && !$('panel').classList.contains('on'));
  const turn = (dx, dy) => { F.turn = null; F.yaw += dx * .0024 * mouse.sens; F.pitch = Math.max(-1.25, Math.min(1.1, F.pitch - dy * .0021 * mouse.sens)); };
  addEventListener('mousemove', e => { const lk = !!document.pointerLockElement; if (mouse.look && live) { let dx = e.movementX, dy = e.movementY; if (Math.abs(dx) > 260 || Math.abs(dy) > 260) dx = dy = 0; turn(dx, dy); if (!lk) { const w = innerWidth, k = 26; mouse.edge = e.clientX < k ? -1 : e.clientX > w - k ? 1 : 0; } else mouse.edge = 0; } }); document.addEventListener('mouseleave', () => { mouse.edge = 0; });
  addEventListener('keydown', e => { if (e.key === 'Alt') { e.preventDefault(); if (!mouse.alt) { mouse.alt = true; keys.clear(); wantLook(); } } }); addEventListener('keyup', e => { if (e.key === 'Alt') { e.preventDefault(); mouse.alt = false; ptr = null; wantLook(); } }); addEventListener('blur', () => { mouse.alt = false; mouse.edge = 0; });
  cv.addEventListener('pointerdown', e => { if (!live) return; if (mouse.look) { if (e.button === 0) { if (!document.pointerLockElement) try { cv.requestPointerLock?.()?.catch?.(() => { }); } catch { } if (hot) approach(hot); } return; } dr = { x: e.clientX, y: e.clientY, yaw: F.yaw, pitch: F.pitch, m: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { } });
  cv.addEventListener('pointermove', e => { if (!live || mouse.look) return; ptr = { x: e.clientX, y: e.clientY }; if (dr) { const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.m = Math.max(dr.m, Math.hypot(dx, dy)); if (dr.m > 5) { F.yaw = dr.yaw + dx * .0042; F.pitch = Math.max(-1.1, Math.min(.8, dr.pitch - dy * .0034)); } } });
  cv.addEventListener('pointerup', e => { const d = dr; dr = null; if (!live || !d || d.m > 5) return; const h = aim(e.clientX, e.clientY); if (h.n) approach(h.n); else if (h.f) { const p = pl.navs[h.f.lv === 'up' ? 1 : 0].push({ x: h.f.x, z: h.f.z }, .26); F.path = pathTo(p, h.f.lv) || null; if (F.path && !F.path.length) F.path = null; goal = null; } });
  addEventListener('keydown', e => { if (!on || $('panel').classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return; if (live) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); if (e.code === 'KeyE' && hot) approach(hot); if (e.code === 'KeyQ' && door1) eaves(door1); if (e.code === 'KeyB' && !e.repeat) $('b-notice').click(); if (e.code === 'KeyN' && !e.repeat) $('b-dusk').click(); if (e.code === 'KeyM' && !e.repeat && !$('b-map').hidden) openMap(); } else if (/^Digit[1-9]$/.test(e.code)) [...$('acts').querySelectorAll('button')].filter(b => !b.disabled)[+e.code[5] - 1]?.click(); });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  const fire = g => g.a ? talk(g) : live && !busy && g.act();
  function chase(n) { goal = n; F.path = pathTo(n.at || (n.st.k === 'counter' && n.mode === 'at' ? { x: 2.7, z: n.pos.z } : n.pos), lvOf(n)) || null; if (!F.path?.length) F.path = null; }   // 對方會走動，走到了人不在就重新找路
  function approach(n) { if (far(n) < (n.a ? 2.4 : n.g ? 1.5 : n.door ? 1.9 : 1.35)) return fire(n); F.tries = 0; chase(n); if (!F.path) { goal = null; if (far(n) < 3 || n.a) fire(n); } }
  // ---- 頭上的名字 ----
  const hv = new THREE.Vector3(), put = (el, n, t, dy) => { if (n.a) n.a.headAt(hv); else hv.copy(n.pos); hv.y += dy; hv.project(cam); if (hv.z > 1 || Math.abs(hv.x) > 1.1) { el.classList.remove('on'); return; } el.style.transform = `translate(-50%,-100%) translate(${(hv.x + 1) / 2 * innerWidth}px,${(1 - hv.y) / 2 * innerHeight}px)`; if (el.textContent !== t) el.textContent = t; el.classList.add('on'); };
  function tags() {
    if (!live) { quest.marks(null); $('b-ear').hidden = true; $('tag').classList.remove('on'); $('tag2').classList.remove('on'); hot = null; return; }
    let h = mouse.look ? aim(innerWidth / 2, innerHeight / 2).n : ptr && !dr ? aim(ptr.x, ptr.y).n : null; if (!h) { let b = .62; for (const n of npcs) { const dx = n.pos.x - F.x, dz = n.pos.z - F.z, d = far(n), a = Math.abs(wrap(Math.atan2(dx, -dz) - F.yaw)); if (d < 2.6 && a < b && seen(headOf(n))) { b = a; h = n; } } if (!h) { b = .5; for (const s of spots()) if (far(s) < (s.g ? 1.7 : 2.1)) { const a = hv.copy(s.pos).sub(eye).angleTo(D); if (a < b && (s.door || seen(s.pos))) { b = a; h = s; } } } } hot = h; cv.style.cursor = mouse.look ? 'none' : h ? 'pointer' : ''; $('dot').classList.toggle('hit', !!h);
    if (h) put($('tag'), h, `${h.a ? nm(h.p) : h.n}　${far(h) < (h.a ? 2.6 : 2.1) ? `${TOUCH ? '點一下' : mouse.look ? '點一下或按 E ' : '點一下'}${h.a ? night ? night.verb(h) : '說話' : h.v}` : '點一下走過去'}`, h.a ? .26 : h.g ? .2 : .3); else $('tag').classList.remove('on');
    if (F.lv === 'up' && !night) tip('up'); const s = scene && F.room === 'hall' && F.lv === 'dn' && npcs.find(n => n.id === scene.who[0]); quest.marks(seen, headOf, put); if (s && s !== h && Math.hypot(s.pos.x - F.x, s.pos.z - F.z) < 8) put($('tag2'), s, '似乎在談什麼……', .3); else $('tag2').classList.remove('on');
    const ear = !night && F.room === 'hall' && F.lv === 'up' && pl.doors.find(d => d.room && !d.tgt && d.dist < 1.7); door1 = ear ? zn(ear.b) : null; $('b-ear').hidden = !door1;
  }

  // ---- 說話 ----
  const hp = new THREE.Vector3();
  function look(n, side = 0, d = 1.28, low = .2) { // 鏡頭移到對方面前
    n.a.headAt(hp); const seat = n.a.seated(n.a.move); let a = Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z); if (seat) a = n.yaw + Math.max(-.5, Math.min(.5, wrap(a - n.yaw)));
    // 別人擋在鏡頭前就換個角度
    const block = b => npcs.some(m => { if (m === n || lvOf(m) !== lvOf(n)) return false; const dx = m.pos.x - n.pos.x, dz = m.pos.z - n.pos.z, k = dx * Math.sin(b) + dz * Math.cos(b); return k > .15 && k < d + .35 && Math.abs(dx * Math.cos(b) - dz * Math.sin(b)) < .42; }); a += (seat ? [0, .35, -.35, .7, -.7] : [0, .5, -.5, 1, -1, 1.6, -1.6]).find(o => !block(a + o)) ?? 0; if (seat) { hp.y = Math.max(.8 + n.nav.y, hp.y); } let x = hp.x + Math.sin(a) * d, z = hp.z + Math.cos(a) * d; if (n.nav.box) { const B = n.nav.box || n.nav.bound; x = Math.max(B[0] + .1, Math.min(B[1] - .1, x)); z = Math.max(B[2] + .1, Math.min(B[3] - .1, z)); } view([x, hp.y + .06, z], [hp.x, hp.y - low, hp.z], 38, { k: 3.2, par: .5, sway: .5 }); return { x, z };
  }
  async function talk(n) {
    if (!live || busy) return; if (night) return night.talk(n); live = false; busy = true; keys.clear(); F.path = null; cv.style.cursor = ''; n.stop(); closeTip('walk'); tip('talk'); if (scene?.who.includes(n.id)) for (const id of scene.who) { const o = npcs.find(m => m.id === id); if (o && o !== n) o.stop(); }
    const back = Math.abs(wrap(Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z) - n.yaw)) > 1.5; if (back && n.a.seated(n.a.move)) { await X.fade(.92, .16); const q = look(n); C.p.set(q.x, C.p.y, q.z); cp.copy(C.p); cl.copy(C.l); await sleep(60); X.fade(0, .3); } else look(n); let leave = false, first = true; const p = n.p;
    while (!leave && npcs.includes(n) && G.ap > 0) { npcs.forEach(m => m.watch = null); look(n); const c = await (p.st === 'locked' ? lockMenu(n) : menu(n, first)); first = false; if (!c) break; leave = await c(); }
    X.hideDialog(); npcs.forEach(m => m.talk && m.resume()); await afterTalk(n); if (on && live) tip('places');
  }
  async function afterTalk(n) { // 回到走動：站在剛才鏡頭的位置，免得畫面跳一下
    if (n.a) { F.lv = lvOf(n); F.y = n.nav.y; } const q = nav().push(n.a ? { x: C.p.x, z: C.p.z } : { x: F.x, z: F.z }, .25, circles()); F.x = q.x; F.z = q.z; const tx = n.pos.x - F.x, tz = n.pos.z - F.z; F.yaw = Math.atan2(tx, -tz); F.pitch = n.g ? -.35 : -.08; F.vx = F.vz = 0;
    if (!night && G.over) { busy = false; return close(); } if (!night && G.ap <= 0) { busy = false; return finish(); } if (!night && G.ap <= rule(G).ap / 2 && !G.half) { await noon(); busy = false; live = true; return; } C.p.set(F.x, EY + F.y, F.z); C.l.copy(C.p).add(dirv(D)); C.f = 56; await sleep(380); busy = false; if (on) live = true;
  }
  const spend = (n = 1) => { G.ap = Math.max(0, G.ap - n); hud(); };
  const ask1 = (who, t, l) => new Promise(r => { acts(l.map(o => ({ ...o, f: () => { acts([]); r(o.v); } }))); say(who, t); });
  function menu(n, first) {
    const p = n.p, staff = S.people[p.id].kind === 'staff', full = (G.got[p.id] || 0) >= DAY.cap, used = G.freeChat.includes(p.id), sc = scene?.who.includes(p.id) && scene, tb = !sc && n.st.k === 'seat' && npcs.find(m => m !== n && m.nav === n.nav && m.mode === 'at' && m.st.k === 'seat' && m.st.t === n.st.t);
    return ask1(`${nm(p)}　${hearts(p.aff)}`, first ? zn(zoneOf(n))?.region && engine.errand.greet(p, zoneOf(n)) || `你走到${nm(p)}身邊。` : `${nm(p)}看著你。`, [...quest.options(n), ...engine.truth.options(n), ...engine.errand.options(n),
      { t: full ? used ? S.chatCap.done : S.chatCap.free : '閒聊', off: full && used, v: () => chat(n, full) }, { t: '問起他人', v: () => askAbout(n) }, { t: `奉茶（${DAY.tea} 文）`, off: G.coins < DAY.tea, v: () => tea(n) }, { t: '觀察', v: () => observe(n) },
      ...(sc ? [{ t: '旁聽他們在談什麼', v: () => overhear(n, sc) }] : tb ? [{ t: `旁聽${nm(p)}和${nm(tb.p)}`, v: () => overhear2(n, tb) }] : []), { t: '跟蹤（2 行動）', off: G.ap < 2, v: () => follow(n) }, ...(p.id === 'qin' ? [{ t: '請秦嬸代買', v: () => shop() }] : []), ...engine.story.options(n), ...(staff ? [] : [{ t: '處置……', v: () => dispose(n) }]), { t: '離開', e: 1, v: null }]);
  }
  async function chat(n, free) {
    const p = n.p, d = S.people[p.id]; if (free) G.freeChat.push(p.id); else spend(); acts([]); let t = p.fake ? pick([...(d.fakeChat || []), ...S.fakeChat]) : p.chat < d.chat.length ? d.chat[p.chat++] : pick(d.chat);
    const sp = !p.fake && Object.entries(d.chatIf || {}).find(([w]) => G.ppl[w]?.st === 'in' && !p.said.includes(w)); if (sp) { t = sp[1]; p.said.push(sp[0]); } if (!free) daily(p, 1); const tc = engine.truth.chat(p); await speak(p, tc ? tc.t : t); tc?.done();
  }
  async function askAbout(n) {
    const p = n.p, l = here(G).filter(o => o !== p && S.people[o.id].kind === 'guest'); if (!l.length) { await say('', '樓裡沒有別的客人可以問。', true); return; } const o = await ask1('', `要向${nm(p)}打聽誰？`, [...l.map(o => ({ t: nm(o), v: o })), { t: '算了', e: 1, v: null }]); if (!o) return; spend(); let t; const d = S.people[p.id], ev = !p.fake && p.id !== 'ye' && p.id !== 'yagu' && engine.story.evid(o, 'ask', p); if (ev) return void await speak(p, ev);
    if (p.id === 'ye') { const k = p.id + G.day + o.id; G.ye ||= {}; if (G.ye[k] === undefined) G.ye[k] = p.fake ? Math.random() < .3 : Math.random() < S.heart.accuracy; t = o.fake === G.ye[k] ? S.heart.none : S.heart.some; if (t === S.heart.none) note(o, '葉姑娘說，聽不到心跳'); }
    else if (p.fake) t = pick(S.askFake); else if (o.fake && Math.random() < .6) { t = pick(p.id === 'yagu' ? S.askAboutFake.filter(x => !/說話/.test(x)) : S.askAboutFake); note(o, `${nm(p)}說：${fill(t, p, o)}`); } else t = d.opinions?.[o.id] || pick(p.id === 'yagu' ? S.mute.opinions : S.opinionsDefault);
    await speak(p, fill(t, p, o));
  }
  async function tea(n) {
    const p = n.p, d = S.people[p.id], drink = !p.fake || Math.random() < .25; spend(); G.coins -= DAY.tea; hud(); acts([]); SND.one('tea'); await say('', p.id === 'yagu' ? drink ? S.mute.tea : S.mute.teaFake : fill(pick(drink ? S.teaReal : S.teaFake), p), true); if (!drink) note(p, '你端的茶，一口也沒有喝'); daily(p, 2);
    if (p.fake ? p.aff >= 3 && !p.secret && S.fakeSecrets[p.id] : p.aff >= 3 && !p.secret && d.secret) { p.secret = true; if (p.fake) note(p, '說的秘密，跟之前的說法對不上'); await speak(p, p.fake ? S.fakeSecrets[p.id] : d.secret); }
  }
  async function observe(n) { // 退開幾步，看看全身
    const p = n.p; spend(); acts([]); X.hideDialog(); n.a.headAt(hp); let a = Math.atan2(cp.x - n.pos.x, cp.z - n.pos.z); const s = n.a.seated(n.a.move), y0 = n.nav.y, q = n.nav.push({ x: n.pos.x + Math.sin(a + .45) * 2.5, z: n.pos.z + Math.cos(a + .45) * 2.5 }, .25); if (!s) n.a.play('idle', .4); view([q.x, y0 + 1.95, q.z], [n.pos.x, y0 + .62, n.pos.z], 40, { k: 1.5, par: 1.4, sway: .4 }); await sleep(2600); const ev = engine.story.evid(p, 'observe'); if (ev) return void await say('', ev, true);
    const own = S.people[p.id].dayTells || [], fresh = p.night === G.day, pool = [...TELLS, ...own].filter(t => !(p.id === 'yagu' && /說話/.test(t)) && !(fresh && /飯菜|吃飯|鹹菜/.test(t))), hit = p.fake && Math.random() < .7, mine = p.dtell === 'stare' ? STARE : null, t = fill(hit ? mine && !p.notes.some(x => x.includes(fill(mine, p))) && Math.random() < .6 ? mine : pick(pool) : pick(S.dayNormal.filter(x => p.id !== 'yagu' || !/搭了幾句/.test(x))), p);
    if (hit) note(p, '你親眼看見：' + t); await say('', t, true);
  }
  const face2 = (...ids) => { if (door1 && busy && F.lv === 'up' && !inRoom()) return; const [a, b] = ids.map(id => npcs.find(n => n.id === id)); if (!a || !b) return; for (const [x, y] of [[a, b], [b, a]]) { if (!x.talk) x.stop(); x.watch = y.a.headAt(new THREE.Vector3()); } };   // 旁聽時兩個人看著對方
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
    const p = n.p; spend(2); acts([]); X.hideDialog(); await X.fade(1, .5); const ev = engine.story.evid(p, 'follow'), odd = !ev && p.fake && Math.random() < .7, own = [S.people[p.id].follow, ...(S.followMore[p.id] || [])].filter(Boolean), t = ev || fill(odd ? pick(S.followFake) : own.length ? pick(own) : pick(S.dayNormal), p); if (odd) note(p, '跟蹤時看見：' + t.replace(/\n/g, '')); await say('跟蹤', t, true); X.hideDialog(); await X.fade(0, .6);
  }
  async function shop() {
    for (;;) { const l = ['lock', 'talisman', 'peach', 'salt', 'oil'].map(k => ({ k: { salt: 'buySalt', oil: 'buyOil' }[k] || k, n: S.items[k].name, c: Math.ceil(S.items[k].price * DAY.mark), d: { salt: '今夜多一份鹽茶。', oil: '今夜多照一次臉。' }[k] || S.items[k].desc })), k = await ask1('秦嬸', `「要買什麼，我順路帶回來。」\n${l.map(o => `${o.n}：${o.d}`).join('\n')}`, [...l.map(o => ({ t: `${o.n}（${o.c} 文，有 ${G[o.k] || 0}）`, off: G.coins < o.c, v: o })), { t: '不用了', e: 1, v: null }]); if (!k) return; SND.one('coin'); G.coins -= k.c; G[k.k] = (G[k.k] || 0) + 1; hud(); }
  }
  // ---- 門、行李、碗 ----
  const begin = () => { live = false; busy = true; keys.clear(); F.path = null; goal = null; F.vx = F.vz = 0; cv.style.cursor = ''; }, end1 = g => { X.hideDialog(); if (pl.sc.peek) pl.sc.peek.intensity = 0; return afterTalk(g); };
  if (TOUCH) $('b-ear').textContent = '貼門偷聽'; $('b-ear').onclick = () => { if (door1) eaves(door1); };
  async function eaves(d) { // 站在門口偷聽。房裡沒人就不花行動
    if (!live || busy) return; begin(); const dz = pl.doors.find(q => q.id === d.id).z, g = { pos: V3(5.4, UPY + 1.2, dz), n: '' }; view([4.72, UPY + 1.42, dz + .75], [5.5, UPY + 1.30, dz - .05], 48, { k: 2.4, par: .3, sway: .3 }); const l = here(G).filter(p => p.loc === d.id); await say('偷聽', `你把耳朵貼在${d.n}的門上。`, true); if (!l.length) { await say('偷聽', '裡頭一點聲音也沒有。\n房裡沒有人。', true); return end1(g); }
    const sc = S.scenes.find(s => !G.done.includes(s.id) && s.night <= G.day + 1 && (!s.need || G.done.includes(s.need)) && s.who.every(id => l.some(p => p.id === id))); if (sc) { await overhear(null, sc); return end1(g); }
    spend(); const f = l.find(p => p.fake), w = f && Math.random() < .7 ? f : pick(l), t = fill(w === f ? pick(S.eavesFake) : w.id === 'yagu' ? S.mute.eaves : pick(S.eavesReal), w); if (w === f) note(w, '偷聽：' + t); await say('偷聽', t, true); return end1(g);
  }
  async function search(b) { // 翻行李：本人在場不能翻；同一天再翻一次還是同樣的東西
    begin(); const p = b.p, B = b.room?.box || nav().bound, dx = b.at.x - b.pos.x, dz = b.at.z - b.pos.z, L = Math.hypot(dx, dz) || 1, pk = pl.sc.peek; pk.position.set(b.pos.x + dx / L * .5, b.pos.y + .75, b.pos.z + dz / L * .5); pk.intensity = 1.6; view([Math.max(B[0], Math.min(B[1], b.pos.x + dx / L * .85)), b.pos.y + .75, Math.max(B[2], Math.min(B[3], b.pos.z + dz / L * .85))], [b.pos.x, b.pos.y, b.pos.z], 42, { k: 3, par: .4, sway: .4 });
    if (npcs.some(n => n.p === p && zoneOf(n) === b.room.id)) { await say('', `${nm(p)}就在旁邊，不好伸手。`, true); return end1(b); } const old = p.bag?.d === G.day && p.bag;
    if (!old && !await ask1('', `這是${nm(p)}的行李。要翻開來看嗎？`, [{ t: '翻看（1 行動）', v: 1 }, { t: '算了', e: 1, v: 0 }])) return end1(b); acts([]);
    SND.one('cloth'); if (!old) { spend(); const ev = engine.story.evid(p, 'search'), odd = !ev && p.fake && Math.random() < .7; p.bag = { d: G.day, t: ev || (odd ? fill(pick(S.searchFake), p) : S.people[p.id].belongings) }; if (odd) note(p, '搜房找到：' + p.bag.t); } await say('搜房', p.bag.t, true); return end1(b);
  }
  // 收回來的碗：剩幾碗，樓裡就有幾個不吃飯的
  function countBowls() { const k = G.left, T = S.bowls, num = rule(G).vague ? k > 2 ? '好幾' : '幾' : T.num[Math.min(k, 10)]; G.bk = G.day + '/' + G.half; G.cnt = { d: G.day, h: G.half, k, t: num }; return (G.bowlsSeen ? T.bowls : T.bowlsFirst).split('「')[1].replace('{k}', num).replace(/」$/, ''); }
  async function bowls() {
    begin(); const g = pl.fixed.find(s => s.id === 'bowls'), k = G.left, q = npcs.find(n => n.id === 'qin' && zoneOf(n) === 'kitchen'); view([g.at.x + .1, 1.62, g.at.z], [g.pos.x - .1, .78, g.pos.z - .1], 46, { k: 2.6, par: .5, sway: .4 });
    if (!k) await say('', '桌上的碗都空了，疊得整整齊齊。\n這頓飯，大家都吃完了。', true); else { const t = countBowls(); if (q) { await say('秦嬸', `「${t}」`, true); G.bowlsSeen = true; } else await say('', `桌上擺著${G.cnt.t}碗飯，筷子還插得好好的，碰都沒人碰。`, true); } return end1(g);
  }
  const clue = t => { (G.clues ||= []).push({ d: G.day, t }); };
  async function feet() { // 井邊的濕腳印：順著走，看停在哪間房門口。七成是真的
    begin(); const g = pl.feet, yw = zn('yard').w, va = yw(.35, .9), vb = yw(1.2, 3.4), f0 = G.foot?.d === G.day && G.foot; view([va.x, 1.7, va.z], [vb.x, .1, vb.z], 50, { k: 2, par: .6, sway: .5 }); if (!f0 && !await ask1('', '井沿上濕淋淋的，一排光腳的腳印，一路往屋裡去。', [{ t: '順著腳印走（1 行動）', v: 1 }, { t: '算了', e: 1, v: 0 }])) return end1(g); acts([]);
    if (!f0) { spend(); const F0 = fakesIn(G).filter(p => p.night && p.night <= G.day), ro = ['room1', 'room2', 'room3', 'kitchen'], to = F0.length && Math.random() < .7 ? roomOf(pick(F0).id) : F0.length || Math.random() < .4 ? pick(ro) : ''; const t = to ? `腳印進了樓，一路滴著水，停在${PN[to]}門口。\n門裡門外，只有進去的，沒有出來的。` : '你跟了一圈，腳印又繞回井邊。\n比一比大小，是秦嬸早上來打水踩的。'; G.foot = { d: G.day, t }; clue(to ? `後院的濕腳印，停在${PN[to]}門口` : '後院的濕腳印是秦嬸的'); } await say('', G.foot.t, true); zn('yard').src.feet.visible = false; return end1(g);
  }
  function lockMenu(n) { // 柴房裡的人
    const p = n.p, real = [{ t: '聽他辯解', v: async () => { acts([]); const r = S.rebut[p.id]; await speak(p, r ? pick(r[p.fake ? 'fake' : 'real']) : pick(S.people[p.id].chat)); } }, { t: '觀察', v: () => observe(n) }, { t: `貼硃砂符（${G.talisman}）`, off: !G.talisman, v: () => talisman(n) }, { t: '放出來', v: () => release(n) }], known = [{ t: '跟牠說話', v: async () => { acts([]); await say(`${nm(p)}（畫皮）`, pick([...S.knownReact.lockTaunt, S.knownTaunt[p.id]].filter(Boolean)), true); } }, { t: p.told ? '樓裡還有誰？（問過了）' : '問牠樓裡還有誰', off: p.told, v: () => confess(n) }];
    return ask1(p.known ? `${nm(p)}（畫皮）` : `${nm(p)}　${hearts(p.aff)}`, p.known ? `${nm(p)}隔著鐵鍊看著你，一動也不動。\n明天一早，縣衙就會來領。` : `${nm(p)}被鎖在柴房裡，聽著外頭的動靜。`, [...(p.known ? known : real), { t: '離開', e: 1, v: null }]);
  }
  async function confess(n) { // 問已經現形的畫皮：七成說實話
    const p = n.p; spend(); acts([]); p.told = true; const o = fakesIn(G), ok = Math.random() < .7, ro = ['room1', 'room2', 'room3', 'kitchen'], to = o.length ? ok ? roomOf(pick(o).id) : Math.random() < .5 ? pick(ro) : '' : ok ? '' : pick(ro), w = `${nm(p)}（畫皮）`; SFX.sting();
    await say(w, to ? `「還有一張皮，睡在${PN[to]}。」\n牠說完就笑了。「掌櫃的，我說的話，你敢信嗎？」` : '「只剩我一個了。」\n牠歪著頭看你。「……你要是真的信，今晚就睡熟一點。」', true); clue(`柴房裡的畫皮說：${to ? `還有一張皮，睡在${PN[to]}` : '只剩牠一個'}`);
  }
  async function release(n) { const p = n.p; spend(); acts([]); SND.one('lock', null, 0, 0, .6); await X.fade(1, .5); n.a.group.removeFromParent(); X.drop(n.a); await gone(n, 'in'); p.loc = 'yard'; aff(p, -2); hud(); props(zn('woodshed')); props(zn('yard')); await say('', fill(S.dispose.releaseText, p), true); X.hideDialog(); await X.fade(0, .6); return true; }
  // ---- 處置 ----
  const gone = async (n, st) => { n.a.fk?.reset(); n.p.st = st; n.st.by = null; npcs.splice(npcs.indexOf(n), 1); for (const b of pl.blobs) if (b[1] === n) b[0].removeFromParent(); if (scene?.who.includes(n.id)) scene = null; };
  async function dispose(n) {
    const p = n.p, k = await ask1('', `要怎麼處置${nm(p)}？\n${p.notes.length ? '你手上的疑點：' + p.notes.at(-1).replace(/\n/g, '') : '你手上還沒有任何疑點。'}`, [{ t: `關進柴房（銅鎖 ${G.lock}）`, off: !G.lock, v: 'lock' }, { t: '趕出去', c: 'no', v: 'out' }, { t: `貼硃砂符（${G.talisman}）`, off: !G.talisman, v: 'tal' }, ...(G.peach ? [{ t: `桃木釘（${G.peach}）`, c: 'no', v: 'peach' }] : []), { t: '算了', e: 1, v: null }]); if (!k) return;
    if (k === 'tal') return talisman(n); if (k === 'peach') return stake(n);
    const r = S.rebut[p.id]?.[p.fake ? 'fake' : 'real']; if (r) await speak(p, pick(r)); if (!await ask1('', k === 'lock' ? `真的要把${nm(p)}關進柴房？` : `真的要把${nm(p)}趕出去？\n外頭的雨很大。`, [{ t: k === 'lock' ? '關起來' : '趕出去', c: 'no', v: 1 }, { t: '再想想', e: 1, v: 0 }])) return; return remove(n, k);
  }
  async function remove(n, k, known) {
    const p = n.p; if (!known) spend(); if (k === 'lock') G.lock--; if (known) await say(`${nm(p)}（畫皮）`, pick(S.knownReact[k === 'lock' ? 'lockTaunt' : 'expelTaunt']), true); SND.one(k === 'lock' ? 'lock' : 'gate', null, 0, 0, .6); await X.fade(1, .5); SFX.setDread(false); (known || n.a).group.removeFromParent(); X.drop(known || n.a); await gone(n, k === 'lock' ? 'locked' : 'expelled'); p.endDay = G.day; if (k !== 'lock') engine.story.leave(p, 'expelled'); p.loc = 'woodshed'; for (const b of pl.bags) if (b.p === p) dropBag(b); pl.bags = pl.bags.filter(b => b.p !== p); props(zn('yard'));
    await say('', fill(k === 'lock' ? S.dispose.lockText : p.id === 'ye' ? S.blind.expelText : S.dispose.expelText, p), true); if (known) { const w = npcs.find(m => !m.p.fake && m.nav === n.nav && m.id !== 'yagu'); if (w) await say(nm(w.p), pick(S.knownReact[k === 'lock' ? 'lockSee' : 'expelSee']).replace(/\{w\}/g, nm(w.p)), true); } X.hideDialog(); hud(); await X.fade(0, .6); return true;
  }
  async function stake(n) { // 桃木釘：釘死。釘對了縣衙給賞銀，釘錯了就是殺人
    const p = n.p; if (!p.known) { const r = S.rebut[p.id]?.[p.fake ? 'fake' : 'real']; if (r) await speak(p, pick(r)); if (!await ask1('', `真的要對${nm(p)}動手？\n釘下去，就沒有回頭路了。`, [{ t: '釘下去', c: 'no', v: 1 }, { t: '再想想', e: 1, v: 0 }])) return; spend(); } acts([]); X.hideDialog(); G.peach--; SFX.jolt(); await X.fade(1, .08); p.fake ? SFX.killFake() : SFX.killReal(); n.a.group.removeFromParent(); X.drop(n.a); await gone(n, 'dead'); p.endDay = G.day; for (const b of pl.bags) if (b.p === p) dropBag(b); pl.bags = pl.bags.filter(b => b.p !== p); await sleep(900);
    if (p.fake) { G.coins += 150; G.nails = (G.nails || 0) + 1; await say('', fill(S.dispose.killFake, p, null).replace('{b}', 150), true); await engine.story.unmask(p, true); } else { await say('', fill(S.dispose.killReal, p), true); for (const o of here(G)) if (o !== p) o.aff = clampA(o.aff - 1); G.wrong = (G.wrong || 0) + 1; if (G.wrong >= 2) { G.over = 'jailed'; await say('', '縣衙來人了。這一次，捕快什麼也沒有說，只拿出了一副木枷。', true); } else await say('', S.dispose.wrongKill1, true); } X.hideDialog(); hud(); await X.fade(0, .8); return true;
  }
  async function talisman(n) {
    const p = n.p; spend(); G.talisman--; hud(); acts([]); if (!p.fake) { aff(p, -2); await say('', fill(S.dispose.talismanReal, p), true); return; }
    p.known = true; SFX.setDread(true); let fk = null; try { fk = await n.a.fake(); } catch (e) { console.error(e); } const [t1, ...t2] = fill(S.dispose.talismanFake, p).split('。'), at = t => new Promise(r => { const g = () => { if (fk.time >= t || fk.time < 0) { tw.delete(g); r(); } }; tw.add(g); });
    if (fk) { // 符紙燒起來 → 眼睛先露餡 → 兩手扣住額頭 → 把臉皮撕下來，拎在手上
      npcs.forEach(m => { if (m !== n && m.nav === n.nav) { if (!m.talk) m.stop(); m.watch = n.a.headAt(new THREE.Vector3()); } }); if (n.a.seated(n.a.move)) { n.a.play('idle', .5); await sleep(500); } n.freeze = true; n.a.headAt(hp); look(n, 0, .98, .10); C.k = 2.6; SFX.sting(); const done = fk.peel(pl.sc.sc, true); say('', t1 + '。');
      await at(1.9); SFX.gasp?.(); await at(2.4); SFX.reveal(); X.jolt(.45); say('', t2.join('。')); look(n, 0, .92, .12); await at(3.75); X.jolt(1); SFX.jolt(); look(n, 0, 1.32, .30); C.k = 4; await done; n.freeze = false; await X.click();
    } else { SFX.reveal(); X.jolt(1); await say('', fill(S.dispose.talismanFake, p), true); }
    await say(`${nm(p)}（畫皮）`, S.knownTaunt[p.id] || pick(S.knownTaunt.passer), true); await engine.story.unmask(p, false);
    const k = await ask1('', `${nm(p)}看著你，嘴角一直掛著笑。\n現在，只剩下怎麼處置。`, p.st === 'locked' ? [{ t: '繼續鎖著，等縣衙來領', v: 'keep' }, { t: '趕出去', c: 'no', v: 'out' }] : [{ t: `關進柴房（銅鎖 ${G.lock}），等縣衙來領`, off: !G.lock, v: 'lock' }, { t: '趕出去', c: 'no', v: 'out' }, ...(G.peach ? [{ t: `桃木釘（${G.peach}）`, c: 'no', v: 'peach' }] : [])]); if (k === 'peach') return stake(n); if (k === 'keep') { n.a.fk?.reset(); n.a.fk?.set(1); return true; } return remove(n, k, n.a);
  }

  async function vanish(n, s) { const p = n.p; n.a.group.removeFromParent(); X.drop(n.a); await gone(n, s); p.endDay = G.day; for (const b of pl.bags) if (b.p === p) dropBag(b); pl.bags = pl.bags.filter(b => b.p !== p); }
  // ---- 時辰 ----
  const hud = () => { if (night) return night.hud(PN[whereN()]); $('b-dusk').textContent = TOUCH ? '入夜' : '入夜（N）'; $('h-info').textContent = `${S.dates[G.day]}　${G.half ? '午後' : '上午'}　${PN[whereN()]}${engine.story.cue()}`; $('h-items').textContent = `行動 ${'●'.repeat(G.ap)}${'○'.repeat(Math.max(0, rule(G).ap - G.ap))}　銅錢 ${G.coins} 文　銅鎖 ${G.lock}　硃砂符 ${G.talisman}${G.peach ? `　桃木釘 ${G.peach}` : ''}`; $('b-notice').textContent = TOUCH ? '住客簿' : '住客簿（B）'; $('b-dusk').hidden = false; $('b-map').hidden = !zn(zoneNow())?.region; $('b-map').textContent = TOUCH ? '地圖' : '地圖（M）'; };
  const home = () => { trip++; F.room = 'hall'; SND.place('hall', !!night, G?.half); pl = place(); npcs = pl.npcs; X.setCur(pl.sc); Object.assign(F, START); W.only('hall'); };
  async function noon() { live = false; const keep = zoneNow(), pos = { ...F }; SND.one('bell', null, 0, 0, .5); G.half = 1; X.hold(3); await X.fade(1, .6); wipe(); prepare(G); await loading; await stage(); const at = keep !== 'hall' && { ...pos }; home(); if (at) { Object.assign(F, at); F.path = null; await stageRoom(zn(keep)); F.room = keep; W.look(keep); W.snap(); if (keep !== 'market' && keep !== 'ferry') SND.place(/^room/.test(keep) ? 'hall' : keep, false, 1); else engine.errand.tick(); } snap(); hud(); await X.narrate(['午後，雨小了一陣，又大了起來。\n客人們四處走動，換了地方。']); await X.fade(0, .8); X.hold(1.5); }
  function book() {
    const l = Object.values(G.ppl).filter(p => (p.night || S.people[p.id].kind === 'staff') && p.st !== 'gone'), at = p => p.st === 'locked' ? '關在柴房' : p.st === 'refused' ? '被你擋在門外' : p.st === 'expelled' ? '被你趕走了' : p.st === 'dead' ? '死了' : p.st === 'left' ? '離開了' : p.st === 'taken' ? '被縣衙帶走了' : p.loc === 'hall' ? '在大堂' : `在${zn(p.loc)?.region ? PN[p.loc] : S.locs[p.loc] || '房裡'}`; const o = { in: 0, locked: 1, refused: 3, expelled: 2, taken: 2, dead: 2, left: 2 };
    return X.panel(`<h2>住客簿</h2><p class="lb">樓裡連你 ${here(G).length + 1} 人。你記下的疑點都在這裡。${G.cnt ? `<br>${S.dates[G.cnt.d]}${G.cnt.h ? '午飯' : '早飯'}，灶房剩了${G.cnt.t || S.bowls.num[Math.min(G.cnt.k, 10)]}碗沒人動過的飯。` : ''}${(G.clues || []).slice(-4).map(c => `<br>${S.dates[c.d]}，${c.t}。`).join('')}${engine.story.book()}${engine.truth.book()}</p>${engine.truth.html()}${quest.html()}<div class="res">${l.sort((a, b) => o[a.st] - o[b.st] || b.notes.length - a.notes.length).map(p => `<div class="${p.notes.length ? 'x' : 'k'}"><b>${esc(nm(p))}${P[p.id].pass ? `（${esc(P[p.id].fullName)}）` : ''}</b><span>${hearts(p.aff)}</span><em style="color:var(--dim)">${at(p)}</em>${p.notes.map(t => `<p>${esc(t).replace(/\n/g, '<br>')}</p>`).join('')}</div>`).join('')}</div><div class="row"><button data-x>闔上</button></div>`, 'wide');
  }
  async function finish() { live = false; SFX.setDread(false); SND.one('bell', null, 0, 0, .5); busy = true; X.hideDialog(); if (G.day !== 10) await say('', S.dusk[['qin', 'yagu', 'afu'].find(id => G.ppl[id]?.st === 'in') || 'self'], true); for (const t of quest.after()) await say('', t, true); return close(); }
  async function close() { live = false; SFX.setDread(false); X.hideDialog(); $('b-dusk').hidden = $('b-map').hidden = true; await X.fade(1, .9); trip++; on = false; busy = false; wipe(); st.hall.setDay(0); cv.style.cursor = ''; tags(); W.only('hall'); const e = end; end = null; e?.(); }
  $('b-map').onclick = () => openMap(); $('b-dusk').onclick = async () => { if (!live || busy) return; if (night) return night.leave(); live = false; keys.clear(); if (await ask1('', G.ap ? `今天還剩 ${G.ap} 次行動。要提早入夜嗎？` : '要入夜了嗎？', [{ t: '入夜', c: 'yes', v: 1 }, { t: '再待一會兒', e: 1, v: 0 }])) return finish(); X.hideDialog(); live = true; };

  // 夜裡巡樓借用同一套走動、開門、換場景；n 是 night.js 給的規則，結束時 stop
  async function nightRun(g, n, plan1) { G = g; plan = plan1; night = n; wipe(); pl = place(); npcs = pl.npcs; loading = Promise.resolve([]); st.hall.setDay(0); await stage(); home(); on = true; n.enter(); snap(); hud(); $('hud').classList.add('on'); }
  function nightStop() { trip++; on = live = busy = false; keys.clear(); wipe(); pl = place(); npcs = pl.npcs; night = null; W.only('hall'); $('b-dusk').hidden = $('b-map').hidden = true; $('hud').classList.remove('on'); st.hall.setDay(0); tags(); }
  const engine = { X, F, eye, C, EY, places, place, roomOf, lodgers, PN, nm, fill, pick, shuffle, aff, note, clue, ask1, begin, end1, look, remove, seat1, load, get G() { return G; }, get pl() { return pl; }, get npcs() { return npcs; }, get live() { return live; }, set live(v) { live = v; }, set busy(v) { busy = v; }, get navs() { return { dn: navDn, up: navUp }; }, whereN, inRoom, seen, V3, zn, zoneOf, get W() { return W; }, stageRoom,  blob: n => { const b = new THREE.Mesh(blobG, blobM); b.renderOrder = 1; pl.sc.sc.add(b); pl.blobs.push([b, n]); }, run: nightRun, stop: nightStop, home, cut: false, dates: S.dates, story: null, truth: null, errand: null, civic: null, dog: null, vanish, ready() { pl = place(); npcs = pl.npcs; X.setCur(pl.sc); W.only('hall'); W.snap(); }, cond: t => cond(G, t), hud, spend, lines, speak, say, here, isIn, clampA };
  engine.snd = SND; const quest = makeQuests(engine), map = makeMap(engine);
  tw.add(step);
  return {
    engine, quest, setG(g) { G = g; },
    prepare, book, go, travel, openMap, spots, openDoor, eaves, inRoom, get ear() { return door1; }, get place() { return pl ? (z => /^room/.test(z) ? 'hall' : z)(zoneNow()) : 'hall'; }, mouse, get on() { return on; }, get live() { return live; }, get npcs() { return npcs || []; }, F, talk, approach, get scene() { return scene; }, finish: () => finish(),
    // 開始新的一天（畫面已經全黑）；入夜時回傳
    async run(g) { G = g; X.hold(3); await loading; pl = place(); npcs = pl.npcs; await stage(); st.hall.dim = 1; st.hall.setDay(1); home(); on = true; snap(); hud(); $('hud').classList.add('on'); SFX.setUnease(Math.min(1, fakesIn(G).length / (here(G).length + 1) * 2)); await X.fade(0, 1); if (fakesIn(G).length * 2 >= here(G).length) { await say('', S.warnQuiet, true); X.hideDialog(); } moved = 0; await engine.story.morning(); snap(); hud(); tip('walk'); X.hold(1.5); live = true; return new Promise(r => end = r); },
    stop() { SFX.setDread(false); SND.stop(); if (night) night.abort(); trip++; on = live = busy = false; end = null; wipe(); keys.clear(); st.hall.setDay(0); if (W) W.only('hall'); setLook(false); places.hall?.stools.forEach(s => s.visible = true); $('b-dusk').hidden = true; tags(); }
  };
}
