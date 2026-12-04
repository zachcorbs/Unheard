"""Privacy and access tests against a real Supabase project (local or a dev project).

They are skipped unless tools/.env (or environment variables) point at a project
that has the migration and both Edge Functions deployed. Never run them against production.
"""

import base64
import json
import shutil
import tempfile
import uuid
from pathlib import Path

import pytest
import requests

import os

import supabase_client
from helpers import make_tagged_tone

try:
    supabase_client.config()
    CONFIGURED = True
except RuntimeError:
    CONFIGURED = False

pytestmark = [
    pytest.mark.skipif(not CONFIGURED, reason="Supabase settings not found in tools/.env"),
    pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="FFmpeg is not installed"),
]

SECRET_ARTIST = "Zed Hiddenname"
SECRET_TITLE = "Quiet Unreleased Title"
PRIVATE_ARTIST = "Private Person"


@pytest.fixture(scope="module")
def world():
    """Seed one public and one private track plus a listener account, then clean up."""
    import seed_tracks

    admin = supabase_client.Admin()
    email = f"listener-{uuid.uuid4().hex[:8]}@example.com"
    password = uuid.uuid4().hex
    user_id = admin.create_user(email, password)
    created = []
    try:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            make_tagged_tone(tmp_path / "public.mp3", artist=SECRET_ARTIST, title=SECRET_TITLE)
            make_tagged_tone(tmp_path / "private.mp3", artist=PRIVATE_ARTIST, title="Private Demo")
            artist_ids: dict[str, str] = {}
            public = seed_tracks.seed_track(admin, {
                "file": "public.mp3", "artist": SECRET_ARTIST, "title": SECRET_TITLE,
                "genre": "testgenre", "mood": "testmood", "visibility": "public",
            }, tmp_path, artist_ids, tmp_path)
            created.append(public)
            private = seed_tracks.seed_track(admin, {
                "file": "private.mp3", "artist": PRIVATE_ARTIST, "title": "Private Demo",
                "genre": "testgenre", "mood": "testmood", "visibility": "private",
            }, tmp_path, artist_ids, tmp_path)
            created.append(private)
        yield {
            "admin": admin,
            "url": admin.url,
            "publishable": admin.publishable_key,
            "token": admin.sign_in(email, password),
            "public": public,
            "private": private,
        }
    finally:
        for item in created:
            admin.delete("artists", id=item["artist_id"])  # cascades to tracks and previews
            admin.remove("audio", [item["full_path"], item["preview_path"]])
        admin.delete_user(user_id)


def functions_url(world):
    # FUNCTIONS_URL lets the tests target functions served somewhere other than the project URL.
    return os.environ.get("FUNCTIONS_URL", f"{world['url']}/functions/v1").rstrip("/")


def user_headers(world):
    return {"apikey": world["publishable"], "Authorization": f"Bearer {world['token']}"}


def get_feed(world, headers=None):
    return requests.get(f"{functions_url(world)}/discover-feed", params={"limit": 50},
                        headers=headers if headers is not None else user_headers(world), timeout=60)


def reveal(world, preview_id, headers=None):
    return requests.post(f"{functions_url(world)}/reveal", json={"preview_id": preview_id},
                         headers=headers if headers is not None else user_headers(world), timeout=60)


def jwt_payload(token: str) -> dict:
    part = token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4)))


# ---- Feed -------------------------------------------------------------------

def test_feed_requires_sign_in(world):
    assert get_feed(world, headers={}).status_code == 401
    assert get_feed(world, headers={"apikey": world["publishable"]}).status_code == 401


def test_feed_items_have_only_anonymous_fields(world):
    response = get_feed(world)
    assert response.status_code == 200, response.text
    items = response.json()["items"]
    assert items, "expected at least the seeded public track"
    for item in items:
        assert set(item) == {"preview_id", "genre", "mood", "colour", "preview_url"}


def test_feed_leaks_no_identity(world):
    text = get_feed(world).text
    for secret in (SECRET_ARTIST, SECRET_TITLE, world["public"]["track_id"], world["public"]["artist_id"],
                   world["public"]["full_path"], "public.mp3", "full/"):
        assert secret not in text


def test_private_track_never_in_feed(world):
    for _ in range(3):  # feed order is random, so look a few times
        ids = {item["preview_id"] for item in get_feed(world).json()["items"]}
        assert world["private"]["preview_id"] not in ids
        assert world["public"]["preview_id"] in ids


def test_preview_link_plays_and_expires_quickly(world):
    item = next(i for i in get_feed(world).json()["items"] if i["preview_id"] == world["public"]["preview_id"])
    audio_response = requests.get(item["preview_url"], timeout=60)
    assert audio_response.status_code == 200
    assert SECRET_ARTIST.encode() not in audio_response.content
    token = item["preview_url"].split("token=")[1].split("&")[0]
    claims = jwt_payload(token)
    assert claims["exp"] - claims["iat"] <= 300


def test_tampered_preview_link_is_refused(world):
    item = get_feed(world).json()["items"][0]
    tampered = item["preview_url"].replace("previews/", "full/")
    assert requests.get(tampered, timeout=60).status_code in (400, 401, 403)


# ---- Reveal -----------------------------------------------------------------

def test_reveal_requires_sign_in(world):
    assert reveal(world, world["public"]["preview_id"], headers={}).status_code == 401


def test_reveal_public_track_shows_artist(world):
    response = reveal(world, world["public"]["preview_id"])
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["artist_name"] == SECRET_ARTIST
    assert body["title"] == SECRET_TITLE
    assert requests.get(body["full_track_url"], timeout=60).status_code == 200


def test_reveal_private_track_is_not_found(world):
    response = reveal(world, world["private"]["preview_id"])
    assert response.status_code == 404
    assert PRIVATE_ARTIST not in response.text


def test_reveal_unknown_and_bad_ids(world):
    assert reveal(world, str(uuid.uuid4())).status_code == 404
    assert reveal(world, "not-a-uuid").status_code == 400
    assert reveal(world, world["private"]["track_id"]).status_code == 404  # a guessed track id


# ---- Direct database and storage access is denied ----------------------------

@pytest.mark.parametrize("table", ["artists", "tracks", "track_previews"])
@pytest.mark.parametrize("as_user", [True, False])
def test_tables_are_not_readable(world, table, as_user):
    headers = user_headers(world) if as_user else {"apikey": world["publishable"]}
    response = requests.get(f"{world['url']}/rest/v1/{table}", params={"select": "*"}, headers=headers, timeout=30)
    assert response.status_code in (401, 403, 404), response.text


@pytest.mark.parametrize("function", ["discover_feed_rows", "reveal_track"])
def test_server_only_functions_are_not_callable(world, function):
    args = {"p_limit": 5} if function == "discover_feed_rows" else {"p_preview_id": world["public"]["preview_id"]}
    response = requests.post(f"{world['url']}/rest/v1/rpc/{function}", json=args, headers=user_headers(world), timeout=30)
    assert response.status_code in (401, 403, 404), response.text


def test_tables_are_not_writable(world):
    response = requests.post(f"{world['url']}/rest/v1/tracks", json={"title": "x"}, headers=user_headers(world), timeout=30)
    assert response.status_code in (401, 403), response.text


@pytest.mark.parametrize("which", ["private_full", "private_preview", "public_full"])
def test_storage_objects_cannot_be_downloaded_directly(world, which):
    path = {
        "private_full": world["private"]["full_path"],
        "private_preview": world["private"]["preview_path"],
        "public_full": world["public"]["full_path"],
    }[which]
    for kind in ("authenticated", "public"):
        response = requests.get(f"{world['url']}/storage/v1/object/{kind}/audio/{path}", headers=user_headers(world), timeout=30)
        assert response.status_code in (400, 401, 403, 404), response.text


def test_user_cannot_sign_their_own_links(world):
    response = requests.post(f"{world['url']}/storage/v1/object/sign/audio/{world['private']['full_path']}",
                             json={"expiresIn": 60}, headers=user_headers(world), timeout=30)
    assert response.status_code in (400, 401, 403, 404), response.text


def test_user_cannot_list_or_upload_audio(world):
    listing = requests.post(f"{world['url']}/storage/v1/object/list/audio", json={"prefix": "full"},
                            headers=user_headers(world), timeout=30)
    assert listing.status_code in (400, 401, 403) or listing.json() == []
    upload = requests.post(f"{world['url']}/storage/v1/object/audio/full/{uuid.uuid4()}.m4a", data=b"abc",
                           headers={**user_headers(world), "Content-Type": "audio/mp4"}, timeout=30)
    assert upload.status_code in (400, 401, 403), upload.text
