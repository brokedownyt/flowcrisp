// fx.js (v3): confetti bursts, petal wipe over the cuts, light rays, fireworks and fairy lights. Pure functions of time t.
import * as THREE from 'three';
import { additive } from '../../../engine/kit/light.js';
import { clamp, ss } from './plan.js';

const TAU = Math.PI * 2;
const hh = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const FEST = ['#ff3f8e', '#ffc52e', '#ff7a1a', '#17b3a6', '#8f4fe0', '#fff3d6'];

// spring that overshoots and settles: 0 before t0, 1 after
export const pop = (t, t0, w = 15, d = 7.5) => { const x = t - t0; return x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(w * x); };
// short bump that peaks right after t0
export const kick = (t, t0, d = 7) => { const x = t - t0; return x <= 0 ? 0 : Math.min(1, x * 18) * Math.exp(-d * x); };

function rayTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.translate(256, 256);
  for (let i = 0; i < 18; i++) { const w = i % 2 ? .07 : .12; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, i / 18 * TAU - w, i / 18 * TAU + w); c.closePath(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); }
  c.globalCompositeOperation = 'destination-in'; const g = c.createRadialGradient(0, 0, 20, 0, 0, 252); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.5, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-256, -256, 512, 512);
  return new THREE.CanvasTexture(cv);
}

export function build(ctx, { cuts, bursts, rockets, rays, camAt }) {
  const group = new THREE.Group(); ctx.scene.add(group);
  const o = new THREE.Object3D(), col = new THREE.Color();

  // confetti
  const PER = 90, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.055, .085), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), PER * 3);
  conf.frustumCulled = false; for (let i = 0; i < PER * 3; i++) conf.setColorAt(i, col.set(FEST[i % FEST.length])); group.add(conf);
  function setConfetti(t) {
    const on = bursts.filter(b => t >= b.t0 && t < b.t0 + 3.2).slice(-3); let live = 0;
    for (let j = 0; j < 3; j++) for (let q = 0; q < PER; q++) {
      const i = j * PER + q, b = on[j];
      if (!b) { o.position.set(0, -99, 0); o.scale.setScalar(1e-4); } else {
        live++; const a = t - b.t0, s = q + 31 * Math.round(b.t0 * 10), th = hh(s, 1) * TAU, sp = (2.2 + 4.2 * hh(s, 2)) * (b.k ?? 1), sd = .55 * Math.sqrt(hh(s, 3));
        const e = (1 - Math.exp(-2.6 * a)) / 2.6, d = b.dir || [0, 1, 0];
        o.position.set(b.pos[0] + (d[0] + Math.cos(th) * sd) * sp * e + .07 * Math.sin(a * 5 + s), Math.max(.03, b.pos[1] + (d[1] + .25 * hh(s, 4)) * sp * e - .62 * a * a / (1 + .55 * a)), b.pos[2] + (d[2] + Math.sin(th) * sd) * sp * e);
        o.rotation.set(a * (5 + 6 * hh(s, 5)), a * (4 + 5 * hh(s, 6)), th); o.scale.setScalar((.8 + .7 * hh(s, 7)) * Math.min(1, a * 14) * clamp((3.2 - a) / .5));
      }
      o.updateMatrix(); conf.setMatrixAt(i, o.matrix);
    }
    conf.visible = live > 0; conf.instanceMatrix.needsUpdate = true;
  }

  // petal wipe: a gust of petals close to the lens hides each cut
  const NP = 150, sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.bezierCurveTo(.55, -.2, .42, .45, 0, .5); sh.bezierCurveTo(-.42, .45, -.55, -.2, 0, -.5);
  const wipe = new THREE.InstancedMesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), NP);
  wipe.frustumCulled = false; wipe.renderOrder = 20; const PC = ['#e02c72', '#ff5f9c', '#f79a1f', '#ffc23a', '#b51655'];
  for (let i = 0; i < NP; i++) wipe.setColorAt(i, col.set(PC[i % PC.length])); group.add(wipe);
  const cam = new THREE.PerspectiveCamera();
  function setWipe(t) {
    const c = cuts.find(x => Math.abs(t - x) < .42); wipe.visible = c !== undefined; if (c === undefined) return;
    const u = (t - c) / .42, C = camAt(t); cam.position.set(C[0], C[1], C[2]); cam.up.set(0, 1, 0); cam.lookAt(C[3], C[4], C[5]); wipe.position.copy(cam.position); wipe.quaternion.copy(cam.quaternion);
    const k = Math.tan(C[6] * Math.PI / 360) / Math.tan(18 * Math.PI / 180);
    for (let i = 0; i < NP; i++) { const x = (hh(i, 11) - .5) * .52 + u * (.62 + .25 * hh(i, 12)), y = (hh(i, 13) - .5) * .78 + .05 * Math.sin(u * 4 + i);
      o.position.set(x * k, y * k, -1 - .0035 * i); o.rotation.set(.12 * Math.sin(u * 3 + i), .12 * Math.cos(u * 2.4 + i), hh(i, 15) * TAU + u * 2.2); o.scale.setScalar((.13 + .09 * hh(i, 16)) * k); o.updateMatrix(); wipe.setMatrixAt(i, o.matrix); }
    wipe.instanceMatrix.needsUpdate = true;
  }

  // slow rotating light rays behind a hero thing
  const tex = rayTexture(), RAYS = rays.map(r => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(new THREE.MeshBasicMaterial({ map: tex, color: '#000', side: THREE.DoubleSide, fog: false }))); m.position.set(...r.pos); m.renderOrder = 3; group.add(m); return { m, r }; });
  function setRays(t) { for (const { m, r } of RAYS) { const k = ss(r.t0, r.t0 + .35, t) * (1 - ss(r.t1 - .4, r.t1, t)); m.visible = k > .01; if (!m.visible) continue; m.rotation.z = t * .35; m.scale.setScalar(r.size * (.6 + .4 * k) * (1 + .03 * Math.sin(t * 3))); m.material.color.setRGB(...(r.col || [1.5, 1.05, .45])).multiplyScalar(k * (r.k ?? .6)); } }

  // fireworks: streaks in the evening sky
  const NF = 84, fw = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), additive(new THREE.MeshBasicMaterial({ color: '#fff', fog: false })), NF * rockets.length);
  fw.frustumCulled = false; for (let i = 0; i < NF * rockets.length; i++) fw.setColorAt(i, col.setRGB(0, 0, 0)); group.add(fw);
  const v = new THREE.Vector3(), p = new THREE.Vector3();
  function setFire(t) {
    let live = false;
    rockets.forEach((r, j) => { const a = t - r.t0; for (let q = 0; q < NF; q++) { const i = j * NF + q;
      if (a < 0 || a > 1.9) { o.position.set(0, -99, 0); o.scale.setScalar(1e-4); o.updateMatrix(); fw.setMatrixAt(i, o.matrix); fw.setColorAt(i, col.setRGB(0, 0, 0)); continue; }
      live = true; const y = 1 - 2 * (q + .5) / NF, ph = q * 2.39996, rr = Math.sqrt(1 - y * y), sp = r.r * (q % 3 ? 1 : .62), e = 1 - Math.exp(-3.2 * a); v.set(Math.cos(ph) * rr, y, Math.sin(ph) * rr);
      p.set(...r.pos).addScaledVector(v, sp * e); p.y -= .55 * a * a; o.position.copy(p); o.lookAt(p.x + v.x, p.y + v.y - .5 * a, p.z + v.z); o.scale.set(.035, .035, .06 + .55 * Math.exp(-3.2 * a)); o.updateMatrix(); fw.setMatrixAt(i, o.matrix);
      const tw = a > .8 ? .45 + .55 * Math.sin(t * 40 + q * 7) : 1; col.setRGB(...(q % 3 ? r.col : [3, 2.4, 1.2])).multiplyScalar(Math.max(0, 1 - a / 1.9) * Math.max(.1, tw)); fw.setColorAt(i, col); } });
    fw.visible = live; fw.instanceMatrix.needsUpdate = true; if (fw.instanceColor) fw.instanceColor.needsUpdate = true;
  }

  // fairy lights along the roof edge, twinkling
  const NB = 120, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff' }), NB); bulbs.frustumCulled = false;
  for (let i = 0; i < NB; i++) { const u = i / (NB - 1); o.position.set(-12.4 + 21 * u, 4.40 - .12 * Math.abs(Math.sin(u * Math.PI * 14)), -3.28); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); bulbs.setColorAt(i, col.setRGB(1, 1, 1)); } group.add(bulbs);
  function setBulbs(t, dusk) { const K = dusk ? 3.4 : 1.25; for (let i = 0; i < NB; i++) { const w = .7 + .3 * Math.sin(t * 5 + i * 2.1); bulbs.setColorAt(i, col.setRGB(1.0 * K * w, .72 * K * w, .30 * K * w)); } bulbs.instanceColor.needsUpdate = true; }

  return { group, set(t, { empty = false, dusk = false } = {}) { setBulbs(t, dusk); if (empty) { conf.visible = wipe.visible = fw.visible = false; RAYS.forEach(q => { q.m.visible = false; }); return; } setConfetti(t); setWipe(t); setRays(t); setFire(t); } };
}
