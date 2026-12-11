import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/recaptcha/verify { token, version: "v2" | "v3", action? }
 * Verifikasi token reCAPTCHA ke Google siteverify — secret tidak pernah
 * keluar ke client. v3 juga dicek skor (>=0.5) dan nama action bila dikirim.
 */
export async function POST(req: Request) {
  const { token, version, action } = (await req.json().catch(() => ({}))) as {
    token?: string;
    version?: string;
    action?: string;
  };
  if (!token || (version !== "v2" && version !== "v3"))
    return NextResponse.json({ ok: false, error: "Payload tidak valid" }, { status: 400 });

  const secret =
    version === "v2" ? process.env.RECAPTCHA_V2_SECRET_KEY : process.env.RECAPTCHA_SECRET_KEY;
  if (!secret)
    return NextResponse.json({ ok: false, error: "reCAPTCHA belum dikonfigurasi" }, { status: 503 });

  try {
    const res = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      score?: number;
      action?: string;
    };
    const ok =
      version === "v2"
        ? data.success === true
        : data.success === true &&
          (data.score ?? 0) >= 0.5 &&
          (!action || data.action === action);
    return NextResponse.json({ ok: !!ok });
  } catch {
    return NextResponse.json({ ok: false, error: "Verifikasi gagal" }, { status: 502 });
  }
}
