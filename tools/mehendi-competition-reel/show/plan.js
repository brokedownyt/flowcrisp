// plan.js: spatial layout, beats, camera paths, focus, and shared coordinates for mehendi-competition (v2 polished).
// Pure data and pure functions; imports only words.js. Metres, Y up, yaw 0 = +X, +PI/2 = +Z.
import { WORDS, LINES, PARTS as ALL } from './words.js';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ss = (a, b, x) => { const u = clamp((x - a) / (b - a || 1e-9)); return u * u * (3 - 2 * u); };

export const PARTS = ALL;
export const DUR = ALL.film[1]; // 50.32s

export const T = {
  l1: [LINES[0].t0, LINES[0].t1],
  l2: [LINES[1].t0, LINES[1].t1],
  l3: [LINES[2].t0, LINES[2].t1],
  l4: [LINES[3].t0, LINES[3].t1],
  l5: [LINES[4].t0, LINES[4].t1],
  l6: [LINES[5].t0, LINES[5].t1],
  end: DUR,
};

export function groundH(x, z) {
  return .45 * ss(26, 65, Math.hypot(x, z)) * (1 + .5 * Math.sin(x * .08) * Math.cos(z * .07));
}

export const SPOT = {
  gulafsha: { p: [-0.48, 0.25], yaw: 1.38 },
  gul_draw: { p: [-0.30, 0.62], yaw: 1.10 },
  meera:    { p: [1.60, -0.20], yaw: 1.82 },
  sana:     { p: [-2.15, -2.15], yaw: 1.32 },
  ananya:   { p: [2.25, -2.20],  yaw: 1.84 },
  zoya:     { p: [0.05, -2.55],  yaw: 1.57 },
  // Scene 3 (Podium) — visibly flanking all 3 gleaming trophies!
  gul_pod:  { p: [-2.95, -0.82], yaw: 1.86 },
  mee_pod:  { p: [-5.45, -0.82], yaw: 1.24 },
  // Scene 4 (Mixology) — cleanly framed behind/beside alchemy table!
  gul_mix:  { p: [-7.95, -1.32], yaw: 1.78 },
  mee_mix:  { p: [-9.55, -1.28], yaw: 1.32 },
  // Scene 5 (Calendar & Mystery Theme) — visibly flanking 11 JAN / 12 JAN!
  gul_cal:  { p: [3.72, -1.05],  yaw: 1.28 },
  mee_cal:  { p: [6.38, -1.05],  yaw: 1.88 },
  // Scene 6 (Finale CTA) — cleanly flanking the 3D Smartphone!
  gul_fin:  { p: [-0.92, 0.30],  yaw: 1.38 },
  mee_fin:  { p: [0.90, 0.30],   yaw: 1.78 },
};

export const THINGS = {
  easel:    { p: [0.50, 0, 0.55],   yaw: -0.22 },
  podium:   { p: [-4.20, 0, -0.35], yaw: 0.06 },
  mixology: { p: [-8.75, 0, -0.85], yaw: 0.08 },
  calendar: { p: [5.05, 0, -0.55],  yaw: -0.08 },
};

// a point on the art board of the easel (lx, ly from its middle, metres), off = distance in front of it
export function boardPoint(lx, ly, off = .02) {
  const a = .13, zf = .021 + off, y = 1.12 + ly * Math.cos(a) + zf * Math.sin(a), z = .13 - ly * Math.sin(a) + zf * Math.cos(a), c = Math.cos(THINGS.easel.yaw), s = Math.sin(THINGS.easel.yaw);
  return [THINGS.easel.p[0] + lx * c + z * s, y, THINGS.easel.p[2] - lx * s + z * c];
}
// how far the henna design is drawn (0-1) and where the tip of the cone is on the board
export const drawU = t => ss(.05, 3.1, t);
export const drawTip = t => { const u = drawU(t), r = .03 + .15 * u, a = t * 5.2; return [r * Math.cos(a), -.045 + r * Math.sin(a)]; };

export const ROLES = {
  gulafsha: { name: 'Gulafsha', main: true },
  meera:    { name: 'Meera',    main: true },
  sana:     { name: 'Sana',     main: false },
  ananya:   { name: 'Ananya',   main: false },
  zoya:     { name: 'Zoya',     main: false },
};

export const CUT1 = 15.62;
export const CUT2 = 29.58;
export const CUT3 = 41.56;
export const CUTS = [CUT1, CUT2, CUT3];

// Moments of the voice (s): every pop, hit and sound sits on its word
export const HIT = {
  banner: 14.09, first: 18.22, second: 18.64, third: 19.02, cash: 19.34, cert: 20.38, free: 21.76,
  top5: 24.54, mix: 27.14, seat: 28.92, b11: 29.80, b12: 30.15, jan11: 33.10, jan12: 35.28, theme: 36.98,
  india: 40.02, phone: 41.70, follow: 43.55, type: 47.20, join: 48.72, fire: 49.05,
};

export const SHOTS = [
  { t0: 0, t1: CUT1,
    sees: 'Macro on the hand while the henna design draws itself, pull back to Gulafsha and Meera, crane up over the whole courtyard and the banner',
    keys: [
      [0.00,  0.10, 1.13, 2.05,  0.40, 1.09, 0.68, 34],
      [1.50,  0.20, 1.17, 2.25,  0.40, 1.10, 0.68, 34],
      [3.30,  -0.05, 1.36, 4.95,  0.02, 1.02, 0.30, 34],
      [6.40,  0.30, 1.44, 5.45,  0.05, 1.04, 0.00, 34],
      [8.60,  1.10, 1.95, 7.60,  0.00, 1.60, -1.40, 36],
      [11.60, 0.10, 2.35, 9.30, -0.15, 1.95, -2.20, 37],
      [13.80, -0.60, 2.45, 8.90, -0.18, 2.10, -2.40, 37],
      [CUT1,  -0.90, 2.60, 7.60, -0.20, 2.45, -2.80, 38],
    ] },
  { t0: CUT1, t1: CUT2,
    sees: 'Low hero view of the podium, the three trophies land on their words, fast glide to the mixology table and a push to the bowl',
    keys: [
      [CUT1,  -3.10, 0.95, 6.30, -4.20, 1.35, -0.45, 38],
      [18.10, -3.95, 1.10, 6.05, -4.20, 1.40, -0.45, 37],
      [19.30, -4.35, 1.22, 6.35, -4.20, 1.36, -0.45, 38],
      [22.20, -4.60, 1.45, 6.75, -4.22, 1.34, -0.50, 38],
      [23.80, -8.10, 1.60, 6.10, -8.72, 1.45, -0.95, 37],
      [26.40, -8.70, 1.55, 5.60, -8.75, 1.42, -0.95, 36],
      [28.00, -8.95, 1.62, 4.60, -8.75, 1.38, -0.90, 36],
      [CUT2,  -9.10, 1.70, 5.10, -8.75, 1.46, -0.95, 37],
    ] },
  { t0: CUT2, t1: CUT3,
    sees: 'Both date boards drop in, close on 11 January, close on 12 January, pull back as the mystery theme bursts out above them',
    keys: [
      [CUT2,  4.70, 1.50, 7.20,  5.05, 1.45, -0.60, 38],
      [31.30, 4.90, 1.55, 6.20,  5.00, 1.42, -0.60, 37],
      [32.70, 4.42, 1.50, 3.60,  4.58, 1.38, -0.70, 34],
      [34.00, 4.38, 1.52, 3.35,  4.58, 1.38, -0.70, 34],
      [35.20, 5.66, 1.50, 3.50,  5.55, 1.38, -0.65, 34],
      [36.10, 5.72, 1.52, 3.35,  5.55, 1.38, -0.65, 34],
      [37.20, 5.10, 1.70, 6.60,  5.05, 1.72, -0.50, 38],
      [CUT3,  4.75, 1.78, 6.10,  5.05, 1.76, -0.50, 38],
    ] },
  { t0: CUT3, t1: DUR,
    sees: 'Evening: the phone rises, Follow is tapped, JOIN is typed and sent, the camera flies back under fireworks',
    keys: [
      [CUT3,  0.40, 1.45, 5.80,  0.02, 1.20, 0.60, 36],
      [43.30, 0.12, 1.30, 4.25,  0.02, 1.05, 0.78, 34],
      [45.60, -0.14, 1.28, 4.15, 0.02, 1.04, 0.78, 34],
      [48.60, 0.04, 1.24, 4.00,  0.02, 1.02, 0.78, 34],
      [49.05, 0.04, 1.28, 4.20,  0.02, 1.08, 0.70, 34],
      [50.40, -0.15, 1.95, 7.90, -0.08, 2.35, -0.80, 40],
      [DUR,   -0.20, 2.02, 8.25, -0.08, 2.42, -0.80, 40],
    ] },
];

export const FOCUS = [
  [0.00, 'easel'], [3.00, 'gulafsha'], [9.40, 'banner'], [15.62, 'podium'], [23.40, 'mixology'],
  [29.58, 'calendar'], [36.98, 'mystery'], [41.56, 'phone'], [49.20, 'banner'],
];

export const BEATS = [
  { t: [0.00, 8.55],   words: 'Assalamu Alaikum Mehendi Lovers! Yeh mauka miss mat karna!', who: 'gulafsha', do: 'draws the henna design, greets the camera' },
  { t: [8.55, 15.62],  words: 'Henna Academy by Gulafsha: FREE Online Mehendi Competition!', who: 'gulafsha', do: 'welcomes, the squad cheers' },
  { t: [15.62, 23.20], words: '1st, 2nd, 3rd Cash Prize aur Certificate', who: 'podium', do: 'trophies land on their words' },
  { t: [23.20, 29.58], words: 'Top 5: Mixology Class FREE Seat', who: 'mixology', do: 'Gulafsha stirs the bowl' },
  { t: [29.58, 36.90], words: 'Last date 11 January, Competition 12 January', who: 'calendar', do: 'boards drop in, close on each date' },
  { t: [36.90, 41.56], words: 'Theme usi din announce hogi, Indian participants', who: 'mystery', do: 'mystery box bursts out' },
  { t: [41.56, 51.30], words: 'Follow karo, comment ya DM karo JOIN!', who: 'phone', do: 'follow tapped, JOIN sent, fireworks' },
];
