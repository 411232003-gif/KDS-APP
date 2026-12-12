"use client";

import { useEffect } from "react";
import { arrayUnion, doc, updateDoc } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { env } from "@/lib/env";
import { useAuth } from "@/features/auth/auth-context";

/**
 * Mendaftarkan token FCM device ini ke dok users/{uid}.fcmTokens
 * begitu izin notifikasi diberikan — memungkinkan push latar
 * belakang walau aplikasi sedang tertutup.
 */
export function PushSetup() {
  const { firebaseUser } = useAuth();

  useEffect(() => {
    const fb = getFirebase();
    if (
      !fb ||
      !firebaseUser ||
      !env.firebase.vapidKey ||
      typeof Notification === "undefined" ||
      Notification.permission !== "granted" ||
      !("serviceWorker" in navigator)
    )
      return;

    let cancelled = false;
    (async () => {
      try {
        const { getMessaging, getToken, isSupported } = await import("firebase/messaging");
        if (cancelled || !(await isSupported())) return;
        const messaging = getMessaging(fb.app);
        const reg = await navigator.serviceWorker.ready;
        const token = await getToken(messaging, {
          vapidKey: env.firebase.vapidKey,
          serviceWorkerRegistration: reg,
        });
        if (cancelled || !token) return;
        await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), {
          fcmTokens: arrayUnion(token),
        });
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser]);

  return null;
}
