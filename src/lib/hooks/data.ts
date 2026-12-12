"use client";

import { useEffect, useState } from "react";
import {
  collection, doc, limit, onSnapshot, orderBy, query, Timestamp, where,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import type { Conversation, FamilyEvent, Photo } from "@/lib/types";

export function useRecentPhotos(familyId: string | null, n = 9) {
  const fb = getFirebase();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !familyId) return setLoading(false);
    const q = query(
      collection(fb.db, paths.photos(familyId)),
      orderBy("createdAt", "desc"),
      limit(n)
    );
    return onSnapshot(
      q,
      (s) => {
        setPhotos(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Photo));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, familyId, n]);
  return { photos, loading };
}

export function useAlbumPhotos(familyId: string | null, albumId: string | null) {
  const fb = getFirebase();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !familyId || !albumId) return setLoading(false);
    const q = query(
      collection(fb.db, paths.photos(familyId)),
      where("albumId", "==", albumId),
      orderBy("createdAt", "desc")
    );
    return onSnapshot(
      q,
      (s) => {
        setPhotos(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Photo));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, familyId, albumId]);
  return { photos, loading };
}

/** Semua foto yang diunggah user tertentu di keluarga aktif (urut desc di klien). */
export function useUserPhotos(familyId: string | null, uid: string | null) {
  const fb = getFirebase();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !familyId || !uid) return setLoading(false);
    const q = query(collection(fb.db, paths.photos(familyId)), where("uploaderId", "==", uid));
    return onSnapshot(
      q,
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Photo);
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setPhotos(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, familyId, uid]);
  return { photos, loading };
}

/** Semua foto yang difavoritkan user tertentu di keluarga aktif. */
export function useUserFavorites(familyId: string | null, uid: string | null) {
  const fb = getFirebase();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !familyId || !uid) return setLoading(false);
    const q = query(collection(fb.db, paths.photos(familyId)), where("favoriteBy", "array-contains", uid));
    return onSnapshot(
      q,
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Photo);
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setPhotos(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, familyId, uid]);
  return { photos, loading };
}

export function useConversations(uid: string | null) {
  const fb = getFirebase();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !uid) return setLoading(false);
    // Semua percakapan di mana user jadi anggota — lintas ruang keluarga,
    // supaya DM/grup dari pengguna lain tetap muncul walau beda keluarga.
    const q = query(
      collection(fb.db, paths.conversations),
      where("memberIds", "array-contains", uid)
    );
    return onSnapshot(
      q,
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Conversation);
        list.sort((a, b) => (b.lastMessageAt?.toMillis() ?? 0) - (a.lastMessageAt?.toMillis() ?? 0));
        setConversations(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, uid]);
  return { conversations, loading };
}

export function useEvents(familyId: string | null) {
  const fb = getFirebase();
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !familyId) return setLoading(false);
    const q = query(
      collection(fb.db, paths.events),
      where("familyId", "==", familyId),
      where("date", ">=", Timestamp.fromDate(new Date(Date.now() - 86_400_000))),
      orderBy("date", "asc"),
      limit(20)
    );
    return onSnapshot(
      q,
      (s) => {
        setEvents(s.docs.map((d) => ({ id: d.id, ...d.data() }) as FamilyEvent));
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, familyId]);
  return { events, loading };
}

export function useDoc<T>(path: string | null): { data: (T & { id: string }) | null; loading: boolean } {
  const fb = getFirebase();
  const [data, setData] = useState<(T & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!fb || !path) return setLoading(false);
    return onSnapshot(
      doc(fb.db, path),
      (s) => {
        setData(s.exists() ? ({ id: s.id, ...s.data() } as T & { id: string }) : null);
        setLoading(false);
      },
      () => setLoading(false)
    );
  }, [fb, path]);
  return { data, loading };
}
