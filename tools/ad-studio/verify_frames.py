#!/usr/bin/env python3
"""
Visual QA Gate for FlowCrisp Ad Studio.
Extracts a timestamped 3x3 QA contact sheet from any rendered MP4 so every scene
is visually verified for contrast, alignment, and clip-to-voice match before publishing.

Usage:
    python3 tools/ad-studio/verify_frames.py tools/ad-studio/output/my-ad.mp4
"""

import sys
import subprocess
from pathlib import Path


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 tools/ad-studio/verify_frames.py <video.mp4>")
        sys.exit(1)
    mp4 = Path(sys.argv[1]).resolve()
    if not mp4.exists():
        print(f"File not found: {mp4}")
        sys.exit(1)

    probe = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height:format=duration",
        "-of", "csv=p=0", str(mp4)
    ]).decode().strip().splitlines()
    w, h = [int(x) for x in probe[0].split(",")[:2]]
    dur = float(probe[-1].split(",")[0])
    step = max(1, int(dur / 9))
    tile_w = 360 if h > w else 640
    out_jpg = mp4.with_name(f"{mp4.stem}_qa_sheet.jpg")

    subprocess.run([
        "ffmpeg", "-y", "-i", str(mp4),
        "-vf", f"fps=1/{step},scale={tile_w}:-1,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='%{{pts\\:hms}}':x=14:y=14:fontsize=26:fontcolor=yellow:box=1:boxcolor=black@0.75,tile=3x3",
        "-frames:v", "1", "-q:v", "2", str(out_jpg)
    ], stderr=subprocess.DEVNULL, check=True)
    print(f"✅ QA Contact Sheet saved: {out_jpg} ({w}x{h}, {dur:.2f}s video)")


if __name__ == "__main__":
    main()
