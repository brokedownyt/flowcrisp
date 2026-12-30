#!/usr/bin/env python3
# Kaggle T4 kernel: renders the picture (no sound, no captions) at 1080x1920 30 fps. scripts/finish.py adds captions and sound.
import os, shutil, subprocess, threading, time
from pathlib import Path
def dog(): time.sleep(28*60); print('WATCHDOG', flush=True); os._exit(124)
threading.Thread(target=dog, daemon=True).start()
def run(c, check=True, **k):
    print('>>>', c, flush=True); r = subprocess.run(c, shell=True, executable='/bin/bash', **k)
    if check and r.returncode: raise SystemExit(f'failed: {c}')
    return r.returncode
DS = next(Path(r) for r, d, f in os.walk('/kaggle/input') if 'nv_gl.sh' in f)
run(f'bash {DS}/nv_gl.sh', check=False)
if run("node -v 2>/dev/null | grep -q '^v22\\.'", check=False): run('curl -fsSL https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz | tar -xJ -C /usr/local --strip-components=1')
if run('which google-chrome-stable', check=False): run('apt-get update -qq && curl -fsSL https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb -o /tmp/c.deb && apt-get install -y -qq /tmp/c.deb >/dev/null 2>&1')
S = Path('/tmp/studio'); src = next(Path(r) for r, d, f in os.walk(DS) if 'render_colab.mjs' in f); shutil.copytree(src, S)
f = S/'render_colab.mjs'; f.write_text(f.read_text().replace('captions: true }', 'captions: false }'))   # captions are burned in later by finish.py
env = {**os.environ, 'CHROME_PATH': shutil.which('google-chrome-stable'), 'STUDIO_DIR': str(S), 'RENDER_FPS': '30', 'RENDER_Q': 's=1&sm=4096', 'RENDER_RATE': '26000000', 'RENDER_FROM': '0', 'RENDER_TO': '51.3', 'OUT_MP4': '/kaggle/working/raw_v3.mp4'}
run('node render_colab.mjs mehendi-competition', cwd=S, env=env)
print('ALL_DONE', flush=True)
