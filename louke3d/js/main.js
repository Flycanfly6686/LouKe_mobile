import * as THREE from 'three';
import D from './data.js';
import { loadHands } from './hands.js';
import { loadActor, ACTORS, LOD } from './actor.js';
import { AutoQ, LADDER } from './autoq.js';
import { makeDay, makeFake, fakesIn, here, isIn, note } from './day.js';
import { makeNight } from './night.js';
import S from './day_data.js';
import { DIFF, rule, NIGHTS, NUM } from './rules.js';
import { makeStory } from './chapter.js';
import { makeTruth } from './truth.js';
import { makeErrand, FOLK } from './errand.js';
import { makeCivic } from './shrine.js';
import { makeDog } from './dog.js';
import * as passers from './passers.js';
import SND from './sound.js';
import { tip, closeTip, clearTips, tipsOn, setTips, HELP } from './tips.js';
import { Post } from './post.js';
import * as W from './world.js';
import { attachZones } from './zones.js';

const $ = i => document.getElementById(i), SFX = window.SFX, P = D.people, sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = a => a[Math.random() * a.length | 0], shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

// ---------- 畫質 ----------
const Q = { low: { n: '低', px: .7, ms: 0, shadow: 1024, refl: 384, rain: 1500, lights: 3 }, mid: { n: '中', px: 1, ms: 2, shadow: 2048, refl: 768, rain: 2800, lights: 4 }, high: { n: '高', px: 1.5, ms: 4, shadow: 2048, refl: 1024, rain: 4200, lights: 5 }, ultra: { n: '極高', px: 2, ms: 4, shadow: 4096, refl: 2048, rain: 6500, lights: 5 } };
let qm = store('louke3d_q'); if (!Q[qm]) qm = 'auto'; let ai = +(store('louke3d_auto') ?? 5); if (!LADDER[ai]) ai = 5; let qk = qm === 'auto' ? LADDER[ai][0] : qm;   // qm：玩家選的（auto 或固定）；qk：現在用的
let rend; try { rend = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' }); }
catch (e) { $('load-t').textContent = '這台電腦的瀏覽器沒有開啟 WebGL，無法顯示 3D 畫面。請更新顯示卡驅動，或改用 Chrome、Edge。'; throw e; }
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.autoClear = true; rend.info.autoReset = false;
const post = new Post(rend), cam = new THREE.PerspectiveCamera(36, 16 / 9, .08, 120); LOD.cam = cam; let scale = 1;
function resize() { const w = innerWidth, h = innerHeight, q = Q[qk]; let p = Math.min(q.px, Math.max(devicePixelRatio || 1, q.px > 1.9 ? 1.5 : 1)); p = Math.min(p, Math.sqrt(8.3e6 / (w * h))) * scale; rend.setPixelRatio(p); rend.setSize(w, h, false); post.size(Math.max(2, w * p | 0), Math.max(2, h * p | 0), q.ms); cam.aspect = w / h; }
addEventListener('resize', resize);
const st = {}; let cur = null;
const NEAR = { low: 1.9, mid: 2.6, high: 3.4, ultra: 6 }, auto = new AutoQ(ai, (k, sc, i) => { store('louke3d_auto', i); if (qm === 'auto') useQ(k, sc); });
function setQ(k) { qm = k; store('louke3d_q', k); if (k === 'auto') { auto.hold(1); useQ(...LADDER[auto.i]); } else useQ(k); }
function useQ(k, sc = 1) { const same = k === qk && st.hall && useQ.on; qk = k; scale = sc; useQ.on = true; LOD.near = NEAR[k]; if (same) return resize(); const q = Q[k]; for (const s of Object.values(st)) { s.sc.traverse(o => { if (o.isSpotLight && o.castShadow) { o.shadow.mapSize.setScalar(q.shadow); o.shadow.map?.dispose(); o.shadow.map = null; } if (o.isReflector) o.getRenderTarget().setSize(q.refl, q.refl); if (o.geometry?.isInstancedBufferGeometry) o.geometry.instanceCount = Math.min(q.rain, o.geometry.attributes.a.count); }); } resize(); }

// ---------- 鏡頭 ----------
const C = { p: new THREE.Vector3(0, 1.5, .85), l: new THREE.Vector3(0, 1.5, -1.45), f: 36.1, sway: 1, par: 1, k: 2.2 }, cp = C.p.clone(), cl = C.l.clone(); let cf = 36.1;
const view = (p, l, f = 36.1, o = {}) => { C.p.set(...p); C.l.set(...l); C.f = f; Object.assign(C, { sway: 1, par: 1, k: 2.2 }, o); if (o.cut) { cp.copy(C.p); cl.copy(C.l); cf = f; } };
const OUT = -1.45, V = { guest: (p, o) => view([0, Math.max(1.18, p.h + .03), .42], [0, p.h - .30, OUT], 36.1, o), door: (o) => view([0, 1.5, .85], [0, 1.5, -1.45], 36.1, o), shut: (o) => view([0, 1.45, 3.1], [0, 1.5, 0], 40, o) };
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
  fpsN++; if (qm === 'auto' && !window.__noadapt) auto.frame(raw); else auto.hold(1);
}
const lampAt = new THREE.Vector3(0, 1.42, -.35);

// ---------- 介面 ----------
const toast = t => { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3600); };
let adv = null, typ = null; const go = () => { if (typ) typ(); else if (adv) { const a = adv; adv = null; $('next').classList.remove('on'); a(); } };
$('dialog').addEventListener('click', go); $('narr').addEventListener('click', go); addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !(e.target.closest && e.target.closest('button,input')) && !$('panel').classList.contains('on')) { e.preventDefault(); go(); } if (e.key === 'Escape') closePanel(); });
const type = (el, t, sp = 28) => new Promise(r => { if (typ) typ(); let i = 0, dead = false; const end = () => { dead = true; typ = null; el.textContent = t; r(); }; typ = end; el.textContent = ''; const s = () => { if (dead) return; el.textContent = t.slice(0, ++i); if (i >= t.length) end(); else setTimeout(s, '，。…！？'.includes(t[i - 1]) ? sp * 4 : sp); }; s(); });
const click = () => new Promise(r => { $('next').classList.add('on'); adv = r; });
async function say(who, t, wait = false) { $('dialog').classList.add('on'); $('who').textContent = who; await type($('text'), t); if (wait) await click(); }
const hideDialog = () => { $('dialog').classList.remove('on', 'bare'); acts([]); };
async function narrate(ls) { $('narr').classList.add('on'); for (const l of ls) { await type($('narr-t'), l, 45); await new Promise(r => { adv = r; }); } $('narr').classList.remove('on'); }
function acts(l) { const g = document.createElement('span'); g.className = 'end'; const bs = l.map(a => { const b = document.createElement('button'); b.textContent = a.t; b.className = a.c || ''; b.disabled = !!a.off; b.onclick = () => { b.blur(); a.f(); }; if (a.e) { g.append(b); return null; } return b; }).filter(Boolean); $('acts').replaceChildren(...bs, ...(g.children.length ? [g] : [])); }
const fade = (to, d = .6) => { const a = post.U.fade.value; return tween(d, k => post.U.fade.value = a + (to - a) * k); };
const cut = async f => { auto.hold(2.5); await fade(1, .45); await f(); await sleep(60); await fade(0, .6); auto.hold(1.2); };
let pr = null; function panel(h, cls = '') { if (cls === 'paper' || /住客簿/.test(h)) SND.one('paper'); $('panel-in').innerHTML = h; $('panel-in').className = cls; $('panel').classList.add('on'); $('panel-in').scrollTop = 0; return new Promise(r => pr = r); }
function closePanel() { if (!$('panel').classList.contains('on') || $('panel-in').classList.contains('lock')) return; $('panel').classList.remove('on'); const r = pr; pr = null; r && r(); }
$('panel').addEventListener('click', e => { if (e.target.id === 'panel' || e.target.closest('[data-x]')) { if (e.target.closest('[data-x]')) $('panel-in').classList.remove('lock'); closePanel(); } });

// ---------- 載入 ----------
function put(sc, f) { f.reset(); sc.add(f.group); figs.push(f); return f; }
const clearFigs = () => { figs.forEach(f => f.group.removeFromParent()); figs = []; };
const bar = (k, t) => { $('bar').style.width = k * 100 + '%'; if (t) $('load-t').textContent = t; };

const texCap = () => ({ low: 768, mid: 1024, high: 1536, ultra: 2048 })[qk];
let M; async function boot() {
  try { await Promise.race([document.fonts.load('40px "LXGW WenKai TC"', '歸雁樓客棧茶酒當'), sleep(2500)]); } catch { }
  const step = async (k, t, f) => { bar(k, t); await sleep(30); return f(); };
  await step(.08, '刻木紋、鋪石板', () => { M = W.makeMats(true); }); await step(.35, '搭起霜渡鎮長街', () => { st.street = W.makeStreet(M, Q[qk]); }); await step(.55, '佈置歸雁樓大堂', () => { st.hall = W.makeHall(M, Q[qk]); attachZones(M, Q[qk], st.hall, cam); }); await step(.7, '糊上窗紙', () => { st.room = W.makeRoom(M, Q[qk]); st.stage = W.makeStage(M, Q[qk]); st.hands = handsScene(); });
  lampL = new THREE.PointLight(0xffa04a, 0, 5, 1.6); st.street.sc.add(lampL); lampM = W.handLantern(M); st.street.sc.add(lampM); const inn = new THREE.PointLight(0xffa858, 7, 7, 1.6); inn.position.set(.9, 2, 2.3); st.street.inn = inn; st.street.sc.add(inn);
  await step(.8, '老周正走在路上', () => zhou0()); resize(); useQ(qk, qm === 'auto' ? LADDER[auto.i][1] : 1); auto.hold(4); bar(1, ''); await title(); $('load').classList.add('off'); requestAnimationFrame(frame);
}
function handsScene() { const sc = new THREE.Scene(); sc.background = new THREE.Color(0x010403); const h = new THREE.HemisphereLight(0x8fe8d2, 0x0a2622, .75), l = new THREE.SpotLight(0xe9fff8, 9, 8, .75, .9, 1.4); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.bias = -.003; sc.add(h, l, l.target); return { sc, l, tick() { l.position.set(ms.x * 1.5, 1 + ms.y * .9, 1.75); l.target.position.set(ms.x * .5, ms.y * .35 - .2, 0); } }; }

const zhou0 = async () => { const a = await loadActor('zhou', texCap()); try { await a.fake(); } catch (e) { console.error(e); } return a; };
// ---------- 主畫面 ----------
async function title() {
  day.stop(); truth.clear(); clearTips(); const sv = loadSave(); $('b-cont').hidden = !sv; if (sv) $('b-cont').textContent = `繼續（第${N3[sv.phase === 'day' ? sv.day - 1 : sv.day]}${sv.phase === 'day' ? '天' : '夜'}）`;
  clearFigs(); lampOn = 0; post.U.red.value = 0; post.U.glitch.value = 0; const a = put(st.street.sc, await zhou0()); a.fk?.set(1); a.group.position.set(-.34, 0, -1.45); a.group.rotation.y = .1; a.glow(1.7); a.play(a.fk ? 'lurk' : 'idle', 0); a.update(0, .5); a.look = cp; const h = a.headAt(new THREE.Vector3()).y; st.street.setDoor(1); cur = st.street; view([.06, h + .02, -.20], [.06, h - .10, -1.45], 36, { cut: 1 }); $('title').classList.add('on'); $('hud').classList.remove('on'); SND.where('none'); SFX.setAmbience('title');
}
// 選難度。回傳難度，關掉就是不玩了
async function chooseDiff() {
  const sv = loadSave(), last = store('louke3d_diff') || 'normal'; let v = null; const h = `<h2>開門之前</h2><p class="lb">選一種難度，這一局會一直用到底。</p><div class="diff">${Object.entries(DIFF).map(([k, d]) => `<button data-d="${k}" class="${k === last ? 'last' : ''}"><b>${d.n}</b><span>${d.d}</span><i>每天 ${d.ap} 次行動　巡樓燈油 ${Math.floor(d.night / 60)} 分${d.night % 60 ? ` ${d.night % 60} 秒` : ''}</i></button>`).join('')}</div><label class="ck"><input type="checkbox" id="d-tip" ${tipsOn() ? 'checked' : ''}> 遇到新的事時，顯示教學提示</label>${sv ? '<p class="lb">重新開始會蓋掉現在的存檔。</p>' : ''}<div class="row"><button data-x>返回</button></div>`, p = panel(h, 'wide');
  $('panel-in').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { v = b.dataset.d; store('louke3d_diff', v); const on = $('d-tip').checked; if (on !== tipsOn()) setTips(on); closePanel(); }); await p; return v;
}
const begin = async (from) => { const d = await chooseDiff(); if (!d) return false; from?.(); $('title').classList.remove('on'); await fade(1, .7); play(newGame(d)); return true; };
$('b-start').onclick = () => { SFX.init(); begin(); };
$('b-cont').onclick = async () => { const g = loadSave(); if (!g) return; SFX.init(); $('title').classList.remove('on'); await fade(1, .7); await play(g); };
$('b-fig').onclick = async () => { SFX.init(); $('title').classList.remove('on'); await cut(() => gallery()); };
const qNow = () => qm === 'auto' ? `依流暢度自動調整，目前是「${Q[qk].n}」。` : `固定在「${Q[qk].n}」。`;
$('b-set').onclick = $('gear').onclick = () => { SFX.init(); const v = SFX.getVolume(); panel(`<h2>設定</h2><p class="lb">畫質</p><div class="seg">${[['auto', { n: '自動' }], ...Object.entries(Q)].map(([k, q]) => `<button data-q="${k}" class="${k === qm ? 'sel' : ''}">${q.n}</button>`).join('')}</div><p class="tip" id="q-now">${qNow()}</p><label>背景聲<input id="v-m" type="range" min="0" max="1" step=".05" value="${v.music}"></label><label>音效<input id="v-s" type="range" min="0" max="1" step=".05" value="${v.sfx}"></label>${matchMedia('(pointer: coarse)').matches ? '' : `<label>滑鼠速度<input id="v-l" type="range" min=".3" max="2.5" step=".1" value="${day.mouse.sens}"></label>`}<label class="ck"><input type="checkbox" id="s-tip" ${tipsOn() ? 'checked' : ''}> 顯示教學提示</label><div class="row"><button id="b-help">玩法說明</button><button id="b-full">全螢幕</button><button data-x>關閉</button></div>`); if ($('v-l')) $('v-l').oninput = e => { day.mouse.sens = +e.target.value; store('louke3d_sens', e.target.value); }; $('s-tip').onchange = e => setTips(e.target.checked); $('b-help').onclick = () => panel(HELP, 'wide'); $('panel-in').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { setQ(b.dataset.q); $('q-now').textContent = qNow(); $('panel-in').querySelectorAll('[data-q]').forEach(x => x.classList.toggle('sel', x === b)); }); $('v-m').oninput = e => SFX.setVolume('music', +e.target.value); $('v-s').oninput = e => SFX.setVolume('sfx', +e.target.value); $('b-full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => toast('這個視窗不允許全螢幕，請按 F11。')); };

// ---------- 十二夜 ----------
let G; const N3 = NUM, today = () => S.dates[G.day];   // G.day：已經過了幾個早上。第一夜是 0
const RUN = new Set(['f', 'asked', 'done_', 'lamp', 'lampUp', 'salted', 'handAsked', 'in', 'done', 'w', 'blind', 'ret', 'mir']);   // 不存檔的欄位
const save = () => store('louke3d_save', JSON.stringify({ ...G, g: undefined, ppl: Object.fromEntries(Object.entries(G.ppl).map(([k, p]) => [k, Object.fromEntries(Object.entries(p).filter(([a]) => !RUN.has(a)))])) }));
function loadSave() { try { const g = JSON.parse(store('louke3d_save') || 'null'); return g?.v === 1 && g.ppl && g.order ? g : null; } catch { return null; } }
const person = id => ({ id, fake: false, tell: null, dtell: null, st: 'out', night: 0, aff: 0, chat: 0, said: [], notes: [], secret: false, known: false });
function newGame(diff = 'normal') {
  passers.clear(); const R = DIFF[diff];
  const order = story.order(shuffle(Object.keys(P).filter(k => P[k].kind === 'guest')));
  const ppl = {}; for (const k of Object.keys(P)) ppl[k] = person(k); for (const k of ['afu', 'qin', 'yagu']) ppl[k].st = 'in';
  return { v: 1, day: 0, phase: 'night', order, ppl, diff, coins: R.coins, lock: R.lock, talisman: R.talisman, oil: R.oil, salt: R.salt, done: [], got: {}, freeChat: [], seen: [], ap: 0, half: 0, quests: {}, flags: {}, lovers: [], peach: 0 };
}
async function play(g) {
  truth.clear();
  passers.load(g); G = window.__G = story.setup(g); if (!st.hall) return; day.setG(G);
  for (;;) {
    if (G.phase === 'night') { save(); if (G.day >= NIGHTS - 1) return ending(await story.final()); await night(); const r = await deep(); if (r === true) return ending('massacre'); const pre = story.afterNight(G, r); G.day++; G.phase = 'day'; Object.assign(G, { ap: rule(G).ap - (G.tired ? 1 : 0), tired: 0, half: 0, got: {}, freeChat: [], seen: [] }); const pages = dawn(pre); if (G.over) { SFX.dawn(); await narrate(pages); return ending(G.over); } save(); day.prepare(G); SFX.dawn(); await narrate(pages); }
    else day.prepare(G);
    await day.run(G); $('hud').classList.remove('on'); hideDialog(); if (G.over) return ending(G.over); { const bye = passers.leave(G); if (bye.length) await narrate(bye); } if (G.day === NIGHTS - 2) await story.supper(); G.phase = 'night';
  }
}
const noticeHtml = () => `<h2>霜渡縣衙　告示</h2><p>近日畫皮作祟，混跡行旅之中，夜叩店門，假作投宿。</p><p>經仵作驗得，今夜畫皮者有破綻三端：</p><p class="rule">其一，${G.tells.eye.notice}</p><p class="rule">其二，${G.tells.hand.notice}</p><p class="rule">其三，${G.tells.doc.notice}</p><p>畫皮未必盡顯其形，凡見一端，即可斷之。</p><p class="note">${D.era}${today()}</p><div class="seal">霜渡<br>縣印</div><button class="ok" data-x>收起</button>`;
$('b-notice').onclick = () => G.phase === 'day' ? day.book() : panel(noticeHtml(), 'paper');
function docHtml(p) { const d = P[p.id].doc, b = p.fake && p.tell === 'doc' ? G.tells.doc.id : '', r = (a, v) => `<p><span>${a}</span>${v}</p>`; return `<h2>路　引</h2>${r('姓名', d.name)}${r('籍貫', d.from)}${r('年歲', d.age)}${r('面貌', b === 'face' ? d.faceBad : d.face)}${r('事由', d.purpose)}${r('簽發', D.era + (b === 'date' ? d.dateBad : d.date))}<p class="note">右給沿途關津，驗明放行。今日是${D.era}${today()}。</p><div class="seal ${b === 'seal' ? 'bad' : ''}">${d.seal.replace('\n', '<br>')}</div>${G.flags?.sealCopy ? `<p class="note">你對過韓捕快留下的拓本：${b === 'seal' ? '印文不對，這枚印是假的。' : '印文相符。'}</p>` : ''}<button class="ok" data-x>交還</button>`; }

async function night() {
  const n = G.day, come = story.tonight(G), ids = come.map(o => o.id), R = rule(G); Object.assign(G, { oil: R.oil + (G.buyOil || 0), salt: R.salt + (G.saltUp || 0) + (G.buySalt || 0), buyOil: 0, buySalt: 0, tells: { eye: rnd(D.tells.eye), hand: rnd(D.tells.hand), doc: rnd(D.tells.doc) } });
  G.g = come.map(o => { const p = G.ppl[o.id], old = o.ret && { notes: p.notes, aff: p.aff, said: p.said, chat: p.chat, secret: p.secret, how: p.how, first: p.first || p.night, died: 0, killed: 0, was: p.fake, returned: n + 1, back: null }; for (const k of ['back', 'swap', 'bag', 'clued', 'killed', 'told', 'endDay']) delete p[k]; return Object.assign(p, person(o.id), old || {}, { night: n + 1, ret: o.ret, asked: new Set() }); });
  const tl = ids.length ? story.roll(G, come) : null; for (const id of ids) { const t = tl(id); if (t !== undefined) makeFake(G.ppl[id], t); }   // null：三端破綻都不顯，只能靠鹽茶、問話和白天慢慢看
  (async () => { for (const i of ids) try { await loadActor(i, texCap()); } catch { } })();   // 一位一位先下載；真的要用時還沒好，叩門前會等
  SND.stop(); SND.where('none'); SFX.setDread(false); SFX.setAmbience('quiet'); SFX.setUnease(0); clearFigs(); st.street.setDoor(0); cur = st.street; V.shut({ cut: 1 }); $('hud').classList.remove('on');
  const nt = story.nightText(G); await narrate(n ? [`${today()}。第${N3[n]}夜。${nt ? '\n' + nt : ''}\n${ids.length ? '雨還沒有停，門外又傳來了腳步聲。' : '你在大門後面坐到半夜。'}`, ...(ids.length ? [] : [rnd(story.T.quiet) + '\n今晚，沒有人來叩門。'])] : [D.intro[0], D.intro[1], D.intro[2], D.intro[3], D.intro[4]]); if (!ids.length) return; $('b-notice').textContent = '看告示'; $('b-dusk').hidden = true; hud(0); $('hud').classList.add('on');
  await panel(noticeHtml(), 'paper'); SND.place('street'); auto.hold(2); await fade(0, 1);
  for (let i = 0; i < G.g.length; i++) await knock(G.g[i], i);
}
const hud = i => { $('h-info').textContent = `第${N3[G.day]}夜　${i + 1}／${G.g.length}`; $('h-items').textContent = `燈油 ${G.oil}　鹽 ${G.salt}`; };
async function knock(p, i) {
  clearFigs(); hud(i); st.street.setDoor(0); V.shut(); let a, w = setTimeout(() => say('', '雨聲裡，有腳步聲慢慢靠近。'), 1200); for (;;) { try { a = await loadActor(p.id, texCap()); break; } catch (e) { console.error(e); clearTimeout(w); await new Promise(r => { say('', '角色模型下載失敗，請檢查網路。'); acts([{ t: '重新下載', f: () => { acts([]); r(); } }]); }); } } clearTimeout(w); hideDialog();
  p.f = put(st.street.sc, a); a.group.position.set(0, 0, OUT); a.group.rotation.y = 0; a.glow(2.0); a.update(0, .5); p.h = a.headAt(new THREE.Vector3()).y; a.look = cp; a.lookMax = .9; auto.hold(1.5);
  await sleep(900); SFX.knock(); for (const d of [0, 320, 320]) setTimeout(() => shake = .03, d); await say('', '叩、叩、叩。', true); if (p.ret === 'ghost') { SFX.sting(); await say('', story.T.masterKnock.knock.replace(/\{n\}/g, P[p.id].name).replace('已經死了', p.was === '死在門外' ? '早就死在門外了' : '已經死了'), true); }
  SFX.door(); SND.one('gate', null, 0, 0, .5); V.guest(p, { k: 1.7 }); a.play('bow', 0); await tween(1.3, k => st.street.setDoor(k)); tween(Math.max(.3, a.len('bow') - 1.6), () => { }).then(() => { if (p.f === a && a.move === 'bow') a.play('idle', .5); }); const done = new Promise(r => p.done = r); door(p); say(P[p.id].name, story.knock(p)); truth.met(p); tip(p.ret ? 'back' : P[p.id].pass ? 'pass' : ['door', 'salt', 'sly'][i]); const open = await done; for (const k of ['door', 'salt', 'sly', 'back', 'pass']) closeTip(k); hideDialog(); lampOn = 0; a.eyes(0);
  if (open) { view([.72, 1.5, 1.7], [-.1, 1.15, -1], 40, { k: 1.8 }); await say('', `你拉開門閂。\n${P[p.id].name}跨過門檻，走進了歸雁樓。`, true); if (p.ret === 'ghost') await say('', story.T.masterKnock.admitted.split('\n').slice(1).join('\n') || story.T.masterKnock.admitted, true); hideDialog(); const v = Math.max(.6, ACTORS[p.id].pace * 1.35), D = 1.9; a.look = null; a.walk = v; await Promise.all([tween(D / v, k => { a.group.position.z = OUT + D * k; }, k => k), sleep(Math.max(300, D / v * 1000 - 900)).then(() => fade(1, .8))]); }
  else { a.look = cp; SFX.door(); V.shut({ k: 1.6 }); await tween(.9, k => st.street.setDoor(1 - k)); G.shut = (G.shut || 0) + 1; await say('', p.ret === 'ghost' ? story.T.masterKnock.refused : '你沒有開門。\n門外靜了很久，腳步聲才慢慢遠去。', true); if (p.ret === 'ghost') { p.st = 'dead'; const t = story.remember(); hideDialog(); if (t) await narrate([t]); } await fade(1, .5); }
  p.f = null; hideDialog(); clearFigs(); a.reset(); st.street.setDoor(0); V.shut({ cut: 1 }); if (i < G.g.length - 1) { await sleep(350); await fade(0, .8); }
}
function door(p) {
  const n = P[p.id].name; acts([{ t: '查看路引', f: async () => { await panel(docHtml(p), 'paper'); } }, { t: '查看雙手', f: () => hands(p) }, { t: '問話', f: () => ask(p) },
  p.lampUp ? { t: '放下燈', f: () => { p.lampUp = false; lampOn = 0; p.f.eyes(0); V.guest(p); door(p); } } : { t: p.lamp ? '再舉燈照臉' : `舉燈照臉（燈油 ${G.oil}）`, off: !p.lamp && !G.oil, f: () => lamp(p) }, { t: `奉鹽茶（鹽 ${G.salt}）`, off: p.salted || !G.salt, f: () => salt(p) }, ...(G.mirror || p.mir ? [{ t: p.mir ? '照銅鏡（照過了）' : '照銅鏡', off: p.mir || !G.mirror, f: async () => { acts([]); await errand.mirror(p); door(p); } }] : []), ...(dog.label() ? [{ ...dog.label(), f: async () => { await dog.sniff(p); V.guest(p); door(p); } }] : []),
  { t: '開門放行', c: 'yes', e: 1, f: () => sure(p, true) }, { t: '拒之門外', c: 'no', e: 1, f: () => sure(p, false) }]);
}
function sure(p, o) { acts([{ t: o ? `讓${P[p.id].name}進門` : `把${P[p.id].name}擋在門外`, c: o ? 'yes' : 'no', f: () => { p.in = o; p.st = o ? 'in' : 'refused'; p.lampUp = false; acts([]); p.done(o); } }, { t: '再想想', f: () => door(p) }]); say('', o ? '開了門，就不能反悔了。' : '雨很大。'); }
async function lamp(p) {
  const F = p.f; if (!p.lamp) { G.oil--; p.lamp = true; hud(G.g.indexOf(p)); } p.lampUp = true; SFX.lamp(); lampOn = 1; lampAt.set(0, p.h - .06, -.82); view([0, p.h + .02, -.42], [0, p.h - .15, OUT], 36, { k: 2.4, par: .8 }); acts([]);
  if (p.fake && p.tell === 'eye') { const t = G.tells.eye, c = t.color.map(c => (c / 255) ** 2.2), m = { iris: 0, slit: 1, blank: 2 }[t.mode]; tween(1.6, k => F.eyes(p.lampUp ? k : 0, c, m)); }
  await say('', P[p.id].blind ? '你把油燈湊近。白紗遮著她的眼睛，什麼也照不出來。' : '你把油燈湊近，火光照亮了那張臉。（移動滑鼠可以移動燈火）'); door(p);
}
async function salt(p) { G.salt--; p.salted = true; hud(G.g.indexOf(p)); acts([]); await say('', '你遞出一碗鹽茶。', true); if (p.fake && Math.random() < .7) await say(P[p.id].name, rnd(['……不渴。', '（接過碗，沒有喝，又遞了回來。）', '茶涼了。我不喝涼的。'])); else await say(P[p.id].name, rnd(['（一口氣喝乾）呼……活過來了。', '多謝掌櫃，鹹了點，不過暖和。', '（小口小口喝完了）謝謝。'])); door(p); }
function ask(p) { const bk = story.askBack(p); acts([...(bk ? [{ t: bk.q, off: p.asked.has('b'), f: async () => { p.asked.add('b'); acts([]); await say('掌櫃', '上回的事，你還記得嗎？'); await sleep(450); await say(P[p.id].name, bk.a()); ask(p); } }] : []), ...P[p.id].questions.map((q, i) => ({ t: q.q, off: p.asked.has(i), f: async () => { p.asked.add(i); acts([]); await say('掌櫃', q.q); await sleep(450); await say(P[p.id].name, p.fake ? q.fake : q.real); ask(p); } })), { t: '不問了', f: () => door(p) }]); }
async function hands(p) {
  acts([]); const d = P[p.id], mk = D.hand.marks[p.id], bad = p.fake && p.tell === 'hand', id = bad ? G.tells.hand.id : mk ? mk.img : 6, up = p.lampUp; p.lampUp = false; lampOn = 0; p.f.eyes(0); let m;
  try { m = await loadHands(d.hands, id); } catch { toast('手部模型下載失敗，請再試一次。'); return door(p); }
  await cut(() => { st.hands.sc.add(m); cur = st.hands; view([0, -.24, 2.75], [0, -.24, 0], 42, { cut: 1, par: 2.2 }); }); say('', `${d.name}把雙手伸到門前，攤在雨裡給你看。`);
  const back = { t: '收回目光', f: async () => { acts([]); await cut(() => { m.removeFromParent(); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); cur = st.street; V.guest(p, { cut: 1 }); }); door(p); say('', `${d.name}站在雨裡，等著你開口。`); } };
  const show = () => acts([{ t: '問這雙手', off: p.handAsked, f: async () => { p.handAsked = true; acts([]); await say('掌櫃', '你的手怎麼了？'); await sleep(400); let t; if (mk && (!bad || G.tells.hand.id === mk.tell)) t = p.fake ? mk.fake : mk.real; else if (bad) t = (D.hand.excuseBy[p.id] || {})[id] || D.hand.excuse[id]; else t = rnd(D.hand.plain); await say(d.name, t.replace(/\{n\}/g, d.name)); show(); } }, back]); show();
}
// 三更：畫皮太多就屠樓（回傳 true）；否則可能換掉一個活人、可能做噩夢
async function deep() {
  $('hud').classList.remove('on'); await fade(1, .3); await narrate([G.g.length ? '門外再也沒有腳步聲。\n你閂上門，吹熄了大堂的燈。' : '你閂上門，吹熄了大堂的燈。']); SND.where('hall', true); SND.one('geng', null, 0, 0, .55); await narrate(['三更。']); const F = fakesIn(G), guest = here(G).filter(p => P[p.id].kind === 'guest');
  if (F.length * 2 > here(G).length + 1) { await scare(rnd(F)); return true; }
  // 提燈巡樓：自己去看是什麼聲音；不去就照舊，隔天才知道
  acts([{ t: '提燈出去巡樓', c: 'yes', f: () => go1(1) }, { t: '關好房門，睡覺', f: () => go1(0) }]); let go1; const pick1 = new Promise(r => go1 = v => { acts([]); r(v); }); say('', '樓裡好像有動靜。\n要提著燈，出去看看嗎？'); const out = guest.length ? await pick1 : 0; hideDialog();
  let took = null, dead = null; if (out) { const r = await patrol.run(G); SFX.setAmbience('quiet'); if (r.lost) { took = r.lost; makeFake(took); took.swap = G.day + 1; } if (!took) { await narrate([r.saved ? `你回房躺下。\n今晚，有個人因為你還活著。` : '你回房躺下，把門閂推到底。\n雨下了一整夜。']); return r; } } else { const t = story.settle(G); if (t?.took) { took = t.took; makeFake(took); took.swap = G.day + 1; } else if (t?.dead) { dead = t.dead; SFX.sting(); await narrate([(G.plot.found ? story.T.plot.murder : story.T.plot.murder.replace('{r}', '樓上的哪間房')).replace('{r}', day.engine.PN[G.plot.room])]); } else for (const f of F) if (Math.random() < story.take(G) * .85 && !took) { const v = guest.filter(p => !p.fake); if (v.length) { took = rnd(v); makeFake(took); took.swap = G.day + 1; } } }
  if (dead) return { dead }; if (took) { SFX.sting(); await narrate(['三更時分，走廊上傳來拖行的聲音。\n有扇門開了，又關上。', '之後，什麼聲音也沒有了。']); } else if (guest.length) { const w = rnd(guest); await narrate([rnd(w.id === 'yagu' ? S.mute.nightQuiet : S.nightEvents).replace(/\{n\}/g, P[w.id].name)]); } else await narrate(['這一夜，歸雁樓很安靜。\n只有雨聲。']);
  G.dreamt ||= []; const pool = guest.filter(p => !G.dreamt.includes(p.id)).flatMap(p => p.fake ? [p, p, p] : [p]); if (pool.length && G.calm !== G.day && (G.uneasy === G.day || Math.random() < (F.length ? .8 : .4))) { const p = rnd(pool); G.dreamt.push(p.id); await narrate(['你睡著了。\n你做了一個夢。']); await scare(p); await narrate(['你猛地驚醒，渾身是汗。\n窗外只有雨聲。……只是夢吧？']); }
  return { took };
}
async function scare(p) {
  const a = await loadActor(p.id, day.texCap()), R0 = st.room, hd = new THREE.Vector3(); let fk = null; try { fk = await a.fake(); } catch (e) { console.error(e); } clearFigs(); put(R0.sc, a); fk?.set(1); a.group.rotation.y = 0; a.group.position.set(0, 0, -1.9); a.play(fk ? 'lurk' : 'idle', 0); a.update(0, .01); a.headAt(hd); const y0 = 1.74 - hd.y, x0 = -hd.x; a.group.position.set(x0, y0, -1.9); a.glow(.12); R0.cand = 1; R0.face.intensity = 0; R0.back.intensity = 5; a.group.visible = false; cur = R0; view([.25, 1.5, 2.9], [-.25, 1.5, 0], 38, { cut: 1, par: .7 }); SFX.setAmbience('quiet'); auto.hold(2); await fade(0, 1.4);
  const L = P[p.id].admittedFake.split('\n'); await say('', L[0], true); a.group.visible = true; view([0, 1.6, 1.75], [0, 1.62, 0], 38, { k: .5, par: .6 }); await tween(1.4, k => { R0.cand = 1 - .97 * k; }); await sleep(500);
  SFX.sting(); a.headAt(hd); const zz = -.24 - hd.z + a.group.position.z; tween(.2, k => { a.group.position.z = -1.9 + (zz + 1.9) * k; }); tween(.22, k => { post.U.red.value = k; R0.face.intensity = 5 * k; a.glow(.12 + 1.5 * k); }); post.U.glitch.value = 1; shake = .06; tween(1.1, k => post.U.glitch.value = 1 - k); view([0, 1.74, .62], [0, 1.68, 0], 38, { k: 5, par: .5 }); await sleep(1100); await say('', L.slice(1).join('\n') || L[0], true); hideDialog(); SFX.jolt(); await fade(1, .12); post.U.red.value = 0; R0.cand = 1; await sleep(700); clearFigs(); a.reset();
}
// 清晨：柴房、門外的人、房錢
function dawn(pre = []) {
  const pg = ['雞鳴。\n灶房的火生起來了，天亮了。', ...pre, ...errand.dawn(G), ...dog.dawn(G), ...story.dawn(G), ...truth.dawn(G)], n = p => P[p.id].name; for (const p of Object.values(G.ppl)) if (p.st === 'locked' && p.known) { p.st = 'taken'; G.coins += 150; G.lock++; pg.push(`縣衙一早來了人，把柴房裡的那張皮領走了。\n捕快留下賞銀 150 文，把銅鎖還給了你。`); }
  pg.push(...day.quest.lost(G)); const out = G.g.filter(p => p.st === 'refused'); for (let i = 0; i < out.length; i += 2) pg.push(out.slice(i, i + 2).map(p => `昨夜被你擋在門外的${n(p)}——\n${story.outside(p) || (p.fake ? P[p.id].refusedFake : P[p.id].refusedReal)}`).join('\n\n'));
  let cash = 0, paper = 0, k = 0; const say = [], lab = []; G.paid ||= {}; for (const p of here(G)) { if (P[p.id].kind !== 'guest') continue; const w = S.pay[p.id]; if (!w) { k++; p.fake ? paper += 80 : cash += 80; } else if (p.fake && w.fakeText) { say.push(w.fakeText.replace(/\{n\}/g, n(p))); note(p, w.fakeText.replace(/\{n\}/g, n(p))); } else if (!G.paid[p.id]) { G.paid[p.id] = 1; say.push(w.text.replace(/\{n\}/g, n(p)).replace(/（糧食 \+\d）/, '')); } else lab.push(n(p)); }
  if (lab.length) say.push(S.payRepeat.labor.replace('{l}', lab.join('、'))); for (let i = 0; i < say.length; i += 3) pg.push(say.slice(i, i + 3).join('\n')); G.coins += cash; G.paper = (G.paper || 0) + paper;
  pg.push((k ? `你在櫃台點收昨夜的房錢：${k} 位客人，共 ${cash + paper} 文。` + (paper ? `\n可是有 ${paper} 文……摸起來是紙做的。\n樓裡有人付的是冥錢。` : '\n每一枚都是真銅錢。') : '昨夜沒有付現錢的客人。') ); pg.push(...story.bills(G)); if (!G.over) pg.push(...story.rumor(G)); return pg;
}
// k：結局代號（story_data 的 endings）
async function ending(k) {
  clearTips(); const e = story.end(k, G), n = G.day; store('louke3d_save', ''); const all = Object.values(G.ppl).filter(p => p.night && P[p.id].kind === 'guest' && !P[p.id].pass).sort((a, b) => (a.first || a.night) - (b.first || b.night)), F = fakesIn(G), l = (e.bad && F.length ? [...shuffle([...F]), ...shuffle(here(G).filter(p => !p.fake))] : [...here(G)].sort((a, b) => (b.id === G.lover) - (a.id === G.lover) || b.aff - a.aff)).slice(0, 5); await fade(1, .5); if (!await truth.scene(k)) await loadHall(k === 'jailed' || k === 'seized' ? [] : l, e.bad, k === 'burned');
  for (const t of e.desc.split('\n').reduce((a, t, i) => (i % 2 ? a[a.length - 1] += '\n' + t : a.push(t), a), [])) await say('', t, true); hideDialog(); if (!e.bad) { const ep = day.quest.epilogues(G); if (ep.length) { SND.tune('town:credits:day'); await fade(1, .8); await narrate(ep); await fade(0, .8); } }
  const ok = p => p.fake ? !isIn(p) : ['in', 'left'].includes(p.st), tn = { eye: '破綻在眼睛', hand: '破綻在雙手', doc: '破綻在路引' }, fate = { in: '留在樓裡', refused: '擋在門外', expelled: '被你趕走', locked: '關在柴房', taken: '縣衙領走', dead: '死了', left: '離開了' }, good = all.filter(ok).length, tt = story.titles(G, k);
  await panel(`<h2>${e.title}</h2><p>${n >= NIGHTS - 1 && !e.bad ? '你撐過了十二夜。' : `你撐到了第${N3[Math.min(n, 11)]}夜。`}${all.length} 個人叩過門，你看對了 ${good} 個。　難度：${rule(G).n}</p>${tt.length ? `<p class="lb">${tt.map(t => `【${t.name}】${t.desc}`).join('<br>')}</p>` : ''}<div class="res">${all.map(p => `<div class="${ok(p) ? 'k' : 'x'}"><b>${esc(P[p.id].name)}</b><i>${p.fake ? (p.id === G.master ? '門主，' : '畫皮，') + (p.swap ? `第${N3[p.swap - 1]}夜在樓裡被換掉` : p.returned && !p.was ? '回來時已經不是本人' : tn[p.tell] || '三端破綻都沒有露') : '活人'}</i><em>${p.killed ? '被畫皮殺害' : fate[p.st]}</em></div>`).join('')}</div><div class="row"><button data-x>看完了</button></div>`, 'wide lock');
  acts([{ t: '重新開門', c: 'yes', f: () => begin(hideDialog) }, { t: '回主畫面', f: async () => { hideDialog(); await cut(title); } }]); $('dialog').classList.add('on', 'bare'); $('who').textContent = $('text').textContent = '';
}
let blaze = null, peekC; async function loadHall(l, dark, fire) { // fire：焚樓，用補光燈做跳動的火光
  clearFigs(); const H = st.hall; H.world.only('hall'); const sp = [[-.62, -.6, .05], [1.5, -2.6, -.2], [-2.6, -3.4, .25], [.45, -5.4, 0], [-1.35, -6.6, .1]]; H.setDay(0); for (let i = 0; i < l.length; i++) { const p = l[i], a = put(H.sc, await loadActor(p.id, day.texCap())); a.group.position.set(sp[i][0], 0, sp[i][1]); a.group.rotation.y = sp[i][2]; a.glow(dark ? 1.35 : 1.9); if (p.fake) { try { (await a.fake()).set(1); a.play('lurk', 0); a.look = cp; a.lookMax = 1.5; } catch (e) { console.error(e); } } a.update(0, Math.random() * 3); }
  if (blaze) { tw.delete(blaze); blaze = null; H.peek.intensity = 0; H.peek.distance = 2.6; H.peek.color.setHex(peekC); } if (fire) { const K = H.peek; peekC ??= K.color.getHex(); K.color.setHex(0xff7a2a); K.distance = 16; let t = 0; blaze = dt => { if (cur !== H || day.on) { tw.delete(blaze); blaze = null; K.intensity = 0; K.distance = 2.6; K.color.setHex(peekC); return; } t += dt; K.position.set(-1.2 + Math.sin(t * 1.7) * .3, 1.1 + Math.sin(t * 3.1) * .2, -3.6); K.intensity = 62 * (1 + Math.sin(t * 9) * .12 + Math.sin(t * 23) * .1 + Math.sin(t * 4.1) * .1); }; tw.add(blaze); SND.one('fire'); }
  H.dim = dark ? .5 : 1; cur = H; view([.6, 1.8, 3.5], [-.2, 1.05, -5], 46, { cut: 1, par: 1.6 }); SND.place('hall'); SND.tune(`town:${dark ? 'endTragic' : 'endSafe'}:day`); auto.hold(2); await fade(0, 1.2); view([.25, 1.7, 2.7], [-.1, .95, -5], 46, { k: .35, par: 1.6 });
}
const day = makeDay({ click, P, $, st, view, C, cp, cl, cam, tw, say, acts, sleep, SFX, toast, post, esc, narrate, panel, hideDialog, fade, tween, put, clearFigs, mats: () => M, quality: () => Q[qk], store, keep: f => figs.push(f), roomCap: () => qk === 'low' ? 2 : 3, setCur: s => cur = s, hold: s => auto.hold(s), drop: f => { figs = figs.filter(x => x !== f); }, jolt(v = 1) { post.U.glitch.value = v; shake = .05 * v; tween(1, k => post.U.glitch.value = v * (1 - k)); if (v < 1) return; post.U.red.value = .8; tween(1.4, k => post.U.red.value = .8 * (1 - k)); }, crowd: () => ({ low: 5, mid: 6, high: 7, ultra: 8 })[qk], texCap }); day.texCap = texCap; const patrol = makeNight(day.engine), story = day.engine.story = makeStory(day.engine, day.quest), truth = day.engine.truth = makeTruth(day.engine, day.quest), errand = day.engine.errand = makeErrand(day.engine, day.quest), civic = day.engine.civic = makeCivic(day.engine), dog = day.engine.dog = makeDog(day.engine); Object.assign(day.engine, { pass: passers, person: id => person(id) });

// ---------- 角色模型 ----------
let gal = null; const GP = { ...P, ...FOLK }, ids = Object.keys(GP), anyFig = id => loadActor(id);
async function gallery(i = 0) {
  cur = st.stage; $('gal').classList.add('on'); gal = { i, ry: 0, rx: 0, z: 1, fake: 0, auto: true }; SFX.setAmbience('quiet'); $('g-list').replaceChildren(...ids.map((id, n) => { const b = document.createElement('button'); b.textContent = GP[id].name; b.onclick = () => pick(n); return b; })); await showFig(i);
}
const pick = n => { n = (n + ids.length) % ids.length; return showFig(n); };
async function showFig(i) {
  i = (i + ids.length) % ids.length; gal.i = i; const id = ids[i]; [...$('g-list').children].forEach((b, n) => b.classList.toggle('sel', n === i)); $('g-list').children[i].scrollIntoView({ block: 'nearest' }); $('g-name').textContent = '載入中'; let f; try { f = await loadActor(id); } catch (e) { console.error(e); $('g-name').textContent = '下載失敗'; return; } if (!gal || gal.i !== i) return;
  gal.f?.fk?.reset(); clearFigs(); f.reset(); f.group.position.set(0, 0, 0); $('g-peel').disabled = false; $('g-bone').textContent = '看骨架'; st.stage.sc.add(f.group); figs.push(f); gal.bone = false; f.glow(2.1); $('g-acts').replaceChildren(...f.moves.map(([k, t]) => { const b = document.createElement('button'); b.textContent = t; b.dataset.m = k; b.onclick = () => doMove(k); return b; })); doMove('idle'); Object.assign(gal, { f, ry: -.35, rx: 0, auto: true, wire: false, tgt: 0 }); $('g-name').textContent = GP[id].name; $('g-full').textContent = GP[id].fullName; $('g-fake').hidden = $('g-peel').hidden = !P[id] && !GP[id].fk; $('g-tri').textContent = `${Math.round(f.tris / 1e3)}K 三角面`; $('g-fake').textContent = '現出畫皮'; $('g-wire').textContent = '看網格'; camGal();
}
function doMove(n) { const f = figs.find(f => f.actor); if (f?.fk?.time >= 0) { f.fk.reset(); f.fk.set(gal.tgt); $('g-peel').disabled = false; } f?.play(n); for (const b of $('g-acts').children) b.classList.toggle('sel', b.dataset.m === n); }
$('g-bone').onclick = () => { gal.bone = !gal.bone; gal.f.skeleton(gal.bone); $('g-bone').textContent = gal.bone ? '收起骨架' : '看骨架'; };
const camGal = () => { const F = gal.f, e = F ? (1 - F.meta.eyes[0][1] + F.low.len) * F.scale - .06 : 0, k = Math.min(1, Math.max(0, (1 - gal.z) / .55)), y = .82 + (e - .82) * k, d = 3.55 * gal.z; view([0, y + .12 + gal.rx, d], [0, y, 0], 34, { par: 0, k: 5, sway: 0 }); };
setInterval(() => { if (gal?.f && cur === st.stage) { if (gal.auto) gal.ry = Math.sin(T * .55) * .45; gal.f.group.rotation.y += (gal.ry - gal.f.group.rotation.y) * .12; const u = gal.f.U.uFake; u.value += (gal.tgt - u.value) * .035; if (Math.abs(gal.tgt - u.value) < .004) u.value = gal.tgt; if (gal.f.fk && !(gal.f.fk.time >= 0)) gal.f.fk.set(u.value); } }, 16);
{ let dr = null; const c = $('c'); c.addEventListener('pointerdown', e => { if (gal) { dr = [e.clientX, e.clientY, gal.f?.group.rotation.y || 0, gal.rx]; gal.auto = false; gal.ry = dr[2]; c.setPointerCapture(e.pointerId); } }); c.addEventListener('pointermove', e => { if (dr && gal) { gal.ry = dr[2] + (e.clientX - dr[0]) * .008; gal.rx = Math.max(-.5, Math.min(1.1, dr[3] + (e.clientY - dr[1]) * .005)); camGal(); } }); c.addEventListener('pointerup', () => dr = null); c.addEventListener('wheel', e => { if (gal) { gal.z = Math.max(.38, Math.min(1.25, gal.z * (1 + e.deltaY * .0009))); camGal(); } }, { passive: true }); }
$('g-prev').onclick = () => pick(gal.i - 1); $('g-next').onclick = () => pick(gal.i + 1); $('g-fake').onclick = async () => { const f = gal.f; if (f?.actor) { try { await f.fake(); } catch { toast('畫皮模型下載失敗，請再試一次。'); return; } if (gal?.f !== f) return; doMove(gal.tgt ? 'idle' : 'lurk'); } gal.tgt = gal.tgt ? 0 : 1; $('g-fake').textContent = gal.tgt ? '變回真人' : '現出畫皮'; if (gal.tgt) SFX.jolt(); }; $('g-peel').onclick = async () => { const f = gal.f; let k; $('g-peel').disabled = true; try { k = await f.fake(); } catch { $('g-peel').disabled = false; toast('畫皮模型下載失敗，請再試一次。'); return; } if (gal?.f !== f) return; doMove(''); $('g-peel').disabled = true; Object.assign(gal, { auto: false, ry: 0, rx: 0, z: .6, tgt: 1 }); f.U.uFake.value = 1; $('g-fake').textContent = '變回真人'; camGal(); SFX.sting(); setTimeout(() => k.time >= 0 && SFX.reveal(), 2300); await k.peel(st.stage.sc, true); $('g-peel').disabled = false; };
$('g-wire').onclick = () => { if (!gal.f) return; const w = gal.f.U.uWire; w.value = 1 - w.value; $('g-wire').textContent = w.value ? '看成品' : '看網格'; };
// 大堂試走：從目前看的角色開始，兩人一組輪流從堂底走到門口
let strollOn = 0; async function stroll() {
  const tk = ++strollOn; let at = gal?.i ?? 3, last = at; const pair = async n => { const l = [ids[n % ids.length], ids[(n + 1) % ids.length]], fs = []; for (const id of l) fs.push(await anyFig(id)); clearFigs(); for (const f of fs) { put(st.hall.sc, f); f.setFull(true); f.glow?.(1.9); f.group.position.set(-.62, 0, -40); } last = n % ids.length; }; $('gal').classList.remove('on'); await cut(async () => { gal.f?.reset(); gal = null; await pair(at); st.hall.setDay(0); st.hall.dim = 1; cur = st.hall; view([.55, 1.45, 2.9], [-.45, .95, -4], 42, { cut: 1, par: 2 }); SND.place('hall'); });
  acts([{ t: '回角色模型', f: async () => { strollOn++; hideDialog(); await cut(() => { clearFigs(); return gallery(last); }); } }]); $('dialog').classList.add('on', 'bare');
  const go1 = async (f, x0, z0, x1, z1, wait) => { f.group.position.set(x0, 0, z0); f.walk = 0; await sleep(wait); const D = Math.hypot(x1 - x0, z1 - z0), v = .8, yaw = Math.atan2(x1 - x0, z1 - z0); f.group.rotation.y = yaw; let d = 0; f.walk = v; await new Promise(r => { const g = dt => { d += dt * v * f.wk; const k = Math.min(1, d / D); f.group.position.set(x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k); if (k >= 1 || tk !== strollOn) { tw.delete(g); r(); } }; tw.add(g); }); f.walk = 0; if (tk === strollOn) await tween(.8, k => { f.group.rotation.y = yaw * (1 - k) + (x1 > -.5 ? .1 : .2) * k; }); };
  while (tk === strollOn) { const [a, b] = figs; if (!b) break; b.group.position.z = -40; await Promise.all([go1(a, -.75, -8.8, -.2, -.55, 300), go1(b, -.7, -9.55, -.95, -.95, 900)]); await sleep(5000); if (tk !== strollOn) break; await fade(1, .5); at += 2; await pair(at); if (tk !== strollOn) break; await fade(0, .6); }
}
$('g-hall').onclick = stroll;
$('g-back').onclick = () => cut(() => { gal.f?.reset(); gal = null; $('gal').classList.remove('on'); return title(); });

window.__lk = { passers, patrol, story, truth, errand, civic, dog, get M() { return M; }, stroll, get gal() { return gal; }, st, view, V, post, setQ, title, night, play, newGame, ending, day, auto, scare, get cam() { return cam; }, get figs() { return figs; }, gallery, showFig, put, clearFigs, P, lamp, get G() { return G; }, get cur() { return cur; }, set cur(v) { cur = v; }, C, rend, loadHall, deep, get q() { return [qm, qk, scale]; }, setG(g) { G = window.__G = g; } };
boot().catch(e => { console.error(e); $('load-t').textContent = '載入失敗：' + e.message + '。請重新整理再試一次。'; });
