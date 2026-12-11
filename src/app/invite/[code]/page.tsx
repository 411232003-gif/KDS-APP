"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { findInvitationByCode, joinFamilyWithCode, validateInvitation, InviteError } from "@/features/family/family-service";
import { getFirebase } from "@/lib/firebase/client";
import { doc, getDoc } from "firebase/firestore";
import { paths } from "@/lib/services/paths";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import type { Family, Invitation } from "@/lib/types";

export default function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const { firebaseUser, profile, loading } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [inv, setInv] = useState<Invitation | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const found = await findInvitationByCode(code);
        if (!found) return setInvalid(true);
        validateInvitation(found);
        setInv(found);
        const fb = getFirebase();
        if (fb) {
          const snap = await getDoc(doc(fb.db, paths.family(found.familyId)));
          if (snap.exists()) setFamily({ id: snap.id, ...snap.data() } as Family);
        }
      } catch (e) {
        if (e instanceof InviteError) setInvalid(true);
      }
    })();
  }, [code]);

  const join = async () => {
    if (!firebaseUser || !profile) {
      router.replace(`/login?next=${encodeURIComponent(`/invite/${code}`)}`);
      return;
    }
    if (!profile.onboardingComplete) {
      router.replace("/onboarding");
      return;
    }
    setBusy(true);
    try {
      const fid = await joinFamilyWithCode(code, firebaseUser.uid, profile.displayName, profile.photoURL);
      setDone(true);
      toast(t("invite.success"), "success");
      setTimeout(() => router.replace("/home"), 1200);
      void fid;
    } catch (e) {
      if (e instanceof InviteError) setInvalid(true);
      else toast((e as Error).message, "error");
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
        ) : inv ? (
          <>
            <p className="text-5xl">{family?.emoji ?? "🏠"}</p>
            <h1 className="mt-3 text-xl font-black">{t("invite.title")}</h1>
            <p className="mt-1 text-sm font-bold text-muted-foreground">
              {family?.name ?? "…"} · {family?.memberIds.length ?? "?"} {t("family.members").toLowerCase()}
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
