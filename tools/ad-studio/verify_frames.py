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

    dur = float(subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(mp4)
    ]).decode().strip())
    step = max(1, int(dur / 9))
    out_jpg = mp4.with_name(f"{mp4.stem}_qa_sheet.jpg")

    subprocess.run([
        "ffmpeg", "-y", "-i", str(mp4),
        "-vf", f"fps=1/{step},scale=640:-1,drawtext=text='%{{pts\\:hms}}':x=14:y=14:fontsize=28:fontcolor=yellow:box=1:boxcolor=black@0.75,tile=3x3",
        "-q:v", "2", str(out_jpg)
    ], stderr=subprocess.DEVNULL, check=True)
    print(f"✅ QA Contact Sheet saved: {out_jpg} ({dur:.2f}s video)")


if __name__ == "__main__":
    main()
