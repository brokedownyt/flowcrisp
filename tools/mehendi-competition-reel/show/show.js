// show.js: "Online Mehendi Competition — Henna Academy by Gulafsha" as a Coded Shorts Studio SHOW.
// Exports build(ctx) matching docs/FORMAT.md & docs/KITS.md. Pure function of time t.
import * as THREE from 'three';
import * as KIT from '../../../engine/kit/showkit.js';
import * as P from './plan.js';
import { COSTUMES } from './cast.js';
import * as WORLD from './world.js';
import * as PROPS from './props.js';
import * as ACTS from './acts.js';
import './states.js';

export async function build(ctx) {
  const T0 = performance.now();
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

  // 3. Golden-Hour Courtyard Light + Shadow Box + Focus Pulls + Gentle DOF
  const look = KIT.lookOf(ctx, {
    key: () => 'mehendi_gold',
    apply: () => {
      ctx.setState('mehendi_gold', false, true);
    },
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
    const celeb = t >= 41.15 ? 1 : 0;
    world.set({ t, celebration: celeb });
    props.set(t, { empty });
    if (!empty) acts.updateTools(t);
  };

  const poses = KIT.poseCache(acts.pose);
  const frame = KIT.frameOf(ctx, { look, shadow, cast, poses, world: worldFn, focus, dof });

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
