# Panduan Build Android APK & AAB (dan Kesiapan iOS)

> **Catatan Kejujuran:** APK tidak dapat di-compile langsung di dalam lingkungan Linux sandbox ini karena Android SDK, Java/Gradle, dan login Expo EAS tidak tersedia. Seluruh konfigurasi (`mobile/app.json` dan `mobile/eas.json`) sudah disiapkan dan siap di-build.

## Opsi A: Build Cloud dengan EAS Build (Direkomendasikan)

1. Pastikan sudah login ke akun Expo:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Masuk ke folder `mobile/` dan pastikan `EXPO_PUBLIC_API_URL` di `eas.json` mengarah ke URL backend HTTPS yang sudah aktif:
   ```bash
   cd mobile
   npm install
   ```
3. Build **APK** (untuk instalasi langsung di HP Android):
   ```bash
   eas build -p android --profile preview
   ```
4. Build **AAB** (untuk publikasi ke Google Play Store):
   ```bash
   eas build -p android --profile production
   ```

## Opsi B: Build Lokal (Android Studio / Gradle)

```bash
cd mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease   # menghasilkan app-release.apk
./gradlew bundleRelease     # menghasilkan app-release.aab
```

## Kesiapan iOS
Konfigurasi `ios.bundleIdentifier` dan `NSMicrophoneUsageDescription` sudah ditambahkan pada `mobile/app.json`. Untuk build iOS:
```bash
eas build -p ios --profile production
```
