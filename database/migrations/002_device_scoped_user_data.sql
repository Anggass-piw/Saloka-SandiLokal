-- Migrasi 002: pisahkan riwayat & favorit per perangkat.
-- Baris lama (device_id NULL) sebelumnya dibagi ke semua pengguna, sehingga tidak ditampilkan ke perangkat mana pun.
-- Aman dijalankan berulang kali.

ALTER TABLE translation_history ADD COLUMN IF NOT EXISTS device_id VARCHAR(64);
ALTER TABLE user_favorites ADD COLUMN IF NOT EXISTS device_id VARCHAR(64);

CREATE INDEX IF NOT EXISTS idx_trans_hist_device ON translation_history (device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_favorites_device ON user_favorites (device_id, created_at DESC);
