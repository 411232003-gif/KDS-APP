"use client";

import { useEffect, useState } from "react";
import { addDoc, collection, onSnapshot, query, serverTimestamp, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { getSupabase, MEDIA_BUCKET, publicMediaUrl } from "@/lib/supabase/client";
import { processImage, validateImageFile, LIMITS } from "@/lib/utils/image";
import { randomId } from "@/lib/utils/id";
import { paths } from "@/lib/services/paths";
import type { Sticker } from "@/lib/types";

export function useCustomStickers(familyId: string | null): Sticker[] {
  const fb = getFirebase();
  const [stickers, setStickers] = useState<Sticker[]>([]);
  useEffect(() => {
    if (!fb || !familyId) return;
    const q = query(
      collection(fb.db, paths.stickers),
      where("familyId", "==", familyId)
    );
    return onSnapshot(q, (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Sticker);
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      setStickers(list);
    });
  }, [fb, familyId]);
  return stickers;
}

export async function uploadCustomSticker(familyId: string, uid: string, file: File) {
  const err = validateImageFile(file, LIMITS.sticker);
  if (err) throw new Error(err);
  const fb = getFirebase();
  const sb = getSupabase();
  if (!fb || !sb) throw new Error("Supabase not configured");
  const { full } = await processImage(file, { maxDim: 256 });
  const path = `stickers/${familyId}/${randomId()}.webp`;
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, full, { contentType: "image/webp" });
  if (error) throw new Error(error.message);
  await addDoc(collection(fb.db, paths.stickers), {
    familyId,
    url: publicMediaUrl(path),
    category: "custom",
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}
