"""Pydantic schemas for SandiLokal — Bahasa Nusantara API."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

# ── Legacy Nuance Analysis Schemas (Preserved) ───────────────────────────────
AnalysisMode = Literal["cek_kirim", "pahami_masuk"]
RiskLevel = Literal["Rendah", "Sedang", "Tinggi"]
RiskColor = Literal["green", "yellow", "red"]


class AnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000, description="Teks chat yang akan dianalisis")
    mode: AnalysisMode = Field(..., description="Mode analisis pesan")
    profile: str = Field(..., min_length=2, max_length=100, description="Profil atau relasi lawan bicara")

    @field_validator("text")
    @classmethod
    def text_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Pesan tidak boleh hanya berisi spasi.")
        return value

    @field_validator("profile")
    @classmethod
    def profile_must_not_be_blank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Profil lawan bicara wajib diisi.")
        return value


class MatchedTerm(BaseModel):
    term: str
    region_or_group: str
    literal_meaning: str
    pragmatic_meaning: str
    risk_level: RiskLevel


class AnalyzeResponse(BaseModel):
    analysis_id: str
    original_text: str
    normalized_text: str
    risk_level: RiskLevel
    risk_color: RiskColor
    detected_tone: str
    highlighted_phrases: List[str]
    cultural_explanation: str
    suggestions: List[str]
    matched_glossary: List[MatchedTerm]
    analysis_method: Literal["Gemini AI", "Rule-based lokal"]
    latency_ms: int


class FeedbackRequest(BaseModel):
    analysis_id: str = Field(..., min_length=1, max_length=64)
    is_helpful: bool


class GlossaryItem(BaseModel):
    id: int
    term: str
    region_or_group: str
    literal_meaning: str
    pragmatic_meaning: str
    risk_level: RiskLevel
    good_example: str
    bad_example: str


# ── Translator & Nusantara Catalog Schemas ───────────────────────────────────
SupportStatus = Literal[
    "FULLY_SUPPORTED",
    "BETA",
    "DICTIONARY_ONLY",
    "CATALOG_ONLY",
    "NOT_AVAILABLE",
]

FavoriteType = Literal["translation", "language", "dictionary"]


class DialectItem(BaseModel):
    model_config = {"populate_by_name": True}

    id: str
    language_id: str
    name: str
    register_level: Optional[str] = Field(None, alias="register", serialization_alias="register")
    area: Optional[str] = None
    notes: Optional[str] = None


class DataSourceItem(BaseModel):
    source_id: str
    name: str
    url: Optional[str] = None
    license: str
    notes: Optional[str] = None


class LanguageSummary(BaseModel):
    id: str
    name: str
    alt_names: List[str] = []
    iso_639_3: Optional[str] = None
    glottocode: Optional[str] = None
    family: Optional[str] = None
    region: str
    provinces: List[str] = []
    writing_system: Optional[str] = None
    support_status: SupportStatus
    native_validation_status: str
    tts_supported: bool = False
    tts_locale: Optional[str] = None
    stt_supported: bool = False
    stt_locale: Optional[str] = None
    is_popular: bool = False
    description: Optional[str] = None
    cultural_note: Optional[str] = None
    source_id: Optional[str] = None
    license: Optional[str] = None
    dialect_count: int = 0


class LanguageDetail(LanguageSummary):
    dialects: List[DialectItem] = []
    source: Optional[DataSourceItem] = None
    vocabulary_count: int = 0


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000, description="Teks yang akan diterjemahkan")
    source_language: str = Field(..., min_length=2, max_length=32, description="ID bahasa sumber atau 'auto'")
    target_language: str = Field(..., min_length=2, max_length=32, description="ID bahasa tujuan")
    dialect: Optional[str] = Field(None, max_length=100, description="Dialek atau tingkat tutur opsional")
    formality: Optional[str] = Field(None, max_length=60, description="Tingkat formalitas yang diharapkan")

    @field_validator("text")
    @classmethod
    def clean_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Teks tidak boleh kosong.")
        return value


class TranslateResponse(BaseModel):
    history_id: Optional[str] = None
    supported: bool
    source_language: str
    source_language_name: str
    target_language: str
    target_language_name: str
    dialect: Optional[str] = None
    source_text: str
    translated_text: Optional[str] = None
    literal_meaning: Optional[str] = None
    context_note: str
    alternatives: List[str] = []
    ambiguity_warning: Optional[str] = None
    pivot_language: Optional[str] = None
    pivot_notice: Optional[str] = None
    support_status: SupportStatus
    validation_status: str
    reliability_label: str
    method: str
    tts_supported: bool = False
    tts_notice: str
    latency_ms: int


class ConversationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    speaker_language: str = Field(..., min_length=2, max_length=32)
    listener_language: str = Field(..., min_length=2, max_length=32)
    speaker_role: Literal["A", "B"] = "A"
    dialect: Optional[str] = None


class ConversationResponse(BaseModel):
    speaker_role: Literal["A", "B"]
    translation: TranslateResponse


class DictionaryEntry(BaseModel):
    id: str
    language_id: str
    language_name: Optional[str] = None
    dialect: Optional[str] = None
    word: str
    indonesian_translation: str
    literal_meaning: Optional[str] = None
    context_note: Optional[str] = None
    pronunciation: Optional[str] = None
    formality: Optional[str] = None
    category: Optional[str] = None
    region: Optional[str] = None
    example_sentence: Optional[str] = None
    example_translation: Optional[str] = None
    source_reference: Optional[str] = None
    license: Optional[str] = None
    validation_status: str = "demo"


class FavoriteCreateRequest(BaseModel):
    item_type: FavoriteType
    reference_id: Optional[str] = Field(None, max_length=120)
    source_language: Optional[str] = Field(None, max_length=32)
    target_language: Optional[str] = Field(None, max_length=32)
    dialect: Optional[str] = Field(None, max_length=100)
    source_text: Optional[str] = Field(None, max_length=2000)
    translated_text: Optional[str] = Field(None, max_length=2000)
    note: Optional[str] = Field(None, max_length=500)


class FavoriteItem(FavoriteCreateRequest):
    id: str
    created_at: str


class TranslationFeedbackRequest(BaseModel):
    history_id: Optional[str] = Field(None, max_length=64)
    source_language: str = Field(..., min_length=2, max_length=32)
    target_language: str = Field(..., min_length=2, max_length=32)
    dialect: Optional[str] = Field(None, max_length=100)
    source_text: str = Field(..., min_length=1, max_length=2000)
    suggested_correction: Optional[str] = Field(None, max_length=2000)
    is_helpful: Optional[bool] = None
    comment: Optional[str] = Field(None, max_length=1000)
    contributor_role: Optional[str] = Field("pengguna", max_length=60)


class SttRequest(BaseModel):
    audio_base64: str = Field(..., min_length=16, max_length=15_000_000)
    mime_type: str = Field("audio/m4a", max_length=60)
    language_id: str = Field("id", min_length=2, max_length=32)


class SttResponse(BaseModel):
    supported: bool
    language_id: str
    language_name: str
    transcript: Optional[str] = None
    method: str
    message: str
    latency_ms: int


class LanguageDetectRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


class LanguageDetectCandidate(BaseModel):
    language_id: str
    language_name: str
    dialect_hint: Optional[str] = None
    support_status: SupportStatus
    matched_markers: List[str] = []
    evidence_count: int


class LanguageDetectResponse(BaseModel):
    status: Literal["detected", "ambiguous", "mixed", "unrecognized"]
    detected_language: Optional[str] = None
    detected_language_name: Optional[str] = None
    dialect_hint: Optional[str] = None
    is_mixed: bool = False
    is_ambiguous: bool = False
    candidates: List[LanguageDetectCandidate] = []
    matched_markers: List[str] = []
    message: str
    manual_selection_required: bool = False
