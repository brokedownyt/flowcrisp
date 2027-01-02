"""Speaks the lines of a film with ElevenLabs, one file per line, and keeps the time of every word.
Usage: python3 voice.py films/<film>/lines.json <lang> <out dir>   (a line already on disk is not bought again)"""
import base64, json, os, re, subprocess, sys, urllib.request
src, lang, out = sys.argv[1:4]
cfg = json.load(open(src))[lang]; os.makedirs(out, exist_ok=True)
words_all, spent = [], 0
for i, line in enumerate(cfg["lines"]):
    raw, meta = f"{out}/{i}.mp3", f"{out}/{i}.json"
    if not (os.path.exists(meta) and json.load(open(meta))["say"] == line["say"]):
        body = {"text": line["say"], "model_id": cfg["model"], "voice_settings": {**cfg["settings"], "use_speaker_boost": True}}
        if i: body["previous_text"] = cfg["lines"][i - 1]["say"]
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice']}/with-timestamps?output_format=mp3_44100_192", data=json.dumps(body).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "content-type": "application/json"})
        r = json.load(urllib.request.urlopen(req, timeout=90)); spent += len(line["say"])
        open(raw, "wb").write(base64.b64decode(r["audio_base64"])); a = r["alignment"]
        json.dump({"say": line["say"], "ch": a["characters"], "s": a["character_start_times_seconds"], "e": a["character_end_times_seconds"]}, open(meta, "w"), ensure_ascii=False)
    m = json.load(open(meta)); words, cur = [], None
    for ch, s, e in zip(m["ch"], m["s"], m["e"]):
        if ch.isspace(): cur = None; continue
        if cur is None: cur = {"w": "", "s": s, "e": e}; words.append(cur)
        cur["w"] += ch; cur["e"] = e
    t0 = max(0, words[0]["s"] - 0.03); t1 = words[-1]["e"] + 0.12   # only the silence at both ends goes, never a pause inside
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"atrim={t0}:{t1},asetpts=N/SR/TB,afade=t=in:d=0.01,areverse,afade=t=in:d=0.06,areverse", "-ar", "48000", "-ac", "1", f"{out}/{i}.wav"], check=True)
    for w in words: w["s"] = round(w["s"] - t0, 3); w["e"] = round(w["e"] - t0, 3)
    words_all.append({"dur": round(t1 - t0, 3), "words": words, "show": line.get("show", line["say"])})
json.dump(words_all, open(f"{out}/words.json", "w"), ensure_ascii=False, indent=0)
print(lang, "characters bought:", spent, "| seconds:", [w["dur"] for w in words_all], "sum", round(sum(w["dur"] for w in words_all), 1))
