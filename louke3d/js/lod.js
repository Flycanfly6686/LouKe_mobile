// 角色的遠近精細度：models/lod/ID.bin 是事先減好面的索引（tools/build_lod.mjs 產生），頂點共用原模型。
// 接在原本的索引後面，畫的時候用 drawRange 切換。檔案讀不到時就一律用全部的面
import { MeshoptDecoder } from '../vendor/meshopt_decoder_reference.js';
export async function readLods(id) {
  const r = await fetch(`models/lod/${id}.bin`); if (!r.ok) return null; const b = await r.arrayBuffer(), n = new Uint32Array(b, 0, 1)[0], h = new Uint32Array(b, 4, n * 2), o = []; let at = 4 + n * 8;
  for (let i = 0; i < n; i++) { const t = new Uint32Array(h[i * 2]); MeshoptDecoder.decodeIndexBuffer(t, t.length, 4, new Uint8Array(b, at, h[i * 2 + 1])); at += h[i * 2 + 1]; o.push(t); } return o;
}
export function addLods(geo, L, k) {
  const src = geo.index.array, full = [0, src.length], a = L?.[k * 2], b = L?.[k * 2 + 1]; if (!a || !b) return [full, full, full];
  const A = new src.constructor(src.length + a.length + b.length); A.set(src); A.set(a, src.length); A.set(b, src.length + a.length); geo.setIndex(new geo.index.constructor(A, 1)); geo.setDrawRange(0, src.length); return [full, [src.length, a.length], [src.length + a.length, b.length]];
}
