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
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Search, Sparkles } from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { StatusBadge } from '../src/components/StatusBadge';
import { COLORS, REGIONS } from '../src/theme/colors';

export default function LanguagePickerModal() {
  const { target } = useLocalSearchParams<{ target?: 'source' | 'target' }>();
  const isSource = target === 'source';

  const {
    languages,
    sourceLanguage,
    targetLanguage,
    recentLanguageIds,
    setSourceLanguage,
    setTargetLanguage,
  } = useApp();

  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('Semua');

  const selectedId = isSource ? sourceLanguage : targetLanguage;

  const recentLanguages = useMemo(
    () =>
      recentLanguageIds
        .map((id) => languages.find((l) => l.id === id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [recentLanguageIds, languages]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return languages.filter((lang) => {
      if (region !== 'Semua' && lang.region !== region) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q) ||
        (lang.iso_639_3 || '').toLowerCase().includes(q)
      );
    });
  }, [languages, query, region]);

  const choose = (id: string) => {
    if (isSource) setSourceLanguage(id);
    else setTargetLanguage(id);
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <Search size={18} color={COLORS.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Cari nama bahasa atau wilayah..."
          placeholderTextColor={COLORS.textMuted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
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

      {isSource && !query && region === 'Semua' ? (
        <TouchableOpacity style={styles.autoCard} onPress={() => choose('auto')}>
          <View style={styles.autoLeft}>
            <Sparkles size={18} color={COLORS.indigo} />
            <View>
              <Text style={styles.autoTitle}>Deteksi Otomatis</Text>
              <Text style={styles.autoSub}>Hanya untuk penanda bahasa yang didukung (Beta)</Text>
            </View>
          </View>
          {selectedId === 'auto' ? <Check size={18} color={COLORS.indigo} /> : null}
        </TouchableOpacity>
      ) : null}

      {recentLanguages.length > 0 && !query && region === 'Semua' ? (
        <View style={styles.recentBlock}>
          <Text style={styles.sectionLabel}>Baru Digunakan</Text>
          <View style={styles.recentGrid}>
            {recentLanguages.map((lang) => (
              <TouchableOpacity
                key={lang.id}
                style={styles.recentPill}
                onPress={() => choose(lang.id)}
              >
                <Text style={styles.recentText}>{lang.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}

      <Text style={styles.sectionLabel}>Semua Bahasa ({filtered.length})</Text>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 32 }}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => choose(item.id)}>
            <View style={{ flex: 1 }}>
              <View style={styles.itemTop}>
                <Text style={styles.itemName}>{item.name}</Text>
                <StatusBadge status={item.support_status} compact />
              </View>
              <Text style={styles.itemMeta}>
                {item.region} • {item.dialect_count} dialek/ragam
              </Text>
            </View>
            {selectedId === item.id ? <Check size={18} color={COLORS.indigo} /> : null}
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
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
  chipRow: { flexGrow: 0, marginBottom: 12 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  chipTextActive: { color: COLORS.textOnDark },
  autoCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.indigoSoft,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  autoLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  autoTitle: { fontSize: 14, fontWeight: '700', color: COLORS.indigo },
  autoSub: { fontSize: 11, color: COLORS.textSecondary },
  recentBlock: { marginBottom: 12 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  recentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recentPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  recentText: { fontSize: 12, fontWeight: '600', color: COLORS.indigo },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
    gap: 10,
  },
  itemTop: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  itemName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  itemMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
});
