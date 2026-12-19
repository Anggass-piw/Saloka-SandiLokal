import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { History, Search, Trash2 } from 'lucide-react-native';
import { useApp } from '../../src/context/AppContext';
import { OfflineBanner } from '../../src/components/OfflineBanner';
import { COLORS } from '../../src/theme/colors';

export default function HistoryScreen() {
  const { history, clearAllHistory, getLanguageName } = useApp();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (item) =>
        item.source_text.toLowerCase().includes(q) ||
        item.translated_text.toLowerCase().includes(q) ||
        getLanguageName(item.target_language).toLowerCase().includes(q)
    );
  }, [history, query, getLanguageName]);

  const confirmClear = () => {
    Alert.alert('Hapus Riwayat', 'Yakin ingin menghapus seluruh riwayat terjemahan?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: clearAllHistory },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Riwayat</Text>
          <Text style={styles.subtitle}>{history.length} terjemahan tersimpan</Text>
        </View>
        {history.length > 0 ? (
          <TouchableOpacity onPress={confirmClear} style={styles.clearBtn}>
            <Trash2 size={18} color={COLORS.textOnDark} />
          </TouchableOpacity>
        ) : null}
      </View>
      <OfflineBanner />

      <View style={styles.body}>
        <View style={styles.searchBox}>
          <Search size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari riwayat terjemahan..."
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.pair}>
                {getLanguageName(item.source_language)} → {getLanguageName(item.target_language)}
                {item.dialect ? ` (${item.dialect})` : ''}
              </Text>
              <Text style={styles.src}>{item.source_text}</Text>
              <Text style={styles.tgt}>{item.translated_text}</Text>
              <Text style={styles.meta}>{item.method}</Text>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <History size={36} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>Riwayat masih kosong</Text>
              <Text style={styles.emptySub}>
                Semua hasil terjemahan Anda akan muncul di sini secara lokal demi privasi.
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
  header: {
    backgroundColor: COLORS.indigo,
    paddingHorizontal: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.textOnDark },
  subtitle: { fontSize: 12, color: '#CBD7E6', marginTop: 2 },
  clearBtn: { padding: 8, backgroundColor: COLORS.indigoLight, borderRadius: 999 },
  body: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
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
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  pair: { fontSize: 11, fontWeight: '700', color: COLORS.terracotta, marginBottom: 4 },
  src: { fontSize: 14, color: COLORS.textSecondary },
  tgt: { fontSize: 17, fontWeight: '700', color: COLORS.indigo, marginTop: 3 },
  meta: { fontSize: 11, color: COLORS.textMuted, marginTop: 6 },
  emptyBox: { alignItems: 'center', paddingTop: 64, paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
});
