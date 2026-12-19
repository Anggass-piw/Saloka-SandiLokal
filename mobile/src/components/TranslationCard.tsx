import React from 'react';
import { Alert, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Speech from 'expo-speech';
import { AlertTriangle, Bookmark, Check, Copy, Info, Share2, Square, Volume2 } from 'lucide-react-native';
import { StatusBadge } from './StatusBadge';
import { COLORS } from '../theme/colors';
import type { TranslateResponse } from '../types/api';

interface Props {
  result: TranslateResponse;
  speechRate: number;
  isSaved: boolean;
  onToggleFavorite: () => void;
  onSuggestCorrection: () => void;
}

export function TranslationCard({
  result,
  speechRate,
  isSaved,
  onToggleFavorite,
  onSuggestCorrection,
}: Props) {
  const [copied, setCopied] = React.useState(false);
  const [isSpeaking, setIsSpeaking] = React.useState(false);

  const handleCopy = async () => {
    if (!result.translated_text) return;
    await Clipboard.setStringAsync(result.translated_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleShare = async () => {
    if (!result.translated_text) return;
    await Share.share({
      message: `${result.source_text}\n→ ${result.translated_text}\n(${result.source_language_name} ke ${result.target_language_name}${result.dialect ? ` • ${result.dialect}` : ''})\nvia SandiLokal — Bahasa Nusantara`,
    });
  };

  const handleSpeak = () => {
    if (!result.translated_text) return;
    if (!result.tts_supported) {
      Alert.alert('Suara Belum Tersedia', result.tts_notice);
      return;
    }
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    Speech.speak(result.translated_text, {
      language: result.target_language === 'id' ? 'id-ID' : undefined,
      rate: speechRate,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <View style={[styles.card, !result.supported && styles.cardMuted]}>
      <View style={styles.headerRow}>
        <View style={styles.langLabelWrap}>
          <Text style={styles.langLabel}>
            {result.target_language_name}
            {result.dialect ? ` • ${result.dialect}` : ''}
          </Text>
          <Text style={styles.methodText}>{result.method}</Text>
        </View>
        <StatusBadge status={result.support_status} compact />
      </View>

      {result.pivot_notice ? (
        <View style={styles.noticeBox}>
          <Info size={14} color={COLORS.infoText} />
          <Text style={styles.noticeText}>{result.pivot_notice}</Text>
        </View>
      ) : null}

      {result.supported && result.translated_text ? (
        <Text style={styles.translatedText}>{result.translated_text}</Text>
      ) : (
        <Text style={styles.unavailableTitle}>Terjemahan belum tersedia</Text>
      )}

      {result.literal_meaning ? (
        <Text style={styles.literalText}>Makna literal: {result.literal_meaning}</Text>
      ) : null}

      <View style={styles.contextBox}>
        <Text style={styles.contextLabel}>Catatan Konteks & Budaya</Text>
        <Text style={styles.contextText}>{result.context_note}</Text>
        <Text style={styles.reliabilityText}>Status: {result.reliability_label}</Text>
      </View>

      {result.ambiguity_warning ? (
        <View style={styles.warnBox}>
          <AlertTriangle size={14} color={COLORS.warning} />
          <Text style={styles.warnText}>{result.ambiguity_warning}</Text>
        </View>
      ) : null}

      {result.alternatives.length > 0 ? (
        <View style={styles.altBox}>
          <Text style={styles.altTitle}>Alternatif lain:</Text>
          {result.alternatives.map((alt, idx) => (
            <Text key={idx} style={styles.altItem}>
              • {alt}
            </Text>
          ))}
        </View>
      ) : null}

      {result.supported && result.translated_text ? (
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCopy} accessibilityLabel="Salin terjemahan">
            {copied ? <Check size={17} color={COLORS.emerald} /> : <Copy size={17} color={COLORS.indigo} />}
            <Text style={styles.actionText}>{copied ? 'Disalin' : 'Salin'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleSpeak} accessibilityLabel="Dengarkan pelafalan">
            {isSpeaking ? (
              <Square size={15} color={COLORS.danger} fill={COLORS.danger} />
            ) : (
              <Volume2 size={17} color={result.tts_supported ? COLORS.indigo : COLORS.textMuted} />
            )}
            <Text style={[styles.actionText, !result.tts_supported && styles.actionDisabled, isSpeaking && { color: COLORS.danger }]}>
              {isSpeaking ? 'Stop' : result.tts_supported ? 'Suara' : 'Tanpa TTS'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleShare} accessibilityLabel="Bagikan terjemahan">
            <Share2 size={17} color={COLORS.indigo} />
            <Text style={styles.actionText}>Bagikan</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={onToggleFavorite} accessibilityLabel="Simpan favorit">
            <Bookmark
              size={17}
              color={isSaved ? COLORS.terracotta : COLORS.indigo}
              fill={isSaved ? COLORS.terracotta : 'transparent'}
            />
            <Text style={[styles.actionText, isSaved && { color: COLORS.terracotta }]}>
              {isSaved ? 'Tersimpan' : 'Favorit'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity style={styles.feedbackLink} onPress={onSuggestCorrection}>
        <Text style={styles.feedbackText}>Kirim koreksi / usulan kontribusi penutur asli →</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
  },
  cardMuted: {
    backgroundColor: '#FAF6F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 8,
  },
  langLabelWrap: {
    flex: 1,
  },
  langLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.indigo,
  },
  methodText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  translatedText: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  unavailableTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.terracotta,
    marginBottom: 8,
  },
  literalText: {
    fontSize: 13,
    fontStyle: 'italic',
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  noticeBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.infoBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  noticeText: {
    fontSize: 12,
    color: COLORS.infoText,
    flex: 1,
    lineHeight: 17,
  },
  contextBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  contextLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.terracotta,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  contextText: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textPrimary,
  },
  reliabilityText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 6,
  },
  warnBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.warningBg,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  warnText: {
    fontSize: 12,
    color: '#734B0B',
    flex: 1,
  },
  altBox: {
    marginTop: 10,
  },
  altTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 3,
  },
  altItem: {
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    marginTop: 14,
    paddingTop: 12,
  },
  actionBtn: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.indigo,
  },
  actionDisabled: {
    color: COLORS.textMuted,
  },
  feedbackLink: {
    marginTop: 12,
    alignItems: 'center',
  },
  feedbackText: {
    fontSize: 12,
    color: COLORS.terracotta,
    fontWeight: '600',
  },
});
