"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { findGroupInvite, joinGroupWithCode, type GroupInviteInfo } from "@/features/messaging/chat-service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { Users } from "lucide-react";

export default function JoinGroupPage() {
  const { code } = useParams<{ code: string }>();
  const { firebaseUser, profile, loading } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [invite, setInvite] = useState<GroupInviteInfo | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (loading || !firebaseUser) return;
    findGroupInvite(code)
      .then((found) => (found ? setInvite(found) : setInvalid(true)))
      .catch(() => setInvalid(true));
  }, [code, loading, firebaseUser]);

  const join = async () => {
    if (!firebaseUser || !profile) {
      router.replace(`/login?next=${encodeURIComponent(`/join-group/${code}`)}`);
      return;
    }
    if (!profile.onboardingComplete) {
      router.replace("/onboarding");
      return;
    }
    setBusy(true);
    try {
      const cid = await joinGroupWithCode(code, firebaseUser.uid, profile.displayName, profile.photoURL);
      // Aktifkan keluarga pemilik grup agar grupnya langsung terlihat.
      if (invite) {
        try {
          localStorage.setItem("famora.activeFamily", invite.familyId);
        } catch {}
      }
      setDone(true);
      toast(t("invite.success"), "success");
      setTimeout(() => router.replace(`/groups/${cid}`), 1000);
    } catch {
      setInvalid(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center p-4">
      <div className="app-bg" />
      <Card className="w-full max-w-sm text-center">
        {loading ? (
          <p className="py-8 text-sm font-bold text-muted-foreground">{t("common.loading")}</p>
        ) : !firebaseUser ? (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-fam-softpink dark:bg-fam-muted">
              <Users className="h-8 w-8 text-fam-purple" />
            </span>
            <h1 className="mt-3 text-xl font-black">{t("invite.title")}</h1>
            <Button size="lg" className="mt-5 w-full" onClick={join}>
              {t("auth.login")}
            </Button>
          </>
        ) : invalid ? (
          <>
            <img src="/cats/cat-gray.png" alt="" className="mx-auto h-14 w-14 object-contain" />
            <p className="mt-3 font-bold">{t("invite.invalid")}</p>
            <Button variant="soft" className="mt-4" onClick={() => router.replace("/home")}>
              {t("nav.home")}
            </Button>
          </>
        ) : done ? (
          <>
            <img src="/cats/cat-bow.png" alt="" className="mx-auto h-16 w-16 object-contain" />
            <p className="mt-3 font-extrabold">{t("invite.success")}</p>
          </>
        ) : invite ? (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-fam-softpink dark:bg-fam-muted">
              <Users className="h-8 w-8 text-fam-purple" />
            </span>
            <h1 className="mt-3 text-xl font-black">{t("invite.title")}</h1>
            <p className="mt-1 text-sm font-bold text-muted-foreground">
              {invite.groupName}
              {invite.memberCount > 0 ? ` · ${invite.memberCount} ${t("family.members").toLowerCase()}` : ""}
            </p>
            <Button size="lg" className="mt-5 w-full" loading={busy} onClick={join}>
              {t("invite.join")}
            </Button>
          </>
        ) : (
          <p className="py-8 text-sm font-bold text-muted-foreground">{t("common.loading")}</p>
        )}
      </Card>
    </div>
  );
}
