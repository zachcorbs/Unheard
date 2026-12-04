"""The mobile app must never contain the Supabase secret key.

Checks the app source and mobile/.env. Set MOBILE_BUNDLE_DIR to also check a built bundle
(for example after `npx.cmd expo export --platform ios --output-dir dist`).
"""

import os
import re
from pathlib import Path

import supabase_client

MOBILE = Path(__file__).resolve().parents[2] / "mobile"
SKIP_DIRS = {"node_modules", ".expo", ".git"}


def files_to_scan():
    """Yield (path, is_compiled_bundle)."""
    for path in MOBILE.rglob("*"):
        if path.is_file() and not SKIP_DIRS.intersection(path.relative_to(MOBILE).parts):
            yield path, False
    bundle = os.environ.get("MOBILE_BUNDLE_DIR")
    if bundle:
        yield from ((p, True) for p in Path(bundle).rglob("*") if p.is_file())


# Any real-looking secret key, not just the prefix (the app source mentions the prefix in a safety check).
SECRET_PATTERN = re.compile(rb"sb_secret_[A-Za-z0-9_-]{8,}")


def contains_secret(content: bytes, compiled: bool) -> bool:
    supabase_client.load_env()
    secret = os.environ.get("SUPABASE_SECRET_KEY", "")
    if len(secret) > 12 and secret.encode() in content:
        return True
    # Compiled bundles pack strings side by side, so the pattern gives false alarms there;
    # for them we rely on the exact secret value from tools/.env.
    return not compiled and bool(SECRET_PATTERN.search(content))


def test_no_secret_key_in_mobile_app():
    leaks = []
    for path, compiled in files_to_scan():
        if path.name == ".env.example":
            continue
        content = path.read_bytes()
        if contains_secret(content, compiled):
            leaks.append(str(path))
    assert not leaks, f"Secret key found in: {leaks}"
