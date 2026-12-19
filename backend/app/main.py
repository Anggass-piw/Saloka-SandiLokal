"""SandiLokal — Bahasa Nusantara FastAPI Backend.

Tagline: "Satukan Nusantara Melalui Bahasa."
Provides regional language catalog, dictionary, modular translation engine,
conversation translation, favorites, history, feedback review queue,
and preserves the legacy SandiLokal nuance analyzer (/analyze).
"""

import logging
import re
from contextlib import asynccontextmanager
from typing import Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from . import config, database, language_detector, seed_importer, store, stt_service, translation_engine
from .engine import run_analysis_pipeline
from .glossary_data import GLOSSARY_DB
from .rate_limit import RateLimiter, client_key_from_request
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ConversationRequest,
    ConversationResponse,
    DialectItem,
    DictionaryEntry,
    FavoriteCreateRequest,
    FavoriteItem,
    FeedbackRequest,
    GlossaryItem,
    LanguageDetail,
    LanguageDetectRequest,
    LanguageDetectResponse,
    LanguageSummary,
    SttRequest,
    SttResponse,
    TranslateRequest,
    TranslateResponse,
    TranslationFeedbackRequest,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("sandilokal.api")

rate_limiter = RateLimiter(max_requests=config.RATE_LIMIT_PER_MINUTE, window_seconds=60)

DEVICE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{16,64}$")


def get_device_id(request: Request) -> Optional[str]:
    """Identitas anonim per instalasi aplikasi (header X-Device-Id, acak & tidak ditebak).

    Bukan autentikasi akun: berfungsi sebagai kunci rahasia agar riwayat & favorit satu perangkat
    tidak terlihat/terhapus oleh perangkat lain. Mengembalikan None bila header tidak ada/tidak valid.
    """
    raw = (request.headers.get("x-device-id") or "").strip()
    return raw if DEVICE_ID_PATTERN.match(raw) else None


def require_device_id(request: Request) -> str:
    device_id = get_device_id(request)
    if not device_id:
        raise HTTPException(
            status_code=400,
            detail="Header X-Device-Id (16-64 karakter huruf/angka/_/-) diperlukan untuk riwayat dan favorit.",
        )
    return device_id



@asynccontextmanager
async def lifespan(_app: FastAPI):
    database.init_db()
    store.init_store()
    summary = seed_importer.seed_from_catalog()
    if config.HISTORY_RETENTION_DAYS > 0:
        removed = database.prune_old_history(config.HISTORY_RETENTION_DAYS)
        if removed:
            logger.info("Removed %s history rows older than %s days.", removed, config.HISTORY_RETENTION_DAYS)
    logger.info("SandiLokal v%s ready. Seeded: %s", config.APP_VERSION, summary)
    yield


app = FastAPI(
    title=config.APP_TITLE,
    description=(
        f"{config.APP_TAGLINE} API penerjemah bahasa daerah Indonesia, katalog bahasa Nusantara, "
        "Kamus Nusantara, serta fitur sekunder analisis nuansa budaya."
    ),
    version=config.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.get_allowed_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Device-Id"],
)


# ── Health & Meta ────────────────────────────────────────────────────────────
@app.get("/", tags=["Sistem"])
def root_info() -> Dict[str, object]:
    return {
        "status": "online",
        "service": config.APP_TITLE,
        "tagline": config.APP_TAGLINE,
        "version": config.APP_VERSION,
        "docs_url": "/docs",
    }


@app.get("/health", tags=["Sistem"])
def health_check() -> Dict[str, object]:
    stats = database.get_catalog_stats()
    return {
        "status": "healthy",
        "version": config.APP_VERSION,
        "ai_configured": bool(config.get_gemini_api_key()),
        "ai_model": config.GEMINI_MODEL if config.get_gemini_api_key() else None,
        "catalog": stats,
    }


# ── Languages Catalog ────────────────────────────────────────────────────────
@app.get("/languages", response_model=List[LanguageSummary], tags=["Katalog Bahasa"])
def get_languages(
    region: Optional[str] = Query(None, description="Filter wilayah geografis"),
    support_status: Optional[str] = Query(None, description="Filter status dukungan"),
    q: Optional[str] = Query(None, max_length=100, description="Cari nama, kode ISO, provinsi, atau wilayah"),
    popular: bool = Query(False, description="Tampilkan hanya bahasa populer"),
):
    return database.list_languages(region=region, support_status=support_status, q=q, popular_only=popular)


@app.get("/languages/{language_id}", response_model=LanguageDetail, tags=["Katalog Bahasa"])
def get_language_detail(language_id: str):
    lang = database.get_language(language_id)
    if not lang:
        raise HTTPException(status_code=404, detail=f"Bahasa '{language_id}' tidak ditemukan dalam katalog.")
    return lang


@app.get("/languages/{language_id}/dialects", response_model=List[DialectItem], tags=["Katalog Bahasa"])
def get_language_dialects(language_id: str):
    lang = database.get_language(language_id)
    if not lang:
        raise HTTPException(status_code=404, detail=f"Bahasa '{language_id}' tidak ditemukan dalam katalog.")
    return database.get_dialects(language_id)


# ── Safe Language Detection ──────────────────────────────────────────────
@app.post("/detect-language", response_model=LanguageDetectResponse, tags=["Penerjemahan"])
def detect_language_endpoint(payload: LanguageDetectRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    return language_detector.detect_language(payload.text)


# ── Translation ──────────────────────────────────────────────────────────────
@app.post("/translate", response_model=TranslateResponse, tags=["Penerjemahan"])
def translate(payload: TranslateRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    return translation_engine.translate_text(
        text=payload.text,
        source_language=payload.source_language,
        target_language=payload.target_language,
        dialect=payload.dialect,
        formality=payload.formality,
        save_history=True,
        device_id=get_device_id(request),
    )


@app.post("/translate/conversation", response_model=ConversationResponse, tags=["Penerjemahan"])
def translate_conversation(payload: ConversationRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    result = translation_engine.translate_text(
        text=payload.text,
        source_language=payload.speaker_language,
        target_language=payload.listener_language,
        dialect=payload.dialect,
        save_history=True,
        device_id=get_device_id(request),
    )
    return {"speaker_role": payload.speaker_role, "translation": result}




# ── Speech-to-Text ──────────────────────────────────────────────────────────
@app.post("/stt/transcribe", response_model=SttResponse, tags=["Penerjemahan"])
def transcribe_speech(payload: SttRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    return stt_service.transcribe_audio(
        audio_base64=payload.audio_base64,
        mime_type=payload.mime_type,
        language_id=payload.language_id,
    )

# ── Kamus Nusantara ──────────────────────────────────────────────────────────
@app.get("/dictionary", response_model=List[DictionaryEntry], tags=["Kamus Nusantara"])
def get_dictionary(
    q: Optional[str] = Query(None, max_length=100, description="Cari kata, arti, bahasa, atau wilayah"),
    language_id: Optional[str] = Query(None, max_length=32),
    region: Optional[str] = Query(None, max_length=80),
    category: Optional[str] = Query(None, max_length=80),
    limit: int = Query(50, ge=1, le=200),
):
    return database.search_dictionary(q=q, language_id=language_id, region=region, category=category, limit=limit)


@app.get("/dictionary/{entry_id}", response_model=DictionaryEntry, tags=["Kamus Nusantara"])
def get_dictionary_entry(entry_id: str):
    entry = database.get_dictionary_entry(entry_id)
    if not entry:
        raise HTTPException(status_code=404, detail="Entri kamus tidak ditemukan.")
    return entry


# ── History ──────────────────────────────────────────────────────────────────
@app.get("/history", tags=["Riwayat"])
def get_history(
    request: Request,
    q: Optional[str] = Query(None, max_length=100),
    language_id: Optional[str] = Query(None, max_length=32),
    limit: int = Query(50, ge=1, le=200),
):
    device_id = require_device_id(request)
    items = database.get_translation_history(device_id, q=q, language_id=language_id, limit=limit)
    return {
        "items": items,
        "count": len(items),
        "legacy_analysis_metrics": store.get_metrics(),
    }


@app.delete("/history", tags=["Riwayat"])
def delete_history(request: Request):
    deleted = database.clear_translation_history(require_device_id(request))
    return {"deleted": deleted, "message": "Riwayat terjemahan berhasil dihapus."}


# ── Favorites ────────────────────────────────────────────────────────────────
@app.get("/favorites", response_model=List[FavoriteItem], tags=["Favorit"])
def get_favorites(
    request: Request,
    item_type: Optional[str] = Query(None, max_length=30, description="translation | language | dictionary"),
):
    return database.list_favorites(require_device_id(request), item_type=item_type)


@app.post("/favorites", response_model=FavoriteItem, status_code=201, tags=["Favorit"])
def create_favorite(payload: FavoriteCreateRequest, request: Request):
    device_id = require_device_id(request)
    rate_limiter.check(client_key_from_request(request))
    return database.add_favorite(device_id, payload.model_dump())


@app.delete("/favorites", tags=["Favorit"])
def clear_all_favorites(request: Request):
    """Hapus semua favorit milik perangkat ini saja."""
    deleted = database.clear_favorites(require_device_id(request))
    return {"deleted": deleted, "message": "Semua favorit perangkat ini berhasil dihapus."}


@app.delete("/favorites/{favorite_id}", tags=["Favorit"])
def remove_favorite(favorite_id: str, request: Request):
    deleted = database.delete_favorite(require_device_id(request), favorite_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Item favorit tidak ditemukan.")
    return {"deleted": True, "id": favorite_id}


# ── Translation Feedback (Native Speaker Review Queue) ───────────────────────
@app.post("/translation-feedback", tags=["Feedback & Kontribusi"])
def submit_translation_feedback(payload: TranslationFeedbackRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    return database.save_translation_feedback(payload.model_dump())


# ── Legacy Nuance Analysis Endpoints (Preserved Secondary Feature) ───────────
@app.post("/analyze", response_model=AnalyzeResponse, tags=["Fitur Sekunder — Analisis Nuansa"])
def analyze_message(payload: AnalyzeRequest, request: Request):
    rate_limiter.check(client_key_from_request(request))
    result = run_analysis_pipeline(text=payload.text, mode=payload.mode, profile=payload.profile)
    store.save_analysis(result, mode=payload.mode, profile=payload.profile)
    return result


@app.get("/glossary", response_model=List[GlossaryItem], tags=["Fitur Sekunder — Analisis Nuansa"])
def get_glossary(q: Optional[str] = Query(None, max_length=100, description="Kata kunci pencarian")):
    if not q or not q.strip():
        return GLOSSARY_DB
    q_lower = q.strip().casefold()
    searchable_fields = (
        "term",
        "region_or_group",
        "literal_meaning",
        "pragmatic_meaning",
        "good_example",
        "bad_example",
    )
    return [
        item
        for item in GLOSSARY_DB
        if any(q_lower in str(item.get(field, "")).casefold() for field in searchable_fields)
    ]


@app.get("/analysis-history", tags=["Fitur Sekunder — Analisis Nuansa"])
def get_analysis_history(limit: int = Query(50, ge=1, le=100)):
    """Riwayat analisis nuansa (lokal, bukan per perangkat) beserta ringkasan feedback."""
    items = store.get_history(limit=limit)
    metrics = store.get_metrics()
    return {
        "items": items,
        "count": len(items),
        "metrics": {
            **metrics,
            "satisfaction_rate_percent": (
                round((metrics["helpful_count"] / metrics["total_rated"]) * 100, 1)
                if metrics["total_rated"]
                else 0.0
            ),
        },
    }


@app.post("/feedback", tags=["Fitur Sekunder — Analisis Nuansa"])
def submit_feedback(payload: FeedbackRequest):
    outcome = store.submit_feedback(payload.analysis_id, payload.is_helpful)
    if outcome["status"] == "not_found":
        raise HTTPException(status_code=404, detail="Analisis tidak ditemukan. Muat ulang riwayat dan coba lagi.")
    if outcome["status"] == "already_rated":
        raise HTTPException(status_code=409, detail="Feedback untuk analisis ini sudah pernah dikirim.")

    metrics = outcome["metrics"]
    total_rated = metrics["total_rated"]
    satisfaction_rate = round((metrics["helpful_count"] / total_rated) * 100, 1) if total_rated else 0.0
    return {
        "message": "Terima kasih! Feedback tersimpan untuk evaluasi.",
        "metrics": {**metrics, "satisfaction_rate_percent": satisfaction_rate},
    }
