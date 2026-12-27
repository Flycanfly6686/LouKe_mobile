// 下半身：從上半身網格的下緣直接接出去的裙子或褲管＋鞋子，走路動作在頂點著色器裡算
import * as THREE from 'three';
// 數值以「立繪高度＝1」為單位。span：接縫處的左右範圍；v0：接縫高度；len：立繪下緣到地面；tall：站直的身高（公尺）
export const LOWER = {
  // spanF：畫皮原圖的位置不同時另外填。flare：裙襬放寬倍數；hem：下襬離地；foot：兩腳間距；k：鞋子大小
  su: { type: 'skirt', span: [[.0829, .8858]], v0: .975, len: .64, tall: 1.63, flare: 1.42 },
  chen: { type: 'legs', span: [[.158, .474], [.518, .797]], v0: .985, len: .7, tall: 1.7 },
  afu: { type: 'legs', span: [[.216, .505], [.515, .802]], v0: .985, len: .6, tall: 1.52 },
  zhou: { type: 'legs', span: [[.175, .5], [.505, .832]], v0: .985, len: .7, tall: 1.7, foot: .1, k: 1.15 },
  tou: { type: 'legs', shorts: 1, span: [[.162, .497], [.503, .836]], v0: .985, len: .56, tall: 1.22, foot: .1, k: 1.1 },
  doctor: { type: 'skirt', span: [[.236, .845]], spanF: [[.369, .871]], v0: .975, len: .64, tall: 1.72, flare: 1.08, hem: .035, k: 1.1 },
  gu: { type: 'skirt', span: [[.218, .775]], v0: .98, len: .84, tall: 1.6, flare: 1.08, hem: .04, foot: .08, k: 1.3 },
  han: { type: 'skirt', span: [[.141, .857]], spanF: [[.15, .905]], v0: .98, len: .64, tall: 1.8, flare: 1.08, hem: .035, k: 1.15 },
  he: { type: 'skirt', span: [[.24, .82]], spanF: [[.21, .79]], v0: .98, len: .82, tall: 1.68, flare: 1, hem: .04, foot: .12, k: 1.4 },
  liu: { type: 'skirt', span: [[.131, .644]], v0: .975, len: .46, tall: 1.72, flare: 1.08, hem: .03 },
  mother: { type: 'skirt', span: [[.142, .934]], v0: .975, len: .68, tall: 1.6, flare: 1.22 },
  qian: { type: 'skirt', span: [[.247, .722]], spanF: [[.254, .724]], v0: .975, len: .52, tall: 1.5, flare: 1.15, hem: .02 },
  qin: { type: 'skirt', span: [[.104, .784]], v0: .975, len: .58, tall: 1.58, flare: 1.08, hem: .02, foot: .08 },
  shen: { type: 'skirt', span: [[.133, .878]], v0: .975, len: .62, tall: 1.68, flare: 1.2, hem: .03 },
  wang: { type: 'skirt', span: [[.168, .795]], spanF: [[.176, .798]], v0: .98, len: .62, tall: 1.6, flare: 1.2 },
  yagu: { type: 'skirt', span: [[.115, .896]], v0: .975, len: .6, tall: 1.58, flare: 1.25 },
  ye: { type: 'skirt', span: [[.166, .838]], v0: .98, len: .7, tall: 1.58, flare: 1.2 },
  yun: { type: 'skirt', span: [[.174, .866]], v0: .97, len: .52, tall: 1.72, flare: 1.15, hem: .02 }
};
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const curve = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return mix(pts[i - 1][1], pts[i][1], (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };
const VT = 1400 / 1536; // 貼圖下緣留給鞋面布料

export function lowerGeometry(sp, asp, zAt) {
  const pos = [], pf = [], uv = [], leg = [], tt = [], bk = [], ix = [], ys = 1 - sp.v0, floor = -sp.len;
  // 同一條管子算兩次：真人與畫皮各一套位置
  const tube = (span, spF, side, ...a) => { const s0 = pos.length / 3, r = tube1(pos, 0, span, side, ...a), n = ix.length, L = [uv, leg, tt, bk].map(x => x.length), f = tube1(pf, 2, spF, side, ...a); ix.length = n; [uv, leg, tt, bk].forEach((x, i) => { x.length = L[i]; }); return [r, f]; };
  const tube1 = (out, vz, span, side, wAt, dAt, cxEnd, yEnd, uvMap, pleat) => {
    const NC = 72, NR = 96, x0 = (span[0] - .5) * asp, x1 = (span[1] - .5) * asp, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2;
    const top = []; for (let i = 0; i <= NC; i++) { const s = (1 - Math.cos(Math.PI * i / NC)) / 2; top.push([s, zAt(mix(span[0], span[1], s), sp.v0)]); }
    const mid = top[NC >> 1][1], c = (mid[vz] + mid[vz + 1]) / 2;
    for (const b of [0, 1]) {
      const st = out.length / 3;
      for (let j = 0; j <= NR; j++) for (let i = 0; i <= NC; i++) {
        const t = j / NR, [s, z] = top[i], a = Math.PI * i / NC, w = hw * wAt(t), D = hw * dAt(t), k = sm(0, .3, t), nx = -Math.cos(a), nz = Math.sin(a) * (b ? -1 : 1);
        const pl = pleat ? pleat(a, t, b) : 0, X = mix(cx, cxEnd, t) + nx * (w + pl);
        out.push(X, mix(ys, yEnd, t), mix(z[vz + b], c + nz * (D + pl), k) - (b ? -1 : 1) * .0015 * (1 - k)); leg.push(side); tt.push(t); bk.push(.5 - .5 * nz); { const q = mix(s, i / NC, sm(.05, .6, t)); uv.push(...uvMap(q + .06 * (Math.exp(-q / .06) - Math.exp(-(1 - q) / .06)), t, b)); } // 最邊緣是墨線，往內取一點
      }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const p = st + j * (NC + 1) + i, q = p + NC + 1; b ? ix.push(p, p + 1, q, p + 1, q + 1, q) : ix.push(p, q, p + 1, p + 1, q, q + 1); }
    }
    return c;
  };
  const K = sp.k || 1, shoe = (x, c, cF, side) => { // 布鞋：橢球壓平底部，鞋尖微翹
    const g = new THREE.SphereGeometry(1, 24, 16), P = g.attributes.position, U = g.attributes.uv, st = pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      let X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); const f = Z * .5 + .5, wd = mix(.031, .038, sm(.1, .7, f)) * (1 - .25 * sm(.8, 1, f)), ht = mix(.075, .036, sm(.15, .75, f));
      const y = Math.max(Y, -.12) * ht + .12 * ht + .004 + .012 * sm(.8, 1, f), z = Z * .105 + .045;
      const e = [x + (X * wd + side * f * .012) * K, floor + y * K]; pos.push(...e, c + z * K); pf.push(...e, cF + z * K); leg.push(side); tt.push(2); bk.push(0); uv.push(.1 + .8 * U.getX(i), .008 + (Y < -.05 ? .0 : .07 * U.getY(i)));
    }
    for (let i = 0; i < g.index.count; i++) ix.push(st + g.index.getX(i));
  };
  if (sp.type === 'skirt') {
    const fold = (a, t, b) => { const q = a + b * 2.1; return (Math.cos(q * 13 + Math.sin(q * 3) * 1.6) * .6 + Math.cos(q * 7 + 1.3) * .4) * (.002 + .017 * t) * sm(.0, .25, t); };
    const fl = sp.flare || 1.2, xc = ((sp.span[0][0] + sp.span[0][1]) / 2 - .5) * asp, hx = mix(xc, -.01, sp === LOWER.su ? 1 : .15), [c, cF] = tube(sp.span[0], (sp.spanF || sp.span)[0], 0, t => mix(1, fl, Math.pow(t, .85)), t => mix(.62, fl * .79, Math.pow(t, .8)), hx, floor + (sp.hem || .012), (s, t, b) => [s, 1 - t * VT], fold);
    for (const s of [-1, 1]) shoe(hx + s * (sp.foot || .062), c + .03, cF + .03, s);
  } else {
    const W = [[0, 1], [.3, .92], [.5, .84], [.63, .86], [.675, .6], [.85, .53], [1, .4]], D = [[0, .95], [.3, 1], [.5, .92], [.63, .92], [.675, .66], [.85, .6], [1, .44]];
    if (sp.shorts) { const S = [[0, 1], [.3, 1.02], [.44, 1.04], [.455, .44], [.62, .43], [.85, .3], [1, .27]]; W.splice(0, 9, ...S); D.splice(0, 9, ...S.map(([t, w]) => [t, w * (t < .45 ? .95 : 1.05)])); }
    const xm = ((sp.span[0][0] + sp.span[1][1]) / 2 - .5) * asp;
    sp.span.forEach((sn, n) => { const side = n ? 1 : -1, x = side * (sp.foot || .083) + (sp === LOWER.chen ? -.006 : xm), r = (a, t) => Math.cos(a * 9 + t * 7 + n) * .0022 * sm(.02, .2, t) * (1 - sm(.6, .67, t)); const [c, cF] = tube(sn, sn, side, t => curve(W, t), t => curve(D, t), x, floor + .03, (s, t, b) => [(s * .98 + .01 + n) / 2, 1 - t * VT], r); shoe(x, c, cF, side); });
  }
  const geo = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); geo.setIndex(ix);
  geo.setAttribute('position', F(pf, 3)); geo.computeVertexNormals(); geo.setAttribute('nF', geo.attributes.normal.clone());
  geo.setAttribute('position', F(pos, 3)); geo.computeVertexNormals(); geo.setAttribute('aPF', F(pf, 3)); geo.setAttribute('uv', F(uv, 2)); geo.setAttribute('aLeg', F(leg, 1)); geo.setAttribute('aT', F(tt, 1)); geo.setAttribute('aBack', F(bk, 1));
  return { geo, ys, floor, tris: ix.length / 3 };
}

const HEAD = `attribute vec3 aPF; attribute float aLeg,aT,aBack; attribute vec3 nF; uniform float uFake,uT,uPh,uWk,uYs,uFl; varying float vB;
  void lkRot(inout vec3 p,inout vec3 n,float py,float pz,float a){float c=cos(a),s=sin(a);vec2 d=vec2(p.y-py,p.z-pz);p.y=py+d.x*c+d.y*s;p.z=pz+d.y*c-d.x*s;d=n.yz;n.y=d.x*c+d.y*s;n.z=d.y*c-d.x*s;}
  void lkWalk(inout vec3 p,inout vec3 n){
    if(abs(aLeg)>.5){ float ph=uPh+(aLeg>0.?3.14159:0.); float hip=uWk*.4*sin(ph)+uWk*.04, kn=uWk*(.1+.85*pow(max(0.,cos(ph)),1.3)); float zc=.0, ky=mix(uYs,uFl,.47);
      if(aT>1.5) lkRot(p,n,uFl+.045,zc,-(hip-kn)*.75+uWk*.3*max(0.,-sin(ph))*-1.);
      lkRot(p,n,ky,zc,-kn*smoothstep(ky+.06,ky-.06,p.y)); lkRot(p,n,uYs+.02,zc,hip*smoothstep(uYs+.005,uYs-.13,position.y)); }
    else { float t=aT; float sd=smoothstep(-.17,.17,p.x); float d=mix(sin(uPh-t*.5),-sin(uPh-t*.5),sd); float fr=mix(max(d,0.),min(d,0.),aBack);
      p.z+=uWk*fr*.17*pow(t,1.25); p.x+=(uWk*.028*sin(uPh-t*1.4)+.004*sin(uT*1.1+t*2.))*t*t; p.z+=(.004*sin(uT*.9+p.x*9.)-uWk*.03)*t*t; p.y+=uWk*.02*abs(d)*t*t; }
  }`;
export function lowerMesh(sp, asp, zAt, tr, tf, U, tint) {
  const g = lowerGeometry(sp, asp, zAt), u = Object.assign({ uPh: { value: 0 }, uWk: { value: 0 }, uYs: { value: g.ys }, uFl: { value: g.floor }, uTl: { value: tf } }, { uFake: U.uFake, uT: U.uT, uSelf: U.uSelf, uWire: U.uWire });
  const vert = (s, nrm) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD); if (nrm) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vB=aBack; vec3 lkP=mix(position,aPF,uFake); vec3 objectNormal=normalize(mix(normal,nF,uFake)); lkWalk(lkP,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=lkP;'); else s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vB=aBack; vec3 transformed=mix(position,aPF,uFake); vec3 lkN=vec3(0.,0.,1.); lkWalk(transformed,lkN);'); };
  const mat = new THREE.MeshStandardMaterial({ map: tr, roughness: .78, alphaTest: .5, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  mat.color.copy(tint); mat.customProgramCacheKey = () => 'low';
  mat.onBeforeCompile = s => {
    vert(s, true); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uTl; uniform float uFake,uSelf,uWire; varying float vB; vec3 lkGlow;`)
      .replace('#include <map_fragment>', `vec4 a1=texture2D(map,vMapUv),a2=texture2D(uTl,vMapUv); diffuseColor*=mix(a1,a2,smoothstep(.4,.6,uFake)); if(!gl_FrontFacing) diffuseColor.rgb*=.18; lkGlow=vec3(0.);
      if(uWire>.5){ vec2 g=vMapUv*vec2(18.,30.),f=fract(g),aw=fwidth(g)*.8; float e=min(min(f.x,1.-f.x)/aw.x,min(f.y,1.-f.y)/aw.y); diffuseColor.rgb=vec3(.16,.2,.19); lkGlow=vec3(.25,1.,.85)*.4*smoothstep(1.,.2,e); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*uSelf+lkGlow;');
  };
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tr, alphaTest: .5, side: THREE.DoubleSide }); dm.onBeforeCompile = s => vert(s, false);
  const m = new THREE.Mesh(g.geo, mat); m.customDepthMaterial = dm; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false;
  return { mesh: m, u, tris: g.tris, len: sp.len };
}
