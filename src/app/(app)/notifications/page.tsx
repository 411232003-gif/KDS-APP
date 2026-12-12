"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  collection, doc, onSnapshot, query, updateDoc, where, writeBatch, getDocs,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { timeAgo } from "@/lib/utils/format";
import type { AppNotification } from "@/lib/types";

export default function NotificationsPage() {
  const fb = getFirebase();
  const { firebaseUser } = useAuth();
  const { t, locale } = useI18n();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!fb || !firebaseUser) return;
    const q = query(
      collection(fb.db, paths.notifications),
      where("userId", "==", firebaseUser.uid)
    );
    return onSnapshot(q, (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as AppNotification);
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      setItems(list.slice(0, 50));
      setLoading(false);
      // Membuka halaman notifikasi = membaca semuanya → badge lonceng hilang.
      const unread = s.docs.filter((d) => !d.data().read);
      if (unread.length) {
        const batch = writeBatch(fb.db);
        unread.forEach((d) => batch.update(d.ref, { read: true }));
        batch.commit().catch(() => {});
      }
    });
  }, [fb, firebaseUser]);

  const markAll = async () => {
    if (!fb || !firebaseUser) return;
    const q = query(
      collection(fb.db, paths.notifications),
      where("userId", "==", firebaseUser.uid),
      where("read", "==", false)
    );
    const s = await getDocs(q);
    const batch = writeBatch(fb.db);
    s.docs.forEach((d) => batch.update(d.ref, { read: true }));
    await batch.commit();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("notifications.title")}</h1>
        <Button variant="soft" size="sm" onClick={markAll}>
          {t("notifications.markAll")}
        </Button>
      </div>
      {loading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : items.length === 0 ? (
        <Card><EmptyState emoji={<img src="/cats/cat-paw.png" alt="" className="h-12 w-12 object-contain" />} title={t("notifications.empty")} /></Card>
      ) : (
        <div className="space-y-2">
          {items.map((n) => {
            const inner = (
              <div className={`card-3d flex items-start gap-3 p-4 ${!n.read ? "border-fam-pink" : "opacity-75"}`}>
                {!n.read && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-fam-pink" />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold">{n.title}</p>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                  <p className="mt-1 text-[10px] font-bold text-muted-foreground">
                    {n.createdAt ? timeAgo(n.createdAt.toDate(), locale === "id" ? "id-ID" : "en-US") : ""}
                  </p>
                </div>
              </div>
            );
            return n.link ? (
              <Link key={n.id} href={n.link} onClick={() => fb && updateDoc(doc(fb.db, paths.notification(n.id)), { read: true })}>
                {inner}
              </Link>
            ) : (
              <div key={n.id} onClick={() => fb && updateDoc(doc(fb.db, paths.notification(n.id)), { read: true })}>
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
