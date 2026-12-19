import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider } from '../src/context/AppContext';
import { COLORS } from '../src/theme/colors';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" backgroundColor={COLORS.indigo} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: COLORS.indigo },
            headerTintColor: COLORS.textOnDark,
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="language-picker"
            options={{ title: 'Pilih Bahasa', presentation: 'modal' }}
          />
          <Stack.Screen name="conversation" options={{ title: 'Mode Percakapan' }} />
          <Stack.Screen name="language/[id]" options={{ title: 'Profil Bahasa' }} />
          <Stack.Screen name="nuance" options={{ title: 'Analisis Nuansa Budaya' }} />
          <Stack.Screen name="settings" options={{ title: 'Pengaturan Suara & Aplikasi' }} />
        </Stack>
      </AppProvider>
    </SafeAreaProvider>
  );
}
