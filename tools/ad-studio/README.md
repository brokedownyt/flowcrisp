# FlowCrisp SaaS Motion-Graphics Ad Studio (`v1.7.0`)

A reusable, **self-improving 16:9 (1920×1080) & Native 9:16 Vertical Reels/Shorts (1080×1920) 30fps Motion-Graphics Ad Engine** built for FlowCrisp apps (FlowCrisp Social, WhatsApp Cloud API, MCP Hub) and Gumroad digital products.

## Why This Exists
Raw screen recordings + basic text overlays look generic and desync easily. This studio combines:
- **Per-Scene ElevenLabs Voiceover** (`eleven_multilingual_v2`, 1.0x natural speed, warm founder tone)
- **Proportional Frame-Exact Sync** (animation pops & SFX scale cleanly with each clip's measured duration — zero drift!)
- **7 Reusable Procedural Motion-Graphics Scene Templates** in BOTH **16:9 landscape** and **native 9:16 vertical** (mobile safe zones baked in)
- **Real 1080p Product Footage Compositing** inside animated macOS / glowing SaaS bezels
- **Frame-Exact Procedural SFX & Subtle Tech Beat Bed** (whooshes, spring pops, bass thuds, success chimes)
- **Mandatory Visual QA Gate** (`verify_frames.py`) + **Self-Improving Playbook** (`LEARNINGS.md`)

---

## Quick Start

### Prerequisites
- Python 3.10+ with `Pillow` (`pip install pillow`)
- `ffmpeg` & `ffprobe` on `PATH`
- `ELEVENLABS_API_KEY` exported in your environment

### Render an Ad Campaign
```bash
# 1. Copy & customize a campaign JSON
cp tools/ad-studio/campaigns/d2c-profit-os.json tools/ad-studio/campaigns/my-new-ad.json

# 2a. Render 16:9 Widescreen (YouTube / Gumroad / LinkedIn / X)
python3 tools/ad-studio/engine.py tools/ad-studio/campaigns/my-new-ad.json

# 2b. Render Native 9:16 Vertical (Instagram Reels / YouTube Shorts / TikTok)
python3 tools/ad-studio/engine.py tools/ad-studio/campaigns/my-new-ad.json --aspect 9:16

# 3. Generate visual QA contact sheet (inspect before publishing!)
python3 tools/ad-studio/verify_frames.py tools/ad-studio/output/my-new-ad-9x16.mp4
```

---

## The Self-Improvement Loop (Mandatory After Every Ad)
Every time you produce a new ad or receive feedback:
1. **Diagnose** the root cause (e.g., pronunciation, clip mismatch, text overflow, contrast, pacing).
2. **Fix in `engine.py`** (make the fix permanent for all future campaigns, not just a one-off hack).
3. **Log the rule in `LEARNINGS.md`** with version bump (`v1.6.0` → `v1.7.0`).
4. **Verify** with `verify_frames.py` before shipping!
