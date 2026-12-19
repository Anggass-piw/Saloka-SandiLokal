"""Speech-to-Text (STT) backend service for SandiLokal — Bahasa Nusantara.

Strictly enforces honest language support:
- Only languages explicitly marked stt_supported=True in the catalog (currently Bahasa Indonesia `id`).
- Never claims regional language STT support when no validated model exists.
- Uses Gemini multimodal audio transcription when GEMINI_API_KEY is configured in the backend.
- Returns honest unavailable status when the key is missing or transcription fails (never fakes text).
"""

import base64
import time
from typing import Any, Dict

from . import config, database


def transcribe_audio(
    audio_base64: str,
    mime_type: str,
    language_id: str,
) -> Dict[str, Any]:
    start = time.perf_counter()

    lang = database.get_language(language_id)
    if not lang:
        return {
            "supported": False,
            "language_id": language_id,
            "language_name": language_id,
            "transcript": None,
            "method": "Validasi Katalog",
            "message": "Bahasa yang dipilih tidak ditemukan dalam katalog SandiLokal.",
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }

    if not lang.get("stt_supported"):
        return {
            "supported": False,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": None,
            "method": "Validasi Dukungan Suara",
            "message": (
                f"Pengenalan suara (STT) untuk bahasa {lang['name']} belum didukung. "
                "Saat ini transkripsi suara hanya tersedia untuk Bahasa Indonesia (id) "
                "agar tidak menghasilkan teks keliru."
            ),
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }

    try:
        audio_bytes = base64.b64decode(audio_base64, validate=True)
    except Exception:
        return {
            "supported": False,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": None,
            "method": "Validasi Audio",
            "message": "Format data audio tidak valid.",
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }

    if len(audio_bytes) < 200:
        return {
            "supported": False,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": None,
            "method": "Validasi Audio",
            "message": "Rekaman terlalu pendek atau kosong. Silakan rekam ulang dengan suara yang jelas.",
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }

    api_key = config.get_gemini_api_key()
    if not api_key:
        return {
            "supported": False,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": None,
            "method": "Fallback Jujur (Tanpa Kunci AI)",
            "message": (
                "Transkripsi audio memerlukan GEMINI_API_KEY aktif di server backend. "
                "Sementara itu Anda dapat mengetik teks atau menggunakan dikte keyboard perangkat."
            ),
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }

    try:
        from google.genai import types

        client = config.make_gemini_client()
        prompt = (
            f"Transkripsikan rekaman suara ini ke dalam teks {lang['name']} apa adanya. "
            "Kembalikan HANYA teks hasil transkripsi tanpa komentar tambahan."
        )
        part = types.Part.from_bytes(data=audio_bytes, mime_type=mime_type)
        response = client.models.generate_content(
            model=config.GEMINI_MODEL,
            contents=[prompt, part],
        )
        transcript = (response.text or "").strip()
        if not transcript:
            return {
                "supported": False,
                "language_id": lang["id"],
                "language_name": lang["name"],
                "transcript": None,
                "method": "Gemini Audio STT",
                "message": "Tidak ada ucapan yang terdeteksi pada rekaman.",
                "latency_ms": int((time.perf_counter() - start) * 1000),
            }
        return {
            "supported": True,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": transcript,
            "method": "Gemini Audio STT",
            "message": "Transkripsi selesai. Periksa kembali teks sebelum menerjemahkan.",
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }
    except Exception as exc:
        return {
            "supported": False,
            "language_id": lang["id"],
            "language_name": lang["name"],
            "transcript": None,
            "method": "Gemini Audio STT",
            "message": f"Gagal mentranskripsi audio di server ({exc.__class__.__name__}).",
            "latency_ms": int((time.perf_counter() - start) * 1000),
        }
