// states.js: Golden-hour Indian Mehendi courtyard lighting states for mehendi-competition.
// Registers 'mehendi_gold' and 'mehendi_glow' into engine/core/layout.js STATES.
import * as THREE from 'three';
import * as L from '../../../engine/core/layout.js';

const D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();

export const POST_MEHENDI = {
  ...L.POST_HILL,
  aoStr: .55,
  rays: .16,
  dofMax: 0,
  sat: 1.14,
  contrast: .98,
  expo: .94,
  bloom: .34,
  vig: .22,
};

Object.assign(L.STATES, {
  mehendi_gold: {
    sun: D(.76, .48, .50),
    col: [1.0, .90, .74],
    I: 9.2,
    env: .78,
    fog: ['#f0d6cf', .0009, '#ffdca8'],
    night: 0,
    lamps: .85,
    sky: ['#4b589c', '#e6c4cf', '#6a4a36'],
    clouds: .50,
    post: POST_MEHENDI,
    shadow: { half: 18, cx: 0, cz: -1, dist: 110, near: 20, far: 220, bias: -.0004, normalBias: .03 },
    puppet: { key: [1.0, .95, .86], amb: [.84, .80, .94] },
    label: 'golden courtyard',
  },
  mehendi_dusk: {
    sun: D(.62, .40, .68),
    col: [1.0, .74, .62],
    I: 3.4,
    env: 1.0,
    fog: ['#6d4a8c', .0012, '#ff9f86'],
    night: .7,
    lamps: 1,
    sky: ['#1d1a5c', '#d9669a', '#3a2440'],
    clouds: .35,
    post: { ...POST_MEHENDI, bloom: .46, expo: .98, sat: 1.18 },
    shadow: { half: 18, cx: 0, cz: -1, dist: 110, near: 20, far: 220, bias: -.0004, normalBias: .03 },
    puppet: { key: [1.0, .88, .82], amb: [.76, .70, .92] },
    label: 'festive evening courtyard',
  },
});
