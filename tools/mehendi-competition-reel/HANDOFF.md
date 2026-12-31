# Mehendi Competition 3D Reel — Handoff for Claude

Complete **Three.js / Coded Shorts Studio v0.6.1** promotional 9:16 Instagram Reel (`1080×1920`, `50.24s`) for the user's sister's **Free Online Mehendi Competition (`@gulafsha_hennaacademy`)**.

## 0. Version 4 (31 Dec 2026): read this first
Owner on v3: better, but not at the level of the Coded Shorts reference, scenes look low quality and not realistic. So every picture was built again in the studio; voice, word timings, music and length (51.3 s) are the same.
- **Files in `show/`:** `sdf.js` (mesher), `hand.js` (real-size sculpted hand with poses), `henna.js` (bridal design as strokes, drawn onto the skin; also `motif()` for paper), `women.js` (five artists), `court.js` (haveli, stage, rug, lamps, day and evening), `sets.js` (cone, prizes, mixology table, calendar, gift box, phone, banner), `acts.js` (poses), `plan.js` (stations `AT`, cameras `SHOTS`, moments `HIT`), `fx.js` (confetti, petal wipe, fireworks, sparks), `show.js` (lens and shadow per station in `LENS`), `tex/` (own AI-made textures).
- **Shots:** 0 macro of the cone on the hand; 2.45 Gulafsha and the artists, board, crane, banner 12.85; 15.62 macro of the finished hand; 17.5 prizes; 23.2 mixology; 29.58 calendar and gift box; 41.56 evening phone; 48.95 finale. Petal wipes at 15.62 / 23.2 / 29.58 / 41.56.
- **Render:** the CPU of the Claude container, 4 browsers at the same time on 2 s parts (`node render_colab.mjs mehendi-competition --from a --to b --out part.mp4`, `ALLOW_CPU=1 RENDER_Q='s=1&sm=2048'`): about 1.5 s per frame together, 40 min for the film. Then concat and `scripts/finish.py` (sound + captions). Kaggle GPU queue did not start again.
- The studio itself is a paid pack and is NOT in git; needed next to the show: `scripts/patch_engine.py <studio>`.

## 0b. Version 3 (30 Dec 2026), replaced by v4 (the captions, voice and sound notes still count)
Owner asked for more advanced SFX and visuals with the studio. Sections 2-5 below describe the OLD v2 reel; where they differ, this section wins.
- **Length** 51.3 s, 1080x1920, 30 fps. Cuts: 15.62 / 29.58 / 41.56 (`show/plan.js`; every hit time is in `HIT`).
- **New picture:** henna design draws itself in the opening macro, trophies/cash land on their words, petal wipe over each cut (`show/fx.js`), date boards get their own close-ups, mystery box above the boards, phone with Follow -> JOIN typed -> sent, evening finale with fireworks and confetti. Signs use the studio font and hand-drawn stars (no empty boxes). Friendly round eyes: `scripts/patch_engine.py <studio>` must run once on a fresh studio copy.
- **Captions:** real word timings of Kanika (ElevenLabs Scribe). `scripts/make_words.py <stt_dir>` writes `show/words.js` and `audio/captions.ass`; the delivered v3 uses the studio captions (`RENDER_CAPTIONS=1` in `render_colab.mjs`, `finish.py ... -`). For big captions with gold key words render without them and let `finish.py` burn `captions.ass`. `audio/voice_words.json` and `audio/timeline.json` are the old v2 timings.
- **Voice:** only `l6.mp3` was made again (same Kanika voice): the old take sounded like "Gulab Shah", the new one says "Gulafsha". Spelling that works: `गुल अफ़शा`.
- **Sound:** 15 new effects + 51 s music in `audio/sfx_v2/`. `scripts/finish.py <picture> <out.mp4> <fonts dir>` mixes to -14 LUFS and burns the captions (fonts dir needs a static Montserrat ExtraBold).
- **Quick look:** `STUDIO_DIR=... CHROME_PATH=... node snap.mjs mehendi-competition --at 1,2,3 --out dir` (about 1 s per frame on CPU).
- **Render:** `scripts/kaggle_render.py` on a Kaggle T4 (`sayyedshahzad/mehendi-reel-v3-render`, dataset `mehendi-reel-v3-kit` = studio copy + `nv_gl.sh`). GPU queue was stuck for hours on 30 Dec, so v3 was rendered on the CPU in 10 parts (`s=1&sm=2048`): about 4 s per frame in the Claude container, 24 s on Kaggle CPU.

## 1. Exact Competition Details (Source: Google Drive `Archives`)
- **Organizer:** Henna Academy by Gulafsha (`@gulafsha_hennaacademy`)
- **Event:** **FREE Online Mehendi Competition** (*Art · Creativity · Tradition*)
- **Eligibility:** Beginners & Professionals welcome · **Only Indian participants eligible**
- **Registration Fee:** **100% FREE**
- **Dates:** Registration Last Date: **11th January** | Competition Date: **12th January**
- **Prizes:**
  - **1st, 2nd, 3rd Place:** Cash Prize + Certificate
  - **Top 5 Participants:** **FREE seat in Paid Henna Mixology Class**
  - **Certificate of Participation**
- **Rules:** Theme announced on competition day (12 Jan); original design required (no copying); submit clear photo/video when time is up; judges' decision is final.
- **CTA:** Limited Seats Available — **Follow `@gulafsha_hennaacademy`**, **Comment `"JOIN"`** or **DM `"JOIN"`** to register.

## 2. Current Status (Already Completed & Live on Google Drive)
- **Final Rendered Reel (`1080×1920 @ 24fps`, `50.24s`, H.264 + AAC 192k, Kanika `eleven_v3` VO + BGM + 10 Foley SFX):**
  - Google Drive File ID: `1TfKD11qMB8fno6nAcUQdET4ZEWMZBSIG`
  - URL: https://drive.google.com/file/d/1TfKD11qMB8fno6nAcUQdET4ZEWMZBSIG/view
  - Folder: `MyDrive/Archives/Mehendi-Competition-Colab/` (`1F7-7Oxff2Q7LBAYdkNW-KxqJFcrsz-2W`)
- **12-Frame Visual QA Sheet:** `qa/mehendi_reel_final_qa_sheet.jpg` (also uploaded to Drive ID `136rNFUkRFtduuWj37rb7IlX0VPwTkRDm`)
- **1-Click Google Colab T4 GPU Notebook:** `scripts/Render_Mehendi_Competition_Reel_GPU.ipynb` (Drive ID `14OEp11YJQd2e5FugBooqxWIXjXtKuyQE`)
- **Studio Bundle ZIP on Drive:** `mehendi_competition_studio_bundle.zip` (`24.5 MB`, Drive ID `1CUgdEc_JWBZbnKSmKQcIJR6pVHF6sIa3`)
- **Original Reference Files on Drive:**
  - `Archives` folder: `1QB847SkggEBdnMo-s5HtJBuRqSKqlO42` (`Video-28425.mp4` `1dod8hi3EGoUzFdvzKF2U1VOKK9qxvDwh`, `Image-76973.jpg` `1fUsavMqM7w5syIBiDKDvUJW68VoeCoEc`)
  - `CodedShorts` Studio folder: `18U5yqHuxY0VomdH-hq-IUaEu_w1WBw36` (`CODED-SHORTS-STUDIO-0.6.1.zip`)

## 3. Repository Structure (`tools/mehendi-competition-reel/`)
- `show/` — Complete Coded Shorts Studio show (`manifest.js`, `show.js`, `plan.js`, `states.js`, `world.js`, `cast.js`, `props.js`, `acts.js`, `words.js`). Drop into `CODED-SHORTS-STUDIO-0.6.1/library/shows/mehendi-competition/`.
- `project/project.json` — Drop into `CODED-SHORTS-STUDIO-0.6.1/projects/mehendi-competition/project.json`.
- `scripts/`:
  - `render_colab.mjs` — Full GPU `1080×1920 @ 30fps` (`s=1&sm=4096`) Studio renderer.
  - `render_chunk.mjs` — Fast CPU chunked renderer (`540×960` GL -> `1080×1920` crisp captions grab, cut-aware shadow caching).
  - `Render_Mehendi_Competition_Reel_GPU.ipynb` — Google Colab T4 GPU notebook.
  - `nv_gl.sh` — Extracts matching NVIDIA EGL/GL/Vulkan userspace `.so` drivers + ICD JSONs so headless Chrome binds to NVIDIA Tesla T4 in Kaggle/Colab containers (without this, Chrome silently falls back to CPU SwiftShader).
- `audio/`:
  - `kanika_vo/l1.mp3`–`l6.mp3` — Native Hindi female social-media creator VO (**Kanika**, ElevenLabs voice ID `C2S5J6WvmHnrQWjUu6Rg`, model `eleven_v3`).
  - `sfx/` — Festive Indian flute+tabla `bgm.mp3` + 5 Foley SFX (`sparkle.mp3`, `whoosh.mp3`, `trophy_pop.mp3`, `magic_chime.mp3`, `phone_tap.mp3`).
  - `timeline.json` & `voice_words.json` — Script lines and word timestamps.

## 4. Scene & Timing Architecture (4 Takes, 3 Cuts)
- **Cut timestamps (`plan.js`):** `CUT1 = 15.60s`, `CUT2 = 29.55s`, `CUT3 = 41.15s`.
- **Kanika (`eleven_v3`) VO placements (`1.0x` natural pace, zero `atempo` distortion):**
  - `l1` (`0.15s → 8.32s`): Assalamu Alaikum Mehendi Lovers! Beginner ho ya pro — yeh mauka bilkul miss mat karna!
  - `l2` (`8.55s → 14.61s`): Henna Academy by Gulafsha lekar aaya hai — India ka sabse exciting FREE Online Mehendi Competition! *(unbroken crane-up reveal of full Jaipur courtyard + overhead banner)*
  - `l3` (`15.70s → 22.01s`): Apna original design dikhao aur jeeto 1st, 2nd, 3rd Cash Prize aur Certificate — bilkul FREE! *(3-tier podium + trophies)*
  - `l4` (`23.22s → 29.42s`): Top 5 participants ko milegi Paid Henna Mixology Class mein bilkul FREE seat! *(lateral glide to alchemy table)*
  - `l5` (`29.60s → 41.44s`): Dates yaad rakhna — Registration last date 11 Jan, Competition 12 Jan! Theme usi din announce hogi, Indian participants only! *(11/12 Jan boards + glowing `?` mystery scroll)*
  - `l6` (`41.68s → 49.18s`): Seats limited hain! Abhi follow karo Gulafsha Henna Academy, comment ya DM karo JOIN! *(3D Instagram smartphone CTA + sparkle tap)*
- **Foley SFX cues:** `sparkle@0.45s`, `whoosh@8.35s`, `whoosh@15.55s`, `trophy_pop@16.75/17.65/18.45s`, `magic_chime@23.55s`, `whoosh@29.50s`, `magic_chime@35.50s`, `phone_tap@44.80s`.

## 5. Audio & Next Polish Notes for Claude
- **VO Upgrade Completed:** Replaced initial Indian-American English voice (`Rhea`) with native Hindi **Kanika (`C2S5J6WvmHnrQWjUu6Rg`, `eleven_v3`)**, fixed `"Dates याद रखना"` and `"गुलअफ़्शा हेना एकेडमी"` pronunciation, remixed with broadcast EQ (`highpass=85`, `+2dB@3.2kHz`, `loudnorm -14 LUFS`) + sidechain-ducked BGM (`volume=0.22`), losslessly remuxed (`-c:v copy`), and updated Drive file `1TfKD11qMB8fno6nAcUQdET4ZEWMZBSIG` in-place.
- **Alternative Native Hindi Voices in User's ElevenLabs Library (if user wants another voice):**
  - `1qEiC6qsybMkmnNdVMbK` — **Monika Sogam** (warm modulated Hindi, great on `eleven_v3`)
  - `ABOEPJCH1DI6vrTQT60n` — **Paavni** (confident conversational Hindi)
- **Potential Next Improvements (if requested by user):**
  1. **Re-sync burned-in captions (`words.js` + `project.json`) to Kanika's exact word timestamps:** Current burned-in captions still use the original Rhea timestamps (within ~0.3–0.8s of Kanika's lines, aligned to every scene cut). Running `faster-whisper` word alignment on `kanika_vo/l1..l6.mp3` and re-rendering on GPU will achieve exact millisecond caption sync.
  2. **30fps Full GPU Cinema Re-render:** Current MP4 was rendered cleanly across 8 parallel Kaggle CPU shards (`brokedown/mehendi-cpu-s01..s04` + `sayyedshahzad/mehendi-cpu-s05..s08`, `1080×1920 @ 24fps`, `s=.4&sm=1024&pcss=0`). Re-rendering via `sayyedshahzad/mehendi-comp-gpu-render` (Tesla T4 GPU with `nv_gl.sh`) or the Colab notebook yields full `30fps`, `s=1&sm=4096` PCSS shadows + `aoStr: 0.55` + `rays: 0.16`.
  3. **Sync updated Drive bundle ZIP:** Remember to update Drive bundle `1CUgdEc_JWBZbnKSmKQcIJR6pVHF6sIa3` if `show/` or `master_mix.wav` changes (make sure `factory/sound/` is included in the Studio zip).
