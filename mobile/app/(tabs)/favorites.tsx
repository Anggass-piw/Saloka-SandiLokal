import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, Trash2 } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { COLORS } from '../../src/theme/colors';

const TABS = [
  { key: 'all', label: 'Semua' },
  { key: 'translation', label: 'Terjemahan' },
  { key: 'dictionary', label: 'Kamus' },
  { key: 'language', label: 'Bahasa' },
];

export default function FavoritesScreen() {
  const { favorites, toggleFavorite, getLanguageName } = useApp();
  const [filter, setFilter] = useState<string>('all');

  const items = favorites.filter((f) => (filter === 'all' ? true : f.item_type === filter));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Favorit</Text>
        <Text style={styles.subtitle}>Tersimpan lokal & siap dibuka kapan saja saat offline</Text>
      </View>
      <OfflineBanner />

      <View style={styles.body}>
        <View style={styles.tabRow}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabPill, filter === t.key && styles.tabPillActive]}
              onPress={() => setFilter(t.key)}
            >
              <Text style={[styles.tabText, filter === t.key && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.typeLabel}>
                    {item.item_type.toUpperCase()}
                    {item.source_language && item.target_language
                      ? ` • ${getLanguageName(item.source_language)} → ${getLanguageName(item.target_language)}`
                      : ''}
                  </Text>
                  <Text style={styles.sourceText}>{item.source_text || item.reference_id}</Text>
                  {item.translated_text ? (
                    <Text style={styles.translatedText}>{item.translated_text}</Text>
                  ) : null}
                  {item.note ? <Text style={styles.note}>{item.note}</Text> : null}
                </View>
                <TouchableOpacity
                  onPress={() =>
                    toggleFavorite({
                      item_type: item.item_type,
                      reference_id: item.reference_id,
                      source_language: item.source_language,
                      target_language: item.target_language,
                      dialect: item.dialect,
                      source_text: item.source_text,
                      translated_text: item.translated_text,
                      note: item.note,
                    })
                  }
                  accessibilityLabel="Hapus favorit"
                >
                  <Trash2 size={18} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Bookmark size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Belum ada item favorit</Text>
              <Text style={styles.emptySub}>
                Simpan hasil terjemahan, kosakata kamus, atau bahasa daerah pilihan Anda.
              </Text>
            </View>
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
  body: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  tabPillActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  tabText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  tabTextActive: { color: COLORS.textOnDark },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  typeLabel: { fontSize: 10, fontWeight: '700', color: COLORS.terracotta, marginBottom: 4 },
  sourceText: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  translatedText: { fontSize: 17, fontWeight: '700', color: COLORS.indigo, marginTop: 4 },
  note: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  emptyBox: { alignItems: 'center', paddingTop: 64, paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
});
