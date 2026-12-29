// 從頭建模、帶骨架的角色（models/*.mdl，由 .glb 壓成）。對外介面跟 figure.js 的角色一致，所以展示頁和大堂都能直接用
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { readLods, addLods } from './lod.js';
import { loadModel } from './pack.js';
import { uniforms, patch, loadFake, attach, FIT } from './fake.js';

// 已有全新建模的角色：pace 走路動作本身的前進速度（公尺／秒）、eye 眼睛高度（由上往下）、bow 行禮的名稱、skin 膚色亮度、rim 膚色邊光、lit 衣服受場景燈光的比例、tint 衣服自發光的偏色（調色會把褐色推得很橘，先往冷色拉一點）
export const ACTORS = {
  afu: { pace: 0.636, eye: 0.2075, bow: '拱手行禮', skin: 0.62, rim: 1, lit: [.8, .8, .8] },
  su: { pace: 0.451, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.28, .46, .5] },
  shen: { pace: 0.569, eye: 0.1865, bow: '抱拳', skin: 0.52, rim: 0.3, lit: [.5, .55, .55] },
  ye: { pace: 0.436, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.42, .46, .46] },
  qin: { pace: 0.41, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.5, .5, .5] },
  wang: { pace: 0.451, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.5, .5, .48] },
  yagu: { pace: 0.444, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.42, .46, .5] },
  zhou: { pace: 0.599, eye: 0.0671, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  liu: { pace: 0.448, eye: 0.0556, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  mother: { pace: 0.435, eye: 0.1433, bow: '欠身', skin: 0.52, rim: 0.3, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  doctor: { pace: 0.590, eye: 0.0382, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  han: { pace: 0.655, eye: -0.0109, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.55, .55, .57] },
  yun: { pace: 0.460, eye: 0.1675, bow: '稽首', skin: 0.52, rim: 0.3, lit: [.4, .46, .46] },
  qian: { pace: 0.321, eye: 0.2548, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.46, .48, .52] },
  tou: { pace: 0.522, eye: 0.4636, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.80, .90, 1.0] },
  he: { pace: 0.447, eye: 0.0825, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  chen: { pace: 0.633, eye: 0.0709, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.80, .90, 1.0] },
  xiaoqi: { pace: 0.607, eye: 0.17, bow: '拱手', skin: 0.52, rim: 0.4, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  yu: { pace: 0.489, eye: 0.09, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.80, .92, 1.0] },
  wen: { pace: 0.391, eye: 0.0556, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.86, .94, 1.0] },
  zou: { pace: 0.406, eye: 0.0620, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.46, .50, .54], tint: [.88, .96, 1.06] },
  meng: { pace: 0.313, eye: 0.13, bow: '拱手', skin: 0.54, rim: 0.4, lit: [.46, .50, .52], tint: [.86, .94, 1.0] },
  heizi: { pace: 0.526, eye: 0.884, skin: 0.56, rim: 0.5, lit: [.60, .62, .62], tint: [.92, .97, 1.0] },
  pm: { pace: 0.534, eye: 0.06, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  pf: { pace: 0.404, eye: 0.09, bow: '欠身', skin: 0.52, rim: 0.3, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  py: { pace: 0.424, eye: 0.11, bow: '欠身', skin: 0.52, rim: 0.3, lit: [.42, .48, .5], tint: [.84, .95, 1.06] },
  gu: { pace: 0.429, eye: 0.1329, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] }
};
const LABEL = { 'wen:shake': '搖籤筒', dig: '掘土', 'meng:lamp': '提燈', startle: '一驚', pray: '合掌念禱', leaf: '翻戶籍', 'heizi:pet': '被摸頭', cold: '怕冷發抖', 'pm:cold': '搓手呵氣', sniff: '嗅聞', bark: '狂吠', lie: '趴著睡', hawk: '挑擔叫賣', shake: '搖撥浪鼓', offer: '請人看貨', fish: '坐著垂釣', pet: '摸魚鷹', idle: '站立', walk: '走路', run: '跑步', wave: '揮手', carry: '端茶', sweep: '掃地', sit: '坐下', fight: '出拳踢腿', jump: '跳躍', hold: '抱琵琶', play: '彈琵琶', dance: '起舞', cry: '拭淚', guard: '持劍戒備', slash: '揮劍', kick: '飛踢', cross: '抱胸', show: '捧繡繃', sew: '刺繡', grope: '摸索前行', listen: '側耳聽', carry2: '提刀拎蒜', chop: '剁菜', scold: '叉腰罵人', laugh: '捧腹大笑', read: '讀信', worry: '焦急張望', beg: '合掌懇求', write: '寫字', show2: '舉紙', sign: '比手語', fear: '害怕退縮',
  haul: '挑炭擔', palms: '看掌中炭灰', sweat: '抹汗', tip: '扶笠致意', warm: '蹲著烤火', fan: '展扇', tell: '拍醒木說書', stroke: '捋鬚沉吟', laugh2: '呵呵笑', lull: '哄孩子', look: '看顧孩子', shield: '護住孩子', cry2: '低頭落淚', pain: '撫胸嘆息', pulse: '把脈', grind: '搗藥', give: '遞藥包',
  rest: '按刀而立', draw: '拔刀', slash2: '劈刀', point: '指人喝問', whisk: '執拂塵', flick: '甩拂塵', seal: '結印', talis: '持符念咒', lamp: '提燈', lwalk: '提燈夜行', peer: '湊燈細看', thread: '穿針', hold2: '捧碗', beg3: '舉碗討食', eat: '喝碗底', whistle: '吹木鳥哨', hop: '蹦蹦跳跳', fly: '張臂學飛', squat: '蹲看螞蟻',
  sack: '扛鹽袋', swalk: '扛鹽走路', count: '撥算盤', rub: '搓手陪笑', wipe: '擦臉', fear2: '抱頭發抖', beg2: '跪地求饒', look2: '驚慌張望', sneak: '躡手躡腳', carve: '雕木獅', scarve: '坐著雕刻', view: '舉遠端詳', blow: '吹木屑', back: '捶背' };
// 立繪式打光：左上主光、右側冷色邊光，乘在貼圖自發光上，任何場景都看得清楚
const key = (m, k, r = 1, U, id) => { m.onBeforeCompile = s => { patch(s, U, m.name === 'skin' ? 'skin' : m.name, id); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `{ float kd = dot(normal, normalize(vec3(-.62, .5, .6))), rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.) * smoothstep(-.1, .7, normal.x);
      totalEmissiveRadiance = totalEmissiveRadiance * ${k.toFixed(2)} * (.10 + 1.05 * smoothstep(-.1, 1., kd)) + emissive.r * vec3(.006, .05, .045) * rim * ${r.toFixed(2)}; }
    #include <lights_physical_fragment>`); }; m.customProgramCacheKey = () => `${id}|${m.name}|${k}|${r}`; };
const cache = {}, done = {};
// 貼圖直接由檔案內的位元組解碼，不經過 blob 網址
const texPlugin = cap => parser => ({ name: 'direct_texture', loadTexture: async i => { const j = parser.json, d = j.images[j.textures[i].source], b = await parser.getDependency('bufferView', d.bufferView); let im = await createImageBitmap(new Blob([b], { type: d.mimeType })); if (cap && im.width > cap) { const s = await createImageBitmap(im, { resizeWidth: cap, resizeHeight: Math.round(im.height * cap / im.width), resizeQuality: 'high' }); im.close(); im = s; } const t = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; parser.associations.set(t, { textures: i }); return t; } });

// 大堂同時會有好幾位，貼圖縮到 cap 省顯示記憶體；展示頁不縮。太久沒看、也不在場景中的先放掉
const used = [];
export function loadActor(id, cap = 0) {
  const k = id + '@' + cap; if (used.includes(k)) used.splice(used.indexOf(k), 1); used.push(k);
  for (const o of used.slice(0, -8)) if (done[o] && !done[o].group.parent) { done[o].dispose(); delete done[o]; delete cache[o]; used.splice(used.indexOf(o), 1); }
  return cache[k] ??= build(id, cap).then(a => done[k] = a).catch(e => { delete cache[k]; throw e; });
}
// 遠近精細度：近看用全部的面，超過 LOD.near 公尺用中等，影子和地面倒影用最少的面
// 過路客共用模型：ACTORS[id].src 是檔名
export const srcOf = id => ACTORS[id]?.src || id;
export const LOD = { near: 3.2, cam: null };
const wp = new THREE.Vector3(), QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QC = new THREE.Quaternion(), EE = new THREE.Euler();
// 走路用的替代動作（端著盤子、扛著鹽、提著燈……）與它的步速
export const GAIT = { afu: { carry: .62 }, he: { swalk: .39 }, qian: { lwalk: .29 }, zhou: { haul: .47 }, heizi: { run: 1.9 } };
async function build(id, cap) {
  const src = srcOf(id);
  const lodp = readLods(src).catch(() => null), g = await new GLTFLoader().register(texPlugin(cap)).parseAsync(await loadModel(src), ''), group = new THREE.Group(), body = g.scene, mats = [], meshes = [], U = {}, FU = uniforms(), fit = FIT[src]; FU.uS.value.set(fit[0], fit[1], fit[2], fit[3]); FU.uGe.value.set(fit[4], fit[5]); let tris = 0;
  group.add(body); if (ACTORS[id].h) body.scale.setScalar(ACTORS[id].h); for (const k of ['uFake', 'uWire', 'uFoot', 'uSelf']) U[k] = { value: 0 };
  body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = cap === 0; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.7); tris += o.geometry.index.count / 3; meshes.push(o); mats.push(o.material); o.material.emissiveMap = o.material.map; key(o.material, o.material.name === 'skin' ? ACTORS[id].skin : 1, o.material.name === 'skin' ? ACTORS[id].rim : 1, FU, src); if (o.material.name === 'skin') o.material.color.setRGB(.7, .55, .42); else o.material.color.setRGB(...ACTORS[id].lit); } });
  const lodx = await lodp; for (const m of meshes) {
    const lod = addLods(m.geometry, lodx, meshes.indexOf(m)), use = (g, i) => { g.drawRange.start = lod[i][0]; g.drawRange.count = lod[i][1]; }; await new Promise(r => setTimeout(r));
    m.userData.full = lod[0][1]; m.onBeforeRender = (r, sc, c, g) => use(g, a.solid ? 0 : c !== LOD.cam && LOD.cam ? 2 : wp.setFromMatrixPosition(m.matrixWorld).distanceTo(c.position) > LOD.near ? 1 : 0); m.onBeforeShadow = (r, o, c, sc, g) => use(g, a.solid ? 0 : 2);
  }
  const bones = []; body.traverse(o => { if (o.isBone && o.parent?.isBone && !/^(tray|broom|stool|pipa|sword|hoop|needle|cleaver|garlic|block|letter|paper|pen|lid|hips|pole|bask|packet|mortar|pestle|baby|lamp|whisk|talis|fan|clap|bird|bowl|sack|abacus|rag|knife|lion|box|drum|rod|creel|tube|papers|shovel)/.test(o.name)) bones.push(o); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bones.length * 6), 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffa040, depthTest: false })); lines.frustumCulled = false; lines.renderOrder = 9; lines.visible = false; group.add(lines);
  const mix = new THREE.AnimationMixer(body), acts = Object.fromEntries(g.animations.map(c => [c.name, mix.clipAction(c)])), v = new THREE.Vector3(); let now = null, walk = 0;
  const B = n => body.getObjectByName(n), hd = B('head'), nk = B('neck'), chain = []; for (let b = nk.parent; b?.isBone; b = b.parent) chain.unshift(b);
  // 在角色自己的座標系裡，把脖子和頭多轉一點（yaw 左右、pitch 上下）
  const lids = ['lidL', 'lidR'].map(B).filter(Boolean).map(b => [b, b.position.clone()]); let shutK = 0; const shutZ = lids.map(([b, p]) => { const t = g.animations.find(c => c.name === 'idle')?.tracks.find(t => t.name === b.name + '.position'); let z = p.z; if (t) for (let i = 2; i < t.values.length; i += 3) z = Math.max(z, t.values[i]); return z; });
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(); let turned = false; const turn = (b, up, y, p) => { QB.setFromEuler(EE.set(p, y, 0, 'YXZ')); QC.copy(up).invert(); b.quaternion.premultiply(up).premultiply(QB).premultiply(QC); };
  const a = {
    group, U, tris, moves: g.animations.map(c => [c.name, c.name === 'bow' ? ACTORS[id].bow : LABEL[src + ':' + c.name] ?? LABEL[c.name] ?? c.name]).filter(m => m[0] !== 'dead'), actor: true, id, solid: cap === 0, look: null, lookMax: 1.05, ly: 0, lp: 0, low: { len: .6 }, full: true, scale: .95, wk: 1, meta: { w: 1, h: 1.6, eyes: [[.5, ACTORS[id].eye]] }, bones,
    skinLight: ACTORS[id].skin, fullCount: m => m.userData.full, addClip(c) { acts[c.name] = mix.clipAction(c); if (c.once) { acts[c.name].setLoop(THREE.LoopOnce); acts[c.name].clampWhenFinished = true; } },
    // 燈火照眼睛：k 強度、rgb 顏色、mode 0 泛赤／1 豎瞳／2 全白。亮著的時候不眨眼
    eyes(k, rgb, mode) { if (rgb) FU.uGl.value.set(...rgb, k); else FU.uGl.value.w = k; if (mode !== undefined) FU.uGm.value = mode; },
    // 閉著眼睡覺：1 閉上、0 照常眨眼、-1 一直睜著
    shut(k) { shutK = k; },
    // 畫皮的臉和動作：第一次用到才下載
    async fake() { if (a.fk) return a.fk; const D = await loadFake(src), sk = meshes.find(m => m.material.name === 'skin'); return a.fk ??= attach(a, D, { body, skin: sk, U: FU, skel: sk.skeleton, bone: n => body.getObjectByName(n) }); }, fk: null,
    play(n, fade = .28) { if (now === n || !acts[n]) return; const next = acts[n].reset(); next.timeScale = 1; next.play(); if (now) next.crossFadeFrom(acts[now], fade, false); now = n; },
    get move() { return now; }, get walk() { return walk; }, set walk(s) { walk = s; a.play(s ? 'walk' : 'idle'); if (s) acts.walk.timeScale = s / ACTORS[id].pace; },
    gait(n, s) { walk = s; a.play(n); acts[n].timeScale = s / (GAIT[src]?.[n] ?? ACTORS[id].pace); },
    seated: n => { const c = g.animations.find(c => c.name === n), t = c?.tracks.find(t => t.name === 'stool.scale'); return !!t && t.values[0] > .5; },
    len: n => acts[n]?.getClip().duration ?? 0,
    shadow(on) { for (const m of meshes) m.castShadow = on; },
    headAt(o) { group.updateMatrixWorld(true); return hd.getWorldPosition(o).setY(o.y + .075); },
    skeleton(on) { lines.visible = on; for (const m of mats) { m.transparent = on; m.opacity = on ? .45 : 1; m.needsUpdate = true; } },
    reset() { mix.stopAllAction(); now = null; walk = 0; a.play('idle', 0); a.look = null; a.ly = a.lp = 0; a.lookMax = 1.05; a.shadow(true); a.eyes(0); a.shut(0); group.rotation.set(0, 0, 0); group.visible = true; a.fk?.reset(); a.skeleton(false); U.uWire.value = 0; body.rotation.set(0, 0, 0); },
    setFull: () => true, setHeight() {},
    dispose() { mix.stopAllAction(); lg.dispose(); lines.material.dispose(); body.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.skeleton?.dispose(); } }); for (const m of mats) { m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); } },
    glow(k) { const c = ACTORS[id].tint; for (const m of mats) if (c && m.name !== 'skin') m.emissive?.setRGB(c[0] * k, c[1] * k, c[2] * k); else m.emissive?.setScalar(k); },
    update(T, dt) { if (turned) { nk.quaternion.copy(q0); hd.quaternion.copy(q1); } mix.update(dt); if (FU.uGl.value.w > .02 || shutK < 0) for (const [b, p] of lids) b.position.copy(p); else if (shutK > 0) lids.forEach(([b, p], i) => { b.position.copy(p); b.position.z = shutZ[i]; }); q0.copy(nk.quaternion); q1.copy(hd.quaternion); turned = false;   // 動作沒變的骨頭，mixer 不會重寫，所以加上去的轉頭要先還原
      let ty = 0, tp = 0; if (a.look) { group.worldToLocal(v.copy(a.look)); const h = Math.hypot(v.x, v.z), y = Math.atan2(v.x, v.z); if (Math.abs(y) < a.lookMax + .9 && h > .2) { ty = Math.max(-a.lookMax, Math.min(a.lookMax, y)); tp = Math.max(-.35, Math.min(.35, Math.atan2(hd.matrixWorld.elements[13] + .07 - v.y, h) * .7)); } }
      const k = 1 - Math.exp(-dt * (a.lookK ?? 5)); a.ly += (ty - a.ly) * k; a.lp += (tp - a.lp) * k;
      if (Math.abs(a.ly) + Math.abs(a.lp) > .004) { turned = true; QA.identity(); for (const b of chain) QA.multiply(b.quaternion); turn(nk, QA, a.ly * .4, a.lp * .4); QA.multiply(nk.quaternion); turn(hd, QA, a.ly * .6, a.lp * .6); }
      if (a.fk?.time >= 0) { group.updateMatrixWorld(true); a.fk.update(dt); } for (const m of mats) m.wireframe = U.uWire.value > .5; if (lines.visible) { group.updateMatrixWorld(true); const p = lg.attributes.position; bones.forEach((b, i) => { b.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2, v.x, v.y, v.z); b.parent.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2 + 1, v.x, v.y, v.z); }); p.needsUpdate = true; } }
  };
  a.reset(); return a;
}
