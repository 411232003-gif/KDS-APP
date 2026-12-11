"use client";

import { useState } from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { updateGroupMembers } from "./chat-service";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import type { Conversation } from "@/lib/types";

export function GroupSettings({ conv, open, onClose }: { conv: Conversation; open: boolean; onClose: () => void }) {
  const fb = getFirebase();
  const { firebaseUser } = useAuth();
  const { members } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [name, setName] = useState(conv.name ?? "");
  const [desc, setDesc] = useState(conv.description ?? "");

  const isAdmin = conv.admins?.includes(firebaseUser?.uid ?? "") || conv.createdBy === firebaseUser?.uid;
  const groupMembers = members.filter((m) => conv.memberIds.includes(m.uid));
  const nonMembers = members.filter((m) => !conv.memberIds.includes(m.uid));

  const save = async () => {
    if (!fb) return;
    await updateDoc(doc(fb.db, paths.conversation(conv.id)), { name, description: desc });
    toast("✅", "success");
  };

  const leave = async () => {
    if (!firebaseUser) return;
    await updateGroupMembers(conv.id, [], [firebaseUser.uid]);
    onClose();
    router.replace("/chat");
  };

  return (
    <Modal open={open} onClose={onClose} title={conv.name ?? "Group"}>
      <div className="space-y-4">
        {isAdmin && (
          <>
            <Field label={t("chat.groupName")}>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label={t("chat.groupDesc")}>
              <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
            </Field>
            <Button onClick={save} className="w-full">{t("common.save")}</Button>
          </>
        )}
        <div>
          <p className="mb-2 text-xs font-extrabold uppercase text-muted-foreground">
            {t("chat.members")} ({groupMembers.length})
          </p>
          <div className="max-h-48 space-y-1 overflow-y-auto scrollbar-cute">
            {groupMembers.map((m) => (
              <div key={m.uid} className="flex items-center gap-2 rounded-xl p-1.5">
                <Avatar src={m.photoURL} name={m.displayName} size={32} />
                <span className="flex-1 truncate text-sm font-bold">{m.displayName}</span>
                {conv.admins?.includes(m.uid) && (
                  <span className="rounded-full bg-fam-lavender/60 px-2 py-0.5 text-[10px] font-extrabold text-fam-purple dark:bg-fam-muted">admin</span>
                )}
                {isAdmin && m.uid !== firebaseUser?.uid && (
                  <button
                    onClick={() => updateGroupMembers(conv.id, [], [m.uid])}
                    className="text-xs font-bold text-red-400 hover:underline"
                  >
                    {t("common.delete")}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        {isAdmin && nonMembers.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase text-muted-foreground">{t("chat.addMembers")}</p>
            <div className="flex flex-wrap gap-1.5">
              {nonMembers.map((m) => (
                <button
                  key={m.uid}
                  onClick={async () => {
                    await updateGroupMembers(conv.id, [m.uid], []);
                    if (fb) await updateDoc(doc(fb.db, paths.conversation(conv.id)), { memberIds: arrayUnion(m.uid) });
                  }}
                  className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold hover:bg-fam-softpink dark:hover:bg-fam-pink/20"
                >
                  + {m.displayName}
                </button>
              ))}
            </div>
          </div>
        )}
        <Button variant="danger" className="w-full" onClick={leave}>
          {t("chat.leave")}
        </Button>
      </div>
    </Modal>
  );
}
