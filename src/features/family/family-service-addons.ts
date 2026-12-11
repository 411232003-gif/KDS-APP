"use client";

import { arrayRemove, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import type { Role } from "@/lib/types";

export async function setMemberRole(familyId: string, uid: string, role: Role) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.member(familyId, uid)), { role });
}

export async function removeMember(familyId: string, uid: string) {
  const fb = getFirebase();
  if (!fb) return;
  await deleteDoc(doc(fb.db, paths.member(familyId, uid)));
  await updateDoc(doc(fb.db, paths.family(familyId)), { memberIds: arrayRemove(uid) });
  await updateDoc(doc(fb.db, paths.user(uid)), { familyIds: arrayRemove(familyId) });
}

export async function renameFamily(familyId: string, name: string, emoji: string) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.family(familyId)), { name, emoji });
}
