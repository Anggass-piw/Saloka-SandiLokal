import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../src/context/AppContext';
import { API_BASE_URL, APP_ENV, getBackendStatusMessage } from '../src/config/env';
import { COLORS } from '../src/theme/colors';

const RATES = [
  { value: 0.75, label: 'Lambat (0.75x)' },
  { value: 0.9, label: 'Normal (0.9x)' },
  { value: 1.1, label: 'Cepat (1.1x)' },
];

export default function SettingsScreen() {
  const {
    speechRate,
    setSpeechRate,
    isOnline,
    syncStatus,
    refreshData,
    languages,
    dictionary,
    deviceId,
    clearAllServerData,
  } = useApp();
  const [deleting, setDeleting] = useState(false);

  const handleCopyDeviceId = async () => {
    if (!deviceId) {
      Alert.alert('Kode belum siap', 'Kode perangkat dibuat otomatis saat aplikasi terhubung ke server.');
      return;
    }
    await Clipboard.setStringAsync(deviceId);
    Alert.alert(
      'Kode perangkat disalin',
      'Simpan kode ini di tempat aman. Siapa pun yang memiliki kode ini dapat membaca riwayat dan favorit Anda di server.'
    );
  };

  const handleDeleteServerData = () => {
    Alert.alert(
      'Hapus semua data saya?',
      'Riwayat terjemahan dan favorit milik kode perangkat ini akan dihapus dari perangkat dan dari server. Tindakan ini tidak dapat dibatalkan.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await clearAllServerData();
              Alert.alert(
                'Selesai',
                'Riwayat dan favorit sudah dihapus dari perangkat. Jika perangkat sedang offline, data di server akan dihapus otomatis saat aplikasi kembali online.'
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <View style={styles.card}>
        <Text style={styles.title}>Pengaturan Suara (TTS)</Text>
        <Text style={styles.sub}>
          Hanya digunakan untuk bahasa dengan suara perangkat asli yang didukung (saat ini Bahasa Indonesia id-ID). Bahasa daerah tanpa suara asli tidak akan dipalsukan.
        </Text>
        <View style={styles.rateRow}>
          {RATES.map((r) => (
            <TouchableOpacity
              key={r.value}
              style={[styles.rateBtn, speechRate === r.value && styles.rateBtnActive]}
              onPress={() => setSpeechRate(r.value)}
            >
              <Text style={[styles.rateText, speechRate === r.value && styles.rateTextActive]}>
                {r.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Status Koneksi & Data Offline</Text>
        <Text style={styles.meta}>Status jaringan: {isOnline ? 'Terhubung' : 'Offline'}</Text>
        <Text style={styles.meta}>Status sinkronisasi: {syncStatus}</Text>
        <Text style={styles.meta}>Bahasa tersimpan lokal: {languages.length}</Text>
        <Text style={styles.meta}>Entri kamus tersimpan lokal: {dictionary.length}</Text>
        <Text style={styles.meta}>Lingkungan: {APP_ENV}</Text>
        <Text style={styles.meta}>Endpoint Backend: {API_BASE_URL || '(belum dikonfigurasi)'}</Text>
        {getBackendStatusMessage() ? (
          <Text style={[styles.sub, { color: COLORS.warning, marginTop: 4 }]}>
            {getBackendStatusMessage()}
          </Text>
        ) : null}
        <TouchableOpacity style={styles.syncBtn} onPress={refreshData}>
          <Text style={styles.syncBtnText}>Sinkronkan Katalog & Kamus Sekarang</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Keamanan & Privasi</Text>
        <Text style={styles.sub}>
          API key AI (GEMINI_API_KEY) hanya disimpan di server backend, tidak pernah ditanam di aplikasi mobile.
        </Text>
        <Text style={styles.meta}>Kode perangkat (rahasia, bukan login):</Text>
        <Text style={styles.deviceCode} selectable numberOfLines={2}>
          {deviceId || '(sedang disiapkan…)'}
        </Text>
        <Text style={styles.note}>
          Kode ini mengikat riwayat dan favorit Anda di server. Siapa pun yang tahu kode ini dapat membaca data tersebut,
          jadi jangan bagikan. Menghapus instalasi aplikasi juga menghapus kode ini sehingga riwayat di server tidak
          dapat diakses lagi dari perangkat. Salin kode jika ingin menyimpannya.
        </Text>
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopyDeviceId}>
          <Text style={styles.secondaryBtnText}>Salin Kode Perangkat</Text>
        </TouchableOpacity>

        <Text style={[styles.meta, { marginTop: 12 }]}>Data yang dikirim ke server:</Text>
        <Text style={styles.note}>
          Riwayat terjemahan dan favorit disimpan di server backend dan dihapus otomatis setelah masa retensi yang
          diatur pengelola server (default 90 hari). Teks yang diterjemahkan dikirim ke Google Gemini hanya jika
          layanan AI diaktifkan di server; tanpa itu terjemahan hanya memakai Kamus Nusantara lokal.
        </Text>
        <TouchableOpacity
          style={[styles.dangerBtn, deleting && { opacity: 0.6 }]}
          onPress={handleDeleteServerData}
          disabled={deleting}
        >
          <Text style={styles.syncBtnText}>
            {deleting ? 'Menghapus…' : 'Hapus Riwayat & Favorit Saya di Server'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.indigo, marginBottom: 6 },
  sub: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 10 },
  meta: { fontSize: 13, color: COLORS.textPrimary, marginBottom: 4 },
  note: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18, marginBottom: 8 },
  deviceCode: {
    fontSize: 12,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  rateRow: { flexDirection: 'row', gap: 8 },
  rateBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
  },
  rateBtnActive: { backgroundColor: COLORS.indigo },
  rateText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  rateTextActive: { color: '#FFFFFF' },
  syncBtn: {
    backgroundColor: COLORS.terracotta,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryBtn: {
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  secondaryBtnText: { color: COLORS.indigo, fontWeight: '700', fontSize: 13 },
  dangerBtn: {
    backgroundColor: COLORS.danger,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  syncBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});
