// "Find the dead channel": six phones play, one stands still. FlowCrisp finds it, one tap brings it back.
import * as S from "/studio.js"; import { timeline } from "/timeline.mjs";
const { THREE, clamp, lin, ease, out, back, mix, swing, SW, SH, PW, PH, PD } = S;
export const GAPS = { lead: .12, std: .28, after: [1.95, .22, .35, .3, .4, .35, 1.7] };
// the word of each line on which something happens: [line, word]
export const CUES = {
  en: { this: [1, 0], tag: [1, 2], eleven: [1, 4], days: [1, 5], and: [1, 6], owner: [1, 8], worst: [2, 0], done: [2, 4], nobody: [2, 6], post: [2, 8], fc: [3, 0], tapAll: [3, 2], puts: [3, 7], row: [3, 9], top: [3, 11], tap: [4, 1], sched: [4, 4], yt: [4, 5], ig: [4, 6], fb: [4, 8], six: [5, 0], alive: [5, 2], check: [6, 0], name: [6, 3], free: [6, 5] },
  hi: { this: [1, 0], tag: [1, 2], eleven: [1, 3], days: [1, 8], and: [1, 9], owner: [1, 10], worst: [2, 0], done: [2, 3], nobody: [2, 7], post: [2, 8], fc: [3, 0], tapAll: [3, 2], puts: [3, 8], row: [3, 10], top: [3, 11], tap: [4, 1], sched: [4, 3], yt: [4, 6], ig: [4, 7], fb: [4, 9], six: [5, 0], alive: [5, 2], check: [6, 0], name: [6, 2], free: [6, 8] } };
const TXT = { en: { a: "One of these 6 channels is", b: "DEAD", a2: "6 channels.", b2: "ALL ALIVE", find: "Find it", url: "flowcrisp.com", free: "Free in beta", demo: "Demo channels" }, hi: { a: "In 6 channels me se ek", b: "MAR CHUKA HAI", a2: "6 channels.", b2: "SAB ZINDA", find: "Dhoondo", url: "flowcrisp.com", free: "Beta me free", demo: "Demo channels" } };
const SEQ = { dragon: 72, skate: 109, rails: 74, ronin: 109, snow: 88, city: 83 };
const PLACE = [["dragon", -1, 1], ["city", 0, 1], ["ronin", 1, 1], ["snow", -1, 0], ["rails", 0, 0], ["skate", 1, 0]];

export async function make(canvas, ov, lang) {
  const words = await (await fetch(`/vo/${lang}/words.json`)).json(), T = timeline(words, GAPS), C = Object.fromEntries(Object.entries(CUES[lang]).map(([k, [i, j]]) => [k, T.w(i, j)])), X = TXT[lang];
  const st = S.makeStage(canvas), { r, scene, world } = st, load = (n) => S.tex(r, `/tex/${n}`), A = {};
  await Promise.all(["a", "b", "d", "e3", "g"].map(async (k) => (A[k] = await load(k + ".png"))));
  const draft = await load(`draft-${lang}.png`), tags = await Promise.all([...Array(11)].map((_, n) => load(`tag-${lang}-${n + 1}.png`))), tagT = tags[10], okT = await load("ok.png"), webT = await load("web.png"), logos = await Promise.all(["yt", "ig", "fb"].map((n) => load(n + ".png")));
  const coverCut = (w, h) => { const k = (h / w) / (SH / SW); return k < 1 ? new THREE.Vector4((1 - k) / 2, 0, k, 1) : new THREE.Vector4(0, (1 - 1 / k) / 2, 1, 1 / k); };

  // --- six phones
  const ph = {};
  for (const [k, cx, row] of PLACE) {
    const p = S.phone(); p.clip = await S.clip(`/seq/${k}`, SEQ[k]); await p.clip.seek(0); p.u.map.value = p.clip.t; p.u.cut.value = coverCut(1280 / 16 * 9, 1280); p.u.ui.value = await load(`ui-${k}.png`); p.u.uiOn.value = 1; p.u.gain.value = 1;
    p.home = new THREE.Vector3(cx * .93, row ? 1.74 : 0, row ? -.78 : .12); p.position.copy(p.home); p.body.rotation.x = -.05; world.add(p); ph[k] = p; p.cx = cx; p.row = row;
    p.ok = new THREE.Mesh(new THREE.PlaneGeometry(.62, .19), new THREE.MeshBasicMaterial({ map: okT, transparent: true, alphaTest: .4 })); p.ok.position.set(0, PH * .5, PD / 2 + .09); p.ok.renderOrder = 6; p.body.add(p.ok);
  }
  const dead = ph.rails;
  const web = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), new THREE.MeshBasicMaterial({ map: webT, transparent: true, opacity: .7, depthWrite: false })); web.position.set(-SW / 2 + .17, SH / 2 - .17, PD / 2 + .007); web.renderOrder = 4; dead.body.add(web);
  // the tag hangs from the corner of the phone
  const tag = new THREE.Group(), card = new THREE.Mesh(S.roundBox(.01, .01, .01, .001), new THREE.MeshBasicMaterial()); card.visible = false;
  const tagM = new THREE.Mesh(new THREE.PlaneGeometry(.62, .343), new THREE.MeshStandardMaterial({ map: tagT, transparent: true, alphaTest: .5, roughness: .85, side: THREE.DoubleSide, envMapIntensity: .5 })); tagM.castShadow = true; tagM.position.set(.232, 0, 0); tagM.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tagT, alphaTest: .5 });
  tag.add(tagM); dead.body.add(tag); const strG = new THREE.BufferGeometry(); strG.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * 2 * 21), 3)); { const ix = []; for (let i = 0; i < 20; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); strG.setIndex(ix); }
  const str = new THREE.Mesh(strG, new THREE.MeshBasicMaterial({ color: 0xb89a62, side: THREE.DoubleSide })); str.frustumCulled = false; dead.body.add(str);

  // --- the phone that runs FlowCrisp
  const hero = S.phone({ frame: 0xd9b676 }); hero.u.map.value = A.a; hero.glass.material.envMapIntensity = .16; scene.add(hero);
  const css = (x, y, w, h) => new THREE.Vector4(x / 404, y / 876, w / 404, h / 876), k = SW / 404;
  const lifted = (x, y, w, h, rad, texture) => { const g = new THREE.Group(), m = S.sheet(w * k, h * k, rad), sh = S.softShadow(w * k, h * k, .05); m.u.map.value = texture; m.u.cut.value = css(x, y, w, h); m.renderOrder = 5; sh.renderOrder = 4; g.add(sh, m); g.sheet = m; g.sh = sh; g.home = hero.at(x + w / 2, y + h / 2); g.position.copy(g.home); hero.body.add(g); g.lift = (q, s = .07) => { g.visible = q > .001; g.position.z = g.home.z + .004 + q * .11; g.scale.setScalar(1 + s * q); sh.k.value = .55 * q; sh.position.set(.012 * q, -.03 * q, -.1 * q); m.u.edge.value = clamp(q); }; return g; };
  const row = lifted(20, 396, 364, 56, .026, A.b), appr = lifted(16, 154.8, 372, 137, .03, A.d), done = lifted(16, 78, 372, 72, .03, A.e3);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(.3, .3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { q: { value: 0 }, on: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float q,on;varying vec2 v;void main(){float d=length(v);float finger=(1.-smoothstep(.27,.31,d))*.42*on;float r=mix(.25,.95,q);float w=(1.-smoothstep(.0,.07,abs(d-r)))*(1.-q)*step(.001,q);gl_FragColor=vec4(mix(vec3(.05,.04,.02),vec3(.80,.50,.13),step(finger,w)),max(finger,w));}" })); ring.renderOrder = 8; hero.body.add(ring);
  const tap = (t, t0, x, y, z = .004) => { ring.visible = t > t0 - .32 && t < t0 + .5; if (!ring.visible) return; const a = out(t, t0 - .32, t0 - .06); const p = hero.at(x + (1 - a) * 46, y + (1 - a) * 60, z); ring.position.copy(p); ring.material.uniforms.q.value = lin(t, t0, t0 + .45); ring.material.uniforms.on.value = a * (1 - lin(t, t0 + .12, t0 + .32)); ring.scale.setScalar(1 - .18 * (ease(t, t0 - .08, t0) - ease(t, t0, t0 + .12))); };
  const tiles = logos.map((m) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.ExtrudeGeometry(tileShape(.36, .088), { depth: .05, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: .35 })); b.position.z = -.056; const f = new THREE.Mesh(new THREE.PlaneGeometry(.385, .385), new THREE.MeshBasicMaterial({ map: m, transparent: true })); f.position.z = .003; const sh = S.softShadow(.36, .36, .06); sh.position.set(.02, -.05, -.07); sh.k.value = .45; g.add(sh, b, f); g.traverse((o) => (o.renderOrder = 9)); scene.add(g); return g; });

  // --- words over the picture
  ov.innerHTML = `<style>
   .hl{position:absolute;left:60px;right:60px;top:${lang === "hi" ? 212 : 196}px;text-align:center;font:800 ${lang === "hi" ? 84 : 79}px/1 B;letter-spacing:-3px;color:#fff;white-space:nowrap}.hl b{display:block;font-size:${lang === "hi" ? 112 : 190}px;line-height:.98;letter-spacing:-6px;color:#ff5a45;margin-top:${lang === "hi" ? 14 : 2}px}
   .cd{position:absolute;left:50%;top:216px;width:760px;margin-left:-380px;text-align:center;font:800 ${lang === "hi" ? 128 : 150}px/1 B;color:#f0c86f;letter-spacing:-5px;white-space:nowrap}.cd i{display:block;height:16px;border-radius:9px;background:rgba(255,255,255,.16);margin:34px 60px 0;overflow:hidden}.cd i u{display:block;height:100%;background:#e2bd6b;border-radius:9px;transform-origin:0 50%}
   .al{position:absolute;left:0;right:0;top:190px;text-align:center;font:800 84px/1 B;letter-spacing:-3px;color:#17140f;white-space:nowrap}.al b{display:block;font-size:176px;line-height:1;letter-spacing:-8px;color:#08805d}
   .cap{position:absolute;left:50px;right:50px;top:1432px;text-align:center;font:800 96px/1.06 B;letter-spacing:-3px;white-space:nowrap}.cap span{display:inline-block;margin:0 .13em}
   .night{color:#fff;text-shadow:0 4px 26px rgba(0,0,0,.75),0 2px 5px rgba(0,0,0,.6)}.night .on{color:#f0c86f}.day{color:#17140f;text-shadow:0 0 22px #fbf7ee,0 0 22px #fbf7ee,0 0 9px #fbf7ee}.day .on{color:#a2690b}.cap.close{left:50%;right:auto;color:#fff}.cap.close{background:#17140f;border-radius:40px;padding:14px 34px 24px;box-shadow:0 18px 50px -12px rgba(30,20,5,.55)}.close .on{color:#f0c86f}
   .demo{position:absolute;left:0;right:0;top:118px;text-align:center;font:600 30px F}
   .end{position:absolute;inset:0;text-align:center;color:#17140f}.end .veil{position:absolute;inset:0;background:radial-gradient(ellipse 75% 46% at 50% 45%,rgba(250,247,240,.97) 40%,rgba(250,247,240,.72) 75%,rgba(250,247,240,.35))}.end img{position:absolute;left:410px;top:508px;width:260px;height:260px;border-radius:62px;box-shadow:0 30px 60px -18px rgba(50,38,15,.55)}
   .end h1{position:absolute;left:0;right:0;top:800px;font:800 176px/1 B;letter-spacing:-9px}.end p{position:absolute;left:50%;top:1012px;transform:translateX(-50%);background:#17140f;color:#fff;border-radius:99px;padding:28px 62px 32px;font:800 74px/1 B;letter-spacing:-2px;white-space:nowrap}.end h2{position:absolute;left:0;right:0;top:1186px;font:800 70px/1 B;letter-spacing:-2px;color:#87651f}
  </style><div class="hl">${X.a}<b>${X.b}</b></div><div class="cd"><span></span><i><u></u></i></div><div class="al"><span>${X.a2}</span><b>${X.b2}</b></div><div class="cap"></div><div class="demo">${X.demo}</div><div class="end"><div class="veil"></div><img src="/tex/app-icon-512.png"><h1>FlowCrisp</h1><p>${X.url}</p><h2>${X.free}</h2></div>`;
  const $ = (s) => ov.querySelector(s), el = { hl: $(".hl"), hb: $(".hl b"), cd: $(".cd"), cdt: $(".cd span"), cdb: $(".cd u"), cap: $(".cap"), al: $(".al"), als: $(".al span"), alb: $(".al b"), demo: $(".demo"), end: $(".end"), img: $(".end img"), h1: $(".end h1"), p: $(".end p"), h2: $(".end h2") };
  await $(".end img").decode();
  const groups = []; T.lines.forEach((l, li) => { if (!li || li === 5) return; let g = []; const push = () => { if (g.length) groups.push(g); g = []; }; for (const w of l.words) { if (g.length && (g.map((x) => x.show).join(" ") + " " + w.show).length > 17) push(); g.push(w); if (/[.,?!]$/.test(w.show)) push(); } push(); });
  groups.forEach((g, i) => { g.s = g[0].s - .06; g.e = Math.min(g.at(-1).e + .45, groups[i + 1] ? groups[i + 1][0].s - .06 : 1e9); for (const c of [C.fc - .16, C.six - .2]) if (g.s < c && g.e > c) g.e = c; });

  // --- camera
  const day0 = C.fc - .16, wide = C.six - .2, endT = C.name - .12;   // three worlds: night shop, day close-up, day shop
  const back0 = C.and - .2, in0 = C.worst - .2, count0 = C.tag + .2, count1 = C.days + .1;   // the tag counts up, then a look at the five that play on
  const n4 = Math.min(T.lines[4].s, C.tap - .5);   // the approve screen must be there well before the tap
  const H = (x, y) => { const p = hero.at(x, y); return [p.x, p.y + PH / 2 + 1.2, p.z + 3]; };
  const at = (x, y, dist, dx = 0, dy = 0) => { const l = H(x, y); return { l, p: [l[0] + dx, l[1] + dy, l[2] + dist] }; };
  const keys = [
    { t: 0, p: [0, 2.25, 11.0], l: [0, 1.95, 0], v: 28.5, a: .25 }, { t: T.lines[0].e + 1.7, p: [0, 2.2, 10.2], l: [0, 1.92, 0], v: 28.5, a: .25, e: "lin" },
    { t: C.this + .42, p: [-.30, 1.32, 4.15], l: [.05, .74, .1], v: 28, a: 1.1 }, { t: back0, p: [.02, 1.28, 3.86], l: [.06, .78, .1], v: 28, a: 1.1, e: "lin" }, { t: back0 + .55, p: [0, 2.12, 9.9], l: [0, 1.72, 0], v: 28.5, a: .25 }, { t: in0, p: [.06, 2.08, 9.45], l: [0, 1.7, 0], v: 28.5, a: .25, e: "lin" }, { t: in0 + .42, p: [.34, 1.22, 3.72], l: [.06, .80, .1], v: 28, a: 1.1 },
    { t: C.done + .1, p: [.10, 1.15, 3.9], l: [.05, .80, .1], v: 28, a: .9 }, { t: C.nobody - .1, p: [.02, 1.10, 3.75], l: [.05, .78, .1], v: 28, a: .9, e: "lin" }, { t: C.post + .1, p: [-.06, .82, 2.30], l: [-.03, .55, .14], v: 28, a: .9 }, { t: day0, p: [-.05, .82, 2.22], l: [-.03, .55, .14], v: 28, a: .9, e: "lin" },
    { t: day0, cut: true, ...at(202, 470, 4.15, .5, -.1), v: 28, a: .9 }, { t: C.tapAll - .3, ...at(202, 430, 2.62, .10, -.05), a: .9 }, { t: C.tapAll + .5, ...at(202, 470, 2.60, .06, -.05), a: .9, e: "lin" }, { t: C.row + .15, ...at(152, 445, 1.98, -.14, -.10), a: .9 }, { t: n4 - .42, ...at(152, 445, 1.92, -.17, -.10), a: .9, e: "lin" },
    { t: n4 + .1, ...at(202, 300, 2.55, -.04, -.08), a: .9 }, { t: C.tap + .2, ...at(160, 245, 1.90, .05, -.08), a: .9 }, { t: C.sched - .1, ...at(176, 200, 2.42, .08, -.08), a: .9 }, { t: C.yt - .1, ...at(176, 205, 2.36, .08, -.08), a: .9, e: "lin" }, { t: C.yt + .3, ...at(202, 400, 3.05, 0, 0), a: .7 }, { t: wide, ...at(202, 410, 2.95, 0, 0), a: .7, e: "lin" },
    { t: wide, cut: true, p: [0, 1.55, 6.6], l: [.0, 1.2, 0], v: 28.5, a: .5 }, { t: C.alive + .1, p: [0, 2.2, 10.5], l: [0, 1.94, 0], a: .25, e: "out" }, { t: endT, p: [0, 2.2, 10.7], l: [0, 1.95, 0], a: .3, e: "lin" }, { t: endT + .6, p: [0, 2.22, 10.8], l: [0, 1.95, 0], f: 3.2, a: 1.6 }, { t: T.end, p: [0, 2.25, 11], l: [0, 1.95, 0], f: 3.2, a: 1.6, e: "lin" }];

  async function frame(i) {
    const t = i / S.FPS, night = t < day0, close = t >= day0 && t < wide, all = t >= wide;
    S.camera(st, keys, t); const away = night ? ease(t, back0, back0 + .5) * (1 - ease(t, in0, in0 + .4)) : 0; st.light(night ? 0 : 1, 1 - .45 * ease(t, C.this - .1, C.this + .4) * (1 - away)); st.flash.value = .9 * (1 - lin(t, day0, day0 + .22)) * (t >= day0) + .5 * (1 - lin(t, wide, wide + .16)) * (t >= wide) * 0; st.fade.value = 0;
    // six phones
    const fall = ease(t, C.this + .1, C.this + .52), up = all ? back(t, C.six + .02, C.six + .5, 2.2) : 0, wake = C.six + .22;
    for (const [k2, p] of Object.entries(ph)) {
      const alive = p !== dead || (all && t > wake); await p.clip.seek(alive ? (t + p.cx * 1.3 + p.row * .7 + 4) * 30 : 20);
      p.u.dust.value = 0; p.u.sat.value = 1; p.u.slide.value = 0;
      p.u.gain.value = night ? mix(1.05, p === dead ? 1 : .34, ease(t, C.this - .05, C.this + .35) * (p === dead ? 1 : 1 - away)) : 1.0;
      const on = all && p !== dead ? C.alive - .1 + (p.cx + 1) * .05 + (1 - p.row) * .07 : C.alive + .16; p.ok.visible = all && t > on; p.ok.scale.setScalar(Math.max(.001, back(t, on, on + .3, 2.4)));
      p.position.y = p.home.y + (all ? .05 * Math.abs(swing(t, C.alive + (p.cx + 1) * .05, 1.3, 5)) * (p !== dead) : 0);
    }
    // the dead one slips, leans on its neighbour; later it jumps back up
    const lean = night ? fall + .05 * swing(t, C.this + .52, 3.2, 7) : 1 - up, ang = -.178 * lean; dead.rotation.z = 0; dead.position.copy(dead.home);
    dead.body.position.set(0, PH / 2, 0); dead.body.rotation.set(-.05, 0, ang); { const s = Math.sin(-ang), c = Math.cos(ang); dead.body.position.set(-.06 * lean + (s * PH / 2 - (1 - c) * PW / 2) * .55, c * PH / 2 + s * PW / 2, .0); }
    dead.body.position.y += all ? .22 * Math.sin(Math.PI * lin(t, C.six, C.six + .42)) : 0;
    if (night) { const off = ease(t, C.this + .05, C.this + .5), dr = ease(t, C.done - .16, C.done + .12); dead.u.sat.value = mix(1, .0, off * (1 - dr)); dead.u.gain.value = mix(1, .62, off * (1 - dr)); dead.u.dust.value = .30 * off * (1 - .5 * dr); if (dr > 0) { dead.u.map2.value = draft; dead.u.wipe.value = dr; dead.u.cut2.value = new THREE.Vector4(0, 0, 1, 1); dead.u.uiOn.value = 0; } else { dead.u.wipe.value = 0; dead.u.uiOn.value = 1 - ease(t, C.this + .2, C.this + .5); } }
    else { dead.u.wipe.value = 0; dead.u.uiOn.value = 1; const w = all ? lin(t, wake, wake + .18) : 0; dead.u.sat.value = w; dead.u.gain.value = mix(.35, 1, w) + .8 * w * (1 - lin(t, wake, wake + .4)); dead.u.dust.value = .5 * (1 - w); }
    neighbour(t); web.material.opacity = (night ? .8 * ease(t, C.this + .3, C.this + .8) : .6 * (1 - lin(t, C.six, C.six + .2))); web.visible = web.material.opacity > .01;
    // tag
    const t1 = C.tag - .12, drop = out(t, t1, t1 + .16), goneT = lin(t, C.six + .05, C.six + .55); tag.visible = str.visible = (night && t > t1) || (all && goneT < 1);
    if (tag.visible) { const m = tags[night ? Math.min(10, Math.floor(11 * lin(t, count0, count1))) : 10]; if (tagM.material.map !== m) { tagM.material.map = m; tagM.customDepthMaterial.map = m; } const a = .035 * (t > count0 && t < count1 ? Math.sin(t * 46) : 0) + (night ? .5 * swing(t, t1 + .1, 1.15, 1.5) + .05 * Math.sin(t * 2.2) : .3), len = .20 * drop, ax = -PW / 2 + .03, ay = PH / 2 - .05, z = PD / 2 + .075, base = -ang - .18 + a, hx = ax + .05 + Math.sin(a * .8) * len, hy = ay - Math.cos(a * .8) * len; tag.position.set(hx, hy, z + .012); tag.rotation.set(.04, -.10 + .10 * swing(t, t1 + .1, 1.6, 2), base); if (all) { tag.position.x -= goneT * 1.5; tag.position.y += .9 * goneT - 2.6 * goneT * goneT; tag.position.z += goneT * 1.2; tag.rotation.z += goneT * 5; str.visible = false; }
      const P = strG.attributes.position; for (let q = 0; q <= 20; q++) { const f = q / 20, loop = Math.sin(f * Math.PI), x = mix(ax - .035, hx + .012, f) - .035 * loop * (1 - f), y = mix(ay + .02, hy, f) - .05 * loop * (1 - drop), zz = mix(PD / 2 - .01, z + .014, Math.min(1, f * 2.2)); P.setXYZ(q * 2, x - .0045, y, zz); P.setXYZ(q * 2 + 1, x + .0045, y + .002, zz); } P.needsUpdate = true; }
    // FlowCrisp on the near phone
    hero.visible = close; world.visible = true;
    if (close) {
      const rise = back(t, day0 - .05, day0 + .75, 1.1), fl = Math.sin(t * 1.5) * .008; hero.position.set(0, 1.2 + fl - (1 - rise) * 2.2, 3); hero.rotation.set(0, mix(-1.0, 0, rise) + Math.sin(t * .9) * .03, mix(.18, 0, rise));
      const tA = C.tapAll, sl = ease(t, n4 - .16, n4 + .16), tP = C.tap + .3, hu = hero.u; hu.slide.value = 0; hu.wipe.value = 0;
      if (t < n4 - .16) { hu.map.value = A.a; hu.map2.value = A.b; const w = ease(t, tA, tA + .42); hu.wipe.value = w > 0 ? mix(.45, 1, w) : 0; }
      else if (sl < 1) { hu.map.value = A.b; hu.map2.value = A.d; hu.slide.value = Math.max(sl, .0001); } else hu.map.value = t < tP + .1 ? A.d : A.e3;
      const q = back(t, C.row - .2, C.row + .2, 1.6) * (1 - ease(t, n4 - .34, n4 - .16)), q2 = back(t, n4 + .2, n4 + .5, 1.4) * (1 - lin(t, tP + .08, tP + .1)), q3 = back(t, C.sched - .08, C.sched + .24, 1.8) * (t > tP + .1) * (1 - ease(t, C.yt - .1, C.yt + .2)); row.lift(t > C.row - .2 ? q : 0, .05); appr.lift(t > n4 + .2 ? q2 : 0, .04); done.lift(t > tP + .1 ? q3 : 0, .05);
      hu.spotK.value = clamp(Math.max(ease(t, C.puts - .05, C.puts + .3) * (1 - ease(t, n4 - .34, n4 - .16)), (t > tP + .1) * q3 * .0)); hu.spot.value = css(20, 396, 364, 56);
      tap(t, tA, 341, 369); if (t > n4) tap(t, tP, 76, 262, .13);
      appr.scale.multiplyScalar(1 - .03 * (ease(t, tP - .08, tP) - ease(t, tP, tP + .1)));
    }
    tiles.forEach((g, j) => { const s = [C.yt, C.ig, C.fb][j] - .1; g.visible = close && t > s; if (!g.visible) return; const q = back(t, s, s + .42, 1.7), fx = [-.215, .0, .215][j], fy = [.0, -.06, .0][j]; g.position.set(fx * q, 1.2 + PH / 2 + .28 + (fy - .28) * q + Math.sin(t * 2 + j) * .008, 3.1 + .42 * q); g.scale.setScalar(Math.max(.001, .12 + .40 * q)); g.rotation.set(0, (1 - q) * 2.2 + Math.sin(t * 1.4 + j * 2) * .09, (1 - q) * .6 - fx * .12); });

    // overlay
    const fw = (lang === "hi" ? T.w(0, 9) : T.w(0, 7)) - .06; el.hl.style.display = t < fw ? "" : "none"; const bt = lang === "hi" ? T.w(0, 7) : T.w(0, 6); el.hb.style.transform = `scale(${t < bt ? 1 : 1 + .16 * swing(t, bt, 2.2, 6)})`;
    const f0 = lang === "hi" ? T.w(0, 9) : T.w(0, 7), c0 = T.lines[0].e + .12, c1 = C.this - .12; el.cd.style.display = t >= fw && t < c1 + .1 ? "" : "none"; const n = Math.min(2, Math.floor(lin(t, c0, c1) * 3)); el.cdt.textContent = t < c0 ? X.find : `${X.find} · ${3 - n}`; el.cdb.style.transform = `scaleX(${1 - lin(t, c0, c1)})`; el.cd.style.transform = `scale(${.7 + .3 * back(t, fw, fw + .25, 2)})`;
    const g = groups.find((g) => t >= g.s && t < g.e && t < endT); const pill = close || all || away > .5; el.cap.className = "cap " + (pill ? "close" : "night"); el.cap.style.top = "1452px"; el.cap.style.display = g ? "" : "none"; const html = g ? g.map((w) => `<span class="${t >= w.s - .04 ? "on" : ""}" >${w.show}</span>`).join("") : ""; if (el.cap._h !== html) { el.cap._h = html; el.cap.innerHTML = html; }
    if (g) { const z = .9 + .1 * out(t, g.s, g.s + .14); el.cap.style.transform = pill ? `translateX(-50%) scale(${z})` : `scale(${z})`; }
    el.al.style.display = all && t < endT ? "" : "none"; if (all) { el.als.style.opacity = lin(t, C.six + .26, C.six + .36); el.alb.style.opacity = lin(t, C.alive - .06, C.alive + .04); el.alb.style.transform = `scale(${.6 + .4 * back(t, C.alive - .06, C.alive + .26, 2.4)})`; }
    el.demo.style.color = night ? "rgba(255,255,255,.55)" : "rgba(23,20,15,.5)"; const e = t - endT; el.end.style.display = e > 0 ? "" : "none"; el.demo.style.display = e > 0 || close || (night && t > C.this) ? "none" : "";
    if (e > 0) { el.end.style.opacity = lin(e, 0, .18); el.img.style.transform = `scale(${back(e, 0, .42, 1.8)})`; el.h1.style.transform = `translateY(${(1 - out(e, .08, .45)) * 70}px)`; el.h1.style.opacity = lin(e, .08, .25); el.p.style.transform = `translateX(-50%) scale(${Math.max(.001, back(e, .3, .66, 1.8))})`; const ff = C.free - .1 - endT; el.h2.style.opacity = lin(e, ff, ff + .15); el.h2.style.transform = `scale(${.8 + .2 * back(e, ff, ff + .3, 2)})`; }
    st.draw(i);
  }
  function neighbour(t) { const p = ph.skate, hit = C.this + .5; p.body.rotation.z = t > hit && t < day0 ? -.02 * (1 - swing(t, hit, 2.4, 6)) : 0; p.body.position.x = t > hit && t < day0 ? .02 : 0; }
  return { st, frame, marks: { back0, in0, count0, count1 }, frames: Math.round(T.end * S.FPS), T, C };
}
function tileShape(s, r) { const q = new THREE.Shape(), x = -s / 2; q.moveTo(x + r, x); q.lineTo(-x - r, x); q.absarc(-x - r, x + r, r, -Math.PI / 2, 0); q.lineTo(-x, -x - r); q.absarc(-x - r, -x - r, r, 0, Math.PI / 2); q.lineTo(x + r, -x); q.absarc(x + r, -x - r, r, Math.PI / 2, Math.PI); q.lineTo(x, x + r); q.absarc(x + r, x + r, r, Math.PI, Math.PI * 1.5); return q; }
