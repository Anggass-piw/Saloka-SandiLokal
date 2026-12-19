import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '../src/services/api';
import { COLORS } from '../src/theme/colors';
import type { AnalyzeResponse } from '../src/types/api';

const PROFILES = ['Dosen / Senior', 'Rekan Kerja Jawa/Sunda', 'Teman Tongkrongan', 'Pasangan / Keluarga'];

export default function NuanceScreen() {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'cek_kirim' | 'pahami_masuk'>('cek_kirim');
  const [profile, setProfile] = useState(PROFILES[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);

  const runAnalysis = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await api.analyzeNuance({ text: text.trim(), mode, profile });
      setResult(res);
    } catch (err: unknown) {
      Alert.alert('Gagal Menganalisis', err instanceof Error ? err.message : 'Periksa koneksi ke backend.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={styles.intro}>
        Fitur sekunder warisan SandiLokal untuk memeriksa kemungkinan nuansa kesopanan dan konteks budaya dalam pesan teks.
      </Text>

      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'cek_kirim' && styles.modeBtnActive]}
          onPress={() => setMode('cek_kirim')}
        >
          <Text style={[styles.modeText, mode === 'cek_kirim' && styles.modeTextActive]}>Cek Sebelum Kirim</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'pahami_masuk' && styles.modeBtnActive]}
          onPress={() => setMode('pahami_masuk')}
        >
          <Text style={[styles.modeText, mode === 'pahami_masuk' && styles.modeTextActive]}>Pahami Pesan Masuk</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        {PROFILES.map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.profileChip, profile === p && styles.profileChipActive]}
            onPress={() => setProfile(p)}
          >
            <Text style={[styles.profileText, profile === p && styles.profileTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput
        style={styles.input}
        multiline
        placeholder="Contoh: Nggih Pak, aman kok."
        placeholderTextColor={COLORS.textMuted}
        value={text}
        onChangeText={setText}
      />

      <TouchableOpacity style={styles.btn} onPress={runAnalysis} disabled={loading || !text.trim()}>
        {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnText}>Analisis Nuansa</Text>}
      </TouchableOpacity>

      {result ? (
        <View style={styles.resultCard}>
          <Text style={styles.riskLabel}>
            Risiko Salah Tafsir: {result.risk_level} ({result.analysis_method})
          </Text>
          <Text style={styles.tone}>{result.detected_tone}</Text>
          <Text style={styles.expl}>{result.cultural_explanation}</Text>
          {result.suggestions.length > 0 ? (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.sugTitle}>Alternatif Kalimat:</Text>
              {result.suggestions.map((s, i) => (
                <Text key={i} style={styles.sugItem}>• {s}</Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  intro: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, marginBottom: 14 },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  modeBtnActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  modeText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  modeTextActive: { color: '#FFFFFF' },
  profileChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    marginRight: 8,
  },
  profileChipActive: { backgroundColor: COLORS.terracotta, borderColor: COLORS.terracotta },
  profileText: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  profileTextActive: { color: '#FFFFFF' },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    minHeight: 110,
    fontSize: 15,
    color: COLORS.textPrimary,
    textAlignVertical: 'top',
  },
  btn: {
    backgroundColor: COLORS.indigo,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  resultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 16,
  },
  riskLabel: { fontSize: 12, fontWeight: '700', color: COLORS.terracotta },
  tone: { fontSize: 17, fontWeight: '800', color: COLORS.indigo, marginTop: 4 },
  expl: { fontSize: 13, color: COLORS.textPrimary, lineHeight: 20, marginTop: 8 },
  sugTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 4 },
  sugItem: { fontSize: 13, color: COLORS.textPrimary, marginBottom: 4 },
});
