"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { Bell } from "lucide-react";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useConversations } from "@/lib/hooks/data";

/**
 * Lonceng notifikasi di top bar — badge merah muncul saat ada notifikasi
 * atau pesan (grup/pribadi) yang belum dibaca.
 */
export function NotificationBell() {
  const { firebaseUser } = useAuth();
  const { conversations } = useConversations(firebaseUser?.uid ?? null);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !firebaseUser) return;
    const q = query(
      collection(fb.db, paths.notifications),
      where("userId", "==", firebaseUser.uid),
      where("read", "==", false)
    );
    return onSnapshot(
      q,
      (s) => setUnreadNotifs(s.size),
      () => setUnreadNotifs(0)
    );
  }, [firebaseUser]);

  const unreadChats = conversations.filter((c) => {
    if (!firebaseUser || !c.lastMessageAt) return false;
    const mine = c.lastRead?.[firebaseUser.uid];
    return !mine || c.lastMessageAt.toMillis() > mine.toMillis();
  }).length;

  const count = unreadNotifs + unreadChats;

  return (
    <Link
      href="/notifications"
      aria-label="Notifikasi"
      className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-muted shadow-puffy-sm transition hover:brightness-105"
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-fam-pink px-1 text-[10px] font-black text-white shadow-puffy-sm">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
