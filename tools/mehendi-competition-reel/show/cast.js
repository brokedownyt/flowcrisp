// cast.js: 5 expressive Indian women artists in Coded Shorts Studio signature puppet style.
// Uses engine/cast/figure.js conventions + withRim for crisp readability against warm festive backdrops.
import { withRim } from '../../../engine/kit/actkit.js';

const TAU = Math.PI * 2;
const OUT = '#18141c';

const G_HOST  = { R: .26, TL: .56, BW: .165, th: .34, sh: .34, ua: .33, fa: .33, shW: .13, shDrop: .13, hipW: .07, handL: .13, handW: .09 };
const G_YOUNG = { R: .255, TL: .52, BW: .155, th: .31, sh: .31, ua: .32, fa: .32, shW: .125, shDrop: .125, hipW: .068, handL: .125, handW: .085 };
const G_CHEER = { R: .25, TL: .54, BW: .16, th: .32, sh: .32, ua: .32, fa: .32, shW: .125, shDrop: .13, hipW: .07, handL: .125, handW: .085 };

function nape(Hd, col, y = -.42, o = {}) {
  if (Hd.back < .02) return;
  const { top = 1.3, jag = .05, seed = 1.3 } = o;
  Hd.frame(c => {
    c.globalAlpha = Hd.back;
    c.beginPath(); c.moveTo(-1.2, top); c.lineTo(1.2, top);
    for (let i = 0; i <= 12; i++) {
      const x = 1.2 - 2.4 * i / 12;
      c.lineTo(x, y - jag * Math.abs(Math.sin(i * seed)));
    }
    c.lineTo(-1.2, top); c.closePath();
    c.fillStyle = col; c.fill();
    c.globalAlpha = 1;
  });
}

function drawIndianFace(c, bindiCol = '#d81b60', jhumkaCol = '#f2c14e') {
  // Rosy warm cheeks + curved lashes
  for (const sg of [-1, 1]) {
    c.beginPath();
    c.ellipse(sg * .46, -.27, .12, .075, 0, 0, TAU);
    c.fillStyle = 'rgba(238, 118, 138, .38)';
    c.fill();
    // Lashes
    for (const d of [0, .085]) {
      c.beginPath();
      c.moveTo(sg * (.44 + d * .45), .10 + d * .18);
      c.lineTo(sg * (.54 + d * .55), .18 + d * .10);
      c.lineWidth = .038;
      c.strokeStyle = OUT;
      c.stroke();
    }
    // Small gold jhumka earring bell
    c.beginPath();
    c.arc(sg * .82, -.26, .065, 0, TAU);
    c.fillStyle = jhumkaCol; c.fill();
    c.lineWidth = .026; c.strokeStyle = OUT; c.stroke();
  }
  // Delicate forehead bindi
  c.beginPath();
  c.arc(0, .38, .052, 0, TAU);
  c.fillStyle = bindiCol; c.fill();
  c.beginPath();
  c.arc(0, .38, .022, 0, TAU);
  c.fillStyle = '#fff1a8'; c.fill();
}

function drawKurta(B, { main, dark, gold = '#efb946', dupatta = '#f7c95c', dupDark = '#c98e26' }) {
  // Main flared Anarkali kurta body
  B.band(0, 1, main);
  // Subtle vertical pleated skirt folds at bottom
  for (let i = 0; i < 14; i++) B.vline((i / 14) * TAU + .15, 0, .44, .009, dark);
  // Rich gold zari hem border
  B.band(0, .09, gold);
  B.hline(.09, .010, dark);
  B.hline(.045, .007, dark);
  // Waistband zari trim
  B.band(.46, .51, gold);
  B.hline(.46, .008, dark);
  B.hline(.51, .008, dark);
  // Embroidered V-neck placket
  B.poly([[-.22, 1], [.22, 1], [0, .74]], gold, dark, .008);
  B.poly([[-.13, 1], [.13, 1], [0, .82]], '#fce7d2', dark, .006);
  // Diagonal festive dupatta drape across shoulder
  B.poly([[-.55, 1.0], [-.25, 1.0], [.62, .22], [.34, .22]], dupatta, dupDark, .009);
  // Gold dot motifs on kurta front
  for (const [ph, v] of [[-.32, .64], [.34, .68], [-.44, .26], [.40, .28], [0, .22]]) {
    B.spot(ph, v, cc => {
      cc.beginPath(); cc.arc(0, 0, .018, 0, TAU);
      cc.fillStyle = gold; cc.fill();
    });
  }
  // Back zari trim so turns look rich
  B.band(.86, .93, gold);
}

// 1. GULAFSHA (Lead Host & Henna Academy Founder) — Royal Magenta-Rose Kurta + Gold Zari + Flower Bun + Gold Maang-Tikka
const GULAFSHA_RAW = {
  name: 'gulafsha',
  base: '#c92368',
  hairCol: '#24181a',
  brow: '#24181a',
  browMin: 1,
  cuteEyes: 1,
  eyeS: 1.15,
  faceY: -.12,
  G: G_HOST,
  bodyW: 1.18,
  top: .72,
  flare: 1.38,
  // Festive golden floral hair-crown / maang-tikka + rose blossom on side
  hat: {
    e0: .68, h: .22, r0: .72, r1: .52, dome: .62, col: '#24181a', colD: '#140c0e', colL: '#422c30', tilt: .04, k: .18,
    deco(c, { C, mj, R }) {
      // Gold maang-tikka chain + pink/gold gajra flowers
      const [cx, cy] = C(.72);
      const cols = ['#ff7aa8', '#ffd152', '#fff4f8', '#ffd152', '#ff7aa8'];
      [-.55, -.28, 0, .28, .55].forEach((x, i) => {
        c.beginPath();
        c.arc(cx + mj[0] * R * x, cy + mj[1] * R * x, R * .12, 0, TAU);
        c.fillStyle = cols[i]; c.fill();
        c.lineWidth = R * .04; c.strokeStyle = OUT; c.stroke();
      });
      // Center gold pendant dot
      c.beginPath();
      c.arc(cx, cy - R * .12, R * .085, 0, TAU);
      c.fillStyle = '#ffd152'; c.fill();
      c.lineWidth = R * .035; c.strokeStyle = OUT; c.stroke();
    },
  },
  hair(Hd) {
    Hd.side(-1, -.58, .66, .22, '#24181a');
    Hd.side(1, -.58, .66, .22, '#24181a');
    nape(Hd, '#24181a', -.46);
  },
  face(c) { drawIndianFace(c, '#e61c66', '#ffd04d'); },
  costume(B) {
    drawKurta(B, { main: '#c92368', dark: '#881345', gold: '#f4c145', dupatta: '#f7c95c', dupDark: '#b87f1e' });
  },
  hand: ['#f3d6be'],
  glove: { col: '#f3d6be', cuff: '#f4c145', flare: .2 },
  boot: { col: '#8a2146', sole: '#3a0e1d', lace: null },
  EX: {
    calm:     { open: .82, browA: 1, smile: .55, mw: .18 },
    grin:     { open: 1.05, browA: 1, browY: .12, smile: 1.0, mopen: .48, teeth: 1, mw: .30 },
    proud:    { open: .88, browA: 1, browY: .14, smile: .85, mopen: .26, teeth: 1, mw: .26 },
    wink:     { open: .85, squint: .55, browA: 1, browY: .15, browAsym: .45, smile: .95, mopen: .32, teeth: 1, mw: .28 },
    surprise: { wide: 1, browA: 1, browY: .20, smile: .2, mopen: .52, mw: .16 },
    laugh:    { squint: 1, browA: 1, browY: .16, smile: 1.0, mopen: .62, teeth: 1, mw: .34 },
  },
};

// 2. MEERA (Enthusiastic Beginner Participant) — Peacock Teal Kurta + Mustard-Gold Dupatta + Twin Hair Buns
const MEERA_RAW = {
  name: 'meera',
  base: '#168a8e',
  hairCol: '#291c18',
  brow: '#291c18',
  browMin: 1,
  cuteEyes: 1,
  eyeS: 1.24,
  faceY: -.13,
  G: G_YOUNG,
  bodyW: 1.12,
  top: .74,
  flare: 1.32,
  hat: {
    e0: .72, h: .18, r0: .68, r1: .52, dome: .55, col: '#291c18', colD: '#160e0b', colL: '#4a322b', tilt: -.04, k: .16,
    deco(c, { C, mj, R }) {
      // Cute side ribbon bow + twin flower clips
      for (const sg of [-1, 1]) {
        const [cx, cy] = C(.72);
        c.beginPath();
        c.arc(cx + mj[0] * R * sg * .76, cy + mj[1] * R * sg * .76, R * .16, 0, TAU);
        c.fillStyle = '#f5b82e'; c.fill();
        c.lineWidth = R * .045; c.strokeStyle = OUT; c.stroke();
      }
    },
  },
  hair(Hd) {
    Hd.side(-1, -.52, .68, .20, '#291c18');
    Hd.side(1, -.52, .68, .20, '#291c18');
    nape(Hd, '#291c18', -.44);
  },
  face(c) { drawIndianFace(c, '#168a8e', '#f5b82e'); },
  costume(B) {
    drawKurta(B, { main: '#168a8e', dark: '#0e5d60', gold: '#f5c044', dupatta: '#f5b82e', dupDark: '#b87d14' });
  },
  hand: ['#f5dac2'],
  glove: { col: '#f5dac2', cuff: '#f5b82e', flare: .18 },
  boot: { col: '#0f5c5f', sole: '#082d2f', lace: null },
  EX: {
    calm:     { open: .90, browA: 1, smile: .50, mw: .18 },
    grin:     { open: 1.12, browA: 1, browY: .16, smile: 1.0, mopen: .55, teeth: 1, mw: .32 },
    surprise: { wide: 1.15, open: 1.25, browA: 1, browY: .26, browTilt: -.12, smile: .15, mopen: .72, mw: .20 },
    proud:    { open: .95, browA: 1, browY: .12, smile: .90, mopen: .34, teeth: 1, mw: .28 },
    laugh:    { squint: 1, browA: 1, browY: .18, smile: 1.0, mopen: .65, teeth: 1, mw: .35 },
  },
};

function makeCheerArtist(name, { main, dark, dupatta, dupDark, hairCol, flowerCol, scale = 1 }) {
  const G = { ...G_CHEER, th: G_CHEER.th * scale, sh: G_CHEER.sh * scale, TL: G_CHEER.TL * scale };
  return withRim({
    name,
    base: main,
    hairCol,
    brow: hairCol,
    browMin: 1,
    cuteEyes: 1,
    eyeS: 1.14,
    faceY: -.13,
    G,
    bodyW: 1.14,
    top: .74,
    flare: 1.30,
    hat: {
      e0: .70, h: .20, r0: .70, r1: .54, dome: .58, col: hairCol, colD: '#141010', colL: '#4a3832', tilt: .02, k: .16,
      deco(c, { C, mj, R }) {
        const [cx, cy] = C(.72);
        c.beginPath();
        c.arc(cx + mj[0] * R * .48, cy + mj[1] * R * .48, R * .15, 0, TAU);
        c.fillStyle = flowerCol; c.fill();
        c.lineWidth = R * .04; c.strokeStyle = OUT; c.stroke();
      },
    },
    hair(Hd) {
      Hd.side(-1, -.50, .64, .18, hairCol);
      Hd.side(1, -.50, .64, .18, hairCol);
      nape(Hd, hairCol, -.42);
    },
    face(c) { drawIndianFace(c, main, '#f4c145'); },
    costume(B) { drawKurta(B, { main, dark, gold: '#f4c145', dupatta, dupDark }); },
    hand: ['#f3d6be'],
    glove: { col: '#f3d6be', cuff: '#f4c145', flare: .18 },
    boot: { col: dark, sole: '#181012', lace: null },
    EX: {
      calm:     { open: .85, browA: 1, smile: .55, mw: .18 },
      grin:     { open: 1.05, browA: 1, browY: .14, smile: 1.0, mopen: .50, teeth: 1, mw: .30 },
      surprise: { wide: 1.1, browA: 1, browY: .22, smile: .2, mopen: .60, mw: .18 },
      laugh:    { squint: 1, browA: 1, browY: .18, smile: 1.0, mopen: .62, teeth: 1, mw: .32 },
    },
  });
}

export const COSTUMES = {
  gulafsha: withRim(GULAFSHA_RAW),
  meera:    withRim(MEERA_RAW),
  sana:     makeCheerArtist('sana',   { main: '#df7422', dark: '#984710', dupatta: '#f7c548', dupDark: '#b88218', hairCol: '#241818', flowerCol: '#fff3d6', scale: 1.02 }),
  ananya:   makeCheerArtist('ananya', { main: '#257d4e', dark: '#155030', dupatta: '#f58fb0', dupDark: '#b64a6c', hairCol: '#2e1d16', flowerCol: '#ffd152', scale: 0.97 }),
  zoya:     makeCheerArtist('zoya',   { main: '#7e4ba8', dark: '#4f2a6e', dupatta: '#f6c86e', dupDark: '#b6832c', hairCol: '#20161c', flowerCol: '#ff8cb5', scale: 1.00 }),
};
