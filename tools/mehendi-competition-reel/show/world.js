// world.js: Royal Indian Festive Courtyard ("Gulafsha Henna Haveli") for mehendi-competition.
// Rich 5-layer depth, zero bare bottom third, golden-hour sky, carved Mughal pavilion arches,
// marigold & rose garlands, hanging brass lanterns, woven mandala rug, cushions, diyas, foliage & drifting petals.
import * as THREE from 'three';
import * as M from '../../../engine/kit/mat.js';
import * as ML from '../../../engine/materials/lib.js';
import * as FOL from '../../../engine/kit/foliage.js';
import * as SKY from '../../../engine/world/sky_simple.js';
import { rng } from '../../../engine/core/util.js';
import { groundH } from './plan.js';

const { G } = M;
const PI = Math.PI, TAU = PI * 2;

function makeRugTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  // Rich crimson-burgundy base
  c.fillStyle = '#8b183f';
  c.fillRect(0, 0, 512, 512);
  // Layered gold & rose ornamental borders
  const borders = [
    [14, '#e6b13c', 12],
    [32, '#d8366c', 16],
    [52, '#f5d27a', 6],
    [66, '#6f1132', 8],
  ];
  for (const [m, col, lw] of borders) {
    c.strokeStyle = col; c.lineWidth = lw;
    c.strokeRect(m, m, 512 - 2 * m, 512 - 2 * m);
  }
  // Scalloped border dots
  c.fillStyle = '#f5d27a';
  for (let i = 48; i <= 464; i += 24) {
    for (const [x, y] of [[i, 32], [i, 480], [32, i], [480, i]]) {
      c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill();
    }
  }
  // Center golden lotus mandala
  c.save();
  c.translate(256, 256);
  for (let ring = 0; ring < 3; ring++) {
    const r = 148 - ring * 40;
    const n = 16 - ring * 4;
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate((i / n) * TAU);
      c.beginPath();
      c.ellipse(0, -r * .65, r * .16, r * .36, 0, 0, TAU);
      c.fillStyle = ring === 0 ? '#a92050' : ring === 1 ? '#d98f29' : '#f4cb66';
      c.fill();
      c.lineWidth = 3; c.strokeStyle = '#f7d87c'; c.stroke();
      c.restore();
    }
  }
  c.beginPath(); c.arc(0, 0, 26, 0, TAU);
  c.fillStyle = '#f5cb5c'; c.fill();
  c.lineWidth = 4; c.strokeStyle = '#6f1132'; c.stroke();
  c.restore();
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

export async function build(ctx, { parent } = {}) {
  const group = new THREE.Group();
  (parent || ctx.scene).add(group);
  const R = rng(2026);

  // 1. Golden-hour painted sky with pink-violet & warm gold cumulus clouds
  const sky = await SKY.build(ctx, { state: 'gold' });
  sky.set('gold');
  sky.bake('gold', .56);
  // Also bake under mehendi_gold so ctx.setState('mehendi_gold') uses this exact sky env!
  sky.bake('mehendi_gold', .56);
  // evening sky of the finale: deep violet above, rose and amber at the horizon
  const C = (r, g, b) => new THREE.Color(r, g, b);
  SKY.SKIES.mehendi_dusk = { ...SKY.SKIES.gold, zen: C(.030, .022, .17), mid: C(.16, .06, .34), hor: C(.95, .34, .36), glow: C(1.5, .6, .4), glowAmt: .3, cloudLit: C(.80, .32, .50), cloudSh: C(.12, .06, .26), rim: C(1.2, .5, .5), base: C(.9, .3, .35), baseAmt: .5, cover: .34, cirrus: .10, disc: 6 };
  sky.set('mehendi_dusk'); sky.bake('mehendi_dusk', .9); sky.set('gold'); let skyNow = 'gold';

  // 2. Courtyard Ground + Extended Landscape
  const tileMat = ML.get('paving_tiles', { col: '#d8b48e', tile: 1.5 }, ctx);
  const groundGeo = new THREE.PlaneGeometry(140, 140, 48, 48).rotateX(-PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i), z = posAttr.getZ(i);
    posAttr.setY(i, groundH(x, z));
  }
  groundGeo.computeVertexNormals();
  const groundMesh = new THREE.Mesh(groundGeo, tileMat);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Raised warm sandstone stage plinth under main courtyard
  const plinthMat = ML.get('limestone', { col: '#e6c5a0', tile: 2.0 }, ctx);
  const plinthTrim = M.matte('#b8594c', .78);
  const plinth = G.mesh(G.rbox(24, .12, 10.5, .04), plinthMat, -1.0, -.05, -0.8);
  plinth.receiveShadow = true;
  group.add(plinth);
  const frontStep = G.mesh(G.rbox(24.4, .08, .35, .02), plinthTrim, -1.0, .01, 4.45);
  frontStep.receiveShadow = true;
  group.add(frontStep);

  // 3. Ornate Woven Mandala Rugs (Center stage + Podium + Mixology + Calendar — eliminates bare bottom third!)
  const rugTex = makeRugTexture();
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: .88, metalness: .04 });
  const rugSpecs = [
    [0.0, 0.25, 4.6, 3.8, 0],
    [-4.2, -0.35, 3.8, 3.2, 0.04],
    [-8.75, -0.85, 3.4, 3.0, 0.08],
    [5.05, -0.55, 3.6, 3.1, -0.06],
  ];
  for (const [rx, rz, rw, rd, rot] of rugSpecs) {
    const rMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, .022, rd), rugMat);
    rMesh.position.set(rx, .012, rz);
    rMesh.rotation.y = rot;
    rMesh.receiveShadow = true;
    group.add(rMesh);
  }

  // 4. Grand Carved Jaipur Pink-Sandstone Mughal Pavilion Archway (z = -3.8, x = -12.5 .. +10.5)
  const sandPink = ML.get('plaster', { col: '#e29e8e', tile: 2.5 }, ctx);
  const sandCream = ML.get('limestone', { col: '#f2dec0', tile: 2.0 }, ctx);
  const woodCarve = M.wood({ col: '#6d3c24', boards: 4, tile: 1.5, worn: .22 });
  const goldTrim = M.brass(.28);

  const archZ = -3.85;
  const colXs = [-11.8, -8.5, -5.2, -2.0, 1.4, 4.7, 8.0];
  const archGroup = new THREE.Group();
  group.add(archGroup);

  // Low courtyard balustrade behind arches
  const backWall = G.mesh(G.rbox(23.5, 1.05, .36, .03), sandPink, -1.9, .52, archZ - 1.45);
  backWall.castShadow = backWall.receiveShadow = true;
  archGroup.add(backWall);
  const wallCap = G.mesh(G.rbox(23.8, .12, .48, .02), sandCream, -1.9, 1.08, archZ - 1.45);
  wallCap.castShadow = wallCap.receiveShadow = true;
  archGroup.add(wallCap);

  // Ornate columns + capitals + arch spandrels + roofline cornice
  for (const cx of colXs) {
    // Base pedestal
    const base = G.mesh(G.rbox(.62, .42, .62, .03), sandCream, cx, .21, archZ);
    base.castShadow = base.receiveShadow = true;
    // Octagonal sandstone pillar shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.19, .22, 3.0, 8), sandPink);
    shaft.position.set(cx, 1.9, archZ);
    shaft.castShadow = shaft.receiveShadow = true;
    // Gold collar ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.23, .035, 8, 16), goldTrim);
    ring.rotation.x = PI / 2;
    ring.position.set(cx, 3.22, archZ);
    // Carved capital
    const cap = G.mesh(G.rbox(.68, .28, .68, .03), sandCream, cx, 3.48, archZ);
    cap.castShadow = cap.receiveShadow = true;
    // Finial dome miniature on roof above every pillar
    const chhatri = new THREE.Mesh(new THREE.SphereGeometry(.26, 12, 10, 0, TAU, 0, PI * .65), sandCream);
    chhatri.position.set(cx, 4.22, archZ);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(.06, .28, 8), goldTrim);
    finial.position.set(cx, 4.56, archZ);
    archGroup.add(base, shaft, ring, cap, chhatri, finial);
  }

  // Main upper entablature beam + carved wooden eaves
  const beam = G.mesh(G.rbox(21.0, .62, .72, .04), sandPink, -1.9, 3.92, archZ);
  beam.castShadow = beam.receiveShadow = true;
  const cornice = G.mesh(G.rbox(21.6, .16, .95, .03), sandCream, -1.9, 4.25, archZ + .05);
  cornice.castShadow = cornice.receiveShadow = true;
  const woodEave = G.mesh(G.rbox(21.4, .09, .85, .02), woodCarve, -1.9, 3.58, archZ + .28);
  woodEave.rotation.x = .22;
  archGroup.add(beam, cornice, woodEave);

  // Scalloped Mughal Arch corners between each pair of pillars
  for (let i = 0; i < colXs.length - 1; i++) {
    const x0 = colXs[i], x1 = colXs[i + 1], mid = (x0 + x1) * .5, span = x1 - x0;
    for (const sg of [-1, 1]) {
      const spandrel = G.mesh(G.rbox(span * .32, .52, .30, .04), sandCream, mid + sg * span * .32, 3.32, archZ);
      spandrel.rotation.z = sg * .32;
      archGroup.add(spandrel);
    }
    // Decorative scalloped arch crown bead
    const crown = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), goldTrim);
    crown.position.set(mid, 3.55, archZ + .24);
    archGroup.add(crown);
  }

  // 5. Festive Marigold & Pink Rose Catenary Garlands (Torans) draping across every arch!
  const garlandMatO = M.matte('#f58c1b', .75); // Deep marigold orange
  const garlandMatY = M.matte('#f8c72c', .75); // Bright marigold yellow
  const garlandMatP = M.matte('#e6457d', .72); // Festive rose pink
  const gBeadGeo = new THREE.SphereGeometry(.095, 8, 6);
  const garlands = [garlandMatO, garlandMatY, garlandMatP].map(mat => {
    const im = new THREE.InstancedMesh(gBeadGeo, mat, 180);
    im.castShadow = false; im.receiveShadow = true;
    return im;
  });
  const gIdx = [0, 0, 0];
  const o3 = new THREE.Object3D();
  for (let i = 0; i < colXs.length - 1; i++) {
    const x0 = colXs[i] + .25, x1 = colXs[i + 1] - .25;
    const steps = 22;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const gx = x0 + (x1 - x0) * u;
      const sag = Math.sin(u * PI) * .58;
      const gy = 3.48 - sag;
      const gz = archZ + .38 + Math.sin(u * PI) * .08;
      const kind = s % 5 === 0 ? 2 : (s % 2 === 0 ? 0 : 1);
      o3.position.set(gx, gy, gz);
      o3.scale.setScalar(.85 + .35 * Math.sin(s * 2.1));
      o3.rotation.set(s * .5, s * .7, 0);
      o3.updateMatrix();
      if (gIdx[kind] < 180) garlands[kind].setMatrixAt(gIdx[kind]++, o3.matrix);
    }
  }
  garlands.forEach((im, k) => { im.count = gIdx[k]; group.add(im); });

  // 6. Hanging Glowing Brass Indian Lanterns (sway gently with time!)
  const lanterns = [];
  const lanternGlow = M.lampGlow(1.15);
  const brassMat = M.brass(.22);
  for (let i = 0; i < colXs.length - 1; i++) {
    const mid = (colXs[i] + colXs[i + 1]) * .5;
    const lg = new THREE.Group();
    lg.position.set(mid, 3.45, archZ + .42);
    // Hanging brass chain
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .55, 6), brassMat);
    chain.position.y = -.27;
    // Top cap
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(.18, .18, 8), brassMat);
    topCap.position.y = -.58;
    // Glowing warm glass core
    const core = new THREE.Mesh(new THREE.CylinderGeometry(.13, .11, .34, 8), lanternGlow);
    core.position.y = -.82;
    // Bottom finial
    const botCap = new THREE.Mesh(new THREE.ConeGeometry(.14, .14, 8), brassMat);
    botCap.rotation.x = PI;
    botCap.position.y = -1.06;
    lg.add(chain, topCap, core, botCap);
    group.add(lg);
    lanterns.push({ g: lg, phase: i * 1.15 });
  }

  // 7. Foreground & Courtyard Luxury Dressing: Plush Silk Cushions, Bolsters, Brass Urli & Glowing Diyas!
  // Ensures bottom third is lush and richly framed in EVERY single shot!
  const cushionColors = ['#d82b6a', '#f2a829', '#198b8f', '#8948b5', '#e4632e'];
  const cushionCoords = [
    [-1.75, 1.35, .4, 0], [1.95, 1.45, -.5, 1], [-0.45, 2.15, .15, 2],
    [-2.55, 1.55, .3, 3], [-5.85, 1.35, -.3, 1], [-7.20, 1.25, .4, 0],
    [-10.2, 0.95, .2, 4], [3.35, 1.35, -.4, 2], [6.65, 1.25, .35, 0],
    [1.60, -1.95, .1, 4], [-1.85, -1.90, -.2, 1],
  ];
  for (const [cx, cz, ry, ci] of cushionCoords) {
    const cMat = M.matte(cushionColors[ci], .82);
    const pillow = new THREE.Mesh(new THREE.CylinderGeometry(.32, .34, .18, 14), cMat);
    pillow.position.set(cx, .09, cz);
    pillow.scale.set(1.15, 1, .92);
    pillow.rotation.y = ry;
    pillow.castShadow = pillow.receiveShadow = true;
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), goldTrim);
    tassel.position.set(cx, .185, cz);
    group.add(pillow, tassel);
  }

  // Glowing Clay Diyas along foreground edge & around stations
  const clayMat = M.matte('#b85236', .84);
  const diyaSpots = [
    [-1.1, 1.85], [0.95, 1.92], [-3.2, 1.25], [-5.2, 1.20],
    [-7.8, 0.85], [-9.6, 0.80], [4.1, 1.05], [5.95, 1.00],
  ];
  const flames = [];
  for (let i = 0; i < diyaSpots.length; i++) {
    const [dx, dz] = diyaSpots[i];
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.11, .06, .065, 10), clayMat);
    bowl.position.set(dx, .035, dz);
    bowl.castShadow = true;
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.032, .10, 7), lanternGlow);
    fl.position.set(dx, .105, dz);
    group.add(bowl, fl);
    flames.push({ fl, phase: i * 1.7 });
  }

  // 8. Scattered Floor Rose Petals & Marigold Flowers (InstancedMesh)
  const petalGeo = new THREE.CircleGeometry(.055, 6).rotateX(-PI / 2);
  const floorPetalsP = new THREE.InstancedMesh(petalGeo, M.matte('#ef5a8e', .72), 160);
  const floorPetalsO = new THREE.InstancedMesh(petalGeo, M.matte('#f8a822', .74), 120);
  for (let i = 0; i < 160; i++) {
    const px = -11 + R() * 20, pz = -3.0 + R() * 5.8;
    o3.position.set(px, .028, pz);
    o3.rotation.set(0, R() * TAU, 0);
    o3.scale.set(.8 + R() * .9, 1, .6 + R() * .7);
    o3.updateMatrix();
    floorPetalsP.setMatrixAt(i, o3.matrix);
  }
  for (let i = 0; i < 120; i++) {
    const px = -11 + R() * 20, pz = -3.0 + R() * 5.8;
    o3.position.set(px, .029, pz);
    o3.rotation.set(0, R() * TAU, 0);
    o3.scale.set(.7 + R() * .8, 1, .7 + R() * .8);
    o3.updateMatrix();
    floorPetalsO.setMatrixAt(i, o3.matrix);
  }
  group.add(floorPetalsP, floorPetalsO);

  // 9. Courtyard Garden Foliage (Engine Foliage Kit — 3 draw calls total!) + Distant Jaipur Palace Silhouettes
  const foliage = FOL.build(ctx, {
    parent: group,
    trees: [
      { x: -14.5, z: -8.5, kind: 'lime', h: 8.5, r: 3.2, seed: 11 },
      { x: -7.5,  z: -11.5, kind: 'young', h: 6.2, r: 2.3, seed: 22, grate: false },
      { x: 0.5,   z: -12.8, kind: 'lime', h: 9.2, r: 3.5, seed: 33 },
      { x: 8.2,   z: -10.5, kind: 'young', h: 6.5, r: 2.4, seed: 44, grate: false },
      { x: 13.8,  z: -7.5, kind: 'lime', h: 8.2, r: 3.1, seed: 55 },
    ],
    shrubs: [
      { x: -12.5, z: -5.2, r: .85, seed: 1 },
      { x: -6.4,  z: -5.6, r: .75, seed: 2 },
      { x: -0.6,  z: -5.8, r: .82, seed: 3 },
      { x: 5.8,   z: -5.5, r: .78, seed: 4 },
      { x: 10.2,  z: -5.2, r: .88, seed: 5 },
    ],
  });

  // Far horizon Jaipur palace domes (breaks skyline cleanly like craft/world.md!)
  const farMat = M.matte('#b98d98', .95);
  const palaceGroup = new THREE.Group();
  for (const [px, pz, s] of [[-26, -42, 1.3], [-8, -50, 1.6], [14, -46, 1.4], [32, -44, 1.2]]) {
    const baseB = G.mesh(G.rbox(7 * s, 4.5 * s, 4 * s, .15), farMat, px, 2.2 * s, pz);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.1 * s, 12, 10, 0, TAU, 0, PI * .62), farMat);
    dome.position.set(px, 4.4 * s, pz);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(.22 * s, 1.3 * s, 8), farMat);
    spire.position.set(px, 6.7 * s, pz);
    palaceGroup.add(baseB, dome, spire);
  }
  group.add(palaceGroup);

  // 10. Drifting Floating Rose Petals & Golden Sparkles in the Air (pure function of t!)
  const floatN = 90;
  const floatGeo = new THREE.PlaneGeometry(.085, .065);
  const floatMat = new THREE.MeshBasicMaterial({ color: '#ff85b3', side: THREE.DoubleSide });
  const floatPetals = new THREE.InstancedMesh(floatGeo, floatMat, floatN);
  floatPetals.frustumCulled = false;
  const petalSeeds = Array.from({ length: floatN }, () => ({
    x0: -11 + R() * 20,
    y0: 0.6 + R() * 4.2,
    z0: -3.2 + R() * 5.8,
    sp: .22 + R() * .35,
    ph: R() * TAU,
    sc: .7 + R() * .7,
  }));
  group.add(floatPetals);

  function set({ t = 0, celebration = 0, dusk = false } = {}) {
    const want = dusk ? 'mehendi_dusk' : 'gold'; if (want !== skyNow) { skyNow = want; sky.set(want); }
    sky.drift(t * .018);
    sky.update?.();
    foliage.set?.({ t });
    // Gently sway hanging lanterns
    for (const L of lanterns) {
      L.g.rotation.z = .045 * Math.sin(t * 1.45 + L.phase);
      L.g.rotation.x = .022 * Math.cos(t * 1.1 + L.phase);
    }
    // Gentle diya flame flicker
    for (const F of flames) {
      const k = 1 + .14 * Math.sin(t * 11.3 + F.phase) + .08 * Math.cos(t * 17.7 + F.phase);
      F.fl.scale.set(1, k, 1);
    }
    // Drifting festive rose petals (denser & faster during celebration finale!)
    const speed = 1 + celebration * 1.2;
    for (let i = 0; i < floatN; i++) {
      const p = petalSeeds[i];
      const y = ((p.y0 - t * p.sp * speed) % 4.5 + 4.5) % 4.5 + .25;
      const x = p.x0 + Math.sin(t * .9 + p.ph) * .45;
      const z = p.z0 + Math.cos(t * .7 + p.ph) * .32;
      o3.position.set(x, y, z);
      o3.rotation.set(t * 1.8 + p.ph, t * 1.3 + p.ph, Math.sin(t + p.ph));
      o3.scale.setScalar(p.sc * (1 + celebration * .25));
      o3.updateMatrix();
      floatPetals.setMatrixAt(i, o3.matrix);
    }
    floatPetals.instanceMatrix.needsUpdate = true;
  }

  return { group, sky, set };
}
