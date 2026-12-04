"""Make short test audio files that deliberately contain identifying metadata and artwork."""

import subprocess
from pathlib import Path


def make_tagged_tone(path: Path, seconds: int = 45, artist: str = "Leaky Artist", title: str = "Leaky Title") -> Path:
    cover = path.with_suffix(".cover.png")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "color=c=red:s=64x64", "-frames:v", "1", str(cover)],
        check=True,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "lavfi", "-i", f"sine=frequency=440:duration={seconds}",
            "-i", str(cover),
            "-map", "0:a", "-map", "1:v",
            "-c:a", "libmp3lame", "-c:v", "png", "-disposition:v", "attached_pic",
            "-id3v2_version", "3",
            "-metadata", f"artist={artist}", "-metadata", f"title={title}",
            "-metadata", "comment=contact me at leaky@example.com",
            str(path),
        ],
        check=True,
    )
    return path
