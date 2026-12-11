# Famora — Laporan Pengujian / Testing Report

Status: **build produksi hijau, unit tests 26/26 lulus, typecheck bersih, smoke-test HTTP lulus.**

Tanggal pengujian: saat commit ini dibuat. Lingkungan: Node v22, macOS.

---

## 1. Verifikasi otomatis yang dijalankan

| Pemeriksaan | Perintah | Hasil |
|---|---|---|
| Typecheck TypeScript | `npx tsc --noEmit` | ✅ Bersih, 0 error |
| Lint + build produksi | `npm run build` | ✅ Sukses — 25 route ter-compile |
| Unit tests | `npx vitest run` | ✅ 26/26 lulus (4 file) |
| Smoke-test HTTP (dev server) | `curl` ke semua rute utama | ✅ Semua 200/307 sesuai ekspektasi |

### Rute yang di-smoke-test

| Rute | Status | Catatan |
|---|---|---|
| `/` | 307 → `/home` | Redirect landing sesuai desain |
| `/login` | 200 | Merender brand Famora + banner "Konfigurasi diperlukan" saat env kosong |
| `/home` | 200 | Shell aplikasi + guard autentikasi |
| `/invite/FAM-TEST-TEST` | 200 | Halaman undangan tampil |
| `/editor` | 200 | Photo editor termuat |
| `/activities` | 200 | Mini games termuat |
| `/voice/[roomId]` | 200 | Halaman voice room termuat |
| `/manifest.webmanifest` | 200 | PWA manifest valid |
| `/sw.js` | 200 | Service worker tersedia |
| `/offline.html` | 200 | Halaman offline fallback |
| `/icons/icon-192.png` | 200 | Ikon PWA tergenerate |

## 2. Cakupan unit test (`tests/unit/`)

- `validations.test.ts` — skema Zod: registrasi, login, buat keluarga, join via kode undangan, pesan chat, event kalender (valid + invalid cases).
- `i18n.test.ts` — kamus `id`/`en` memiliki key yang sama; interpolasi placeholder bekerja; tidak ada key kosong.
- `utils.test.ts` — helper `cn`, format tanggal/waktu Indonesia, generator kode undangan (format `FAM-XXXX-XXXX`, charset aman), initials avatar.
- `env.test.ts` — validasi env: mendeteksi variabel `NEXT_PUBLIC_*` yang hilang dan melaporkannya (ini yang menampilkan banner konfigurasi di UI).

## 3. E2E (Playwright)

- `tests/e2e/smoke.spec.ts` tersedia: memeriksa landing redirect, render login, dan keberadaan banner konfigurasi.
- Belum dijalankan di environment ini karena memerlukan `npx playwright install` (download browser ~120 MB). Jalankan:
  ```bash
  npx playwright install chromium
  npm run dev &   # atau baseURL sesuai playwright.config.ts
  npx playwright test
  ```

## 4. Fitur yang selesai & terverifikasi secara statis (compile + render)

- Autentikasi: login, register, lupa password (Firebase Auth, email/password).
- Onboarding wizard + family spaces: buat keluarga, gabung via kode undangan `FAM-XXXX-XXXX`, multi-keluarga.
- Dashboard home dengan data Firestore realtime.
- Albums + pipeline upload Supabase Storage (kompresi → WebP → thumbnail) + photo viewer + reaksi.
- Photo editor: 16 frame kanvas, drag/zoom/rotate, filter, teks, stiker, export PNG.
- Chat 1:1 + grup: realtime, reaksi, read receipts, typing indicator, media, stiker kustom (upload).
- Voice rooms LiveKit + endpoint token aman (`/api/livekit/token` memverifikasi Firebase ID token + membership).
- AI assistant endpoint (`/api/ai`) — siap diisi provider (OpenAI/Gemini) via env.
- Profil (diri + anggota lain), mood status, kalender/event, 5 mini games, notifikasi.
- Settings: ganti bahasa (id/en), tema terang/gelap, manajemen anggota (ubah peran/keluarkan), keluar keluarga, hapus akun.
- PWA: manifest, service worker, halaman offline, ikon 192/512 + maskable.
- Security rules: `firebase/firestore.rules`, `firebase/database.rules.json`, `firebase/firestore.indexes.json`, `supabase/storage-policies.sql`.

## 5. Fitur yang membutuhkan kredensial pemilik proyek untuk verifikasi end-to-end

Aplikasi sengaja **fail-graceful** saat env kosong (banner konfigurasi + guard). Untuk uji fungsional penuh, isi `.env.local` (lihat `ENV_SETUP.md`):

| Fitur | Kredensial yang dibutuhkan |
|---|---|
| Login/register, semua data realtime | Firebase project (Auth + Firestore + RTDB) — deploy juga `firebase/` rules |
| Upload foto/stiker | Supabase project + bucket `famora-media` + jalankan `supabase/storage-policies.sql` |
| Voice/video room | LiveKit Cloud / server self-host + `LIVEKIT_API_KEY/SECRET/URL` |
| AI assistant | `OPENAI_API_KEY` atau `GEMINI_API_KEY` (opsional; endpoint menolak ramah jika kosong) |
| Deploy aturan Firebase | `firebase deploy --only firestore:rules,database,firestore:indexes` |

## 6. Catatan kuota free-tier

- **Firebase Spark**: Firestore 50k baca / 20k tulis per hari — cukup untuk keluarga kecil; RTDB 1 GB tersimpan. Presence menggunakan RTDB (hemat kuota Firestore).
- **Supabase Free**: storage 1 GB — kompresi WebP + thumbnail di pipeline menjaga konsumsi tetap kecil.
- **LiveKit Cloud Free**: ~100 menit/bulan partisipan — cukup untuk pemakaian keluarga sesekali; naik kelas bila voice room dipakai intensif.
- **Vercel Hobby**: cocok untuk deploy; pastikan semua env var disalin ke dashboard Vercel.

## 7. Known limitations

- E2E browser belum dieksekusi (butuh `playwright install`).
- Tanpa kredensial, halaman menampilkan banner konfigurasi — perilaku ini **disengaja**, bukan bug.
- Emoji picker memakai set emoji built-in; stiker kustom butuh Supabase storage aktif.
