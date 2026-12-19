import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bookmark, CheckCircle2, Globe, HelpCircle } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { api } from '../../src/services/api';
import { StatusBadge } from '../../src/components/StatusBadge';
import { COLORS } from '../../src/theme/colors';
import type { LanguageDetail } from '../../src/types/api';

export default function LanguageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { languages, dictionary, setTargetLanguage, toggleFavorite, isFavorited } = useApp();

  const [detail, setDetail] = useState<LanguageDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [quizRevealed, setQuizRevealed] = useState(false);

  const fallbackLang = languages.find((l) => l.id === id);
  const vocabList = dictionary.filter((d) => d.language_id === id);
  const wordOfTheDay = vocabList[0];

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const res = await api.getLanguageDetail(id);
        setDetail(res);
      } catch {
        setDetail(
          fallbackLang
            ? { ...fallbackLang, dialects: [], vocabulary_count: vocabList.length }
            : null
        );
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.indigo} />
      </View>
    );
  }

  const lang = detail || (fallbackLang ? { ...fallbackLang, dialects: [], vocabulary_count: vocabList.length } : null);
  if (!lang) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Bahasa tidak ditemukan.</Text>
      </View>
    );
  }

  const saved = isFavorited(lang.id, 'language');

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroName}>{lang.name}</Text>
            <Text style={styles.heroMeta}>
              {lang.region} {lang.iso_639_3 ? `• ISO ${lang.iso_639_3.toUpperCase()}` : ''}
              {lang.glottocode ? ` • Glottolog ${lang.glottocode}` : ''}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              toggleFavorite({
                item_type: 'language',
                reference_id: lang.id,
                source_text: lang.name,
                note: `${lang.region} • ${lang.support_status}`,
              })
            }
          >
            <Bookmark
              size={22}
              color={saved ? COLORS.gold : '#FFFFFF'}
              fill={saved ? COLORS.gold : 'transparent'}
            />
          </TouchableOpacity>
        </View>
        <View style={{ marginTop: 10 }}>
          <StatusBadge status={lang.support_status} />
        </View>
        <Text style={styles.heroDesc}>{lang.description}</Text>

        {lang.support_status === 'BETA' || lang.support_status === 'FULLY_SUPPORTED' ? (
          <TouchableOpacity
            style={styles.useBtn}
            onPress={() => {
              setTargetLanguage(lang.id);
              router.replace('/(tabs)');
            }}
          >
            <Text style={styles.useBtnText}>Terjemahkan dengan {lang.name}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.infoNote}>
            <Text style={styles.infoNoteText}>
              Status saat ini belum mendukung penerjemahan kalimat otomatis. Anda tetap dapat mempelajari profil, dialek, dan kosakata yang tersedia.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHead}>
          <Globe size={16} color={COLORS.terracotta} />
          <Text style={styles.sectionTitle}>Identitas & Konteks Budaya</Text>
        </View>
        <Text style={styles.metaItem}>Rumpun: {lang.family || 'Belum tercatat'}</Text>
        <Text style={styles.metaItem}>Provinsi: {lang.provinces.join(', ')}</Text>
        <Text style={styles.metaItem}>Sistem tulis: {lang.writing_system || 'Latin'}</Text>
        <Text style={styles.metaItem}>Dukungan suara TTS: {lang.tts_supported ? 'Tersedia' : 'Belum tersedia'}</Text>
        {lang.cultural_note ? <Text style={styles.culturalText}>{lang.cultural_note}</Text> : null}
        {lang.source ? (
          <Text style={styles.sourceText}>
            Sumber: {lang.source.name} ({lang.source.license})
          </Text>
        ) : null}
      </View>

      {lang.dialects.length > 0 ? (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Dialek & Varietas ({lang.dialects.length})</Text>
          {lang.dialects.map((d) => (
            <View key={d.id} style={styles.dialectRow}>
              <Text style={styles.dialectName}>{d.name}</Text>
              <Text style={styles.dialectMeta}>
                {d.register || 'Umum'} {d.area ? `• ${d.area}` : ''}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {wordOfTheDay ? (
        <View style={[styles.sectionCard, { backgroundColor: COLORS.goldSoft }]}>
          <View style={styles.sectionHead}>
            <HelpCircle size={16} color={COLORS.terracotta} />
            <Text style={styles.sectionTitle}>Latihan Kosakata Ringan (Materi Belajar DEMO)</Text>
          </View>
          <Text style={styles.quizPrompt}>
            Apa arti kata "{wordOfTheDay.word}" dalam Bahasa Indonesia?
          </Text>
          {quizRevealed ? (
            <View style={styles.quizAnswer}>
              <CheckCircle2 size={16} color={COLORS.emerald} />
              <Text style={styles.quizAnswerText}>
                {wordOfTheDay.indonesian_translation}
                {wordOfTheDay.context_note ? ` — ${wordOfTheDay.context_note}` : ''}
              </Text>
            </View>
          ) : (
            <TouchableOpacity style={styles.revealBtn} onPress={() => setQuizRevealed(true)}>
              <Text style={styles.revealBtnText}>Lihat Jawaban</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Kosakata Dasar ({vocabList.length})</Text>
        {vocabList.length === 0 ? (
          <Text style={styles.emptyText}>Belum ada entri kosakata dasar untuk bahasa ini.</Text>
        ) : (
          vocabList.map((v) => (
            <View key={v.id} style={styles.vocabRow}>
              <Text style={styles.vocabWord}>{v.word}</Text>
              <Text style={styles.vocabMeaning}>{v.indonesian_translation}</Text>
              {v.example_sentence ? (
                <Text style={styles.vocabEx}>"{v.example_sentence}"</Text>
              ) : null}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background },
  heroCard: { backgroundColor: COLORS.indigo, borderRadius: 20, padding: 18, marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  heroName: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  heroMeta: { fontSize: 12, color: '#CBD7E6', marginTop: 3 },
  heroDesc: { fontSize: 13, lineHeight: 20, color: '#E8EEF5', marginTop: 12 },
  useBtn: {
    backgroundColor: COLORS.terracotta,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  useBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  infoNote: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    padding: 10,
    marginTop: 14,
  },
  infoNoteText: { color: '#F3EFE8', fontSize: 12, lineHeight: 17 },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.indigo, marginBottom: 6 },
  metaItem: { fontSize: 13, color: COLORS.textPrimary, marginBottom: 4 },
  culturalText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginTop: 6 },
  sourceText: { fontSize: 11, color: COLORS.textMuted, marginTop: 8, fontStyle: 'italic' },
  dialectRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  dialectName: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  dialectMeta: { fontSize: 12, color: COLORS.textSecondary },
  quizPrompt: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 10 },
  revealBtn: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
  },
  revealBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  quizAnswer: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  quizAnswerText: { fontSize: 13, color: COLORS.emerald, fontWeight: '600', flex: 1 },
  vocabRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  vocabWord: { fontSize: 15, fontWeight: '700', color: COLORS.indigo },
  vocabMeaning: { fontSize: 13, color: COLORS.textPrimary },
  vocabEx: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 2 },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
});
