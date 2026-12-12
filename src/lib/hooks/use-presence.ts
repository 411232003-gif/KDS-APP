"use client";

import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";

/**
 * - "online": sedang aktif (hijau)
 * - "away": aplikasi di background (kuning)
 * - "recent": baru offline < 10 menit (kuning)
 * - "offline": offline > 10 menit / belum pernah online (disembunyikan dari daftar online)
 */
export type PresenceState = "online" | "away" | "recent" | "offline";

const RECENT_MS = 10 * 60 * 1000;

interface RawStatus {
  state?: string;
  lastChanged?: number | null;
}

function derive(v: RawStatus | null, now: number): PresenceState {
  if (v?.state === "online") return "online";
  if (v?.state === "away") return "away";
  if (v?.state === "offline" && typeof v.lastChanged === "number" && now - v.lastChanged < RECENT_MS) {
    return "recent";
  }
  return "offline";
}

/** Map of uid → presence state read from Realtime Database. */
export function usePresence(uids: string[]): Record<string, PresenceState> {
  const fb = getFirebase();
  const [raw, setRaw] = useState<Record<string, RawStatus | null>>({});
  const [now, setNow] = useState(() => Date.now());
  const key = uids.slice().sort().join(",");

  useEffect(() => {
    if (!fb?.rtdb || uids.length === 0) {
      setRaw({});
      return;
    }
    const unsubs = uids.map((uid) =>
      onValue(ref(fb.rtdb!, paths.status(uid)), (snap) => {
        setRaw((s) => ({ ...s, [uid]: (snap.val() as RawStatus | null) ?? null }));
      })
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fb, key]);

  // Re-evaluasi ambang 10 menit walau tidak ada event baru dari RTDB.
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(iv);
  }, []);

  const out: Record<string, PresenceState> = {};
  for (const uid of uids) out[uid] = derive(raw[uid], now);
  return out;
}
