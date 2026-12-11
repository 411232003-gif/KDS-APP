"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  collection, doc, documentId, getDocs, onSnapshot, query, where, type Unsubscribe,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import type { Family, FamilyMember, Role } from "@/lib/types";

interface FamilyCtx {
  families: Family[];
  family: Family | null;
  members: FamilyMember[];
  myRole: Role | null;
  activeFamilyId: string | null;
  setActiveFamilyId: (id: string) => void;
  loading: boolean;
}

const FamilyContext = createContext<FamilyCtx>({
  families: [],
  family: null,
  members: [],
  myRole: null,
  activeFamilyId: null,
  setActiveFamilyId: () => {},
  loading: true,
});

const LS_KEY = "famora.activeFamily";

export function FamilyProvider({ children }: { children: React.ReactNode }) {
  const fb = getFirebase();
  const { firebaseUser, profile } = useAuth();
  const [families, setFamilies] = useState<Family[]>([]);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [activeFamilyId, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load family docs for all memberships
  useEffect(() => {
    if (!fb || !firebaseUser || !profile) return;
    const ids = profile.familyIds ?? [];
    if (ids.length === 0) {
      setFamilies([]);
      setLoading(false);
      return;
    }
    const unsubs: Unsubscribe[] = [];
    const byId = new Map<string, Family>();
    for (const id of ids) {
      unsubs.push(
        onSnapshot(doc(fb.db, paths.family(id)), (snap) => {
          if (snap.exists()) byId.set(id, { id: snap.id, ...snap.data() } as Family);
          else byId.delete(id);
          setFamilies([...byId.values()]);
          setLoading(false);
        })
      );
    }
    return () => unsubs.forEach((u) => u());
  }, [fb, firebaseUser, profile?.familyIds]); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore / pick active family
  useEffect(() => {
    if (families.length === 0) {
      setActive(null);
      return;
    }
    const saved = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    if (saved && families.some((f) => f.id === saved)) setActive(saved);
    else setActive(families[0].id);
  }, [families]);

  // Watch members of active family
  useEffect(() => {
    if (!fb || !activeFamilyId) {
      setMembers([]);
      return;
    }
    const q = query(collection(fb.db, paths.members(activeFamilyId)));
    return onSnapshot(q, async (snap) => {
      const base = snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as FamilyMember);
      // Member docs snapshot name/photo at join time — overlay fresh user docs
      // so avatars update when members change their profile photo.
      const ids = base.map((m) => m.uid);
      const chunks: string[][] = [];
      for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
      try {
        const snaps = await Promise.all(
          chunks.map((c) =>
            getDocs(query(collection(fb.db, "users"), where(documentId(), "in", c)))
          )
        );
        const fresh = new Map<string, { displayName?: string; photoURL?: string | null }>();
        snaps.forEach((s) => s.forEach((d) => fresh.set(d.id, d.data())));
        setMembers(
          base.map((m) => {
            const u = fresh.get(m.uid);
            return u
              ? { ...m, displayName: u.displayName ?? m.displayName, photoURL: u.photoURL ?? m.photoURL }
              : m;
          })
        );
      } catch {
        setMembers(base);
      }
    });
  }, [fb, activeFamilyId]);

  const setActiveFamilyId = (id: string) => {
    try {
      localStorage.setItem(LS_KEY, id);
    } catch {}
    setActive(id);
  };

  const family = families.find((f) => f.id === activeFamilyId) ?? null;
  const myRole = members.find((m) => m.uid === firebaseUser?.uid)?.role ?? null;

  const value = useMemo(
    () => ({ families, family, members, myRole, activeFamilyId, setActiveFamilyId, loading }),
    [families, family, members, myRole, activeFamilyId, loading]
  );
  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily() {
  return useContext(FamilyContext);
}
