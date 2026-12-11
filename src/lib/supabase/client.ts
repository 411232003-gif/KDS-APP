"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, isSupabaseConfigured } from "@/lib/env";

export const MEDIA_BUCKET = "famora-media";

let cached: SupabaseClient | null = null;

/** Returns null when Supabase env vars are missing. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cached) return cached;
  cached = createClient(env.supabase.url, env.supabase.anonKey, {
    auth: { persistSession: false },
  });
  return cached;
}

export function publicMediaUrl(path: string): string {
  return `${env.supabase.url}/storage/v1/object/public/${MEDIA_BUCKET}/${path}`;
}
