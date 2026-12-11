"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  collection, doc, onSnapshot, query, type Unsubscribe,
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
    return onSnapshot(q, (snap) => {
      setMembers(snap.docs.map((d) => ({ uid: d.id, ...d.data() }) as FamilyMember));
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
