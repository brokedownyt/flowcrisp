# shorts3d: story Shorts in a small 3D world

Own code on three.js. Everything is drawn frame by frame in headless Chrome, so picture and sound always match and no GPU is needed.

| File | What it does |
| --- | --- |
| `studio.js` | The stage: phones with live screens, shelf, night and day light, floor reflection, depth of field, camera |
| `timeline.mjs` | Puts the spoken lines on one clock; picture and sound both read it |
| `films/<name>/` | One film: `lines.json` (words per language), `film.js` (gaps, cues, camera, what happens), `sound.py` (music and effects) |
| `voice.py`, `mix.py` | Voice with word times (ElevenLabs), mix at -14 LUFS |
| `flat.mjs` | Labels, tags, draft screen and platform tiles as PNG |
| `render.mjs` | Stills, pictures without words, video |
| `demo/` | Fills a local copy of the app with six made-up channels and takes the app screens |
| `posts/` | 4:5 posts from the same pictures |

## A new film

1. **App screens.** Build the app in a separate folder, run it with an empty local database, then `node demo/seed.mjs <url> <db file> <app dir>` and `node demo/cap.mjs`. Never use real accounts.
2. **Work folder** (outside the repo): `pub/tex` (screens, icons), `pub/seq/<clip>/NNN.jpg` (540x960, 30 fps), `pub/vo` (link to the voices), `node_modules` with `three`, `playwright`, `@fontsource-variable/bricolage-grotesque` and `@fontsource-variable/figtree`.
3. `python3 voice.py` for the lines, `node flat.mjs <work>` for the labels.
4. `node render.mjs <work> <film> en still out.png 0.5 4.8 12` until the pictures are right, then `... en video out.mp4 4`. About 8 minutes for 30 seconds on 4 cores.
5. `python3 mix.py <work> <film> en mix.wav`, then join both with ffmpeg.
6. Look at two frames of every second before showing it (`../verify_frames.py`, or ffmpeg `fps=2,tile`), and add what you learned to `../LEARNINGS.md`.
