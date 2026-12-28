// 門口攤開的雙手：原畫加深度圖做成的浮雕
import * as THREE from 'three';
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }), sheets = {};
export async function loadHands(set, id) {
  const im = await (sheets[set] ||= img(`art/hands_${set}.webp`).catch(e => { delete sheets[set]; throw e; }));
  const crop = (x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d', { willReadFrequently: w < 1000 }).drawImage(im, x, y, w, h, 0, 0, w, h); return c; };
  const t = new THREE.CanvasTexture(crop(0, (id - 1) * 900, 1600, 900)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const p = crop((id - 1) % 2 * 640, 5400 + ((id - 1) >> 1) * 360, 640, 360).getContext('2d').getImageData(0, 0, 640, 360).data, geo = new THREE.PlaneGeometry(3.2, 1.8, 400, 225), P = geo.attributes.position, U = geo.attributes.uv;
    let h = new Float32Array(640 * 360); for (let i = 0; i < h.length; i++) h[i] = p[i * 4] / 255;
  for (const [s, len, st, cnt] of [[1, 640, 640, 360], [640, 360, 1, 640], [1, 640, 640, 360], [640, 360, 1, 640]]) { const o = new Float32Array(h.length); for (let c = 0; c < cnt; c++) for (let i = 0; i < len; i++) { let a = 0; for (let k = -2; k <= 2; k++) a += h[c * st + Math.min(len - 1, Math.max(0, i + k)) * s]; o[c * st + i * s] = a / 5; } h = o; }
  for (let i = 0; i < P.count; i++) { const x = Math.min(639, U.getX(i) * 639 | 0), y = Math.min(359, (1 - U.getY(i)) * 359 | 0); P.setZ(i, h[y * 640 + x] * .25); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: .45, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .22 }));
  m.castShadow = m.receiveShadow = true; return m;
}
