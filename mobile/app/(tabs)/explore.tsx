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
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { LanguageCard } from '../../src/components/LanguageCard';
import { COLORS, REGIONS } from '../../src/theme/colors';

const STATUS_FILTERS = [
  { key: 'Semua', label: 'Semua Status' },
  { key: 'BETA', label: 'Beta' },
  { key: 'DICTIONARY_ONLY', label: 'Kamus' },
  { key: 'CATALOG_ONLY', label: 'Katalog' },
  { key: 'NOT_AVAILABLE', label: 'Belum Ada' },
];

export default function ExploreScreen() {
  const { languages } = useApp();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string>('Semua');
  const [statusFilter, setStatusFilter] = useState<string>('Semua');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return languages.filter((lang) => {
      if (region !== 'Semua' && lang.region !== region) return false;
      if (statusFilter !== 'Semua' && lang.support_status !== statusFilter) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q) ||
        (lang.iso_639_3 || '').toLowerCase().includes(q) ||
        lang.provinces.some((p) => p.toLowerCase().includes(q)) ||
        lang.alt_names.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [languages, query, region, statusFilter]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Jelajahi Bahasa</Text>
        <Text style={styles.subtitle}>
          Katalog {languages.length} bahasa Nusantara dengan status dukungan transparan
        </Text>
      </View>
      <OfflineBanner />

      <View style={styles.body}>
        <View style={styles.searchBox}>
          <Search size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari bahasa, provinsi, atau kode ISO..."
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {STATUS_FILTERS.map((s) => (
            <TouchableOpacity
              key={s.key}
              style={[styles.statusChip, statusFilter === s.key && styles.statusChipActive]}
              onPress={() => setStatusFilter(s.key)}
            >
              <Text style={[styles.statusText, statusFilter === s.key && styles.statusTextActive]}>
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24, paddingTop: 6 }}
          renderItem={({ item }) => (
            <LanguageCard
              language={item}
              onPress={() => router.push({ pathname: '/language/[id]', params: { id: item.id } })}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>Tidak ada bahasa yang cocok dengan filter Anda.</Text>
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
  chipScroll: { flexGrow: 0, marginBottom: 8 },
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
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceMuted,
    marginRight: 8,
  },
  statusChipActive: { backgroundColor: COLORS.terracotta },
  statusText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  statusTextActive: { color: COLORS.textOnDark },
  emptyBox: { padding: 28, alignItems: 'center' },
  emptyText: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center' },
});
