"use client";

import { useState } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "./family-context";
import { removeMember, setMemberRole } from "./family-service-addons";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { usePresence } from "@/lib/hooks/use-presence";
import { useConfirm } from "@/components/ui/confirm-dialog";
import Link from "next/link";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["owner", "admin", "member"];

export function MembersCard() {
  const { firebaseUser } = useAuth();
  const { family, members, myRole } = useFamily();
  const { t } = useI18n();
  const presence = usePresence(members.map((m) => m.uid));
  const [busy, setBusy] = useState(false);
  const { confirm, dialog: confirmDialog } = useConfirm();

  if (!family) return null;
  const isAdmin = myRole === "owner" || myRole === "admin";

  const leave = async () => {
    if (!firebaseUser) return;
    if (!(await confirm({ message: "Keluar dari keluarga ini?", danger: true }))) return;
    setBusy(true);
    await removeMember(family.id, firebaseUser.uid);
    setBusy(false);
  };

  return (
    <Card>
      <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-heart.png" alt="" className="h-6 w-6 object-contain" /> {t("family.members")} ({members.length})</CardTitle>
      <div className="space-y-1.5">
        {members.map((m) => (
          <div key={m.uid} className="flex items-center gap-2.5 rounded-2xl bg-muted px-3 py-2">
            <Link href={`/profile/${m.uid}`} className="flex min-w-0 flex-1 items-center gap-2.5">
              <Avatar src={m.photoURL} name={m.displayName} size={34} online={presence[m.uid] ?? "offline"} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  {m.displayName} {m.uid === firebaseUser?.uid && `(${t("common.you")})`}
                </p>
              </div>
            </Link>
            {isAdmin && m.uid !== firebaseUser?.uid ? (
              <select
                value={m.role}
                onChange={(e) => setMemberRole(family.id, m.uid, e.target.value as Role)}
                className="rounded-xl bg-card px-2 py-1 text-xs font-bold"
              >
                {ROLES.filter((r) => myRole === "owner" || r !== "owner").map((r) => (
                  <option key={r} value={r}>{t(`family.role.${r}` as never)}</option>
                ))}
              </select>
            ) : (
              <span className="rounded-full bg-fam-lavender/50 px-2 py-1 text-[10px] font-extrabold text-fam-purple dark:bg-fam-muted">
                {t(`family.role.${m.role}` as never)}
              </span>
            )}
            {isAdmin && m.uid !== firebaseUser?.uid && (
              <button
                onClick={() => removeMember(family.id, m.uid)}
                className="rounded-full p-1 text-xs font-bold text-red-400 hover:bg-card"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
      {myRole !== "owner" && (
        <button onClick={leave} disabled={busy} className="mt-3 text-xs font-bold text-red-400 hover:underline">
          {t("chat.leave")} {family.name}
        </button>
      )}
      {confirmDialog}
    </Card>
  );
}
