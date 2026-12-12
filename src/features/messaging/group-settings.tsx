"use client";

import { useEffect, useState } from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import QRCode from "react-qr-code";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { ensureGroupInviteCode, updateGroupMembers } from "./chat-service";
import { env } from "@/lib/env";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Field, Input, Textarea } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import { Copy, QrCode } from "lucide-react";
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
  const [inviteCode, setInviteCode] = useState<string | null>(conv.inviteCode ?? null);

  const isAdmin = conv.admins?.includes(firebaseUser?.uid ?? "") || conv.createdBy === firebaseUser?.uid;
  const groupMembers = members.filter((m) => conv.memberIds.includes(m.uid));
  const nonMembers = members.filter((m) => !conv.memberIds.includes(m.uid));
  const inviteLink = inviteCode ? `${env.appUrl}/join-group/${inviteCode}` : null;

  // Buat kode undangan otomatis untuk grup lama yang belum punya.
  useEffect(() => {
    if (open && !inviteCode) {
      ensureGroupInviteCode(conv).then(setInviteCode).catch(() => {});
    }
  }, [open, inviteCode, conv]);

  const save = async () => {
    if (!fb) return;
    await updateDoc(doc(fb.db, paths.conversation(conv.id)), { name, description: desc });
    toast("✅", "success");
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => toast(t("family.copied"), "success"));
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

        {/* Kode undangan + QR */}
        <div className="rounded-2xl bg-muted p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase text-muted-foreground">
            <QrCode className="h-3.5 w-3.5" /> {t("chat.invite")}
          </p>
          {inviteCode && inviteLink ? (
            <div className="flex items-center gap-3">
              <div className="shrink-0 rounded-2xl bg-white p-2 shadow-puffy-sm">
                <QRCode value={inviteLink} size={92} />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <button
                  onClick={() => copy(inviteCode)}
                  className="block w-full truncate rounded-xl bg-card px-3 py-2 text-center text-sm font-black tracking-wider hover:brightness-95"
                  title={inviteCode}
                >
                  {inviteCode}
                </button>
                <Button variant="soft" size="sm" className="w-full" onClick={() => copy(inviteLink)}>
                  <Copy className="h-3.5 w-3.5" /> {t("chat.copyLink")}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs font-bold text-muted-foreground">{t("common.loading")}</p>
          )}
          <p className="mt-2 text-[11px] text-muted-foreground">{t("chat.inviteHint")}</p>
        </div>

        <div>
          <p className="mb-2 text-xs font-extrabold uppercase text-muted-foreground">
            {t("chat.members")} ({conv.memberIds.length})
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
            {/* Anggota yang bergabung lewat undangan tapi belum ada di daftar keluarga aktif */}
            {conv.memberIds
              .filter((uid) => !members.some((m) => m.uid === uid))
              .map((uid) => (
                <div key={uid} className="flex items-center gap-2 rounded-xl p-1.5">
                  <Avatar src={null} name={uid.slice(0, 6)} size={32} />
                  <span className="flex-1 truncate text-sm font-bold text-muted-foreground">{uid.slice(0, 8)}…</span>
                  {isAdmin && (
                    <button
                      onClick={() => updateGroupMembers(conv.id, [], [uid])}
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
