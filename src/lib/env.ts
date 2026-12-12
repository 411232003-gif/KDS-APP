/**
 * Safe environment validation.
 *
 * Missing variables never crash the app — `envStatus()` reports which
 * integrations are configured so dependent UI can degrade gracefully
 * (e.g. LiveKit screens show a setup checklist instead of faking calls).
 */

export type IntegrationKey =
  | "firebase"
  | "firebaseRtdb"
  | "supabase"
  | "supabaseService"
  | "livekit"
  | "gemini";

const firebaseVars = [
  "NEXT_PUBLIC_FIREBASE_API_KEY",
  "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET",
  "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID",
  "NEXT_PUBLIC_FIREBASE_APP_ID",
] as const;

// Next.js only inlines NEXT_PUBLIC_* into the browser bundle for static
// `process.env.NAME` references, so every variable is listed explicitly.
const values: Record<string, string | undefined> = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  NEXT_PUBLIC_FIREBASE_DATABASE_URL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  NEXT_PUBLIC_FIREBASE_VAPID_KEY: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_LIVEKIT_URL: process.env.NEXT_PUBLIC_LIVEKIT_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY: process.env.NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY,
  NEXT_PUBLIC_RECAPTCHA_SITE_KEY: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY,
};

function present(name: string): boolean {
  const v = values[name];
  return typeof v === "string" && v.trim().length > 0;
}

export const env = {
  firebase: {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
    databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? "",
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "",
  },
  supabase: {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  },
  livekitUrl: process.env.NEXT_PUBLIC_LIVEKIT_URL ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  recaptcha: {
    v2SiteKey: process.env.NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY ?? "",
    v3SiteKey: process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? "",
  },
};

export function missingFirebaseVars(): string[] {
  return firebaseVars.filter((name) => !present(name));
}

export function isFirebaseConfigured(): boolean {
  return missingFirebaseVars().length === 0;
}

export function isRtdbConfigured(): boolean {
  return isFirebaseConfigured() && present("NEXT_PUBLIC_FIREBASE_DATABASE_URL");
}

export function isSupabaseConfigured(): boolean {
  return present("NEXT_PUBLIC_SUPABASE_URL") && present("NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

export function isLivekitConfigured(): boolean {
  return present("NEXT_PUBLIC_LIVEKIT_URL");
}

export function envStatus(): Record<IntegrationKey, { ok: boolean; missing: string[] }> {
  return {
    firebase: { ok: isFirebaseConfigured(), missing: missingFirebaseVars() },
    firebaseRtdb: {
      ok: isRtdbConfigured(),
      missing: present("NEXT_PUBLIC_FIREBASE_DATABASE_URL")
        ? []
        : ["NEXT_PUBLIC_FIREBASE_DATABASE_URL"],
    },
    supabase: {
      ok: isSupabaseConfigured(),
      missing: [
        ...(present("NEXT_PUBLIC_SUPABASE_URL") ? [] : ["NEXT_PUBLIC_SUPABASE_URL"]),
        ...(present("NEXT_PUBLIC_SUPABASE_ANON_KEY") ? [] : ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]),
      ],
    },
    supabaseService: {
      ok: present("SUPABASE_SERVICE_ROLE_KEY"),
      missing: present("SUPABASE_SERVICE_ROLE_KEY") ? [] : ["SUPABASE_SERVICE_ROLE_KEY"],
    },
    livekit: {
      ok: isLivekitConfigured(),
      missing: [
        ...(present("NEXT_PUBLIC_LIVEKIT_URL") ? [] : ["NEXT_PUBLIC_LIVEKIT_URL"]),
        // server secrets are only verifiable server-side
      ],
    },
    gemini: {
      ok: present("GEMINI_API_KEY"),
      missing: present("GEMINI_API_KEY") ? [] : ["GEMINI_API_KEY"],
    },
  };
}
