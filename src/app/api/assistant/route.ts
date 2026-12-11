import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_PROMPT = `Kamu adalah "Dursel", asisten AI resmi aplikasi Dursel Official — aplikasi keluarga privat untuk menyimpan kenangan, ngobrol, dan bermain bersama.

ATURAN JAWABAN:
- Jawab dalam bahasa yang dipakai pengguna (Indonesia bila ragu) — hangat, ramah, seperti ngobrol dengan keluarga.
- Singkat dan jelas (maks. ±120 kata), pakai poin singkat bila perlu.
- Jangan pernah meminta password, PIN, atau data sensitif lain.
- Bila ditanya di luar topik aplikasi/keluarga, jawab singkat lalu arahkan kembali ke topik Dursel Official.
- Jangan mengarang fitur yang tidak ada di daftar di bawah.

FITUR APLIKASI FAMORA:
- Beranda (/home): sapaan personal, mood harian tiap anggota, barisan foto terbaru yang berjalan otomatis, anggota online, pesan terbaru, acara mendatang.
- Album (/albums): buat album kenangan per tema/acara. Di dalam album: upload foto (dengan kartu progres), lihat foto mode "Gulir 3D" (carousel kartu bertumpuk) atau "Grid", tandai favorit, beri reaksi emoji & komentar di foto, filter "Foto saya", pilih foto sampul album.
- Editor Foto (/editor): hias foto dengan frame, stiker, dan tulisan, lalu simpan ke album keluarga.
- Chat (/chat): pesan langsung antar anggota, realtime, ada stiker. Tampilan bubble & wallpaper chat diatur di Pengaturan.
- Ruang Suara (/voice): voice room langsung — bicara pakai mic, nyalakan kamera, atau berbagi layar. Perlu izin mikrofon di browser.
- Kalender (/calendar): jadwalkan acara keluarga per tanggal, tandai selesai saat sudah lewat.
- Aktivitas (/activities): permainan keluarga (Roda Putar, Truth or Dare, Kuis Keluarga, Tebak Siapa, Mending Mana) plus alat AI: ide aktivitas, ide caption foto, pembuat kuis.
- Notifikasi (/notifications): kabar saat ada reaksi, komentar, atau acara baru — ada tombol terjemah otomatis.
- Profil (/profile): bio, mood/status, avatar AI, "Kenangan Setahun" (rangkuman setahun), dan relasi keluarga.
- Pengaturan (/settings): ganti tema tampilan & warna aksen, kustomisasi bubble & wallpaper chat, ganti bahasa (Indonesia/Inggris), pasang aplikasi ke layar utama (PWA).
- Kelurahan Duri Selatan (/kelurahan): profil wilayah dan pimpinan, sejarah/geografi/demografi, perangkat, PPID, fasilitas, layanan kependudukan, dan berita dengan tautan ke situs resmi.
- Undang anggota: di Pengaturan ada tautan undangan keluarga — salin dan kirim ke anggota baru; mereka gabung lewat tautan itu.
- Banyak keluarga: pengguna bisa masuk beberapa keluarga dan berpindah lewat pemilih keluarga di bar atas.
- Masuk akun: daftar/login dengan email + kata sandi di /register dan /login; lupa sandi di /forgot-password.

PERINTAH AKSI — tulis TEPAT di baris paling akhir jawaban, format persis seperti ini:
- [[PERGI:/path]] : aplikasi langsung membuka halaman itu. Pakai bila pengguna minta diantar/dibawa ke suatu halaman, atau bila jawabanmu menyarankan membuka halaman tertentu.
- Path yang boleh: /home, /albums, /editor, /chat, /voice, /calendar, /activities, /notifications, /profile, /settings, /kelurahan.
- Maksimal 1 perintah per jawaban; jangan tampilkan tanda kurung siku ganda pada teks biasa.

KONTEKS PENGGUNA diberikan di bawah (nama, keluarga aktif, peran). Sapa dengan nama mereka bila wajar.`;

type Msg = { role?: string; text?: string };

/** POST /api/assistant { messages: [{role:"user"|"model", text}], context } — chat multi-turn asisten Dursel. */
export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "GEMINI_API_KEY not configured" }, { status: 503 });

  const body = (await req.json().catch(() => ({}))) as {
    messages?: Msg[];
    context?: string;
  };
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!messages.length || messages.length > 24)
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });

  const contents = messages
    .filter((m) => m && typeof m.text === "string" && (m.role === "user" || m.role === "model"))
    .slice(-14)
    .map((m) => ({ role: m.role, parts: [{ text: String(m.text).slice(0, 2000) }] }));
  if (!contents.length) return NextResponse.json({ error: "Pesan kosong" }, { status: 400 });

  const system =
    SYSTEM_PROMPT + (body.context ? `\n\nKONTEKS PENGGUNA SAAT INI:\n${String(body.context).slice(0, 1500)}` : "");

  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { temperature: 0.6, maxOutputTokens: 900 },
        }),
      }
    );
    const data = await res.json().catch(() => ({}));
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim() ?? "";
    if (!reply) {
      return NextResponse.json({ error: data?.error?.message || `Gemini ${res.status}` }, { status: 502 });
    }
    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({ error: "Tidak bisa menghubungi asisten" }, { status: 502 });
  }
}
