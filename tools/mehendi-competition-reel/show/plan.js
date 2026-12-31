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

export const groundH = () => 0;
// stations of the set (m)
export const AT = { macro: [0, 0, 3.7], prize: [-4.9, 0, .2], mix: [4.9, 0, .2], cal: [30, 0, 0], phone: [0, 0, 3.7] };
const add = (p, keys) => keys.map(([t, x, y, z, a, b, c, f]) => [t, p[0] + x, p[1] + y, p[2] + z, p[0] + a, p[1] + b, p[2] + c, f]);

export const ROLES = {};
export const CUTS = [2.45, 15.62, 17.5, 23.2, 29.58, 41.56, 48.95];
export const WIPES = [15.62, 23.2, 29.58, 41.56];
export const DUSK = 41.56;

// Moments of the voice (s): every pop, hit and sound sits on its word
export const HIT = {
  unroll: 12.85,   banner: 14.09, first: 18.22, second: 18.64, third: 19.02, cash: 19.34, cert: 20.38, free: 21.76,
  top5: 24.54, mix: 27.14, seat: 28.92, b11: 29.80, b12: 30.15, jan11: 33.10, jan12: 35.28, theme: 36.98,
  india: 40.02, phone: 41.70, follow: 43.55, type: 47.20, join: 48.72, fire: 49.05,
};

export const SHOTS = [
  { t0: 0, t1: 2.45, zone: 'mac', sees: 'Macro: the cone draws the mandala on the hand', keys: add(AT.macro, [
    [0, .12, .90, .44, .008, .535, .035, 32], [1.0, .085, .81, .34, .010, .528, .035, 32], [2.45, .045, .79, .32, .010, .525, .040, 32]]) },
  { t0: 2.45, t1: 15.62, zone: 'main', sees: 'Gulafsha talks among the artists, name board, crane up, the cloth banner rolls down', keys: [
    [2.45, .16, 1.02, 3.45, .05, .60, .20, 34], [4.35, .08, 1.02, 3.20, .05, .60, .20, 34], [4.95, .72, .95, 2.35, .74, .56, -.4, 34], [5.50, .75, .95, 2.32, .74, .56, -.4, 34], [6.15, .06, .97, 2.95, .02, .61, .30, 34], [8.30, -.03, .97, 2.55, .0, .62, .30, 34],
    [9.00, -.40, 1.05, 3.25, -.30, .64, .0, 34], [10.30, -.46, 1.08, 3.10, -.32, .65, .0, 34], [12.50, .35, 1.75, 7.60, .0, 1.26, -1.2, 38], [13.60, .15, 1.80, 7.45, .0, 1.32, -1.4, 38], [15.62, -.10, 1.86, 6.90, .0, 1.40, -1.6, 38]] },
  { t0: 15.62, t1: 17.5, zone: 'mac', sees: 'Macro of the finished design', keys: add(AT.macro, [
    [15.62, -.16, .79, .27, .004, .512, .010, 30], [17.5, -.04, .80, .25, .010, .512, .040, 30]]) },
  { t0: 17.5, t1: 23.2, zone: 'pr', sees: 'Three trophies, cash and certificate land on their words', keys: add(AT.prize, [
    [17.5, .35, 1.10, 2.10, .0, .90, 0, 34], [18.4, .10, 1.12, 2.35, .0, .92, 0, 34], [19.2, -.05, 1.15, 2.75, .0, .92, 0, 34], [20.3, -.12, 1.18, 3.05, .0, 1.00, 0, 34], [21.6, -.05, 1.20, 3.10, .0, 1.02, 0, 34], [23.2, .12, 1.20, 2.90, .02, 1.02, 0, 34]]) },
  { t0: 23.2, t1: 29.58, zone: 'mx', sees: 'Gulafsha stirs the henna, five medals, free seat', keys: add(AT.mix, [
    [23.2, -.40, 1.36, 3.35, 0, 1.14, -.1, 36], [24.4, -.22, 1.30, 3.02, 0, 1.12, -.1, 36], [25.9, -.05, 1.28, 2.90, 0, 1.12, -.1, 36], [27.0, .22, 1.40, 1.95, .02, .92, 0, 36], [28.6, .26, 1.34, 2.05, .02, .98, 0, 36], [29.58, .10, 1.24, 2.45, 0, 1.02, 0, 36]]) },
  { t0: 29.58, t1: 41.56, zone: 'cal', sees: 'Hand circles 11 and 12 January, the gift box opens on the theme card', keys: add(AT.cal, [
    [29.58, -.35, 1.62, 2.75, 0, 1.55, 0, 34], [31.4, -.12, 1.62, 2.35, 0, 1.56, 0, 34], [32.7, -.15, 1.46, 1.42, -.165, 1.335, 0, 34], [34.3, -.13, 1.46, 1.32, -.165, 1.335, 0, 34], [35.1, .06, 1.46, 2.10, -.01, 1.34, 0, 34], [36.3, .06, 1.46, 2.04, -.01, 1.34, 0, 34],
    [37.1, .10, 1.38, 2.10, .0, .98, .3, 36], [39.3, -.08, 1.36, 1.90, .0, 1.00, .3, 36], [40.0, .30, 1.36, 2.72, .235, .97, .3, 36], [41.56, .34, 1.36, 2.60, .24, .97, .3, 36]]) },
  { t0: 41.56, t1: 48.95, zone: 'ph', sees: 'Evening: a hand with mehendi taps Follow, types JOIN and sends it', keys: add(AT.phone, [
    [41.56, .20, .74, .72, 0, .505, .02, 30], [42.9, .06, .66, .50, 0, .497, .02, 30], [45.0, -.03, .65, .47, 0, .495, .02, 30], [46.8, .02, .63, .44, 0, .487, .02, 30], [48.95, .04, .63, .42, 0, .487, .02, 30]]) },
  { t0: 48.95, t1: DUR, zone: 'main', sees: 'Evening finale: all cheer under fireworks', keys: [
    [48.95, .25, 1.35, 5.2, 0, 1.55, -1.2, 42], [49.5, .2, 1.3, 6.6, 0, 2.5, -1.4, 50], [50.4, .05, 1.25, 8.2, 0, 3.5, -1.6, 56], [DUR, -.1, 1.25, 8.7, 0, 3.6, -1.6, 56]] },
];
export const shotAt = t => { let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++; return SHOTS[i]; };

export const BEATS = [
  { t: [0.00, 8.55],   words: 'Assalamu Alaikum Mehendi Lovers! Yeh mauka miss mat karna!', who: 'gulafsha', do: 'draws the henna design, greets the camera' },
  { t: [8.55, 15.62],  words: 'Henna Academy by Gulafsha: FREE Online Mehendi Competition!', who: 'gulafsha', do: 'welcomes, the squad cheers' },
  { t: [15.62, 23.20], words: '1st, 2nd, 3rd Cash Prize aur Certificate', who: 'gulafsha', do: 'trophies land on their words' },
  { t: [23.20, 29.58], words: 'Top 5: Mixology Class FREE Seat', who: 'gulafsha', do: 'Gulafsha stirs the bowl' },
  { t: [29.58, 36.90], words: 'Last date 11 January, Competition 12 January', who: 'gulafsha', do: 'boards drop in, close on each date' },
  { t: [36.90, 41.56], words: 'Theme usi din announce hogi, Indian participants', who: 'gulafsha', do: 'mystery box bursts out' },
  { t: [41.56, 51.30], words: 'Follow karo, comment ya DM karo JOIN!', who: 'gulafsha', do: 'follow tapped, JOIN sent, fireworks' },
];
