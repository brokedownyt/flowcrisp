"""Mixes voice, music and effects of a film on the same times as the picture.
Usage: python3 mix.py <work dir> <film> <lang> <out.wav>   Sounds: <work>/../snd/*.mp3, voice: <work>/../vo/<lang>/"""
import json, os, subprocess, sys, numpy as np
here = os.path.dirname(os.path.abspath(__file__)); work, film, lang, dst = sys.argv[1:5]; SR = 48000
snd, vo = f"{work}/../snd", f"{work}/../vo/{lang}"
js = f"""import {{timeline}} from '{here}/timeline.mjs';import fs from 'node:fs';const s=fs.readFileSync('{here}/films/{film}/film.js','utf8');
const g=Function('return '+s.match(/GAPS = (\\{{.*?\\}});/s)[1])(),c=Function('return '+s.match(/CUES = (\\{{.*?\\}} \\}});/s)[1])()['{lang}'];
const T=timeline(JSON.parse(fs.readFileSync('{vo}/words.json')),g);console.log(JSON.stringify({{end:T.end,lines:T.lines.map(l=>[l.s,l.e]),C:Object.fromEntries(Object.entries(c).map(([k,[i,j]])=>[k,T.w(i,j)]))}}))"""
T = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], check=True, capture_output=True, text=True).stdout); C = T["C"]; N = int((T["end"]) * SR)
def load(f):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], check=True, capture_output=True).stdout, np.float32).reshape(-1, 2).copy()
def put(bus, a, t, g=1.0, peak=None):
    """peak: put the loudest moment of the sound on t, not its start."""
    if peak: e = np.abs(a).max(1); t -= int(np.argmax(e)) / SR
    i = int(t * SR); a = a[max(0, -i):]; i = max(0, i); n = min(len(a), len(bus) - i)
    if n > 0: bus[i:i + n] += a[:n] * g
norm = lambda a, p=.8: a / max(1e-6, np.abs(a).max()) * p
voice, mus, fx = (np.zeros((N, 2), np.float32) for _ in range(3))
v = [load(f"{vo}/{i}.wav") for i in range(len(T["lines"]))]; ref = np.sqrt(np.mean(np.concatenate(v) ** 2))
for a, (s, e) in zip(v, T["lines"]): put(voice, a * (0.13 / ref), s)
S = {k[:-4]: norm(load(f"{snd}/{k}")) for k in os.listdir(snd) if k.endswith(".mp3")}
def cut(a, t0, t1, fi=.01, fo=.3):
    a = a[int(t0 * SR):int(t1 * SR)].copy(); n = np.arange(len(a)) / SR; return a * (np.minimum(1, n / fi) * np.minimum(1, (len(a) / SR - n) / fo))[:, None]
day0, wide = C["fc"] - .16, C["six"] - .2
plan = __import__("importlib.util").util.spec_from_file_location("snd", f"{here}/films/{film}/sound.py"); m = __import__("importlib.util").util.module_from_spec(plan); plan.loader.exec_module(m); m.sound(T, C, S, put, cut, mus, fx, day0, wide)
env = np.abs(voice).max(1); k = int(.03 * SR); env = np.sqrt(np.convolve(env ** 2, np.ones(k) / k, "same")); w = int(.18 * SR); duck = np.clip(env / .07, 0, 1); duck = np.convolve(duck, np.hanning(w) / np.hanning(w).sum(), "same")
mix = voice + mus * (1 - .62 * duck)[:, None] + fx * (1 - .25 * duck)[:, None]
n = np.arange(N) / SR; mix *= np.minimum(1, (T["end"] - n) / .12)[:, None]
raw = dst + ".raw.wav"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", raw], input=mix.astype(np.float32).tobytes(), check=True)
p = subprocess.run(["ffmpeg", "-i", raw, "-af", "loudnorm=I=-14:TP=-2:LRA=9:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(p[p.rindex("{"):])
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"loudnorm=I=-14:TP=-2:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", "-ar", str(SR), dst], check=True); os.remove(raw)
print(json.dumps({"end": round(T["end"], 2), "in": j["input_i"], "cues": {k: round(x, 2) for k, x in C.items()}}))
