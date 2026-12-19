"""Safe regional language detector for SandiLokal — Bahasa Nusantara.

Design principles:
- NEVER assume Bahasa Indonesia ('id') as an automatic fallback.
- Combine lexical markers (including dialect cues) with seeded Kamus Nusantara lookup.
- Flag short, mixed, or ambiguous texts explicitly.
- When certainty is low, return status='unrecognized' with message
  'Bahasa belum dapat dikenali' and prompt manual selection.
- NEVER emit fake calibrated numeric confidence percentages.
"""

import re
from typing import Any, Dict, List, Optional, Tuple

from . import database

# Distinctive markers for Indonesian + supported/beta regional languages
LANGUAGE_MARKERS: Dict[str, List[Tuple[str, Optional[str]]]] = {
    "id": [
        ("saya", None), ("kamu", None), ("anda", None), ("tidak", None), ("bisa", None),
        ("dengan", None), ("untuk", None), ("terima kasih", None), ("apa kabar", None),
        ("selamat pagi", None), ("selamat siang", None), ("selamat sore", None),
        ("selamat malam", None), ("bagaimana", None), ("dimana", None), ("sudah", None),
        ("belum", None), ("sangat", None), ("mau", None), ("pergi", None), ("besok", None),
        ("kita", None), ("kami", None), ("mereka", None), ("dalam", None), ("yang", None),
    ],
    "jv": [
        ("piye", "Ngoko"), ("kabare", "Ngoko"), ("pripun", "Krama Inggil"),
        ("kabaripun", "Krama Inggil"), ("nggih", "Krama"), ("matur nuwun", "Krama"),
        ("sugeng enjang", "Krama Inggil"), ("sugeng siang", "Krama Inggil"),
        ("sugeng dalu", "Krama Inggil"), ("kula", "Krama"), ("sampeyan", "Krama Madya"),
        ("panjenengan", "Krama Inggil"), ("mangan", "Ngoko"), ("dhahar", "Krama Inggil"),
        ("ora", "Ngoko"), ("mboten", "Krama"), ("piyambak", "Krama"), ("rek", "Suroboyoan"),
        ("wes", "Ngoko"), ("wis", "Ngoko"), ("sing", "Ngoko"), ("tuku", "Ngoko"),
    ],
    "su": [
        ("punten", "Lemes"), ("mangga", "Lemes"), ("hatur nuhun", "Lemes"),
        ("kumaha", "Loma"), ("damang", "Lemes"), ("sampurasun", "Lemes"),
        ("wilujeng enjing", "Lemes"), ("abdi", "Lemes"), ("teu", "Loma"),
        ("sadayana", "Lemes"), ("bade", "Lemes"), ("henteu", "Lemes"),
        ("atos", "Loma"), ("acis", "Loma"), ("pisan", "Umum"), ("kang", "Umum"),
    ],
    "ban": [
        ("suksma", "Alus"), ("punapi", "Alus"), ("gatra", "Alus"),
        ("swastyastu", "Alus"), ("rahajeng semeng", "Alus"), ("tiang", "Alus"),
        ("sampun", "Alus"), ("rawuh", "Alus"), ("ngiring", "Alus"),
        ("wenten", "Alus"), ("ten", "Alus"), ("becik", "Alus"), ("ring", "Alus"),
    ],
    "mad": [
        ("sakalangkong", "Engghi-Bhunten"), ("baramma", "Enja'-Iya"),
        ("kabhârrâ", "Enja'-Iya"), ("bânnya'", "Umum"), ("engghi", "Engghi-Bhunten"),
        ("bhunten", "Engghi-Bhunten"), ("kula", None), ("sèngko'", "Enja'-Iya"),
        ("satèya", "Umum"), ("be'na", "Enja'-Iya"),
    ],
    "min": [
        ("baa kaba", "Umum"), ("tarimo kasih", "Umum"), ("salamaik pagi", "Umum"),
        ("dunsanak", "Umum"), ("ambo", "Umum"), ("indak", "Umum"),
        ("baitu", "Umum"), ("ateh", "Umum"), ("sadonyo", "Umum"), ("bia", "Umum"),
        ("kamano", "Umum"), ("lai", "Umum"), ("bana", "Umum"),
    ],
    "bug": [
        ("aga kareba", "Umum"), ("kurru sumange'", "Umum"), ("daeng", "Umum"),
        ("idi'", "Umum"), ("iyya'", "Umum"), ("de'", "Umum"),
        ("ri", "Umum"), ("pabbantuammu", "Umum"), ("maraja", "Umum"),
    ],
    "bjn": [
        ("apa habar", "Kuala"), ("pian", "Kuala"), ("banar", "Umum"),
        ("ulun", "Kuala"), ("manulungi", "Umum"), ("tarima kasih", "Kuala"),
        ("nang", "Umum"), ("kada", "Umum"), ("ikaman", "Umum"),
    ],
}

# Ambiguous words shared across multiple languages (excluded from single-winner certainty)
SHARED_WORDS = {"apa", "kula", "ri", "aku", "dan", "ini", "itu", "ya", "oke", "ok", "halo", "hai"}


def _tokenize_hits(text: str) -> Tuple[Dict[str, int], Dict[str, Optional[str]], Dict[str, List[str]]]:
    lower = text.casefold().strip()
    scores: Dict[str, int] = {}
    dialect_hints: Dict[str, Optional[str]] = {}
    matched_tokens: Dict[str, List[str]] = {}

    for lang_id, markers in LANGUAGE_MARKERS.items():
        lang_score = 0
        dialect: Optional[str] = None
        hits: List[str] = []
        for phrase, d_hint in markers:
            if phrase in SHARED_WORDS:
                continue
            pattern = rf"(?<!\w){re.escape(phrase)}(?!\w)"
            if re.search(pattern, lower):
                # Multi-word phrases carry stronger evidence than single tokens
                weight = 2 if " " in phrase else 1
                lang_score += weight
                hits.append(phrase)
                if d_hint and not dialect:
                    dialect = d_hint
        if lang_score > 0:
            scores[lang_id] = lang_score
            dialect_hints[lang_id] = dialect
            matched_tokens[lang_id] = hits

    return scores, dialect_hints, matched_tokens


def _lookup_dictionary_candidates(text: str) -> List[str]:
    norm = text.strip().casefold().rstrip("?.!")
    if not norm:
        return []
    found: List[str] = []
    with database.connect() as conn:
        rows = conn.execute(
            """
            SELECT DISTINCT language_id FROM vocabulary
            WHERE LOWER(TRIM(word)) = ?
               OR RTRIM(LOWER(TRIM(word)), '?.!') = ?
            """,
            (norm, norm),
        ).fetchall()
        for r in rows:
            found.append(r["language_id"])
    return found


def detect_language(text: str) -> Dict[str, Any]:
    cleaned = text.strip()
    if not cleaned:
        return {
            "status": "unrecognized",
            "detected_language": None,
            "detected_language_name": None,
            "dialect_hint": None,
            "is_mixed": False,
            "is_ambiguous": False,
            "candidates": [],
            "matched_markers": [],
            "message": "Bahasa belum dapat dikenali karena teks kosong. Pilih bahasa secara manual.",
            "manual_selection_required": True,
        }

    scores, dialect_hints, matched_tokens = _tokenize_hits(cleaned)
    dict_hits = _lookup_dictionary_candidates(cleaned)
    for lid in dict_hits:
        scores[lid] = scores.get(lid, 0) + 2

    if not scores:
        return {
            "status": "unrecognized",
            "detected_language": None,
            "detected_language_name": None,
            "dialect_hint": None,
            "is_mixed": False,
            "is_ambiguous": False,
            "candidates": [],
            "matched_markers": [],
            "message": "Bahasa belum dapat dikenali. Tidak diasumsikan otomatis sebagai Bahasa Indonesia — silakan pilih bahasa secara manual.",
            "manual_selection_required": True,
        }

    ranked = sorted(scores.items(), key=lambda kv: kv[1], reverse=True)
    top_id, top_score = ranked[0]
    second_score = ranked[1][1] if len(ranked) > 1 else 0

    candidates: List[Dict[str, Any]] = []
    for lid, sc in ranked[:4]:
        lang = database.get_language(lid)
        candidates.append({
            "language_id": lid,
            "language_name": lang["name"] if lang else lid.upper(),
            "dialect_hint": dialect_hints.get(lid),
            "support_status": lang["support_status"] if lang else "NOT_AVAILABLE",
            "matched_markers": matched_tokens.get(lid, []),
            "evidence_count": sc,
        })

    # Multiple distinct languages with meaningful matches -> mixed or ambiguous
    distinct_strong = [lid for lid, sc in ranked if sc >= 1]
    is_mixed = len(distinct_strong) >= 2 and second_score >= 1 and len(cleaned.split()) >= 3
    is_ambiguous = len(ranked) >= 2 and top_score == second_score

    if is_ambiguous:
        return {
            "status": "ambiguous",
            "detected_language": None,
            "detected_language_name": None,
            "dialect_hint": None,
            "is_mixed": is_mixed,
            "is_ambiguous": True,
            "candidates": candidates,
            "matched_markers": matched_tokens.get(top_id, []),
            "message": "Bahasa belum dapat dikenali secara pasti karena teks cocok dengan beberapa bahasa. Silakan pilih bahasa secara manual.",
            "manual_selection_required": True,
        }

    lang_obj = database.get_language(top_id)
    if lang_obj is None:
        return {
            "status": "unrecognized",
            "detected_language": None,
            "detected_language_name": None,
            "dialect_hint": None,
            "is_mixed": is_mixed,
            "is_ambiguous": False,
            "candidates": candidates,
            "matched_markers": [],
            "message": "Bahasa belum dapat dikenali dalam katalog aktif. Silakan pilih bahasa secara manual.",
            "manual_selection_required": True,
        }

    status = "mixed" if is_mixed else "detected"
    msg = (
        f"Terdeteksi campuran bahasa (dominan: {lang_obj['name']}). Periksa pilihan bahasa secara manual."
        if is_mixed
        else f"Terdeteksi indikasi bahasa: {lang_obj['name']} (bukan jaminan mutlak; pilih manual jika kurang tepat)."
    )
    return {
        "status": status,
        "detected_language": top_id,
        "detected_language_name": lang_obj["name"],
        "dialect_hint": dialect_hints.get(top_id),
        "is_mixed": is_mixed,
        "is_ambiguous": False,
        "candidates": candidates,
        "matched_markers": matched_tokens.get(top_id, []),
        "message": msg,
        "manual_selection_required": is_mixed,
    }
