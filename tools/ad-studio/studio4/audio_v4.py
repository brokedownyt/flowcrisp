#!/usr/bin/env python3
"""
FlowCrisp Ad Studio v4.0 — Real Studio Audio Engine
- Generates per-scene ElevenLabs VO (1.0x natural speed, safe start/end silence trim)
- Generates REAL studio BGM & tactile UI Foley SFX via ElevenLabs Sound Generation API (/v1/sound-generation)
- Mixes all stems with smooth sidechain VO ducking and broadcast limiter (-1.5 dBTP)
"""
import json
import os
import subprocess
import sys
import urllib.request
from pathlib import Path

SR = 44100


def ffprobe_dur(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ]).decode().strip()
    return float(out)


def eleven_sound_gen(prompt: str, duration_s: float, out_mp3: Path, api_key: str, prompt_influence: float = 0.55):
    if out_mp3.exists() and out_mp3.stat().st_size > 2000:
        return
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/sound-generation",
        data=json.dumps({
            "text": prompt,
            "duration_seconds": duration_s,
            "prompt_influence": prompt_influence,
        }).encode(),
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        out_mp3.write_bytes(resp.read())
    print(f"  [SFX/BGM] Generated {out_mp3.name} ({out_mp3.stat().st_size // 1024} KB)")


def generate_vos(cfg: dict, vo_dir: Path, api_key: str) -> list[dict]:
    vo_dir.mkdir(parents=True, exist_ok=True)
    v = cfg["voiceover"]
    timeline = []
    cur_t = 0.0

    for sc in cfg["scenes"]:
        sid = sc["id"]
        mp3 = vo_dir / f"vo_{sid}.mp3"
        wav = vo_dir / f"vo_{sid}.wav"
        if not mp3.exists():
            req = urllib.request.Request(
                f"https://api.elevenlabs.io/v1/text-to-speech/{v['voice_id']}",
                data=json.dumps({
                    "text": sc["vo_text"],
                    "model_id": v.get("model_id", "eleven_multilingual_v2"),
                    "voice_settings": {
                        "stability": v.get("stability", 0.48),
                        "similarity_boost": v.get("similarity_boost", 0.80),
                        "style": v.get("style", 0.22),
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
                "-af", "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.08:start_threshold=-45dB,areverse",
                "-ar", str(SR), "-ac", "1", str(wav)
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        vo_dur = ffprobe_dur(wav)
        pad_before = float(sc.get("pad_before", 0.12))
        pad_after = float(sc.get("pad_after", 0.28))
        # Ensure visual-rich scenes have enough breathing room
        min_durs = {
            "tab_whip": 3.4,
            "linear_words": 2.6,
            "cursor_unveil": 2.6,
            "social_macro": 6.2,
            "yt_approve_morph": 4.2,
            "whatsapp_split": 6.4,
            "mcp_keycap_macro": 7.4,
            "beta_editorial": 3.8,
            "minimal_outro": 3.2,
        }
        scene_dur = max(pad_before + vo_dur + pad_after, min_durs.get(sc["type"], 2.5))
        timeline.append({
            "id": sid,
            "type": sc["type"],
            "start": round(cur_t, 4),
            "duration": round(scene_dur, 4),
            "vo_start": round(cur_t + pad_before, 4),
            "vo_dur": round(vo_dur, 4),
            "wav": str(wav),
        })
        cur_t += scene_dur
        print(f"  [VO {sid}] {vo_dur:.2f}s -> scene {scene_dur:.2f}s @ {timeline[-1]['start']:.2f}s ({sc['type']})")

    return timeline


def build_real_sfx_bank(sfx_dir: Path, api_key: str) -> dict[str, Path]:
    sfx_dir.mkdir(parents=True, exist_ok=True)
    specs = {
        "bgm": (
            "Minimalist modern Apple and Linear style electronic SaaS product launch background music, "
            "sleek warm analog bass pulse, soft crisp percussion, clean futuristic luxury tech vibe, instrumental, no vocals",
            22.0,
            0.65,
        ),
        "whip": ("Short crisp silk air whip whoosh UI transition sound effect, subtle minimal studio", 0.6, 0.7),
        "keycap": ("Crisp tactile MacBook mechanical keyboard key press double tap click, studio foley", 0.5, 0.75),
        "click": ("Soft minimal modern UI glass mouse click tap sound effect, subtle", 0.5, 0.75),
        "chime": ("Subtle warm Apple style minimal UI confirmation success chime, clean and understated", 0.9, 0.7),
        "bass": ("Clean deep minimal cinematic sub bass drop impact for sleek tech logo reveal", 1.2, 0.7),
    }
    bank = {}
    for k, (prompt, dur, infl) in specs.items():
        p = sfx_dir / f"{k}.mp3"
        eleven_sound_gen(prompt, dur, p, api_key, infl)
        bank[k] = p
    return bank


def mix_master_v4(timeline: list[dict], total_dur: float, bank: dict[str, Path], out_master: Path):
    # Loop BGM smoothly to cover total_dur + fade in/out
    bgm_loop = out_master.parent / "bgm_loop.wav"
    subprocess.run([
        "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(bank["bgm"]),
        "-t", f"{total_dur + 0.4:.3f}",
        "-af", f"afade=t=in:st=0:d=0.6,afade=t=out:st={max(0.5, total_dur - 1.2):.3f}:d=1.2,volume=0.32",
        "-ar", str(SR), "-ac", "2", str(bgm_loop)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # Collect frame-exact SFX events (kind, time_sec, vol)
    events: list[tuple[str, float, float]] = []
    for sc in timeline:
        t0, dur, st = sc["start"], sc["duration"], sc["type"]
        if st == "tab_whip":
            events += [("whip", t0 + 0.35, 0.45), ("whip", t0 + 0.85, 0.50), ("whip", t0 + 1.45, 0.55), ("bass", t0 + dur * 0.72, 0.55)]
        elif st == "linear_words":
            events += [("click", t0 + 0.12, 0.45), ("whip", t0 + dur * 0.76, 0.55)]
        elif st == "cursor_unveil":
            events += [("click", t0 + dur * 0.22, 0.55), ("chime", t0 + dur * 0.26, 0.45), ("whip", t0 + dur * 0.62, 0.42)]
        elif st == "social_macro":
            events += [("click", t0 + dur * 0.24, 0.55), ("click", t0 + dur * 0.62, 0.55), ("chime", t0 + dur * 0.66, 0.45)]
        elif st == "yt_approve_morph":
            events += [("whip", t0 + dur * 0.38, 0.45), ("click", t0 + dur * 0.68, 0.60), ("chime", t0 + dur * 0.72, 0.55)]
        elif st == "whatsapp_split":
            events += [("click", t0 + dur * 0.20, 0.50), ("chime", t0 + dur * 0.68, 0.52), ("click", t0 + dur * 0.82, 0.50)]
        elif st == "mcp_keycap_macro":
            events += [("keycap", t0 + dur * 0.16, 0.72), ("whip", t0 + dur * 0.22, 0.45), ("keycap", t0 + dur * 0.38, 0.45), ("click", t0 + dur * 0.74, 0.55), ("chime", t0 + dur * 0.80, 0.58)]
        elif st == "beta_editorial":
            events += [("click", t0 + 0.10, 0.45), ("chime", t0 + dur * 0.55, 0.42)]
        elif st == "minimal_outro":
            events += [("bass", t0 + 0.08, 0.52), ("chime", t0 + 0.20, 0.45)]

    inputs = ["-i", str(bgm_loop)]
    f_parts = []
    # Add VO inputs
    vo_labels = []
    idx = 1
    for sc in timeline:
        inputs.extend(["-i", sc["wav"]])
        ms = int(round(sc["vo_start"] * 1000))
        lbl = f"vo{idx}"
        f_parts.append(f"[{idx}:a]adelay={ms}|{ms},volume=1.35[{lbl}]")
        vo_labels.append(f"[{lbl}]")
        idx += 1

    # Add SFX inputs
    sfx_labels = []
    for kind, ts, vol in events:
        inputs.extend(["-i", str(bank[kind])])
        ms = max(0, int(round(ts * 1000)))
        lbl = f"sf{idx}"
        f_parts.append(f"[{idx}:a]aformat=channel_layouts=stereo,adelay={ms}|{ms},volume={vol:.2f}[{lbl}]")
        sfx_labels.append(f"[{lbl}]")
        idx += 1

    f_parts.append(f"{''.join(vo_labels)}amix=inputs={len(vo_labels)}:normalize=0,aformat=channel_layouts=stereo[vo_sum]")
    f_parts.append("[vo_sum]asplit=2[vo_main][vo_sc]")
    f_parts.append("[0:a][vo_sc]sidechaincompress=threshold=0.018:ratio=4.5:attack=30:release=220[bgm_duck]")
    f_parts.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:normalize=0,aformat=channel_layouts=stereo[sfx_sum]")
    f_parts.append("[bgm_duck][sfx_sum][vo_main]amix=inputs=3:normalize=0,alimiter=limit=0.84[mix]")

    subprocess.run([
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(f_parts),
        "-map", "[mix]", "-t", f"{total_dur:.3f}", "-ar", str(SR), "-ac", "2", str(out_master)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    cfg_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY is required")

    cfg = json.loads(cfg_path.read_text())
    print("Generating per-scene VO...")
    timeline = generate_vos(cfg, out_dir / "vo_cache", api_key)
    total_dur = sum(s["duration"] for s in timeline)
    print("Generating real ElevenLabs studio BGM & Foley SFX...")
    bank = build_real_sfx_bank(out_dir / "sfx_bank", api_key)
    master_wav = out_dir / "master_audio.wav"
    print(f"Mixing mastered Studio v4.0 audio ({total_dur:.2f}s)...")
    mix_master_v4(timeline, total_dur, bank, master_wav)
    meta = {
        "total_dur": round(total_dur, 4),
        "timeline": timeline,
        "master_audio": str(master_wav),
    }
    (out_dir / "timeline.json").write_text(json.dumps(meta, indent=2))
    print(f"✅ Studio v4.0 Audio Mastered: {master_wav} ({total_dur:.2f}s)")


if __name__ == "__main__":
    main()
