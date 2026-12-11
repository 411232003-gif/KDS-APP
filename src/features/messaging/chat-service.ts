"use client";

import {
  addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, serverTimestamp,
  setDoc, updateDoc, arrayRemove,
} from "firebase/firestore";
import { ref as rtdbRef, remove as rtdbRemove, set as rtdbSet, serverTimestamp as rtdbTs } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { getSupabase, MEDIA_BUCKET, publicMediaUrl } from "@/lib/supabase/client";
import { paths } from "@/lib/services/paths";
import { directConversationId, randomId } from "@/lib/utils/id";
import { processImage } from "@/lib/utils/image";
import type { MessageType } from "@/lib/types";

async function touchLastMessage(cid: string, senderName: string, type: MessageType, text: string) {
  const fb = getFirebase()!;
  await updateDoc(doc(fb.db, paths.conversation(cid)), {
    lastMessage: { text: text.slice(0, 120), senderName, type },
    lastMessageAt: serverTimestamp(),
  });
}

/** Create (or return existing) direct conversation between two family members. */
export async function startDirectConversation(
  familyId: string,
  me: { uid: string; name: string },
  otherUid: string
): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const cid = directConversationId(me.uid, otherUid);
  const ref = doc(fb.db, paths.conversation(cid));
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      type: "direct",
      familyId,
      memberIds: [me.uid, otherUid].sort(),
      name: null,
      description: null,
      photoURL: null,
      createdBy: me.uid,
      admins: [],
      moderators: [],
      lastMessage: null,
      lastMessageAt: serverTimestamp(),
      lastRead: {},
      createdAt: serverTimestamp(),
    });
  }
  return cid;
}

export async function createGroupConversation(
  familyId: string,
  meUid: string,
  name: string,
  description: string,
  memberIds: string[]
): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const ref = await addDoc(collection(fb.db, paths.conversations), {
    type: "group",
    familyId,
    memberIds: [...new Set([meUid, ...memberIds])],
    name,
    description,
    photoURL: null,
    createdBy: meUid,
    admins: [meUid],
    moderators: [],
    lastMessage: null,
    lastMessageAt: serverTimestamp(),
    lastRead: {},
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function sendMessage(
  cid: string,
  sender: { uid: string; name: string; photo: string | null },
  msg: {
    type?: MessageType;
    text?: string;
    mediaURL?: string;
    mediaDuration?: number;
    stickerId?: string;
    replyTo?: { id: string; senderName: string; text: string } | null;
    mentions?: string[];
  }
) {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const type = msg.type ?? "text";
  await addDoc(collection(fb.db, paths.messages(cid)), {
    senderId: sender.uid,
    senderName: sender.name,
    senderPhoto: sender.photo,
    type,
    text: msg.text ?? "",
    mediaURL: msg.mediaURL ?? null,
    mediaDuration: msg.mediaDuration ?? null,
    stickerId: msg.stickerId ?? null,
    replyTo: msg.replyTo ?? null,
    reactions: {},
    mentions: msg.mentions ?? [],
    pinned: false,
    editedAt: null,
    readBy: [sender.uid],
    createdAt: serverTimestamp(),
  });
  await touchLastMessage(cid, sender.name, type, msg.text ?? (type === "image" ? "📷" : type === "voice" ? "🎤" : "💗"));
}

export async function sendImageMessage(
  cid: string,
  familyId: string,
  sender: { uid: string; name: string; photo: string | null },
  file: File,
  replyTo?: { id: string; senderName: string; text: string } | null
) {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase not configured");
  const { full } = await processImage(file, { maxDim: 1400 });
  const path = `chat/${familyId}/${randomId()}.webp`;
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, full, { contentType: "image/webp" });
  if (error) throw new Error(error.message);
  await sendMessage(cid, sender, { type: "image", mediaURL: publicMediaUrl(path), replyTo });
}

export async function sendVoiceMessage(
  cid: string,
  familyId: string,
  sender: { uid: string; name: string; photo: string | null },
  blob: Blob,
  durationSec: number
) {
  const sb = getSupabase();
  if (!sb) throw new Error("Supabase not configured");
  const path = `chat/${familyId}/${randomId()}.webm`;
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: "audio/webm" });
  if (error) throw new Error(error.message);
  await sendMessage(cid, sender, { type: "voice", mediaURL: publicMediaUrl(path), mediaDuration: durationSec });
}

export async function editMessage(cid: string, mid: string, text: string) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.message(cid, mid)), { text, editedAt: serverTimestamp() });
}

export async function deleteMessage(cid: string, mid: string) {
  const fb = getFirebase();
  if (!fb) return;
  await deleteDoc(doc(fb.db, paths.message(cid, mid)));
}

export async function reactToMessage(cid: string, mid: string, emoji: string, uid: string, has: boolean) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.message(cid, mid)), {
    [`reactions.${emoji}`]: has ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function togglePin(cid: string, mid: string, pinned: boolean) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.message(cid, mid)), { pinned: !pinned });
}

export async function markConversationRead(cid: string, uid: string, messageIds: string[]) {
  const fb = getFirebase();
  if (!fb || messageIds.length === 0) return;
  await updateDoc(doc(fb.db, paths.conversation(cid)), { [`lastRead.${uid}`]: serverTimestamp() });
  // batch-write readBy on last few messages
  const last = messageIds.slice(-20);
  await Promise.all(
    last.map((mid) =>
      updateDoc(doc(fb.db, paths.message(cid, mid)), { readBy: arrayUnion(uid) }).catch(() => {})
    )
  );
}

export function setTyping(cid: string, uid: string, name: string, typing: boolean) {
  const fb = getFirebase();
  if (!fb?.rtdb) return;
  const r = rtdbRef(fb.rtdb, `${paths.typing(cid)}/${uid}`);
  if (typing) rtdbSet(r, { name, at: rtdbTs() }).catch(() => {});
  else rtdbRemove(r).catch(() => {});
}

export async function updateGroupMembers(cid: string, add: string[], removeIds: string[]) {
  const fb = getFirebase();
  if (!fb) return;
  const ref = doc(fb.db, paths.conversation(cid));
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const current = snap.data().memberIds as string[];
  const next = [...new Set([...current.filter((u) => !removeIds.includes(u)), ...add])];
  await updateDoc(ref, { memberIds: next });
}
