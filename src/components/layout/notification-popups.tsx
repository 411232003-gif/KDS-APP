"use client";

import { useEffect, useRef } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";

/**
 * Menampilkan notifikasi bubble sistem (Android/iOS/desktop) setiap ada
 * dokumen notifikasi baru yang belum dibaca. Memakai
 * ServiceWorkerRegistration.showNotification supaya juga berfungsi di
 * PWA iOS. Dokumen yang sudah ada saat listener pertama jalan tidak
 * di-pop ulang.
 */
export function NotificationPopups() {
  const { firebaseUser } = useAuth();
  const seen = useRef<Set<string> | null>(null);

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
      (snap) => {
        // Snapshot pertama = baseline; jangan pop notifikasi lama.
        if (seen.current === null) {
          seen.current = new Set(snap.docs.map((d) => d.id));
          return;
        }
        snap.docChanges().forEach(async (change) => {
          if (change.type !== "added" || seen.current?.has(change.doc.id)) return;
          seen.current?.add(change.doc.id);
          const n = change.doc.data() as { title?: string; body?: string; link?: string | null };
          if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
          try {
            const options: NotificationOptions = {
              body: n.body ?? "",
              icon: "/icons/icon-192.png",
              badge: "/icons/icon-badge.png",
              tag: change.doc.id,
              data: { link: n.link ?? "/notifications" },
            };
            const reg = await navigator.serviceWorker?.ready;
            if (reg?.showNotification) {
              await reg.showNotification(n.title ?? "Dursel", options);
            } else {
              new Notification(n.title ?? "Dursel", options);
            }
          } catch {}
        });
      },
      () => {}
    );
  }, [firebaseUser]);

  return null;
}
