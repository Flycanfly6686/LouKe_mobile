// 從頭建模、帶骨架的角色（models/*.glb）。對外介面跟 figure.js 的角色一致，所以展示頁和大堂都能直接用
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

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
  gu: { pace: 0.429, eye: 0.1329, bow: '拱手', skin: 0.56, rim: 0.5, lit: [.42, .48, .5], tint: [.84, .95, 1.06] }
};
const LABEL = { idle: '站立', walk: '走路', run: '跑步', wave: '揮手', carry: '端茶', sweep: '掃地', sit: '坐下', fight: '出拳踢腿', jump: '跳躍', hold: '抱琵琶', play: '彈琵琶', dance: '起舞', cry: '拭淚', guard: '持劍戒備', slash: '揮劍', kick: '飛踢', cross: '抱胸', show: '捧繡繃', sew: '刺繡', grope: '摸索前行', listen: '側耳聽', carry2: '提刀拎蒜', chop: '剁菜', scold: '叉腰罵人', laugh: '捧腹大笑', read: '讀信', worry: '焦急張望', beg: '合掌懇求', write: '寫字', show2: '舉紙', sign: '比手語', fear: '害怕退縮',
  haul: '挑炭擔', palms: '看掌中炭灰', sweat: '抹汗', tip: '扶笠致意', warm: '蹲著烤火', fan: '展扇', tell: '拍醒木說書', stroke: '捋鬚沉吟', laugh2: '呵呵笑', lull: '哄孩子', look: '看顧孩子', shield: '護住孩子', cry2: '低頭落淚', pain: '撫胸嘆息', pulse: '把脈', grind: '搗藥', give: '遞藥包',
  rest: '按刀而立', draw: '拔刀', slash2: '劈刀', point: '指人喝問', whisk: '執拂塵', flick: '甩拂塵', seal: '結印', talis: '持符念咒', lamp: '提燈', lwalk: '提燈夜行', peer: '湊燈細看', thread: '穿針', hold2: '捧碗', beg3: '舉碗討食', eat: '喝碗底', whistle: '吹木鳥哨', hop: '蹦蹦跳跳', fly: '張臂學飛', squat: '蹲看螞蟻',
  sack: '扛鹽袋', swalk: '扛鹽走路', count: '撥算盤', rub: '搓手陪笑', wipe: '擦臉', fear2: '抱頭發抖', beg2: '跪地求饒', look2: '驚慌張望', sneak: '躡手躡腳', carve: '雕木獅', scarve: '坐著雕刻', view: '舉遠端詳', blow: '吹木屑', back: '捶背' };
// 立繪式打光：左上主光、右側冷色邊光，乘在貼圖自發光上，任何場景都看得清楚
const key = (m, k, r = 1) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float kd = dot(normal, normalize(vec3(-.62, .5, .6))), rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.) * smoothstep(-.1, .7, normal.x);
      totalEmissiveRadiance = totalEmissiveRadiance * ${k.toFixed(2)} * (.10 + 1.05 * smoothstep(-.1, 1., kd)) + emissive.r * vec3(.006, .05, .045) * rim * ${r.toFixed(2)}; }`); }; };
const cache = {}, done = {};
// 貼圖直接由檔案內的位元組解碼，不經過 blob 網址
const texPlugin = parser => ({ name: 'direct_texture', loadTexture: async i => { const j = parser.json, d = j.images[j.textures[i].source], b = await parser.getDependency('bufferView', d.bufferView), t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: d.mimeType }))); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; parser.associations.set(t, { textures: i }); return t; } });

// 最多留六位在記憶體裡，太久沒看、也不在場景中的先放掉
const used = [];
export function loadActor(id) {
  if (used.includes(id)) used.splice(used.indexOf(id), 1); used.push(id);
  for (const o of used.slice(0, -6)) if (done[o] && !done[o].group.parent) { done[o].dispose(); delete done[o]; delete cache[o]; used.splice(used.indexOf(o), 1); }
  return cache[id] ??= build(id).then(a => done[id] = a).catch(e => { delete cache[id]; throw e; });
}
async function build(id) {
  const g = await new GLTFLoader().register(texPlugin).loadAsync(`models/${id}.glb`), group = new THREE.Group(), body = g.scene, mats = [], U = {}; let tris = 0;
  group.add(body); for (const k of ['uFake', 'uWire', 'uFoot', 'uSelf']) U[k] = { value: 0 };
  body.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; mats.push(o.material); o.material.emissiveMap = o.material.map; key(o.material, o.material.name === 'skin' ? ACTORS[id].skin : 1, o.material.name === 'skin' ? ACTORS[id].rim : 1); if (o.material.name === 'skin') o.material.color.setRGB(.7, .55, .42); else o.material.color.setRGB(...ACTORS[id].lit); tris += o.geometry.index.count / 3; } });
  const bones = []; body.traverse(o => { if (o.isBone && o.parent?.isBone && !/^(tray|broom|stool|pipa|sword|hoop|needle|cleaver|garlic|block|letter|paper|pen|lid|hips|pole|bask|packet|mortar|pestle|baby|lamp|whisk|talis|fan|clap|bird|bowl|sack|abacus|rag|knife|lion)/.test(o.name)) bones.push(o); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bones.length * 6), 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffa040, depthTest: false })); lines.frustumCulled = false; lines.renderOrder = 9; lines.visible = false; group.add(lines);
  const mix = new THREE.AnimationMixer(body), acts = Object.fromEntries(g.animations.map(c => [c.name, mix.clipAction(c)])), v = new THREE.Vector3(); let now = null, walk = 0;
  const a = {
    group, U, tris, moves: g.animations.map(c => [c.name, c.name === 'bow' ? ACTORS[id].bow : LABEL[c.name] ?? c.name]), actor: true, low: { len: .6 }, full: true, scale: .95, wk: 1, meta: { w: 1, h: 1.6, eyes: [[.5, ACTORS[id].eye]] }, bones,
    play(n, fade = .28) { if (now === n) return; const next = acts[n].reset(); next.timeScale = 1; next.play(); if (now) next.crossFadeFrom(acts[now], fade, false); now = n; },
    get move() { return now; }, get walk() { return walk; }, set walk(s) { walk = s; a.play(s ? 'walk' : 'idle'); if (s) acts.walk.timeScale = s / ACTORS[id].pace; },
    skeleton(on) { lines.visible = on; for (const m of mats) { m.transparent = on; m.opacity = on ? .45 : 1; m.needsUpdate = true; } },
    reset() { mix.stopAllAction(); now = null; walk = 0; a.play('idle', 0); a.skeleton(false); U.uWire.value = 0; body.rotation.set(0, 0, 0); },
    setFull: () => true, setHeight() {},
    dispose() { mix.stopAllAction(); lg.dispose(); lines.material.dispose(); body.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.skeleton?.dispose(); } }); for (const m of mats) { m.map?.dispose(); m.normalMap?.dispose(); m.roughnessMap?.dispose(); m.dispose(); } },
    glow(k) { const c = ACTORS[id].tint; for (const m of mats) if (c && m.name !== 'skin') m.emissive?.setRGB(c[0] * k, c[1] * k, c[2] * k); else m.emissive?.setScalar(k); },
    update(T, dt) { mix.update(dt); for (const m of mats) m.wireframe = U.uWire.value > .5; if (lines.visible) { group.updateMatrixWorld(true); const p = lg.attributes.position; bones.forEach((b, i) => { b.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2, v.x, v.y, v.z); b.parent.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2 + 1, v.x, v.y, v.z); }); p.needsUpdate = true; } }
  };
  a.reset(); return a;
}
