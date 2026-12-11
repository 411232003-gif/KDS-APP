"use client";

import { useState } from "react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider, reauthenticateWithCredential, updatePassword, deleteUser,
} from "firebase/auth";
import {
  collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { createInvitation, revokeInvitation } from "@/features/family/family-service";
import { changePasswordSchema } from "@/lib/validations";
import { env, envStatus } from "@/lib/env";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useEffect } from "react";
import type { Invitation } from "@/lib/types";
import { AlertTriangle, Bell, Copy, KeyRound, Link2, LogOut, Monitor, Moon, Plug, Sun, Trash2, UserX } from "lucide-react";
import { MembersCard } from "@/features/family/members-card";
import { renameFamily } from "@/features/family/family-service-addons";
import { ModeSwitch } from "@/features/theme/mode-switch";

export default function SettingsPage() {
  const fb = getFirebase();
  const { firebaseUser, profile, signOut } = useAuth();
  const { family, myRole } = useFamily();
  const { theme, setTheme } = useTheme();
  const { t, locale, setLocale } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [invites, setInvites] = useState<Invitation[]>([]);
  const [pwOpen, setPwOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const status = envStatus();

  useEffect(() => {
    if (!fb || !family) return;
    const q = query(collection(fb.db, paths.invitations(family.id)), orderBy("createdAt", "desc"));
    return onSnapshot(q, (s) => setInvites(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Invitation)));
  }, [fb, family]);

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).then(() => toast(t("family.copied"), "success"));
  };

  const inviteLink = (code: string) => `${env.appUrl}/invite/${code}`;

  const newInvite = async () => {
    if (!family || !firebaseUser) return;
    const inv = await createInvitation(family.id, firebaseUser.uid);
    copy(inviteLink(inv.code));
  };

  const changePw = async () => {
    const check = changePasswordSchema.safeParse({ current: cur, next, confirm });
    if (!check.success) {
      toast(check.error.issues[0].message, "error");
      return;
    }
    if (!firebaseUser?.email) return;
    setBusy(true);
    try {
      const cred = EmailAuthProvider.credential(firebaseUser.email, cur);
      await reauthenticateWithCredential(firebaseUser, cred);
      await updatePassword(firebaseUser, next);
      setPwOpen(false);
      toast("✅", "success");
    } catch {
      toast("Gagal — periksa kata sandi saat ini.", "error");
    } finally {
      setBusy(false);
    }
  };

  const removeAccount = async () => {
    if (!fb || !firebaseUser?.email) return;
    setBusy(true);
    try {
      const cred = EmailAuthProvider.credential(firebaseUser.email, cur);
      await reauthenticateWithCredential(firebaseUser, cred);
      await deleteDoc(doc(fb.db, paths.user(firebaseUser.uid)));
      await deleteUser(firebaseUser);
      router.replace("/login");
    } catch {
      toast("Perlu login ulang — masukkan kata sandi yang benar.", "error");
    } finally {
      setBusy(false);
    }
  };

  const toggleMoodVisible = async () => {
    if (!fb || !firebaseUser || !profile) return;
    await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), { moodVisible: !profile.moodVisible });
  };

  const canInvite = myRole === "owner" || myRole === "admin" || myRole === "member";

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-2xl font-black">{t("settings.title")}</h1>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><Moon className="h-4 w-4" /> {t("settings.theme")}</CardTitle>
        <div className="flex gap-2">
          {(["light", "dark", "system"] as const).map((th) => (
            <button
              key={th}
              onClick={() => setTheme(th)}
              className={`flex-1 rounded-2xl px-3 py-2.5 text-sm font-bold transition ${
                theme === th ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted"
              }`}
            >
              {th === "light" ? <Sun className="mr-1 inline h-4 w-4" /> : th === "dark" ? <Moon className="mr-1 inline h-4 w-4" /> : <Monitor className="mr-1 inline h-4 w-4" />}
              {t(`settings.theme.${th}` as never)}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-bow.png" alt="" className="h-6 w-6 object-contain" /> {t("settings.mode")}</CardTitle>
        <ModeSwitch />
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-eye.png" alt="" className="h-6 w-6 object-contain" /> {t("settings.language")}</CardTitle>
        <div className="flex gap-2">
          {(["id", "en"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLocale(l)}
              className={`flex-1 rounded-2xl px-3 py-2.5 text-sm font-bold transition ${
                locale === l ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted"
              }`}
            >
              {l === "id" ? "🇮🇩 Bahasa Indonesia" : "🇬🇧 English"}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-heart.png" alt="" className="h-6 w-6 object-contain" /> {t("settings.family")}</CardTitle>
        {(myRole === "owner" || myRole === "admin") && family && (
          <FamilyRename />
        )}
      </Card>

      <MembersCard />

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><Link2 className="h-4 w-4" /> {t("family.invite")}</CardTitle>
        <div className="space-y-2">
          {invites.filter((i) => !i.revoked).map((i) => (
            <div key={i.id} className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2">
              <code className="flex-1 truncate text-xs font-bold">{i.code}</code>
              <span className="text-[10px] text-muted-foreground">{i.uses}/{i.maxUses}</span>
              <button onClick={() => copy(inviteLink(i.code))} className="rounded-full p-1.5 hover:bg-card"><Copy className="h-3.5 w-3.5" /></button>
              {(myRole === "owner" || myRole === "admin") && (
                <button onClick={() => family && revokeInvitation(family.id, i.id)} className="rounded-full p-1.5 text-red-400 hover:bg-card">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          {canInvite && (
            <Button variant="soft" size="sm" onClick={newInvite}>
              <Link2 className="h-4 w-4" /> {t("family.generateInvite")}
            </Button>
          )}
        </div>
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-paw.png" alt="" className="h-6 w-6 object-contain" /> {t("settings.notifications")}</CardTitle>
        <label className="flex items-center justify-between rounded-2xl bg-muted px-4 py-3 text-sm font-bold">
          {t("settings.moodVisible")}
          <input
            type="checkbox"
            checked={profile?.moodVisible ?? true}
            onChange={toggleMoodVisible}
            className="h-5 w-5 accent-fam-pink"
          />
        </label>
        {"Notification" in window && (
          <Button
            variant="soft"
            size="sm"
            className="mt-2"
            onClick={() => Notification.requestPermission().then((p) => toast(p === "granted" ? "on" : "off", "info"))}
          >
            <Bell className="h-4 w-4" /> {typeof Notification !== "undefined" && Notification.permission === "granted" ? "Push aktif" : "Izinkan push"}
          </Button>
        )}
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><img src="/cats/cat-gray.png" alt="" className="h-6 w-6 object-contain" /> {t("settings.account")}</CardTitle>
        <div className="space-y-2 text-sm">
          <p className="text-muted-foreground">{firebaseUser?.email}</p>
          <Button variant="soft" size="sm" onClick={() => setPwOpen(true)}>
            <KeyRound className="h-4 w-4" /> {t("settings.changePassword")}
          </Button>
        </div>
      </Card>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><Plug className="h-4 w-4" /> Integrasi</CardTitle>
        <ul className="space-y-1 text-xs">
          {Object.entries(status).map(([k, v]) => (
            <li key={k} className="flex items-center justify-between">
              <span className="font-mono">{k}</span>
              <span className={v.ok ? "font-bold text-emerald-500" : "font-bold text-amber-500"}>{v.ok ? "✓" : "setup"}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="border-red-200 dark:border-red-500/30">
        <CardTitle className="mb-3 flex items-center gap-2 text-red-500"><AlertTriangle className="h-4 w-4" /> Danger zone</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" size="sm" onClick={async () => { await signOut(); router.replace("/login"); }}>
            <LogOut className="h-4 w-4" /> {t("auth.logout")}
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDelOpen(true)}>
            <UserX className="h-4 w-4" /> {t("settings.deleteAccount")}
          </Button>
        </div>
      </Card>

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title={t("settings.changePassword")}>
        <div className="space-y-4">
          <Field label={t("auth.password")}>
            <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Field label="Baru">
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          <Field label={t("auth.confirmPassword")}>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <Button size="lg" className="w-full" loading={busy} onClick={changePw}>{t("common.save")}</Button>
        </div>
      </Modal>

      <Modal open={delOpen} onClose={() => setDelOpen(false)} title={t("settings.deleteAccount")}>
        <div className="space-y-4">
          <p className="text-sm font-bold text-red-500">{t("settings.deleteConfirm")}</p>
          <Field label={t("auth.password")}>
            <Input type="password" value={cur} onChange={(e) => setCur(e.target.value)} />
          </Field>
          <Button variant="danger" size="lg" className="w-full" loading={busy} onClick={removeAccount}>
            {t("settings.deleteAccount")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}


function FamilyRename() {
  const { family } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();
  const [name, setName] = useState(family?.name ?? "");
  const [emoji, setEmoji] = useState(family?.emoji ?? "🏠");
  return (
    <div className="flex items-center gap-2">
      <input
        value={emoji}
        onChange={(e) => setEmoji(e.target.value)}
        maxLength={4}
        className="input-soft w-16 text-center text-xl"
      />
      <Input value={name} onChange={(e) => setName(e.target.value)} className="flex-1" />
      <Button
        variant="soft"
        size="sm"
        className="shrink-0 whitespace-nowrap"
        onClick={async () => {
          if (family && name.trim()) {
            await renameFamily(family.id, name.trim(), emoji);
            toast("✅", "success");
          }
        }}
      >
        {t("common.save")}
      </Button>
    </div>
  );
}
