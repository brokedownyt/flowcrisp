// show.js: "Free Online Mehendi Competition, Henna Academy by Gulafsha" as a Coded Shorts Studio show (v4). Pure function of the time t.
import * as THREE from 'three';
import * as KIT from '../../../engine/kit/showkit.js';
import * as P from './plan.js';
import * as COURT from './court.js';
import * as SETS from './sets.js';
import * as ACTS from './acts.js';
import * as FX from './fx.js';
import './states.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// per place: near plane, blur (px), sharp range (m), shadow box, radius of the contact shadows
const LENS = {
  mac: { near: .03, dof: 7, range: .055, half: .85, sh: [0, -.05], dist: 14, sn: 4, sf: 26, bias: -.0003, nb: .0012, ao: .05 },
  ph: { near: .03, dof: 6, range: .05, half: .85, sh: [0, -.05], dist: 14, sn: 4, sf: 26, bias: -.0003, nb: .0012, ao: .05 },
  main: { near: .1, dof: 3.2, range: .8, half: 5.2, sh: [0, -.6], dist: 60, sn: 20, sf: 110, bias: -.0003, nb: .010, ao: .30 },
  pr: { near: .1, dof: 3.6, range: .55, half: 1.7, sh: [0, -.1], dist: 30, sn: 10, sf: 60, bias: -.0003, nb: .004, ao: .14 },
  mx: { near: .1, dof: 3.6, range: .55, half: 1.8, sh: [0, -.1], dist: 30, sn: 10, sf: 60, bias: -.0003, nb: .004, ao: .14 },
  cal: { near: .08, dof: 3, range: .40, half: 1.9, sh: [0, .3], dist: 30, sn: 10, sf: 60, bias: -.0003, nb: .003, ao: .10 },
};
export async function build(ctx) {
  const T0 = performance.now();
  // the signs use the font of the studio, so they look the same on every render machine
  const ff = new FontFace('MhFont', `url(${new URL('../../../engine/core/Montserrat.ttf', import.meta.url).href})`, { weight: '100 900' }); await ff.load(); document.fonts.add(ff);
  const before = new Set(ctx.scene.children);
  const TX = await COURT.loadTextures(), K = COURT.kit(TX), court = await COURT.build(ctx, TX, K); K.flush(court.group);
  const sets = SETS.build(ctx, TX, K), acts = ACTS.build(ctx, TX, sets), cast = KIT.castOf(ctx, {}), roots = KIT.rootsOf(ctx, before, cast, () => look.reset());
  const cam = KIT.camerasOf(P.SHOTS, { dur: P.DUR }), over = KIT.overrides(), H = P.HIT, [px, , pz] = P.AT.prize, [mx, , mz] = P.AT.mix, [cx, , cz] = P.AT.cal; let now = 0; const dusk = () => now >= P.DUSK;
  const fx = FX.build(ctx, { cuts: P.WIPES, camAt: cam,
    bursts: [{ t0: H.banner, pos: [-1.7, .8, -1.2] }, { t0: H.banner + .08, pos: [1.7, .8, -1.2] }, { t0: H.free, pos: [px, 1.0, pz - .55], k: .62, s: .5 }, { t0: H.seat, pos: [mx, 1.0, mz - .75], k: .62, s: .5 }, { t0: H.fire, pos: [-1.6, .4, .2], dir: [.15, 1, 0], k: 1.1 }, { t0: H.fire + .1, pos: [1.6, .4, .2], dir: [-.15, 1, 0], k: 1.1 }],
    rockets: [[48.98, [-2.4, 19, -20], 4.4, [3.6, .7, 1.8]], [49.25, [3.4, 21.5, -21], 5.0, [3.4, 1.9, .4]], [49.6, [-1.4, 23, -20], 4.6, [.5, 2.8, 2.6]], [50.0, [-4.6, 18.5, -21], 4.8, [3.2, 1.7, .4]], [50.3, [2.8, 18, -20], 4.6, [2.0, .9, 3.4]]].map(([t0, pos, r, col]) => ({ t0, pos, r, col })),
    rays: [{ t0: H.theme, t1: P.DUSK + 1, pos: [cx, 1.28, cz + .16], size: 1.5, k: .35 }] });
  const look = KIT.lookOf(ctx, { key: () => dusk() ? 'mehendi_dusk' : 'mehendi_gold', apply: k => ctx.setState(k || 'mehendi_gold', false, true) });
  const zoneAt = t => P.shotAt(t).zone, C0 = { main: [0, 0, 0], mac: P.AT.macro, ph: P.AT.phone, pr: P.AT.prize, mx: P.AT.mix, cal: P.AT.cal };
  const shadow = () => { const z = zoneAt(now), L = LENS[z], c = C0[z]; ctx.setShadow({ cx: c[0] + L.sh[0], cz: c[2] + L.sh[1], half: L.half, dist: L.dist, near: L.sn, far: L.sf, bias: L.bias, normalBias: L.nb }); };
  const range = [.1, 9000], poses = KIT.poseCache(() => ({}));
  const worldFn = (t, { empty = false } = {}) => { const z = zoneAt(t); court.set(t, { dusk: dusk(), cheer: t >= H.fire ? 1 : 0, wide: z !== 'cal' }); court.group.visible = z !== 'cal'; sets.set(t); empty ? acts.off() : acts.set(t, z); fx.set(t, { empty, dusk: dusk() }); };
  const focusAt = t => { const z = zoneAt(t), c = cam(t); return V(c[3], c[4], c[5] + (z === 'main' ? .12 : z === 'mx' ? .1 : z === 'cal' && t > 36.6 ? .1 : 0)); };
  const draw = KIT.frameOf(ctx, { range, look, shadow, cast, poses, world: worldFn, focus: focusAt, dof: () => 0 });
  const frame = (ts, tc, c, o = {}) => { now = tc; const z = zoneAt(tc), L = LENS[z]; range[0] = L.near; look.adj.expo = z === 'cal' ? -.85 : z === 'mac' ? -.22 : 0; ctx.scene.updateMatrixWorld(); const r = draw(ts, tc, c, o); ctx.post.P.aoRad = L.ao; const wide = z === 'main' && cam(tc)[2] > 4; ctx.setFocus(o.focus || focusAt(tc), { max: (wide ? 0 : L.dof) * (o.blur ?? 1), range: L.range, sky: .6 }); return r; };
  return KIT.apiOf({ dur: P.DUR, ground: P.groundH, cast, frame, poses, main: acts.main, look, over, roots, cam, cuts: P.CUTS, keys: Object.fromEntries(P.SHOTS.map((s, i) => ['S' + (i + 1), s.keys])), buildMs: Math.round(performance.now() - T0) });
}
