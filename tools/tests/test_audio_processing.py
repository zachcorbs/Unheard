"""Offline checks: processed audio carries no identity. Needs FFmpeg, no Supabase."""

import shutil

import pytest

import audio
from helpers import make_tagged_tone

pytestmark = pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="FFmpeg is not installed")


def test_source_fixture_really_has_metadata(tmp_path):
    source = make_tagged_tone(tmp_path / "source.mp3")
    leftover = audio.identifying_metadata(source)
    assert leftover.get("artwork") is True
    assert "Leaky Artist" in str(leftover)


def test_preview_is_30_seconds_with_no_metadata(tmp_path):
    source = make_tagged_tone(tmp_path / "source.mp3", seconds=60)
    preview = tmp_path / "preview.m4a"
    audio.make_preview(source, preview, start_seconds=10)
    assert audio.identifying_metadata(preview) == {}
    assert 29 <= audio.probe_duration(preview) <= 30.5


def test_short_track_preview_is_clipped_to_track_end(tmp_path):
    source = make_tagged_tone(tmp_path / "source.mp3", seconds=20)
    preview = tmp_path / "preview.m4a"
    audio.make_preview(source, preview, start_seconds=5)
    assert audio.probe_duration(preview) <= 15.5


def test_full_track_has_no_metadata(tmp_path):
    source = make_tagged_tone(tmp_path / "source.mp3")
    full = tmp_path / "full.m4a"
    audio.make_full_track(source, full)
    assert audio.identifying_metadata(full) == {}
    raw = full.read_bytes()
    assert b"Leaky" not in raw and b"leaky@example.com" not in raw


def test_preview_start_past_end_is_rejected(tmp_path):
    source = make_tagged_tone(tmp_path / "source.mp3", seconds=10)
    with pytest.raises(ValueError):
        audio.make_preview(source, tmp_path / "preview.m4a", start_seconds=30)
