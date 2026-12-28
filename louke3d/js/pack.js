// 解開 models/ID.mdl（tools/pack_models.mjs 壓的），還原成一般的 GLB 交給 GLTFLoader
import { MeshoptDecoder } from '../vendor/meshopt_decoder_reference.js';
// 瀏覽器沒有內建解壓時用的小型 inflate
function inflate(src) {
  let at = 0, bit = 0, nb = 0, out = new Uint8Array(src.length * 4), n = 0; const need = k => { if (n + k > out.length) { const o = new Uint8Array(Math.max(out.length * 2, n + k)); o.set(out); out = o; } }, bits = k => { while (nb < k) { bit |= src[at++] << nb; nb += 8; } const v = bit & (1 << k) - 1; bit >>>= k; nb -= k; return v; };
  const tree = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return { c, s }; }, sym = t => { let code = 0, first = 0, ix = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.c[l]; if (code - c < first) return t.s[ix + code - first]; ix += c; first = first + c << 1; code <<= 1; } throw Error('inflate'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let last = 0; !last;) { last = bits(1); const ty = bits(2); if (ty === 0) { bit = nb = 0; const l = src[at] | src[at + 1] << 8; at += 4; need(l); out.set(src.subarray(at, at + l), n); at += l; n += l; continue; } let lt, dt; if (ty === 1) { const L = Array(288).fill(8); L.fill(9, 144, 256); L.fill(7, 256, 280); lt = tree(L); dt = tree(Array(30).fill(5)); } else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, C = Array(19).fill(0); for (let i = 0; i < hc; i++) C[OR[i]] = bits(3); const ct = tree(C), L = []; while (L.length < hl + hd) { const s = sym(ct); if (s < 16) L.push(s); else { const v = s === 16 ? L.at(-1) : 0, r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); for (let i = 0; i < r; i++) L.push(v); } } lt = tree(L.slice(0, hl)); dt = tree(L.slice(hl)); }
    for (;;) { const s = sym(lt); if (s === 256) break; if (s < 256) { need(1); out[n++] = s; continue; } const l = LB[s - 257] + bits(LX[s - 257]), d = sym(dt), o = DB[d] + bits(DX[d]); need(l); for (let i = 0; i < l; i++, n++) out[n] = out[n - o]; } }
  return out.slice(0, n);
}
async function open(u8) { try { if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { console.warn(e); } return inflate(u8); }
const rest = () => new Promise(r => setTimeout(r));
// 取差、正負交錯、高低位分開的 16 位元資料；f 收到還原後的帶號值
const un16 = (d, N, c, put) => { for (let k = 0; k < c; k++) { let p = 0; const lo = k * 2 * N, hi = lo + N; for (let i = 0; i < N; i++) { const z = d[lo + i] | d[hi + i] << 8; p = p + (z >>> 1 ^ -(z & 1)) << 16 >> 16; put(i * c + k, p, i, k); } } };
export async function unpack(buf) {
  const H = new DataView(buf); if (H.getUint32(0, true) !== 0x314d4b4c) throw Error('不是 .mdl'); const zl = H.getUint32(4, true), D = await open(new Uint8Array(buf, 8, zl)), hl = new DataView(D.buffer, D.byteOffset).getUint32(0, true), { gltf: j, plan, order } = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + hl))), src = {}; let at = 4 + hl, tail = 8 + zl; for (const i of order) { src[i] = D.subarray(at, at + plan[i].b); at += plan[i].b; } plan.forEach((p, i) => { if (p.k === 'img') { src[i] = new Uint8Array(buf, tail, p.b); tail += p.b; } });
  const js = JSON.stringify(j), jb = new TextEncoder().encode(js + ' '.repeat((4 - new TextEncoder().encode(js).length % 4) % 4)), size = j.buffers[0].byteLength, out = new ArrayBuffer(28 + jb.length + size), V = new DataView(out), base = 28 + jb.length; V.setUint32(0, 0x46546c67, true); V.setUint32(4, 2, true); V.setUint32(8, out.byteLength, true); V.setUint32(12, jb.length, true); V.setUint32(16, 0x4e4f534a, true); new Uint8Array(out, 20, jb.length).set(jb); V.setUint32(20 + jb.length, size, true); V.setUint32(24 + jb.length, 0x004e4942, true);
  let work = 0; for (let i = 0; i < plan.length; i++) {
    const p = plan[i], d = src[i], v = j.bufferViews[i], o = base + (v.byteOffset || 0), n = p.n, c = p.c, al = o % 4 === 0, F = T => al ? new T(out, o, v.byteLength / T.BYTES_PER_ELEMENT) : new T(v.byteLength / T.BYTES_PER_ELEMENT); let a;
    if (p.k === 'raw' || p.k === 'img') { new Uint8Array(out, o, p.b).set(d); continue; }
    if (p.k === 'pos') { a = F(Float32Array); const s = p.hi.map((h, k) => (h - p.lo[k]) / 16383); un16(d, n, 3, (x, q, _, k) => { a[x] = p.lo[k] + q * s[k]; }); }
    else if (p.k === 'nor') { a = F(Float32Array); un16(d, n, 2, (x, q, r, k) => { a[r * 3 + k] = q / 1023; }); for (let r = 0; r < n; r++) { let x = a[r * 3], y = a[r * 3 + 1], z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(t)) * (y < 0 ? -1 : 1); } const l = 1 / Math.sqrt(x * x + y * y + z * z); a[r * 3] = x * l; a[r * 3 + 1] = y * l; a[r * 3 + 2] = z * l; } }
    else if (p.k === 'u16') { a = F(Uint16Array); un16(d, n, c, (x, q) => { a[x] = q; }); }
    else if (p.k === 'rot') { a = F(Float32Array); un16(d, n, 4, (x, q) => { a[x] = q / 32767; }); }
    else if (p.k === 'u8' || p.k === 'w8') { a = p.k === 'u8' ? F(Uint8Array) : F(Uint16Array); const m = p.k === 'u8' ? 1 : 257; for (let k = 0; k < c; k++) { let q = 0; for (let r = 0; r < n; r++) { q = q + d[k * n + r] & 255; a[r * c + k] = q * m; } } }
    else if (p.k === 'idx') { const t = new Uint32Array(n); MeshoptDecoder.decodeIndexBuffer(t, n, 4, d); a = F(Uint32Array); a.set(t); } else throw Error('未知的資料流 ' + p.k);
    if (!al) new Uint8Array(out, o, v.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, v.byteLength)); if ((work += v.byteLength) > 1.2e6) { work = 0; await rest(); }
  } return out;
}
// 先找壓縮檔，沒有就讀原本的 .glb（版本庫裡只放 .glb）
const grab = async id => { const z = await fetch(`models/${id}.mdl`).catch(() => null); if (z?.ok) return [await z.arrayBuffer(), 1]; const r = await fetch(`models/${id}.glb`); if (!r.ok) throw Error(`${id} ${r.status}`); return [await r.arrayBuffer(), 0]; };
export async function loadModel(id) { const [b, p] = await grab(id); return p ? unpack(b) : b; }
export const prefetch = id => grab(id).catch(() => { });
