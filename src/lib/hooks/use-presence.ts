"use client";

import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";

export type PresenceState = "online" | "away" | "offline";

/** Map of uid → presence state read from Realtime Database. */
export function usePresence(uids: string[]): Record<string, PresenceState> {
  const fb = getFirebase();
  const [states, setStates] = useState<Record<string, PresenceState>>({});
  const key = uids.slice().sort().join(",");

  useEffect(() => {
    if (!fb?.rtdb || uids.length === 0) {
      setStates({});
      return;
    }
    const unsubs = uids.map((uid) =>
      onValue(ref(fb.rtdb!, paths.status(uid)), (snap) => {
        const v = snap.val();
        const state: PresenceState = v?.state === "online" ? "online" : v?.state === "away" ? "away" : "offline";
        setStates((s) => ({ ...s, [uid]: state }));
      })
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fb, key]);

  return states;
}
