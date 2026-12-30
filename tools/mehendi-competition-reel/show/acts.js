// acts.js: Calm, expressive Coded Shorts Studio acting for all 5 Indian artists.
// Uses actkit.js (beats, bodyS, feetOn, fit, mkTool, onTool, breath, sway, exOf, faceCam) + figure.js (exprTrack, talkE).
import * as THREE from 'three';
import * as R from '../../../engine/cast/figure.js';
import {
  V, bodyS, breath, sway, feetOn, fit, faceCam, mkTool, onTool, exOf, env3,
} from '../../../engine/kit/actkit.js';
import { SPOT, CUT1, CUT2, CUT3, T, ss, lerp, clamp } from './plan.js';

const PI = Math.PI;
const mix3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

export function make({ G, DEF, camAt, props }) {
  const camV = t => V(...camAt(t).slice(0, 3));
  const face = faceCam(camV);

  // Is narrator actively speaking? (Drives natural mouth talking animation on Gulafsha!)
  const isTalking = t =>
    (t > T.l1[0] && t < T.l1[1]) ||
    (t > T.l2[0] && t < T.l2[1]) ||
    (t > T.l3[0] && t < T.l3[1]) ||
    (t > T.l4[0] && t < T.l4[1]) ||
    (t > T.l5[0] && t < T.l5[1]) ||
    (t > T.l6[0] && t < T.l6[1]);

  // Helper: smooth hand target in character local frame (right, up, forward)
  const handPos = (spot, yaw, r, u, f, kind = 'open') => {
    const fx = Math.cos(yaw), fz = Math.sin(yaw);
    const rx = -Math.sin(yaw), rz = Math.cos(yaw);
    return { grip: V(spot.x + rx * r + fx * f, u, spot.z + rz * r + fz * f), kind };
  };

  // ── 1. GULAFSHA (Lead Host) ──
  const gulFaces = R.exprTrack([
    [-1,    exOf(DEF.gulafsha, 'grin')],
    [4.2,   exOf(DEF.gulafsha, 'proud'), .25],
    [8.4,   exOf(DEF.gulafsha, 'grin'), .25],
    [16.0,  exOf(DEF.gulafsha, 'proud'), .25],
    [18.6,  exOf(DEF.gulafsha, 'laugh'), .25],
    [23.3,  exOf(DEF.gulafsha, 'grin'), .25],
    [29.8,  exOf(DEF.gulafsha, 'proud'), .25],
    [35.4,  exOf(DEF.gulafsha, 'wink'), .20],
    [41.2,  exOf(DEF.gulafsha, 'grin'), .25],
    [45.0,  exOf(DEF.gulafsha, 'laugh'), .25],
  ], 11);

  function gulConeTool(t) {
    // 0..3.6s: tip gracefully traces golden mandala on bridal easel; 3.6..15.6s: held cleanly by her easel-side left hand!
    const drawU = 1 - ss(3.2, 4.1, t);
    const a = t * 2.4;
    const tipDraw = V(0.46 + Math.cos(a) * .12, 1.12 + Math.sin(a * 1.5) * .11, 0.52);
    const tipWave = V(-0.02 + .04 * Math.sin(t * 2.2), 1.00 + .05 * Math.sin(t * 2.8), 0.54);
    const tip = tipWave.clone().lerp(tipDraw, drawU);
    const dir = V(.30, .88, -.15).lerp(V(-.45, .65, -.35), drawU).normalize();
    return mkTool(tip, dir, V(0, 1, 0), props.gulCone.len);
  }

  function gulafshaPose(t) {
    let px, pz, yaw;
    if (t < CUT1) {
      [px, pz] = SPOT.gulafsha.p; yaw = SPOT.gulafsha.yaw;
    } else if (t < CUT2) {
      // Smooth glide from Podium to Mixology during 22.8 -> 24.4s (when camera glides left!)
      const u = ss(22.8, 24.4, t);
      px = lerp(SPOT.gul_pod.p[0], SPOT.gul_mix.p[0], u);
      pz = lerp(SPOT.gul_pod.p[1], SPOT.gul_mix.p[1], u);
      yaw = lerp(SPOT.gul_pod.yaw, SPOT.gul_mix.yaw, u);
    } else if (t < CUT3) {
      [px, pz] = SPOT.gul_cal.p; yaw = SPOT.gul_cal.yaw;
    } else {
      [px, pz] = SPOT.gul_fin.p; yaw = SPOT.gul_fin.yaw;
    }

    const spot = V(px, 0, pz);
    const cheer = env3(t, 44.8, 45.2, 49.5, 50.3);
    const lean = t < 3.6 ? .12 : (t >= 23.4 && t < 29.5 ? .14 : .03 - .06 * cheer);
    const drop = t < 3.6 ? .04 : .02 - .03 * Math.abs(Math.sin(t * 5.2)) * cheer;
    const twist = .06 * Math.sin(t * 1.3);
    const S = bodyS(G.gulafsha, spot, yaw, [lean, drop, 0, 0, twist, .02 * Math.sin(t * 1.1)], { bob: breath(t, 1) });
    S.feet = feetOn(spot, yaw, { L: [-.15, .04], R: [.15, -.03] });

    if (t < CUT1) {
      // Easel-side Left hand holds hero Mehendi Cone; outer Right hand waves warmly to camera-left (100% clear of face!)
      const cone = gulConeTool(t);
      const waveR = ss(4.2, 5.0, t);
      S.hands = {
        L: onTool(cone, .45, 'cone'),
        R: handPos(spot, yaw, .42, .86 + .24 * waveR + .05 * Math.sin(t * 3.5) * waveR, .14, waveR > .4 ? 'wave' : 'open'),
      };
    } else if (t < 23.0) {
      // Scene 3 (Podium): Proud presenting gesture toward the 3 trophies!
      const lift = ss(16.2, 17.0, t);
      S.hands = {
        R: handPos(spot, yaw, .26, .88 + .14 * lift, .34, 'open'),
        L: handPos(spot, yaw, -.36, .95 + .30 * lift + .04 * Math.sin(t * 2.5), .32, 'point'),
      };
    } else if (t < CUT2) {
      // Scene 4 (Mixology): Stirring lush emerald henna bowl with R hand, welcoming L hand!
      const a = t * 2.6;
      const stir = V(-8.75 + Math.cos(a) * .12, 1.24, -0.80 + Math.sin(a) * .12);
      S.hands = {
        R: { grip: stir, kind: 'grip' },
        L: handPos(spot, yaw, -.34, 1.08 + .05 * Math.sin(t * 2.4), .26, 'open'),
      };
    } else if (t < CUT3) {
      // Scene 5 (Calendar): Points to 11 JAN (30-33s), then 12 JAN (33-35.3s), then cheeky gesture for Mystery Theme!
      const p12 = ss(32.8, 33.4, t);
      const mys = ss(35.3, 36.0, t);
      const ptrR = mix3([.38, 1.25, .36], [.44, 1.32, .32], p12);
      S.hands = {
        R: handPos(spot, yaw, ptrR[0], ptrR[1] + .04 * Math.sin(t * 3) * mys, ptrR[2], mys > .5 ? 'wave' : 'point'),
        L: handPos(spot, yaw, -.28, .88 + .24 * mys, .24, 'open'),
      };
    } else {
      // Scene 6 (Finale): Joyful double-wave celebration!
      const w = .08 * Math.sin(t * 6.5);
      S.hands = {
        R: handPos(spot, yaw, .36, 1.34 + w, .24, 'wave'),
        L: handPos(spot, yaw, -.36, 1.30 - w, .24, 'wave'),
      };
    }

    const lookTgt = t < 3.4 ? V(0.52, 1.12, 0.55) : camV(t);
    S.lookAt = face(spot, lookTgt, t);
    S.head = { pitch: .02 * Math.sin(t * 2.1), yaw: 0, tilt: sway(t, 1) };
    const fE = gulFaces(t);
    S.E = isTalking(t) ? { ...fE.E, ...R.talkE(t, true, 3) } : fE.E;
    S.sq = fE.sq;
    S.seed = 1;
    return fit(G.gulafsha, S);
  }

  // ── 2. MEERA (Enthusiastic Beginner Participant) ──
  const meeFaces = R.exprTrack([
    [-1,    exOf(DEF.meera, 'calm')],
    [3.8,   exOf(DEF.meera, 'grin'), .20],
    [16.6,  exOf(DEF.meera, 'surprise'), .18],
    [20.2,  exOf(DEF.meera, 'grin'), .25],
    [23.8,  exOf(DEF.meera, 'laugh'), .20],
    [30.0,  exOf(DEF.meera, 'calm'), .25],
    [35.5,  exOf(DEF.meera, 'surprise'), .18],
    [41.2,  exOf(DEF.meera, 'grin'), .20],
    [44.9,  exOf(DEF.meera, 'laugh'), .20],
  ], 22);

  function meeConeTool(t) {
    const pop = ss(3.8, 4.7, t);
    const tip = V(1.08 + .05 * Math.cos(t * 3.1), 1.05 + .22 * pop + .07 * Math.sin(t * 3.8) * pop, -0.18);
    const dir = V(.55, .75, .28).normalize();
    return mkTool(tip, dir, V(0, 1, 0), props.meeCone.len);
  }

  function meeraPose(t) {
    let px, pz, yaw;
    if (t < CUT1) {
      [px, pz] = SPOT.meera.p; yaw = SPOT.meera.yaw;
    } else if (t < CUT2) {
      const u = ss(22.8, 24.4, t);
      px = lerp(SPOT.mee_pod.p[0], SPOT.mee_mix.p[0], u);
      pz = lerp(SPOT.mee_pod.p[1], SPOT.mee_mix.p[1], u);
      yaw = lerp(SPOT.mee_pod.yaw, SPOT.mee_mix.yaw, u);
    } else if (t < CUT3) {
      [px, pz] = SPOT.mee_cal.p; yaw = SPOT.mee_cal.yaw;
    } else {
      [px, pz] = SPOT.mee_fin.p; yaw = SPOT.mee_fin.yaw;
    }

    const spot = V(px, 0, pz);
    // Cute excited hops at key reveals (staggered 3 frames after beat!)
    const hop =
      Math.max(0, Math.sin(PI * clamp((t - 4.3) / .45))) * .12 +
      Math.max(0, Math.sin(PI * clamp((t - 16.85) / .42))) * .14 +
      Math.max(0, Math.sin(PI * clamp((t - 24.2) / .45))) * .14 +
      Math.max(0, Math.sin(PI * clamp((t - 45.0) / .45))) * .15;

    const S = bodyS(G.meera, spot, yaw, [.04 - .12 * hop, -.05 * hop, 0, 0, -.05 * Math.sin(t * 1.4), .02], { bob: breath(t, 2) + hop });
    S.feet = feetOn(spot, yaw, { L: [-.14, .03], R: [.14, -.04] });

    if (t < CUT1) {
      const cone = meeConeTool(t);
      const excited = ss(4.0, 4.9, t);
      S.hands = {
        L: onTool(cone, .45, 'cone'),
        R: handPos(spot, yaw, .30, .86 + .32 * excited + .06 * Math.sin(t * 4.2) * excited, .22, excited > .4 ? 'wave' : 'open'),
      };
    } else if (t < 23.0) {
      // Jaw-drop hands up by cheeks/chest at the gleaming trophies!
      const wow = ss(16.6, 17.2, t);
      S.hands = {
        L: handPos(spot, yaw, -.24, .92 + .26 * wow, .26, 'open'),
        R: handPos(spot, yaw, .26, .92 + .26 * wow, .26, 'open'),
      };
    } else if (t < CUT2) {
      // Clapping / excited wave for Free Mixology Class!
      const w = .08 * Math.sin(t * 6.0);
      S.hands = {
        L: handPos(spot, yaw, -.32, 1.24 + w, .24, 'wave'),
        R: handPos(spot, yaw, .32, 1.24 - w, .24, 'wave'),
      };
    } else if (t < CUT3) {
      // Curious lean & surprised hands when ? Mystery Theme pops!
      const wow = ss(35.4, 36.1, t);
      S.hands = {
        L: handPos(spot, yaw, -.28, .92 + .28 * wow, .26, 'open'),
        R: handPos(spot, yaw, .28, .96 + .22 * wow, .28, 'point'),
      };
    } else {
      // Finale: reaches out cleanly to TAP the DM "JOIN" button on the 3D Smartphone at 44.8s, then cheers!
      const tapU = env3(t, 44.1, 44.75, 45.0, 45.55);
      const cheer = ss(45.3, 46.0, t);
      const tapHand = V(0.22, 1.05, 0.96);
      const waveHand = handPos(spot, yaw, -.36, 1.32 + .08 * Math.sin(t * 6.8), .22, 'wave');
      S.hands = {
        L: tapU > .05 ? { mix: [waveHand, { grip: tapHand, kind: 'point' }, tapU] } : waveHand,
        R: handPos(spot, yaw, .34, 1.28 - .08 * Math.sin(t * 6.8) * cheer, .24, 'wave'),
      };
    }

    const lookTgt =
      t < 3.8 ? V(0.52, 1.12, 0.55) :
      t >= 15.6 && t < 23.0 ? V(-4.2, 1.25, -0.35) :
      t >= 23.0 && t < 29.55 ? V(-8.75, 1.10, -0.85) :
      t >= 35.2 && t < 41.15 ? V(5.05, 1.20, -0.35) :
      camV(t);
    S.lookAt = face(spot, lookTgt, t);
    S.head = { pitch: -.06 * hop, yaw: 0, tilt: sway(t, 2) };
    const fE = meeFaces(t);
    S.E = fE.E; S.sq = fE.sq;
    S.seed = 2;
    return fit(G.meera, S);
  }

  // ── 3. CHEERING COURTYARD ARTISTS (Sana, Ananya, Zoya) — Staggered reactions! ──
  function makeCheerPose(roleKey, spotObj, seed, delay) {
    const spot = V(spotObj.p[0], 0, spotObj.p[1]);
    const yaw = spotObj.yaw;
    return t => {
      const tt = t - delay;
      const cheer = env3(tt, 8.6, 9.2, 15.4, 15.8) + env3(tt, 41.5, 42.2, 49.8, 50.3);
      const hop = cheer > .2 ? Math.abs(Math.sin(tt * 4.8 + seed)) * .06 * Math.min(1, cheer) : 0;
      const S = bodyS(G[roleKey], spot, yaw, [.02 - .05 * hop, -.02 * hop, 0, 0, .04 * Math.sin(tt * 1.2 + seed), 0], { bob: breath(t, seed) + hop });
      S.feet = feetOn(spot, yaw, { L: [-.13, .02], R: [.13, -.02] });
      const w = .07 * Math.sin(tt * 5.8 + seed);
      const up = clamp(cheer);
      S.hands = {
        L: handPos(spot, yaw, -.32, .85 + .42 * up + w * up, .22, up > .3 ? 'wave' : 'open'),
        R: handPos(spot, yaw, .32, .85 + .42 * up - w * up, .22, up > .3 ? 'wave' : 'open'),
      };
      S.lookAt = face(spot, camV(t), t);
      S.head = { pitch: 0, yaw: 0, tilt: sway(t, seed) };
      S.E = R.expr(exOf(DEF[roleKey], up > .3 ? 'grin' : 'calm'));
      S.seed = seed;
      return fit(G[roleKey], S);
    };
  }

  const sanaPose   = makeCheerPose('sana',   SPOT.sana,   3, 0.08);
  const ananyaPose = makeCheerPose('ananya', SPOT.ananya, 4, 0.16);
  const zoyaPose   = makeCheerPose('zoya',   SPOT.zoya,   5, 0.24);

  const pose = t => ({
    gulafsha: gulafshaPose(t),
    meera:    meeraPose(t),
    sana:     sanaPose(t),
    ananya:   ananyaPose(t),
    zoya:     zoyaPose(t),
  });

  function updateTools(t) {
    if (t < CUT1) {
      const gc = gulConeTool(t);
      props.gulCone.place(gc.tip, gc.dir, gc.face);
      const mc = meeConeTool(t);
      props.meeCone.place(mc.tip, mc.dir, mc.face);
    }
  }

  const head = (role, t) => {
    const ps = pose(t)[role];
    return ps ? R.solve(G[role], ps).Hc.clone() : V(0, 1.3, 0);
  };

  return {
    pose,
    updateTools,
    head,
    main: t => t < CUT1 ? ['gulafsha', 'meera'] : ['gulafsha', 'meera'],
  };
}
