// 後製：把 3D 畫面變成《樓客》的墨綠版畫風
import * as THREE from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene();
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const sh = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.bright = sh(`varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1),float(i>>1))-.5;c+=min(texture2D(t,v+o*px*2.).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.blur = sh(`varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.196;float w[4];w[0]=.176;w[1]=.121;w[2]=.065;w[3]=.027;for(int i=0;i<4;i++){vec2 o=d*(float(i)+1.);c+=(texture2D(t,v+o).rgb+texture2D(t,v-o).rgb)*w[i];}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.U = {
      t: { value: null }, z: { value: null }, b1: { value: null }, b2: { value: null }, res: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 100 }, tanH: { value: new THREE.Vector2() },
      time: { value: 0 }, expo: { value: 1 }, warm: { value: 1 }, red: { value: 0 }, ink: { value: 1 }, fade: { value: 0 }, vig: { value: 1 }, glitch: { value: 0 }
    };
    this.final = sh(`varying vec2 v;uniform sampler2D t,z,b1,b2;uniform vec2 res,tanH;uniform float near,far,time,expo,warm,red,ink,fade,vig,glitch;
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float L(vec2 u){float d=texture2D(z,u).x;return near*far/(far-d*(far-near));}
      vec3 ramp(float l){vec3 a=vec3(.0,.004,.004),b=vec3(.006,.058,.054),c=vec3(.03,.235,.205),d=vec3(.24,.66,.565),e=vec3(.78,1.,.92);
        return l<.12?mix(a,b,l/.12):l<.36?mix(b,c,(l-.12)/.24):l<.7?mix(c,d,(l-.36)/.34):mix(d,e,min(1.,(l-.7)/.4));}
      vec3 wr(float l){vec3 a=vec3(.012,.01,.006),b=vec3(.2,.115,.05),c=vec3(.66,.42,.17),d=vec3(1.,.86,.55);return l<.3?mix(a,b,l/.3):l<.65?mix(b,c,(l-.3)/.35):mix(c,d,min(1.,(l-.65)/.35));}
      void main(){
        vec2 u=v; if(glitch>0.){float y=floor(v.y*42.);u.x+=(h(vec2(y,floor(time*24.)))-.5)*.05*glitch*step(.72,h(vec2(y*1.7,floor(time*16.))));}
        float s=max(1.,res.y/1080.); vec2 p=s/res*1.15;
        // 墨線：深度的二階差分，抓輪廓與轉折
        float d0=L(u),dl=L(u-vec2(p.x,0)),dr=L(u+vec2(p.x,0)),du=L(u+vec2(0,p.y)),dd=L(u-vec2(0,p.y));
        float lap=max(abs(dl+dr-2.*d0),abs(du+dd-2.*d0))/d0;
        float px=2.*tanH.y*p.y; float e=smoothstep(1.2,5.5,lap/px)*smoothstep(60.,14.,d0);
        vec3 c=texture2D(t,u).rgb; c*=1.-e*.82*ink;
        c+=texture2D(b1,u).rgb*.5+texture2D(b2,u).rgb*.55; c*=expo; float mr=max(c.r,max(c.g,c.b))+1e-4; float ch=(c.r-c.b)/mr; float rd=smoothstep(.17,.07,max(c.g,c.b)/mr)*smoothstep(.05,.25,c.r);
        c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
        float l=dot(c,vec3(.32,.5,.18));         float w=smoothstep(.16,.62,ch)*smoothstep(.08,.5,l)*warm;
        // 排線：暗部疊兩層手刻斜線
        vec2 q=gl_FragCoord.xy/s; float wob=n(q*.035)*5.+n(q*.012)*9.;
        float h1=abs(fract((q.x+q.y+wob)*.105)-.5)*2., h2=abs(fract((q.x*.45-q.y+wob)*.115)-.5)*2.; float brk=n(q*.05+7.);
        float hk=(1.-smoothstep(.16,.42,h1+brk*.35))*smoothstep(.36,.2,l)+(1.-smoothstep(.12,.36,h2+brk*.4))*smoothstep(.2,.1,l);
        l*=1.-clamp(hk,0.,1.)*.42*ink*smoothstep(0.,.05,l);
        float lp=floor(l*9.+.5)/9.; l=mix(l,lp,.38*ink);
        float gr=h(gl_FragCoord.xy+floor(time*18.)*17.)-.5; l+=gr*(.035+.075*smoothstep(.02,.3,l)*smoothstep(1.,.4,l));
        l=max(l,0.); vec3 o=ramp(l); o=mix(o,wr(l),w*.9); o=mix(o,vec3(min(1.,l*2.6+.12),l*.35,l*.22),rd);
        vec3 rr=vec3(pow(l,1.05)*1.05,pow(l,2.3)*.62,pow(l,2.4)*.55); o=mix(o,rr,red);
        vec2 c2=(v-.5)*vec2(1.,.92); float vg=smoothstep(.72,.22,length(c2)+n(v*vec2(9.,6.))*.035); o*=mix(1.,vg,vig);
        gl_FragColor=vec4(o*(1.-fade),1.);
      }`, this.U);
  }
  size(w, h, samples) {
    for (const k of ['rt', 'a1', 'a2', 'c1', 'c2']) this[k]?.dispose();
    const hf = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const q = d => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), hf);
    this.a1 = q(4); this.a2 = q(4); this.c1 = q(12); this.c2 = q(12); this.U.res.value.set(w, h); this.bright.uniforms.px.value.set(1 / w, 1 / h);
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r, U = this.U; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    this.bright.uniforms.t.value = this.rt.texture; this.pass(this.bright, this.a1);
    const bl = (a, b, n) => { for (let i = 0; i < n; i++) { this.blur.uniforms.t.value = a.texture; this.blur.uniforms.d.value.set(1.3 / a.width, 0); this.pass(this.blur, b); this.blur.uniforms.t.value = b.texture; this.blur.uniforms.d.value.set(0, 1.3 / a.height); this.pass(this.blur, a); } };
    bl(this.a1, this.a2, 1); this.blur.uniforms.t.value = this.a1.texture; this.blur.uniforms.d.value.set(1 / this.a1.width, 0); this.pass(this.blur, this.c1); bl(this.c1, this.c2, 2);
    U.t.value = this.rt.texture; U.z.value = this.rt.depthTexture; U.b1.value = this.a1.texture; U.b2.value = this.c1.texture;
    U.near.value = cam.near; U.far.value = cam.far; const th = Math.tan(cam.fov * Math.PI / 360); U.tanH.value.set(th * cam.aspect, th);
    this.pass(this.final, null);
  }
}
