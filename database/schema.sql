-- PostgreSQL / Supabase deployment schema for SandiLokal — Bahasa Nusantara
-- Tagline: "Satukan Nusantara Melalui Bahasa."
-- Local development uses SQLite (backend/data/sandilokal.sqlite3) with matching table structure.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Data sources & licenses
CREATE TABLE IF NOT EXISTS data_sources (
    source_id VARCHAR(64) PRIMARY KEY,
    name TEXT NOT NULL,
    url TEXT,
    license TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Languages catalog
CREATE TABLE IF NOT EXISTS languages (
    id VARCHAR(32) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    alt_names JSONB NOT NULL DEFAULT '[]'::jsonb,
    iso_639_3 VARCHAR(10),
    glottocode VARCHAR(16),
    family TEXT,
    region VARCHAR(80) NOT NULL,
    provinces JSONB NOT NULL DEFAULT '[]'::jsonb,
    writing_system VARCHAR(120),
    support_status VARCHAR(30) NOT NULL CHECK (
        support_status IN ('FULLY_SUPPORTED', 'BETA', 'DICTIONARY_ONLY', 'CATALOG_ONLY', 'NOT_AVAILABLE')
    ),
    native_validation_status VARCHAR(40) NOT NULL DEFAULT 'unverified',
    tts_supported BOOLEAN NOT NULL DEFAULT FALSE,
    tts_locale VARCHAR(20),
    stt_supported BOOLEAN NOT NULL DEFAULT FALSE,
    stt_locale VARCHAR(20),
    is_popular BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT,
    cultural_note TEXT,
    source_id VARCHAR(64) REFERENCES data_sources(source_id),
    license TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_languages_region ON languages(region);
CREATE INDEX IF NOT EXISTS idx_languages_status ON languages(support_status);

-- 3. Language variants (sub-varieties / speech registers)
CREATE TABLE IF NOT EXISTS language_variants (
    id VARCHAR(64) PRIMARY KEY,
    language_id VARCHAR(32) NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    register_level VARCHAR(60),
    notes TEXT,
    source_id VARCHAR(64) REFERENCES data_sources(source_id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Dialects
CREATE TABLE IF NOT EXISTS dialects (
    id VARCHAR(64) PRIMARY KEY,
    language_id VARCHAR(32) NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    register VARCHAR(80),
    area TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dialects_language ON dialects(language_id);

-- 5. Validated translations / parallel pairs
CREATE TABLE IF NOT EXISTS translations (
    id BIGSERIAL PRIMARY KEY,
    source_language VARCHAR(32) NOT NULL REFERENCES languages(id),
    target_language VARCHAR(32) NOT NULL REFERENCES languages(id),
    dialect VARCHAR(100),
    source_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    literal_meaning TEXT,
    context_note TEXT,
    source_reference TEXT,
    license TEXT,
    validation_status VARCHAR(40) NOT NULL DEFAULT 'demo' CHECK (
        validation_status IN ('reviewed', 'community_pending', 'ai_generated_unverified', 'demo', 'demo_pending_native_review')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_translations_pair ON translations(source_language, target_language);

-- 6. Vocabulary (Kamus Nusantara)
CREATE TABLE IF NOT EXISTS vocabulary (
    id VARCHAR(64) PRIMARY KEY,
    language_id VARCHAR(32) NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    dialect VARCHAR(100),
    word VARCHAR(200) NOT NULL,
    indonesian_translation TEXT NOT NULL,
    literal_meaning TEXT,
    context_note TEXT,
    pronunciation VARCHAR(200),
    formality VARCHAR(80),
    category VARCHAR(80) DEFAULT 'Kosakata Dasar',
    region VARCHAR(80),
    source_reference TEXT,
    license TEXT,
    validation_status VARCHAR(40) NOT NULL DEFAULT 'demo',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_lang ON vocabulary(language_id);
CREATE INDEX IF NOT EXISTS idx_vocabulary_word ON vocabulary(LOWER(word));

-- 7. Example sentences
CREATE TABLE IF NOT EXISTS example_sentences (
    id BIGSERIAL PRIMARY KEY,
    vocabulary_id VARCHAR(64) REFERENCES vocabulary(id) ON DELETE CASCADE,
    language_id VARCHAR(32) NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
    dialect VARCHAR(100),
    sentence_text TEXT NOT NULL,
    translation_id TEXT NOT NULL,
    context_note TEXT,
    validation_status VARCHAR(40) NOT NULL DEFAULT 'demo',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Translation history
CREATE TABLE IF NOT EXISTS translation_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64),
    source_language VARCHAR(32) NOT NULL,
    target_language VARCHAR(32) NOT NULL,
    dialect VARCHAR(100),
    source_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    literal_meaning TEXT,
    context_note TEXT,
    pivot_language VARCHAR(32),
    method VARCHAR(60) NOT NULL,
    validation_status VARCHAR(40) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_translation_history_created ON translation_history(created_at DESC);

-- 9. User favorites
CREATE TABLE IF NOT EXISTS user_favorites (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(64),
    item_type VARCHAR(30) NOT NULL CHECK (item_type IN ('translation', 'language', 'dictionary')),
    reference_id VARCHAR(120),
    source_language VARCHAR(32),
    target_language VARCHAR(32),
    dialect VARCHAR(100),
    source_text TEXT,
    translated_text TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 10. Translation feedback (native-speaker & user corrections awaiting review)
CREATE TABLE IF NOT EXISTS translation_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    history_id UUID REFERENCES translation_history(id) ON DELETE SET NULL,
    source_language VARCHAR(32) NOT NULL,
    target_language VARCHAR(32) NOT NULL,
    dialect VARCHAR(100),
    source_text TEXT NOT NULL,
    suggested_correction TEXT,
    is_helpful BOOLEAN,
    comment TEXT,
    contributor_role VARCHAR(60) DEFAULT 'pengguna',
    review_status VARCHAR(30) NOT NULL DEFAULT 'pending_review' CHECK (
        review_status IN ('pending_review', 'approved', 'rejected')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 11. Dataset validation log
CREATE TABLE IF NOT EXISTS dataset_validation (
    id BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(40) NOT NULL,
    entity_id VARCHAR(120) NOT NULL,
    validator_name VARCHAR(120),
    status VARCHAR(40) NOT NULL,
    notes TEXT,
    validated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Legacy SandiLokal nuance analysis table (preserved as secondary feature)
CREATE TABLE IF NOT EXISTS analysis_logs (
    analysis_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mode VARCHAR(30) NOT NULL CHECK (mode IN ('cek_kirim', 'pahami_masuk')),
    profile VARCHAR(100) NOT NULL,
    original_text TEXT NOT NULL,
    normalized_text TEXT NOT NULL,
    risk_level VARCHAR(20) NOT NULL CHECK (risk_level IN ('Rendah', 'Sedang', 'Tinggi')),
    risk_color VARCHAR(10) NOT NULL CHECK (risk_color IN ('green', 'yellow', 'red')),
    detected_tone VARCHAR(120) NOT NULL,
    highlighted_phrases JSONB NOT NULL DEFAULT '[]'::jsonb,
    cultural_explanation TEXT NOT NULL,
    suggestions JSONB NOT NULL DEFAULT '[]'::jsonb,
    matched_glossary JSONB NOT NULL DEFAULT '[]'::jsonb,
    analysis_method VARCHAR(30) NOT NULL,
    latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
    is_helpful BOOLEAN DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data riwayat & favorit dipisah per perangkat (header X-Device-Id)
CREATE INDEX IF NOT EXISTS idx_trans_hist_device ON translation_history (device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_favorites_device ON user_favorites (device_id, created_at DESC);
