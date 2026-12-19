import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, Search } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { COLORS, REGIONS } from '../../src/theme/colors';

export default function DictionaryScreen() {
  const { dictionary, toggleFavorite, isFavorited } = useApp();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('Semua');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dictionary.filter((entry) => {
      if (region !== 'Semua' && entry.region !== region) return false;
      if (!q) return true;
      return (
        entry.word.toLowerCase().includes(q) ||
        entry.indonesian_translation.toLowerCase().includes(q) ||
        (entry.language_name || '').toLowerCase().includes(q) ||
        (entry.region || '').toLowerCase().includes(q) ||
        (entry.context_note || '').toLowerCase().includes(q)
      );
    });
  }, [dictionary, query, region]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Kamus Nusantara</Text>
        <Text style={styles.subtitle}>
          Kosakata, contoh kalimat, dialek, dan catatan budaya daerah
        </Text>
      </View>
      <OfflineBanner />

      <View style={styles.body}>
        <View style={styles.searchBox}>
          <Search size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari kata, arti Indonesia, bahasa, atau wilayah..."
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {REGIONS.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, region === r && styles.chipActive]}
              onPress={() => setRegion(r)}
            >
              <Text style={[styles.chipText, region === r && styles.chipTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24, paddingTop: 4 }}
          renderItem={({ item }) => {
            const saved = isFavorited(item.id, 'dictionary');
            return (
              <View style={styles.card}>
                <View style={styles.topRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.langTag}>
                      {item.language_name || item.language_id.toUpperCase()}
                      {item.dialect ? ` • ${item.dialect}` : ''}
                    </Text>
                    <Text style={styles.word}>{item.word}</Text>
                    <Text style={styles.meaning}>Artinya: {item.indonesian_translation}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() =>
                      toggleFavorite({
                        item_type: 'dictionary',
                        reference_id: item.id,
                        source_language: item.language_id,
                        target_language: 'id',
                        dialect: item.dialect,
                        source_text: item.word,
                        translated_text: item.indonesian_translation,
                        note: item.context_note,
                      })
                    }
                    accessibilityLabel="Simpan kata ke favorit"
                  >
                    <Bookmark
                      size={20}
                      color={saved ? COLORS.terracotta : COLORS.textMuted}
                      fill={saved ? COLORS.terracotta : 'transparent'}
                    />
                  </TouchableOpacity>
                </View>

                {item.pronunciation ? (
                  <Text style={styles.metaLine}>Pelafalan: {item.pronunciation}</Text>
                ) : null}
                {item.context_note ? (
                  <Text style={styles.context}>{item.context_note}</Text>
                ) : null}
                {item.example_sentence ? (
                  <View style={styles.exampleBox}>
                    <Text style={styles.exampleText}>"{item.example_sentence}"</Text>
                    {item.example_translation ? (
                      <Text style={styles.exampleTrans}>{item.example_translation}</Text>
                    ) : null}
                  </View>
                ) : null}
                <View style={styles.footerRow}>
                  <Text style={styles.footerMeta}>{item.formality || 'Umum'}</Text>
                  <Text style={styles.validationTag}>
                    {item.validation_status === 'reviewed' ? 'Reviewed' : 'Seed / DEMO'}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>Tidak ada kosakata yang cocok dengan pencarian Anda.</Text>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.indigo },
  header: { backgroundColor: COLORS.indigo, paddingHorizontal: 20, paddingVertical: 14 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.textOnDark },
  subtitle: { fontSize: 12, color: '#CBD7E6', marginTop: 2 },
  body: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 16, paddingTop: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  chipScroll: { flexGrow: 0, marginBottom: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  chipTextActive: { color: COLORS.textOnDark },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 },
  langTag: { fontSize: 11, fontWeight: '700', color: COLORS.terracotta, textTransform: 'uppercase' },
  word: { fontSize: 20, fontWeight: '800', color: COLORS.indigo, marginTop: 2 },
  meaning: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 2 },
  metaLine: { fontSize: 12, color: COLORS.textSecondary, marginTop: 6, fontStyle: 'italic' },
  context: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginTop: 6 },
  exampleBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  exampleText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  exampleTrans: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  footerMeta: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600' },
  validationTag: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.statusDictText,
    backgroundColor: COLORS.statusDictBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  empty: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 32, fontSize: 14 },
});
