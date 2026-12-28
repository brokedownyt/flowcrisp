#!/usr/bin/env node
/**
 * FlowCrisp Ad Studio v4.0 — 30fps Raycast × Linear × AiSensy Studio Renderer
 * Pure CSS 3D + SVG directional motion blur (zero heavy WebGL lag = 3-4x faster!)
 */
import http from "http";
import fs from "fs";
import path from "path";
import { spawn, execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { chromium } = require("../studio3d/node_modules/playwright-core");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FPS = 30;

function parseArgs() {
  const args = process.argv.slice(2);
  const campaign = path.resolve(args[0]);
  let aspect = "16:9";
  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--aspect" && args[i + 1]) aspect = args[i + 1];
  }
  return { campaign, aspect };
}

function startServer(rootDir) {
  const mime = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".json": "application/json" };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const clean = decodeURIComponent((req.url || "/").split("?")[0]);
      const fp = path.join(rootDir, clean === "/" ? "stage_v4.html" : clean);
      if (!fp.startsWith(rootDir) || !fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "Content-Type": mime[path.extname(fp)] || "application/octet-stream" });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, url: `http://127.0.0.1:${server.address().port}/stage_v4.html` }));
  });
}

async function main() {
  const { campaign, aspect } = parseArgs();
  const cfg = JSON.parse(fs.readFileSync(campaign, "utf8"));
  const width = aspect === "9:16" ? 1080 : 1920;
  const height = aspect === "9:16" ? 1920 : 1080;
  const suffix = aspect === "9:16" ? "9x16" : "16x9";

  const adDir = path.resolve(__dirname, "..");
  const cacheDir = path.join(adDir, "cache", cfg.slug);
  const outDir = path.join(adDir, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const outMp4 = path.join(outDir, `${cfg.slug}-${suffix}.mp4`);

  const timelinePath = path.join(cacheDir, "timeline.json");
  if (!fs.existsSync(timelinePath)) {
    execFileSync("python3", [path.join(__dirname, "audio_v4.py"), campaign, cacheDir], { stdio: "inherit" });
  }
  const meta = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const totalDur = meta.total_dur;
  const totalFrames = Math.ceil(totalDur * FPS);

  console.log(`=== FlowCrisp Studio v4.0 | ${cfg.slug}-${suffix} (${width}x${height} @ ${FPS}fps, ${totalDur.toFixed(2)}s / ${totalFrames} frames) ===`);

  const { server, url } = await startServer(__dirname);
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", `--window-size=${width},${height}`],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const cdp = await page.context().newCDPSession(page);
  page.on("pageerror", (e) => console.error("PAGE ERR:", e));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(({ timeline }) => window.__initStage({ timeline }), { timeline: meta.timeline });

  const ff = spawn("ffmpeg", [
    "-y",
    "-f", "image2pipe", "-vcodec", "mjpeg", "-r", String(FPS), "-i", "-",
    "-i", meta.master_audio,
    "-t", totalDur.toFixed(3),
    "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
    outMp4,
  ], { stdio: ["pipe", "ignore", "pipe"] });
  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });
  ff.stdin.on("error", () => {});

  const t0 = Date.now();
  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    await page.evaluate((ts) => window.__renderFrame(ts), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
    const buf = Buffer.from(data, "base64");
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if ((f + 1) % 180 === 0 || f === totalFrames - 1) {
      console.log(`  Rendered ${f + 1}/${totalFrames} frames (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(ffErr.slice(-400))))));
  await browser.close();
  server.close();
  console.log(`✅ Studio v4.0 Master Ready: ${outMp4} (${Math.round(fs.statSync(outMp4).size / 1024)} KB)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
