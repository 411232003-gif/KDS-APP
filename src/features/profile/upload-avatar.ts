"use client";

import { getSupabase, MEDIA_BUCKET, publicMediaUrl } from "@/lib/supabase/client";
import { processImage, validateImageFile, LIMITS } from "@/lib/utils/image";
import { randomId } from "@/lib/utils/id";

/** Upload avatar to Supabase Storage; returns the public URL. */
export async function uploadAvatar(uid: string, file: File): Promise<string> {
  const err = validateImageFile(file, LIMITS.avatar);
  if (err) throw new Error(err);
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase belum dikonfigurasi");
  const processed = await processImage(file, { maxDim: 512 });
  const path = `avatars/${uid}/${randomId()}.webp`;
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, processed.full, {
    contentType: "image/webp",
    upsert: true,
  });
  if (error) throw new Error(error.message);
  return publicMediaUrl(path);
}
