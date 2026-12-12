"use client";

import {
  addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs,
  query, serverTimestamp, setDoc, updateDoc, arrayRemove, where, writeBatch,
} from "firebase/firestore";
import { ref as rtdbRef, remove as rtdbRemove, set as rtdbSet, serverTimestamp as rtdbTs } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { getSupabase, MEDIA_BUCKET, publicMediaUrl } from "@/lib/supabase/client";
import { paths } from "@/lib/services/paths";
import { directConversationId, invitationCode, randomId } from "@/lib/utils/id";
import { processImage } from "@/lib/utils/image";
import { notify } from "@/features/notifications/notify";
import type { Conversation, MessageType, UserProfile } from "@/lib/types";

export class ChatBlockedError extends Error {
  constructor(public reason: "youBlocked" | "blockedYou") {
    super(reason);
  }
}

async function getUser(uid: string): Promise<UserProfile | null> {
  const fb = getFirebase();
  if (!fb) return null;
  const snap = await getDoc(doc(fb.db, paths.user(uid)));
  return snap.exists() ? ({ uid, ...snap.data() } as UserProfile) : null;
}

async function touchLastMessage(cid: string, senderName: string, type: MessageType, text: string) {
  const fb = getFirebase()!;
  await updateDoc(doc(fb.db, paths.conversation(cid)), {
    lastMessage: { text: text.slice(0, 120), senderName, type },
    lastMessageAt: serverTimestamp(),
  });
}

/** Kirim notifikasi "pesan baru" ke semua anggota percakapan selain pengirim. */
async function notifyMembers(cid: string, sender: { uid: string; name: string }, preview: string) {
  const fb = getFirebase();
  if (!fb) return;
  const snap = await getDoc(doc(fb.db, paths.conversation(cid)));
  if (!snap.exists()) return;
  const conv = snap.data() as Conversation;
  const link = conv.type === "group" ? `/groups/${cid}` : `/chat/${cid}`;
  const title = conv.type === "group" ? `${conv.name ?? "Grup"} · ${sender.name}` : sender.name;
  await Promise.all(
    (conv.memberIds ?? [])
      .filter((u) => u !== sender.uid)
      .map((u) => notify(u, { type: "message", title, body: preview.slice(0, 120), link }))
  );
}

/** Create (or return existing) direct conversation between two users. */
export async function startDirectConversation(
  familyId: string,
  me: { uid: string; name: string },
  otherUid: string
): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");

  // Hormati pengaturan privasi/blokir kedua pihak.
  const [meDoc, otherDoc] = await Promise.all([getUser(me.uid), getUser(otherUid)]);
  if (meDoc?.blockedUsers?.includes(otherUid)) throw new ChatBlockedError("youBlocked");
  if (otherDoc?.blockedUsers?.includes(me.uid)) throw new ChatBlockedError("blockedYou");

  const cid = directConversationId(me.uid, otherUid);
  // Query by memberIds so Firestore rules can prove the caller is a member.
  // A documentId-only query cannot satisfy the conversation read rule.
  const existing = await getDocs(
    query(collection(fb.db, paths.conversations), where("memberIds", "array-contains", me.uid))
  );
  const alreadyExists = existing.docs.some((d) => {
    const data = d.data();
    return data.type === "direct" && d.id === cid && data.memberIds?.includes(otherUid);
  });
  if (!alreadyExists) {
    await setDoc(doc(fb.db, paths.conversation(cid)), {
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

/** Blokir / buka blokir pengguna untuk chat pribadi. */
export async function setUserBlocked(myUid: string, otherUid: string, blocked: boolean) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.user(myUid)), {
    blockedUsers: blocked ? arrayUnion(otherUid) : arrayRemove(otherUid),
  });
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
  const code = invitationCode("GRP");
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
    inviteCode: code,
    createdAt: serverTimestamp(),
  });
  await setDoc(doc(fb.db, paths.groupInvite(code)), {
    code,
    conversationId: ref.id,
    familyId,
    groupName: name,
    createdBy: meUid,
    createdAt: serverTimestamp(),
  }).catch(() => {});
  return ref.id;
}

/** Pastikan grup punya kode undangan (untuk grup lama yang belum punya). */
export async function ensureGroupInviteCode(conv: Conversation): Promise<string | null> {
  const fb = getFirebase();
  if (!fb || conv.type !== "group") return null;
  if (conv.inviteCode) return conv.inviteCode;
  const code = invitationCode("GRP");
  await updateDoc(doc(fb.db, paths.conversation(conv.id)), { inviteCode: code });
  await setDoc(doc(fb.db, paths.groupInvite(code)), {
    code,
    conversationId: conv.id,
    familyId: conv.familyId,
    groupName: conv.name ?? "Grup",
    createdBy: conv.createdBy,
    createdAt: serverTimestamp(),
  }).catch(() => {});
  return code;
}

export interface GroupInviteInfo {
  code: string;
  conversationId: string;
  familyId: string;
  groupName: string;
  memberCount: number;
}

/** Cari info undangan grup dari kodenya. */
export async function findGroupInvite(code: string): Promise<GroupInviteInfo | null> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const snap = await getDoc(doc(fb.db, paths.groupInvite(code.trim().toUpperCase())));
  if (!snap.exists()) return null;
  const d = snap.data();
  let memberCount = 0;
  try {
    const conv = await getDoc(doc(fb.db, paths.conversation(d.conversationId)));
    if (conv.exists()) memberCount = (conv.data().memberIds ?? []).length;
  } catch {
    /* non-member cannot read the conversation — that's fine */
  }
  return {
    code: d.code,
    conversationId: d.conversationId,
    familyId: d.familyId,
    groupName: d.groupName ?? "Grup",
    memberCount,
  };
}

/**
 * Gabung grup via kode undangan. Grup hidup di dalam ruang keluarga,
 * jadi pengguna baru juga ditambahkan sebagai anggota keluarga (member).
 */
export async function joinGroupWithCode(
  code: string,
  uid: string,
  displayName: string,
  photoURL: string | null
): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const invite = await findGroupInvite(code);
  if (!invite) throw new Error("invalid");

  // Pastikan pengguna adalah anggota keluarga pemilik grup.
  const memRef = doc(fb.db, paths.member(invite.familyId, uid));
  const memSnap = await getDoc(memRef);
  if (!memSnap.exists()) {
    await setDoc(memRef, { role: "member", displayName, photoURL, joinedAt: serverTimestamp() });
    await updateDoc(doc(fb.db, paths.family(invite.familyId)), { memberIds: arrayUnion(uid) });
    await updateDoc(doc(fb.db, paths.user(uid)), { familyIds: arrayUnion(invite.familyId) });
  }

  // Non-anggota tidak bisa membaca doc percakapan — rules hanya mengizinkan
  // update yang menambahkan diri sendiri ke memberIds (self-join).
  const convRef = doc(fb.db, paths.conversation(invite.conversationId));
  await updateDoc(convRef, { memberIds: arrayUnion(uid) });
  return invite.conversationId;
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
  const text = msg.text ?? "";
  await addDoc(collection(fb.db, paths.messages(cid)), {
    senderId: sender.uid,
    senderName: sender.name,
    senderPhoto: sender.photo,
    type,
    text,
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
  const preview = text || (type === "image" ? "📷 Foto" : type === "voice" ? "🎤 Pesan suara" : "💗 Stiker");
  await touchLastMessage(cid, sender.name, type, preview);
  void notifyMembers(cid, sender, preview);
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
  // Tandai juga notifikasi "pesan" untuk percakapan ini sebagai dibaca,
  // supaya angka badge di lonceng ikut hilang begitu chat dibuka.
  const ns = await getDocs(
    query(
      collection(fb.db, paths.notifications),
      where("userId", "==", uid),
      where("read", "==", false)
    )
  ).catch(() => null);
  if (ns) {
    const links = [`/chat/${cid}`, `/groups/${cid}`];
    const batch = writeBatch(fb.db);
    let any = false;
    ns.docs.forEach((d) => {
      const n = d.data();
      if (n.type === "message" && links.includes(n.link)) {
        batch.update(d.ref, { read: true });
        any = true;
      }
    });
    if (any) await batch.commit().catch(() => {});
  }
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
