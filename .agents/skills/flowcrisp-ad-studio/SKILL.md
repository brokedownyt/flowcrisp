---
name: flowcrisp-ad-studio
description: Build and continuously upgrade 1080p SaaS Motion-Graphics & Product Ad Videos for FlowCrisp apps and Gumroad products using ElevenLabs per-scene VO, procedural Motion Graphics, live product footage, and frame-exact SFX.
---

# FlowCrisp Ad Studio Skill (Self-Improving Playbook)

Whenever the user asks to create or improve a product ad video, launch trailer, or demo ad for FlowCrisp or any FlowCrisp digital product:

## 1. Mandatory Pre-Flight
1. Read `tools/ad-studio/LEARNINGS.md` first so you inherit every past quality fix and never repeat an old mistake.
2. If using raw screen recordings, ALWAYS generate a timestamped contact sheet (`ffmpeg tile`) first and visually inspect it before choosing `-ss` crop offsets.

## 2. Build & Render
1. Create a new campaign JSON under `tools/ad-studio/campaigns/<slug>.json` (clone `d2c-profit-os.json`).
2. Follow all Voiceover rules from `LEARNINGS.md`:
   - `eleven_multilingual_v2` at `1.0x` natural speed (no `atempo`), warm voice (`Eric` `cjVigY5qzO86Huf0OWal`), zero hyphenated acronym hacks, zero robotic URL spelling.
   - 1 separate VO clip per scene; proportional animation & SFX timing.
3. Run:
   ```bash
   python3 tools/ad-studio/engine.py tools/ad-studio/campaigns/<slug>.json
   python3 tools/ad-studio/verify_frames.py tools/ad-studio/output/<slug>.mp4
   ```

## 3. Mandatory Visual QA Gate
- Inspect `<slug>_qa_sheet.jpg` with `view_file` to verify:
  - High contrast text, zero border clipping, exact footage-to-voice match, zero `$` expansion typos.

## 4. Self-Improvement Loop (Required After Every Iteration!)
Whenever the user gives feedback or you discover a better visual/audio technique:
1. Upgrade `tools/ad-studio/engine.py` (add new scene template, easing, or layout fix) and bump `ENGINE_VERSION`.
2. Append the learning to `tools/ad-studio/LEARNINGS.md`.
3. Commit the upgrade so every future ad automatically gets better!
