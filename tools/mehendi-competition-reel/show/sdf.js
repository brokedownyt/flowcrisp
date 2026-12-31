// sdf.js: sculpt with distance functions, then turn the shape into a smooth mesh (naive surface nets). Pure geometry, no state.
import * as THREE from 'three';
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
// round cone between a and b with radii ra, rb; dip = the limb is a little thinner in its middle
export const cap = (p, a, b, ra, rb, dip = 0) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2], h = Math.max(0, Math.min(1, (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (ra + (rb - ra) * h - dip * 4 * h * (1 - h)); };
export const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1; };

// f([x, y, z]) → distance (m); min, max = corners of the box; h = size of a cell
export function sculpt(f, min, max, h, uvOf) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z), B = 4, p = [0, 0, 0];
  for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) {   // far from the surface a whole block gets one value
    p[0] = min[0] + (x + 1.5) * h; p[1] = min[1] + (y + 1.5) * h; p[2] = min[2] + (z + 1.5) * h; const d = f(p), far = Math.abs(d) > h * 5.2;
    for (let c = z; c < Math.min(nz, z + B); c++) for (let b = y; b < Math.min(ny, y + B); b++) for (let a = x; a < Math.min(nx, x + B); a++) { if (far) { D[id(a, b, c)] = d; continue; } p[0] = min[0] + a * h; p[1] = min[1] + b * h; p[2] = min[2] + c * h; D[id(a, b, c)] = f(p); } }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], E = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], v = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let m = 0; for (let k = 0; k < 8; k++) { v[k] = D[id(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (v[k] < 0) m |= 1 << k; } if (!m || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, q = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const u = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * u; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * u; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * u; q++; }
    V[id(x, y, z)] = P.length / 3; P.push(min[0] + (x + sx / q) * h, min[1] + (y + sy / q) * h, min[2] + (z + sz / q) * h); }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const s = D[id(x, y, z)] < 0;
    if (s !== D[id(x + 1, y, z)] < 0) quad(V[id(x, y - 1, z - 1)], V[id(x, y, z - 1)], V[id(x, y, z)], V[id(x, y - 1, z)], !s);
    if (s !== D[id(x, y + 1, z)] < 0) quad(V[id(x - 1, y, z - 1)], V[id(x - 1, y, z)], V[id(x, y, z)], V[id(x, y, z - 1)], !s);
    if (s !== D[id(x, y, z + 1)] < 0) quad(V[id(x - 1, y - 1, z)], V[id(x, y - 1, z)], V[id(x, y, z)], V[id(x - 1, y, z)], !s); }
  const pos = new Float32Array(P), nor = new Float32Array(P.length), uv = new Float32Array(P.length / 3 * 2), e = h * .6, a = [0, 0, 0];
  for (let i = 0; i < pos.length; i += 3) { a[0] = pos[i]; a[1] = pos[i + 1]; a[2] = pos[i + 2]; const g = [0, 1, 2].map(k => { const s = a[k]; a[k] = s + e; const q = f(a); a[k] = s - e; const r = f(a); a[k] = s; return q - r; }), l = Math.hypot(...g) || 1; nor[i] = g[0] / l; nor[i + 1] = g[1] / l; nor[i + 2] = g[2] / l;
    if (uvOf) { const w = uvOf(a, [nor[i], nor[i + 1], nor[i + 2]]); uv[i / 3 * 2] = w[0]; uv[i / 3 * 2 + 1] = w[1]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I); return g;
}
