// hand.js: a woman's hand sculpted in real size (metres). Wrist at 0, fingers along +Z, back of the hand +Y, thumb on +X (mirror with scale.x = -1). Any pose keeps the henna drawing in place,
// because every point of the skin remembers where it lies on the flat open hand.
import * as THREE from 'three';
import { smin, cap, ell, sculpt } from './sdf.js';
const D2R = Math.PI / 180;
const ROOT = { i: [.0285, .003, .089], m: [.0095, .006, .094], r: [-.0100, .004, .089], p: [-.0280, -.001, .079] }, LEN = { i: [.043, .026, .021], m: [.047, .030, .022], r: [.043, .028, .022], p: [.034, .021, .019] }, RAD = { i: [.0098, .0083, .0073, .0060], m: [.0100, .0086, .0075, .0061], r: [.0096, .0082, .0072, .0059], p: [.0086, .0072, .0063, .0052] };
const TH = [[.020, -.006, .020], .043, .034, .027], TR = [.0145, .0112, .0098, .0068];
// pose: { i, m, r, p: [spread, bend1, bend2, bend3] in degrees (spread + = toward the thumb), t: [side, down, bend1, bend2], wrist: [up/down, side] }
export const POSES = {
  flat:  { i: [7, 5, 7, 5], m: [1, 3, 7, 5], r: [-5, 5, 8, 6], p: [-14, 8, 9, 7], t: [44, 10, 8, 6] },
  open:  { i: [6, 12, 16, 10], m: [1, 14, 20, 12], r: [-4, 18, 24, 14], p: [-10, 20, 26, 16], t: [48, 18, 8, 10] },
  pinch: { i: [2, 52, 48, 22], m: [0, 58, 54, 26], r: [-2, 66, 62, 34], p: [-5, 70, 66, 38], t: [22, 62, 0, 12] },
  point: { i: [3, 14, 10, 6], m: [0, 72, 88, 44], r: [-2, 76, 90, 46], p: [-4, 76, 88, 46], t: [18, 50, 24, 36] },
  hold:  { i: [6, 34, 40, 26], m: [2, 38, 44, 28], r: [-3, 42, 46, 30], p: [-9, 44, 46, 32], t: [40, 58, 6, 14] },
  fist:  { i: [2, 74, 92, 50], m: [0, 76, 94, 50], r: [-2, 78, 94, 50], p: [-4, 78, 92, 50], t: [16, 58, 30, 40] },
};
function bones(P) {
  const B = [];
  for (const k of 'imrp') { let q = ROOT[k], th = 0; const a = P[k][0] * D2R; for (let j = 0; j < 3; j++) { th += P[k][j + 1] * D2R; const d = [Math.sin(a) * Math.cos(th), -Math.sin(th), Math.cos(a) * Math.cos(th)], e = q.map((x, i) => x + d[i] * LEN[k][j]); B.push({ f: k, j, a: q, b: e, d, n: [Math.sin(a) * Math.sin(th), Math.cos(th), Math.cos(a) * Math.sin(th)], s: [Math.cos(a), 0, -Math.sin(a)], ra: RAD[k][j], rb: RAD[k][j + 1], L: LEN[k][j] }); q = e; } }
  let q = TH[0]; const a = P.t[0] * D2R; let th = P.t[1] * D2R, ya = a;
  for (let j = 0; j < 3; j++) { if (j) { ya -= P.t[j + 1] * D2R; } const c = Math.cos(th * (j ? .75 : 1)), sn = Math.sin(th * (j ? .75 : 1)), d = [Math.sin(ya) * c, -sn, Math.cos(ya) * c], s0 = [Math.cos(ya), 0, -Math.sin(ya)], n0 = [Math.sin(ya) * sn, c, Math.cos(ya) * sn], w = 38 * D2R, n = n0.map((x, i) => x * Math.cos(w) + s0[i] * Math.sin(w)), s = s0.map((x, i) => x * Math.cos(w) - n0[i] * Math.sin(w)), e = q.map((x, i) => x + d[i] * TH[j + 1]); B.push({ f: 't', j, a: q, b: e, d, n, s, ra: TR[j], rb: TR[j + 1], L: TH[j + 1] }); q = e; }
  return B;
}
export const UV = { x0: -.10, w: .20, z0: -.14, h: .36 };   // the part of the flat hand that the drawing covers (m)
const REST = bones(POSES.flat);
export function handShape(P) {
  const B = bones(P), F = { i: [], m: [], r: [], p: [], t: [] }; for (const b of B) F[b.f].push(b);
  const fing = (p, L) => { let d = 9; for (const b of L) d = smin(d, cap(p, b.a, b.b, b.ra, b.rb, b.j ? .0004 : .0009), .004); return d; };
  const palm = p => { const y = p[1] * 1.12; const q = [p[0], y, p[2]]; let d = cap(q, [.012, .000, .008], [.0275, .001, .086], .0165, .0118); d = smin(d, cap(q, [.003, .002, .006], [.0095, .004, .091], .0180, .0120), .016); d = smin(d, cap(q, [-.006, .001, .006], [-.0100, .002, .086], .0175, .0115), .016); d = smin(d, cap(q, [-.013, -.002, .010], [-.0265, -.003, .076], .0160, .0105), .014);
    d = smin(d, ell(q, [.020, -.010, .034], [.018, .014, .032]), .016); d = smin(d, ell(q, [-.020, -.010, .036], [.013, .013, .034]), .014); return d; };
  const arm = p => { const s = 1.32, q = [p[0], (p[1] + .001) * s, p[2]]; return cap(q, [0, 0, .004], [0, 0, -.24], .0265, .0400) / 1.15; };
  const f = p => { let d = palm(p); d = smin(d, arm(p), .030); let e = fing(p, F.i); for (const k of 'mrp') e = Math.min(e, fing(p, F[k])); d = smin(d, e, .0105); d = smin(d, fing(p, F.t), .016); return d; };
  const uvOf = p => { let best = palm(p), bi = -1; const da = arm(p); best = Math.min(best, da); B.forEach((b, i) => { const d = cap(p, b.a, b.b, b.ra, b.rb); if (d < best - .0006) { best = d; bi = i; } }); let x = p[0], z = p[2];
    if (bi >= 0) { const b = B[bi], R = REST[bi], v = p.map((c, i) => c - b.a[i]), h = v[0] * b.d[0] + v[1] * b.d[1] + v[2] * b.d[2], l = v[0] * b.s[0] + v[1] * b.s[1] + v[2] * b.s[2]; x = R.a[0] + R.d[0] * h + R.s[0] * l; z = R.a[2] + R.d[2] * h + R.s[2] * l; }
    return [(x - UV.x0) / UV.w, (z - UV.z0) / UV.h]; };
  return { f, uvOf, B };
}
// nails: a shaped plate on the back of every last bone
function nailGeo(B, k = 1) { const G = []; for (const b of B.filter(b => b.j === 2)) { const w = b.rb * 1.02, L = w * 1.75, N = 10, M = 12, P = [], I = [], U = [], q = b.a.map((x, i) => x + b.d[i] * (b.L * (b.f === 't' ? .62 : .60)));
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / M, end = v > .72 ? Math.sqrt(Math.max(0, 1 - ((v - .72) / .30) ** 2)) : 1, st = v < .2 ? .80 + .2 * Math.sqrt(1 - (1 - v / .2) ** 2) : 1, x = u * w * .82 * end * st, a = x / (w * 1.12), y = b.rb * 1.12 * Math.cos(a * 1.15) - b.rb * .16 + .0011 + (v > .6 ? -.0004 : 0) - (b.ra - b.rb) * (v - .5) * .5, z = v * L * 1.12;
      P.push(...[0, 1, 2].map(c => q[c] + b.s[c] * x + b.n[c] * y + b.d[c] * z)); U.push(i / N, v); }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, c = a + N + 1; I.push(a, a + 1, c, a + 1, c + 1, c); }
    G.push({ P, I, U }); }
  const g = new THREE.BufferGeometry(), P = [], I = [], U = []; for (const q of G) { const o = P.length / 3; P.push(...q.P); U.push(...q.U); I.push(...q.I.map(i => i + o)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
// makeHand({ pose, h, arm }) → { geo, nails, f, B }: h = cell size (m), arm = length of the forearm (m)
export function makeHand({ pose = 'flat', h = .0016, arm = .13 } = {}) {
  const P = typeof pose === 'string' ? POSES[pose] : pose, S = handShape(P); let lo = [-.055, -.035, -arm], hi = [.055, .032, .10];
  for (const b of S.B) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b.b[i] - .014); hi[i] = Math.max(hi[i], b.b[i] + .014); }
  return { geo: sculpt(S.f, lo, hi, h, S.uvOf), nails: nailGeo(S.B), f: S.f, B: S.B, tip: k => S.B.find(b => b.f === k && b.j === 2).b };
}
export const restBones = REST;
