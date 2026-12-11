"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged, signOut as fbSignOut, type User } from "firebase/auth";
import { doc, getDoc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { ref as rtdbRef, onDisconnect, set as rtdbSet, serverTimestamp as rtdbTs } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import type { UserProfile } from "@/lib/types";

interface AuthCtx {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  idToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthCtx>({
  firebaseUser: null,
  profile: null,
  loading: true,
  configured: false,
  signOut: async () => {},
  refreshProfile: async () => {},
  idToken: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const fb = getFirebase();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileUnsub = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!fb) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(fb.auth, (user) => {
      profileUnsub.current?.();
      profileUnsub.current = null;
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      profileUnsub.current = onSnapshot(
        doc(fb.db, paths.user(user.uid)),
        (snap) => {
          setProfile(snap.exists() ? ({ uid: user.uid, ...snap.data() } as UserProfile) : null);
          setLoading(false);
        },
        () => setLoading(false)
      );
    });
    return () => {
      profileUnsub.current?.();
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // RTDB presence
  useEffect(() => {
    if (!fb?.rtdb || !firebaseUser) return;
    const statusRef = rtdbRef(fb.rtdb, paths.status(firebaseUser.uid));
    const online = { state: "online", lastChanged: rtdbTs() };
    rtdbSet(statusRef, online).catch(() => {});
    onDisconnect(statusRef)
      .set({ state: "offline", lastChanged: rtdbTs() })
      .catch(() => {});
    const onHide = () => {
      if (document.visibilityState === "hidden")
        rtdbSet(statusRef, { state: "away", lastChanged: rtdbTs() }).catch(() => {});
      else rtdbSet(statusRef, online).catch(() => {});
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [fb, firebaseUser]);

  const refreshProfile = useCallback(async () => {
    if (!fb || !firebaseUser) return;
    const snap = await getDoc(doc(fb.db, paths.user(firebaseUser.uid)));
    if (snap.exists()) setProfile({ uid: firebaseUser.uid, ...snap.data() } as UserProfile);
  }, [fb, firebaseUser]);

  const signOut = useCallback(async () => {
    if (!fb) return;
    if (fb.rtdb && firebaseUser) {
      await rtdbSet(rtdbRef(fb.rtdb, paths.status(firebaseUser.uid)), {
        state: "offline",
        lastChanged: rtdbTs(),
      }).catch(() => {});
    }
    await fbSignOut(fb.auth);
  }, [fb, firebaseUser]);

  const idToken = useCallback(async () => {
    return firebaseUser ? firebaseUser.getIdToken() : null;
  }, [firebaseUser]);

  const value = useMemo(
    () => ({ firebaseUser, profile, loading, configured: !!fb, signOut, refreshProfile, idToken }),
    [firebaseUser, profile, loading, fb, signOut, refreshProfile, idToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/** Create or update the user profile doc after registration. */
export async function ensureUserProfile(
  uid: string,
  data: Partial<UserProfile> & { email: string; displayName: string }
) {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  await setDoc(
    doc(fb.db, paths.user(uid)),
    {
      email: data.email,
      displayName: data.displayName,
      username: data.username ?? "",
      photoURL: data.photoURL ?? null,
      bio: data.bio ?? "",
      mood: data.mood ?? null,
      moodVisible: data.moodVisible ?? true,
      birthday: data.birthday ?? null,
      theme: data.theme ?? "system",
      language: data.language ?? "id",
      familyIds: data.familyIds ?? [],
      onboardingComplete: data.onboardingComplete ?? false,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );
}
