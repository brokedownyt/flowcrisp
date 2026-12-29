#!/usr/bin/env python3
"""
FlowCrisp Ad Studio v5.0 — Enterprise Flagship Audio Engine
- Per-scene ElevenLabs VO (Eric, eleven_multilingual_v2, 1.0x natural speed, safe start/end trim)
- Reuses cached ElevenLabs Sound Generation BGM & Foley SFX bank (or generates if missing)
- Frame-exact SFX cues for all 12 Studio v5.0 scenes + smooth sidechain VO ducking + limiter
"""
import json
import os
import shutil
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

    min_durs = {
        "tab_whip": 3.4,
        "linear_words": 4.2,
        "sidebar_unveil": 5.2,
        "social_macro": 6.2,
        "wa_health_hero": 6.4,
        "ai_template_studio": 6.8,
        "broadcast_funnel_retarget": 6.0,
        "visual_flow_builder": 6.6,
        "team_inbox_crm": 6.2,
        "mcp_keycap_macro": 7.0,
        "beta_editorial": 5.0,
        "minimal_outro": 4.0,
    }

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
                        "style": v.get("style", 0.24),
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
        pad_after = float(sc.get("pad_after", 0.30))
        scene_dur = max(pad_before + vo_dur + pad_after, min_durs.get(sc["type"], 3.5))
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
    # Reuse Studio v4's ElevenLabs generated SFX bank if already cached to save API quota & time
    v4_bank = sfx_dir.parent.parent / "flowcrisp-studio-v4" / "sfx_bank"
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
        v4_p = v4_bank / f"{k}.mp3"
        if not p.exists() and v4_p.exists() and v4_p.stat().st_size > 2000:
            shutil.copy2(v4_p, p)
        else:
            eleven_sound_gen(prompt, dur, p, api_key, infl)
        bank[k] = p
    return bank


def mix_master_v5(timeline: list[dict], total_dur: float, bank: dict[str, Path], out_master: Path):
    bgm_loop = out_master.parent / "bgm_loop.wav"
    subprocess.run([
        "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(bank["bgm"]),
        "-t", f"{total_dur + 0.4:.3f}",
        "-af", f"afade=t=in:st=0:d=0.6,afade=t=out:st={max(0.5, total_dur - 1.4):.3f}:d=1.4,volume=0.30",
        "-ar", str(SR), "-ac", "2", str(bgm_loop)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    events: list[tuple[str, float, float]] = []
    for sc in timeline:
        t0, dur, st = sc["start"], sc["duration"], sc["type"]
        if st == "tab_whip":
            events += [("whip", t0 + 0.35, 0.45), ("whip", t0 + 0.85, 0.50), ("whip", t0 + 1.45, 0.55), ("bass", t0 + dur * 0.72, 0.55)]
        elif st == "linear_words":
            events += [("click", t0 + 0.15, 0.45), ("whip", t0 + dur * 0.78, 0.52)]
        elif st == "sidebar_unveil":
            events += [("click", t0 + dur * 0.22, 0.52), ("chime", t0 + dur * 0.30, 0.42), ("click", t0 + dur * 0.65, 0.48)]
        elif st == "social_macro":
            events += [("whip", t0 + 0.08, 0.45), ("click", t0 + dur * 0.42, 0.50), ("chime", t0 + dur * 0.72, 0.48)]
        elif st == "wa_health_hero":
            events += [("bass", t0 + 0.06, 0.55), ("chime", t0 + dur * 0.35, 0.45), ("click", t0 + dur * 0.70, 0.42)]
        elif st == "ai_template_studio":
            events += [("keycap", t0 + dur * 0.18, 0.55), ("click", t0 + dur * 0.44, 0.52), ("chime", t0 + dur * 0.68, 0.52)]
        elif st == "broadcast_funnel_retarget":
            events += [("whip", t0 + 0.10, 0.42), ("click", t0 + dur * 0.62, 0.55), ("chime", t0 + dur * 0.74, 0.50)]
        elif st == "visual_flow_builder":
            events += [("click", t0 + dur * 0.20, 0.45), ("click", t0 + dur * 0.45, 0.45), ("chime", t0 + dur * 0.76, 0.48)]
        elif st == "team_inbox_crm":
            events += [("whip", t0 + 0.08, 0.42), ("click", t0 + dur * 0.48, 0.50), ("chime", t0 + dur * 0.75, 0.48)]
        elif st == "mcp_keycap_macro":
            events += [("keycap", t0 + dur * 0.14, 0.62), ("keycap", t0 + dur * 0.34, 0.45), ("click", t0 + dur * 0.58, 0.50), ("chime", t0 + dur * 0.78, 0.55)]
        elif st == "beta_editorial":
            events += [("bass", t0 + 0.08, 0.55), ("chime", t0 + dur * 0.45, 0.45)]
        elif st == "minimal_outro":
            events += [("bass", t0 + 0.10, 0.60), ("chime", t0 + dur * 0.45, 0.45)]

    inputs = ["-i", str(bgm_loop)]
    filter_parts = []
    vo_labels = []
    sfx_labels = []
    idx = 1

    for i, sc in enumerate(timeline):
        inputs += ["-i", sc["wav"]]
        delay_ms = int(round(sc["vo_start"] * 1000))
        lbl = f"v{i}"
        filter_parts.append(
            f"[{idx}:a]aresample={SR},aformat=channel_layouts=stereo,"
            f"highpass=f=85,equalizer=f=3200:t=q:w=1.2:g=1.8,"
            f"adelay={delay_ms}|{delay_ms},volume=1.18[{lbl}]"
        )
        vo_labels.append(f"[{lbl}]")
        idx += 1

    for j, (kind, ts, vol) in enumerate(events):
        inputs += ["-i", str(bank[kind])]
        delay_ms = int(round(ts * 1000))
        lbl = f"s{j}"
        filter_parts.append(
            f"[{idx}:a]aresample={SR},aformat=channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms},volume={vol:.2f}[{lbl}]"
        )
        sfx_labels.append(f"[{lbl}]")
        idx += 1

    filter_parts.append(f"{''.join(vo_labels)}amix=inputs={len(vo_labels)}:duration=longest:normalize=0[vo_bus]")
    filter_parts.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:duration=longest:normalize=0[sfx_bus]")
    filter_parts.append("[vo_bus]asplit=2[vo_sc][vo_out]")
    filter_parts.append("[0:a][vo_sc]sidechaincompress=threshold=0.02:ratio=5.0:attack=25:release=320[bgm_duck]")
    filter_parts.append("[bgm_duck][sfx_bus][vo_out]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.88:attack=5:release=50[master]")

    subprocess.run([
        "ffmpeg", "-y", *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[master]",
        "-t", f"{total_dur:.3f}",
        "-ar", str(SR), "-ac", "2", str(out_master)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"  [AUDIO] Master v5.0 ready: {out_master.name} ({total_dur:.2f}s)")


def main():
    if len(sys.argv) < 3:
        print("Usage: audio_v5.py <campaign.json> <cache_dir>")
        sys.exit(1)
    api_key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY not set")
    cfg = json.loads(Path(sys.argv[1]).read_text())
    cache_dir = Path(sys.argv[2])
    cache_dir.mkdir(parents=True, exist_ok=True)

    timeline = generate_vos(cfg, cache_dir / "vo_cache", api_key)
    total_dur = round(sum(s["duration"] for s in timeline), 4)
    bank = build_real_sfx_bank(cache_dir / "sfx_bank", api_key)
    master = cache_dir / "master_audio.wav"
    mix_master_v5(timeline, total_dur, bank, master)

    out_meta = {
        "slug": cfg["slug"],
        "total_dur": total_dur,
        "master_audio": str(master),
        "timeline": timeline,
    }
    (cache_dir / "timeline.json").write_text(json.dumps(out_meta, indent=2))
    print(f"  [TIMELINE] Saved {cache_dir / 'timeline.json'} ({total_dur:.2f}s, {len(timeline)} scenes)")


if __name__ == "__main__":
    main()
