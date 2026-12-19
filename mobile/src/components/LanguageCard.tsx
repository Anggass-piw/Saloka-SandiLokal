import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ChevronRight, MapPin } from 'lucide-react-native';
import { StatusBadge } from './StatusBadge';
import { COLORS } from '../theme/colors';
import type { LanguageSummary } from '../types/api';

interface Props {
  language: LanguageSummary;
  onPress: () => void;
}

export function LanguageCard({ language, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.name}>{language.name}</Text>
          {language.iso_639_3 ? (
            <Text style={styles.code}>ISO {language.iso_639_3.toUpperCase()}</Text>
          ) : null}
        </View>
        <StatusBadge status={language.support_status} compact />
      </View>

      <View style={styles.metaRow}>
        <MapPin size={13} color={COLORS.terracotta} />
        <Text style={styles.region} numberOfLines={1}>
          {language.region}
          {language.provinces.length > 0 ? ` • ${language.provinces[0]}` : ''}
        </Text>
      </View>

      {language.description ? (
        <Text style={styles.desc} numberOfLines={2}>
          {language.description}
        </Text>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {language.dialect_count} dialek/ragam • {language.writing_system || 'Latin'}
        </Text>
        <ChevronRight size={16} color={COLORS.textMuted} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  code: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  region: {
    fontSize: 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    paddingTop: 10,
  },
  footerText: {
    fontSize: 12,
    color: COLORS.indigo,
    fontWeight: '600',
  },
});
