"use client";

import {
  addDoc, arrayUnion, collection, collectionGroup, doc, getDocs, increment,
  query, runTransaction, serverTimestamp, setDoc, Timestamp, updateDoc, where,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { invitationCode } from "@/lib/utils/id";
import type { Invitation } from "@/lib/types";

export class InviteError extends Error {
  constructor(public reason: "invalid" | "expired" | "exhausted" | "revoked") {
    super(reason);
  }
}

export async function createFamily(name: string, emoji: string, uid: string, displayName: string, photoURL: string | null) {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const famRef = doc(collection(fb.db, "families"));
  const batch0 = {
    name,
    emoji: emoji || "🏠",
    photoURL: null,
    createdBy: uid,
    memberIds: [uid],
    createdAt: serverTimestamp(),
  };
  await setDoc(famRef, batch0);
  await setDoc(doc(fb.db, paths.member(famRef.id, uid)), {
    role: "owner",
    displayName,
    photoURL,
    joinedAt: serverTimestamp(),
  });
  await updateDoc(doc(fb.db, paths.user(uid)), { familyIds: arrayUnion(famRef.id) });
  return famRef.id;
}

export async function createInvitation(
  familyId: string,
  uid: string,
  opts: { maxUses?: number; expiresInDays?: number } = {}
): Promise<Invitation> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const code = invitationCode();
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + (opts.expiresInDays ?? 7) * 86_400_000)
  );
  const ref = await addDoc(collection(fb.db, paths.invitations(familyId)), {
    code,
    familyId,
    createdBy: uid,
    createdAt: serverTimestamp(),
    expiresAt,
    maxUses: opts.maxUses ?? 10,
    uses: 0,
    revoked: false,
  });
  return {
    id: ref.id,
    code,
    familyId,
    createdBy: uid,
    createdAt: null,
    expiresAt,
    maxUses: opts.maxUses ?? 10,
    uses: 0,
    revoked: false,
  };
}

export async function revokeInvitation(familyId: string, invitationId: string) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.invitation(familyId, invitationId)), { revoked: true });
}

/** Look up an invitation by code via collection group query. */
export async function findInvitationByCode(code: string): Promise<(Invitation & { memberCount?: number; familyName?: string }) | null> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const normalized = code.trim().toUpperCase();
  const q = query(collectionGroup(fb.db, "invitations"), where("code", "==", normalized));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { id: d.id, ...(d.data() as Omit<Invitation, "id">) };
}

export function validateInvitation(inv: Invitation): void {
  if (inv.revoked) throw new InviteError("revoked");
  if (inv.expiresAt && inv.expiresAt.toDate() < new Date()) throw new InviteError("expired");
  if (inv.maxUses > 0 && inv.uses >= inv.maxUses) throw new InviteError("exhausted");
}

export async function joinFamilyWithCode(
  code: string,
  uid: string,
  displayName: string,
  photoURL: string | null
): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const inv = await findInvitationByCode(code);
  if (!inv) throw new InviteError("invalid");
  validateInvitation(inv);

  const famId = inv.familyId;
  const invRef = doc(fb.db, paths.invitation(famId, inv.id));
  const memRef = doc(fb.db, paths.member(famId, uid));
  const famRef = doc(fb.db, paths.family(famId));
  const userRef = doc(fb.db, paths.user(uid));

  await runTransaction(fb.db, async (tx) => {
    const invSnap = await tx.get(invRef);
    if (!invSnap.exists()) throw new InviteError("invalid");
    const data = invSnap.data() as Omit<Invitation, "id">;
    if (data.revoked) throw new InviteError("revoked");
    if (data.expiresAt && data.expiresAt.toDate() < new Date()) throw new InviteError("expired");
    const memSnap = await tx.get(memRef);
    if (!memSnap.exists()) {
      if (data.maxUses > 0 && data.uses >= data.maxUses) throw new InviteError("exhausted");
      tx.update(invRef, { uses: increment(1) });
      tx.set(memRef, { role: "member", displayName, photoURL, joinedAt: serverTimestamp() });
      tx.update(famRef, { memberIds: arrayUnion(uid) });
      tx.update(userRef, { familyIds: arrayUnion(famId) });
    }
  });
  return famId;
}
