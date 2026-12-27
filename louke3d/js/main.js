import * as THREE from 'three';
import D from './data.js';
import { loadFigure, loadHands } from './figure.js';
import { loadActor, ACTORS } from './actor.js';
import { Post } from './post.js';
import * as W from './world.js';

const $ = i => document.getElementById(i), SFX = window.SFX, P = D.people, sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = a => a[Math.random() * a.length | 0], shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

// ---------- 畫質 ----------
const Q = { low: { n: '低', px: .7, ms: 0, shadow: 1024, refl: 384, rain: 1500, lights: 3 }, mid: { n: '中', px: 1, ms: 2, shadow: 2048, refl: 768, rain: 2800, lights: 4 }, high: { n: '高', px: 1.5, ms: 4, shadow: 2048, refl: 1024, rain: 4200, lights: 5 }, ultra: { n: '極高', px: 2, ms: 4, shadow: 4096, refl: 2048, rain: 6500, lights: 5 } };
let qk = store('louke3d_q'); if (!Q[qk]) qk = 'high'; const forced = !!store('louke3d_q');
let rend; try { rend = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('load-t').textContent = '這台電腦的瀏覽器沒有開啟 WebGL，無法顯示 3D 畫面。請更新顯示卡驅動，或改用 Chrome、Edge。'; throw e; }
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.autoClear = true; rend.info.autoReset = false;
const post = new Post(rend), cam = new THREE.PerspectiveCamera(36, 16 / 9, .08, 120); let scale = 1;
function resize() { const w = innerWidth, h = innerHeight, q = Q[qk]; let p = Math.min(q.px, Math.max(devicePixelRatio || 1, q.px > 1.9 ? 1.5 : 1)); p = Math.min(p, Math.sqrt(8.3e6 / (w * h))) * scale; rend.setPixelRatio(p); rend.setSize(w, h, false); post.size(Math.max(2, w * p | 0), Math.max(2, h * p | 0), q.ms); cam.aspect = w / h; }
addEventListener('resize', resize);
const st = {}; let cur = null;
function setQ(k, save = true) { qk = k; if (save) store('louke3d_q', k); const q = Q[k]; for (const s of Object.values(st)) { s.sc.traverse(o => { if (o.isSpotLight && o.castShadow) { o.shadow.mapSize.setScalar(q.shadow); o.shadow.map?.dispose(); o.shadow.map = null; } if (o.isReflector) o.getRenderTarget().setSize(q.refl, q.refl); if (o.geometry?.isInstancedBufferGeometry) o.geometry.instanceCount = Math.min(q.rain, o.geometry.attributes.a.count); }); } resize(); }

// ---------- 鏡頭 ----------
const C = { p: new THREE.Vector3(0, 1.5, .85), l: new THREE.Vector3(0, 1.5, -1.45), f: 36.1, sway: 1, par: 1, k: 2.2 }, cp = C.p.clone(), cl = C.l.clone(); let cf = 36.1;
const view = (p, l, f = 36.1, o = {}) => { C.p.set(...p); C.l.set(...l); C.f = f; Object.assign(C, { sway: 1, par: 1, k: 2.2 }, o); if (o.cut) { cp.copy(C.p); cl.copy(C.l); cf = f; } };
const V = { door: (o) => view([0, 1.5, .85], [0, 1.5, -1.45], 36.1, o), shut: (o) => view([0, 1.45, 3.1], [0, 1.5, 0], 40, o) };
const ms = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener('pointermove', e => { ms.tx = e.clientX / innerWidth * 2 - 1; ms.ty = 1 - e.clientY / innerHeight * 2; });
let shake = 0;

// ---------- 主迴圈 ----------
let T = 0, last = performance.now(), lampOn = 0, lampK = 0, lampL, lampM, figs = [], fpsN = 0, fpsT = 0, slow = 0; const tw = new Set();
const tween = (d, f, e = x => x * x * (3 - 2 * x)) => new Promise(r => { let t = 0; const g = dt => { t += dt; const k = Math.min(1, t / d); f(e(k)); if (k >= 1) { tw.delete(g); r(); } }; tw.add(g); });
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; T += dt; if (!cur || document.hidden) return;
  const k = 1 - Math.exp(-dt * 5), ck = 1 - Math.exp(-dt * C.k); ms.x += (ms.tx - ms.x) * k; ms.y += (ms.ty - ms.y) * k; for (const g of [...tw]) g(dt);
  cp.lerp(C.p, ck); cl.lerp(C.l, ck); cf += (C.f - cf) * ck; shake *= Math.exp(-dt * 6);
  cam.position.copy(cp); const pr = C.par * .16; cam.position.x += ms.x * pr + Math.sin(T * .5) * .012 * C.sway + (Math.random() - .5) * shake; cam.position.y += ms.y * pr * .4 + Math.sin(T * .83) * .009 * C.sway + (Math.random() - .5) * shake; cam.lookAt(cl);
  const asp = cam.aspect; cam.fov = asp < 1.5 ? 2 * Math.atan(Math.tan(cf * Math.PI / 360) * Math.min(1.7, 1.5 / asp)) * 180 / Math.PI : cf; cam.updateProjectionMatrix();
  if (lampL) { lampK += (lampOn - lampK) * (1 - Math.exp(-dt * 4)); const f = 1 + Math.sin(T * 11) * .05 + Math.sin(T * 27) * .04; lampL.intensity = lampK * 1.15 * f; const a = lampAt; lampL.position.set(a.x + ms.x * .34, a.y + ms.y * .2, a.z); lampM.visible = lampK > .02; lampM.position.set(lampL.position.x + .3, lampL.position.y - .33 - (1 - lampK) * .5, lampL.position.z + .03); lampM.rotation.z = Math.sin(T * 2) * .06; }
  for (const f of figs) if (f.group.visible) f.update(T, dt, (cam.position.x - f.group.position.x) * .32, (cam.position.y - 1.5) * -.2); cur.tick(T); post.U.time.value = T; post.U.warm.value = cur.warm ?? 1; post.U.expo.value = cur.expo ?? 1; rend.info.reset(); if (!window.__skip || !(fpsN % window.__skip)) post.render(cur.sc, cam);
  fpsN++; fpsT += raw; if (fpsT > 3) { const fps = fpsN / fpsT; window.__fps = fps; if (fps < 26 && !forced && !window.__noadapt && qk !== 'low') { if (++slow > 1) { slow = 0; setQ({ ultra: 'high', high: 'mid', mid: 'low' }[qk], false); toast(`畫面較吃力，已把畫質調為「${Q[qk].n}」`); } } else slow = 0; fpsN = fpsT = 0; }
}
const lampAt = new THREE.Vector3(0, 1.42, -.35);

// ---------- 介面 ----------
const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3600); };
let adv = null, typ = null; const go = () => { if (typ) typ(); else if (adv) { const a = adv; adv = null; $('next').classList.remove('on'); a(); } };
$('dialog').addEventListener('click', go); $('narr').addEventListener('click', go); addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !(e.target.closest && e.target.closest('button,input')) && !$('panel').classList.contains('on')) { e.preventDefault(); go(); } if (e.key === 'Escape') closePanel(); });
const type = (el, t, sp = 28) => new Promise(r => { let i = 0, dead = false; const end = () => { dead = true; typ = null; el.textContent = t; r(); }; typ = end; el.textContent = ''; const s = () => { if (dead) return; el.textContent = t.slice(0, ++i); if (i >= t.length) end(); else setTimeout(s, '，。…！？'.includes(t[i - 1]) ? sp * 4 : sp); }; s(); });
const click = () => new Promise(r => { $('next').classList.add('on'); adv = r; });
async function say(who, t, wait = false) { $('dialog').classList.add('on'); $('who').textContent = who; await type($('text'), t); if (wait) await click(); }
const hideDialog = () => { $('dialog').classList.remove('on', 'bare'); acts([]); };
async function narrate(ls) { $('narr').classList.add('on'); for (const l of ls) { await type($('narr-t'), l, 45); await new Promise(r => { adv = r; }); } $('narr').classList.remove('on'); }
function acts(l) { const g = document.createElement('span'); g.className = 'end'; const bs = l.map(a => { const b = document.createElement('button'); b.textContent = a.t; b.className = a.c || ''; b.disabled = !!a.off; b.onclick = () => { b.blur(); a.f(); }; if (a.e) { g.append(b); return null; } return b; }).filter(Boolean); $('acts').replaceChildren(...bs, ...(g.children.length ? [g] : [])); }
const fade = (to, d = .6) => { const a = post.U.fade.value; return tween(d, k => post.U.fade.value = a + (to - a) * k); };
const cut = async f => { await fade(1, .45); await f(); await sleep(60); await fade(0, .6); };
let pr = null; function panel(h, cls = '') { $('panel-in').innerHTML = h; $('panel-in').className = cls; $('panel').classList.add('on'); $('panel-in').scrollTop = 0; return new Promise(r => pr = r); }
function closePanel() { if (!$('panel').classList.contains('on') || $('panel-in').classList.contains('lock')) return; $('panel').classList.remove('on'); const r = pr; pr = null; r && r(); }
$('panel').addEventListener('click', e => { if (e.target.id === 'panel' || e.target.closest('[data-x]')) { if (e.target.closest('[data-x]')) $('panel-in').classList.remove('lock'); closePanel(); } });

// ---------- 載入 ----------
const ph = 1.5 / 720; // 原作畫面 720px ＝ 門前 1.5 公尺
function place(f, x = null, z = -1.45) { const [s, px, py] = f.meta.fit, H = f.meta.h * s * ph; f.setHeight(H); f.top = 2.25 - py * ph; f.group.position.set(x ?? (px + f.meta.w * s / 2 - 640) * ph, f.top - H, z); f.eyeY = f.top - f.meta.eyes[0][1] * H; f.eyeX = f.group.position.x + ((f.meta.eyes[0][0] + f.meta.eyes[1][0]) / 2 - .5) * H * f.meta.w / f.meta.h; return f; }
function put(sc, f) { f.reset(); sc.add(f.group); figs.push(f); return f; }
const clearFigs = () => { figs.forEach(f => f.group.removeFromParent()); figs = []; };
const bar = (k, t) => { $('bar').style.width = k * 100 + '%'; if (t) $('load-t').textContent = t; };

let M; async function boot() {
  try { await Promise.race([document.fonts.load('40px "LXGW WenKai TC"', '歸雁樓客棧茶酒當'), sleep(2500)]); } catch { }
  const step = async (k, t, f) => { bar(k, t); await sleep(30); return f(); };
  await step(.08, '刻木紋、鋪石板', () => { M = W.makeMats(true); }); await step(.35, '搭起霜渡鎮長街', () => { st.street = W.makeStreet(M, Q[qk]); }); await step(.55, '佈置歸雁樓大堂', () => { st.hall = W.makeHall(M, Q[qk]); }); await step(.7, '糊上窗紙', () => { st.room = W.makeRoom(M, Q[qk]); st.stage = W.makeStage(M, Q[qk]); st.hands = handsScene(); });
  lampL = new THREE.PointLight(0xffa04a, 0, 5, 1.6); st.street.sc.add(lampL); lampM = W.handLantern(M); st.street.sc.add(lampM); const inn = new THREE.PointLight(0xffa858, 7, 7, 1.6); inn.position.set(.9, 2, 2.3); st.street.inn = inn; st.street.sc.add(inn);
  await step(.8, '老周正走在路上', () => loadFigure('zhou', P.zhou)); resize(); setQ(qk, false); bar(1, ''); await title(); $('load').classList.add('off'); requestAnimationFrame(frame);
}
function handsScene() { const sc = new THREE.Scene(); sc.background = new THREE.Color(0x010403); const h = new THREE.HemisphereLight(0x8fe8d2, 0x0a2622, .75), l = new THREE.SpotLight(0xe9fff8, 9, 8, .75, .9, 1.4); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.bias = -.003; sc.add(h, l, l.target); return { sc, l, tick() { l.position.set(ms.x * 1.5, 1 + ms.y * .9, 1.75); l.target.position.set(ms.x * .5, ms.y * .35 - .2, 0); } }; }

// ---------- 主畫面 ----------
async function title() {
  clearFigs(); lampOn = 0; post.U.red.value = 0; post.U.glitch.value = 0; const f = put(st.street.sc, place(await loadFigure('zhou', P.zhou), -.52, -1.5)); f.U.uFake.value = 1; st.street.setDoor(1); cur = st.street; view([.12, 1.52, .75], [.12, 1.52, -1.45], 36, { cut: 1 }); $('title').classList.add('on'); $('hud').classList.remove('on'); SFX.setAmbience('title');
}
$('b-start').onclick = async () => { SFX.init(); $('title').classList.remove('on'); await fade(1, .7); await night(); };
$('b-fig').onclick = async () => { SFX.init(); $('title').classList.remove('on'); await cut(() => gallery()); };
$('b-set').onclick = $('gear').onclick = () => { SFX.init(); const v = SFX.getVolume(); panel(`<h2>設定</h2><p class="lb">畫質</p><div class="seg">${Object.entries(Q).map(([k, q]) => `<button data-q="${k}" class="${k === qk ? 'sel' : ''}">${q.n}</button>`).join('')}</div><label>背景聲<input id="v-m" type="range" min="0" max="1" step=".05" value="${v.music}"></label><label>音效<input id="v-s" type="range" min="0" max="1" step=".05" value="${v.sfx}"></label><div class="row"><button id="b-full">全螢幕</button><button data-x>關閉</button></div>`); $('panel-in').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { setQ(b.dataset.q); window.__noadapt = true; $('panel-in').querySelectorAll('[data-q]').forEach(x => x.classList.toggle('sel', x === b)); }); $('v-m').oninput = e => SFX.setVolume('music', +e.target.value); $('v-s').oninput = e => SFX.setVolume('sfx', +e.target.value); $('b-full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('這個視窗不允許全螢幕，請按 F11。')); };

// ---------- 第一夜 ----------
let G; const tellsNow = () => G.tells;
const noticeHtml = () => `<h2>霜渡縣衙　告示</h2><p>近日畫皮作祟，混跡行旅之中，夜叩店門，假作投宿。</p><p>經仵作驗得，今夜畫皮者有破綻三端：</p><p class="rule">其一，${G.tells.eye.notice}</p><p class="rule">其二，${G.tells.hand.notice}</p><p class="rule">其三，${G.tells.doc.notice}</p><p>畫皮未必盡顯其形，凡見一端，即可斷之。</p><p class="note">${D.era}${D.date}</p><div class="seal">霜渡<br>縣印</div><button class="ok" data-x>收起</button>`;
$('b-notice').onclick = () => panel(noticeHtml(), 'paper');
function docHtml(p) { const d = P[p.id].doc, b = p.fake && p.tell === 'doc' ? G.tells.doc.id : '', r = (a, v) => `<p><span>${a}</span>${v}</p>`; return `<h2>路　引</h2>${r('姓名', d.name)}${r('籍貫', d.from)}${r('年歲', d.age)}${r('面貌', b === 'face' ? d.faceBad : d.face)}${r('事由', d.purpose)}${r('簽發', D.era + (b === 'date' ? d.dateBad : d.date))}<p class="note">右給沿途關津，驗明放行。今日是${D.era}${D.date}。</p><div class="seal ${b === 'seal' ? 'bad' : ''}">${d.seal.replace('\n', '<br>')}</div><button class="ok" data-x>交還</button>`; }

async function night() {
  const ids = shuffle(Object.keys(P).filter(k => P[k].kind === 'guest')).slice(0, 5); if (!ids.includes('zhou') && !ids.includes('su')) ids[0] = Math.random() < .5 ? 'zhou' : 'su'; shuffle(ids);
  const nf = Math.random() < .5 ? 2 : 3, fk = new Set(shuffle([...ids]).slice(0, nf)); G = { oil: 2, salt: 2, tells: { eye: rnd(D.tells.eye), hand: rnd(D.tells.hand), doc: rnd(D.tells.doc) }, g: ids.map(id => ({ id, fake: fk.has(id), asked: new Set() })) };
  let k = shuffle(['eye', 'hand', 'doc']); for (const p of G.g) if (p.fake) { p.tell = k.pop(); if (P[p.id].blind && p.tell === 'eye') { const o = k.pop() || 'doc'; k.push('eye'); p.tell = o; } }
  window.__G = G; const load = Promise.all(ids.map(i => loadFigure(i, P[i]))); load.catch(() => { }); SFX.setAmbience('quiet'); clearFigs(); st.street.setDoor(0); cur = st.street; V.shut({ cut: 1 });
  await narrate([D.intro[0], D.intro[1], D.intro[2], '你是歸雁樓的掌櫃。\n今夜有五個人叩門。\n放誰進來，由你決定。']); $('hud').classList.add('on');
  await panel(noticeHtml(), 'paper'); try { await load; } catch { toast('有角色模型下載失敗，請檢查網路後重新整理。'); return; } SFX.setAmbience('outdoor'); await fade(0, 1);
  for (let i = 0; i < 5; i++) await knock(G.g[i], i); await deep();
}
const hud = i => { $('h-info').textContent = `第一夜　${i + 1}／5`; $('h-items').textContent = `燈油 ${G.oil}　鹽 ${G.salt}`; };
async function knock(p, i) {
  clearFigs(); const f = p.f = put(st.street.sc, place(await loadFigure(p.id, P[p.id]))); hud(i); st.street.setDoor(0); V.shut(); await sleep(900); SFX.knock(); for (const d of [0, 320, 320]) setTimeout(() => shake = .03, d); await say('', '叩、叩、叩。', true);
  SFX.door(); V.door({ k: 1.7 }); await tween(1.3, k => st.street.setDoor(k)); const done = new Promise(r => p.done = r); door(p); say(P[p.id].name, P[p.id].knock); const open = await done; hideDialog(); lampOn = 0; f.U.uGlow.value = 0;
  if (open) { await say('', `你拉開門閂。\n${P[p.id].name}跨過門檻，走進了歸雁樓。`, true); const z = f.group.position.z; tween(1.1, k => f.group.position.z = z + 1.25 * k); await fade(1, .9); }
  else { SFX.door(); V.shut({ k: 1.6 }); await tween(.9, k => st.street.setDoor(1 - k)); await say('', '你沒有開門。\n門外靜了很久，腳步聲才慢慢遠去。', true); await fade(1, .5); }
  hideDialog(); clearFigs(); st.street.setDoor(0); V.shut({ cut: 1 }); if (i < 4) { await sleep(350); await fade(0, .8); }
}
function door(p) {
  const n = P[p.id].name; acts([{ t: '查看路引', f: async () => { await panel(docHtml(p), 'paper'); } }, { t: '查看雙手', f: () => hands(p) }, { t: '問話', f: () => ask(p) },
  p.lampUp ? { t: '放下燈', f: () => { p.lampUp = false; lampOn = 0; p.f.U.uGlow.value = 0; V.door(); door(p); } } : { t: p.lamp ? '再舉燈照臉' : `舉燈照臉（燈油 ${G.oil}）`, off: !p.lamp && !G.oil, f: () => lamp(p) }, { t: `奉鹽茶（鹽 ${G.salt}）`, off: p.salted || !G.salt, f: () => salt(p) },
  { t: '開門放行', c: 'yes', e: 1, f: () => sure(p, true) }, { t: '拒之門外', c: 'no', e: 1, f: () => sure(p, false) }]);
}
function sure(p, o) { acts([{ t: o ? `讓${P[p.id].name}進門` : `把${P[p.id].name}擋在門外`, c: o ? 'yes' : 'no', f: () => { p.in = o; p.lampUp = false; acts([]); p.done(o); } }, { t: '再想想', f: () => door(p) }]); say('', o ? '開了門，就不能反悔了。' : '雨很大。'); }
async function lamp(p) {
  const F = p.f, u = F.U; if (!p.lamp) { G.oil--; p.lamp = true; hud(G.g.indexOf(p)); } p.lampUp = true; SFX.lamp(); lampOn = 1; lampAt.set(F.eyeX, F.eyeY - .1, -.72); view([F.eyeX, F.eyeY - .08, -.22], [F.eyeX, F.eyeY - .17, -1.45], 36, { k: 2.4, par: .8 }); acts([]);
  if (p.fake && p.tell === 'eye') { const t = G.tells.eye; u.uGlowC.value.setRGB(...t.color.map(c => (c / 255) ** 2.2)); u.uGlowM.value = { iris: 0, slit: 1, blank: 2 }[t.mode]; tween(1.6, k => u.uGlow.value = p.lampUp ? k : 0); }
  await say('', P[p.id].blind ? '你把油燈湊近。白紗遮著她的眼睛，什麼也照不出來。' : '你把油燈湊近，火光照亮了那張臉。（移動滑鼠可以移動燈火）'); door(p);
}
async function salt(p) { G.salt--; p.salted = true; hud(G.g.indexOf(p)); acts([]); await say('', '你遞出一碗鹽茶。', true); if (p.fake && Math.random() < .7) await say(P[p.id].name, rnd(['……不渴。', '（接過碗，沒有喝，又遞了回來。）', '茶涼了。我不喝涼的。'])); else await say(P[p.id].name, rnd(['（一口氣喝乾）呼……活過來了。', '多謝掌櫃，鹹了點，不過暖和。', '（小口小口喝完了）謝謝。'])); door(p); }
function ask(p) { acts([...P[p.id].questions.map((q, i) => ({ t: q.q, off: p.asked.has(i), f: async () => { p.asked.add(i); acts([]); await say('掌櫃', q.q); await sleep(450); await say(P[p.id].name, p.fake ? q.fake : q.real); ask(p); } })), { t: '不問了', f: () => door(p) }]); }
async function hands(p) {
  acts([]); const d = P[p.id], mk = D.hand.marks[p.id], bad = p.fake && p.tell === 'hand', id = bad ? G.tells.hand.id : mk ? mk.img : 6, up = p.lampUp; p.lampUp = false; lampOn = 0; p.f.U.uGlow.value = 0; let m;
  try { m = await loadHands(d.hands, id); } catch { toast('手部模型下載失敗，請再試一次。'); return door(p); }
  await cut(() => { st.hands.sc.add(m); cur = st.hands; view([0, -.24, 2.75], [0, -.24, 0], 42, { cut: 1, par: 2.2 }); }); say('', `${d.name}把雙手伸到門前，攤在雨裡給你看。`);
  const back = { t: '收回目光', f: async () => { acts([]); await cut(() => { m.removeFromParent(); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); cur = st.street; V.door({ cut: 1 }); }); door(p); say('', `${d.name}站在雨裡，等著你開口。`); } };
  const show = () => acts([{ t: '問這雙手', off: p.handAsked, f: async () => { p.handAsked = true; acts([]); await say('掌櫃', '你的手怎麼了？'); await sleep(400); let t; if (mk && (!bad || G.tells.hand.id === mk.tell)) t = p.fake ? mk.fake : mk.real; else if (bad) t = (D.hand.excuseBy[p.id] || {})[id] || D.hand.excuse[id]; else t = rnd(D.hand.plain); await say(d.name, t.replace(/\{n\}/g, d.name)); show(); } }, back]); show();
}
async function deep() {
  $('hud').classList.remove('on'); const inF = G.g.filter(p => p.in && p.fake), inR = G.g.filter(p => p.in && !p.fake); await fade(1, .3); await narrate(['五個人都來過了。\n你閂上門，吹熄了大堂的燈。', '三更。']);
  if (inF.length) {
    const p = rnd(inF), f = await loadFigure(p.id, P[p.id]), R0 = st.room; clearFigs(); put(R0.sc, place(f, 0, -1.6)); f.U.uSelf.value = .05; f.group.position.y -= f.eyeY - 1.87; f.group.position.x -= f.eyeX; R0.cand = 1; R0.face.intensity = 0; R0.back.intensity = 5; f.group.visible = false; cur = R0; view([.25, 1.5, 2.9], [-.25, 1.5, 0], 38, { cut: 1, par: .7 }); SFX.setAmbience('quiet'); await fade(0, 1.4);
    const L = P[p.id].admittedFake.split('\n'); await say('', L[0], true); f.group.visible = true; view([0, 1.55, 1.75], [0, 1.58, 0], 38, { k: .5, par: .6 }); await tween(1.4, k => { R0.cand = 1 - .97 * k; }); await sleep(500);
    SFX.sting(); const z = f.group.position.z; f.U.uFake.value = 1; tween(.22, k => { f.group.position.z = z + 1.3 * k; }); tween(.25, k => { post.U.red.value = k; R0.face.intensity = 9 * k; }); post.U.glitch.value = 1; shake = .06; tween(1.1, k => post.U.glitch.value = 1 - k); view([0, 1.7, 1.12], [0, 1.66, 0], 38, { k: 4, par: .5 }); await sleep(1100); await say('', L.slice(1).join('\n') || L[0], true); hideDialog(); SFX.jolt(); await fade(1, .12); post.U.red.value = 0; R0.cand = 1; await sleep(700);
  }
  await loadHall(inF, inR);
}
async function loadHall(inF, inR) {
  clearFigs(); const H = st.hall, sp = [[-.62, -.6, .05], [1.5, -2.6, -.2], [-2.6, -3.4, .25], [.45, -5.4, 0], [-1.35, -6.6, .1]]; const l = [...inR, ...inF]; for (let i = 0; i < l.length; i++) { const p = l[i], f = put(H.sc, place(await loadFigure(p.id, P[p.id]), sp[i][0], sp[i][1])); f.group.rotation.y = sp[i][2]; f.setFull(true); f.group.position.y = 0; f.U.uFoot.value = 0; if (p.fake) f.U.uFake.value = 1; }
  H.dim = inF.length ? .5 : 1; cur = H; view([.6, 1.8, 4], [-.2, 1.05, -5], 46, { cut: 1, par: 1.6 }); SFX.setAmbience('indoor'); await fade(0, 1.2); view([.25, 1.7, 2.7], [-.1, .95, -5], 46, { k: .35, par: 1.6 });
  await say('', !l.length ? '大堂裡一個人也沒有。\n雨聲比昨天更大了。' : inF.length ? '天還沒亮，大堂裡已經站滿了人。\n有人在笑。' : '天亮了。客人都還在。\n你數了兩遍，一個也沒有多，一個也沒有少。', true); hideDialog();
  const good = G.g.filter(p => p.in !== p.fake).length, dead = G.g.filter(p => !p.in && !p.fake).length, tn = { eye: '眼睛', hand: '雙手', doc: '路引' };
  $('panel-in').classList.remove('lock'); await panel(`<h2>${inF.length ? '樓裡混進了畫皮' : dead ? '樓裡平安，門外有人沒等到天亮' : '一夜平安'}</h2><p>五個人，你看對了 ${good} 個。</p><div class="res">${G.g.map(p => `<div class="${p.in !== p.fake ? 'k' : 'x'}"><b>${esc(P[p.id].name)}</b><i>${p.fake ? `畫皮，破綻在${tn[p.tell]}` : '活人'}</i><em>${p.in ? '開門' : '拒絕'}</em><p>${esc(p.in ? (p.fake ? '你讓牠進了門。' : '在樓裡睡了一夜。') : p.fake ? P[p.id].refusedFake : P[p.id].refusedReal)}</p></div>`).join('')}</div><div class="row"><button data-x>看完了</button></div>`, 'wide lock');
  acts([{ t: '再守一夜', c: 'yes', f: async () => { hideDialog(); await fade(1, .6); night(); } }, { t: '回主畫面', f: async () => { hideDialog(); await cut(title); } }]); $('dialog').classList.add('on'); $('who').textContent = ''; $('text').textContent = ''; $('dialog').classList.add('bare');
}

// ---------- 角色模型 ----------
let gal = null; const ids = Object.keys(P), NEW = ids.filter(id => ACTORS[id]), anyFig = id => ACTORS[id] ? loadActor(id) : loadFigure(id, P[id]);   // NEW：已有全新建模的角色，展示頁編號 -9、-10…
async function gallery(i = -9) {
  cur = st.stage; $('gal').classList.add('on'); gal = { i, full: true, ry: 0, rx: 0, z: 1, fake: 0, auto: true }; SFX.setAmbience('quiet'); $('g-list').replaceChildren(...ids.map((id, n) => { const b = document.createElement('button'); b.textContent = P[id].name; b.onclick = () => pick(n); return b; })); await showFig(i);
}
const pick = n => { n = (n + ids.length) % ids.length; const k = NEW.indexOf(ids[n]); return showFig(gal.nw && k >= 0 ? -9 - k : n); };   // 換人時維持目前看的版本
async function showFig(i) {
  const nw = i <= -9; if (nw) i = ids.indexOf(NEW[-9 - i]); i = (i + ids.length) % ids.length; gal.i = i; gal.nw = nw; const id = ids[i]; [...$('g-list').children].forEach((b, n) => b.classList.toggle('sel', n === i)); $('g-list').children[i].scrollIntoView({ block: 'nearest' }); $('g-name').textContent = '載入中'; let f; try { f = await (nw ? loadActor(id) : loadFigure(id, P[id])); } catch (e) { console.error(e); $('g-name').textContent = '下載失敗'; return; } if (!gal || gal.i !== i || gal.nw !== nw) return;
  clearFigs(); f.reset(); f.setHeight(f.meta.w / f.meta.h > 1 ? 1.35 : 1.55); f.setFull(gal.full); f.group.position.set(0, 0, 0); $('g-body').hidden = $('g-walk').hidden = !f.low || nw; $('g-fake').hidden = nw; $('g-ver').hidden = !ACTORS[id]; $('g-ver').textContent = nw ? '看門口浮雕版' : '看全新建模'; $('g-acts').hidden = $('g-bone').hidden = !nw; $('g-bone').textContent = '看骨架';  $('g-body').textContent = f.full ? '看半身' : '看全身'; $('g-walk').textContent = '原地走路'; st.stage.sc.add(f.group); figs.push(f); if (nw) { gal.bone = false; f.glow(2.1); $('g-acts').replaceChildren(...f.moves.map(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.dataset.m = k; b.onclick = () => doMove(k); return b; })); doMove('idle'); } Object.assign(gal, { f, ry: -.35, rx: 0, auto: true, wire: false, tgt: 0 }); f.U.uFoot.value = f.full ? 0 : .06; f.U.uSelf.value = .28; $('g-name').textContent = P[id].name; $('g-full').textContent = P[id].fullName; $('g-tri').textContent = `${Math.round(f.tris / 1e3)}K 三角面`; $('g-fake').textContent = '現出畫皮'; $('g-wire').textContent = '看網格'; camGal();
}
function doMove(n) { const f = figs.find(f => f.actor); f?.play(n); for (const b of $('g-acts').children) b.classList.toggle('sel', b.dataset.m === n); }
$('g-bone').onclick = () => { gal.bone = !gal.bone; gal.f.skeleton(gal.bone); $('g-bone').textContent = gal.bone ? '收起骨架' : '看骨架'; };
const camGal = () => { const F = gal.f, fl = F?.full, e = fl ? (1 - F.meta.eyes[0][1] + F.low.len) * F.scale - .06 : 0, k = Math.min(1, Math.max(0, (1 - gal.z) / .55)), y = fl ? .82 + (e - .82) * k : .74 + Math.max(0, .85 - gal.z) * .95, d = (fl ? 3.55 : 3.2) * gal.z; view([0, y + .12 + gal.rx, d], [0, y, 0], 34, { par: 0, k: 5, sway: 0 }); };
setInterval(() => { if (gal?.f && cur === st.stage) { if (gal.auto) gal.ry = Math.sin(T * .55) * .45; gal.f.group.rotation.y += (gal.ry - gal.f.group.rotation.y) * .12; const u = gal.f.U.uFake; u.value += (gal.tgt - u.value) * .035; } }, 16);
{ let dr = null; const c = $('c'); c.addEventListener('pointerdown', e => { if (gal) { dr = [e.clientX, e.clientY, gal.f?.group.rotation.y || 0, gal.rx]; gal.auto = false; gal.ry = dr[2]; c.setPointerCapture(e.pointerId); } }); c.addEventListener('pointermove', e => { if (dr && gal) { const lim = gal.f?.low ? 99 : 1.25; gal.ry = Math.max(-lim, Math.min(lim, dr[2] + (e.clientX - dr[0]) * .008)); gal.rx = Math.max(-.5, Math.min(1.1, dr[3] + (e.clientY - dr[1]) * .005)); camGal(); } }); c.addEventListener('pointerup', () => dr = null); c.addEventListener('wheel', e => { if (gal) { gal.z = Math.max(.38, Math.min(1.25, gal.z * (1 + e.deltaY * .0009))); camGal(); } }, { passive: true }); }
$('g-prev').onclick = () => pick(gal.i - 1); $('g-next').onclick = () => pick(gal.i + 1); $('g-ver').onclick = () => showFig(gal.nw ? gal.i : -9 - NEW.indexOf(ids[gal.i])); $('g-fake').onclick = () => { gal.tgt = gal.tgt ? 0 : 1; $('g-fake').textContent = gal.tgt ? '變回真人' : '現出畫皮'; if (gal.tgt) SFX.jolt(); }; $('g-wire').onclick = () => { if (!gal.f) return; const w = gal.f.U.uWire; w.value = 1 - w.value; $('g-wire').textContent = w.value ? '看成品' : '看網格'; };
$('g-body').onclick = () => { const f = gal.f; gal.full = !f.full; if (!f.setFull(gal.full)) f.setHeight(1.55); f.walk = 0; f.U.uFoot.value = f.full ? 0 : .06; $('g-body').textContent = f.full ? '看半身' : '看全身'; $('g-walk').textContent = '原地走路'; camGal(); };
$('g-walk').onclick = () => { const f = gal.f; if (!f.full) $('g-body').click(); f.walk = f.walk ? 0 : .8; $('g-walk').textContent = f.walk ? '停下' : '原地走路'; };
// 大堂試走：從目前看的角色開始，兩人一組輪流從堂底走到門口
let strollOn = 0; async function stroll() {
  const tk = ++strollOn; let at = gal?.i ?? 3, last = at; const pair = async n => { const l = [ids[n % ids.length], ids[(n + 1) % ids.length]], fs = []; for (const id of l) fs.push(await anyFig(id)); clearFigs(); for (const f of fs) { put(st.hall.sc, f); f.setFull(true); f.glow?.(1.9); f.group.position.set(-.62, 0, -40); } last = n % ids.length; }; $('gal').classList.remove('on'); await cut(async () => { gal.f?.reset(); gal = null; await pair(at); st.hall.dim = 1; cur = st.hall; view([.55, 1.45, 2.9], [-.45, .95, -4], 42, { cut: 1, par: 2 }); SFX.setAmbience('indoor'); });
  acts([{ t: '回角色模型', f: async () => { strollOn++; hideDialog(); await cut(() => { clearFigs(); return gallery(NEW.includes(ids[last]) ? -9 - NEW.indexOf(ids[last]) : last); }); } }]); $('dialog').classList.add('on', 'bare');
  const go1 = async (f, x0, z0, x1, z1, wait) => { f.group.position.set(x0, 0, z0); f.walk = 0; await sleep(wait); const D = Math.hypot(x1 - x0, z1 - z0), v = .8, yaw = Math.atan2(x1 - x0, z1 - z0); f.group.rotation.y = yaw; let d = 0; f.walk = v; await new Promise(r => { const g = dt => { d += dt * v * f.wk; const k = Math.min(1, d / D); f.group.position.set(x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k); if (k >= 1 || tk !== strollOn) { tw.delete(g); r(); } }; tw.add(g); }); f.walk = 0; if (tk === strollOn) await tween(.8, k => { f.group.rotation.y = yaw * (1 - k) + (x1 > -.5 ? .1 : .2) * k; }); };
  while (tk === strollOn) { const [a, b] = figs; if (!b) break; b.group.position.z = -40; await Promise.all([go1(a, -.75, -9.5, -.2, -.55, 300), go1(b, -.7, -10.5, -.95, -.95, 900)]); await sleep(5000); if (tk !== strollOn) break; await fade(1, .5); at += 2; await pair(at); if (tk !== strollOn) break; await fade(0, .6); }
}
$('g-hall').onclick = stroll;
$('g-back').onclick = () => cut(() => { gal.f?.reset(); gal = null; $('gal').classList.remove('on'); return title(); });

window.__lk = { stroll, get gal() { return gal; }, st, view, V, post, setQ, title, night, gallery, showFig, loadFigure, place, put, clearFigs, P, lamp, get G() { return G; }, set cur(v) { cur = v; }, C, rend, loadHall, deep, setG(g) { G = g; } };
boot().catch(e => { console.error(e); $('load-t').textContent = '載入失敗：' + e.message + '。請重新整理再試一次。'; });
