export type SupportStatus =
  | 'FULLY_SUPPORTED'
  | 'BETA'
  | 'DICTIONARY_ONLY'
  | 'CATALOG_ONLY'
  | 'NOT_AVAILABLE';

export interface DialectItem {
  id: string;
  language_id: string;
  name: string;
  register?: string | null;
  area?: string | null;
  notes?: string | null;
}

export interface DataSourceItem {
  source_id: string;
  name: string;
  url?: string | null;
  license: string;
  notes?: string | null;
}

export interface LanguageSummary {
  id: string;
  name: string;
  alt_names: string[];
  iso_639_3?: string | null;
  glottocode?: string | null;
  family?: string | null;
  region: string;
  provinces: string[];
  writing_system?: string | null;
  support_status: SupportStatus;
  native_validation_status: string;
  tts_supported: boolean;
  tts_locale?: string | null;
  stt_supported: boolean;
  stt_locale?: string | null;
  is_popular: boolean;
  description?: string | null;
  cultural_note?: string | null;
  source_id?: string | null;
  license?: string | null;
  dialect_count: number;
}

export interface LanguageDetail extends LanguageSummary {
  dialects: DialectItem[];
  source?: DataSourceItem | null;
  vocabulary_count: number;
}

export interface TranslateResponse {
  history_id?: string | null;
  supported: boolean;
  source_language: string;
  source_language_name: string;
  target_language: string;
  target_language_name: string;
  dialect?: string | null;
  source_text: string;
  translated_text?: string | null;
  literal_meaning?: string | null;
  context_note: string;
  alternatives: string[];
  ambiguity_warning?: string | null;
  pivot_language?: string | null;
  pivot_notice?: string | null;
  support_status: SupportStatus;
  validation_status: string;
  reliability_label: string;
  method: string;
  tts_supported: boolean;
  tts_notice: string;
  latency_ms: number;
}

export interface DictionaryEntry {
  id: string;
  language_id: string;
  language_name?: string | null;
  dialect?: string | null;
  word: string;
  indonesian_translation: string;
  literal_meaning?: string | null;
  context_note?: string | null;
  pronunciation?: string | null;
  formality?: string | null;
  category?: string | null;
  region?: string | null;
  example_sentence?: string | null;
  example_translation?: string | null;
  source_reference?: string | null;
  license?: string | null;
  validation_status: string;
}

export interface FavoriteItem {
  id: string;
  item_type: 'translation' | 'language' | 'dictionary';
  reference_id?: string | null;
  source_language?: string | null;
  target_language?: string | null;
  dialect?: string | null;
  source_text?: string | null;
  translated_text?: string | null;
  note?: string | null;
  created_at: string;
}

export interface HistoryItem {
  id: string;
  source_language: string;
  target_language: string;
  dialect?: string | null;
  source_text: string;
  translated_text: string;
  literal_meaning?: string | null;
  context_note?: string | null;
  pivot_language?: string | null;
  method: string;
  validation_status: string;
  created_at: string;
}

export interface AnalyzeResponse {
  analysis_id: string;
  original_text: string;
  normalized_text: string;
  risk_level: 'Rendah' | 'Sedang' | 'Tinggi';
  risk_color: 'green' | 'yellow' | 'red';
  detected_tone: string;
  highlighted_phrases: string[];
  cultural_explanation: string;
  suggestions: string[];
  analysis_method: string;
  latency_ms: number;
}

export type LanguageDetectStatus = 'detected' | 'ambiguous' | 'mixed' | 'unrecognized';

export interface LanguageDetectCandidate {
  language_id: string;
  language_name: string;
  dialect_hint: string | null;
  support_status: string;
  matched_markers: string[];
  evidence_count: number;
}

export interface LanguageDetectResponse {
  status: LanguageDetectStatus;
  detected_language: string | null;
  detected_language_name: string | null;
  dialect_hint: string | null;
  is_mixed: boolean;
  is_ambiguous: boolean;
  candidates: LanguageDetectCandidate[];
  matched_markers: string[];
  message: string;
  manual_selection_required: boolean;
}
