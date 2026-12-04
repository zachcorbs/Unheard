"""Load test tracks into Supabase for the Swipe and Reveal prototype.

Usage (from the tools folder):
    python seed_tracks.py path/to/tracks.json

The JSON file lists tracks. Audio file paths are relative to the JSON file.
See seed/tracks.example.json. Only use music you have the right to use.

For each track this script:
  1. Makes a full-length copy and a 30-second preview with all metadata, artwork and
     original file names removed (FFmpeg).
  2. Uploads both to the private 'audio' bucket under random file names.
  3. Creates the artist, track and preview rows. Tracks are private unless the file
     says "visibility": "public".
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
import uuid
from pathlib import Path

import audio
from supabase_client import Admin

BUCKET = "audio"
ALLOWED_VISIBILITY = {"private", "public"}


def load_manifest(path: Path) -> list[dict]:
    tracks = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(tracks, list) or not tracks:
        raise ValueError("The JSON file must be a list with at least one track")
    for number, track in enumerate(tracks, start=1):
        for field in ("file", "artist", "title", "genre", "mood"):
            if not str(track.get(field, "")).strip():
                raise ValueError(f"Track {number} is missing '{field}'")
        visibility = track.get("visibility", "private")
        if visibility not in ALLOWED_VISIBILITY:
            raise ValueError(f"Track {number}: visibility must be 'private' or 'public'")
        if not (path.parent / track["file"]).is_file():
            raise ValueError(f"Track {number}: file not found: {track['file']}")
    return tracks


def seed_track(admin: Admin, track: dict, base_dir: Path, artist_ids: dict[str, str], workdir: Path) -> dict:
    source = base_dir / track["file"]
    full_file = workdir / f"{uuid.uuid4()}.m4a"
    preview_file = workdir / f"{uuid.uuid4()}.m4a"
    audio.make_full_track(source, full_file)
    audio.make_preview(source, preview_file, float(track.get("preview_start_seconds", 0)))

    for produced in (full_file, preview_file):
        leftover = audio.identifying_metadata(produced)
        if leftover:
            raise RuntimeError(f"Metadata survived processing of {track['file']}: {leftover}")

    full_path = f"full/{uuid.uuid4()}.m4a"
    preview_path = f"previews/{uuid.uuid4()}.m4a"
    admin.upload(BUCKET, full_path, full_file)
    admin.upload(BUCKET, preview_path, preview_file)
    try:
        return _insert_rows(admin, track, artist_ids, full_path, preview_path, preview_file)
    except Exception:
        admin.remove(BUCKET, [full_path, preview_path])  # don't leave orphan audio behind
        raise


def _insert_rows(admin: Admin, track: dict, artist_ids: dict[str, str], full_path: str,
                 preview_path: str, preview_file: Path) -> dict:
    artist_name = track["artist"].strip()
    if artist_name not in artist_ids:
        artist_ids[artist_name] = admin.insert("artists", {"display_name": artist_name})["id"]

    row = admin.insert("tracks", {
        "artist_id": artist_ids[artist_name],
        "title": track["title"].strip(),
        "genre": track["genre"].strip().lower(),
        "mood": track["mood"].strip().lower(),
        "visibility": track.get("visibility", "private"),
        "full_object_path": full_path,
    })
    preview = admin.insert("track_previews", {
        "track_id": row["id"],
        "object_path": preview_path,
        "duration_seconds": round(audio.probe_duration(preview_file), 2),
    })
    return {"track_id": row["id"], "preview_id": preview["id"], "full_path": full_path,
            "preview_path": preview_path, "artist_id": artist_ids[artist_name]}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("manifest", type=Path, help="JSON file listing the tracks")
    args = parser.parse_args()

    audio.require_ffmpeg()
    tracks = load_manifest(args.manifest)
    admin = Admin()
    artist_ids: dict[str, str] = {}
    with tempfile.TemporaryDirectory() as tmp:
        for track in tracks:
            seed_track(admin, track, args.manifest.parent, artist_ids, Path(tmp))
            print(f"Added '{track['title']}' ({track.get('visibility', 'private')})")
    print(f"Done: {len(tracks)} tracks.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
