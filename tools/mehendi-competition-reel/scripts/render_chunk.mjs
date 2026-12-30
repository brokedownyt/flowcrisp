import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STUDIO = '/home/antigravity/coded-shorts-workspace/studio/CODED-SHORTS-STUDIO-0.6.1';
const { tool, openStage, pageErrors } = await import(pathToFileURL(path.join(STUDIO, 'tools/studio/lib.mjs')).href);

await tool('chunk', 'usage: node render_chunk.mjs <film> --from s --to s --out file.mp4', async ({ a, F, R, T }) => {
  const t0 = parseFloat(a.from ?? 0), t1 = parseFloat(a.to ?? 1);
  const w = parseInt(process.env.RENDER_W || '1080', 10);
  const h = parseInt(process.env.RENDER_H || '1920', 10);
  const glW = parseInt(process.env.RENDER_GL_W || '540', 10);
  const glH = parseInt(process.env.RENDER_GL_H || '960', 10);
  const fps = parseInt(process.env.RENDER_FPS || '24', 10);
  const q = process.env.RENDER_Q || 's=.4&sm=1024&pcss=0';
  const out = a.out || '/tmp/chunk.mp4';
  const N = Math.round((t1 - t0) * fps);

  const p = await openStage(T, F, { ...a, q, captions: true });
  await new Promise(r => setTimeout(r, 300));

  // Optimize WebGL canvas size & shadow updates without touching Studio core
  await p.eval((gw, gh) => {
    const ren = CS.ctx.renderer;
    ren.setSize(gw, gh, false);
    ren.shadowMap.autoUpdate = false;
    ren.shadowMap.needsUpdate = true;
    CS.ctx.S = 0.55;
    CS.ctx.scene.traverse(o => {
      if (o.isMesh && o.geometry) {
        const cnt = ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count || 0) / 3) * (o.isInstancedMesh ? o.count : 1);
        if (cnt > 4000) o.castShadow = false;
      }
    });
  }, glW, glH);

  const s0 = Date.now();
  await p.eval(o => __T.videoStart(o), { w, h, rate: 14e6, fps, t0, t1, sharp: true, sounds: [] });

  const CUTS = [15.60, 29.55, 41.15];
  for (let i = 0; i < N; i += 6) {
    const e = Math.min(N, i + 6);
    await p.eval((x, y, cuts) => {
      const { out, c, g, vs, o } = __T.v;
      const ren = CS.ctx.renderer;
      return (async () => {
        for (let k = x; k < y; k++) {
          const curT = Math.min(o.t0 + k / o.fps, o.t1 - 1e-3);
          const prevT = Math.max(o.t0, curT - 1 / o.fps);
          const crossedCut = cuts.some(ct => prevT < ct && curT >= ct);
          ren.shadowMap.needsUpdate = (k === 0 || k % 3 === 0 || crossedCut);
          CS.render(curT, { sharp: true });
          g.drawImage(CS.grab(o.w, o.h), 0, 0);
          await vs.add(k / o.fps, 1 / o.fps);
        }
        return y;
      })();
    }, i, e, CUTS);
    if (e % 24 === 0 || e === N) {
      const ms = (Date.now() - s0) / Math.max(1, e);
      const left = Math.ceil((N - e) * ms / 1000);
      console.error(`[${path.basename(out)}] ${e}/${N} (${ms.toFixed(0)} ms/f, elapsed ${((Date.now() - s0) / 1000).toFixed(0)}s, eta ${left}s)`);
    }
  }

  p.limit = p.long;
  const size = await p.eval(() => __T.videoEnd());
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const fd = fs.openSync(out, 'w');
  try {
    for (let i = 0; i < size; i += 3e6) fs.writeSync(fd, Buffer.from(await p.raw(`__T.bytes64(${i},3000000)`), 'base64'));
  } finally { fs.closeSync(fd); }
  console.error(`DONE ${out}: ${N} frames, ${(size / 1e6).toFixed(2)} MB, ${((Date.now() - s0) / 1000).toFixed(1)}s (${((Date.now() - s0) / N).toFixed(0)} ms/f)`);
  await pageErrors(p, R);
});
