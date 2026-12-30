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
  meera:    { p: [1.32, -0.55], yaw: 1.82 },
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
  gul_cal:  { p: [3.95, -1.25],  yaw: 1.28 },
  mee_cal:  { p: [6.15, -1.25],  yaw: 1.88 },
  // Scene 6 (Finale CTA) — cleanly flanking the 3D Smartphone!
  gul_fin:  { p: [-0.88, 0.30],  yaw: 1.38 },
  mee_fin:  { p: [0.90, 0.30],   yaw: 1.78 },
};

export const THINGS = {
  easel:    { p: [0.50, 0, 0.55],   yaw: -0.22 },
  podium:   { p: [-4.20, 0, -0.35], yaw: 0.06 },
  mixology: { p: [-8.75, 0, -0.85], yaw: 0.08 },
  calendar: { p: [5.05, 0, -0.55],  yaw: -0.08 },
};

export const ROLES = {
  gulafsha: { name: 'Gulafsha', main: true },
  meera:    { name: 'Meera',    main: true },
  sana:     { name: 'Sana',     main: false },
  ananya:   { name: 'Ananya',   main: false },
  zoya:     { name: 'Zoya',     main: false },
};

export const CUT1 = 15.60;
export const CUT2 = 29.55;
export const CUT3 = 41.15;
export const CUTS = [CUT1, CUT2, CUT3];

// ── Smooth 4-Take Cinema Cameras (9:16 portrait — full characters + full signs + zero edge clipping!) ──
export const SHOTS = [
  // SHOT 1 (0.00 -> 15.60s): UNBROKEN 15.6s OPENING TAKE!
  {
    t0: 0, t1: CUT1,
    sees: 'Gulafsha draws golden henna on bridal easel, Meera peeks in, camera rises to reveal festive Gulafsha Henna Academy courtyard',
    keys: [
      [0.00,  0.12, 1.46, 5.25,  0.04, 0.96, 0.25, 34],
      [3.60,  0.36, 1.44, 4.95,  0.08, 0.96, 0.22, 33],
      [6.40,  0.72, 1.56, 6.05,  0.24, 1.00, -0.10, 34],
      [8.50,  0.45, 2.02, 8.15,  0.00, 1.62, -1.55, 36],
      [11.80, -0.20, 2.44, 9.75, -0.15, 1.90, -2.20, 37],
      [CUT1,  -0.45, 2.38, 9.45, -0.15, 1.86, -2.15, 37],
    ],
  },

  // SHOT 2 (15.60 -> 29.55s): PRIZE PODIUM (ALL 3 TROPHIES + BOTH CHARACTERS) -> SMOOTH GLIDE TO MIXOLOGY!
  {
    t0: CUT1, t1: CUT2,
    sees: 'Hero reveal of 1st 2nd 3rd Gold Silver Bronze Trophies & Cash Prize podium, gliding smoothly to Top 5 Free Mixology station',
    keys: [
      [CUT1,  -3.95, 1.44, 7.15, -4.20, 1.24, -0.45, 38],
      [18.80, -4.20, 1.38, 6.65, -4.20, 1.22, -0.45, 37],
      [22.60, -4.45, 1.46, 6.85, -4.30, 1.24, -0.50, 37],
      [24.30, -8.55, 1.60, 6.05, -8.75, 1.24, -0.95, 37],
      [27.20, -8.75, 1.54, 5.75, -8.75, 1.22, -0.95, 36],
      [CUT2,  -8.85, 1.56, 5.90, -8.75, 1.22, -0.95, 36],
    ],
  },

  // SHOT 3 (29.55 -> 41.15s): CALENDAR (11 JAN / 12 JAN FULL + BOTH CHARACTERS) & MYSTERY THEME SCROLL!
  {
    t0: CUT2, t1: CUT3,
    sees: 'Festive 11 Jan and 12 Jan calendar boards and glowing Mystery Theme scroll popping open',
    keys: [
      [CUT2,  4.85, 1.58, 6.85,  5.05, 1.22, -0.65, 38],
      [33.20, 5.05, 1.52, 6.45,  5.05, 1.20, -0.65, 37],
      [35.60, 5.12, 1.46, 5.85,  5.05, 1.18, -0.55, 36],
      [38.80, 5.18, 1.50, 6.10,  5.05, 1.20, -0.55, 36],
      [CUT3,  5.22, 1.52, 6.25,  5.05, 1.20, -0.55, 36],
    ],
  },

  // SHOT 4 (41.15 -> 50.32s): MIRROR OF OPENING + GIANT 3D SMARTPHONE DM "JOIN" CELEBRATION!
  {
    t0: CUT3, t1: DUR,
    sees: 'Celebratory courtyard finale with 3D Smartphone showing @gulafsha_hennaacademy DM JOIN and all 5 artists cheering',
    keys: [
      [CUT3,  -0.08, 1.58, 6.45,  0.00, 1.28, 0.05, 36],
      [44.80,  0.06, 1.54, 6.15,  0.02, 1.26, 0.10, 36],
      [47.40, -0.05, 1.76, 7.35, -0.08, 1.48, -0.55, 37],
      [DUR,   -0.15, 1.90, 8.05, -0.10, 1.58, -0.80, 37],
    ],
  },
];

export const FOCUS = [
  [0.00,  'gulafsha'],
  [5.00,  'meera'],
  [9.00,  'banner'],
  [15.60, 'podium'],
  [23.50, 'mixology'],
  [29.55, 'calendar'],
  [35.50, 'mystery'],
  [41.15, 'phone'],
  [46.80, 'gulafsha'],
];

export const BEATS = [
  { t: [0.00, 4.20],  words: 'Assalamu Alaikum Mehendi Lovers!', who: 'gulafsha', do: 'draws golden henna swirl on easel, greets camera' },
  { t: [4.20, 8.20],  words: 'Beginner ho ya pro, miss mat karna!', who: 'meera', do: 'pops out excitedly waving henna cone' },
  { t: [8.20, 15.60], words: 'Henna Academy by Gulafsha FREE Online Mehendi Competition!', who: 'gulafsha', do: 'wide welcome gesture revealing full courtyard & cheering squad' },
  { t: [15.60, 23.10], words: '1st, 2nd & 3rd Cash Prize + Certificate — bilkul FREE!', who: 'podium', do: '3 metallic trophies pop up with sparks, Meera jaw drops' },
  { t: [23.10, 29.55], words: 'Top 5 Paid Mixology Class FREE Seat!', who: 'mixology', do: 'Gulafsha stirs emerald henna bowl, magic sparkles rise' },
  { t: [29.55, 35.40], words: 'Last Date 11 Jan · Competition 12 Jan!', who: 'calendar', do: 'Gulafsha points to 11 Jan then 12 Jan boards' },
  { t: [35.40, 41.15], words: 'Theme usi din announce hogi — Indian participants only!', who: 'mystery', do: 'Mystery scroll bursts open with golden glow, Gulafsha winks' },
  { t: [41.15, 50.32], words: 'Limited Seats! Follow @gulafsha_hennaacademy & DM JOIN!', who: 'phone', do: 'Meera taps DM JOIN on 3D phone, sparks & petals shower courtyard' },
];
