# 💗 Famora

> **Your People, Your Memories, Your Little World.**

Famora adalah platform sosial **privat** untuk keluarga dan sahabat dekat — gabungan
timeline ala Instagram privat, scrapbook digital, chat real-time, ruang suara ala
Discord, dan kalender keluarga. Mobile-first PWA, berbahasa Indonesia.

## ✨ Fitur

| Modul | Fitur |
| --- | --- |
| 🔐 Auth | Email/password, lupa sandi, onboarding multi-langkah, sesi persisten |
| 🏠 Keluarga | Ruang keluarga privat, peran (owner/admin/member), undangan ber-kode + link, kedaluwarsa, batas pakai, cabut |
| 🖼️ Album | Buat/rename/hapus album, upload multi-foto (kompresi → WebP → thumbnail → Supabase), favorit, komentar, reaksi, pindah antar-album, cover |
| 🎨 Editor | Canvas editor: 17 bingkai orisinal, drag/zoom/rotate, brightness/kontras/saturasi, 7 filter, teks, stiker, warna latar, ekspor WebP/PNG |
| 💬 Chat | 1:1 + grup real-time (Firestore), gambar, voice note, emoji, stiker custom, balas, edit, hapus, pin, reaksi, read receipt, typing indicator, pagination |
| 🎧 Voice | Ruang suara & video LiveKit, mute/unmute, screen-share, indikator bicara, token via endpoint server yang memverifikasi Firebase ID token + membership |
| 🗓️ Kalender | Acara keluarga, RSVP, countdown, notifikasi acara |
| 😊 Mood & Profil | Mood harian, avatar, bio, username, foto favorit, statistik |
| 🎮 Aktivitas | Roda putar, Truth or Dare, kuis keluarga (bisa via AI), tebak siapa, would-you-rather |
| 🔔 Notifikasi | In-app, tandai dibaca, riwayat |
| 🤖 AI | Caption foto, ide aktivitas, soal kuis, judul album (Gemini, opsional) |
| 📱 PWA | Installable, manifest, service worker (shell-only, data privat tidak di-cache), offline fallback |
| 🌗 UI | Light + dark mode, desain "3D cute pink gradient", animasi Framer Motion |

## 🚀 Menjalankan lokal

```bash
npm install
cp .env.example .env.local   # lalu isi kredensial (lihat ENV_SETUP.md)
npm run dev                  # http://localhost:3000
```

Tanpa kredensial aplikasi tetap jalan dan menampilkan panduan setup —
hanya integrasi terkait yang dinonaktifkan.

## 🧪 Testing

```bash
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint
npm run test        # vitest (26 unit tests)
npm run test:e2e    # playwright (butuh `npx playwright install` dulu)
npm run build       # production build
```

## 🏗️ Stack

Next.js 14 (App Router) · React 18 · TypeScript strict · Tailwind CSS ·
Framer Motion · Lucide · React Hook Form + Zod ·
Firebase Auth + Firestore + Realtime DB (presence/typing) ·
Supabase Storage · LiveKit Cloud · Gemini (opsional) · Vercel

## 📁 Struktur

```
src/
  app/            # (auth) (app) route groups, api routes
  components/     # ui/, layout/
  features/       # auth family albums messaging voice calendar games ...
  lib/            # env, firebase, supabase, i18n, hooks, utils, types,
                  # validations, server (ID-token verify)
firebase/         # firestore.rules, indexes, database.rules.json
supabase/         # storage-policies.sql
tests/            # unit/ e2e/
public/           # manifest, sw.js, icons, offline.html
```

## ☁️ Deploy ke Vercel

1. Push repo ke GitHub → import di Vercel.
2. Tambahkan semua variabel dari `.env.example` di **Project → Settings →
   Environment Variables** (`LIVEKIT_API_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`,
   `GEMINI_API_KEY` tanpa prefix `NEXT_PUBLIC_`).
3. Set `NEXT_PUBLIC_APP_URL` ke URL produksi.
4. Deploy rules: `firebase deploy --only firestore:rules,firestore:indexes,database`.
5. Jalankan `supabase/storage-policies.sql` di SQL editor Supabase.

Detail lengkap: **ENV_SETUP.md**.

## ⚠️ Batasan & kuota free-tier

- **Firestore Spark**: ~50K read/20K write per hari — cukup untuk keluarga,
  pesan dipaginasi per-40 dan listener selalu di-unsubscribe.
- **Supabase Free**: 1 GB storage. Kompresi menargetkan 250–500 KB/foto +
  thumbnail 50–100 KB. Video **dimatikan** secara default.
- **LiveKit Cloud Free**: ~100 menit/bulan, 50 partisipan, cocok untuk
  ruang keluarga kecil.
- **FCM push**: notifikasi in-app berfungsi penuh; push browser memakai
  `Notification.requestPermission()` — FCM perlu service-worker khusus
  (lihat ENV_SETUP.md).
- **Privasi media**: bucket `famora-media` dibatasi oleh policy per-bucket
  (Firebase Auth ≠ Supabase Auth → auth.uid() NULL). Path file tidak dapat
  ditebak (`familyId/uid/random.webp`). Untuk hardening, isi
  `SUPABASE_SERVICE_ROLE_KEY` dan pindahkan upload ke signed URL —
  pola verifikasinya sudah ada di `src/app/api/livekit/token`.
- GIF picker pihak ketiga (GIPHY dll.) belum dikonfigurasi — kirim gambar/
  stiker tetap berfungsi.
# KDS-APP
