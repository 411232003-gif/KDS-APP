import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROMPTS: Record<string, string> = {
  caption: "Buat satu caption Instagram yang hangat dan singkat (maks 15 kata, bahasa Indonesia, boleh emoji) untuk foto keluarga. Konteks: ",
  activity: "Sarankan 5 ide aktivitas keluarga yang seru dan murah. Format: satu per baris, singkat. Konteks tambahan: ",
  quiz: "Buat 5 pertanyaan kuis seru tentang keluarga dalam bahasa Indonesia, satu per baris dengan format 'Tanya|jawaban'. Tema: ",
  title: "Sarankan 5 judul album scrapbook yang manis dalam bahasa Indonesia, satu per baris. Tema: ",
  chat: "Jawab sebagai asisten keluarga bernama Dursel dengan ramah, singkat, bahasa Indonesia. Pertanyaan: ",
};

/** POST /api/ai { action, context } — server-side Gemini call. */
export async function POST(req: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return NextResponse.json({ error: "GEMINI_API_KEY not configured" }, { status: 503 });

  const { action, context } = (await req.json().catch(() => ({}))) as {
    action?: string;
    context?: string;
  };
  const base = PROMPTS[action ?? "chat"] ?? PROMPTS.chat;
  const prompt = base + String(context ?? "").slice(0, 2000);

  const model = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    }
  );
  if (!res.ok) return NextResponse.json({ error: `Gemini ${res.status}` }, { status: 502 });
  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
  return NextResponse.json({ text: text.trim() });
}
