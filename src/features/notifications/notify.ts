"use client";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";

export async function notify(
  userId: string,
  n: { type: string; title: string; body: string; link?: string }
) {
  const fb = getFirebase();
  if (!fb || !userId) return;
  await addDoc(collection(fb.db, paths.notifications), {
    userId,
    type: n.type,
    title: n.title,
    body: n.body,
    link: n.link ?? null,
    read: false,
    createdAt: serverTimestamp(),
  }).catch(() => {});
  // Push ke device penerima lewat FCM (bubble muncul walau app tertutup).
  fb.auth.currentUser?.getIdToken().then((idToken) =>
    fetch("/api/push", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ userId, title: n.title, body: n.body, link: n.link }),
    }).catch(() => {})
  ).catch(() => {});
}

/** Notify every family member except the actor. */
export async function notifyFamily(
  memberIds: string[],
  exceptUid: string,
  n: { type: string; title: string; body: string; link?: string }
) {
  await Promise.all(
    memberIds.filter((u) => u !== exceptUid).map((u) => notify(u, n))
  );
}
