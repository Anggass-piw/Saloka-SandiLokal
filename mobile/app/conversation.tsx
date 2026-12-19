import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Send } from 'lucide-react-native';
import { useApp } from '../src/context/AppContext';
import { api } from '../src/services/api';
import { COLORS } from '../src/theme/colors';

interface Bubble {
  id: string;
  role: 'A' | 'B';
  original: string;
  translated: string;
  fromName: string;
  toName: string;
  note?: string;
}

export default function ConversationScreen() {
  const { sourceLanguage, targetLanguage, getLanguageName } = useApp();
  const langA = sourceLanguage === 'auto' ? 'id' : sourceLanguage;
  const langB = targetLanguage;

  const [messages, setMessages] = useState<Bubble[]>([]);
  const [text, setText] = useState('');
  const [activeRole, setActiveRole] = useState<'A' | 'B'>('A');
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    const speaker = activeRole === 'A' ? langA : langB;
    const listener = activeRole === 'A' ? langB : langA;
    try {
      const res = await api.translateConversation({
        text: trimmed,
        speaker_language: speaker,
        listener_language: listener,
        speaker_role: activeRole,
      });
      const tr = res.translation;
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          role: activeRole,
          original: tr.source_text,
          translated: tr.translated_text || '(Terjemahan belum tersedia untuk frasa ini)',
          fromName: tr.source_language_name,
          toName: tr.target_language_name,
          note: tr.context_note,
        },
      ]);
      setText('');
      setActiveRole(activeRole === 'A' ? 'B' : 'A');
    } catch (err: unknown) {
      Alert.alert('Gagal Menerjemahkan', err instanceof Error ? err.message : 'Periksa koneksi Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <View style={styles.banner}>
        <TouchableOpacity
          style={[styles.roleBtn, activeRole === 'A' && styles.roleBtnActive]}
          onPress={() => setActiveRole('A')}
        >
          <Text style={[styles.roleLabel, activeRole === 'A' && styles.roleLabelActive]}>
            Penutur A • {getLanguageName(langA)}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.roleBtn, activeRole === 'B' && styles.roleBtnActiveB]}
          onPress={() => setActiveRole('B')}
        >
          <Text style={[styles.roleLabel, activeRole === 'B' && styles.roleLabelActive]}>
            Penutur B • {getLanguageName(langB)}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.chatArea}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'A' ? styles.bubbleA : styles.bubbleB]}>
            <Text style={styles.bubbleMeta}>
              Penutur {item.role} ({item.fromName} → {item.toName})
            </Text>
            <Text style={styles.bubbleOriginal}>{item.original}</Text>
            <Text style={styles.bubbleTranslated}>{item.translated}</Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            Pilih giliran Penutur A atau B di atas lalu kirim pesan untuk terjemahan dua arah.
          </Text>
        }
      />

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder={`Ketik dalam ${getLanguageName(activeRole === 'A' ? langA : langB)}...`}
          placeholderTextColor={COLORS.textMuted}
          value={text}
          onChangeText={setText}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage} disabled={loading}>
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Send size={18} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  banner: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  roleBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
  },
  roleBtnActive: { backgroundColor: COLORS.indigo },
  roleBtnActiveB: { backgroundColor: COLORS.terracotta },
  roleLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  roleLabelActive: { color: '#FFFFFF' },
  chatArea: { padding: 16, flexGrow: 1 },
  bubble: { borderRadius: 16, padding: 14, marginBottom: 12, maxWidth: '88%' },
  bubbleA: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bubbleB: { alignSelf: 'flex-end', backgroundColor: COLORS.indigoSoft },
  bubbleMeta: { fontSize: 10, fontWeight: '700', color: COLORS.terracotta, marginBottom: 4 },
  bubbleOriginal: { fontSize: 13, color: COLORS.textSecondary },
  bubbleTranslated: { fontSize: 16, fontWeight: '700', color: COLORS.indigo, marginTop: 4 },
  empty: { textAlign: 'center', color: COLORS.textSecondary, marginTop: 40, paddingHorizontal: 24 },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    backgroundColor: COLORS.indigo,
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
