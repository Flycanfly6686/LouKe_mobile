// 產生遠近精細度：models/ID.glb → models/lod/ID.bin（只有索引，頂點共用原檔）
// 需要 npm 套件 meshoptimizer（只在製作時用）：MESHOPT=套件資料夾 node build_lod.mjs [角色…]
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const pk = process.env.MESHOPT || 'node_modules/meshoptimizer', { MeshoptSimplifier: S, MeshoptEncoder: E } = await import(pathToFileURL(path.resolve(pk, 'index.js'))); await S.ready; await E.ready;
const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '../models'), ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(D).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)); fs.mkdirSync(D + '/lod', { recursive: true });
const LV = [[.24, .012, ['Prune']], [.05, .05, ['Prune', 'Permissive']]]; let sum = 0;
for (const id of ids) {
  const b = fs.readFileSync(`${D}/${id}.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), base = 28 + n, acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], o = base + (v.byteOffset || 0) + (a.byteOffset || 0), k = { SCALAR: 1, VEC3: 3 }[a.type], T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType]; if (v.byteStride && v.byteStride !== k * T.BYTES_PER_ELEMENT) throw Error('交錯排列'); return new T(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + a.count * k * T.BYTES_PER_ELEMENT)); };
  const out = [], log = [], pr = j.meshes.flatMap(m => m.primitives); for (const p of pr) { const I = Uint32Array.from(acc(p.indices)), V = acc(p.attributes.POSITION); for (const [r, e, f] of LV) { let [o] = S.simplify(I, V, 3, Math.max(60, Math.floor(I.length * r / 3) * 3), e, f); o = Uint32Array.from(o); const [rm] = E.reorderMesh(o, true, true), inv = new Uint32Array(rm.length); rm.forEach((x, v) => { if (x !== 0xffffffff) inv[x] = v; }); o = o.map(x => inv[x]);   // 只要三角面的順序，頂點編號要換回原來的
      const c = E.encodeIndexBuffer(new Uint8Array(o.buffer), o.length, 4); out.push([o.length, c]); log.push(`${I.length / 3 | 0}→${o.length / 3 | 0}`); } }
  const head = new Uint32Array(1 + out.length * 2); head[0] = out.length; out.forEach(([n, c], i) => { head[1 + i * 2] = n; head[2 + i * 2] = c.length; }); const f = Buffer.concat([Buffer.from(head.buffer), ...out.map(o => Buffer.from(o[1]))]); fs.writeFileSync(`${D}/lod/${id}.bin`, f); sum += f.length; console.log(id, f.length, log.join(' '));
}
console.log('合計', (sum / 1e6).toFixed(2), 'MB');
