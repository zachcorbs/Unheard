"""Tiny helpers for calling a Supabase project over HTTP with the secret key.

The secret key bypasses all security rules. It must only ever live in tools/.env
on your own computer. Never put it in the mobile app.
"""

from __future__ import annotations

import os
from pathlib import Path

import requests

ENV_FILE = Path(__file__).with_name(".env")


def load_env() -> None:
    """Read KEY=VALUE lines from tools/.env into the environment (existing values win)."""
    if not ENV_FILE.exists():
        return
    raw = ENV_FILE.read_bytes()
    # Windows editors sometimes save with a byte-order mark or as UTF-16; handle both.
    text = raw.decode("utf-16") if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else raw.decode("utf-8-sig")
    for line in text.splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def config() -> tuple[str, str, str]:
    load_env()
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    publishable = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
    secret = os.environ.get("SUPABASE_SECRET_KEY", "")
    missing = [name for name, value in (("SUPABASE_URL", url), ("SUPABASE_PUBLISHABLE_KEY", publishable),
                                        ("SUPABASE_SECRET_KEY", secret)) if not value]
    if missing:
        hint = ""
        if ENV_FILE.with_name(".env.txt").exists():
            hint = " Found tools/.env.txt: Notepad added .txt, so rename it to .env (ren .env.txt .env)."
        elif not ENV_FILE.exists():
            hint = " tools/.env does not exist yet: copy .env.example to .env and fill it in."
        raise RuntimeError(f"Missing {', '.join(missing)} in tools/.env.{hint}")
    return url, publishable, secret


class Admin:
    """Server-side access with the secret key. Used by the seed script and test setup only."""

    def __init__(self) -> None:
        self.url, self.publishable_key, secret = config()
        self.session = requests.Session()
        self.session.headers.update({"apikey": secret})

    def insert(self, table: str, row: dict) -> dict:
        response = self.session.post(
            f"{self.url}/rest/v1/{table}", json=row, headers={"Prefer": "return=representation"}, timeout=30
        )
        if response.status_code == 403:
            raise RuntimeError(f"The server refused to write to '{table}': {response.text}. "
                               "Run 'npx.cmd supabase@3.5.0 db push --remote' from the unheard folder to apply all migrations.")
        response.raise_for_status()
        return response.json()[0]

    def delete(self, table: str, **filters: str) -> None:
        params = {key: f"eq.{value}" for key, value in filters.items()}
        response = self.session.delete(f"{self.url}/rest/v1/{table}", params=params, timeout=30)
        response.raise_for_status()

    def upload(self, bucket: str, path: str, file: Path, content_type: str = "audio/mp4") -> None:
        with file.open("rb") as handle:
            response = self.session.post(
                f"{self.url}/storage/v1/object/{bucket}/{path}",
                data=handle,
                headers={"Content-Type": content_type, "x-upsert": "false"},
                timeout=120,
            )
        response.raise_for_status()

    def remove(self, bucket: str, paths: list[str]) -> None:
        response = self.session.delete(f"{self.url}/storage/v1/object/{bucket}", json={"prefixes": paths}, timeout=30)
        response.raise_for_status()

    def create_user(self, email: str, password: str) -> str:
        response = self.session.post(
            f"{self.url}/auth/v1/admin/users",
            json={"email": email, "password": password, "email_confirm": True},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()["id"]

    def delete_user(self, user_id: str) -> None:
        self.session.delete(f"{self.url}/auth/v1/admin/users/{user_id}", timeout=30).raise_for_status()

    def sign_in(self, email: str, password: str) -> str:
        response = requests.post(
            f"{self.url}/auth/v1/token",
            params={"grant_type": "password"},
            json={"email": email, "password": password},
            headers={"apikey": self.publishable_key},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()["access_token"]
