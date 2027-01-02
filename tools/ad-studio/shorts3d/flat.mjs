// Draws the flat pieces of a film (labels, tag, draft screen, platform tiles) as PNG with the FlowCrisp fonts.
// Usage: node flat.mjs <work dir>   (needs <work>/pub/tex and the fonts in <work>/node_modules)
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const work = path.resolve(process.argv[2]); const { chromium } = createRequire(work + "/")("playwright");
const f = (p) => "data:font/woff2;base64," + fs.readFileSync(`${work}/node_modules/@fontsource-variable/${p}`).toString("base64");
const img = (p) => "data:image/jpeg;base64," + fs.readFileSync(`${work}/pub/${p}`).toString("base64");
const css = `@font-face{font-family:B;src:url(${f("bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")});font-weight:200 800}@font-face{font-family:F;src:url(${f("figtree/files/figtree-latin-wght-normal.woff2")});font-weight:300 900}*{margin:0;box-sizing:border-box}body{background:transparent;font-family:F}`;
const b = await chromium.launch(), pg = await b.newPage({ deviceScaleFactor: 1 });
const draw = async (name, w, h, html, dsf = 1) => {
  await pg.setViewportSize({ width: w, height: h }); await pg.setContent(`<style>${css}</style><div style="width:${w}px;height:${h}px;position:relative;overflow:hidden">${html}</div>`); await pg.evaluate(() => document.fonts.ready);
  await pg.screenshot({ path: `${work}/pub/tex/${name}.png`, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
};
const CH = { dragon: "Dragon Hour", skate: "Skate Diary", rails: "Iron Rails", ronin: "Ronin Tales", snow: "Snow Beasts", city: "Sky Over City" };
for (const [k, n] of Object.entries(CH)) await draw("ui-" + k, 540, 1172, `<div style="position:absolute;inset:auto 0 0 0;height:420px;background:linear-gradient(transparent,rgba(0,0,0,.72))"></div>
 <div style="position:absolute;left:34px;bottom:74px;display:flex;align-items:center;gap:18px"><img src="${img(`tex/av-${k}.jpg`)}" style="width:84px;height:84px;border-radius:50%;border:4px solid #fff"><b style="color:#fff;font:700 47px F;letter-spacing:-.5px">${n}</b></div>
 <div style="position:absolute;left:34px;right:34px;bottom:38px;height:7px;border-radius:9px;background:rgba(255,255,255,.35)"></div>`);
const T = { en: ["IRON RAILS", "days", "no new post", "Video finished", "Post"], hi: ["IRON RAILS", "din", "se koi post nahi", "Video finished", "Post"] };
for (const [l, t] of Object.entries(T)) {
  for (let n = 1; n <= 11; n++) await draw(`tag-${l}-${n}`, 760, 420, `<div style="position:absolute;inset:8px;background:linear-gradient(160deg,#efdcb2,#dcc08a);clip-path:polygon(0 50%,13% 0,100% 0,100% 100%,13% 100%)"></div>
   <div style="position:absolute;left:62px;top:184px;width:52px;height:52px;border-radius:50%;background:#4a3a1c;box-shadow:0 0 0 13px #b08a48"></div>
   <div style="position:absolute;left:150px;right:24px;top:52px;text-align:center"><div style="font:800 50px F;letter-spacing:5px;color:#5b4520">${t[0]}</div><div style="font:800 150px/1 B;letter-spacing:-6px;margin-top:4px;white-space:nowrap;color:#8f1d12">${n} ${n > 1 ? t[1] : t[1].replace("days", "day")}</div><div style="font:800 54px F;letter-spacing:-.5px;color:#5b4520;margin-top:12px">${t[2]}</div></div>`);
  await draw("draft-" + l, 1080, 2344, `<div style="position:absolute;inset:0;background:#100e0b"></div>
   <div style="position:absolute;left:340px;top:560px;width:400px;height:711px;border-radius:36px;overflow:hidden"><img src="${img("seq/rails/045.jpg")}" style="width:100%;height:100%;object-fit:cover"></div>
   <div style="position:absolute;left:150px;right:150px;top:1326px;height:22px;border-radius:20px;background:#2fbf7f"></div>
   <div style="position:absolute;left:150px;right:150px;top:1370px;display:flex;justify-content:space-between;color:#cfc7b6;font:700 56px F"><span>${t[3]}</span><b style="color:#5fe0a4">100%</b></div>
   <div style="position:absolute;left:90px;right:90px;top:1500px;height:250px;border-radius:70px;background:#f6f1e6;color:#17140f;display:flex;align-items:center;justify-content:center;font:800 130px B;letter-spacing:-3px">${t[4]}</div>`);
}
await draw("yt", 400, 400, `<div style="position:absolute;inset:10px;border-radius:96px;background:#fff"></div><div style="position:absolute;left:66px;top:106px;width:268px;height:188px;border-radius:54px;background:#f00"></div><div style="position:absolute;left:170px;top:154px;border-left:78px solid #fff;border-top:46px solid transparent;border-bottom:46px solid transparent"></div>`);
await draw("ig", 400, 400, `<div style="position:absolute;inset:10px;border-radius:96px;background:radial-gradient(circle at 28% 105%,#ffd76b 0 12%,#ff8a3c 30%,#f0347a 55%,#b32fc2 78%,#5b51e8 105%)"></div><div style="position:absolute;inset:92px;border:25px solid #fff;border-radius:70px"></div><div style="position:absolute;left:147px;top:147px;width:106px;height:106px;border:25px solid #fff;border-radius:50%"></div><div style="position:absolute;left:254px;top:120px;width:28px;height:28px;border-radius:50%;background:#fff"></div>`);
await draw("fb", 400, 400, `<div style="position:absolute;inset:10px;border-radius:96px;background:#0866ff"></div><svg viewBox="0 0 24 24" style="position:absolute;left:78px;top:70px;width:322px;height:322px" fill="#fff"><path d="M9.2 20.5v-8H6.6V9.4h2.6V7.1c0-2.700 1.600-4.100 4-4.100 1.100 0 2.100.100 2.400.100v2.800h-1.700c-1.300 0-1.500.600-1.500 1.500v2h3.100l-.400 3.100h-2.700v8z"/></svg>`);
await draw("ok", 620, 190, `<div style="position:absolute;inset:8px;border-radius:99px;background:#e2f6ec;border:5px solid #12a87b"></div><svg viewBox="0 0 24 24" style="position:absolute;left:44px;top:45px;width:100px;height:100px" fill="none" stroke="#08805d" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12.300 2.800 2.800L16 9.600"/></svg><div style="position:absolute;left:166px;top:38px;font:800 86px F;letter-spacing:-2px;color:#045039;white-space:nowrap">On track</div>`);
let web = ""; for (let i = 0; i < 8; i++) { const a = (i / 7) * Math.PI / 2; web += `<path d="M0 0L${(600 * Math.cos(a)).toFixed(0)} ${(600 * Math.sin(a)).toFixed(0)}"/>`; }
for (const r of [110, 200, 300, 410, 520]) { let d = ""; for (let i = 0; i < 8; i++) { const a = (i / 7) * Math.PI / 2, x = r * Math.cos(a), y = r * Math.sin(a), m = a - Math.PI / 28; d += i ? `Q${(r * .86 * Math.cos(m - .02)).toFixed(0)} ${(r * .86 * Math.sin(m - .02)).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}` : `M${x.toFixed(0)} ${y.toFixed(0)}`; } web += `<path d="${d}"/>`; }
await draw("web", 620, 620, `<svg viewBox="0 0 620 620" style="position:absolute;inset:0" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="2.600">${web}</svg>`);
await b.close();
