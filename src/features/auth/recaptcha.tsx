"use client";

import { useEffect, useRef } from "react";
import { env } from "@/lib/env";

// Antarmuka minimal grecaptcha — satu script api.js?render=explicit melayani
// widget checkbox v2 (render) dan token v3 (execute dengan site key v3).
interface GrecaptchaLike {
  ready(cb: () => void): void;
  render(
    container: HTMLElement,
    params: {
      sitekey: string;
      callback?: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    }
  ): number;
  execute(siteKey: string, options: { action: string }): Promise<string>;
}

let loader: Promise<GrecaptchaLike | null> | null = null;

function loadRecaptcha(): Promise<GrecaptchaLike | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (loader) return loader;
  loader = new Promise((resolve) => {
    const w = window as unknown as {
      grecaptcha?: GrecaptchaLike;
      __fmRecaptchaReady?: () => void;
    };
    if (w.grecaptcha?.render) {
      w.grecaptcha.ready(() => resolve(w.grecaptcha ?? null));
      return;
    }
    w.__fmRecaptchaReady = () => w.grecaptcha?.ready(() => resolve(w.grecaptcha ?? null));
    const s = document.createElement("script");
    s.src = "https://www.google.com/recaptcha/api.js?render=explicit&onload=__fmRecaptchaReady";
    s.async = true;
    s.defer = true;
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return loader;
}

/** Checkbox reCAPTCHA v2 — memanggil onChange(token) saat solved, null saat expired/error. */
export function RecaptchaBox({ onChange }: { onChange: (token: string | null) => void }) {
  const siteKey = env.recaptcha.v2SiteKey;
  const boxRef = useRef<HTMLDivElement>(null);
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    if (!siteKey || !boxRef.current) return undefined;
    let cancelled = false;
    loadRecaptcha().then((g) => {
      if (!g || cancelled || !boxRef.current) return;
      g.render(boxRef.current, {
        sitekey: siteKey,
        callback: (token) => cbRef.current(token),
        "expired-callback": () => cbRef.current(null),
        "error-callback": () => cbRef.current(null),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [siteKey]);

  if (!siteKey) return null;
  return (
    <div className="bubble-recaptcha">
      <div ref={boxRef} />
    </div>
  );
}

/** Token reCAPTCHA v3 tak-kasatmata untuk aksi tertentu — null bila tidak dikonfigurasi. */
export async function getV3Token(action: string): Promise<string | null> {
  const siteKey = env.recaptcha.v3SiteKey;
  if (!siteKey) return null;
  const g = await loadRecaptcha();
  if (!g) return null;
  return new Promise((resolve) => {
    g.ready(() => {
      g.execute(siteKey, { action })
        .then(resolve)
        .catch(() => resolve(null));
    });
  });
}

/** Kirim token ke endpoint verifikasi server — true bila lolos. */
export async function verifyCaptcha(token: string, version: "v2" | "v3", action?: string): Promise<boolean> {
  try {
    const res = await fetch("/api/recaptcha/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, version, action }),
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean };
    return data.ok === true;
  } catch {
    return false;
  }
}
