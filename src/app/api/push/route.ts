import { NextResponse } from "next/server";
import { bearerToken, firestoreGet, verifyFirebaseIdToken } from "@/lib/server/firebase-verify";
import { isFcmConfigured, sendFcmPush } from "@/lib/server/fcm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Kirim push FCM ke semua device token milik `userId`.
 * Dipanggil client setelah membuat dokumen notifikasi — token penelepon
 * dipakai untuk membaca dok users/{userId} (rules mengizinkan read
 * untuk pengguna yang login).
 */
export async function POST(req: Request) {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId || !isFcmConfigured()) {
    return NextResponse.json({ error: "Push is not configured" }, { status: 503 });
  }

  const idToken = bearerToken(req);
  if (!idToken) return NextResponse.json({ error: "Missing bearer token" }, { status: 401 });
  try {
    await verifyFirebaseIdToken(idToken, projectId);
  } catch {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const { userId, title, body, link } = (await req.json().catch(() => ({}))) as {
    userId?: string; title?: string; body?: string; link?: string;
  };
  if (!userId || !/^[\w-]{4,64}$/.test(userId) || !title) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  let tokens: string[] = [];
  try {
    const userDoc = await firestoreGet(projectId, `users/${userId}`, idToken);
    const fields = (userDoc?.fields ?? {}) as Record<string, unknown>;
    const arr = (fields.fcmTokens as { arrayValue?: { values?: { stringValue?: string }[] } })
      ?.arrayValue?.values ?? [];
    tokens = arr.map((v) => v.stringValue ?? "").filter(Boolean);
  } catch {
    return NextResponse.json({ error: "Could not load user tokens" }, { status: 502 });
  }

  if (tokens.length === 0) return NextResponse.json({ sent: 0 });

  try {
    const bad = await sendFcmPush(tokens, {
      title,
      body: body ?? "",
      link: link ?? "/notifications",
    });
    return NextResponse.json({ sent: tokens.length - bad.length, deadTokens: bad.length });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
