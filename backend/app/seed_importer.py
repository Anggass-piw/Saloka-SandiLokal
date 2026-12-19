"""Idempotent dataset seeder and JSON/CSV importer for SandiLokal — Bahasa Nusantara."""

import argparse
import csv
import json
from pathlib import Path
from typing import Any, Dict, List

from . import config, database


def seed_from_catalog(datasets_dir: Path | None = None) -> Dict[str, int]:
    base = datasets_dir or config.DATASETS_DIR
    counts = {"sources": 0, "languages": 0, "dialects": 0, "vocabulary": 0, "examples": 0, "translations": 0}

    catalog_path = base / "languages_catalog.json"
    if catalog_path.exists():
        data = json.loads(catalog_path.read_text(encoding="utf-8"))
        with database.connect() as conn:
            for src in data.get("sources", []):
                conn.execute(
                    """
                    INSERT INTO data_sources (source_id, name, url, license, notes)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(source_id) DO UPDATE SET
                        name=excluded.name, url=excluded.url,
                        license=excluded.license, notes=excluded.notes
                    """,
                    (src["source_id"], src["name"], src.get("url"), src["license"], src.get("notes")),
                )
                counts["sources"] += 1

            for lang in data.get("languages", []):
                conn.execute(
                    """
                    INSERT INTO languages (
                        id, name, alt_names, iso_639_3, glottocode, family, region,
                        provinces, writing_system, support_status, native_validation_status,
                        tts_supported, tts_locale, stt_supported, stt_locale, is_popular,
                        description, cultural_note, source_id, license
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        name=excluded.name, alt_names=excluded.alt_names,
                        iso_639_3=excluded.iso_639_3, glottocode=excluded.glottocode,
                        family=excluded.family, region=excluded.region,
                        provinces=excluded.provinces, writing_system=excluded.writing_system,
                        support_status=excluded.support_status,
                        native_validation_status=excluded.native_validation_status,
                        tts_supported=excluded.tts_supported, tts_locale=excluded.tts_locale,
                        stt_supported=excluded.stt_supported, stt_locale=excluded.stt_locale,
                        is_popular=excluded.is_popular, description=excluded.description,
                        cultural_note=excluded.cultural_note, source_id=excluded.source_id,
                        license=excluded.license
                    """,
                    (
                        lang["id"],
                        lang["name"],
                        json.dumps(lang.get("alt_names", []), ensure_ascii=False),
                        lang.get("iso_639_3"),
                        lang.get("glottocode"),
                        lang.get("family"),
                        lang["region"],
                        json.dumps(lang.get("provinces", []), ensure_ascii=False),
                        lang.get("writing_system"),
                        lang["support_status"],
                        lang.get("native_validation_status", "unverified"),
                        1 if lang.get("tts_supported") else 0,
                        lang.get("tts_locale"),
                        1 if lang.get("stt_supported") else 0,
                        lang.get("stt_locale"),
                        1 if lang.get("is_popular") else 0,
                        lang.get("description"),
                        lang.get("cultural_note"),
                        lang.get("source_id"),
                        lang.get("license"),
                    ),
                )
                counts["languages"] += 1

                for dialect in lang.get("dialects", []):
                    conn.execute(
                        """
                        INSERT INTO dialects (id, language_id, name, register, area, notes)
                        VALUES (?, ?, ?, ?, ?, ?)
                        ON CONFLICT(id) DO UPDATE SET
                            name=excluded.name, register=excluded.register,
                            area=excluded.area, notes=excluded.notes
                        """,
                        (
                            dialect["id"],
                            lang["id"],
                            dialect["name"],
                            dialect.get("register"),
                            dialect.get("area"),
                            dialect.get("notes"),
                        ),
                    )
                    counts["dialects"] += 1

    dict_path = base / "dictionary_entries.json"
    if dict_path.exists():
        data = json.loads(dict_path.read_text(encoding="utf-8"))
        with database.connect() as conn:
            for entry in data.get("entries", []):
                conn.execute(
                    """
                    INSERT INTO vocabulary (
                        id, language_id, dialect, word, indonesian_translation,
                        literal_meaning, context_note, pronunciation, formality,
                        category, region, source_reference, license, validation_status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(id) DO UPDATE SET
                        dialect=excluded.dialect, word=excluded.word,
                        indonesian_translation=excluded.indonesian_translation,
                        literal_meaning=excluded.literal_meaning,
                        context_note=excluded.context_note,
                        pronunciation=excluded.pronunciation,
                        formality=excluded.formality,
                        category=excluded.category, region=excluded.region,
                        source_reference=excluded.source_reference,
                        license=excluded.license, validation_status=excluded.validation_status
                    """,
                    (
                        entry["id"],
                        entry["language_id"],
                        entry.get("dialect"),
                        entry["word"],
                        entry["indonesian_translation"],
                        entry.get("literal_meaning"),
                        entry.get("context_note"),
                        entry.get("pronunciation"),
                        entry.get("formality"),
                        entry.get("category", "Kosakata Dasar"),
                        entry.get("region"),
                        entry.get("source_reference"),
                        entry.get("license"),
                        entry.get("validation_status", "demo"),
                    ),
                )
                counts["vocabulary"] += 1

                if entry.get("example_sentence"):
                    exists = conn.execute(
                        "SELECT 1 FROM example_sentences WHERE vocabulary_id = ? AND sentence_text = ?",
                        (entry["id"], entry["example_sentence"]),
                    ).fetchone()
                    if not exists:
                        conn.execute(
                            """
                            INSERT INTO example_sentences (
                                vocabulary_id, language_id, dialect, sentence_text,
                                translation_id, context_note, validation_status
                            ) VALUES (?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                entry["id"],
                                entry["language_id"],
                                entry.get("dialect"),
                                entry["example_sentence"],
                                entry.get("example_translation", ""),
                                entry.get("context_note"),
                                entry.get("validation_status", "demo"),
                            ),
                        )
                        counts["examples"] += 1

    return counts


def import_translations_file(file_path: Path) -> int:
    """Import parallel translation dataset records from JSON or CSV."""
    suffix = file_path.suffix.casefold()
    records: List[Dict[str, Any]] = []
    if suffix == ".json":
        raw = json.loads(file_path.read_text(encoding="utf-8"))
        records = raw if isinstance(raw, list) else raw.get("translations", [])
    elif suffix == ".csv":
        with file_path.open("r", encoding="utf-8", newline="") as f:
            records = list(csv.DictReader(f))
    else:
        raise ValueError(f"Format file tidak didukung: {suffix}. Gunakan .json atau .csv")

    required = {"source_language", "target_language", "source_text", "translated_text"}
    inserted = 0
    with database.connect() as conn:
        for rec in records:
            if not required.issubset(rec.keys()):
                raise ValueError(f"Kolom wajib tidak lengkap. Diperlukan: {sorted(required)}")
            conn.execute(
                """
                INSERT INTO translations (
                    source_language, target_language, dialect, source_text,
                    translated_text, literal_meaning, context_note,
                    source_reference, license, validation_status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    rec["source_language"].strip(),
                    rec["target_language"].strip(),
                    (rec.get("dialect") or "").strip() or None,
                    rec["source_text"].strip(),
                    rec["translated_text"].strip(),
                    (rec.get("literal_meaning") or "").strip() or None,
                    (rec.get("context_note") or "").strip() or None,
                    (rec.get("source_reference") or "").strip() or "manual_import",
                    (rec.get("license") or "").strip() or "unverified",
                    (rec.get("validation_status") or "demo").strip(),
                ),
            )
            inserted += 1
    return inserted


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed or import datasets into SandiLokal SQLite DB.")
    parser.add_argument("--import-translations", type=str, help="Path ke file JSON/CSV dataset terjemahan.")
    args = parser.parse_args()

    database.init_db()
    if args.import_translations:
        count = import_translations_file(Path(args.import_translations))
        print(f"Imported {count} translation records.")
    else:
        summary = seed_from_catalog()
        print(f"Seeded database: {summary}")
