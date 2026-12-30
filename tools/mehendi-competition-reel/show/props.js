// props.js: Handcrafted 3D Hero Props for mehendi-competition following craft/things.md.
// Includes: Hero Mehendi Cones, Bridal Henna Hand Display Easel, Grand Academy Banner,
// 3-Tier Prize Podium (Gold/Silver/Bronze Trophies + Cash + Certificates),
// Henna Mixology Alchemy Table, 11/12 Jan Calendar & Mystery Theme Scroll, and 3D Smartphone CTA.
import * as THREE from 'three';
import * as M from '../../../engine/kit/mat.js';
import * as ML from '../../../engine/materials/lib.js';
import { sparks } from '../../../engine/kit/impact_sparks.js';
import { THINGS, HIT, CUT1, CUT3, drawU, drawTip, ss, clamp } from './plan.js';
import { pop, kick } from './fx.js';

const { G } = M;
const PI = Math.PI, TAU = PI * 2;

// five-pointed star and tick drawn by hand (fonts of render machines have no such signs)
function star(c, x, y, r, col) { c.save(); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.restore(); }
function tick(c, x, y, r, col) { c.save(); c.strokeStyle = col; c.lineWidth = r * .42; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - r * .7, y); c.lineTo(x - r * .15, y + r * .55); c.lineTo(x + r * .8, y - r * .6); c.stroke(); c.restore(); }
const pill = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

function makeSignTexture({ w = 1024, h = 512, bg1 = '#9c164b', bg2 = '#6d0c33', border = '#f5c74c', draw }) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const grd = c.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, bg1);
  grd.addColorStop(1, bg2);
  c.fillStyle = grd;
  c.fillRect(0, 0, w, h);
  // Decorative double gold frame
  c.strokeStyle = border; c.lineWidth = 14;
  c.strokeRect(18, 18, w - 36, h - 36);
  c.lineWidth = 4;
  c.strokeRect(34, 34, w - 68, h - 68);
  // Corner gold medallions
  c.fillStyle = border;
  for (const [cx, cy] of [[42, 42], [w - 42, 42], [42, h - 42], [w - 42, h - 42]]) {
    c.beginPath(); c.arc(cx, cy, 14, 0, TAU); c.fill();
  }
  draw(c, w, h);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

function makeFramedBoard(w, h, tex, { frameCol = '#7a4324', emissive = .22 } = {}) {
  const grp = new THREE.Group();
  const wood = M.wood({ col: frameCol, boards: 2, tile: 1.0, worn: .2 });
  const gold = M.brass(.24);
  const back = G.mesh(G.rbox(w + .10, h + .10, .06, .018), wood, 0, 0, -.025);
  back.castShadow = back.receiveShadow = true;
  const rim = G.mesh(G.rbox(w + .04, h + .04, .04, .012), gold, 0, 0, -.005);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: .45,
    metalness: .05,
    emissive: new THREE.Color('#ffffff'),
    emissiveMap: tex,
    emissiveIntensity: emissive,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.z = .021;
  grp.add(back, rim, face);
  return grp;
}

// ── Procedural Bridal Henna Hand Artwork Texture for the Opening Hero Easel! ──
function makeHennaHandTexture(bare = false) {
  const cv = document.createElement('canvas');
  cv.width = 768; cv.height = 1024;
  const c = cv.getContext('2d');
  // Soft warm pink-cream royal parchment background
  const bg = c.createRadialGradient(384, 500, 60, 384, 500, 560);
  bg.addColorStop(0, '#fff4ea');
  bg.addColorStop(1, '#f8cddc');
  c.fillStyle = bg;
  c.fillRect(0, 0, 768, 1024);

  // Decorative gold border & corner roses
  c.strokeStyle = '#d99a26'; c.lineWidth = 14;
  c.strokeRect(24, 24, 720, 976);
  c.lineWidth = 4;
  c.strokeRect(42, 42, 684, 940);

  // Header ribbon
  c.fillStyle = '#b91b5b';
  c.fillRect(104, 66, 560, 74);
  c.strokeStyle = '#f5c74c'; c.lineWidth = 5;
  c.strokeRect(104, 66, 560, 74);
  c.fillStyle = '#fff9eb';
  c.font = 'bold 42px MhFont, sans-serif';
  c.textAlign = 'center';
  c.fillText('ONLINE MEHENDI ART', 384, 117);

  // Stylized warm hand & forearm silhouette
  c.save();
  c.fillStyle = '#f1caa7';
  c.strokeStyle = '#8b4e2f';
  c.lineWidth = 5;
  // Forearm + palm
  c.beginPath();
  c.moveTo(275, 950);
  c.lineTo(290, 620);
  c.quadraticCurveTo(230, 550, 175, 455); // thumb outer
  c.quadraticCurveTo(160, 415, 200, 405);
  c.quadraticCurveTo(235, 410, 275, 470);
  // 4 fingers
  const fingers = [
    [282, 440, 265, 240, 306, 232, 326, 430],
    [332, 425, 345, 190, 390, 190, 386, 425],
    [392, 430, 422, 212, 464, 222, 444, 445],
    [450, 455, 496, 280, 534, 294, 492, 495],
  ];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of fingers) {
    c.lineTo(x0, y0);
    c.lineTo(x1, y1);
    c.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 24, x2, y2);
    c.lineTo(x3, y3);
  }
  c.quadraticCurveTo(510, 570, 480, 640);
  c.lineTo(492, 950);
  c.closePath();
  c.fill();
  c.stroke();

  if (!bare) {
  // Deep maroon-brown organic henna stain motifs!
  const henna = '#4f180b';
  const hennaMid = '#722612';
  // Fingertip fills
  c.fillStyle = henna;
  for (const [x, y, rx, ry, rot] of [[286, 255, 20, 36, -.08], [368, 214, 22, 40, 0], [442, 240, 20, 38, .10], [514, 308, 18, 34, .18], [188, 426, 20, 26, -.55]]) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
    c.restore();
  }
  // Intricate center palm mandala!
  c.save();
  c.translate(384, 555);
  for (let i = 0; i < 16; i++) {
    c.save(); c.rotate((i / 16) * TAU);
    c.beginPath(); c.ellipse(0, -68, 13, 30, 0, 0, TAU);
    c.fillStyle = i % 2 === 0 ? henna : hennaMid; c.fill();
    c.strokeStyle = '#f1caa7'; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(0, -106, 5, 0, TAU); c.fillStyle = henna; c.fill();
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.fillStyle = '#f1caa7'; c.fill();
  c.lineWidth = 6; c.strokeStyle = henna; c.stroke();
  c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fillStyle = henna; c.fill();
  c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fillStyle = '#f5c74c'; c.fill();
  c.restore();

  // Wrist bridal cuff filigree bands
  for (let by = 690; by <= 890; by += 48) {
    c.fillStyle = by % 96 === 0 ? henna : hennaMid;
    c.fillRect(288, by, 198, 22);
    c.fillStyle = '#f1caa7';
    for (let bx = 302; bx <= 474; bx += 22) {
      c.beginPath(); c.arc(bx, by + 11, 5, 0, TAU); c.fill();
    }
  }
  // Diagonal lattice net on forearm
  c.strokeStyle = henna; c.lineWidth = 3;
  for (let k = -4; k <= 6; k++) {
    c.beginPath(); c.moveTo(288, 720 + k * 24); c.lineTo(486, 860 + k * 24); c.stroke();
    c.beginPath(); c.moveTo(486, 720 + k * 24); c.lineTo(288, 860 + k * 24); c.stroke();
  }
  }
  c.restore();

  // Bottom handle tag
  c.fillStyle = '#7e123e';
  c.font = 'bold 34px MhFont, sans-serif';
  c.textAlign = 'center';
  c.fillText('@gulafsha_hennaacademy', 384, 962);

  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 4;
  return tx;
}

// ── 1. Hero 3D Mehendi Cone (1.35x readable scale, magenta foil + gold ribbon bands + dark tip) ──
export function makeCone(scale = 1.0) {
  const g = new THREE.Group();
  const foilMat = M.paint('#d91e6b', { rough: .24, coat: 1, metal: .15 });
  const goldMat = M.brass(.22);
  const pasteMat = M.matte('#3d1c0c', .5);

  // Origin at tip (0,0,0), axis along +Y up to length 0.38 * scale
  const len = .42 * scale;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(.065 * scale, len, 14), foilMat);
  cone.rotation.x = PI; // point down to y=0
  cone.position.y = len * .5;
  cone.castShadow = true;
  // Gold decorative foil stripes around cone
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(.032 * scale, .025 * scale, .035 * scale, 14), goldMat);
  b1.position.y = len * .42;
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(.052 * scale, .046 * scale, .038 * scale, 14), goldMat);
  b2.position.y = len * .74;
  // Folded crimp tail at top
  const crimp = G.mesh(G.rbox(.14 * scale, .04 * scale, .024 * scale, .008 * scale), goldMat, 0, len + .012 * scale, 0);
  // Dark organic henna bead at the very tip
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.016 * scale, 8, 8), pasteMat);
  tip.position.y = .006 * scale;
  g.add(cone, b1, b2, crimp, tip);

  const basis = new THREE.Matrix4();
  const vDir = new THREE.Vector3(), vFace = new THREE.Vector3(), vSide = new THREE.Vector3();
  return {
    group: g,
    len,
    place(tipPos, dir, face = new THREE.Vector3(0, 0, 1)) {
      g.position.copy(tipPos);
      vDir.copy(dir).normalize();
      vSide.crossVectors(vDir, face).normalize();
      if (vSide.lengthSq() < 1e-4) vSide.set(1, 0, 0);
      vFace.crossVectors(vSide, vDir).normalize();
      basis.makeBasis(vSide, vDir, vFace);
      g.quaternion.setFromRotationMatrix(basis);
    },
  };
}

// ── 2. Lathe-turned Metallic Trophy Cup ──
function makeTrophy(metalCol, scale = 1.0, labelText = '1ST') {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: metalCol, metalness: .92, roughness: .20, envMapIntensity: 1.5 });
  const baseMat = M.wood({ col: '#3a1c12', boards: 2, tile: 1, worn: .15 });

  // Wooden pedestal base
  const ped = G.mesh(G.rbox(.32 * scale, .16 * scale, .32 * scale, .02 * scale), baseMat, 0, .08 * scale, 0);
  ped.castShadow = ped.receiveShadow = true;
  // Gold front plaque on base
  const plqTex = makeSignTexture({
    w: 256, h: 128, bg1: '#f5cb52', bg2: '#c98e1e', border: '#5c2d0c',
    draw(c, w, h) {
      c.fillStyle = '#3a1608';
      c.font = 'bold 68px MhFont, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(labelText, w / 2, h / 2 + 4);
    },
  });
  const plq = new THREE.Mesh(new THREE.PlaneGeometry(.22 * scale, .10 * scale), new THREE.MeshStandardMaterial({ map: plqTex, roughness: .3, metalness: .4 }));
  plq.position.set(0, .085 * scale, .162 * scale);

  // Lathe chalice profile
  const pts = [
    new THREE.Vector2(.10, .16),
    new THREE.Vector2(.055, .24),
    new THREE.Vector2(.038, .34),
    new THREE.Vector2(.065, .40),
    new THREE.Vector2(.15, .52),
    new THREE.Vector2(.19, .72),
    new THREE.Vector2(.21, .76),
    new THREE.Vector2(.17, .76),
    new THREE.Vector2(.14, .54),
    new THREE.Vector2(.02, .45),
  ].map(p => p.multiplyScalar(scale));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), metalMat);
  cup.castShadow = true;

  // Twin graceful ear handles
  for (const sg of [-1, 1]) {
    const hdl = new THREE.Mesh(new THREE.TorusGeometry(.085 * scale, .016 * scale, 8, 16, PI * 1.15), metalMat);
    hdl.position.set(sg * .19 * scale, .60 * scale, 0);
    hdl.rotation.z = sg < 0 ? PI * .45 : -PI * .60;
    hdl.castShadow = true;
    g.add(hdl);
  }
  // Star crown topping 1st place trophy
  if (labelText === '1ST') {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(.075 * scale, 0), M.lampGlow(.85));
    star.position.y = .86 * scale;
    g.add(star);
  }
  g.add(ped, plq, cup);
  return g;
}

// ── 3. Cash Prize Bundle (₹) + Framed Certificate ──
function makeCashBundle() {
  const g = new THREE.Group();
  const billMat = M.matte('#2f8f5b', .75);
  const bandMat = M.brass(.28);
  const stack = G.mesh(G.rbox(.32, .11, .16, .012), billMat, 0, .055, 0);
  stack.castShadow = stack.receiveShadow = true;
  const band = G.mesh(G.rbox(.07, .116, .166, .008), bandMat, 0, .055, 0);
  // Crisp ₹ emblem on top
  const topTex = makeSignTexture({
    w: 256, h: 128, bg1: '#2e8b57', bg2: '#1f6a40', border: '#e8d27d',
    draw(c, w, h) {
      c.fillStyle = '#fff9d6';
      c.font = 'bold 64px MhFont, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('₹ CASH', w / 2, h / 2 + 2);
    },
  });
  const topFace = new THREE.Mesh(new THREE.PlaneGeometry(.30, .14), new THREE.MeshStandardMaterial({ map: topTex, roughness: .5 }));
  topFace.rotation.x = -PI / 2;
  topFace.position.y = .112;
  g.add(stack, band, topFace);
  return g;
}

export function build(ctx, { parent } = {}) {
  const group = new THREE.Group();
  (parent || ctx.scene).add(group);

  const woodDark = M.wood({ col: '#5f341e', boards: 4, tile: 1.2, worn: .22 });
  const brassMat = M.brass(.22);
  const velvetMat = M.matte('#9e194d', .86);
  const marbleMat = ML.get('limestone', { col: '#f4e8d8', tile: 1.6 }, ctx);

  // ── A. Hero Cones (held by Gulafsha & Meera) ──
  const gulCone = makeCone(1.32);
  const meeCone = makeCone(1.15);
  group.add(gulCone.group, meeCone.group);

  // ── B. Ornate Bridal Henna Hand Display Easel (Opening Scene Hero) ──
  const easelGroup = new THREE.Group();
  easelGroup.position.set(...THINGS.easel.p);
  easelGroup.rotation.y = THINGS.easel.yaw;
  // Tripod A-frame wooden easel legs
  for (const [lx, lz, rz, rx] of [[-.32, .12, -.12, -.14], [.32, .12, .12, -.14], [0, -.32, 0, .26]]) {
    const leg = G.mesh(G.rbox(.055, 1.48, .055, .012), woodDark, lx, .70, lz);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = leg.receiveShadow = true;
    easelGroup.add(leg);
  }
  const ledge = G.mesh(G.rbox(.92, .06, .16, .012), woodDark, 0, .58, .14);
  ledge.castShadow = true;
  easelGroup.add(ledge);
  const artBare = makeHennaHandTexture(true).image, artFull = makeHennaHandTexture().image, artCv = document.createElement('canvas');
  artCv.width = 768; artCv.height = 1024; const artC = artCv.getContext('2d'); artC.drawImage(artFull, 0, 0);
  const artTex = new THREE.CanvasTexture(artCv); artTex.colorSpace = THREE.SRGBColorSpace; artTex.anisotropy = 8; let artU = 1;
  // the design grows out of the middle of the palm behind the tip of the cone
  const setArt = u => { if (u === artU) return; artU = u; artC.drawImage(artBare, 0, 0); if (u > 0) { artC.save(); artC.beginPath(); artC.arc(384, 555, 520 * u, 0, TAU); artC.clip(); artC.drawImage(artFull, 0, 0); artC.restore(); } artTex.needsUpdate = true; };
  const artBoard = makeFramedBoard(.82, 1.06, artTex, { frameCol: '#7b3c1c', emissive: .24 });
  artBoard.position.set(0, 1.12, .13);
  artBoard.rotation.x = -.13;
  easelGroup.add(artBoard);
  // Animated glowing golden bead tracing along the henna mandala on the board!
  const drawGlow = new THREE.Mesh(new THREE.SphereGeometry(.038, 10, 10), M.lampGlow(1.4));
  drawGlow.position.set(0, 1.10, .20);
  easelGroup.add(drawGlow);
  group.add(easelGroup);

  // ── C. Grand Courtyard Overhead Welcome Banner (Revealed as Camera Cranes Up at 8.5s!) ──
  const bannerTex = makeSignTexture({
    w: 1400, h: 420, bg1: '#b8195a', bg2: '#780e3b', border: '#f7cb4d',
    draw(c, w, h) {
      c.fillStyle = '#ffe285';
      c.font = '800 64px MhFont, sans-serif';
      c.textAlign = 'center';
      c.fillText('HENNA ACADEMY BY GULAFSHA', w / 2, 118);
      c.fillStyle = '#ffffff';
      c.font = '900 104px MhFont, sans-serif';
      c.fillText('FREE ONLINE', w / 2, 224);
      c.fillText('MEHENDI COMPETITION', w / 2, 324, w - 110);
      c.fillStyle = '#ffd562';
      c.font = '700 38px MhFont, sans-serif';
      c.fillText('ART  •  CREATIVITY  •  TRADITION', w / 2, 376);
      star(c, w / 2 - 430, 363, 20, '#ffd562'); star(c, w / 2 + 430, 363, 20, '#ffd562');
    },
  });
  const grandBanner = makeFramedBoard(4.3, 1.28, bannerTex, { frameCol: '#692a14', emissive: .30 });
  grandBanner.position.set(-0.2, 3.30, -2.92);
  group.add(grandBanner);

  // ── D. 3-Tier Velvet & Marble Prize Podium (Scene 3: 1st, 2nd, 3rd Cash Prize + Certificate!) ──
  const podGroup = new THREE.Group();
  podGroup.position.set(...THINGS.podium.p);
  podGroup.rotation.y = THINGS.podium.yaw;

  // 3-step podium blocks (tighter spacing so all 3 trophies + characters shine together in 9:16!)
  const tiers = [
    [0,     .66, .82, .68], // 1st center tallest
    [-.78,  .46, .74, .64], // 2nd left
    [+.78,  .36, .74, .64], // 3rd right
  ];
  for (const [tx, th, tw, td] of tiers) {
    const blk = G.mesh(G.rbox(tw, th, td, .03), velvetMat, tx, th / 2, 0);
    blk.castShadow = blk.receiveShadow = true;
    const topCap = G.mesh(G.rbox(tw + .06, .06, td + .06, .015), marbleMat, tx, th + .03, 0);
    topCap.castShadow = topCap.receiveShadow = true;
    const goldEdge = G.mesh(G.rbox(tw + .03, .04, td + .03, .01), brassMat, tx, th - .02, 0);
    podGroup.add(blk, topCap, goldEdge);
  }
  const trophy1 = makeTrophy('#f7c63a', 1.06, '1ST');
  const trophy2 = makeTrophy('#d6dce6', 0.88, '2ND');
  const trophy3 = makeTrophy('#d48446', 0.80, '3RD');
  trophy1.position.set(0, .72, -.04);
  trophy2.position.set(-.78, .52, -.04);
  trophy3.position.set(+.78, .42, -.04);
  podGroup.add(trophy1, trophy2, trophy3);

  // Cash Prize Stacks + Certificate Scrolls right in front of the podium!
  const cash1 = makeCashBundle(); cash1.position.set(-.28, .72, .22); cash1.rotation.y = .22;
  const cash2 = makeCashBundle(); cash2.position.set(+.28, .72, .22); cash2.rotation.y = -.18;
  const cash3 = makeCashBundle(); cash3.position.set(-.78, .52, .22); cash3.rotation.y = .12;
  podGroup.add(cash1, cash2, cash3);

  // Framed Certificate of Participation standing beside podium
  const certTex = makeSignTexture({
    w: 768, h: 512, bg1: '#fff9ea', bg2: '#f4e4bc', border: '#cf9526',
    draw(c, w, h) {
      c.fillStyle = '#9b1648';
      c.font = 'bold 58px MhFont, sans-serif'; c.textAlign = 'center';
      c.fillText('1ST  •  2ND  •  3RD', w / 2, 128);
      c.fillStyle = '#573216';
      c.font = 'bold 36px MhFont, sans-serif';
      c.fillText('CASH PRIZE + CERTIFICATE', w / 2, 200);
      c.fillStyle = '#b91b5b';
      c.font = '900 66px MhFont, sans-serif';
      c.fillText('100% FREE ENTRY', w / 2, 315);
      // Gold ribbon seal
      c.beginPath(); c.arc(w / 2, 412, 42, 0, TAU); c.fillStyle = '#f1b92e'; c.fill();
      c.strokeStyle = '#9b1648'; c.lineWidth = 6; c.stroke();
    },
  });
  const podSign = makeFramedBoard(1.75, 1.05, certTex, { frameCol: '#692a14', emissive: .24 });
  podSign.position.set(0, 2.24, -.42);
  podGroup.add(podSign);
  group.add(podGroup);

  // ── E. Henna Mixology Alchemy Station (Scene 4: TOP 5 FREE MIXOLOGY CLASS!) ──
  const mixGroup = new THREE.Group();
  mixGroup.position.set(...THINGS.mixology.p);
  mixGroup.rotation.y = THINGS.mixology.yaw;

  // Carved wooden alchemy table
  const mixTop = G.mesh(G.rbox(1.95, .10, 1.05, .025), woodDark, 0, .78, 0);
  mixTop.castShadow = mixTop.receiveShadow = true;
  mixGroup.add(mixTop);
  for (const [lx, lz] of [[-.82, -.38], [.82, -.38], [-.82, .38], [.82, .38]]) {
    const leg = G.mesh(G.rbox(.09, .78, .09, .018), woodDark, lx, .39, lz);
    leg.castShadow = leg.receiveShadow = true;
    mixGroup.add(leg);
  }
  // Hammered brass mixing bowl filled with lush glowing emerald henna paste!
  const bowlPts = [
    new THREE.Vector2(0, 0), new THREE.Vector2(.18, .02), new THREE.Vector2(.30, .14),
    new THREE.Vector2(.34, .28), new THREE.Vector2(.30, .28), new THREE.Vector2(.25, .13), new THREE.Vector2(0, .06),
  ];
  const brassBowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 20), brassMat);
  brassBowl.position.set(0, .83, .05);
  brassBowl.castShadow = true;
  const pasteMat = M.paint('#2e7d32', { rough: .18, coat: 1, env: 1.6 });
  const pasteDisc = new THREE.Mesh(new THREE.CylinderGeometry(.29, .26, .06, 20), pasteMat);
  pasteDisc.position.set(0, 1.04, .05);
  mixGroup.add(brassBowl, pasteDisc);

  // Wooden mixing spoon (animated circular stirring!)
  const spoonGroup = new THREE.Group();
  spoonGroup.position.set(0, 1.08, .05);
  const sHandle = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .52, 8), M.wood({ col: '#b67d46', boards: 2 }));
  sHandle.position.set(.08, .22, 0);
  sHandle.rotation.z = -.28;
  spoonGroup.add(sHandle);
  mixGroup.add(spoonGroup);

  // Translucent Glass Essential Oil Dropper Bottle (M.clearGlass!)
  const oilGlass = M.clearGlass(ctx, { col: '#ffe29a', opacity: .45, rough: .06 });
  const bottleBody = new THREE.Mesh(new THREE.CylinderGeometry(.095, .095, .28, 14), oilGlass);
  bottleBody.position.set(.58, .97, .12);
  const bottleLiquid = new THREE.Mesh(new THREE.CylinderGeometry(.082, .082, .18, 12), M.paint('#e5a524', { rough: .12, coat: 1 }));
  bottleLiquid.position.set(.58, .92, .12);
  const bottleCap = new THREE.Mesh(new THREE.CylinderGeometry(.042, .048, .12, 10), brassMat);
  bottleCap.position.set(.58, 1.15, .12);
  mixGroup.add(bottleBody, bottleLiquid, bottleCap);

  // Fresh green Henna Leaf sprigs & miniature cones on table left
  const leafMat = M.matte('#399e42', .65);
  for (let i = 0; i < 8; i++) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(.075, 8, 6), leafMat);
    lf.scale.set(1.6, .28, .75);
    lf.position.set(-.58 + Math.cos(i * .8) * .18, .86 + (i % 2) * .03, .08 + Math.sin(i * .8) * .16);
    lf.rotation.y = i * .78;
    mixGroup.add(lf);
  }
  // Rising magical emerald-gold glow orbs above the mixology bowl
  const mixOrbs = [];
  const orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 4.2, 2.0) });
  for (let i = 0; i < 12; i++) {
    const ob = new THREE.Mesh(new THREE.SphereGeometry(.032, 8, 6), orbMat);
    mixGroup.add(ob);
    mixOrbs.push({ m: ob, ph: i * .55, r: .12 + (i % 4) * .07 });
  }
  // Bold Mixology Signboard behind table
  const mixTex = makeSignTexture({
    w: 1024, h: 480, bg1: '#126342', bg2: '#093d27', border: '#f5c74c',
    draw(c, w, h) {
      c.fillStyle = '#ffe484';
      c.font = 'bold 58px MhFont, sans-serif'; c.textAlign = 'center';
      c.fillText('TOP 5 PARTICIPANTS', w / 2, 130);
      star(c, 112, 110, 32, '#ffe484'); star(c, w - 112, 110, 32, '#ffe484');
      c.fillStyle = '#ffffff';
      c.font = '900 92px MhFont, sans-serif';
      c.fillText('MIXOLOGY CLASS', w / 2, 252, w - 110);
      c.fillStyle = '#a8f5c2';
      c.font = 'bold 54px MhFont, sans-serif';
      c.fillText('PAID CLASS  •  SEAT FREE!', w / 2, 355, w - 130);
    },
  });
  const mixSign = makeFramedBoard(1.92, .94, mixTex, { frameCol: '#4b2a14', emissive: .28 });
  mixSign.position.set(0, 2.15, -.42);
  mixGroup.add(mixSign);
  group.add(mixGroup);

  // ── F. Festive Calendar (11 JAN / 12 JAN) & Glowing ? Mystery Scroll Table (Scene 5) ──
  const calGroup = new THREE.Group();
  calGroup.position.set(...THINGS.calendar.p);
  calGroup.rotation.y = THINGS.calendar.yaw;

  const calTable = G.mesh(G.rbox(2.05, .10, 0.96, .025), woodDark, 0, .76, 0);
  calTable.castShadow = calTable.receiveShadow = true;
  calGroup.add(calTable);
  for (const [lx, lz] of [[-.86, -.36], [.86, -.36], [-.86, .36], [.86, .36]]) {
    const leg = G.mesh(G.rbox(.09, .76, .09, .018), woodDark, lx, .38, lz);
    leg.castShadow = leg.receiveShadow = true;
    calGroup.add(leg);
  }
  // Left Calendar Plaque: LAST DATE 11 JAN
  const cal11Tex = makeSignTexture({
    w: 512, h: 640, bg1: '#c81c59', bg2: '#890e39', border: '#ffd257',
    draw(c, w, h) {
      c.fillStyle = '#ffe594'; c.font = 'bold 48px MhFont, sans-serif'; c.textAlign = 'center';
      c.fillText('LAST DATE', w / 2, 128);
      c.fillStyle = '#ffffff'; c.font = '900 185px MhFont, sans-serif';
      c.fillText('11', w / 2, 345);
      c.fillStyle = '#ffd257'; c.font = '900 78px MhFont, sans-serif';
      c.fillText('JANUARY', w / 2, 468);
      c.fillStyle = '#ffe5e5'; c.font = '800 38px MhFont, sans-serif';
      c.fillText('REGISTRATION', w / 2, 558);
    },
  });
  const cal11 = makeFramedBoard(.76, .96, cal11Tex, { frameCol: '#692a14', emissive: .28 });
  cal11.position.set(-.52, 1.44, -.12);
  cal11.rotation.y = .12;
  calGroup.add(cal11);

  // Right Calendar Plaque: COMPETITION 12 JAN
  const cal12Tex = makeSignTexture({
    w: 512, h: 640, bg1: '#f0a61c', bg2: '#b86c08', border: '#fff2be',
    draw(c, w, h) {
      c.fillStyle = '#4a1406'; c.font = 'bold 46px MhFont, sans-serif'; c.textAlign = 'center';
      c.fillText('COMPETITION', w / 2, 128);
      c.fillStyle = '#ffffff'; c.font = '900 185px MhFont, sans-serif';
      c.fillText('12', w / 2, 345);
      c.fillStyle = '#4a1406'; c.font = '900 78px MhFont, sans-serif';
      c.fillText('JANUARY', w / 2, 468);
      c.fillStyle = '#fff9df'; c.font = '800 38px MhFont, sans-serif';
      c.fillText('ONLINE  •  FREE', w / 2, 558);
    },
  });
  const cal12 = makeFramedBoard(.76, .96, cal12Tex, { frameCol: '#692a14', emissive: .28 });
  cal12.position.set(+.52, 1.44, -.12);
  cal12.rotation.y = -.12;
  calGroup.add(cal12);

  // Center Bouncing Glowing ? MYSTERY THEME ? Box / Scroll
  const mysteryGroup = new THREE.Group();
  mysteryGroup.position.set(0, 2.36, .10);
  const mysTex = makeSignTexture({
    w: 512, h: 512, bg1: '#591678', bg2: '#2d0842', border: '#ffd257',
    draw(c, w, h) {
      c.fillStyle = '#ffd257'; c.font = '900 220px MhFont, sans-serif'; c.textAlign = 'center';
      c.fillText('?', w / 2, 285);
      c.fillStyle = '#ffffff'; c.font = 'bold 46px MhFont, sans-serif';
      c.fillText('THEME ON', w / 2, 385);
      c.fillStyle = '#ff98c4'; c.font = 'bold 46px MhFont, sans-serif';
      c.fillText('12 JAN!', w / 2, 445);
    },
  });
  const mysBox = makeFramedBoard(.80, .80, mysTex, { frameCol: '#d99a26', emissive: .36 });
  const mysGlow = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), M.lampGlow(1.2));
  mysGlow.position.set(0, .56, 0);
  mysteryGroup.add(mysBox, mysGlow);
  calGroup.add(mysteryGroup);
  group.add(calGroup);

  // ── G. Hero 3D Smartphone CTA Prop (Scene 6 Finale: @gulafsha_hennaacademy · DM "JOIN") ──
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.02, 1.28, 0.78);
  const phoneBody = G.mesh(G.rbox(.64, 1.18, .055, .035), M.paint('#1b1822', { rough: .18, coat: 1, metal: .4 }), 0, 0, 0);
  const phoneRim = G.mesh(G.rbox(.67, 1.21, .042, .038), brassMat, 0, 0, -.005);
  // the screen: profile, Follow, then a chat where JOIN is typed and sent. Redrawn only when its state changes
  const phCv = document.createElement('canvas'); phCv.width = 720; phCv.height = 1340; const pc = phCv.getContext('2d');
  const phoneTex = new THREE.CanvasTexture(phCv); phoneTex.colorSpace = THREE.SRGBColorSpace; phoneTex.anisotropy = 8; let phKey = '';
  function setPhone(followed, typed, sent) {
    const key = [followed, typed, sent].join(); if (key === phKey) return; phKey = key; const c = pc, w = 720, h = 1340;
    const F = (s, wt = 700) => { c.font = `${wt} ${s}px MhFont, sans-serif`; };
    const ig = (x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#f9a13a'); g.addColorStop(.5, '#e0286d'); g.addColorStop(1, '#8a2fb8'); return g; };
    c.fillStyle = '#fffaf6'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillStyle = '#26101c'; F(45, 800); c.fillText('gulafsha_hennaacademy', w / 2, 76, w - 70); c.fillStyle = '#ecd9df'; c.fillRect(0, 128, w, 4);
    c.fillStyle = ig(200, 160, 520, 420); c.beginPath(); c.arc(w / 2, 288, 126, 0, TAU); c.fill(); c.fillStyle = '#fffaf6'; c.beginPath(); c.arc(w / 2, 288, 112, 0, TAU); c.fill(); c.fillStyle = '#8c123f'; c.beginPath(); c.arc(w / 2, 288, 102, 0, TAU); c.fill();
    c.save(); c.translate(w / 2, 288); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillStyle = i % 2 ? '#ffd257' : '#ffb0c8'; c.beginPath(); c.ellipse(0, -58, 13, 30, 0, 0, TAU); c.fill(); } c.fillStyle = '#ffd257'; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill(); c.restore();
    c.fillStyle = '#26101c'; F(43, 800); c.fillText('FREE Online Mehendi', w / 2, 466, w - 60); c.fillText('Competition', w / 2, 516);
    c.fillStyle = followed ? '#e9dfe3' : '#0a7cf0'; pill(c, 90, 566, w - 180, 104, 26); c.fill(); c.fillStyle = followed ? '#26101c' : '#ffffff'; F(52, 800); c.fillText(followed ? 'Following' : 'Follow', w / 2 - (followed ? 26 : 0), 620); if (followed) tick(c, w / 2 + 152, 618, 24, '#1c9a57');
    c.fillStyle = '#f3e4e8'; pill(c, 40, 716, 560, 196, 40); c.fill(); c.textAlign = 'left'; c.fillStyle = '#26101c'; F(37, 700); c.fillText('Last date: 11 January', 76, 768, 490); c.fillText('Competition: 12 January', 76, 816, 490); c.fillStyle = '#b3124f'; F(37, 800); c.fillText('Entry FREE  •  Seats limited', 76, 864, 490);
    if (sent) { c.fillStyle = ig(330, 950, 690, 1090); pill(c, 330, 948, 350, 140, 56); c.fill(); c.fillStyle = '#ffffff'; F(82, 900); c.textAlign = 'center'; c.fillText('JOIN', 505, 1022); }
    c.strokeStyle = '#d9c2ca'; c.lineWidth = 5; c.fillStyle = '#ffffff'; pill(c, 36, 1150, w - 72, 128, 64); c.fill(); c.stroke();
    c.textAlign = 'left'; const tx = sent ? 0 : typed; F(tx ? 62 : 46, tx ? 800 : 600); c.fillStyle = tx ? '#26101c' : '#a68b95'; c.fillText(tx ? 'JOIN'.slice(0, tx) : 'Comment ya DM...', 82, 1217);
    c.fillStyle = ig(560, 1160, 680, 1270); c.beginPath(); c.arc(w - 104, 1214, 50, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w - 124, 1190); c.lineTo(w - 76, 1214); c.lineTo(w - 124, 1238); c.closePath(); c.fill();
    phoneTex.needsUpdate = true;
  }
  setPhone(false, 0, false);
  const screenMat = new THREE.MeshStandardMaterial({
    map: phoneTex, roughness: .65, emissive: new THREE.Color('#ffffff'), emissiveMap: phoneTex, emissiveIntensity: .42,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.58, 1.08), screenMat);
  screen.position.z = .03;
  phoneGroup.add(phoneRim, phoneBody, screen);
  phoneGroup.visible = false;
  group.add(phoneGroup);

  // ── H. Additive HDR Impact & Celebration Sparks (Engine Kit!) ──
  const sparkFX = sparks(ctx, { n: 220, parent: group });
  sparkFX.mesh.material.color.setScalar(.22);   // glitter, not a white-out

  // World positions for camera focus targets
  const anchors = {
    easel:    () => new THREE.Vector3(THINGS.easel.p[0], 1.15, THINGS.easel.p[2]),
    banner:   () => new THREE.Vector3(-0.2, 2.55, -3.1),
    podium:   () => new THREE.Vector3(THINGS.podium.p[0], 1.18, THINGS.podium.p[2]),
    mixology: () => new THREE.Vector3(THINGS.mixology.p[0], 1.15, THINGS.mixology.p[2]),
    calendar: () => new THREE.Vector3(THINGS.calendar.p[0], 1.25, THINGS.calendar.p[2]),
    mystery:  () => new THREE.Vector3(THINGS.calendar.p[0], 1.15, THINGS.calendar.p[2] + .24),
    phone:    () => new THREE.Vector3(0.02, 1.28, 0.78),
  };

  const cashes = [cash1, cash2, cash3], P11 = cal11.position.clone(), P12 = cal12.position.clone(), PS = podSign.position.clone();
  function set(t, { empty = false } = {}) {
    gulCone.group.visible = !empty && t < CUT1; meeCone.group.visible = !empty && t < CUT1;

    // 1. The henna design draws itself behind the glowing tip
    setArt(empty ? 1 : drawU(t)); drawGlow.visible = !empty && t < 3.3;
    if (drawGlow.visible) { const [x, y] = drawTip(t); drawGlow.position.set(x, 1.12 + y, .165 - y * .13); drawGlow.scale.setScalar(.45 + .12 * Math.sin(t * 22)); }

    // 2. Trophies, cash and the prize board land on their words
    const P = (o, t0, idle = 0) => { const u = empty ? 1 : pop(t, t0); o.visible = u > .001; o.scale.setScalar(Math.max(.001, u) * (1 + idle * Math.sin(t * 3))); };
    P(trophy1, HIT.first, .012); P(trophy2, HIT.second, .012); P(trophy3, HIT.third, .012);
    trophy1.rotation.y = TAU * (1 - Math.min(1, pop(t, HIT.first, 0, 3))) + .15 * Math.sin(t * 1.4); trophy2.rotation.y = -TAU * (1 - Math.min(1, pop(t, HIT.second, 0, 3))); trophy3.rotation.y = TAU * (1 - Math.min(1, pop(t, HIT.third, 0, 3)));
    cashes.forEach((c, i) => P(c, HIT.cash + i * .09));
    podSign.position.y = PS.y + .02 * Math.sin(t * 2); podSign.scale.setScalar(1 + .10 * kick(t, HIT.cert, 5) + .10 * kick(t, HIT.free, 5));

    // 3. Mixology
    spoonGroup.rotation.y = t * 2.6; pasteDisc.rotation.y = t * 1.4; const mk = 1 + 1.2 * kick(t, HIT.mix, 1.6);
    for (const ob of mixOrbs) { const cyc = ((t * .75 + ob.ph) % 1.4) / 1.4, ang = t * 2.2 + ob.ph * 4; ob.m.position.set(Math.cos(ang) * ob.r * mk, 1.08 + cyc * .78, .05 + Math.sin(ang) * ob.r * mk); ob.m.scale.setScalar(Math.sin(cyc * PI) * .8 * mk); }
    mixSign.scale.setScalar(1 + .12 * kick(t, HIT.top5, 5) + .10 * kick(t, HIT.seat, 5));

    // 4. Date boards drop in, each one swells on its own date; the mystery box bursts out above them
    const drop = (o, p0, t0, tw) => { const u = empty ? 1 : pop(t, t0, 13, 7); o.visible = u > .001; o.position.set(p0.x, p0.y + 1.5 * (1 - u), p0.z + .10 * kick(t, tw, 2)); o.scale.setScalar(1 + .16 * kick(t, tw, 3)); };
    drop(cal11, P11, HIT.b11, HIT.jan11); drop(cal12, P12, HIT.b12, HIT.jan12);
    const mu = empty ? 1 : pop(t, HIT.theme, 12, 6); mysteryGroup.visible = mu > .001; mysteryGroup.scale.setScalar(Math.max(.001, mu)); mysteryGroup.position.y = 1.55 + .81 * Math.min(1.1, mu) + .04 * Math.sin(t * 3.4);
    mysteryGroup.rotation.y = TAU * (1 - Math.min(1, pop(t, HIT.theme, 0, 2.6))) + .16 * Math.sin(t * 2.2); mysGlow.rotation.y = t * 3.5; mysGlow.scale.setScalar(.7 + .12 * Math.sin(t * 7));

    // 5. The phone rises, Follow is tapped, JOIN is typed and sent
    phoneGroup.visible = !empty && t >= CUT3;
    if (phoneGroup.visible) {
      setPhone(t >= HIT.follow, Math.min(4, Math.max(0, Math.floor((t - HIT.type) / .22) + 1)), t >= HIT.join);
      const u = pop(t, HIT.phone - .1, 9, 6), k = kick(t, HIT.follow, 9) + kick(t, HIT.join, 7);
      phoneGroup.position.set(.02, .55 + .73 * u + .015 * Math.sin(t * 2.6), .78); phoneGroup.rotation.y = 2.2 * (1 - Math.min(1, u)) + .07 * Math.sin(t * 1.5); phoneGroup.scale.setScalar((.4 + .6 * u) * (1 + .06 * k));
    }
    easelGroup.visible = t < CUT3;

    // 6. Sparks on the hits
    const hits = [];
    if (!empty) for (const [t0, pos, k] of [[HIT.first, [-4.20, 1.45, -.15], 1], [HIT.second, [-4.98, 1.15, -.15], .85], [HIT.third, [-3.42, 1.05, -.15], .85], [HIT.mix, [-8.75, 1.25, -.70], 1], [HIT.theme, [5.05, 2.20, -.20], 1]]) if (t >= t0 && t < t0 + 1) hits.push({ t0, pos, dir: [0, 1, .3], k });
    sparkFX.set(t, hits);
  }

  return { group, gulCone, meeCone, anchors, set };
}
