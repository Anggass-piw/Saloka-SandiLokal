import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RefreshCw, WifiOff } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { COLORS } from '../theme/colors';

export function OfflineBanner() {
  const { isOnline, syncStatus, refreshData } = useApp();
  if (isOnline && syncStatus !== 'offline') return null;

  return (
    <View style={styles.banner}>
      <View style={styles.row}>
        <WifiOff size={15} color={COLORS.warning} />
        <Text style={styles.text}>
          Mode offline — katalog, kamus lokal, favorit & riwayat tetap tersedia.
        </Text>
      </View>
      <TouchableOpacity onPress={refreshData} style={styles.retryBtn} accessibilityLabel="Coba sinkronisasi ulang">
        <RefreshCw size={14} color={COLORS.indigo} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: COLORS.warningBg,
    borderBottomWidth: 1,
    borderBottomColor: '#F0D9A8',
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  text: {
    fontSize: 12,
    color: '#734B0B',
    flex: 1,
    fontWeight: '500',
  },
  retryBtn: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
});
