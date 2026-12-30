// quick still pictures on the CPU: STUDIO_DIR=… node snap.mjs mehendi-competition --at 1,2,3 --out dir
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { tool, openStage, pageErrors } = await import(pathToFileURL(path.join(process.env.STUDIO_DIR, 'tools/studio/lib.mjs')).href);
await tool('snap', 'usage', async ({ a, F, R, T }) => {
  const p = await openStage(T, F, { ...a, q: 's=.45&sm=1024&pcss=0', captions: false }); fs.mkdirSync(a.out, { recursive: true });
  for (const t of String(a.at).split(',').map(Number)) { const s = Date.now(); const d = await p.eval(t => { CS.render(t, { sharp: true }); return CS.grab(540, 960).toDataURL('image/jpeg', .9); }, t); fs.writeFileSync(path.join(a.out, `f${t.toFixed(2).padStart(5, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); console.log(t, Date.now() - s, 'ms'); }
  await pageErrors(p, R);
});
