"""Audio processing with FFmpeg: cut previews and strip identifying metadata.

Every output file:
  * has no metadata tags (artist, title, album, comments, encoder),
  * has no embedded artwork or chapters,
  * is AAC audio in an .m4a container.
"""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

PREVIEW_SECONDS = 30

# These flags drop all tags, artwork (video streams), chapters and the encoder tag.
_STRIP_FLAGS = [
    "-vn",
    "-map", "0:a:0",
    "-map_metadata", "-1",
    "-map_chapters", "-1",
    "-fflags", "+bitexact",
    "-flags:a", "+bitexact",
    "-c:a", "aac",
    "-b:a", "160k",
    "-movflags", "+faststart",
]


_CONTAINER_FIELDS = {"major_brand", "minor_version", "compatible_brands"}


def require_ffmpeg() -> None:
    for tool in ("ffmpeg", "ffprobe"):
        if shutil.which(tool) is None:
            raise RuntimeError(f"{tool} is not installed. On Windows run: winget install ffmpeg")


def _run(args: list[str]) -> None:
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg failed:\n{result.stderr[-2000:]}")


def make_full_track(source: Path, output: Path) -> None:
    """Re-encode the whole track with all metadata removed."""
    _run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), *_STRIP_FLAGS, str(output)])


def make_preview(source: Path, output: Path, start_seconds: float = 0, length_seconds: float = PREVIEW_SECONDS) -> None:
    """Cut a preview clip with a short fade in and out, and all metadata removed."""
    if start_seconds < 0:
        raise ValueError("start_seconds cannot be negative")
    duration = probe_duration(source)
    if start_seconds >= duration:
        raise ValueError(f"preview starts at {start_seconds}s but the track is only {duration:.1f}s long")
    length = min(length_seconds, duration - start_seconds)
    fade_out_start = max(length - 1, 0)
    _run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-ss", str(start_seconds), "-t", str(length), "-i", str(source),
        "-af", f"afade=t=in:d=0.5,afade=t=out:st={fade_out_start}:d=1",
        *_STRIP_FLAGS, str(output),
    ])


def probe(path: Path) -> dict:
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", "-show_chapters", str(path)],
        capture_output=True, text=True, check=True,
    )
    return json.loads(result.stdout)


def probe_duration(path: Path) -> float:
    return float(probe(path)["format"]["duration"])


def identifying_metadata(path: Path) -> dict:
    """Return any tags, artwork or chapters left in a file. Empty means clean."""
    info = probe(path)
    found: dict = {}
    # Container brand fields describe the file format, not the music, so they are allowed.
    format_tags = {k: v for k, v in (info["format"].get("tags") or {}).items() if k not in _CONTAINER_FIELDS}
    if format_tags:
        found["format_tags"] = format_tags
    for stream in info.get("streams", []):
        tags = {k: v for k, v in (stream.get("tags") or {}).items() if k not in {"language", "handler_name", "vendor_id"}}
        if tags:
            found.setdefault("stream_tags", []).append(tags)
        if stream.get("codec_type") == "video":
            found["artwork"] = True
    if info.get("chapters"):
        found["chapters"] = info["chapters"]
    return found
