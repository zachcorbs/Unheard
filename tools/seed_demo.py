"""Add 6 synthetic demo tracks (5 public, 1 private) so the app has something to play.

Usage (from the tools folder):
    .venv\\Scripts\\python.exe seed_demo.py

The audio is generated tones, so there are no rights issues. Replace with real tracks later
using seed_tracks.py.
"""

from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path

import audio
import seed_tracks
from supabase_client import Admin

DEMO_TRACKS = [
    # (title, artist, genre, mood, visibility, base frequency in Hz)
    ("Demo One", "Demo Artist A", "indie", "chill", "public", 220),
    ("Demo Two", "Demo Artist B", "electronic", "upbeat", "public", 330),
    ("Demo Three", "Demo Artist C", "folk", "warm", "public", 262),
    ("Demo Four", "Demo Artist A", "hip hop", "moody", "public", 196),
    ("Demo Five", "Demo Artist D", "pop", "bright", "public", 392),
    ("Demo Private", "Demo Artist E", "indie", "moody", "private", 147),
]


def make_tone(path: Path, base: int, seconds: int = 75) -> None:
    """A simple pulsing chord so each demo sounds different."""
    chord = "+".join(f"sin(2*PI*{f}*t)" for f in (base, base * 5 / 4, base * 3 / 2))
    expression = f"0.25*({chord})/3*(0.6+0.4*sin(2*PI*2*t))"
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi",
         "-i", f"aevalsrc={expression}:s=44100:d={seconds}", "-c:a", "libmp3lame", str(path)],
        check=True,
    )


def main() -> int:
    audio.require_ffmpeg()
    admin = Admin()
    artist_ids: dict[str, str] = {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        for title, artist, genre, mood, visibility, base in DEMO_TRACKS:
            file = tmp_path / f"{title}.mp3"
            make_tone(file, base)
            seed_tracks.seed_track(admin, {
                "file": file.name, "artist": artist, "title": title, "genre": genre,
                "mood": mood, "visibility": visibility, "preview_start_seconds": 10,
            }, tmp_path, artist_ids, tmp_path)
            print(f"Added '{title}' ({visibility})")
    print("Done. Open the app and swipe.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
