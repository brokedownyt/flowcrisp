// Small cinema stage for FlowCrisp Shorts: real phones, a shop shelf, a night and a day light, blurred floor reflection, depth of field, bloom.
// Everything is a function of time, so any frame can be drawn on its own.
import * as THREE from "three";
export { THREE };
export const W = 1080, H = 1920, FPS = 30;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lin = (t, a, b) => clamp((t - a) / (b - a));
export const ease = (t, a, b) => { const x = lin(t, a, b); return x * x * x * (x * (x * 6 - 15) + 10); };
export const out = (t, a, b) => 1 - Math.pow(1 - lin(t, a, b), 4);
export const back = (t, a, b, s = 1.5) => { const x = lin(t, a, b) - 1; return 1 + (s + 1) * x * x * x + s * x * x; };
export const mix = (a, b, k) => a + (b - a) * k;
/** Damped swing: 1 at the start, dying out. */
export const swing = (t, t0, f, d) => (t < t0 ? 0 : Math.cos((t - t0) * f * 6.283) * Math.exp(-(t - t0) * d));

export function makeStage(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W, H, false); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 60);
  const world = new THREE.Group(); scene.add(world);   // all that stands on the floor: it is drawn a second time upside down as the reflection

  // --- soft boxes, seen only in the glass and metal
  const envScene = new THREE.Scene(); envScene.background = new THREE.Color(0x0b0906);
  const box = (x, y, z, w, h, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); };
  box(-6, 5, 5, 2.4, 7, 0xfff1da, 9); box(7, 3, 2, 1.2, 7, 0xffd9a0, 8); box(0, 8, -1, 9, 2, 0xffffff, 5); box(-5, 1, -6, 3, 6, 0xe2bd6b, 4); box(3, -6, 4, 8, 3, 0xffe9c4, .5);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(envScene, 0.03).texture;

  // --- lights
  const key = new THREE.SpotLight(0xfff0dc, 1, 0, 0.5, 0.9, 0); key.position.set(-4.5, 8, 7.5); key.target.position.set(0, 1.4, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.camera.near = 4; key.shadow.camera.far = 20; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xffc878, 1); rim.position.set(4, 4, -5); scene.add(rim);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7a5c, 1); scene.add(hemi);

  // --- back wall, floor, shelf
  const day = { value: 0 };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { day }, vertexShader: "varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader: `uniform float day;varying vec3 p;void main(){vec2 q=(p.xy-vec2(0.,3.4))/vec2(5.2,4.6);float g=exp(-dot(q,q));
      vec3 n=mix(vec3(.0045,.0036,.0026),vec3(.085,.056,.026),g);vec3 d=mix(vec3(.66,.60,.49),vec3(1.0,.975,.92),clamp(g*1.15,0.,1.));gl_FragColor=vec4(mix(n,d,day),1.);}` }));
  wall.position.set(0, 5, -7); wall.renderOrder = -5; scene.add(wall);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a150e, roughness: .55, metalness: 0, envMapIntensity: .25 }), refl = { value: null }, reflK = { value: .5 };
  floorMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { refl, reflK, day });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 wp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D refl;uniform float reflK,day;varying vec3 wp;")
      .replace("#include <opaque_fragment>", `vec2 su=gl_FragCoord.xy/vec2(${W}.,${H}.);float far=smoothstep(.2,2.2,wp.z);vec3 rf=vec3(0.);float ws=0.;
        for(int i=0;i<12;i++){float a=float(i)*2.3999,rr=sqrt((float(i)+.5)/12.)*(.004+.022*far);rf+=textureLod(refl,su+vec2(cos(a),sin(a)*.56)*rr*vec2(1.,1.6),1.2+2.*far).rgb;ws+=1.;}
        rf/=ws;outgoingLight+=rf*reflK*mix(1.,.35,far);
        float fade=smoothstep(-3.,-6.8,wp.z);outgoingLight=mix(outgoingLight,mix(vec3(.03,.021,.011),vec3(.93,.89,.80),day),fade);
        #include <opaque_fragment>`);
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.z = 4.9; floor.receiveShadow = true; scene.add(floor);
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x2a2116, roughness: .62, envMapIntensity: .35 }), trimMat = new THREE.MeshStandardMaterial({ color: 0xe2bd6b, metalness: 1, roughness: .24, envMapIntensity: 1.3 });
  const shelf = new THREE.Group(); world.add(shelf);
  const sb = new THREE.Mesh(roundBox(3.5, 1.74, 1.3, .035), shelfMat); sb.position.set(0, .87, -1.02); sb.castShadow = sb.receiveShadow = true; shelf.add(sb);
  const tr = new THREE.Mesh(roundBox(3.5, .02, .02, .008), trimMat); tr.position.set(0, 1.715, -.365); shelf.add(tr);

  // --- picture after the render: focus, glow, grade
  const o = { type: THREE.HalfFloatType, colorSpace: THREE.NoColorSpace };
  const rt = new THREE.WebGLRenderTarget(W, H, { ...o, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
  const mir = new THREE.WebGLRenderTarget(W / 2, H / 2, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const glow = new THREE.WebGLRenderTarget(W / 4, H / 4, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const half = new THREE.WebGLRenderTarget(W / 2, H / 2, o);
  const tiny = new THREE.WebGLRenderTarget(1, 1);
  const dofT = new THREE.WebGLRenderTarget(W, H, o);
  const quad = (fs, u) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: "varying vec2 v;" + fs }))); return s; };
  const oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), foc = { value: 9 }, ap = { value: 0 };
  const Z = `uniform sampler2D c,d;uniform float foc,ap,n,f;float z(vec2 u){float x=texture2D(d,u).r;return n*f/(f-x*(f-n));}float coc(vec2 u){float s=z(u);return clamp(ap*abs(s-foc)/s,0.,1.)*18.;}`, zu = { d: { value: rt.depthTexture }, foc, ap, n: { value: cam.near }, f: { value: cam.far } };
  const qDof = quad(Z + `void main(){float c0=coc(v);vec3 a=texture2D(c,v).rgb;float w=1.,z0=z(v);if(ap>0.)for(int i=1;i<26;i++){float r=sqrt(float(i)/26.)*18.,an=float(i)*2.39996;vec2 u=v+vec2(cos(an),sin(an))*r/vec2(${W}.,${H}.);float cc=coc(u);if(z(u)>z0+.05)cc=min(cc,c0);float k=smoothstep(r-2.,r+1.,cc);a+=min(texture2D(c,u).rgb,vec3(6.))*k;w+=k;}gl_FragColor=vec4(a/w,c0);}`, { c: { value: rt.texture }, ...zu });
  const qMix = quad(Z + `uniform sampler2D b;void main(){vec4 s=texture2D(b,v);vec2 e=vec2(${2 / W},${2 / H});float m=max(coc(v),max(max(texture2D(b,v+e*vec2(1,0)).a,texture2D(b,v-e*vec2(1,0)).a),max(texture2D(b,v+e*vec2(0,1)).a,texture2D(b,v-e*vec2(0,1)).a)));gl_FragColor=vec4(mix(texture2D(c,v).rgb,s.rgb,smoothstep(.8,2.6,m)),1.);}`, { c: { value: rt.texture }, b: { value: half.texture }, ...zu });
  const gk = { value: 1 };
  const qGlow = quad(`uniform sampler2D c;uniform float gk;void main(){vec3 a=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)a+=texture2D(c,v+(vec2(x,y)-.5)*vec2(${2 / W},${2 / H})).rgb*.25;float l=max(a.r,max(a.g,a.b));gl_FragColor=vec4(a*smoothstep(.75,1.7,l)*gk,1.);}`, { c: { value: dofT.texture }, gk });
  const halo = new THREE.WebGLRenderTarget(W / 4, H / 4, o);
  const qHalo = quad(`uniform sampler2D g;vec3 bl(float l){vec2 s=exp2(l)/vec2(${W / 4}.,${H / 4}.);vec3 a=vec3(0.);for(int i=0;i<8;i++){float an=float(i)*.785;a+=textureLod(g,v+vec2(cos(an),sin(an))*s*.8,l).rgb;}return a/8.;}void main(){gl_FragColor=vec4(bl(1.)*.22+bl(3.)*.26+bl(4.5)*.24,1.);}`, { g: { value: glow.texture } });
  const seed = { value: 0 }, flash = { value: 0 }, vig = { value: .5 }, fade = { value: 0 };
  const qOut = quad(`uniform sampler2D c,g;uniform float seed,flash,vig,fade;float h(vec2 p){p=fract(p*vec2(123.34,456.21)+seed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 curve(vec3 x){vec3 t=max(x-.8,0.);return min(x,.8)+.2*(1.-exp(-t/.2))*step(.8,x);}
    void main(){vec3 a=texture2D(c,v).rgb+texture2D(g,v).rgb;vec2 q=(v-.5)*vec2(.95,1.15);a*=1.-vig*smoothstep(.25,.85,length(q));a+=flash;a=curve(a);a=mix(a,vec3(0.),fade);
      a=mix(a*12.92,1.055*pow(max(a,1e-5),vec3(1./2.4))-.055,step(.0031308,a));a+=(h(v*vec2(${W}.,${H}.))-.5)*.016;gl_FragColor=vec4(a,1.);}`,
    { c: { value: dofT.texture }, g: { value: halo.texture }, seed, flash, vig, fade });

  const lerpC = (m, a, b, k) => m.color.copy(new THREE.Color(a)).lerp(new THREE.Color(b), k);
  return { r, scene, world, cam, shelf, day, foc, ap, flash, vig, seed, fade, key, rim, hemi,
    /** k: 0 night, 1 day. dim: how much of the key light is left at night. */
    light(k, dim = 1) {
      day.value = k; key.intensity = mix(1.5 * dim, 2.5, k); rim.intensity = mix(2.4, .5, k); hemi.intensity = mix(.10, 1.25, k); scene.environmentIntensity = mix(.55, .9, k);
      lerpC(floorMat, 0x14100a, 0xe9dfca, k); floorMat.roughness = mix(.5, .6, k); reflK.value = mix(.5, .2, k); lerpC(shelfMat, 0x2a2014, 0xf0e7d5, k); gk.value = mix(1, .16, k); vig.value = mix(.62, .2, k);
    },
    prof: null,
    draw(i) {
      const P = this.prof, tick = (n) => { if (!P) return; const px = new Uint16Array(4); r.readRenderTargetPixels(tiny, 0, 0, 1, 1, new Uint8Array(4)); const g = r.getContext(); g.finish(); const now = performance.now(); P[n] = (P[n] || 0) + now - (P._ || now); P._ = now; }; tick('-');
      seed.value = (i * .6180339) % 1; cam.updateProjectionMatrix();
      r.shadowMap.autoUpdate = true; r.setRenderTarget(tiny); r.render(scene, cam); tick('shadow'); r.shadowMap.autoUpdate = false;   // the shadow is drawn once, upright
      floor.visible = false; wall.visible = false; world.scale.y = -1; r.setRenderTarget(mir); r.setClearColor(0x000000, 1); r.clear(); r.render(scene, cam);
      floor.visible = true; wall.visible = true; world.scale.y = 1; refl.value = mir.texture; tick('mirror');
      r.setRenderTarget(rt); r.clear(); r.render(scene, cam); tick('main');
      r.setRenderTarget(half); r.render(qDof, oc); r.setRenderTarget(dofT); r.render(qMix, oc); tick('focus'); r.setRenderTarget(glow); r.render(qGlow, oc); r.setRenderTarget(halo); r.render(qHalo, oc); r.setRenderTarget(null); r.render(qOut, oc); tick('grade');
    } };
}

export function roundBox(w, h, d, b) {
  const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }); g.translate(0, 0, -d / 2 + b); return g;
}
const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
export const PW = .74, PH = 1.56, PD = .078, SW = .70, SH = .70 * 876 / 404;

/** One sheet of picture with round corners. `cut` = [x, y, w, h] of the texture in 0..1 from the top left. */
export function sheet(w, h, radius, extra = {}) {
  const u = { map: { value: null }, map2: { value: null }, ui: { value: null }, uiOn: { value: 0 }, cut: { value: new THREE.Vector4(0, 0, 1, 1) }, cut2: { value: new THREE.Vector4(0, 0, 1, 1) }, slide: { value: 0 }, wipe: { value: 0 }, sat: { value: 1 }, gain: { value: 1 }, dust: { value: 0 }, alpha: { value: 1 }, spot: { value: new THREE.Vector4(0, 0, 1, 1) }, spotK: { value: 0 }, edge: { value: 0 }, size: { value: new THREE.Vector2(w, h) }, rad: { value: radius }, ...extra };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: "varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D map,map2,ui;uniform vec4 cut,cut2,spot;uniform vec2 size;uniform float uiOn,slide,wipe,sat,gain,dust,alpha,spotK,edge,rad;varying vec2 v;
      float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      vec3 tx(sampler2D m,vec4 c,vec2 u){vec2 q=c.xy+u*c.zw;return texture2D(m,vec2(q.x,1.-q.y),-.6).rgb;}
      void main(){vec3 a=tx(map,cut,v);
        if(slide>0.){float s=slide;a=v.x<1.-s?tx(map,cut,vec2(v.x+s,v.y)):tx(map2,cut2,vec2(v.x-1.+s,v.y));}
        if(wipe>0.&&v.y<wipe)a=tx(map2,cut2,v);
        if(uiOn>0.){vec4 k=texture2D(ui,vec2(v.x,1.-v.y));a=mix(a,k.rgb,k.a*uiOn);}
        float l=dot(a,vec3(.3,.59,.11));a=mix(vec3(l),a,sat)*gain;
        if(dust>0.){float n=ns(v*vec2(9.,20.))*.55+ns(v*vec2(31.,64.))*.3+ns(v*vec2(160.,330.))*.35;a=mix(a,vec3(.30,.27,.22),dust*smoothstep(.35,1.05,n+.25*(1.-v.y)));}
        if(spotK>0.){vec2 p=(v-spot.xy-spot.zw*.5)*size;float d=rb(p,spot.zw*.5*size,.014);a*=mix(1.,mix(1.,.36,smoothstep(0.,.03,d)),spotK);}
        vec2 p=(v-.5)*size;float d=rb(p,size*.5,rad),aa=fwidth(d);if(edge>0.)a=mix(a,vec3(.80,.50,.13),edge*smoothstep(-.0062-aa,-.0062,d));
        float k=1.-smoothstep(-aa,0.,d);if(k<.01)discard;gl_FragColor=vec4(a,k*alpha);}` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.u = u; return mesh;
}
/** Soft shadow under a lifted sheet. */
export function softShadow(w, h, blur) {
  const k = { value: 0 }; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform float k;varying vec2 v;void main(){vec2 p=abs((v-.5)*vec2(${(w + 2 * blur).toFixed(4)},${(h + 2 * blur).toFixed(4)}))-vec2(${(w / 2 - blur * .3).toFixed(4)},${(h / 2 - blur * .3).toFixed(4)});float d=length(max(p,0.));float a=1.-smoothstep(0.,${(blur * 1.2).toFixed(4)},d);gl_FragColor=vec4(.10,.07,.03,a*a*k);}` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w + 2 * blur, h + 2 * blur), m); mesh.k = k; return mesh;
}

export function phone({ frame = 0x3a362f } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.position.y = PH / 2;
  const fm = new THREE.MeshStandardMaterial({ color: frame, metalness: 1, roughness: .3, envMapIntensity: 1.5 }), b = .014;
  const geo = new THREE.ExtrudeGeometry(rr(PW - 2 * b, PH - 2 * b, .105), { depth: PD - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 18 }); geo.translate(0, 0, -PD / 2 + b);
  const m = new THREE.Mesh(geo, fm); m.castShadow = m.receiveShadow = true; body.add(m);
  const face = new THREE.Mesh(new THREE.ShapeGeometry(rr(PW - .022, PH - .022, .1), 18), new THREE.MeshStandardMaterial({ color: 0x030302, roughness: .2, envMapIntensity: .6 })); face.position.z = PD / 2 + .0006; body.add(face);
  const scr = sheet(SW, SH, .085); scr.position.z = PD / 2 + .0018; body.add(scr);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(rr(PW - .022, PH - .022, .1), 18), new THREE.MeshStandardMaterial({ color: 0, roughness: .07, metalness: 0, envMapIntensity: .55, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glass.position.z = PD / 2 + .004; glass.renderOrder = 3; body.add(glass);
  for (const [x, y, l] of [[PW / 2, .3, .2], [-PW / 2, .42, .1], [-PW / 2, .25, .14], [-PW / 2, .08, .14]]) { const k = new THREE.Mesh(roundBox(.014, l, .026, .005), fm); k.position.set(x, y, 0); body.add(k); }
  Object.assign(g, { body, scr, glass, u: scr.u });
  /** Place of a point of the app's 404 x 876 screen, on the phone. */
  g.at = (x, y, z = 0) => new THREE.Vector3((x / 404 - .5) * SW, (.5 - y / 876) * SH, PD / 2 + .002 + z);
  return g;
}

const jar = new Map();
export async function tex(r, url, { mip = true } = {}) {
  if (jar.has(url)) return jar.get(url);
  const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 8; r.initTexture(t); jar.set(url, t); return t;
}
/** A clip kept as numbered pictures; it plays forth and back, so it never jumps. */
export async function clip(dir, n) {
  const blobs = await Promise.all(Array.from({ length: n }, (_, i) => fetch(`${dir}/${String(i + 1).padStart(3, "0")}.jpg`).then((x) => x.blob())));
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; let now = -1;
  return { t, async seek(f) { const p = 2 * n - 2; let i = ((Math.round(f) % p) + p) % p; if (i >= n) i = p - i; if (i === now) return; now = i; const b = await createImageBitmap(blobs[i], { imageOrientation: "flipY" }); t.image?.close?.(); t.image = b; t.needsUpdate = true; } };
}
/** Camera keys [{ t, p, l, v, f, a }]: place, target, view angle, focus distance (0 = target), aperture. `cut: true` jumps. */
export function camera(st, keys, t) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1] && !keys[i + 1].cut ? keys[i + 1] : a, k = a === b ? 0 : (b.e === "out" ? out(t, a.t, b.t) : b.e === "lin" ? lin(t, a.t, b.t) : ease(t, a.t, b.t));
  const p = a.p.map((x, j) => mix(x, b.p[j], k)), l = a.l.map((x, j) => mix(x, b.l[j], k)), s = .006 * Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) / 3;
  st.cam.position.set(p[0] + Math.sin(t * 1.1) * s * 1.6, p[1] + Math.sin(t * .83 + 1) * s, p[2]); st.cam.lookAt(l[0], l[1], l[2]); st.cam.fov = mix(a.v ?? 28, b.v ?? a.v ?? 28, k) * (globalThis.wide || 1);
  const d = (q) => q.f || Math.hypot(q.p[0] - q.l[0], q.p[1] - q.l[1], q.p[2] - q.l[2]); st.foc.value = mix(d(a), d(b), k); st.ap.value = mix(a.a ?? .5, b.a ?? a.a ?? .5, k);
}
