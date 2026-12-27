#!/usr/bin/env node
/**
 * FlowCrisp Ad Studio v2.1 — Resumable Three.js + Working Demo 3D Renderer
 * Supports single-pass or resumable multi-part rendering so long 60-120s 1080p
 * 3D films never hit command timeouts.
 *
 * Usage:
 *   node render_3d.mjs ../campaigns/flowcrisp-3d-v2.json --aspect 16:9 --part 1 --parts 2
 *   node render_3d.mjs ../campaigns/flowcrisp-3d-v2.json --aspect 16:9 --part 2 --parts 2
 *   node render_3d.mjs ../campaigns/flowcrisp-3d-v2.json --aspect 16:9 --concat-only --parts 2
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
  let part = 1;
  let parts = 1;
  let concatOnly = false;
  let stageFile = "stage.html";
  for (let i = 1; i < args.length; i++) {
    if (args[i] === "--aspect" && args[i + 1]) aspect = args[i + 1];
    if (args[i] === "--part" && args[i + 1]) part = Math.max(1, Number(args[i + 1]));
    if (args[i] === "--parts" && args[i + 1]) parts = Math.max(1, Number(args[i + 1]));
    if (args[i] === "--stage" && args[i + 1]) stageFile = args[i + 1];
    if (args[i] === "--concat-only") concatOnly = true;
  }
  return { campaign, aspect, part, parts, concatOnly, stageFile };
}

function startStaticServer(rootDir, stageFile = "stage.html") {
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
      const filePath = path.join(rootDir, cleanPath === "/" ? stageFile : cleanPath);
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
      resolve({ server, url: `http://127.0.0.1:${addr.port}/${stageFile}` });
    });
  });
}

async function renderRange({ url, width, height, timeline, startFrame, endFrame, outChunk, label }) {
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
  page.on("pageerror", (err) => console.error(`[${label}] PAGE ERROR:`, err));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(
    ({ width, height, timeline }) => window.__initStage({ width, height, timeline }),
    { width, height, timeline }
  );

  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-f", "image2pipe",
      "-vcodec", "mjpeg",
      "-r", String(FPS),
      "-i", "-",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "17",
      "-pix_fmt", "yuv420p",
      outChunk,
    ],
    { stdio: ["pipe", "ignore", "pipe"] }
  );
  let ffErr = "";
  ff.stderr.on("data", (d) => { ffErr += d.toString(); });
  ff.stdin.on("error", () => {});

  const count = endFrame - startFrame;
  const t0 = Date.now();
  for (let f = startFrame; f < endFrame; f++) {
    const t = f / FPS;
    await page.evaluate((ts) => window.__renderFrame(ts), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
    const buf = Buffer.from(data, "base64");
    if (!ff.stdin.write(buf)) {
      await new Promise((r) => ff.stdin.once("drain", r));
    }
    const done = f - startFrame + 1;
    if (done % 150 === 0 || f === endFrame - 1) {
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`  [${label}] ${done}/${count} frames (${elapsed}s)`);
    }
  }
  ff.stdin.end();

  await new Promise((resolve, reject) => {
    ff.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`[${label}] ffmpeg exited ${code}: ${ffErr.slice(-400)}`));
    });
  });
  await browser.close();
}

async function main() {
  const { campaign, aspect, part, parts, concatOnly, stageFile } = parseArgs();
  const cfg = JSON.parse(fs.readFileSync(campaign, "utf8"));
  const width = aspect === "9:16" ? 1080 : 1920;
  const height = aspect === "9:16" ? 1920 : 1080;
  const suffix = aspect === "9:16" ? "9x16" : "16x9";

  const adStudioDir = path.resolve(__dirname, "..");
  const cacheDir = path.join(adStudioDir, "cache", `${cfg.slug}_3d`);
  const outDir = path.join(adStudioDir, "output");
  fs.mkdirSync(outDir, { recursive: true });
  const outMp4 = path.join(outDir, `${cfg.slug}-${suffix}.mp4`);

  const timelinePath = path.join(cacheDir, "timeline.json");
  if (!fs.existsSync(timelinePath)) {
    execFileSync("python3", [path.join(__dirname, "audio_mix.py"), campaign, cacheDir], {
      stdio: "inherit",
    });
  }
  const meta = JSON.parse(fs.readFileSync(timelinePath, "utf8"));
  const totalDur = meta.total_dur;
  const totalFrames = Math.ceil(totalDur * FPS);

  const chunkDir = path.join(cacheDir, `parts_${suffix}_${parts}`);
  fs.mkdirSync(chunkDir, { recursive: true });
  const partSize = Math.ceil(totalFrames / parts);

  if (!concatOnly) {
    const startFrame = (part - 1) * partSize;
    const endFrame = Math.min(totalFrames, startFrame + partSize);
    const outChunk = path.join(chunkDir, `part_${part}.mp4`);
    console.log(`=== FlowCrisp Ad Studio v3.0 | ${cfg.slug}-${suffix} Part ${part}/${parts} (frames ${startFrame}..${endFrame - 1} of ${totalFrames}) ===`);
    const { server, url } = await startStaticServer(__dirname, stageFile);
    await renderRange({
      url,
      width,
      height,
      timeline: meta.timeline,
      startFrame,
      endFrame,
      outChunk,
      label: `${suffix} P${part}/${parts}`,
    });
    server.close();
    console.log(`✅ Part ${part}/${parts} saved: ${outChunk}`);
  }

  // Check if all parts exist; if so, concat & mux final MP4 automatically!
  const allParts = [];
  for (let i = 1; i <= parts; i++) {
    const pFile = path.join(chunkDir, `part_${i}.mp4`);
    if (fs.existsSync(pFile) && fs.statSync(pFile).size > 1024) allParts.push(pFile);
  }
  if (allParts.length === parts) {
    const concatTxt = path.join(chunkDir, "concat.txt");
    fs.writeFileSync(concatTxt, allParts.map((f) => `file '${f}'`).join("\n"));
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", concatTxt,
        "-i", meta.master_audio,
        "-t", totalDur.toFixed(3),
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-movflags", "+faststart",
        outMp4,
      ],
      { stdio: "ignore" }
    );
    const kb = Math.round(fs.statSync(outMp4).size / 1024);
    console.log(`✅ Final 3D Ad assembled: ${outMp4} (${kb} KB, ${totalDur.toFixed(2)}s)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
