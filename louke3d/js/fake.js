// 畫皮：同一個 3D 模型換上畫皮的臉，外面再蓋一層真人的臉皮，撕的時候從額頭捲下來、拎在手上
import * as THREE from 'three';
const cache = {}, tex1 = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })();
export const NOISE = `float fh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// 比例、頭的倍率、頭的轉軸（高、深）、眼睛位置：跟 models/fake/ID.json 一樣，放在這裡是因為門口照眼睛時一定要有
export const FIT = {
  pm: [1.06, 1.0, 0.727, -0.01, 0.034, 0.8135], pf: [1.02, 1.0, 0.727, -0.01, 0.034, 0.8135], py: [1.0, 1.0, 0.727, -0.01, 0.034, 0.8135],
  meng: [.97, 1.0, 0.727, -0.01, 0.0345, 0.8135], wen: [1.05, 1.0, 0.727, -0.01, 0.0335, 0.8135], zou: [1.05, 1.0, 0.727, -0.01, 0.0338, 0.8135], heizi: [1, 1, .7, 0, .03, .655],
  afu: [0.95, 1.0, 0.7, -0.022, 0.0407, 0.7917],
  chen: [1.04, 1.0, 0.727, -0.01, 0.0362, 0.8135],
  doctor: [1.06, 1.0, 0.727, -0.01, 0.033, 0.8135],
  gu: [1.0, 1.0, 0.727, -0.01, 0.034, 0.8135],
  han: [1.09, 1.0, 0.727, -0.01, 0.0322, 0.8135],
  he: [1.02, 1.1, 0.727, -0.01, 0.0358, 0.8135],
  liu: [1.05, 1.0, 0.727, -0.01, 0.0338, 0.8135],
  mother: [0.99, 1.0, 0.727, -0.01, 0.0345, 0.8135],
  qian: [0.92, 1.0, 0.727, -0.01, 0.0365, 0.8135],
  qin: [0.95, 1.0, 0.727, -0.01, 0.0377, 0.8135],
  shen: [0.95, 1.0, 0.727, -0.01, 0.0378, 0.8135],
  su: [0.95, 1.0, 0.727, -0.01, 0.03584, 0.8135],
  tou: [0.76, 1.22, 0.727, -0.01, 0.044, 0.8135],
  wang: [0.95, 1.0, 0.727, -0.01, 0.0335, 0.8135],
  xiaoqi: [1.0, 1.0, 0.727, -0.01, 0.0355, 0.8135],
  yu: [1.04, 1.0, 0.727, -0.01, 0.033, 0.8135],
  yagu: [0.95, 1.0, 0.727, -0.01, 0.0367, 0.8135],
  ye: [0.95, 1.0, 0.727, -0.01, 0.0345, 0.8135],
  yun: [0.97, 1.0, 0.727, -0.01, 0.0362, 0.8135],
  zhou: [1.04, 1.0, 0.727, -0.01, 0.0318, 0.8135]
};
// ---------- 材質：每位角色一組，平常 uF＝0 ----------
export const uniforms = () => ({ uF: { value: 0 }, uRot: { value: 0 }, uOil: { value: 0 }, uTear: { value: 0 }, tF: { value: tex1 }, uS: { value: new THREE.Vector4(.95, 1, .7, -.02) }, uE: { value: new THREE.Vector4(0, .802, .06, .09) }, uW: { value: new THREE.Vector4(.3, 0, 0, .1) }, uWd: { value: new THREE.Vector3(1, 0, 0) }, uGl: { value: new THREE.Vector4(0, 0, 0, 0) }, uGm: { value: 0 }, uGe: { value: new THREE.Vector2(.036, .8135) } });
export function patch(s, U, kind, id) { // kind：skin 皮膚、cloth 其他
  Object.assign(s.uniforms, U); const skin = kind === 'skin', baby = id === 'mother' && kind === 'props', veil = id === 'ye' && kind === 'cloth';
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP,vBN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;vBN=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vBP,vBN;uniform float uF,uRot,uOil,uTear;uniform sampler2D tF;uniform vec4 uS,uE,uW;uniform vec3 uWd;uniform vec4 uGl;uniform float uGm;uniform vec2 uGe;${NOISE}
    vec3 fkP(){vec3 p=vBP/uS.x-vec3(0.,.6,0.);vec3 v=vec3(0.,uS.z,uS.w);return p.y>uS.z-.02||abs(p.x)<.05&&p.y>.66?v+(p-v)/uS.y:p;}
    vec3 fkC=vec3(0.),fkT=vec3(1.);float fkK=0.;`).replace('#include <map_fragment>', `#include <map_fragment>
    if(uF+uRot>0.){vec3 p=fkP();
    ${skin || veil ? `float e=length((p.xy-uE.xy)/uE.zw),n0=fn(p*90.);
      ${veil ? 'fkK=uF*smoothstep(1.12,1.0,e)*step(0.,p.z)*smoothstep(.782,.788,p.y)*smoothstep(.850,.844,p.y);' : 'fkK=uF*smoothstep(1.06,.94,e+uTear*(n0-.5)*.10)*smoothstep(.10,.42,vBN.z)*step(0.,p.z);'}
      fkC=texture2D(tF,vec2(.5+p.x/.234,  .52+(.8137-p.y)/.26)).rgb*1.32;` : ''}
    ${skin ? `float rim=uTear*uF*smoothstep(.10,.0,abs(e-1.0+(n0-.5)*.10))*step(0.,p.z)*step(.70,p.y);fkT=mix(vec3(1.),vec3(.70,.74,.66)*(.72+.5*fn(p*26.)),uRot);fkT=mix(fkT,vec3(.24,.13,.06),rim*.85);
      float nk=smoothstep(.055,.045,abs(p.x))*step(.62,p.y)*step(p.y,.71),yy=p.y-.683-.0035*sin(atan(p.x,p.z+.02)*5.);float st=smoothstep(.0016,.0006,abs(yy))+smoothstep(.0075,.0065,abs(yy))*smoothstep(.55,.85,cos(atan(p.x,p.z+.02)*34.+yy*90.));fkT*=1.-uRot*nk*min(1.,st)*.86;
      vec3 q=vec3(abs(p.x),p.yz);float hd=clamp(dot(q-uW.xyz,uWd)/uW.w,0.,1.2);fkT*=1.-uRot*step(.09,q.x)*smoothstep(.25,1.,hd)*.78;` : `fkT=mix(vec3(1.),vec3(.80,.80,.76)*(1.-.62*smoothstep(.50,.72,fn(p*11.+3.)))*(1.-.35*smoothstep(.55,.7,fn(p*37.))),uRot);${baby ? 'fkT*=1.-.80*uRot*smoothstep(.35,.6,fn(vBP*60.)+.25);' : ''}`}
    vec3 oil=mix(vec3(1.),vec3(1.12,.96,.52)*(.8+.5*fn(vec3(p.x*120.,p.y*22.,3.))),uOil);
    diffuseColor.rgb=mix(diffuseColor.rgb*fkT,diffuse*fkC*oil,fkK);fkC*=oil;}`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.40,fkK*uOil);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n if(uF+uRot>0.)totalEmissiveRadiance=mix(totalEmissiveRadiance*fkT,emissive*fkC,fkK);`)
    .replace('#include <aomap_fragment>', skin ? `    // 燈火照出來的眼睛：0 泛赤、1 金色豎瞳、2 全白
    if(uGl.w>0.){vec3 p=fkP();vec2 q=vec2(abs(p.x)-uGe.x,p.y-uGe.y);float r=length(q*vec2(1.,1.08)),op=smoothstep(1.,.72,length(q/vec2(.0165,.0074)))*step(.03,p.z),w;if(uGm<.5)w=smoothstep(.0066,.0050,r)*(1.-.92*smoothstep(.0026,.0018,r));else if(uGm<1.5)w=smoothstep(.0072,.0056,r)*(1.-.98*smoothstep(.0021,.0011,abs(q.x)*(1.+pow(abs(q.y)/.0062,2.)*1.6)));else w=1.;
      vec3 g=uGl.rgb*(.75+.5*fn(p*420.));float gw=op*w*uGl.w,gb=uGm<1.5?op*smoothstep(.0084,.0076,r)*(1.-w)*uGl.w:0.;reflectedLight.directDiffuse*=1.-max(gw,gb);reflectedLight.directSpecular*=1.-max(gw,gb);totalEmissiveRadiance=mix(totalEmissiveRadiance,g*(uGm>1.5?.95:uGm>.5?3.6:1.7),gw);totalEmissiveRadiance*=1.-gb;totalEmissiveRadiance+=uGl.rgb*.10*uGl.w*exp(-r*r*9000.)*step(.03,p.z);}
#include <aomap_fragment>` : '#include <aomap_fragment>');
}

// ---------- 資料：臉圖、對位、動作 ----------
export function loadFake(id) {
  return cache[id] ??= (async () => {
    const get = async e => { const r = await fetch(`models/fake/${id}.${e}`); if (!r.ok) throw Error(`${id}.${e} ${r.status}`); return r; }, [j, w, b] = await Promise.all([get('json').then(r => r.json()), get('webp').then(r => r.blob()), get('bin').then(r => r.arrayBuffer())]);
    const t = new THREE.Texture(await createImageBitmap(w)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
    const n = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), D = new Int16Array(b, 4 + n), clips = H.map(c => { const T = k => k < 2 ? new Float32Array([0]) : Float32Array.from({ length: k }, (_, i) => i * c.L / (k - 1));
      const tr = c.tr.map(([bone, p, m, o]) => { const w = p === 'q' ? 4 : p === 't' ? 3 : 1, k = p === 'q' ? 32767 : 8192; let v = Float32Array.from(D.subarray(o, o + m * w), x => x / k); if (p === 's') v = Float32Array.from({ length: m * 3 }, (_, i) => v[i / 3 | 0]); return p === 'q' ? new THREE.QuaternionKeyframeTrack(bone + '.quaternion', T(m), v) : new THREE.VectorKeyframeTrack(bone + (p === 't' ? '.position' : '.scale'), T(m), v); }); const k = new THREE.AnimationClip(c.name, c.L, tr); k.once = !c.loop; return k; });
    return { ...j, tex: t, clips };
  })().catch(e => { delete cache[id]; throw e; });
}

// ---------- 臉皮 ----------
const VD = `attribute vec3 aP;varying vec3 vP,vNh;varying float vK;uniform mat4 uHead;uniform vec4 uS;uniform float uYc,uYt,uB,uT,uLen;uniform vec3 uHand,uGrip,uRt,uFw;uniform sampler2D tZ;
  float zs(float x,float y){return texture2D(tZ,vec2((x+.09)/.18,(y-.68)/.24)).r;}
  vec3 peelP(){vP=aP;vec3 p=aP;p.z+=.0016;float a=p.y-uYc,r=.0085;vK=step(a,0.);
    if(a>0.){float zl=zs(p.x,uYc)+.0016,th=a/r;if(th<3.14159){p.y=uYc+r*sin(th);p.z=zl+r*(1.-cos(th));}else{float L=a-3.14159*r,m=max(uYt-uYc-3.14159*r,.004),t=min(1.2,L/m);p.y=mix(uYc,uHand.y,t);p.z=mix(zl+2.*r,uHand.z,t*t*.6+t*.4)+.004*sin(p.x*170.+t*5.)*t;p.x=mix(p.x,uHand.x+p.x*.72,t);}}
    vec3 v=vec3(0.,uS.z,uS.w),m=((v+(p-v)*uS.y)+vec3(0.,.6,0.))*uS.x;vec3 A=(uHead*vec4(m,1.)).xyz;
    float s=max(0.,uYt-aP.y),sw=s*uS.x,w=1.-.30*exp(-s*26.),k=smoothstep(0.,1.,clamp(uB*1.6-.6*s/uLen,0.,1.));
    vec3 B=uGrip-vec3(0.,1.,0.)*sw*(1.-.04*sin(uT*1.7))+uRt*(aP.x*uS.x*w+.012*sin(uT*1.9-s*9.)*s*8.)+uFw*((aP.z-.075)*uS.x*.55+.010*sin(aP.x*95.+1.)*exp(-s*9.)+.02*sin(uT*1.4-s*14.)*s*4.);
    vK*=1.-k;vNh=(viewMatrix*uHead*vec4(normal,0.)).xyz;return mix(A,B,k);}`;
const FD = `varying vec3 vP,vNh;varying float vK;uniform vec4 uE,uEy;uniform float uHole,uMy,uB,uL;${NOISE}`;
// 臉皮用跟皮膚一樣的材質（吃同樣的燈光），只換掉頂點位置、背面的顏色和破洞
const skinMat = (src, k, U) => { const m = src.clone(); m.name = 'peel'; m.side = THREE.DoubleSide; m.flatShading = true; m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VD).replace('#include <begin_vertex>', 'vec3 transformed=peelP();');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FD).replace('#include <map_fragment>', `vec3 p=vP;float n=fn(p*140.),e=length((p.xy-uE.xy)/uE.zw);if(e>.985+(n-.5)*.09)discard;
    vec2 q=vec2(abs(p.x),p.y)-uEy.xy;float h=length(q/(uEy.zw*max(uHole,.001)))+(n-.5)*.35,mo=length((p.xy-vec2(0.,uMy))/vec2(.021,.0036*max(uHole,.001)))+(n-.5)*.3;if(uHole>.02&&(h<1.||uB>0.&&mo<1.))discard;
    vec3 c=texture2D(map,vMapUv).rgb;if(!gl_FrontFacing){float v=fn(p*vec3(60.,38.,60.)),w=smoothstep(.06,.0,abs(fn(p*34.)-.5));c=mix(vec3(.36,.23,.07),vec3(.60,.43,.15),v)*(1.-.45*w);}
    float ed=max(smoothstep(.90,.985,e),uHole>.02?smoothstep(1.35,1.,h):0.);c*=1.-.72*ed*mix(.18,1.,uL);diffuseColor.rgb*=c;`)
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(mix(normal,normalize(vNh)*(gl_FrontFacing?1.:-1.),step(.5,vK)));')
    .replace('#include <emissivemap_fragment>', `{float kd=dot(normal,normalize(vec3(-.62,.5,.6)));totalEmissiveRadiance=emissive*c*${k.toFixed(2)}*(.10+1.05*smoothstep(-.1,1.,kd));}`); }; m.customProgramCacheKey = () => 'peel' + k; return m; };
const talT = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 320; const g = c.getContext('2d'); g.fillStyle = '#d9b45a'; g.fillRect(0, 0, 128, 320); for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(90,55,10,${Math.random() * .12})`; g.fillRect(Math.random() * 128, Math.random() * 320, 2 + Math.random() * 20, 1); } g.strokeStyle = g.fillStyle = '#a3170f'; g.lineWidth = 4; g.strokeRect(8, 8, 112, 304); g.textAlign = 'center'; g.font = '900 60px "LXGW WenKai TC","KaiTi","DFKai-SB",serif'; g.fillText('敕', 64, 76); g.fillText('令', 64, 138); g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 156); for (let i = 0; i < 9; i++) g.quadraticCurveTo(i % 2 ? 20 : 108, 166 + i * 14, 64, 172 + i * 14); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const puff = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
let talTex; const E = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// 掛在角色身上：set(1) 直接變成畫皮的樣子；peel() 演出撕臉皮
export function attach(a, D, { body, skin, U, skel, bone }) {
  U.tF.value = D.tex; U.uS.value.set(D.S0, D.HK, D.piv[1], D.piv[2]); U.uE.value.set(0, D.cy, D.fade[0], D.fade[1]); { const w = new THREE.Vector3(...D.wr), t = new THREE.Vector3(...D.tip).sub(w); U.uW.value.set(w.x, w.y, w.z, t.length()); U.uWd.value.copy(t.normalize()); }
  const hi = skel.bones.indexOf(bone('head')), inv = skel.boneInverses[hi], hs = ['R', 'L'].map(k => ['index2', 'middle2'].map(n => bone(n + k)).filter(Boolean)), YT = D.eye[1] + .058, YB = D.cy - D.fade[1]; let mesh, PU, tal, smoke, t = -1, g = new THREE.Group(), done = null, w1 = new THREE.Vector3(), w2 = new THREE.Vector3(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4();
  function build() {
    const G = skin.geometry, P = G.attributes.position, N = G.attributes.normal, UV = G.attributes.uv, I = G.index.array, n0 = a.fullCount(skin), map = new Map(), ps = [], uv = [], ns = [], ix = [], c = new THREE.Vector3(), Z = new Float32Array(48 * 64).fill(NaN);
    const ok = i => { let v = map.get(i); if (v !== undefined) return v; c.fromBufferAttribute(P, i).divideScalar(D.S0); c.y -= .6; c.sub(w1.set(0, D.piv[1], D.piv[2])).divideScalar(D.HK).add(w1); const e = Math.hypot(c.x / D.fade[0], (c.y - D.cy) / D.fade[1]); v = e < 1.12 && c.z > .01 && N.getZ(i) > -.05 ? ps.length / 3 : -1; if (v >= 0) { ps.push(c.x, c.y, c.z); uv.push(UV.getX(i), UV.getY(i)); ns.push(N.getX(i), N.getY(i), N.getZ(i)); const gx = Math.round((c.x + .09) / .18 * 48 - .5), gy = Math.round((c.y - .68) / .24 * 64 - .5); if (gx >= 0 && gx < 48 && gy >= 0 && gy < 64) { const k = gy * 48 + gx; if (!(Z[k] > c.z)) Z[k] = c.z; } } map.set(i, v); return v; };
    for (let i = 0; i < n0; i += 3) { const x = ok(I[i]), y = ok(I[i + 1]), z = ok(I[i + 2]); if (x >= 0 && y >= 0 && z >= 0) ix.push(x, y, z); }
    for (let r = 0; r < 60; r++) { const B = Z.slice(); let left = 0; for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) { const k = y * 48 + x; if (B[k] === B[k]) continue; let s = 0, m = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < 48 && Y < 64 && B[Y * 48 + X] === B[Y * 48 + X]) { s += B[Y * 48 + X]; m++; } } if (m) Z[k] = s / m; else left++; } if (!left) break; }
    const tz = new THREE.DataTexture(Z.map(v => v === v ? v : .05), 48, 64, THREE.RedFormat, THREE.FloatType); tz.minFilter = tz.magFilter = THREE.NearestFilter; tz.needsUpdate = true;
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ps), 3)); ge.setAttribute('aP', ge.attributes.position); ge.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); ge.setIndex(ix);
    ge.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(ns), 3)); PU = { tZ: { value: tz }, uHead: { value: new THREE.Matrix4() }, uS: U.uS, uE: U.uE, uEy: { value: new THREE.Vector4(D.eye[0], D.eye[1], .0172, .0088) }, uMy: { value: D.mouth }, uYc: { value: 1 }, uYt: { value: YT }, uLen: { value: YT - YB }, uB: { value: 0 }, uT: { value: 0 }, uHole: { value: 0 }, uL: { value: 0 }, uHand: { value: new THREE.Vector3() }, uGrip: { value: new THREE.Vector3() }, uRt: { value: new THREE.Vector3(1, 0, 0) }, uFw: { value: new THREE.Vector3(0, 0, 1) } }; mesh = new THREE.Mesh(ge, skinMat(skin.material, a.skinLight, PU)); mesh.frustumCulled = false;
    talTex ??= talT(); tal = new THREE.Mesh(new THREE.PlaneGeometry(.044, .110, 1, 12), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: talTex }, uHead: PU.uHead, uS: U.uS, uK: { value: 0 }, uO: { value: new THREE.Vector3() }, uT: PU.uT }, vertexShader: `varying vec2 v;uniform mat4 uHead;uniform vec4 uS;uniform vec3 uO;uniform float uT;void main(){v=uv;float d=1.-uv.y;vec3 p=uO+vec3(position.x,position.y-.038,.004+.016*d*d+.006*d*sin(uT*9.+position.x*60.));vec3 c=vec3(0.,uS.z,uS.w);p=((c+(p-c)*uS.y)+vec3(0.,.6,0.))*uS.x;gl_Position=projectionMatrix*viewMatrix*uHead*vec4(p,1.);}`, fragmentShader: `varying vec2 v;uniform sampler2D map;uniform float uK;${NOISE}void main(){float b=v.y*.75+.35*fn(vec3(v*vec2(9.,22.),2.)),k=uK*1.25;if(b<k-.04)discard;vec3 c=texture2D(map,v).rgb*1.1;float g=smoothstep(k+.10,k,b)*step(.001,uK);c=mix(c,vec3(.03,.02,.01),smoothstep(k+.22,k+.08,b)*step(.001,uK)*.85);gl_FragColor=vec4(c+g*vec3(3.4,1.05,.14),1.);}` })); tal.frustumCulled = false;
    let fz = 0; { const gy = Math.round((YT - .004 - .68) / .24 * 64 - .5); fz = Z[gy * 48 + 24]; } tal.material.uniforms.uO.value.set(0, YT + .004, fz); smoke = Array.from({ length: 12 }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: 0x7fd6c4, transparent: true, depthWrite: false, opacity: 0, blending: THREE.AdditiveBlending })); s.userData.o = i / 12; return s; }); g.add(mesh, tal, ...smoke); g.matrixAutoUpdate = false;
  }
  const tip = (h, o) => { o.set(0, 0, 0); for (const b of h) o.add(w2.setFromMatrixPosition(b.matrixWorld)); o.divideScalar(h.length); const d = w2.setFromMatrixPosition(h[0].matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(h[0].parent.matrixWorld)); return o.add(d.setLength(.02)); };
  const f = {
    get on() { return U.uF.value > .5; }, get time() { return t; }, LEN: 5.6,
    set(k) { U.uF.value = k; U.uRot.value = k; U.uTear.value = 0; U.uOil.value = 0; },
    // 開始撕；sc＝場景（臉皮不跟著角色縮放，掛在場景底下）、charm＝額頭上有沒有符
    peel(sc, charm = true) { if (!mesh) build(); sc.add(g); t = 0; tal.visible = charm; f.charm = charm; U.uTear.value = 0; const u = PU; mesh.material.emissive.copy(skin.material.emissive); u.uYc.value = 1; u.uB.value = u.uHole.value = 0; mesh.visible = true; a.play('peel', .3); return new Promise(r => done = r); },
    reset() { t = -1; g.removeFromParent(); f.set(0); done?.(); done = null; },
    update(dt) {
      if (t < 0) return; const p = t; t += dt; const u = PU, x = t; u.uT.value += dt; U.uF.value = 1; U.uTear.value = 1; U.uRot.value = E(.5, 3.2, x); U.uOil.value = E(2.3, 2.6, x) * (1 - .75 * E(5, 14, x)); u.uHole.value = E(.55, 1.1, x); u.uL.value = E(1.8, 2.5, x);
      u.uHead.value.multiplyMatrices(bone('head').matrixWorld, inv); Mi.copy(u.uHead.value).invert(); const both = a.id !== 'mother', hR = tip(hs[0], new THREE.Vector3()), hL = both ? tip(hs[1], new THREE.Vector3()) : hR, off = E(3.95, 4.5, x), mid = hR.clone().lerp(hL, both ? .5 * (1 - off) : 0);
      const c = mid.clone().applyMatrix4(Mi).divideScalar(D.S0); c.y -= .6; c.sub(w1.set(0, D.piv[1], D.piv[2])).divideScalar(D.HK).add(w1); const lift = E(1.85, 2.35, x); if (!both) c.x *= .6; u.uHand.value.copy(c);
      u.uYc.value = x < 2.35 ? 1.2 - (1.2 - (YT - .010 * lift)) * E(1.8, 1.86, x) : Math.max(YB - .01, Math.min(YT - .010, (c.y + YT) / 2)); u.uB.value = E(3.65, 4.35, x); u.uGrip.value.copy(mid); const yw = a.group.rotation.y; u.uRt.value.set(Math.cos(yw), 0, -Math.sin(yw)); u.uFw.value.set(Math.sin(yw), 0, Math.cos(yw));
      if (f.charm) { const k = E(.35, 1.75, x); tal.material.uniforms.uK.value = k; tal.visible = k < .999; } M.identity(); const o = w1.set(0, YT + .6, .085).multiplyScalar(D.S0).applyMatrix4(u.uHead.value); smoke.forEach(s => { const q = (x * .55 + s.userData.o) % 1, am = (f.charm ? E(.2, .7, x) * (1 - E(2.2, 3.4, x)) : 0) + .5 * E(2.3, 2.6, x) * (1 - E(3.8, 5.2, x)); s.position.set(o.x + Math.sin(s.userData.o * 40 + x) * .04 * (q + .3), o.y + q * .42, o.z + Math.cos(s.userData.o * 27) * .03); s.scale.setScalar(.05 + q * .22); s.material.opacity = am * .10 * Math.sin(q * Math.PI); });
      if (p < f.LEN && t >= f.LEN) { a.play('hold', .35); done?.(); done = null; }
    }
  };
  for (const c of D.clips) a.addClip(c); return f;
}
