// acts.js: who is where and what everybody does. Poses are pure functions of the time t.
import * as THREE from 'three';
import * as HN from './henna.js';
import { makeWoman } from './women.js';
import { coneFor, coneTip } from './sets.js';
import { WORDS } from './words.js';
import { AT, HIT, ss, clamp, lerp } from './plan.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), S = Math.sin, PI = Math.PI, Y0 = .018;
const mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
// the mouth follows the measured words; a blink every few seconds
export const talk = t => { for (const [, w, a, b] of WORDS) if (t >= a && t <= b) { const n = Math.max(1, Math.round(w.length / 2.6)), u = (t - a) / (b - a); return .22 + .68 * Math.abs(S(PI * n * u)) * (1 - .3 * u); } return 0; };
const blink = (t, s) => { const x = (t + s * 1.37) % (2.7 + s * .31); return x < .13 ? Math.abs(x - .065) / .065 : 1; };
const wave = (t, a, b, f = .3) => ss(a, a + f, t) * (1 - ss(b - f, b, t));

export function build(ctx, TX, sets) {
  const mk = c => HN.skinSet({ px: 512, skin: c }).map, tx = mk([240, 196, 164]), W = {}, add = (id, name, sit) => { W[id] = { id, sit, w: makeWoman(ctx, name, TX, { sit, skinTex: tx }) }; ctx.scene.add(W[id].w.group); return W[id]; };
  for (const n of ['gulafsha', 'meera', 'sana', 'ananya', 'zoya']) { add(n + 'S', n, true); add(n, n, false); }
  const cones = { gulafshaS: coneFor(W.gulafshaS.w, 'R'), meeraS: coneFor(W.meeraS.w, 'R'), sanaS: coneFor(W.sanaS.w, 'R') };
  const SEAT = { gulafshaS: [0, Y0, .32, 0], meeraS: [.70, Y0, -.52, .62], ananyaS: [1.30, Y0, -.64, -.80], sanaS: [-1.86, Y0, -.05, .75], zoyaS: [-1.27, Y0, -.40, -.60] };
  const STAND = { gulafsha: [0, Y0, .1, 0], meera: [.62, Y0, -.25, -.12], sana: [-.62, Y0, -.25, .12], ananya: [1.16, Y0, -.75, -.2], zoya: [-1.16, Y0, -.75, .2] };
  // an artist who draws on the hand of the neighbour: the tip of the cone goes to the point q (world)
  const toolHand = (q, dirW, backW) => { const d = dirW.clone().normalize(), b = backW.clone().addScaledVector(d, -backW.dot(d)).normalize(), x = V().crossVectors(b, d), T = coneTip('R'), wr = q.clone().sub(V().addScaledVector(x, T.x).addScaledVector(b, T.y).addScaledVector(d, T.z)); return { world: wr, dirW: d, backW: b, pose: 'pinch', elbow: [-.7, -1.3, -.1] }; };
  const LAP = { at: [.13, .36, .30], dir: [-.55, -.25, .75], back: [.1, 1, .25], pose: 'open' };
  const cheerArms = (t, k, i) => { const u = S(t * 9 + i * 1.7) * .035, s = k === 'L' ? 1 : -1; return { at: [s * (.24 + .02 * S(t * 5 + i)), 1.0, .10], dy: u, dir: [s * .25, 1, .12], back: [0, -.1, -1], pose: 'open', elbow: [s, -.4, -.1] }; };
  const smile = (t, i, o = {}) => ({ open: blink(t, i), smile: .8, mouth: 0, brow: .15, ...o });

  function seated(t) {
    const hy = .265, ch = wave(t, HIT.unroll - .05, 15.9, .25), P = {};
    // Gulafsha speaks to the camera; her hands follow the words
    { const m = talk(t), g1 = wave(t, 2.5, 4.4), g2 = wave(t, 4.65, 5.7), g3 = wave(t, 6.6, 8.55), g4 = wave(t, 8.65, 10.8, .35), up = ch, br = S(t * 2.1);
      let R = { at: [-.17, .50 + .015 * br, .30], dir: [.35, .25, .85], back: [-.2, .9, -.2] }, L = { at: [.17, .40, .30], dir: [-.4, -.1, .85], back: [.1, 1, .2] };
      const go = (A, u, at, dir, back) => { A.at = mix(A.at, at, u); A.dir = mix(A.dir, dir, u); A.back = mix(A.back, back, u); };
      go(R, g1, [-.10, .57 + .03 * S(t * 5), .32], [.55, .35, .7], [-.6, .7, -.2]); go(L, g1, [.20, .50 + .03 * S(t * 4.3), .28], [.1, .75, .6], [0, .5, -.9]); go(L, g2, [.30, .60, .20], [.75, .55, .35], [.3, .2, -1]); go(R, g3, [-.20, .66 + .05 * S(t * 7), .26], [-.1, 1, .25], [-.2, .1, -1]); go(L, g3, [.22, .52, .26], [.3, .7, .5], [0, .4, -1]); go(R, g4, [-.33, .62, .18], [-.85, .4, .3], [-.3, .5, -.9]); go(L, g4, [.06, .50, .24], [-.8, .5, .3], [.2, .1, 1]); go(L, up, [.26, .90 + .03 * S(t * 9), .10], [.2, 1, .1], [0, -.1, -1]); go(R, up, [-.26, .92 + .03 * S(t * 9 + 1), .10], [-.2, 1, .1], [0, -.1, -1]);
      P.gulafshaS = { lean: .05 + .02 * br - .05 * up, twist: .06 * S(t * .9) - .22 * g4 + .15 * g2, side: .025 * S(t * 1.3), head: { yaw: .10 * S(t * 1.1) + .30 * g2 - .30 * g4, pitch: .03 * S(t * 2.7) + .05 * m - .12 * up, tilt: .06 * S(t * 1.4) }, swing: S(t * 3) * .3, face: smile(t, 1, { mouth: m, brow: .25 + .3 * m, smile: .72, joy: up * .6 }), R: { ...R, pose: up > .5 ? 'fist' : 'pinch', elbow: [-.9, -.8, -.3] }, L: { ...L, pose: 'open', elbow: [.9, -.8, -.3] } }; }
    // two pairs: Meera draws on Ananya, Sana draws on Zoya
    const pair = (art, cli, s, i, look) => { const A = SEAT[art], C = SEAT[cli], a = V(A[0], 0, A[2]), c = V(C[0], 0, C[2]), m = a.clone().lerp(c, .43), to = a.clone().sub(c).setY(0).normalize(), hp = m.clone().add(V(0, .47, .24)), tip = hp.clone().addScaledVector(to, .085).add(V(.010 * S(t * 3.1), .026, .010 * Math.cos(t * 2.7)));
      P[cli] = { lean: .10 * (1 - ch), twist: 0, head: { yaw: s * -.45 * (1 - ch) + .1 * S(t + i), pitch: .20 * (1 - ch) - .15 * ch, tilt: .05 * S(t * 1.2 + i) }, face: smile(t, i + 3, { lookX: s * -.4, lookY: -.3 * (1 - ch), joy: ch * .7, mouth: ch * .55 }), [s > 0 ? 'R' : 'L']: { world: hp, dirW: to.clone().add(V(0, -.12, 0)), backW: V(0, 1, .15), pose: 'flat' }, [s > 0 ? 'L' : 'R']: ch > .5 ? { at: [(s > 0 ? 1 : -1) * .25, .88 + .03 * S(t * 9 + i), .1], dir: [0, 1, .1], back: [0, 0, -1], pose: 'open' } : { ...LAP, at: [(s > 0 ? 1 : -1) * .13, .36, .30], dir: [(s > 0 ? -1 : 1) * .55, -.25, .75] } };
      const lk = look(t), T = toolHand(tip, V(s * .55, -.55, -.55), V(-s * .2, .85, .3)); P[art] = { lean: .16 * (1 - ch) + .02 * S(t * 2 + i), twist: s * .22 * (1 - lk), head: { yaw: s * .40 * (1 - lk) * (1 - ch) - (A[3] * .95 - .1) * Math.max(lk, ch) + .06 * S(t * 1.2 + i), pitch: .36 * (1 - lk) * (1 - ch) - .12 * ch, tilt: s * -.08 }, swing: .2 * S(t * 2.4 + i), face: smile(t, i, { lookY: -.7 * (1 - lk) * (1 - ch), lookX: s * .3 * (1 - lk), joy: ch * .7, mouth: ch * .5, brow: .2 + .3 * lk }), R: T, L: ch > .5 ? { at: [.25, .90 + .03 * S(t * 9 + i * 2), .1], dir: [.1, 1, .1], back: [0, 0, -1], pose: 'open' } : { at: [.10, .42, .30], dir: [-s * -.6, -.1, .75], back: [.1, 1, .2], pose: 'open' } }; };
    pair('meeraS', 'ananyaS', 1, 2, t => wave(t, 4.55, 6.0)); pair('sanaS', 'zoyaS', 1, 4, () => 0);
    void hy; for (const k in P) { const q = SEAT[k]; P[k].p = [q[0], q[1], q[2]]; P[k].yaw = q[3]; } return P;
  }
  function standing(t) {   // the evening finale: everybody cheers
    const P = {}; Object.keys(STAND).forEach((k, i) => { const q = STAND[k], j = Math.max(0, S(t * 7.5 + i * 1.3)), a = {}; for (const s of ['L', 'R']) { const c = cheerArms(t, s, i); c.at = [c.at[0], c.at[1] + .38 + c.dy, c.at[2]]; a[s] = c; } if (i === 0) a.R = { at: [-.045, .93, .22], dir: [.10, 1, .12], back: [-1, .1, .1], pose: 'flat' }, a.L = { at: [.045, .93, .22], dir: [-.10, 1, .12], back: [1, .1, .1], pose: 'flat' };
      P[k] = { p: [q[0], q[1] + (i ? .035 * j : 0), q[2]], yaw: q[3], side: .04 * S(t * 3.7 + i), sway: .10 * S(t * 3.7 + i), head: { yaw: .08 * S(t * 2 + i), pitch: -.08, tilt: .08 * S(t * 3.7 + i) }, swing: S(t * 5 + i) * .4, face: smile(t, i, { mouth: i ? .6 : Math.max(.15, talk(t)), joy: i ? .8 : .3, smile: 1 }), ...a }; }); return P;
  }
  function prize(t) { const x = AT.prize[0], z = AT.prize[2], ch = HIT.free - .1, P = {}; [['gulafsha', -.52, -.72, .22, 0], ['meera', .54, -.74, -.22, 2]].forEach(([k, dx, dz, yaw, i]) => { const s = dx < 0 ? 1 : -1, near = s > 0 ? 'L' : 'R', far = s > 0 ? 'R' : 'L', u = ss(ch, ch + .3, t), pres = { at: [s * .30, .98 + .02 * S(t * 3 + i), .20], dir: [s * .8, .5, .4], back: [0, .3, -1], pose: 'open' }, clap = Math.abs(S(t * 11 + i)) * .07; P[k] = { p: [x + dx, 0, z + dz], yaw, side: .03 * S(t * 2 + i), sway: .05 * S(t * 2 + i), head: { yaw: s * .22 + .06 * S(t * 1.7), pitch: .06 - .1 * u, tilt: .05 * S(t * 1.6 + i) }, swing: S(t * 3) * .3, face: smile(t, i, { mouth: i ? .45 * u : talk(t), joy: .5 * u, lookX: s * .4 * (1 - u), lookY: -.2, brow: .4 }), [near]: u > .5 ? { at: [s * (.05 + clap), 1.05, .24], dir: [-s * .1, 1, .3], back: [s, 0, .1], pose: 'flat' } : pres, [far]: u > .5 ? { at: [-s * (.05 + clap), 1.05, .24], dir: [s * .1, 1, .3], back: [-s, 0, .1], pose: 'flat' } : { at: [-s * .10, .86, .19], dir: [s * .9, .2, .3], back: [-s * .1, .2, 1], pose: 'open' } }; }); return P; }
  function mixing(t) { const top = sets.spoonTop(t), m = talk(t), show = wave(t, 24.3, 26.6), seat = wave(t, HIT.seat - .3, 30); return { gulafsha: { p: [AT.mix[0] + .02, 0, AT.mix[2] - .43], yaw: 0, lean: .15 - .05 * show, twist: .10 + .05 * Math.cos(t * 3.6), side: .02 * S(t * 3.6), head: { yaw: .10 * S(t * 1.2), pitch: .10 - .08 * show + .03 * S(t * 2.8), tilt: .07 * S(t * 1.5) }, swing: S(t * 3) * .3, face: smile(t, 1, { mouth: m, brow: .3 + .3 * m, joy: .3 * seat }), R: { world: top.clone().add(V(-.030, .012, -.055)), dir: [.45, -.25, .85], back: [-.55, .8, .2], pose: 'fist', elbow: [-1, -.35, -.2] }, L: show > .02 || seat > .02 ? { at: mix([.24, .86, .22], [.34, 1.16 + .02 * S(t * 5), .20], Math.max(show, seat)), dir: mix([.1, -.1, 1], [.45, .85, .3], Math.max(show, seat)), back: mix([.1, 1, .1], [.1, .2, -1], Math.max(show, seat)), pose: 'open' } : { at: [.24, .86, .22], dir: [.1, -.1, 1], back: [.1, 1, .1], pose: 'open' } } }; }
  const OFF = { on: false }; let last = null;
  function set(t, zone) { let P = {}; if (zone === 'main') P = t < 40 ? seated(t) : standing(t); else if (zone === 'mac') P = seated(Math.max(t < 10 ? 2.5 : 11.2, 0) + (t % 2) * .3); else if (zone === 'ph') P = standing(t); else if (zone === 'pr') P = prize(t); else if (zone === 'mx') P = mixing(t); last = P; for (const id in W) W[id].w.pose(P[id] || OFF); for (const id in cones) cones[id].set(); }
  const off = () => { for (const id in W) W[id].w.pose(OFF); };
  return { set, off, W, headAt: id => W[id].w.headAt(), main: () => [0, 0, .3], poses: () => last };
}
