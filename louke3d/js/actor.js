// 從頭建模、帶骨架的角色（models/*.glb）。對外介面跟 figure.js 的角色一致，所以展示頁和大堂都能直接用
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

// 已有全新建模的角色：pace 走路動作本身的前進速度（公尺／秒）、eye 眼睛高度（由上往下）、bow 行禮的名稱、skin 膚色亮度、rim 膚色邊光、lit 衣服受場景燈光的比例
export const ACTORS = {
  afu: { pace: 0.636, eye: 0.2075, bow: '拱手行禮', skin: 0.62, rim: 1, lit: [.8, .8, .8] },
  su: { pace: 0.451, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.28, .46, .5] },
  shen: { pace: 0.569, eye: 0.1865, bow: '抱拳', skin: 0.52, rim: 0.3, lit: [.5, .55, .55] },
  ye: { pace: 0.436, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.42, .46, .46] },
  qin: { pace: 0.41, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.5, .5, .5] },
  wang: { pace: 0.451, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.5, .5, .48] },
  yagu: { pace: 0.444, eye: 0.1865, bow: '萬福禮', skin: 0.52, rim: 0.3, lit: [.42, .46, .5] }
};
const LABEL = { idle: '站立', walk: '走路', run: '跑步', wave: '揮手', carry: '端茶', sweep: '掃地', sit: '坐下', fight: '出拳踢腿', jump: '跳躍', hold: '抱琵琶', play: '彈琵琶', dance: '起舞', cry: '拭淚', guard: '持劍戒備', slash: '揮劍', kick: '飛踢', cross: '抱胸', show: '捧繡繃', sew: '刺繡', grope: '摸索前行', listen: '側耳聽', carry2: '提刀拎蒜', chop: '剁菜', scold: '叉腰罵人', laugh: '捧腹大笑', read: '讀信', worry: '焦急張望', beg: '合掌懇求', write: '寫字', show2: '舉紙', sign: '比手語', fear: '害怕退縮' };
// 立繪式打光：左上主光、右側冷色邊光，乘在貼圖自發光上，任何場景都看得清楚
const key = (m, k, r = 1) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    { float kd = dot(normal, normalize(vec3(-.62, .5, .6))), rim = pow(1. - max(0., dot(normal, normalize(vViewPosition))), 3.) * smoothstep(-.1, .7, normal.x);
      totalEmissiveRadiance = totalEmissiveRadiance * ${k.toFixed(2)} * (.10 + 1.05 * smoothstep(-.1, 1., kd)) + emissive.r * vec3(.006, .05, .045) * rim * ${r.toFixed(2)}; }`); }; };
const cache = {};
// 貼圖直接由檔案內的位元組解碼，不經過 blob 網址
const texPlugin = parser => ({ name: 'direct_texture', loadTexture: async i => { const j = parser.json, d = j.images[j.textures[i].source], b = await parser.getDependency('bufferView', d.bufferView), t = new THREE.Texture(await createImageBitmap(new Blob([b], { type: d.mimeType }))); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; parser.associations.set(t, { textures: i }); return t; } });

export const loadActor = id => cache[id] ??= build(id).catch(e => { delete cache[id]; throw e; });
async function build(id) {
  const g = await new GLTFLoader().register(texPlugin).loadAsync(`models/${id}.glb`), group = new THREE.Group(), body = g.scene, mats = [], U = {}; let tris = 0;
  group.add(body); for (const k of ['uFake', 'uWire', 'uFoot', 'uSelf']) U[k] = { value: 0 };
  body.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; mats.push(o.material); o.material.emissiveMap = o.material.map; key(o.material, o.material.name === 'skin' ? ACTORS[id].skin : 1, o.material.name === 'skin' ? ACTORS[id].rim : 1); if (o.material.name === 'skin') o.material.color.setRGB(.7, .55, .42); else o.material.color.setRGB(...ACTORS[id].lit); tris += o.geometry.index.count / 3; } });
  const bones = []; body.traverse(o => { if (o.isBone && o.parent?.isBone && !/^(tray|broom|stool|pipa|sword|hoop|needle|cleaver|garlic|block|letter|paper|pen|lid|hips)/.test(o.name)) bones.push(o); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bones.length * 6), 3)); const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffa040, depthTest: false })); lines.frustumCulled = false; lines.renderOrder = 9; lines.visible = false; group.add(lines);
  const mix = new THREE.AnimationMixer(body), acts = Object.fromEntries(g.animations.map(c => [c.name, mix.clipAction(c)])), v = new THREE.Vector3(); let now = null, walk = 0;
  const a = {
    group, U, tris, moves: g.animations.map(c => [c.name, c.name === 'bow' ? ACTORS[id].bow : LABEL[c.name] ?? c.name]), actor: true, low: { len: .6 }, full: true, scale: .95, wk: 1, meta: { w: 1, h: 1.6, eyes: [[.5, ACTORS[id].eye]] }, bones,
    play(n, fade = .28) { if (now === n) return; const next = acts[n].reset(); next.timeScale = 1; next.play(); if (now) next.crossFadeFrom(acts[now], fade, false); now = n; },
    get move() { return now; }, get walk() { return walk; }, set walk(s) { walk = s; a.play(s ? 'walk' : 'idle'); if (s) acts.walk.timeScale = s / ACTORS[id].pace; },
    skeleton(on) { lines.visible = on; for (const m of mats) { m.transparent = on; m.opacity = on ? .45 : 1; m.needsUpdate = true; } },
    reset() { mix.stopAllAction(); now = null; walk = 0; a.play('idle', 0); a.skeleton(false); U.uWire.value = 0; body.rotation.set(0, 0, 0); },
    setFull: () => true, setHeight() {},
    glow(k) { for (const m of mats) { m.emissive?.setScalar(k); } },
    update(T, dt) { mix.update(dt); for (const m of mats) m.wireframe = U.uWire.value > .5; if (lines.visible) { group.updateMatrixWorld(true); const p = lg.attributes.position; bones.forEach((b, i) => { b.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2, v.x, v.y, v.z); b.parent.getWorldPosition(v); group.worldToLocal(v); p.setXYZ(i * 2 + 1, v.x, v.y, v.z); }); p.needsUpdate = true; } }
  };
  a.reset(); return a;
}
