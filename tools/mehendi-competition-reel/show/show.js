// show.js: "Online Mehendi Competition — Henna Academy by Gulafsha" as a Coded Shorts Studio SHOW.
// Exports build(ctx) matching docs/FORMAT.md & docs/KITS.md. Pure function of time t.
import * as THREE from 'three';
import * as KIT from '../../../engine/kit/showkit.js';
import * as P from './plan.js';
import { COSTUMES } from './cast.js';
import * as WORLD from './world.js';
import * as PROPS from './props.js';
import * as ACTS from './acts.js';
import * as FX from './fx.js';
import './states.js';

export async function build(ctx) {
  const T0 = performance.now();
  // the signs use the font of the studio, so they look the same on every render machine
  const ff = new FontFace('MhFont', `url(${new URL('../../../engine/core/Montserrat.ttf', import.meta.url).href})`, { weight: '100 900' }); await ff.load(); document.fonts.add(ff);
  const before = new Set(ctx.scene.children);

  // 1. World + Hero Props + Cast
  const world = await WORLD.build(ctx);
  const props = PROPS.build(ctx);
  const cast = KIT.castOf(ctx, COSTUMES);
  const { G, DEF } = cast;
  const roots = KIT.rootsOf(ctx, before, cast, () => look.reset());

  // 2. Smooth 4-Take Cinema Cameras & Acting
  const cam = KIT.camerasOf(P.SHOTS, { dur: P.DUR });
  const acts = ACTS.make({ G, DEF, camAt: cam, props });
  const over = KIT.overrides();
  const H = P.HIT; let now = 0; const dusk = () => now >= P.CUT3;   // the finale is in the evening
  const fx = FX.build(ctx, { cuts: P.CUTS, camAt: cam,
    bursts: [
      { t0: H.banner, pos: [-1.9, .6, -1.6] }, { t0: H.banner + .08, pos: [1.7, .6, -1.6] }, { t0: H.free, pos: [-4.2, 1.5, -.2] }, { t0: H.seat, pos: [-8.75, 1.2, -.5], k: .8 },
      { t0: H.theme, pos: [5.05, 2.1, -.3], k: .8 }, { t0: H.join, pos: [.05, 1.2, .5], k: .8 }, { t0: H.fire, pos: [-1.5, .4, .4], dir: [.15, 1, 0], k: 1.15 }, { t0: H.fire + .1, pos: [1.5, .4, .4], dir: [-.15, 1, 0], k: 1.15 }],
    rockets: [[49.1, [-1.5, 6.0, -7], 2.0, [3.6, .7, 1.8]], [49.4, [1.5, 6.5, -7.5], 2.2, [3.4, 1.9, .4]], [49.8, [-.2, 5.7, -6.5], 1.7, [.5, 2.8, 2.6]], [50.2, [-1.9, 6.9, -8], 2.0, [3.2, 1.7, .4]], [50.5, [1.3, 5.8, -7], 1.9, [2.0, .9, 3.4]]].map(([t0, pos, r, col]) => ({ t0, pos, r, col })),
    rays: [{ t0: H.first, t1: 23.0, pos: [-4.2, 1.42, -.62], size: 3.0, k: .55 }, { t0: H.theme, t1: P.CUT3 + 1, pos: [5.05, 2.36, -.66], size: 2.6, k: .6 }, { t0: H.join, t1: 60, pos: [.02, 1.3, .55], size: 2.6, k: .3 }] });

  // 3. Golden-Hour Courtyard Light + Shadow Box + Focus Pulls + Gentle DOF
  const look = KIT.lookOf(ctx, {
    key: () => dusk() ? 'mehendi_dusk' : 'mehendi_gold',
    apply: k => { ctx.setState(k || (dusk() ? 'mehendi_dusk' : 'mehendi_gold'), false, true); },
  });
  const shadow = KIT.shadowBox(ctx, {
    rise: [2.2, 6.0],
    low:  { half: 12, ahead: 6 },
    high: { half: 22, ahead: 10 },
    dist: 110, near: 20, far: 220, bias: -.0004, normalBias: .03,
  });

  const focusTargets = {
    gulafsha: t => acts.head('gulafsha', t),
    meera:    t => acts.head('meera', t),
    easel:    props.anchors.easel,
    banner:   props.anchors.banner,
    podium:   props.anchors.podium,
    mixology: props.anchors.mixology,
    calendar: props.anchors.calendar,
    mystery:  props.anchors.mystery,
    phone:    props.anchors.phone,
  };
  const focus = KIT.focusOf({ keys: P.FOCUS, targets: focusTargets, cuts: P.CUTS, pull: .45 });
  const dof = () => 0;

  // 4. Pure World Frame Update
  const worldFn = (t, { empty = false } = {}) => {
    const celeb = t >= P.HIT.fire ? 1 : 0;
    world.set({ t, celebration: celeb, dusk: dusk() });
    props.set(t, { empty });
    fx.set(t, { empty, dusk: dusk() });
    if (!empty) acts.updateTools(t);
  };

  const poses = KIT.poseCache(acts.pose);
  const draw = KIT.frameOf(ctx, { look, shadow, cast, poses, world: worldFn, focus, dof });
  const frame = (ts, tc, c, o) => { now = tc; return draw(ts, tc, c, o); };

  return KIT.apiOf({
    dur: P.DUR,
    ground: P.groundH,
    cast,
    frame,
    poses,
    main: acts.main,
    look,
    over,
    roots,
    cam,
    cuts: P.CUTS,
    keys: Object.fromEntries(P.SHOTS.map((s, i) => ['S' + (i + 1), s.keys])),
    buildMs: Math.round(performance.now() - T0),
  });
}
