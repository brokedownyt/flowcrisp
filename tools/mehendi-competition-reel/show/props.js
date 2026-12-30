// props.js: Handcrafted 3D Hero Props for mehendi-competition following craft/things.md.
// Includes: Hero Mehendi Cones, Bridal Henna Hand Display Easel, Grand Academy Banner,
// 3-Tier Prize Podium (Gold/Silver/Bronze Trophies + Cash + Certificates),
// Henna Mixology Alchemy Table, 11/12 Jan Calendar & Mystery Theme Scroll, and 3D Smartphone CTA.
import * as THREE from 'three';
import * as M from '../../../engine/kit/mat.js';
import * as ML from '../../../engine/materials/lib.js';
import { sparks } from '../../../engine/kit/impact_sparks.js';
import { THINGS, ss, clamp } from './plan.js';

const { G } = M;
const PI = Math.PI, TAU = PI * 2;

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
function makeHennaHandTexture() {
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
  c.font = 'bold 42px Georgia, serif';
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
  c.restore();

  // Bottom handle tag
  c.fillStyle = '#7e123e';
  c.font = 'bold 34px sans-serif';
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
      c.font = 'bold 68px sans-serif';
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
      c.font = 'bold 64px sans-serif';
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
  const artBoard = makeFramedBoard(.82, 1.06, makeHennaHandTexture(), { frameCol: '#7b3c1c', emissive: .24 });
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
      c.font = 'bold 62px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('HENNA ACADEMY BY GULAFSHA', w / 2, 145);
      c.fillStyle = '#ffffff';
      c.font = '900 94px sans-serif';
      c.fillText('FREE ONLINE MEHENDI', w / 2, 265);
      c.fillStyle = '#ffd562';
      c.font = 'bold 48px sans-serif';
      c.fillText('★  ART  •  CREATIVITY  •  TRADITION  ★', w / 2, 348);
    },
  });
  const grandBanner = makeFramedBoard(4.3, 1.28, bannerTex, { frameCol: '#692a14', emissive: .30 });
  grandBanner.position.set(-0.2, 3.36, -3.32);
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
      c.font = 'bold 58px Georgia, serif'; c.textAlign = 'center';
      c.fillText('CERTIFICATE', w / 2, 128);
      c.fillStyle = '#573216';
      c.font = 'bold 36px sans-serif';
      c.fillText('CASH PRIZE + PARTICIPATION', w / 2, 200);
      c.fillStyle = '#b91b5b';
      c.font = '900 66px sans-serif';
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
      c.font = 'bold 58px sans-serif'; c.textAlign = 'center';
      c.fillText('★  TOP 5 PARTICIPANTS  ★', w / 2, 130);
      c.fillStyle = '#ffffff';
      c.font = '900 92px sans-serif';
      c.fillText('FREE MIXOLOGY', w / 2, 258);
      c.fillStyle = '#a8f5c2';
      c.font = 'bold 54px sans-serif';
      c.fillText('PAID CLASS SEAT — FREE!', w / 2, 355);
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
      c.fillStyle = '#ffe594'; c.font = 'bold 48px sans-serif'; c.textAlign = 'center';
      c.fillText('LAST DATE', w / 2, 128);
      c.fillStyle = '#ffffff'; c.font = '900 185px sans-serif';
      c.fillText('11', w / 2, 345);
      c.fillStyle = '#ffd257'; c.font = '900 78px sans-serif';
      c.fillText('JANUARY', w / 2, 468);
      c.fillStyle = '#ffe5e5'; c.font = 'bold 34px sans-serif';
      c.fillText('FREE REGISTRATION', w / 2, 558);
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
      c.fillStyle = '#4a1406'; c.font = 'bold 46px sans-serif'; c.textAlign = 'center';
      c.fillText('COMPETITION', w / 2, 128);
      c.fillStyle = '#ffffff'; c.font = '900 185px sans-serif';
      c.fillText('12', w / 2, 345);
      c.fillStyle = '#4a1406'; c.font = '900 78px sans-serif';
      c.fillText('JANUARY', w / 2, 468);
      c.fillStyle = '#fff9df'; c.font = 'bold 34px sans-serif';
      c.fillText('ONLINE • INDIA ONLY', w / 2, 558);
    },
  });
  const cal12 = makeFramedBoard(.76, .96, cal12Tex, { frameCol: '#692a14', emissive: .28 });
  cal12.position.set(+.52, 1.44, -.12);
  cal12.rotation.y = -.12;
  calGroup.add(cal12);

  // Center Bouncing Glowing ? MYSTERY THEME ? Box / Scroll
  const mysteryGroup = new THREE.Group();
  mysteryGroup.position.set(0, 1.04, .24);
  const mysTex = makeSignTexture({
    w: 512, h: 512, bg1: '#591678', bg2: '#2d0842', border: '#ffd257',
    draw(c, w, h) {
      c.fillStyle = '#ffd257'; c.font = '900 220px Georgia, serif'; c.textAlign = 'center';
      c.fillText('?', w / 2, 285);
      c.fillStyle = '#ffffff'; c.font = 'bold 46px sans-serif';
      c.fillText('THEME ON', w / 2, 385);
      c.fillStyle = '#ff98c4'; c.font = 'bold 46px sans-serif';
      c.fillText('12 JAN!', w / 2, 445);
    },
  });
  const mysBox = makeFramedBoard(.54, .54, mysTex, { frameCol: '#d99a26', emissive: .36 });
  const mysGlow = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), M.lampGlow(1.2));
  mysGlow.position.set(0, .36, 0);
  mysteryGroup.add(mysBox, mysGlow);
  calGroup.add(mysteryGroup);
  group.add(calGroup);

  // ── G. Hero 3D Smartphone CTA Prop (Scene 6 Finale: @gulafsha_hennaacademy · DM "JOIN") ──
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(0.02, 1.28, 0.78);
  const phoneBody = G.mesh(G.rbox(.64, 1.18, .055, .035), M.paint('#1b1822', { rough: .18, coat: 1, metal: .4 }), 0, 0, 0);
  const phoneRim = G.mesh(G.rbox(.67, 1.21, .042, .038), brassMat, 0, 0, -.005);
  const phoneTex = makeSignTexture({
    w: 600, h: 1100, bg1: '#f3dce6', bg2: '#e7c6d6', border: '#a8124b',
    draw(c, w, h) {
      // Instagram-style header bar
      c.fillStyle = '#b31250';
      c.fillRect(34, 48, w - 68, 128);
      c.fillStyle = '#ffffff';
      c.font = 'bold 44px sans-serif'; c.textAlign = 'center';
      c.fillText('INSTAGRAM', w / 2, 102);
      c.fillStyle = '#ffe594';
      c.font = 'bold 36px sans-serif';
      c.fillText('LIMITED SEATS!', w / 2, 154);
      // High-contrast deep plum handle
      c.fillStyle = '#1f0410';
      c.font = '900 50px sans-serif';
      c.fillText('@gulafsha_', w / 2, 292);
      c.fillText('hennaacademy', w / 2, 354);
      // Follow pill
      c.fillStyle = '#0b686c';
      c.fillRect(96, 420, 408, 98);
      c.fillStyle = '#ffffff'; c.font = '900 50px sans-serif';
      c.fillText('✓  FOLLOW', w / 2, 486);
      // Big bright DM "JOIN" button!
      c.fillStyle = '#b80c4c';
      c.fillRect(64, 585, 472, 182);
      c.strokeStyle = '#ffd04d'; c.lineWidth = 10;
      c.strokeRect(64, 585, 472, 182);
      c.fillStyle = '#ffffff'; c.font = '900 76px sans-serif';
      c.fillText('DM "JOIN"', w / 2, 698);
      // Dates reminder
      c.fillStyle = '#2d0518'; c.font = '900 44px sans-serif';
      c.fillText('LAST DATE: 11 JAN', w / 2, 875);
      c.fillStyle = '#6e3000'; c.font = '900 44px sans-serif';
      c.fillText('COMPETITION: 12 JAN', w / 2, 938);
      c.fillStyle = '#084726'; c.font = '900 44px sans-serif';
      c.fillText('100% FREE ENTRY!', w / 2, 1008);
    },
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: phoneTex, roughness: .65, emissive: new THREE.Color('#ffffff'), emissiveMap: phoneTex, emissiveIntensity: .16,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.58, 1.08), screenMat);
  screen.position.z = .03;
  phoneGroup.add(phoneRim, phoneBody, screen);
  phoneGroup.visible = false;
  group.add(phoneGroup);

  // ── H. Additive HDR Impact & Celebration Sparks (Engine Kit!) ──
  const sparkFX = sparks(ctx, { n: 220, parent: group });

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

  function set(t, { empty = false } = {}) {
    gulCone.group.visible = !empty && t < 15.60;
    meeCone.group.visible = !empty && t < 15.60;

    // 1. Opening Easel golden draw glow tracing mandala
    drawGlow.visible = !empty && t < 8.5;
    if (drawGlow.visible) {
      const a = t * 2.4;
      drawGlow.position.set(Math.cos(a) * .16, 1.10 + Math.sin(a * 1.5) * .14, .14);
    }

    // 2. Prize Podium 1st/2nd/3rd Trophy Spring Pops!
    const pop1 = ss(16.6, 17.2, t), pop2 = ss(17.5, 18.1, t), pop3 = ss(18.3, 18.9, t);
    const bounce = (u, ts) => u <= 0 ? .01 : u < 1 ? u * (1 + .22 * Math.sin(u * PI)) : 1 + .035 * Math.sin((t - ts) * 3.2);
    trophy1.scale.setScalar(empty ? 1 : bounce(pop1, 17.2));
    trophy2.scale.setScalar(empty ? 1 : bounce(pop2, 18.1));
    trophy3.scale.setScalar(empty ? 1 : bounce(pop3, 18.9));
    trophy1.rotation.y = .15 * Math.sin(t * 1.4);

    // 3. Mixology swirling spoon & rising emerald magic orbs
    spoonGroup.rotation.y = t * 2.6;
    pasteDisc.rotation.y = t * 1.4;
    for (const ob of mixOrbs) {
      const cyc = ((t * .75 + ob.ph) % 1.4) / 1.4;
      const ang = t * 2.2 + ob.ph * 4;
      ob.m.position.set(Math.cos(ang) * ob.r, 1.08 + cyc * .78, .05 + Math.sin(ang) * ob.r);
      ob.m.scale.setScalar(Math.sin(cyc * PI) * (t >= 23.0 && t < 30.0 ? 1.3 : .6));
    }

    // 4. Calendar & Mystery Box energetic reveal!
    const mysPop = ss(35.3, 36.1, t);
    const mysHover = .06 * Math.sin(t * 3.8);
    mysteryGroup.position.y = 1.04 + mysHover + mysPop * .18;
    mysteryGroup.rotation.y = Math.sin(t * 2.2) * .18 + mysPop * TAU;
    mysGlow.rotation.y = t * 3.5;
    mysGlow.scale.setScalar(.8 + .4 * mysPop + .15 * Math.sin(t * 7));

    // 5. Finale 3D Smartphone rise & pulse on DM "JOIN" tap!
    phoneGroup.visible = !empty && t >= 41.15;
    if (phoneGroup.visible) {
      const pIn = ss(41.2, 42.1, t);
      const tap = Math.exp(-Math.pow((t - 44.85) / .22, 2));
      phoneGroup.position.set(0.02, .46 + pIn * .82 + .03 * Math.sin(t * 2.6), 0.78);
      phoneGroup.rotation.y = .09 * Math.sin(t * 1.5);
      phoneGroup.scale.setScalar((.35 + .65 * pIn) * (1 + .09 * tap));
    }
    // Hide opening easel during finale so phone is 100% unobstructed hero!
    easelGroup.visible = t < 41.15;

    // 6. Frame-pinned Additive HDR Sparkle Bursts synced to SFX & key words!
    const hits = [];
    if (!empty) {
      hits.push({ t0: 0.45,  pos: [0.50, 1.15, 0.68], dir: [0, 1, .3], k: .85 });
      hits.push({ t0: 1.85,  pos: [0.54, 1.18, 0.68], dir: [0, 1, .3], k: .75 });
      hits.push({ t0: 16.75, pos: [-4.20, 1.45, -0.35], dir: [0, 1, 0], k: 1.0 });
      hits.push({ t0: 17.65, pos: [-4.98, 1.15, -0.35], dir: [0, 1, 0], k: .85 });
      hits.push({ t0: 18.45, pos: [-3.42, 1.05, -0.35], dir: [0, 1, 0], k: .85 });
      hits.push({ t0: 23.60, pos: [-8.75, 1.25, -0.80], dir: [0, 1, 0], k: .90 });
      hits.push({ t0: 35.55, pos: [5.05, 1.35, -0.30],  dir: [0, 1, 0], k: 1.0 });
      hits.push({ t0: 44.85, pos: [0.02, 1.22, 0.88],   dir: [0, 1, .4], k: 1.1 });
      hits.push({ t0: 47.90, pos: [0.00, 1.45, 0.35],   dir: [0, 1, .2], k: .95 });
    }
    sparkFX.set(t, hits);
  }

  return { group, gulCone, meeCone, anchors, set };
}
