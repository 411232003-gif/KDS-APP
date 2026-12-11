# 🔧 ENV_SETUP.md — Panduan Kredensial Famora

Semua kredensial diisi **manual oleh pemilik** di `.env.local` (lokal) atau
Vercel Environment Variables (produksi). Tidak ada secret di repo.

## 1. Firebase

Firebase Console → project baru → **Project settings → Your apps → Web app**:

| Variabel | Sumber |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | config `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `apiKey` → `authDomain` (`*.firebaseapp.com`) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |
| `NEXT_PUBLIC_FIREBASE_DATABASE_URL` | Realtime Database → tab Data, URL di atas (`https://…firebasedatabase.app`) |

### Aktifkan produk

1. **Authentication → Sign-in method → Email/Password** → Enable.
2. **Firestore Database** → Create database → production mode.
3. **Realtime Database** → Create database.
4. Deploy rules & indexes:
   ```bash
   npm i -g firebase-tools
   firebase login
   firebase use <project-id>
   firebase deploy --only firestore:rules,firestore:indexes,database
   ```
   (file: `firebase/firestore.rules`, `firebase/firestore.indexes.json`,
   `firebase/database.rules.json`)

### Authorized domains

Authentication → Settings → Authorized domains → tambahkan domain Vercel
(`<app>.vercel.app` + domain custom). `localhost` sudah ada default.

## 2. Supabase (media storage)

1. Project baru → **Storage → New bucket** → nama `famora-media`, **Public: ON**.
2. **SQL Editor** → jalankan isi `supabase/storage-policies.sql`.
3. **Project settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `anon` `public` key
4. Opsional (hardening): `SUPABASE_SERVICE_ROLE_KEY` = `service_role` —
   **server-only**, untuk signed-URL uploads. Jangan beri prefix `NEXT_PUBLIC_`.

## 3. LiveKit Cloud (voice & video)

1. https://cloud.livekit.io → project baru.
2. **Settings → Keys** → Generate key:
   - `NEXT_PUBLIC_LIVEKIT_URL` = `wss://…livekit.cloud`
   - `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` = key pair (server-only!)
3. Token dibuat di `POST /api/livekit/token` setelah memverifikasi Firebase
   ID token + membership keluarga — secret tidak pernah ke browser.

## 4. Gemini AI (opsional)

https://aistudio.google.com/apikey → `GEMINI_API_KEY`.
Tanpa key ini, fitur AI (caption, ide aktivitas, kuis) otomatis dinonaktifkan
dengan pesan setup — bukan error.

## 5. Aplikasi

- `NEXT_PUBLIC_APP_URL` = `http://localhost:3000` lokal,
  `https://<app>.vercel.app` produksi. Dipakai untuk link undangan.

## 6. Push notifications (opsional, lanjutan)

Notifikasi in-app berfungsi penuh tanpa setup tambahan. Untuk push FCM:
buat `firebase-messaging-sw.js` khusus dengan config publik, tambahkan
`NEXT_PUBLIC_FIREBASE_VAPID_KEY` dari Cloud Messaging → Web Push certificates,
lalu minta token via `getToken()`. (Kuota & kompleksitas → sengaja opsional.)

## ✅ Checklist akhir

- [ ] Auth email/password bisa register + login
- [ ] `firestore.rules` + `database.rules.json` ter-deploy
- [ ] Bucket `famora-media` + policies
- [ ] LiveKit: buat ruang → join → bicara
- [ ] `npm run build` sukses di Vercel
