import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeftRight,
  ClipboardPaste,
  MessageSquare,
  Mic,
  Settings,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { api } from '../../src/services/api';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { TranslationCard } from '../../src/components/TranslationCard';
import { SpeechRecorderModal } from '../../src/components/SpeechRecorderModal';
import { COLORS } from '../../src/theme/colors';
import type { TranslateResponse } from '../../src/types/api';
import { canAutoTranslateWith, validateTranslateInput } from '../../src/utils/validation';

const POPULAR_SHORTCUTS = [
  { id: 'jv', label: 'Jawa' },
  { id: 'su', label: 'Sunda' },
  { id: 'ban', label: 'Bali' },
  { id: 'min', label: 'Minang' },
  { id: 'mad', label: 'Madura' },
  { id: 'bug', label: 'Bugis' },
  { id: 'bjn', label: 'Banjar' },
];

export default function TranslateScreen() {
  const {
    sourceLanguage,
    targetLanguage,
    selectedDialect,
    setTargetLanguage,
    swapLanguages,
    getLanguageName,
    speechRate,
    addHistoryEntry,
    toggleFavorite,
    isFavorited,
  } = useApp();

  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TranslateResponse | null>(null);
  const [sttVisible, setSttVisible] = useState(false);
  const [detectionNotice, setDetectionNotice] = useState<string | null>(null);

  const handleTranslate = async () => {
    const validationError = validateTranslateInput(inputText);
    if (validationError) {
      Alert.alert('Teks Belum Sesuai', validationError);
      return;
    }
    const trimmed = inputText.trim();
    setLoading(true);
    setResult(null);
    setDetectionNotice(null);
    try {
      let resolvedSourceLanguage = sourceLanguage;
      if (sourceLanguage === 'auto') {
        const detection = await api.detectLanguage(trimmed);
        if (!canAutoTranslateWith(detection)) {
          const candidates = detection.candidates
            .slice(0, 3)
            .map((candidate) => candidate.language_name)
            .join(', ');
          const detail = candidates ? `\nKemungkinan bahasa: ${candidates}.` : '';
          Alert.alert(
            detection.status === 'mixed'
              ? 'Teks Campuran'
              : detection.status === 'ambiguous'
                ? 'Bahasa Belum Pasti'
                : 'Bahasa Belum Dikenali',
            `${detection.message}${detail}\nSilakan pilih bahasa sumber secara manual.`,
            [
              { text: 'Pilih Bahasa', onPress: () => router.push({ pathname: '/language-picker', params: { target: 'source' } }) },
              { text: 'OK', style: 'cancel' },
            ]
          );
          return;
        }
        resolvedSourceLanguage = detection.detected_language;
        setDetectionNotice(`Terdeteksi: ${detection.detected_language_name}${detection.dialect_hint ? ` • ${detection.dialect_hint}` : ''}.`);
      }
      const res = await api.translate({
        text: trimmed,
        source_language: resolvedSourceLanguage,
        target_language: targetLanguage,
        dialect: selectedDialect,
      });
      setResult(res);
      if (res.supported && res.translated_text) {
        addHistoryEntry({
          id: res.history_id || `local_${Date.now()}`,
          source_language: res.source_language,
          target_language: res.target_language,
          dialect: res.dialect,
          source_text: res.source_text,
          translated_text: res.translated_text,
          literal_meaning: res.literal_meaning,
          context_note: res.context_note,
          pivot_language: res.pivot_language,
          method: res.method,
          validation_status: res.validation_status,
          created_at: new Date().toISOString(),
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal terhubung ke server terjemahan.';
      Alert.alert('Koneksi Bermasalah', msg);
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    const clip = await Clipboard.getStringAsync();
    if (clip) setInputText(clip);
  };

  const handleMicPress = () => {
    setSttVisible(true);
  };

  const handleConfirmSpeech = (transcribed: string) => {
    setInputText(transcribed);
  };

  const handleSuggestCorrection = () => {
    if (!result) return;
    Alert.alert(
      'Usulan Koreksi',
      'Kirim umpan balik bahwa hasil terjemahan ini perlu ditinjau penutur asli?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Kirim Laporan',
          onPress: async () => {
            try {
              const res = await api.submitTranslationFeedback({
                history_id: result.history_id,
                source_language: result.source_language,
                target_language: result.target_language,
                dialect: result.dialect,
                source_text: result.source_text,
                is_helpful: false,
                comment: 'Perlu peninjauan penutur asli dari aplikasi mobile.',
              });
              Alert.alert('Terima kasih', res.message);
            } catch {
              Alert.alert('Offline', 'Laporan koreksi memerlukan koneksi ke server.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header Nusantara */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>SANDILOKAL</Text>
          <Text style={styles.tagline}>Satukan Nusantara Melalui Bahasa.</Text>
        </View>
        <TouchableOpacity
          style={styles.iconHeaderBtn}
          onPress={() => router.push('/settings')}
          accessibilityLabel="Pengaturan"
        >
          <Settings size={20} color={COLORS.textOnDark} />
        </TouchableOpacity>
      </View>

      <OfflineBanner />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Language Pair Selector Bar */}
          <View style={styles.langBar}>
            <TouchableOpacity
              style={styles.langChip}
              onPress={() => router.push({ pathname: '/language-picker', params: { target: 'source' } })}
            >
              <Text style={styles.langChipRole}>Dari</Text>
              <Text style={styles.langChipName} numberOfLines={1}>
                {getLanguageName(sourceLanguage)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.swapBtn}
              onPress={swapLanguages}
              accessibilityLabel="Tukar bahasa sumber dan tujuan"
            >
              <ArrowLeftRight size={18} color={COLORS.textOnDark} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.langChip}
              onPress={() => router.push({ pathname: '/language-picker', params: { target: 'target' } })}
            >
              <Text style={styles.langChipRole}>Ke</Text>
              <Text style={styles.langChipName} numberOfLines={1}>
                {getLanguageName(targetLanguage)}
                {selectedDialect ? ` (${selectedDialect})` : ''}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Input Card */}
          <View style={styles.inputCard}>
            <View style={styles.inputTopBar}>
              <Text style={styles.inputHint}>Masukkan teks untuk diterjemahkan</Text>
              {inputText.length > 0 ? (
                <TouchableOpacity onPress={() => { setInputText(''); setResult(null); }}>
                  <X size={18} color={COLORS.textMuted} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TextInput
              style={styles.textInput}
              multiline
              placeholder="Contoh: Terima kasih, Apa kabar?, atau Nggih Pak..."
              placeholderTextColor={COLORS.textMuted}
              value={inputText}
              onChangeText={(value) => { setInputText(value); setDetectionNotice(null); setResult(null); }}
              maxLength={2000}
              textAlignVertical="top"
            />
            <View style={styles.inputActions}>
              <View style={styles.leftTools}>
                <TouchableOpacity style={styles.toolPill} onPress={handlePaste}>
                  <ClipboardPaste size={15} color={COLORS.indigo} />
                  <Text style={styles.toolPillText}>Tempel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.toolPill} onPress={handleMicPress}>
                  <Mic size={15} color={COLORS.indigo} />
                  <Text style={styles.toolPillText}>Suara</Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={[styles.translateBtn, (!inputText.trim() || loading) && styles.translateBtnDisabled]}
                onPress={handleTranslate}
                disabled={!inputText.trim() || loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={COLORS.textOnDark} />
                ) : (
                  <Text style={styles.translateBtnText}>Terjemahkan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {detectionNotice ? (
            <View style={styles.detectionNotice}>
              <Sparkles size={15} color={COLORS.indigo} />
              <Text style={styles.detectionNoticeText}>{detectionNotice}</Text>
            </View>
          ) : null}

          {/* Translation Output Card */}
          {result ? (
            <TranslationCard
              result={result}
              speechRate={speechRate}
              isSaved={isFavorited(result.source_text, 'translation')}
              onToggleFavorite={() =>
                toggleFavorite({
                  item_type: 'translation',
                  source_language: result.source_language,
                  target_language: result.target_language,
                  dialect: result.dialect,
                  source_text: result.source_text,
                  translated_text: result.translated_text || '',
                  note: result.context_note,
                })
              }
              onSuggestCorrection={handleSuggestCorrection}
            />
          ) : null}

          {/* Quick Actions: Conversation & Nuance Analysis (Legacy Feature) */}
          <View style={styles.quickGrid}>
            <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/conversation')}>
              <View style={[styles.quickIcon, { backgroundColor: COLORS.indigoSoft }]}>
                <MessageSquare size={18} color={COLORS.indigo} />
              </View>
              <Text style={styles.quickTitle}>Percakapan</Text>
              <Text style={styles.quickSub}>Dua arah interaktif</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickCard} onPress={() => router.push('/nuance')}>
              <View style={[styles.quickIcon, { backgroundColor: COLORS.goldSoft }]}>
                <Sparkles size={18} color={COLORS.terracotta} />
              </View>
              <Text style={styles.quickTitle}>Analisis Nuansa</Text>
              <Text style={styles.quickSub}>Cek sopan santun pesan</Text>
            </TouchableOpacity>
          </View>

          {/* Popular Languages */}
          <Text style={styles.sectionTitle}>Bahasa Daerah Populer</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.popularRow}>
            {POPULAR_SHORTCUTS.map((lang) => {
              const active = targetLanguage === lang.id;
              return (
                <TouchableOpacity
                  key={lang.id}
                  style={[styles.popularPill, active && styles.popularPillActive]}
                  onPress={() => setTargetLanguage(lang.id)}
                >
                  <Text style={[styles.popularText, active && styles.popularTextActive]}>
                    {lang.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </ScrollView>
      </KeyboardAvoidingView>

      <SpeechRecorderModal
        visible={sttVisible}
        languageId={sourceLanguage === 'auto' ? 'id' : sourceLanguage}
        languageName={getLanguageName(sourceLanguage === 'auto' ? 'id' : sourceLanguage)}
        sttSupported={sourceLanguage === 'id' || sourceLanguage === 'auto'}
        onClose={() => setSttVisible(false)}
        onConfirmText={handleConfirmSpeech}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.indigo },
  header: {
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textOnDark,
    letterSpacing: 1.4,
  },
  tagline: {
    fontSize: 12,
    color: '#CBD7E6',
    marginTop: 2,
  },
  iconHeaderBtn: {
    padding: 8,
    borderRadius: 999,
    backgroundColor: COLORS.indigoLight,
  },
  scrollContent: {
    backgroundColor: COLORS.background,
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  langBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  langChip: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  langChipRole: {
    fontSize: 10,
    color: COLORS.textMuted,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  langChipName: {
    fontSize: 14,
    color: COLORS.indigo,
    fontWeight: '700',
    marginTop: 2,
  },
  swapBtn: {
    backgroundColor: COLORS.terracotta,
    width: 40,
    height: 40,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detectionNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.indigoSoft,
    borderRadius: 12,
    padding: 11,
    marginBottom: 12,
  },
  detectionNoticeText: { flex: 1, fontSize: 12, color: COLORS.indigo, fontWeight: '600' },
  inputCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  inputHint: { fontSize: 12, color: COLORS.textMuted, fontWeight: '600' },
  textInput: {
    fontSize: 18,
    lineHeight: 26,
    minHeight: 110,
    color: COLORS.textPrimary,
    paddingVertical: 4,
  },
  inputActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    paddingTop: 12,
    marginTop: 8,
  },
  leftTools: { flexDirection: 'row', gap: 8 },
  toolPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.indigoSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  toolPillText: { fontSize: 12, color: COLORS.indigo, fontWeight: '600' },
  translateBtn: {
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    minWidth: 112,
    alignItems: 'center',
  },
  translateBtnDisabled: { opacity: 0.45 },
  translateBtnText: { color: COLORS.textOnDark, fontWeight: '700', fontSize: 14 },
  quickGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  quickCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  quickSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 20,
    marginBottom: 10,
  },
  popularRow: { flexDirection: 'row' },
  popularPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  popularPillActive: {
    backgroundColor: COLORS.indigo,
    borderColor: COLORS.indigo,
  },
  popularText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  popularTextActive: { color: COLORS.textOnDark },
});
