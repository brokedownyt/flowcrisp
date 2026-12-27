#!/usr/bin/env python3
"""
FlowCrisp Ad Studio v2.0 — Audio Engine
Generates per-scene ElevenLabs VO (1.0x natural speed, cached),
synthesizes a modern 116 BPM SaaS launch synth BGM bed (sub-bass + warm pad + arp pluck + soft kick/hat),
adds frame-exact cinematic/UI SFX (whoosh, click, pop, chime),
and mixes everything with smooth VO ducking into a mastered WAV.
"""
import json
import math
import os
import random
import struct
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

SR = 44100


def ffprobe_dur(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


def generate_vos(cfg: dict, vo_dir: Path) -> list[dict]:
    vo_dir.mkdir(parents=True, exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    v = cfg["voiceover"]
    timeline = []
    cur_t = 0.0

    for sc in cfg["scenes"]:
        sid = sc["id"]
        wav = vo_dir / f"vo_{sid}.wav"
        mp3 = vo_dir / f"vo_{sid}.mp3"
        if not mp3.exists():
            if not api_key:
                raise RuntimeError("ELEVENLABS_API_KEY missing")
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{v['voice_id']}",
                data=json.dumps({
                    "text": sc["vo_text"],
                    "model_id": v.get("model_id", "eleven_multilingual_v2"),
                    "voice_settings": {
                        "stability": v.get("stability", 0.45),
                        "similarity_boost": v.get("similarity_boost", 0.78),
                        "style": v.get("style", 0.25),
                        "use_speaker_boost": True,
                    },
                }).encode(),
                headers={
                    "xi-api-key": api_key,
                    "Content-Type": "application/json",
                    "Accept": "audio/mpeg",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=60) as resp:
                mp3.write_bytes(resp.read())
        if not wav.exists():
            subprocess.run([
                "ffmpeg", "-y", "-i", str(mp3),
                "-af", "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,areverse",
                "-ar", str(SR), "-ac", "1", str(wav)
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        vo_dur = ffprobe_dur(wav)
        pad_before = float(sc.get("pad_before", 0.12))
        pad_after = float(sc.get("pad_after", 0.38))
        scene_dur = pad_before + vo_dur + pad_after
        timeline.append({
            "id": sid,
            "type": sc["type"],
            "start": round(cur_t, 4),
            "duration": round(scene_dur, 4),
            "vo_start": round(cur_t + pad_before, 4),
            "vo_dur": round(vo_dur, 4),
            "wav": str(wav),
            "captions": sc.get("captions", []),
            "caption_text": sc.get("caption_text", ""),
        })
        cur_t += scene_dur
        print(f"  [VO {sid}] {vo_dur:.2f}s (scene {scene_dur:.2f}s @ {timeline[-1]['start']:.2f}s)")

    return timeline


def synth_bgm_and_sfx(total_dur: float, timeline: list[dict], out_wav: Path, bpm: float = 116.0):
    """Synthesize upbeat modern Linear/Apple-style SaaS synth bed + UI SFX."""
    n_samples = int((total_dur + 0.5) * SR)
    bgm_l = [0.0] * n_samples
    bgm_r = [0.0] * n_samples

    beat = 60.0 / bpm
    step = beat / 4.0  # 16th note

    # Modern uplifting chord progression: Am9 -> Fmaj7 -> Cmaj9 -> G6 (in Hz)
    chords = [
        ([110.00, 164.81, 220.00, 261.63, 329.63, 392.00], 55.00),   # Am9 (A1 bass)
        ([87.31,  130.81, 174.61, 220.00, 261.63, 329.63], 43.65),   # Fmaj7 (F1 bass)
        ([130.81, 196.00, 261.63, 329.63, 392.00, 493.88], 65.41),   # Cmaj9 (C2 bass)
        ([98.00,  146.83, 196.00, 246.94, 293.66, 329.63], 49.00),   # G6 (G1 bass)
    ]
    arp_pattern = [0, 2, 3, 5, 4, 3, 2, 4, 1, 3, 4, 5, 3, 2, 4, 2]

    # 1. Lush warm pad + gentle sidechain pump on every beat
    bar_dur = beat * 4.0
    for i in range(n_samples):
        t = i / SR
        if t > total_dur:
            break
        # Smooth fade-in and fade-out
        env_master = min(1.0, t / 0.8) * min(1.0, max(0.0, (total_dur - t) / 1.2))
        bar_idx = int(t / bar_dur) % len(chords)
        notes, bass_f = chords[bar_idx]
        beat_phase = (t % beat) / beat
        sidechain = 0.52 + 0.48 * (1.0 - math.exp(-beat_phase * 5.5))

        # Warm detuned pad (top 3 notes)
        pad_l = 0.0
        pad_r = 0.0
        for idx, nf in enumerate(notes[2:5]):
            p1 = math.sin(2 * math.pi * nf * t)
            p2 = math.sin(2 * math.pi * (nf * 1.003) * t + idx)
            p3 = math.sin(2 * math.pi * (nf * 0.997) * t + idx * 0.7)
            pad_l += (p1 + 0.6 * p2) * 0.032
            pad_r += (p1 + 0.6 * p3) * 0.032

        # Deep warm sub-bass pulse
        sub = math.sin(2 * math.pi * bass_f * t) * 0.14 + math.sin(2 * math.pi * (bass_f * 2) * t) * 0.04
        sub *= sidechain

        bgm_l[i] += (pad_l * sidechain + sub) * env_master
        bgm_r[i] += (pad_r * sidechain + sub) * env_master

    # 2. Crisp 16th-note plucky synth arpeggio (panned gently L/R)
    n_steps = int(total_dur / step)
    for s_idx in range(n_steps):
        ts = s_idx * step
        bar_idx = int(ts / bar_dur) % len(chords)
        notes, _ = chords[bar_idx]
        nf = notes[arp_pattern[s_idx % len(arp_pattern)]] * 2.0
        pan = 0.35 if (s_idx % 2 == 0) else 0.65
        st = int(ts * SR)
        cnt = int(0.16 * SR)
        env_m = min(1.0, ts / 0.8) * min(1.0, max(0.0, (total_dur - ts) / 1.2))
        for k in range(cnt):
            if st + k >= n_samples:
                break
            tk = k / SR
            env = math.exp(-tk * 24.0) * (1.0 - math.exp(-tk * 350.0))
            sig = (math.sin(2 * math.pi * nf * tk) + 0.35 * math.sin(2 * math.pi * nf * 2.0 * tk)) * env * 0.065 * env_m
            bgm_l[st + k] += sig * (1.0 - pan) * 1.4
            bgm_r[st + k] += sig * pan * 1.4

    # 3. Soft electronic kick on every beat + crisp hat on off-beats
    rng = random.Random(42)
    n_beats = int(total_dur / beat)
    for b_idx in range(n_beats):
        tb = b_idx * beat
        env_m = min(1.0, tb / 0.6) * min(1.0, max(0.0, (total_dur - tb) / 1.2))
        st = int(tb * SR)
        cnt = int(0.14 * SR)
        for k in range(cnt):
            if st + k >= n_samples:
                break
            tk = k / SR
            f_kick = 115.0 * math.exp(-tk * 28.0) + 42.0
            sig = math.sin(2 * math.pi * f_kick * tk) * math.exp(-tk * 18.0) * 0.16 * env_m
            bgm_l[st + k] += sig
            bgm_r[st + k] += sig
        # Off-beat crisp hat
        th = tb + beat * 0.5
        if th < total_dur - 0.5:
            sth = int(th * SR)
            cnth = int(0.04 * SR)
            for k in range(cnth):
                if sth + k >= n_samples:
                    break
                tk = k / SR
                sig = (rng.random() * 2 - 1) * math.exp(-tk * 95.0) * 0.025 * env_m
                bgm_l[sth + k] += sig
                bgm_r[sth + k] += sig

    # 4. Frame-exact Cinematic & UI SFX
    def add_whoosh(t0, amp=0.14):
        st, cnt = int(t0 * SR), int(0.32 * SR)
        lp = 0.0
        for k in range(cnt):
            if 0 <= st + k < n_samples:
                p = k / cnt
                env = math.sin(math.pi * p) ** 1.4
                lp = 0.88 * lp + 0.12 * (rng.random() * 2 - 1)
                sig = lp * env * amp
                bgm_l[st + k] += sig
                bgm_r[st + k] += sig

    def add_click(t0, amp=0.18):
        st, cnt = int(t0 * SR), int(0.045 * SR)
        for k in range(cnt):
            if 0 <= st + k < n_samples:
                tk = k / SR
                sig = math.sin(2 * math.pi * (1400 - 600 * tk / 0.045) * tk) * math.exp(-tk * 85.0) * amp
                bgm_l[st + k] += sig
                bgm_r[st + k] += sig

    def add_chime(t0, amp=0.12):
        for j, freq in enumerate([587.33, 880.0, 1174.66]):
            st, cnt = int((t0 + j * 0.055) * SR), int(0.32 * SR)
            for k in range(cnt):
                if 0 <= st + k < n_samples:
                    tk = k / SR
                    sig = math.sin(2 * math.pi * freq * tk) * math.exp(-tk * 10.5) * amp
                    bgm_l[st + k] += sig
                    bgm_r[st + k] += sig

    for idx, sc in enumerate(timeline):
        t0, dur = sc["start"], sc["duration"]
        if idx > 0:
            add_whoosh(max(0.0, t0 - 0.14))
        if sc["type"] == "hook_chaos":
            add_click(t0 + dur * 0.14, 0.14)
            add_click(t0 + dur * 0.32, 0.14)
            add_click(t0 + dur * 0.52, 0.14)
            add_whoosh(t0 + dur * 0.80, 0.16)
        elif sc["type"] == "brand_reveal":
            add_chime(t0 + dur * 0.12, 0.14)
            add_click(t0 + dur * 0.44, 0.12)
            add_click(t0 + dur * 0.62, 0.12)
            add_click(t0 + dur * 0.78, 0.12)
        elif sc["type"] == "hook_explode":
            add_whoosh(t0 + dur * 0.42, 0.18)
            add_chime(t0 + dur * 0.50, 0.13)
        elif sc["type"] == "demo_social":
            add_click(t0 + dur * 0.22)
            add_click(t0 + dur * 0.52)
            add_chime(t0 + dur * 0.58, 0.11)
            add_click(t0 + dur * 0.80)
            add_chime(t0 + dur * 0.84, 0.11)
        elif sc["type"] == "demo_whatsapp":
            add_click(t0 + dur * 0.26)
            add_chime(t0 + dur * 0.48, 0.11)
            add_click(t0 + dur * 0.72)
            add_chime(t0 + dur * 0.78, 0.12)
        elif sc["type"] == "demo_mcp":
            add_click(t0 + dur * 0.36)
            add_click(t0 + dur * 0.56)
            add_chime(t0 + dur * 0.76, 0.12)
        elif sc["type"] == "kinetic_hook":
            add_click(t0 + dur * 0.04, 0.22)
            add_click(t0 + dur * 0.30, 0.22)
            add_click(t0 + dur * 0.58, 0.22)
            add_whoosh(t0 + dur * 0.84, 0.22)
        elif sc["type"] == "core_launch":
            add_chime(t0 + dur * 0.10, 0.16)
            add_click(t0 + dur * 0.45, 0.14)
            add_click(t0 + dur * 0.62, 0.14)
            add_click(t0 + dur * 0.78, 0.14)
        elif sc["type"] == "macro_projects":
            add_click(t0 + dur * 0.32, 0.20)
            add_chime(t0 + dur * 0.38, 0.14)
        elif sc["type"] == "macro_calendar":
            add_click(t0 + dur * 0.36, 0.20)
            add_chime(t0 + dur * 0.40, 0.14)
            add_whoosh(t0 + dur * 0.54, 0.16)
            add_click(t0 + dur * 0.76, 0.20)
            add_chime(t0 + dur * 0.80, 0.15)
        elif sc["type"] == "macro_whatsapp_blast":
            add_click(t0 + dur * 0.24, 0.20)
            add_chime(t0 + dur * 0.62, 0.14)
        elif sc["type"] == "macro_whatsapp_ai":
            add_click(t0 + dur * 0.18, 0.16)
            add_chime(t0 + dur * 0.58, 0.16)
        elif sc["type"] == "mcp_energy":
            add_click(t0 + dur * 0.32, 0.18)
            add_click(t0 + dur * 0.52, 0.18)
            add_chime(t0 + dur * 0.72, 0.16)
        elif sc["type"] == "cta_finale":
            add_chime(t0 + dur * 0.20, 0.16)

    # Write stereo 16-bit WAV
    with wave.open(str(out_wav), "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        frames = bytearray()
        for i in range(n_samples):
            l = max(-32767, min(32767, int(bgm_l[i] * 32767)))
            r = max(-32767, min(32767, int(bgm_r[i] * 32767)))
            frames += struct.pack("<hh", l, r)
        wf.writeframes(frames)


def mix_master(timeline: list[dict], bgm_wav: Path, out_master: Path):
    inputs = ["-i", str(bgm_wav)]
    f_parts = ["[0:a]volume=0.38[bgm]"]
    vo_labels = []
    for idx, sc in enumerate(timeline):
        inputs.extend(["-i", sc["wav"]])
        delay_ms = int(round(sc["vo_start"] * 1000))
        lbl = f"v{idx}"
        f_parts.append(f"[{idx+1}:a]adelay={delay_ms}|{delay_ms},volume=1.35[{lbl}]")
        vo_labels.append(f"[{lbl}]")

    f_parts.append(f"{''.join(vo_labels)}amix=inputs={len(vo_labels)}:normalize=0,aformat=channel_layouts=stereo[vo_sum]")
    f_parts.append("[vo_sum]asplit=2[vo_main][vo_sc]")
    # Smooth sidechain ducking: lower BGM under VO automatically
    f_parts.append("[bgm][vo_sc]sidechaincompress=threshold=0.02:ratio=4.5:attack=35:release=220[bgm_ducked]")
    f_parts.append("[bgm_ducked][vo_main]amix=inputs=2:normalize=0,alimiter=limit=0.95[mix]")

    subprocess.run([
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(f_parts),
        "-map", "[mix]", "-ar", str(SR), "-ac", "2", str(out_master)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    cfg_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    cfg = json.loads(cfg_path.read_text())
    vo_dir = out_dir / "vo_cache"
    timeline = generate_vos(cfg, vo_dir)
    total_dur = sum(s["duration"] for s in timeline)
    bgm_wav = out_dir / "bgm_sfx.wav"
    master_wav = out_dir / "master_audio.wav"
    bpm = float(cfg.get("bpm", 116.0))
    print(f"Synthesizing {bpm:.0f} BPM modern tech BGM + UI SFX ({total_dur:.2f}s)...")
    synth_bgm_and_sfx(total_dur, timeline, bgm_wav, bpm=bpm)
    print("Mixing mastered stereo track with VO sidechain ducking...")
    mix_master(timeline, bgm_wav, master_wav)
    meta = {
        "total_dur": round(total_dur, 4),
        "timeline": timeline,
        "master_audio": str(master_wav),
    }
    (out_dir / "timeline.json").write_text(json.dumps(meta, indent=2))
    print(f"✅ Audio ready: {master_wav} ({total_dur:.2f}s)")


if __name__ == "__main__":
    main()
