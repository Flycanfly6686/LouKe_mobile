// 角色模型：原畫 ＋ 深度圖 → 有厚度的封閉網格，再把原畫投影回去。
// 每個角色有「真人」與「畫皮」兩套形狀和貼圖，可以連續變形。
import * as THREE from 'three';
import { LOWER, lowerMesh } from './lower.js';
const pixels = im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; };
const TL = new THREE.TextureLoader();
const loadTex = (u, srgb = true) => TL.loadAsync(u).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const cache = {};

export function loadFigure(id, meta) { return cache[id] ||= build(id, meta).catch(e => { delete cache[id]; throw e; }); }

async function build(id, M) {
  const LW = LOWER[id], ex = LW ? [...['b', 'lr', 'lf'].map(k => loadTex(`art/${id}_${k}.webp`)), img(`art/${id}_t.webp`)] : [];
  const [tr, tf, di, tb, lr, lf, ti] = await Promise.all([loadTex(`art/${id}_r.webp`), loadTex(`art/${id}_f.webp`), img(`art/${id}_d.png`), ...ex]);
  const cv = document.createElement('canvas'); cv.width = di.width; cv.height = di.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(di, 0, 0);
  const px = g.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
  const at = (x, y, c) => {
    x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(H - 1.001, Math.max(0, y));
    const i = x | 0, j = y | 0, u = x - i, v = y - j, p = (a, b) => px[(b * W + a) * 4 + c] / 255;
    return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v;
  };
  // 深度模型會把「低處」誤認成「近處」，先把上下方向的傾斜扣掉大半
  const slope = c => {
    let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
    for (let j = 0; j < H; j += 8) for (let i = 0; i < W; i += 8) if (at(i, j, 2) > .3) { const y = j / H, d = at(i, j, c); sx += y; sy += d; sxx += y * y; sxy += y * d; n++; }
    return (n * sxy - sx * sy) / (n * sxx - sx * sx);
  };
  const kr = slope(0) * .75, kf = slope(1) * .75;
  // 有全身的角色：真人與畫皮各用自己的輪廓收邊（_t.webp），側面才不會露縫；後腦依頭顱弧度往前收
  const at0 = at, own = ti ? (() => { const p = pixels(ti), w = ti.width, h = ti.height; return (u, v, c) => { const x = Math.min(w - 1.001, Math.max(0, u * (w - 1))), y = Math.min(h - 1.001, Math.max(0, v * (h - 1))), i = x | 0, j = y | 0, a = x - i, b = y - j, q = (m, n) => p[((j + n) * w + i + m) * 4 + c] / 255; return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }; })() : null;
  const hE = M.eyes, hio = Math.abs(hE[0][0] - hE[1][0]) * M.w / M.h, hx = (hE[0][0] + hE[1][0]) / 2, hy = (hE[0][1] + hE[1][1]) / 2;
  const skull = (u, v) => { const X = (u - hx) * M.w / M.h / (1.9 * hio), Y = (v - hy + .5 * hio) / (1.95 * hio); return .1 * (1 - Math.sqrt(Math.max(0, 1 - X * X - Y * Y))) * (1 - sm(hy + 1.5 * hio, hy + 2.7 * hio, v)); };
  const zAt = ti ? (u, v) => { const o = []; for (const c of [0, 1]) { const t = own(u, v, c), w = sm(.3, .8, t), f = (at0(u * (W - 1), v * (H - 1), c) - (c ? kf : kr) * (v - .5)) * .19 + t * .075; o.push(f, f * (1 - w) + (skull(u, v) - t * .1) * w); } return o; } : (u, v) => { const X = u * (W - 1), Y = v * (H - 1), t = at(X, Y, 2), w = sm(.05, .55, t), a = (at(X, Y, 0) - kr * (v - .5)) * .19 + t * .075, b = (at(X, Y, 1) - kf * (v - .5)) * .19 + t * .075; return [a, a * (1 - w) - t * .1 * w, b, b * (1 - w) - t * .1 * w]; };
  const NY = 360, NX = Math.round(NY * M.w / M.h), n = (NX + 1) * (NY + 1), asp = M.w / M.h;
  const pos = new Float32Array(n * 6), zf = new Float32Array(n * 2), uv = new Float32Array(n * 4), bk = new Float32Array(n * 2), inf = new Float32Array(n), i2 = new Float32Array(n * 4);
  for (let j = 0, k = 0; j <= NY; j++) for (let i = 0; i <= NX; i++, k++) {
    const u = i / NX, v = j / NY, X = u * (W - 1), Y = v * (H - 1), t = at(X, Y, 2);
    inf[k] = t; if (ti) { const z = zAt(u, v), q = k + n; i2[k * 2] = i2[q * 2] = own(u, v, 0); i2[k * 2 + 1] = i2[q * 2 + 1] = own(u, v, 1); pos[k * 3] = pos[q * 3] = (u - .5) * asp; pos[k * 3 + 1] = pos[q * 3 + 1] = 1 - v; pos[k * 3 + 2] = z[0]; pos[q * 3 + 2] = z[1]; zf[k] = z[2]; zf[q] = z[3]; uv[k * 2] = uv[q * 2] = u; uv[k * 2 + 1] = uv[q * 2 + 1] = 1 - v; bk[q] = 1; continue; }
    const zr = (at(X, Y, 0) - kr * (v - .5)) * .19 + t * .075, zk = (at(X, Y, 1) - kf * (v - .5)) * .19 + t * .075;
    const w = sm(.05, .55, t), q = k + n;
    pos[k * 3] = pos[q * 3] = (u - .5) * asp; pos[k * 3 + 1] = pos[q * 3 + 1] = 1 - v;
    pos[k * 3 + 2] = zr; zf[k] = zk;
    pos[q * 3 + 2] = zr * (1 - w) - t * .1 * w; zf[q] = zk * (1 - w) - t * .1 * w;
    uv[k * 2] = uv[q * 2] = u; uv[k * 2 + 1] = uv[q * 2 + 1] = 1 - v; bk[q] = 1;
  }
  const ix = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
    if (Math.max(inf[a], inf[b], inf[c], inf[d]) < .015) continue;
    ix.push(a, c, b, b, c, d, a + n, b + n, c + n, b + n, d + n, c + n);
  }
  const geo = new THREE.BufferGeometry(); geo.setIndex(ix);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aBack', new THREE.BufferAttribute(bk, 1));
  const pf = pos.slice(); for (let k = 0; k < n * 2; k++) pf[k * 3 + 2] = zf[k];
  geo.setAttribute('position', new THREE.BufferAttribute(pf, 3)); geo.computeVertexNormals();
  geo.setAttribute('nF', geo.attributes.normal.clone());
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.computeVertexNormals();
  geo.setAttribute('aInf', new THREE.BufferAttribute(i2, 2));
  geo.setAttribute('aZF', new THREE.BufferAttribute(zf, 1));
  geo.computeBoundingSphere();

  const E = M.eyes, io = Math.abs(E[0][0] - E[1][0]), mid = [(E[0][0] + E[1][0]) / 2, (E[0][1] + E[1][1]) / 2];
  const U = {
    uFake: { value: 0 }, uTf: { value: tf }, uT: { value: 0 }, uYaw: { value: 0 }, uPitch: { value: 0 }, uBlink: { value: 0 },
    uE1: { value: new THREE.Vector2(E[0][0], 1 - E[0][1]) }, uE2: { value: new THREE.Vector2(E[1][0], 1 - E[1][1]) },
    uIo: { value: io }, uAsp: { value: asp }, uHead: { value: new THREE.Vector3((mid[0] - .5) * asp, 1 - mid[1], io * asp) },
    uGlow: { value: 0 }, uGlowC: { value: new THREE.Color() }, uGlowM: { value: 0 }, uFoot: { value: 0 }, uSelf: { value: .2 }, uTb: { value: tb || tr }, uHasB: { value: tb ? 1 : 0 }, uWire: { value: 0 }, uGrid: { value: new THREE.Vector2(NX / 7, NY / 7) }
  };
  const mat = new THREE.MeshStandardMaterial({ map: tr, roughness: .72, metalness: 0, alphaTest: .5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  mat.color.setScalar({ ye: .42, yagu: .72, wang: .78 }[id] || 1); // 淺色衣服壓一點，避免過曝
  mat.customProgramCacheKey = () => 'fig';
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aZF, aBack; attribute vec2 aInf; varying float vInf,vPz,vSd; varying vec3 vON; attribute vec3 nF; uniform float uFake,uT,uYaw,uPitch; uniform vec3 uHead; varying float vBack; varying float vY;
      mat3 lkR; float lkW;`)
      .replace('#include <beginnormal_vertex>', `vBack=aBack; vY=position.y; vInf=mix(aInf.x,aInf.y,uFake); vPz=mix(position.z,aZF,uFake); vON=normalize(mix(normal,nF,uFake));
      float hd=uHead.z; float nk=uHead.y-hd*1.9;
      lkW=smoothstep(nk-hd*.5,nk+hd*.9,position.y)*(1.-smoothstep(hd*1.5,hd*3.6,abs(position.x-uHead.x)));
      float cy=cos(uYaw*lkW),sy=sin(uYaw*lkW),cp=cos(uPitch*lkW),sp=sin(uPitch*lkW);
      lkR=mat3(cy,0.,-sy,0.,1.,0.,sy,0.,cy)*mat3(1.,0.,0.,0.,cp,sp,0.,-sp,cp);
      vec3 objectNormal=lkR*normalize(mix(normal,nF,uFake));`)
      .replace('#include <begin_vertex>', `vec3 transformed=vec3(position.xy,mix(position.z,aZF,uFake));
      vSd=abs(normalize((inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-vec3(0.,.5,0.)).z);
      vec3 pv=vec3(uHead.x,nk,.03); transformed=pv+lkR*(transformed-pv);
      float ch=smoothstep(0.,.35,position.y)*(1.-smoothstep(nk-hd,nk+hd*2.,position.y));
      float br=sin(uT*1.7); transformed.z+=br*.0035*ch; transformed.y+=br*.0022*smoothstep(.2,.6,position.y);
      transformed.x+=sin(uT*.61)*.004*position.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uTf,uTb; uniform float uHasB; varying float vInf,vPz,vSd; varying vec3 vON; uniform float uFake,uBlink,uIo,uAsp,uGlow,uGlowM,uFoot,uSelf,uWire; uniform vec2 uGrid,uE1,uE2; uniform vec3 uGlowC; varying float vBack; varying float vY; vec3 lkGlow;
      float lkh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float lkn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lkh(i),lkh(i+vec2(1,0)),f.x),mix(lkh(i+vec2(0,1)),lkh(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `
      vec4 cr=texture2D(map,vMapUv), cf=texture2D(uTf,vMapUv);
      vec2 k=vec2(uIo,uIo*uAsp);                         // 以兩眼距離為單位
      vec2 d1=(vMapUv-uE1)/k,d2=(vMapUv-uE2)/k; vec2 de=abs(d1.x)<abs(d2.x)?d1:d2; vec2 ec=abs(d1.x)<abs(d2.x)?uE1:uE2;
      if(uBlink>.01&&vBack<.5){                         // 眨眼：把上眼皮的膚色往下拉
        float lid=.17-.34*uBlink; float in1=1.-smoothstep(.34,.42,abs(de.x));
        if(de.y<.17&&de.y>lid&&in1>0.){ vec4 sk=texture2D(map,vec2(vMapUv.x,ec.y+.23*k.y)); float ln=smoothstep(.05,.0,de.y-lid); cr.rgb=mix(cr.rgb,sk.rgb*(.85-.7*ln),in1);} }
      float nz=lkn(vMapUv*vec2(14.,20.))*.65+lkn(vMapUv*60.)*.35;
      float mf=smoothstep(nz-.12,nz+.12,uFake*1.3-.15);
      diffuseColor*=vec4(mix(cr.rgb,cf.rgb,mf),mix(cr.a,cf.a,step(.5,mf)));
      if(uHasB>.5){                                    // 側面、背面：換成頭髮與衣料，沿著厚度方向往內取樣，避免拉絲
        float sd=1.-smoothstep(.22,.5,abs(normalize(vON).z)); float ed=1.-smoothstep(.25,.6,vInf); float rim=(1.-smoothstep(.35,.55,vInf))*(1.-smoothstep(.55,.9,vSd)); float kk=max(step(.5,vBack),max(sd*ed,rim)); sd=max(sd,rim);
        vec2 q=vec2(vMapUv.x-sign(vMapUv.x-.5)*(.13+vPz*.8/uAsp)*sd,vMapUv.y); diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(uTb,q).rgb*mix(1.,.72,uFake),kk); }
      else if(vBack>.5) diffuseColor.rgb=textureLod(map,vMapUv,6.).rgb*.35;
      lkGlow=vec3(0.);
      if(uGlow>.001&&vBack<.5){ float r=length(de*vec2(1.,1.15)); float c;
        if(uGlowM<.5) c=smoothstep(.15,.11,r)*smoothstep(.03,.06,r);
        else if(uGlowM<1.5) c=smoothstep(.15,.11,r)*smoothstep(.015,.04,abs(de.x)+max(0.,abs(de.y)-.1));
        else c=smoothstep(1.,.8,length(de*vec2(3.6,7.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.01),smoothstep(.2,.13,r)*uGlow*.8);
        float rk=uGlowM<.5?1.5:1.; diffuseColor.rgb*=mix(1.,.25,(rk-1.)*2.*smoothstep(.34,.2,r)*uGlow); lkGlow=uGlowC*(c*2.6*rk+.16*rk*exp(-r*r*14.))*uGlow; }
      if(uWire>.5){ vec2 g=vMapUv*uGrid,f=fract(g),aw=fwidth(g)*.8; float e=min(min(f.x,1.-f.x)/aw.x,min(f.y,1.-f.y)/aw.y); e=min(e,abs(f.x-f.y)/(aw.x+aw.y)); diffuseColor.rgb=vec3(.16,.2,.19); lkGlow=vec3(.25,1.,.85)*.4*smoothstep(1.,.2,e); }
      if(uFoot>.0){ float f=smoothstep(0.,uFoot,vY); if(f<lkn(gl_FragCoord.xy*.7)*.98) discard; }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=diffuseColor.rgb*uSelf+lkGlow;`);
  };
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const grp = new THREE.Group(), rig = new THREE.Group(); rig.add(mesh); grp.add(rig);
  const low = LW ? lowerMesh(LW, asp, zAt, lr, lf, U, mat.color) : null; if (low) rig.add(low.mesh);
  let nextBlink = 2 + Math.random() * 3, bt = -1;
  return {
    id, group: grp, mesh, mat, U, meta: M, tris: ix.length / 3 + (low ? low.tris : 0), blind: !!M.blind, low, full: false, scale: 1, walk: 0, wk: 0, ph: 0,
    setHeight(h) { this.scale = h; rig.scale.setScalar(h); rig.position.y = this.full ? low.len * h : 0; },
    // 全身：腳底在群組原點，身高依設定
    setFull(on) { this.full = !!(on && low); if (low) low.mesh.visible = this.full; if (this.full) this.setHeight(LW.tall / (1 + low.len)); return this.full; },
    reset() { U.uFake.value = 0; U.uGlow.value = 0; U.uFoot.value = 0; U.uSelf.value = .2; U.uYaw.value = U.uPitch.value = 0; grp.visible = true; this.setFull(false); this.walk = this.wk = 0; rig.rotation.z = 0; U.uWire.value = 0; grp.rotation.set(0, 0, 0); },
    update(t, dt, yaw = 0, pitch = 0) {
      if (low) { // walk＝速度（公尺／秒）；步伐頻率跟著速度走，腳才不會打滑
        this.wk += ((this.walk > .02 ? 1 : 0) - this.wk) * (1 - Math.exp(-dt * 5)); this.ph += dt * this.walk / (LW.type === 'skirt' ? .2 : .25) / this.scale * .62; low.u.uPh.value = this.ph; low.u.uWk.value = this.wk;
        rig.position.y = this.full ? this.scale * (low.len - this.wk * .018 * (1 - Math.abs(Math.cos(this.ph)))) : 0; rig.rotation.z = this.wk * .012 * Math.sin(this.ph); }
      U.uT.value = t + id.length * 3; const k = 1 - Math.exp(-dt * 2.2);
      U.uYaw.value += (yaw - U.uYaw.value) * k; U.uPitch.value += (pitch - U.uPitch.value) * k;
      if (this.blind || U.uFake.value > .3) { U.uBlink.value = 0; return; }        // 畫皮現形之後不眨眼
      nextBlink -= dt; if (nextBlink < 0) { bt = 0; nextBlink = 2.5 + Math.random() * 4; }
      if (bt >= 0) { bt += dt; const x = bt / .2; U.uBlink.value = x > 1 ? 0 : Math.sin(Math.PI * x); if (x > 1) bt = -1; }
    }
  };
}

// 雙手：整張圖浮雕化
const sheets = {};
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
