#!/usr/bin/env node
/**
 * FlowCrisp Ad Studio v2.0 — Three.js + Working Demo 3D Renderer
 * Usage:
 *   node render_3d.mjs ../campaigns/flowcrisp-3d-launch.json --aspect 16:9
 *   node render_3d.mjs ../campaigns/flowcrisp-3d-launch.json --aspect 9:16
 */
import http from "http";
import fs from "fs";
import path from "path";
import { spawn, execFileSync } from "child_process";
import { fileURLToPath } from "url";
import { chromium } from "playwright-core";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FPS = 24;

function parseArgs() {
  const args = process.argv.slice(2);
  const campaign = path.resolve(args[0]);
  let aspect = "16:9";
  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--aspect" && args[i + 1]) aspect = args[i + 1];
  }
  return { campaign, aspect };
}

function startStaticServer(rootDir) {
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
  };
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const filePath = path.join(rootDir, cleanPath === "/" ? "stage.html" : cleanPath);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/stage.html` });
    });
  });
}

async function main() {
  const { campaign, aspect } = parseArgs();
  const cfg = JSON.parse(fs.readFileSync(campaign, "utf8"));
  const width = aspect === "9:16" ? 1080 : 1920;
  const height = aspect === "9:16" ? 1920 : 1080;
  const suffix = aspect === "9:16" ? "9x16" : "16x9";

  const adStudioDir = path.resolve(__dirname, "..");
  const cacheDir = path.join(adStudioDir, "cache", `${cfg.slug}_3d`);
  const outDir = path.join(adStudioDir, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const outMp4 = path.join(outDir, `${cfg.slug}-${suffix}.mp4`);

  console.log(`=== FlowCrisp Ad Studio v2.0 (Three.js 3D Engine) | ${cfg.slug}-${suffix} (${width}x${height} @ ${FPS}fps) ===`);

  // 1. Build / reuse mastered VO + BGM + SFX audio
  const timelinePath = path.join(cacheDir, "timeline.json");
  if (!fs.existsSync(timelinePath)) {
    execFileSync("python3", [path.join(__dirname, "audio_mix.py"), campaign, cacheDir], {
      stdio: "inherit",
    });
  } else {
    console.log("  Using cached mastered VO + BGM + SFX audio.");
  }
  const meta = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const totalDur = meta.total_dur;
  const totalFrames = Math.ceil(totalDur * FPS);

  // 2. Start local server & headless Chrome with WebGL
  const { server, url } = await startStaticServer(__dirname);
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      `--window-size=${width},${height}`,
    ],
  });

  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const cdp = await page.context().newCDPSession(page);
  page.on("pageerror", (err) => console.error("PAGE ERROR:", err));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(
    ({ width, height, timeline }) => window.__initStage({ width, height, timeline }),
    { width, height, timeline: meta.timeline }
  );

  // 3. Pipe frames directly into FFmpeg + mux mastered audio
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-r", String(FPS),
      "-i", "-",
      "-i", meta.master_audio,
      "-t", String(totalDur.toFixed(3)),
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "17",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "192k",
      "-movflags", "+faststart",
      outMp4,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  );
  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });
  ff.stdin.on("error", () => {});

  const tStart = Date.now();
  for (let f = 0; f < totalFrames; f++) {
    const t = f / FPS;
    await page.evaluate((ts) => window.__renderFrame(ts), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
    const buf = Buffer.from(data, "base64");
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r));
    }
    if ((f + 1) % 120 === 0 || f === totalFrames - 1) {
      const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
      console.log(`  Rendered frame ${f + 1}/${totalFrames} (${elapsed}s)`);
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${ffErr.slice(-500)}`));
    });
  });

  await browser.close();
  server.close();
  const kb = Math.round(fs.statSync(outMp4).size / 1024);
  console.log(`✅ Rendered 3D Ad: ${outMp4} (${kb} KB, ${totalDur.toFixed(2)}s)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
