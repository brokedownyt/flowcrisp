// manifest.js: Coded Shorts Studio metadata for mehendi-competition.
import { SHOTS, BEATS, ROLES, DUR } from './plan.js';

const words = s => BEATS.filter(b => b.t[0] < s.t1 - .05 && b.t[1] > s.t0 + .05).map(b => b.words).join(' ').slice(0, 60);

export const SHOW = {
  title: 'Online Mehendi Competition — Henna Academy by Gulafsha',
  dur: DUR,
  sky: 'day',
  roles: Object.fromEntries(Object.entries(ROLES).map(([k, r]) => [k, r.name])),
  moments: SHOTS.map((s, i) => ({
    id: 'm' + (i + 1),
    name: s.sees,
    beat: words(s),
    from: s.t0,
    to: s.t1,
    t: (s.t0 + s.t1) / 2,
    join: i === 0 ? 'glide' : 'cut',
    main: ['gulafsha', 'meera'],
  })),
  empty: [
    {
      id: 'courtyard',
      name: 'Festive Courtyard, empty',
      note: 'Golden-hour Jaipur courtyard with Mughal arches and lanterns',
      free: [0, 4],
      len: 4,
      t: 1,
      cam: [[0, 0.2, 1.8, 6.2, 0, 1.2, -1.0, 35], [4, -0.4, 1.9, 6.0, 0, 1.2, -1.0, 35]],
      world: {},
    },
  ],
  world: [],
  things: {},
};
