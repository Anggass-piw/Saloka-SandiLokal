import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { STATUS_LABELS } from '../theme/colors';
import type { SupportStatus } from '../types/api';

interface Props {
  status: SupportStatus | string;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: Props) {
  const cfg = STATUS_LABELS[status] || STATUS_LABELS.NOT_AVAILABLE;
  return (
    <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
      <Text style={[styles.text, { color: cfg.text }]} numberOfLines={1}>
        {compact ? cfg.short : cfg.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
