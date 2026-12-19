import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { AlertCircle, CheckCircle2, Mic, Square, X } from 'lucide-react-native';
import { api } from '../services/api';
import { COLORS } from '../theme/colors';

interface Props {
  visible: boolean;
  languageId: string;
  languageName: string;
  sttSupported: boolean;
  onClose: () => void;
  onConfirmText: (text: string) => void;
}

type RecorderPhase = 'idle' | 'recording' | 'processing' | 'preview' | 'error';

export function SpeechRecorderModal({
  visible,
  languageId,
  languageName,
  sttSupported,
  onClose,
  onConfirmText,
}: Props) {
  const [phase, setPhase] = useState<RecorderPhase>('idle');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [message, setMessage] = useState('');
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanupRecording = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recordingRef.current) {
      try {
        await recordingRef.current.stopAndUnloadAsync();
      } catch {
        // sudah berhenti
      }
      recordingRef.current = null;
    }
  };

  useEffect(() => {
    if (!visible) {
      cleanupRecording();
      setPhase('idle');
      setSeconds(0);
      setTranscript('');
      setMessage('');
    }
    return () => {
      cleanupRecording();
    };
  }, [visible]);

  const startRecording = async () => {
    if (!sttSupported) {
      setPhase('error');
      setMessage(
        `Pengenalan suara (STT) untuk bahasa ${languageName} belum didukung. ` +
          'Saat ini transkripsi suara hanya tersedia untuk Bahasa Indonesia (id) ' +
          'agar tidak menghasilkan teks keliru.'
      );
      return;
    }
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        setPhase('error');
        setMessage('Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan perangkat Android.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setSeconds(0);
      setMessage('');
      setPhase('recording');
      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      setPhase('error');
      setMessage(
        err instanceof Error
          ? `Gagal memulai perekaman: ${err.message}`
          : 'Gagal memulai perekaman audio.'
      );
    }
  };

  const stopAndTranscribe = async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPhase('processing');
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      recordingRef.current = null;
      if (!uri) {
        throw new Error('File rekaman tidak ditemukan.');
      }

      const audioBase64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const res = await api.transcribeSpeech({
        audio_base64: audioBase64,
        mime_type: 'audio/m4a',
        language_id: languageId,
      });

      if (res.supported && res.transcript) {
        setTranscript(res.transcript);
        setMessage(res.message);
        setPhase('preview');
      } else {
        setMessage(res.message);
        setPhase('error');
      }
    } catch (err: unknown) {
      setPhase('error');
      setMessage(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim rekaman ke server untuk transkripsi.'
      );
    }
  };

  const handleConfirm = () => {
    const clean = transcript.trim();
    if (!clean) return;
    onConfirmText(clean);
    onClose();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Input Suara — {languageName}</Text>
            <TouchableOpacity onPress={onClose} accessibilityLabel="Tutup modal suara">
              <X size={20} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          {!sttSupported ? (
            <View style={styles.warnBox}>
              <AlertCircle size={18} color={COLORS.warning} />
              <Text style={styles.warnText}>
                Pengenalan suara (STT) untuk {languageName} belum didukung oleh model saat ini.
                Silakan gunakan input teks atau pilih Bahasa Indonesia untuk dikte suara.
              </Text>
            </View>
          ) : null}

          {phase === 'idle' ? (
            <View style={styles.center}>
              <TouchableOpacity
                style={[styles.micCircle, !sttSupported && styles.micDisabled]}
                onPress={startRecording}
                accessibilityLabel="Mulai merekam suara"
              >
                <Mic size={36} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.hint}>
                {sttSupported
                  ? 'Ketuk ikon mikrofon untuk mulai merekam'
                  : 'STT hanya aktif untuk Bahasa Indonesia (id)'}
              </Text>
            </View>
          ) : null}

          {phase === 'recording' ? (
            <View style={styles.center}>
              <View style={styles.recordingBadge}>
                <View style={styles.redDot} />
                <Text style={styles.recordingText}>Sedang merekam • {formatTimer(seconds)}</Text>
              </View>
              <TouchableOpacity
                style={styles.stopCircle}
                onPress={stopAndTranscribe}
                accessibilityLabel="Berhenti merekam"
              >
                <Square size={28} color="#FFFFFF" fill="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.hint}>Ketuk tombol berhenti untuk memproses transkripsi</Text>
            </View>
          ) : null}

          {phase === 'processing' ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={COLORS.indigo} />
              <Text style={styles.hint}>Mengirim audio ke server untuk transkripsi...</Text>
            </View>
          ) : null}

          {phase === 'preview' ? (
            <View>
              <View style={styles.okRow}>
                <CheckCircle2 size={16} color={COLORS.emerald} />
                <Text style={styles.okText}>{message}</Text>
              </View>
              <TextInput
                style={styles.previewInput}
                multiline
                value={transcript}
                onChangeText={setTranscript}
                placeholder="Periksa atau perbaiki hasil transkripsi..."
              />
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={startRecording}>
                  <Text style={styles.secondaryText}>Rekam Ulang</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirm}>
                  <Text style={styles.primaryText}>Gunakan & Terjemahkan</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}

          {phase === 'error' ? (
            <View>
              <View style={styles.errBox}>
                <AlertCircle size={18} color={COLORS.danger} />
                <Text style={styles.errText}>{message}</Text>
              </View>
              <View style={styles.btnRow}>
                <TouchableOpacity style={styles.secondaryBtn} onPress={onClose}>
                  <Text style={styles.secondaryText}>Tutup</Text>
                </TouchableOpacity>
                {sttSupported ? (
                  <TouchableOpacity style={styles.primaryBtn} onPress={startRecording}>
                    <Text style={styles.primaryText}>Coba Lagi</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 16, fontWeight: '700', color: COLORS.indigo },
  center: { alignItems: 'center', paddingVertical: 18, gap: 12 },
  micCircle: {
    width: 78,
    height: 78,
    borderRadius: 999,
    backgroundColor: COLORS.indigo,
    justifyContent: 'center',
    alignItems: 'center',
  },
  micDisabled: { backgroundColor: COLORS.textMuted },
  stopCircle: {
    width: 78,
    height: 78,
    borderRadius: 999,
    backgroundColor: COLORS.danger,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.statusUnavailableBg,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  redDot: { width: 9, height: 9, borderRadius: 999, backgroundColor: COLORS.danger },
  recordingText: { color: COLORS.danger, fontSize: 13, fontWeight: '700' },
  hint: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  warnBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  warnText: { fontSize: 12, color: '#734B0B', flex: 1, lineHeight: 18 },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  okText: { fontSize: 12, color: COLORS.emerald, fontWeight: '600', flex: 1 },
  previewInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    minHeight: 88,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.background,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  errBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.statusUnavailableBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  errText: { fontSize: 13, color: COLORS.danger, flex: 1, lineHeight: 19 },
  btnRow: { flexDirection: 'row', gap: 10 },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
  },
  secondaryText: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  primaryBtn: {
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.indigo,
    alignItems: 'center',
  },
  primaryText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
