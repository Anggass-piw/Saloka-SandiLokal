"""Centralized configuration for SandiLokal — Bahasa Nusantara backend."""

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BASE_DIR.parent
DATASETS_DIR = Path(os.getenv("SANDILOKAL_DATASETS_DIR", str(PROJECT_ROOT / "datasets"))).expanduser()
DEFAULT_DB_PATH = BASE_DIR / "data" / "sandilokal.sqlite3"
DB_PATH = Path(os.getenv("SANDILOKAL_DB_PATH", str(DEFAULT_DB_PATH))).expanduser()

APP_VERSION = "2.3.0"
APP_TITLE = "SandiLokal — Bahasa Nusantara API"
APP_TAGLINE = "Satukan Nusantara Melalui Bahasa."

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "60"))

# Batas waktu panggilan ke Gemini (detik) agar request tidak menggantung selamanya.
GEMINI_TIMEOUT_SECONDS = int(os.getenv("GEMINI_TIMEOUT_SECONDS", "20"))

# Batas umur riwayat terjemahan di server (hari). 0 = simpan tanpa batas waktu.
# Riwayat yang lebih tua dihapus otomatis saat server dimulai.
HISTORY_RETENTION_DAYS = int(os.getenv("HISTORY_RETENTION_DAYS", "90"))

# Percayai header X-Forwarded-For HANYA jika backend berada di belakang reverse proxy tepercaya.
# Default false: header ini mudah dipalsukan klien untuk menghindari rate limit.
TRUST_PROXY_HEADERS = os.getenv("TRUST_PROXY_HEADERS", "false").strip().casefold() in {"1", "true", "yes"}


def get_gemini_api_key() -> str:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key or key == "your_gemini_api_key_here":
        return ""
    return key


def get_allowed_origins() -> List[str]:
    raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:8081,http://127.0.0.1:8081",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def make_gemini_client():
    """Create a Gemini client with a request timeout. Imported lazily (optional dependency)."""
    from google import genai
    from google.genai import types

    return genai.Client(
        api_key=get_gemini_api_key(),
        http_options=types.HttpOptions(timeout=GEMINI_TIMEOUT_SECONDS * 1000),
    )
