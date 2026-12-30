import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const STUDIO = path.resolve(process.env.STUDIO_DIR || path.dirname(new URL(import.meta.url).pathname));
const { tool, openStage, pageErrors } = await import(pathToFileURL(path.join(STUDIO, 'tools/studio/lib.mjs')).href);

await tool('colab', 'usage: node render_colab.mjs <film> [--from s] [--to s] [--out file.mp4]', async ({ a, F, R, T }) => {
  const t0 = parseFloat(a.from ?? process.env.RENDER_FROM ?? 0);
  const t1 = parseFloat(a.to ?? process.env.RENDER_TO ?? 50.333333);
  const w = parseInt(process.env.RENDER_W || '1080', 10);
  const h = parseInt(process.env.RENDER_H || '1920', 10);
  const fps = parseInt(process.env.RENDER_FPS || '30', 10);
  const rate = parseInt(process.env.RENDER_RATE || '16000000', 10);
  const q = process.env.RENDER_Q || 's=1&sm=4096';
  const sharp = process.env.RENDER_SHARP !== '0';
  const out = a.out || process.env.OUT_MP4 || '/content/raw_video.mp4';
  const N = Math.round((t1 - t0) * fps);

  const p = await openStage(T, F, { ...a, q, captions: process.env.RENDER_CAPTIONS === '1' });
  const gpu = T.browser?.gpu || {};
  console.log(`\n=== GPU CHECK ===`);
  console.log(`Renderer : ${gpu.name || 'unknown'}`);
  console.log(`Kind     : ${gpu.kind || 'unknown'} | Software: ${!!gpu.soft} | Way: ${gpu.way || 'default'}`);
  console.log(`Settings : ${w}x${h} @ ${fps}fps | ${N} frames (${t0.toFixed(2)}s -> ${t1.toFixed(2)}s) | q="${q}" | sharp=${sharp}`);
  console.log(`=================\n`);

  if (gpu.soft && process.env.ALLOW_CPU !== '1') {
    console.error('WARNING: Chrome is running on CPU SwiftShader instead of NVIDIA GPU!');
    console.error('In Google Colab: go to Runtime -> Change runtime type -> T4 GPU, then re-run from Cell 1.');
    console.error('Or set ALLOW_CPU=1 if you intentionally want a slow CPU test.');
    process.exit(2);
  }

  await new Promise(r => setTimeout(r, 400));
  const s0 = Date.now();
  await p.eval(o => __T.videoStart(o), { w, h, rate, fps, t0, t1, sharp, sounds: [] });

  const batch = gpu.soft ? 4 : 10;
  for (let i = 0; i < N; i += batch) {
    const e = Math.min(N, i + batch);
    await p.eval((x, y) => __T.videoFrames(x, y), i, e);
    if (e % 30 === 0 || e === N || i === 0) {
      const elapsed = (Date.now() - s0) / 1000;
      const ms = (Date.now() - s0) / Math.max(1, e);
      const eta = Math.ceil((N - e) * ms / 1000);
      const pct = ((e / N) * 100).toFixed(1);
      console.log(`[${pct}%] Frame ${e}/${N} | ${ms.toFixed(0)} ms/f | elapsed ${elapsed.toFixed(1)}s | ETA ${eta}s`);
    }
  }

  p.limit = p.long;
  console.log('Finalizing H.264 MP4 stream...');
  const size = await p.eval(() => __T.videoEnd());
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const fd = fs.openSync(out, 'w');
  try {
    for (let i = 0; i < size; i += 3e6) {
      fs.writeSync(fd, Buffer.from(await p.raw(`__T.bytes64(${i},3000000)`), 'base64'));
    }
  } finally {
    fs.closeSync(fd);
  }
  const totalSec = ((Date.now() - s0) / 1000).toFixed(1);
  console.log(`\nDONE: ${out} (${N} frames, ${(size / 1e6).toFixed(2)} MB, ${totalSec}s, ${((Date.now() - s0) / N).toFixed(0)} ms/f)`);
  await pageErrors(p, R);
});
