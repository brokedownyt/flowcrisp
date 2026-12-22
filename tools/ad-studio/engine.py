#!/usr/bin/env python3
"""
FlowCrisp SaaS Motion-Graphics Ad Studio — Core Engine (v1.6.0)
Config-driven 1920x1080p 30fps Motion Graphics + Live Footage + Per-Scene ElevenLabs VO + Frame-Exact SFX.

Usage:
    python3 tools/ad-studio/engine.py tools/ad-studio/campaigns/d2c-profit-os.json
"""

import os
import sys
import json
import math
import wave
import struct
import random
import urllib.request
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ENGINE_VERSION = "1.6.0"
W, H, FPS = 1920, 1080, 30

FB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
_FONTS = {}


def F(size, bold=True):
    key = (int(size), bool(bold))
    if key not in _FONTS:
        _FONTS[key] = ImageFont.truetype(FB if bold else FR, int(size))
    return _FONTS[key]


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(t):
    t = clamp(t)
    return 1.0 - (1.0 - t) ** 3


def ease_back(t):
    t = clamp(t)
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * ((t - 1) ** 3) + c1 * ((t - 1) ** 2)


def lerp(a, b, t):
    return a + (b - a) * t


def make_grid_bg():
    bg = Image.new("RGB", (W, H), (9, 14, 28))
    d = ImageDraw.Draw(bg)
    for x in range(0, W, 64):
        d.line([(x, 0), (x, H)], fill=(17, 26, 46), width=1)
    for y in range(0, H, 64):
        d.line([(0, y), (W, y)], fill=(17, 26, 46), width=1)
    return bg


def draw_centered(draw, cx, y, txt, font, fill):
    bb = draw.textbbox((0, 0), txt, font=font)
    draw.text((cx - (bb[2] - bb[0]) // 2, y), txt, font=font, fill=fill)


def fit_font(draw, txt, max_w, start_size, min_size=18, bold=True):
    """Auto-fit font size so text NEVER touches card borders (Rule 5)."""
    sz = start_size
    while sz > min_size:
        f = F(sz, bold)
        bb = draw.textbbox((0, 0), txt, font=f)
        if (bb[2] - bb[0]) <= max_w:
            return f
        sz -= 2
    return F(min_size, bold)


def draw_pill(draw, cx, y, txt, font, px, py, rad, bg, out, col, w=3):
    bb = draw.textbbox((0, 0), txt, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    draw.rounded_rectangle(
        [cx - tw // 2 - px, y - py, cx + tw // 2 + px, y + th + py + 6],
        radius=rad, fill=bg, outline=out, width=w
    )
    draw.text((cx - tw // 2, y), txt, font=font, fill=col)


def draw_card(draw, x0, y0, x1, y1, rad, bg, out, w=3):
    draw.rounded_rectangle([x0, y0, x1, y1], radius=rad, fill=bg, outline=out, width=w)


def load_footage_frames(clips, total_dur, out_w, out_h):
    """Load 1 or more real video segments into crisp RGB frames."""
    frames = []
    for clip in clips:
        mp4 = clip["path"]
        if not os.path.exists(mp4):
            # Fallback sleek dark placeholder if local raw recording isn't present
            ph = Image.new("RGB", (out_w, out_h), (15, 23, 42))
            pd = ImageDraw.Draw(ph)
            draw_centered(pd, out_w // 2, out_h // 2 - 20, f"Footage Missing: {os.path.basename(mp4)}", F(28), (148, 163, 184))
            cnt = int(round(clip.get("duration", total_dur) * FPS))
            frames.extend([ph] * cnt)
            continue
        dur = clip.get("duration", total_dur)
        n_frames = int(round(dur * FPS))
        vf = f"{clip['crop']},scale={out_w}:{out_h}:flags=lanczos,fps={FPS}"
        cmd = [
            "ffmpeg", "-y", "-ss", str(clip["ss"]), "-t", str(dur + 0.5), "-i", mp4,
            "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"
        ]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        fsize = out_w * out_h * 3
        for _ in range(n_frames):
            raw = proc.stdout.read(fsize)
            if len(raw) < fsize:
                break
            frames.append(Image.frombytes("RGB", (out_w, out_h), raw))
        proc.stdout.close()
        proc.wait()
    return frames


def generate_scene_vos(cfg, cache_dir):
    """Generate per-scene natural 1.0x ElevenLabs voiceovers (Rules 1 & 2)."""
    vo_cfg = cfg["voiceover"]
    api_key = os.environ.get("ELEVENLABS_API_KEY", "")
    vo_dir = cache_dir / "vo"
    vo_dir.mkdir(parents=True, exist_ok=True)
    durations = {}

    for sc in cfg["scenes"]:
        sid = sc["id"]
        wav_path = vo_dir / f"vo_{sid}_44k.wav"
        txt_cache = vo_dir / f"vo_{sid}.txt"
        text = sc["vo_text"].strip()

        need_gen = not wav_path.exists() or not txt_cache.exists() or txt_cache.read_text() != text
        if need_gen:
            if not api_key:
                raise RuntimeError("ELEVENLABS_API_KEY not set in environment.")
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{vo_cfg['voice_id']}",
                data=json.dumps({
                    "text": text,
                    "model_id": vo_cfg.get("model_id", "eleven_multilingual_v2"),
                    "voice_settings": {
                        "stability": vo_cfg.get("stability", 0.48),
                        "similarity_boost": vo_cfg.get("similarity_boost", 0.78),
                        "style": vo_cfg.get("style", 0.22),
                        "use_speaker_boost": True
                    }
                }).encode(),
                headers={"xi-api-key": api_key, "Content-Type": "application/json", "Accept": "audio/mpeg"}
            )
            mp3_path = vo_dir / f"vo_{sid}.mp3"
            with urllib.request.urlopen(req) as resp, open(mp3_path, "wb") as f:
                f.write(resp.read())
            subprocess.run([
                "ffmpeg", "-y", "-i", str(mp3_path), "-ar", "44100", "-ac", "1",
                "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB:stop_periods=-1:stop_silence=0.12:stop_threshold=-45dB,highpass=f=80,loudnorm=I=-14:TP=-1.5:LRA=7",
                str(wav_path)
            ], stderr=subprocess.DEVNULL, check=True)
            txt_cache.write_text(text)

        dur = float(subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(wav_path)
        ]).decode().strip())
        durations[sid] = round(dur, 3)
        print(f"  [VO {sid}] {durations[sid]}s")

    return durations, vo_dir


def mix_master_audio(scene_starts, total_dur, vo_dir, sfx_events, out_wav):
    """Mix exact per-scene VO + subtle modern beat bed + frame-exact SFX."""
    sr = 44100
    n_samples = int(sr * (total_dur + 0.5))
    buf = [0.0] * n_samples

    for sid, start_sec in scene_starts.items():
        st = int(start_sec * sr)
        with wave.open(str(vo_dir / f"vo_{sid}_44k.wav"), "r") as wf:
            raw = wf.readframes(wf.getnframes())
        samples = struct.unpack(f"<{len(raw)//2}h", raw)
        for i, s in enumerate(samples):
            if st + i < n_samples:
                buf[st + i] += (s / 32767.0) * 0.92

    chords = [
        [110.0, 220.0, 261.63, 329.63],
        [87.31, 174.61, 220.0, 261.63],
        [130.81, 261.63, 329.63, 392.0],
        [98.0, 196.0, 246.94, 293.66],
    ]
    beat_sec = 60.0 / 116.0
    for i in range(n_samples):
        t = i / sr
        env = min(1.0, t / 1.0) * min(1.0, max(0.0, (total_dur - t) / 1.8))
        freqs = chords[int(t / (beat_sec * 8.0)) % len(chords)]
        pad = sum(math.sin(2 * math.pi * f * t) for f in freqs) * 0.011
        sp = t % (beat_sec * 2.0)
        kick = math.sin(2 * math.pi * (90 * math.exp(-sp * 18) + 42) * sp) * math.exp(-sp * 24) * 0.045 if sp < 0.12 else 0.0
        buf[i] += (pad + kick) * env

    def add_whoosh(t0):
        st, cnt = int(t0 * sr), int(0.32 * sr)
        prev = 0.0
        for k in range(cnt):
            if 0 <= st + k < n_samples:
                p = k / cnt
                prev += (0.04 + 0.28 * math.sin(math.pi * p)) * ((random.random() * 2 - 1) - prev)
                buf[st + k] += prev * (math.sin(math.pi * p) ** 1.5) * 0.16

    def add_pop(t0):
        st, cnt = int(t0 * sr), int(0.09 * sr)
        for k in range(cnt):
            if 0 <= st + k < n_samples:
                tk = k / sr
                freq = 320 + 520 * (k / cnt)
                buf[st + k] += math.sin(2 * math.pi * freq * tk) * math.exp(-tk * 38.0) * 0.16

    def add_thud(t0):
        st, cnt = int(t0 * sr), int(0.28 * sr)
        for k in range(cnt):
            if 0 <= st + k < n_samples:
                tk = k / sr
                freq = 130 * math.exp(-tk * 14.0) + 38
                buf[st + k] += math.sin(2 * math.pi * freq * tk) * math.exp(-tk * 11.0) * 0.28

    def add_chime(t0):
        for j, freq in enumerate([523.25, 659.25, 783.99]):
            st, cnt = int((t0 + j * 0.065) * sr), int(0.38 * sr)
            for k in range(cnt):
                if 0 <= st + k < n_samples:
                    tk = k / sr
                    buf[st + k] += math.sin(2 * math.pi * freq * tk) * math.exp(-tk * 9.0) * 0.13

    for kind, ts in sfx_events:
        if kind == "whoosh":
            add_whoosh(ts)
        elif kind == "pop":
            add_pop(ts)
        elif kind == "thud":
            add_thud(ts)
        elif kind == "chime":
            add_chime(ts)

    with wave.open(str(out_wav), "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(b"".join(struct.pack("<h", max(-32767, min(32767, int(s * 32767)))) for s in buf))


def render_campaign(config_path):
    cfg = json.loads(Path(config_path).read_text(encoding="utf-8"))
    slug = cfg["slug"]
    root = Path(__file__).resolve().parent
    cache_dir = root / ".cache" / slug
    out_dir = root / "output"
    cache_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)
    out_mp4 = out_dir / f"{slug}.mp4"

    print(f"=== FlowCrisp Ad Studio v{ENGINE_VERSION} | Campaign: {slug} ===")
    vo_durs, vo_dir = generate_scene_vos(cfg, cache_dir)

    scene_durs = {}
    scene_starts = {}
    cur_t = 0.0
    for sc in cfg["scenes"]:
        sid = sc["id"]
        pad = sc.get("pad_after", 0.35)
        dur = round(vo_durs[sid] + pad, 3)
        scene_durs[sid] = dur
        scene_starts[sid] = cur_t
        cur_t += dur
    total_dur = cur_t
    print(f"Total Ad Duration: {total_dur:.2f}s across {len(cfg['scenes'])} scenes")

    base_bg = make_grid_bg()
    sfx_events = []
    vid_only = cache_dir / "video_only.mp4"
    enc = subprocess.Popen([
        "ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", "fast", "-crf", "17", "-pix_fmt", "yuv420p", str(vid_only)
    ], stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)

    for sc_idx, sc in enumerate(cfg["scenes"]):
        sid = sc["id"]
        stype = sc["type"]
        vd = vo_durs[sid]
        sd = scene_durs[sid]
        t0 = scene_starts[sid]
        n_frames = int(round(sd * FPS))
        if sc_idx > 0:
            sfx_events.append(("whoosh", t0))

        # --- TEMPLATE 1: HOOK VS CARD ---
        if stype == "hook_vs_card":
            t_slam = vd * 0.46
            sfx_events.extend([("pop", t0 + 0.15), ("thud", t0 + t_slam)])
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_pill(d, W // 2, int(lerp(40, 105, ease_out(t / 0.4))), sc["badge"], F(26), 34, 12, 30, (30, 41, 59), (71, 85, 105), (203, 213, 225), 2)
                cx_l = int(lerp(W // 2, 530, ease_out((t - (t_slam - 0.15)) / 0.45)))
                cy_c = int(lerp(720, 490, ease_back(t / 0.55)))
                val_l = lerp(0.0, sc["left_target"], ease_out(t / 1.3))
                draw_card(d, cx_l - 340, cy_c - 210, cx_l + 340, cy_c + 210, 28, (15, 29, 46), (34, 197, 94), 4)
                draw_centered(d, cx_l, cy_c - 155, sc["left_label"], F(28), (148, 163, 184))
                draw_centered(d, cx_l, cy_c - 70, sc["left_fmt"].format(val=val_l), F(100), (74, 222, 128))
                draw_pill(d, cx_l, cy_c + 90, sc["left_pill"], F(24), 28, 10, 24, (16, 65, 48), (34, 197, 94), (74, 222, 128), 2)
                if t >= t_slam:
                    cx_r = int(lerp(1850, 1390, ease_back((t - t_slam) / 0.42)))
                    val_r = lerp(0.0, sc["right_target"], ease_out((t - t_slam) / 0.85))
                    draw_card(d, cx_r - 340, 280, cx_r + 340, 700, 28, (42, 16, 24), (239, 68, 68), 4)
                    draw_centered(d, cx_r, 335, sc["right_label"], F(28), (252, 165, 165))
                    draw_centered(d, cx_r, 420, sc["right_fmt"].format(val=val_r), F(100), (248, 113, 113))
                    draw_pill(d, cx_r, 580, sc["right_pill"], F(24), 28, 10, 24, (90, 20, 28), (239, 68, 68), (254, 202, 202), 2)
                if t >= t_slam + 0.2:
                    draw_centered(d, W // 2, int(lerp(950, 840, ease_out((t - t_slam - 0.2) / 0.35))), sc["bottom_headline"], F(50), (255, 255, 255))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 2: MARGIN DRAIN ---
        elif stype == "margin_drain":
            items = sc["deductions"]
            times = [vd * (0.16 + i * 0.16) for i in range(len(items))]
            for ts in times:
                sfx_events.append(("pop", t0 + ts))
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_centered(d, W // 2, 95, sc["headline"], F(56), (255, 255, 255))
                bx0, by0, bw, bh = 220, 240, 1480, 120
                draw_card(d, bx0, by0, bx0 + bw, by0 + bh, 20, (22, 33, 56), (51, 65, 85), 2)
                shrink = 1.0
                for ts in times:
                    if t > ts:
                        shrink -= 0.19 * ease_out((t - ts) / 0.45)
                cw = max(180, int(bw * shrink))
                bcol = (34, 197, 94) if shrink > 0.5 else (239, 68, 68)
                d.rounded_rectangle([bx0 + 4, by0 + 4, bx0 + cw - 4, by0 + bh - 4], radius=16, fill=bcol)
                d.text((bx0 + 28, by0 + 36), f"REMAINING MARGIN: {int(round(shrink * 100))}%", font=F(36), fill=(255, 255, 255))
                for i, item in enumerate(items):
                    ts = times[i]
                    if t >= ts:
                        cx = 365 + i * 395
                        cy = int(lerp(880, 620, ease_back((t - ts) / 0.35)))
                        col = tuple(item["color"])
                        draw_card(d, cx - 175, cy - 125, cx + 175, cy + 125, 24, (24, 20, 36), col, 4)
                        draw_centered(d, cx, cy - 72, item["value"], fit_font(d, item["value"], 300, 44), col)
                        draw_centered(d, cx, cy + 18, item["label"], fit_font(d, item["label"], 310, 23, bold=False), (226, 232, 240))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 3: FOOTAGE WITH BADGES ---
        elif stype == "footage_with_badges":
            footage = load_footage_frames(sc["clips"], sd, 1420, 760)
            b_times = [vd * (0.19 + i * 0.20) for i in range(len(sc["badges"]))]
            for ts in b_times:
                sfx_events.append(("pop", t0 + ts))
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_centered(d, W // 2, int(lerp(-40, 34, ease_out(t / 0.4))), sc["headline"], F(42), (255, 255, 255))
                sc_f = lerp(0.88, 1.0, ease_out(t / 0.55))
                fr = footage[min(f, len(footage) - 1)]
                dw, dh = int(1420 * sc_f), int(760 * sc_f)
                fr_r = fr.resize((dw, dh), Image.Resampling.BILINEAR) if sc_f < 0.999 else fr
                wx0, wy0 = (W - dw) // 2 - 110, 155 + (760 - dh) // 2
                draw_card(d, wx0 - 12, wy0 - 44, wx0 + dw + 12, wy0 + dh + 12, 20, (20, 30, 50), (37, 99, 235), 3)
                for j, c in enumerate([(239, 68, 68), (234, 179, 8), (34, 197, 94)]):
                    d.ellipse([wx0 + 12 + j * 24, wy0 - 28, wx0 + 26 + j * 24, wy0 - 14], fill=c)
                d.text((wx0 + 100, wy0 - 30), sc["window_title"], font=F(19, False), fill=(148, 163, 184))
                im.paste(fr_r, (wx0, wy0))
                for i, b in enumerate(sc["badges"]):
                    if t >= b_times[i]:
                        bx = int(lerp(2050, 1510, ease_back((t - b_times[i]) / 0.35)))
                        by = 230 + i * 215
                        col = tuple(b["color"])
                        draw_card(d, bx, by, bx + 365, by + 165, 20, (15, 23, 42), col, 4)
                        d.text((bx + 26, by + 36), b["title"], font=F(26), fill=col)
                        d.text((bx + 26, by + 84), b["sub"], font=F(21, False), fill=(226, 232, 240))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 4: DATA FLOW HUB ---
        elif stype == "data_flow_hub":
            s_times = [vd * (0.41 + i * 0.075) for i in range(len(sc["sources"]))]
            t_out = vd * 0.74
            for ts in s_times:
                sfx_events.append(("pop", t0 + ts))
            sfx_events.append(("chime", t0 + t_out))
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_pill(d, W // 2, 65, sc["badge"], F(26), 34, 12, 28, (16, 65, 48), (34, 197, 94), (74, 222, 128), 2)
                draw_centered(d, W // 2, 145, sc["headline"], F(56), (255, 255, 255))
                hx, hy = 960, 580
                if t >= vd * 0.13:
                    ph = ease_back((t - vd * 0.13) / 0.45)
                    hw, hh = int(210 * ph), int(125 * ph)
                    draw_card(d, hx - hw, hy - hh, hx + hw, hy + hh, 28, (30, 22, 58), (168, 85, 247), 5)
                    if ph > 0.7:
                        draw_centered(d, hx, hy - 48, sc["hub_title"], F(38), (216, 180, 254))
                        draw_centered(d, hx, hy + 10, sc["hub_sub"], F(24, False), (226, 232, 240))
                for i, src in enumerate(sc["sources"]):
                    ts = s_times[i]
                    sy = 310 + i * 175
                    if t >= ts:
                        sx = int(lerp(-250, 260, ease_back((t - ts) / 0.35)))
                        col = tuple(src["color"])
                        d.line([(sx + 190, sy), (hx - 210, hy)], fill=(51, 65, 85), width=4)
                        pt = ((t - ts) * 0.9) % 1.0
                        d.ellipse([int(lerp(sx + 190, hx - 210, pt)) - 11, int(lerp(sy, hy, pt)) - 11,
                                   int(lerp(sx + 190, hx - 210, pt)) + 11, int(lerp(sy, hy, pt)) + 11], fill=col)
                        draw_card(d, sx - 190, sy - 58, sx + 190, sy + 58, 20, (15, 23, 42), col, 4)
                        draw_centered(d, sx, sy - 18, src["name"], fit_font(d, src["name"], 340, 32), (255, 255, 255))
                if t >= t_out:
                    rx = int(lerp(2150, 1610, ease_back((t - t_out) / 0.4)))
                    for j, out_c in enumerate(sc["outputs"]):
                        ry = 450 + j * 250
                        rcol = tuple(out_c["color"])
                        d.line([(hx + 210, hy), (rx - 200, ry)], fill=(51, 65, 85), width=4)
                        pt = ((t - t_out) * 1.1) % 1.0
                        d.ellipse([int(lerp(hx + 210, rx - 200, pt)) - 11, int(lerp(hy, ry, pt)) - 11,
                                   int(lerp(hx + 210, rx - 200, pt)) + 11, int(lerp(hy, ry, pt)) + 11], fill=rcol)
                        draw_card(d, rx - 200, ry - 75, rx + 200, ry + 75, 22, (15, 23, 42), rcol, 4)
                        draw_centered(d, rx, ry - 36, out_c["title"], F(32), rcol)
                        draw_centered(d, rx, ry + 14, out_c["sub"], F(22, False), (226, 232, 240))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 5: PILLS OVER FOOTAGE ---
        elif stype == "pills_over_footage":
            footage = load_footage_frames(sc["clips"], sd, 1560, 745)
            p_times = [vd * (0.24 + i * 0.11) for i in range(len(sc["pills"]))]
            for ts in p_times:
                sfx_events.append(("pop", t0 + ts))
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_centered(d, W // 2, 34, sc["headline"], F(40), (255, 255, 255))
                for i, pl in enumerate(sc["pills"]):
                    if t >= p_times[i]:
                        ax = 390 + i * 380
                        ay = int(lerp(-60, 128, ease_back((t - p_times[i]) / 0.3)))
                        draw_pill(d, ax, ay, pl["name"], F(28), 38, 12, 26, (15, 23, 42), tuple(pl["color"]), (255, 255, 255), 4)
                fr = footage[min(f, len(footage) - 1)]
                nx0, ny0 = (W - 1560) // 2, 245
                draw_card(d, nx0 - 10, ny0 - 10, nx0 + 1560 + 10, ny0 + 745 + 10, 20, (20, 25, 45), (124, 58, 237), 4)
                im.paste(fr, (nx0, ny0))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 6: SPLIT PROOF DIGEST ---
        elif stype == "split_proof_digest":
            footage = load_footage_frames(sc["clips"], sd, 1120, 702)
            sfx_events.append(("chime", t0 + vd * 0.56))
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_centered(d, W // 2, 42, sc["headline"], F(42), (74, 222, 128))
                fr = footage[min(f, len(footage) - 1)]
                lx0, ly0 = 75, 185
                draw_card(d, lx0 - 10, ly0 - 10, lx0 + 1120 + 10, ly0 + 702 + 10, 20, (15, 23, 42), (34, 197, 94), 4)
                im.paste(fr, (lx0, ly0))
                sx = int(lerp(2050, 1255, ease_back((t - 0.35) / 0.45)))
                draw_card(d, sx, 195, sx + 590, 880, 26, (17, 24, 39), (34, 197, 94), 4)
                draw_pill(d, sx + 295, 245, sc["digest_badge"], F(22), 28, 10, 22, (16, 65, 48), (34, 197, 94), (74, 222, 128), 2)
                d.text((sx + 44, 330), sc["digest_title"], font=F(32), fill=(255, 255, 255))
                d.line([(sx + 44, 385), (sx + 546, 385)], fill=(51, 65, 85), width=2)
                for i, row in enumerate(sc["digest_rows"]):
                    ry = 420 + i * 76
                    d.text((sx + 44, ry), row["k"], font=F(26, False), fill=(148, 163, 184))
                    bb = d.textbbox((0, 0), row["v"], font=F(28))
                    d.text((sx + 546 - (bb[2] - bb[0]), ry), row["v"], font=F(28), fill=tuple(row["color"]))
                enc.stdin.write(im.tobytes())

        # --- TEMPLATE 7: PRICE ANCHOR CTA ---
        elif stype == "price_anchor_cta":
            t_slash, t_offer, t_cta = vd * 0.14, vd * 0.27, vd * 0.58
            sfx_events.extend([("thud", t0 + t_slash), ("chime", t0 + t_offer), ("chime", t0 + t_cta)])
            for f in range(n_frames):
                t = f / FPS
                im = base_bg.copy()
                d = ImageDraw.Draw(im)
                draw_centered(d, W // 2, 75, sc["headline"], F(54), (255, 255, 255))
                lx = int(lerp(-350, 500, ease_out(t / 0.45)))
                draw_card(d, lx - 330, 210, lx + 330, 620, 28, (35, 18, 26), (185, 28, 28), 3)
                draw_centered(d, lx, 265, sc["legacy_label"], F(26), (252, 165, 165))
                draw_centered(d, lx, 345, sc["legacy_price"], F(82), (248, 113, 113))
                draw_centered(d, lx, 480, sc["legacy_sub"], F(28, False), (203, 213, 225))
                if t >= t_slash:
                    ps = ease_out((t - t_slash) / 0.35)
                    d.line([(lx - 260, 440), (int(lerp(lx - 260, lx + 260, ps)), int(lerp(440, 340, ps)))], fill=(239, 68, 68), width=14)
                if t >= t_offer:
                    rx = int(lerp(2250, 1380, ease_back((t - t_offer) / 0.45)))
                    draw_card(d, rx - 370, 200, rx + 370, 630, 28, (14, 38, 34), (34, 197, 94), 5)
                    draw_pill(d, rx, 240, sc["offer_badge"], F(22), 26, 8, 22, (16, 65, 48), (34, 197, 94), (74, 222, 128), 2)
                    draw_centered(d, rx, 325, sc["offer_price"], F(96), (74, 222, 128))
                    draw_centered(d, rx, 465, sc["offer_sub1"], F(28, False), (226, 232, 240))
                    draw_centered(d, rx, 530, sc["offer_sub2"], F(26), (148, 163, 184))
                if t >= t_cta:
                    cy = int(lerp(1160, 720, ease_back((t - t_cta) / 0.45)))
                    draw_pill(d, W // 2, cy, sc["promo_pill"], F(42), 54, 20, 22, (16, 65, 48), (34, 197, 94), (74, 222, 128), 4)
                    draw_pill(d, W // 2, cy + 125, sc["url_pill"], F(36), 54, 18, 18, (37, 99, 235), (96, 165, 250), (255, 255, 255), 3)
                    draw_centered(d, W // 2, cy + 235, sc["footer"], F(24, False), (148, 163, 184))
                enc.stdin.write(im.tobytes())

    enc.stdin.close()
    enc.wait()

    audio_wav = cache_dir / "master_audio.wav"
    mix_master_audio(scene_starts, total_dur, vo_dir, sfx_events, audio_wav)

    subprocess.run([
        "ffmpeg", "-y", "-i", str(vid_only), "-i", str(audio_wav),
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", str(out_mp4)
    ], stderr=subprocess.DEVNULL, check=True)
    print(f"✅ Rendered: {out_mp4} ({out_mp4.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python3 tools/ad-studio/engine.py <campaign.json>")
        sys.exit(1)
    render_campaign(sys.argv[1])
