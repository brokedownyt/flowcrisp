# Ad Studio Living Learnings & Quality Rules (Self-Improving Log)

> **Rule for Humans & AI Agents:** Read this file BEFORE designing or rendering any ad. After every ad iteration or user feedback, append the root cause + permanent fix here and bump `ENGINE_VERSION` in `engine.py`.

---

## Standing Production Rules (Baked Into `engine.py v1.7.0`)

### 1. Natural Human Voiceover (Zero "AI-Sounding" Cadence)
- **Model & Voice:** Always use `eleven_multilingual_v2` at **1.0x natural speed** (NEVER use `atempo` speed-up, which distorts consonants) with a warm conversational voice (`Eric` `cjVigY5qzO86Huf0OWal`, `stability: 0.48`, `similarity_boost: 0.78`, `style: 0.22`).
- **No Hyphen Hacks:** Never write `D-to-C`, `C-S-V`, `n-eight-n`, `O-S`, or `A-M` in TTS scripts — hyphens cause unnatural robotic pauses. Write smooth natural English (`Profit OS`, `manual exports`, `automation engine`, `six in the morning`).
- **No Robotic URL Spelling:** Never spell out `dot gum road dot com` in voiceover. Say `"on FlowCrisp's Gumroad"` while showing the exact URL large and crisp on screen.

### 2. Per-Scene Audio-Visual Sync (Zero Drift)
- **Never generate 1 monolithic audio file** and guess scene cut timestamps.
- Always generate **1 separate VO clip per scene** (`vo_01.wav` … `vo_NN.wav`), trim silence, measure exact millisecond duration via `ffprobe`, and place each VO at its exact scene start.
- **Proportional Animation Timings:** Define pop/cut/SFX triggers as fractions (`0.0–1.0`) of each scene's `vo_dur` (not brittle hardcoded seconds), so changing the voice or phrasing NEVER causes late/early animations!

### 3. Zero Static Photos (Never Look "Frozen")
- Never hold static images for 5–10 seconds (even with tiny slow zoom, viewers think the video froze).
- Every second must have visible kinetic motion: animated counting numbers, shrinking margin bars, spring-physics card entries (`ease_back`), traveling glowing data-flow pulses, animated red strikethroughs, or real moving product footage.

### 4. Footage-to-Script Verification (Contact Sheet First!)
- Before setting any `-ss` timestamp on a raw screen recording, **always generate a timestamped contact sheet (`ffmpeg tile`)** and visually verify what is on screen.
- Example bug caught in v1.5: Voiceover said *"6 AM Meta, Google, TikTok & Amazon ads"* while footage showed Blue Lane 1 (Shopify) instead of Purple Lane 2 (Meta/Google/TikTok/Amazon PPC). Always verify exact clip match!

### 5. Contrast, Auto-Fit Text & Safe Quoting
- **High-Contrast Bar Labels:** Always draw text over shrinking/colored bars in crisp white `(255, 255, 255)` so it stays 100% readable even when the bar shrinks to 20%.
- **Auto-Fit Card Typography:** Automatically downscale font size when a metric string (e.g., `-2.9% + $0.30`) exceeds card width so text NEVER touches borders.
- **Quoted Heredocs:** In shell wrappers, ALWAYS use `<< 'PY'` (quoted) so `$49`, `$39`, `$10`, `$1,788` are never eaten by bash variable expansion.

### 6. Sharp 1080p Output & Mandatory Visual QA Gate
- Pipe raw RGB24 `1920×1080` (16:9) or `1080×1920` (9:16) 30fps frames directly into `ffmpeg` (`-c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart`). Clean vector graphics compress efficiently (~4–8 MB for 50s) while preserving razor-sharp 1080p text.
- **Always run `verify_frames.py`** and inspect the QA contact sheet before delivering or publishing any video.

### 7. Native 9:16 Vertical Reels/Shorts Layouts (Never Cheap-Crop 16:9!)
- **Dedicated Vertical Compositions:** Every template has a native `1080×1920` vertical layout (`--aspect 9:16`) — stacked VS showdown cards, 2×2 margin-drain grids, top-to-bottom data-flow pipelines, and full-width footage + stacked KPI/digest cards.
- **Mobile Safe Zones:** Keep all critical text, numbers, and CTAs strictly within `y = 165..1640` so Instagram Reels / YouTube Shorts top headers and bottom caption/CTA overlays never cover key hooks or discount codes.
- **Shared VO Cache:** 16:9 and 9:16 renders from the same campaign share `vo_cache_slug`, eliminating duplicate ElevenLabs API spend while guaranteeing identical audio timing.

---

## Upgrade Changelog

- **v1.0 → v1.2:** Replaced raw FFmpeg cuts & downscaled 720p crops with native 1080p `crf 17` rendering.
- **v1.3:** Replaced static image slides with 100% moving footage + procedural Motion Graphics (`render_saas_mg_ad.py`).
- **v1.4:** Split monolithic VO into per-scene ElevenLabs clips with frame-exact SFX synthesis (`whoosh`, `pop`, `thud`, `chime`).
- **v1.5:** Fixed 6 visual/sync bugs (Purple Lane 2 Ads clip match, white Margin Bar contrast, `-2.9% + $0.30` auto-fit font, SKU/Simulator scroll match, Scene 4 universal webhook VO, Scene 6 `Succeeded` log cut).
- **v1.6:** Switched to natural `Eric` voiceover (`eleven_multilingual_v2`, 1.0x, zero hyphen hacks), refactored into reusable JSON-driven `tools/ad-studio/engine.py` with proportional timings so every future FlowCrisp ad inherits all fixes automatically.
- **v1.7:** Added native `9:16` vertical Reels/Shorts engine (`--aspect 9:16`, `1080×1920` 30fps) for all 7 templates with mobile safe-zone discipline, wrapped mobile headlines, shared VO cache, and orientation-aware `verify_frames.py` QA contact sheets.
- **v1.7.1:** Made `hook_vs_card` card themes configurable (`left_theme`/`right_theme`: `"green"` | `"red"`) and `margin_drain` bar label configurable (`bar_label`) so SaaS cost-vs-free comparisons never show inverted red/green semantics or hardcoded D2C margin labels.
- **v2.0.0:** Built `tools/ad-studio/studio3d/` (`stage.html` + `render_3d.mjs` + `audio_mix.py`) using Three.js WebGL 3D particles/torus-knot + 3D perspective interactive working UI demos + 116 BPM modern tech synth BGM with smooth VO sidechain ducking + synced kinetic captions. Key fix baked in: NEVER use `silenceremove=stop_periods=1` (it chops mid-sentence pauses); always trim start/end safely via `areverse`, and render background WebGL at 1/3 scale behind full-1080p DOM/UI via CDP `Page.captureScreenshot` for fast CPU SwiftShader rendering.
- **v2.1.0:** Upgraded to relatable 6-scene problem-to-solution launch film arc (zero competitor/price bashing in Hero Video 1), added dynamic camera zoom-in on active UI panels (`Social Projects → Calendar → YouTube Approve`, `WhatsApp Broadcast → AI Chat`), larger high-contrast UI typography, and resumable `--part`/`--parts` multi-part chunk rendering in `render_3d.mjs` so 60–120s 1080p 3D films render reliably with zero command timeouts.
- **v3.0.0:** Built `stage_v3.html` with 8 rapid beats, cyber grid, neon borders, and karaoke captions. *Key lesson from 15fps reference audit (Raycast, Linear AI, AiSensy):* sci-fi grids, starfields, rotating neon borders, and bottom caption bars make SaaS ads feel like crypto/gaming templates rather than luxury agency commercials.
- **v4.0.0 (Studio Luxury Engine `tools/ad-studio/studio4/`):** Rebuilt from 15fps (66ms) teardown of Raycast, Linear AI, and AiSensy:
  1. 3 clean studio worlds (Obsidian Velvet Silk, Pure White/Pastel Lavender, Bright Mint Studio) with 70–80% negative space and zero sci-fi clutter or bottom caption bars.
  2. All 6 exact After Effects micro-motion physics: stepped accelerating tab whips with true SVG directional horizontal blur (`feGaussianBlur stdDeviation="X,0"`), Linear blur-to-focus scattered letter assembly + oversized graphic ribbon cut, AiSensy cursor-driven logo unveil + rising light-mode dashboard, 1-frame hard world cuts + 4-card highlight isolation, Raycast 1-frame tactile keycap flash → 3-frame container morph → 2.4× macro typing → zero-cut container morph, and realistic iPhone 16 Pro split-screen.
  3. Replaced Python sine-wave BGM/beeps with **real ElevenLabs Sound Generation API (`/v1/sound-generation`)** studio BGM + tactile Foley SFX (`whip`, `keycap`, `click`, `chime`, `bass`) mixed with smooth sidechain VO ducking. Renders 40s 1080p@30fps in ~2.1 minutes.
- **v5.0.0 (Detailed 12-Scene Enterprise Flagship Engine `tools/ad-studio/studio5/`):** Expanded Studio v4.0 into a full 99-second, 12-scene detailed product walkthrough showcasing every FlowCrisp v2.0 feature.
- **v6.0.0 (`video-shotcraft` Remotion 4.0 Real-Page 2.5D Cinema Engine `tools/ad-studio/shotcraft-flowcrisp/`):** Upgraded from hand-drawn HTML mockups to the `YouTube/skills/video-shotcraft` Remotion studio:
  1. Uses **real 1:1 full-page screenshots** of live `flowcrisp.com`, `/social`, and `/whatsapp` driven by `PageCam.tsx` 2.5D oblique camera moves (`rotX/rotY/rotZ/zoom/persp` with CSS layout-level `zoom` for razor-sharp text), `PaperTitleCard` + `DigitRoll` odometer counters, 10-frame `FlashCut` transitions, 3D 3-page Group Photo fan-out, and Eric 1.0x VO + ElevenLabs studio BGM & frame-pinned SFX.
  2. **Key fixes baked in:** (a) Always capture full-page screenshots with Playwright `fullPage: true` (never `clip: { height: h }` without `fullPage: true`, which clips to `1080px` and stretches vertically in `PageCam`); (b) avoid CPU-heavy `backdropFilter` DOF blur on huge 3D layers on 2-core VMs and render in 2–3 `--frames` chunks concatenated via FFmpeg `-c copy`; (c) use crisp light editorial paper (`#eef2ff`, `#ecfdf5`, `#f5f3ff`, `#fff1f2`) on `PaperTitleCard` so its built-in warm radial gradient enhances contrast cleanly.
- **v6.1.0 (Dedicated 99s WhatsApp-Only Cinema Film `FlowCrispWhatsAppPromo`):** Built a single-product deep-dive (`WhatsAppMain.tsx`, 2,970 frames @ 30fps, 10 custom Eric 1.0x VO tracks, 24 frame-pinned SFX) combining the live `/whatsapp` page with 6 crisp 1920×1080 WhatsApp Studio v2.0 UI plates driven by `PageCam` 2.5D macro camera choreography.
- **v6.2.0 (Live-Action Interactive 2.5D Cinema Engine `LiveWhatsAppScenes.tsx`):** Replaced static screenshot panning with **real live-action interactive React DOM/SVG inside `LiveCam25D`** (`LiveCursor` pointer + tactile click rings + 29 frame-exact click/keycap/chime SFX):
  1. **Core Product-Ad Insight (Owner Feedback):** Viewers understand SaaS products by **watching real work happen live** (typing prompts, clicking toggles/buttons, dragging nodes, watching counters & live phone messages arrive), NOT by panning a camera over frozen screenshots while a narrator describes it.
  2. **6 Live Interactive Scenes Built:** Executive Health Bar (`SYNCING → LIVE` + live counter + Auto STOP Guard toggle click), AI Template Studio (letter-by-letter prompt typing → `Generate` click → live iPhone 16 Pro WhatsApp bubble + `Copy code: SAVE25` tap), 5-Stage Broadcast Funnel (live counting bars `0 → 10,000` → cursor clicks `Read, No Reply (6,180)` → emerald launch toast), Visual Flow Builder (cursor drags `Auto-Tag CRM` node → Bezier wires draw live → glowing signal pulse lights nodes & increments `Live Runs: 142 → 143`), 3-Col Team Inbox (AI typing `•••` → `Human Takeover` click → `/pricing` quick reply → `✓✓` sent + CRM tag added), and MCP `⌘+K` Command Bar (live command typing → 3 sequential `200 OK` executions).
  3. **Render Chunking Rule:** Dense live DOM/SVG scenes on 2-core VMs render safely in **495-frame chunks** (`~5–6 min` each) concatenated losslessly via `ffmpeg -c copy`.
- **v7.0.0 (Current for Shorts: `tools/ad-studio/shorts3d/`):** Story Shorts in a small 3D world (three.js, drawn frame by frame, no GPU needed), 1080x1920 at 30 fps. First film: `dead-channel` in English and Hinglish, 30 s. How to use: `shorts3d/README.md`.
  1. **Tell one small story, show one feature.** "One of these 6 channels is DEAD. Find it." with a 3-2-1 gives the viewer something to do in the first 4 seconds; the app comes in only when the problem is felt (13 s).
  2. **Demo channels only.** The real app runs locally with made-up channels (`demo/seed.mjs`, `demo/cap.mjs`), so nothing of the owner's accounts is shown. Keep the demo inside the limits of the free plan and only show states that the app really reaches.
  3. **No shot stands still for more than about 2 seconds.** The first render held one grey phone for 5 s and felt slow on the contact sheet. Cure: the tag counts from 1 to 11 days, then the camera pulls back to the five channels that play on, then punches in again.
  4. **Picture, voice and sound share one timeline** (`timeline.mjs`, `CUES` = line and word), so a new language only needs new lines and a voice.
  5. **Words over UI go in a dark pill;** plain white captions vanish on app screens and phone pictures. Keep close-ups wide enough that names are never cut.
  6. Check the first and last frames of every source clip: old burnt-in titles and black strips hide there.
  7. One browser per render worker: pages of one browser share one GPU process and wait for each other (2x faster on 4 cores).
  8. **The button must be seen before it is tapped:** at least 0.6 s on screen. In Hinglish the line starts with "Approve", so the tap came while the screen was still sliding in; check every language on the contact sheet, not only the first.
  9. **Posts from the same world:** `render.mjs ... plate` gives pictures without words, `posts/week1.mjs` turns them into 4:5 posts. Ask a real question in the caption; do not write "comment A" or "tag a friend", Facebook shows such posts less.

---

## Planned Next Upgrades (Backlog)
- **v1.8:** Optional real founder talking-head circular webcam overlay (`ugc_overlay_mp4`) for hybrid UGC ads.
- **v1.9:** Subtle animated gradient glow & spring-eased scene crossfades between procedural scenes.
- **v2.0:** Auto-generated word-by-word kinetic Reels captions synced to per-scene timestamps.
