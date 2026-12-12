"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  EmailAuthProvider, reauthenticateWithCredential, updatePassword, deleteUser,
} from "firebase/auth";
import {
  collection, deleteDoc, doc, getDocs, limit, onSnapshot, orderBy, query, updateDoc,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { createInvitation, revokeInvitation } from "@/features/family/family-service";
import { setUserBlocked } from "@/features/messaging/chat-service";
import { changePasswordSchema } from "@/lib/validations";
import { env } from "@/lib/env";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useEffect } from "react";
import type { Invitation } from "@/lib/types";
import { AlertTriangle, Bell, ChevronLeft, ChevronRight, Copy, KeyRound, Link2, LogOut, MessageSquareOff, RotateCcw, Trash2, UserX } from "lucide-react";
import QRCode from "react-qr-code";
import { Avatar } from "@/components/ui/avatar";
import { MembersCard } from "@/features/family/members-card";
import { renameFamily } from "@/features/family/family-service-addons";
import { ModeSwitch } from "@/features/theme/mode-switch";

export default function SettingsPage() {
  const fb = getFirebase();
  const { firebaseUser, profile, signOut } = useAuth();
  const { family, families, myRole, activeFamilyId, setActiveFamilyId } = useFamily();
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
        {families.length > 1 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {families.map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveFamilyId(f.id)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                  f.id === activeFamilyId ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted"
                }`}
              >
                <span>{f.emoji || "🏠"}</span> {f.name}
              </button>
            ))}
          </div>
        )}
        {(myRole === "owner" || myRole === "admin") && family && (
          <FamilyRename />
        )}
      </Card>

      <MembersCard />

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2"><Link2 className="h-4 w-4" /> {t("family.invite")}</CardTitle>
        <div className="space-y-2">
          {invites.filter((i) => !i.revoked).map((i) => (
            <div key={i.id} className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2">
              <div className="shrink-0 rounded-xl bg-white p-1.5 shadow-puffy-sm" title={inviteLink(i.code)}>
                <QRCode value={inviteLink(i.code)} size={72} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold" title={inviteLink(i.code)}>{inviteLink(i.code)}</p>
                <p className="text-[10px] text-muted-foreground">{i.uses}/{i.maxUses}</p>
              </div>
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

      <ChatPrivacyCard />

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
            onClick={() =>
              Notification.requestPermission().then(async (p) => {
                toast(p === "granted" ? "on" : "off", "info");
                if (p === "granted") {
                  try {
                    const reg = await navigator.serviceWorker?.ready;
                    const opts: NotificationOptions = {
                      body: "Notifikasi aktif — kamu akan menerima bubble saat ada pesan baru.",
                      icon: "/icons/icon-192.png",
                      badge: "/icons/icon-badge.png",
                      data: { link: "/notifications" },
                    };
                    if (reg?.showNotification) await reg.showNotification("Dursel", opts);
                    else new Notification("Dursel", opts);
                  } catch {}
                }
              })
            }
          >
            <Bell className="h-4 w-4" /> {typeof Notification !== "undefined" && Notification.permission === "granted" ? t("settings.notifOn") : t("settings.notifEnable")}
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

      <Card className="border-red-200 dark:border-red-500/30">
        <CardTitle className="mb-3 flex items-center gap-2 text-red-500"><AlertTriangle className="h-4 w-4" /> {t("settings.danger")}</CardTitle>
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


function ChatPrivacyCard() {
  const fb = getFirebase();
  const { firebaseUser, profile } = useAuth();
  const { t } = useI18n();
  const { toast } = useToast();
  const [users, setUsers] = useState<{ uid: string; displayName: string; photoURL: string | null }[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 5;

  useEffect(() => {
    if (!fb || !firebaseUser) return;
    getDocs(query(collection(fb.db, "users"), limit(80))).then((s) =>
      setUsers(
        s.docs
          .map((d) => {
            const v = d.data() as { displayName?: string; photoURL?: string | null };
            return { uid: d.id, displayName: v.displayName ?? "?", photoURL: v.photoURL ?? null };
          })
          .filter((u) => u.uid !== firebaseUser.uid)
      )
    );
  }, [fb, firebaseUser]);

  const blocked = profile?.blockedUsers ?? [];
  const filtered = users.filter((u) => u.displayName.toLowerCase().includes(search.toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const curPage = Math.min(page, pageCount - 1);
  const pageUsers = filtered.slice(curPage * PAGE_SIZE, (curPage + 1) * PAGE_SIZE);

  return (
    <Card>
      <CardTitle className="mb-1 flex items-center gap-2">
        <MessageSquareOff className="h-4 w-4 text-fam-purple" /> {t("settings.chatPrivacy")}
      </CardTitle>
      <p className="mb-3 text-xs text-muted-foreground">{t("settings.chatPrivacyHint")}</p>
      <Input
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(0);
        }}
        placeholder={t("common.search")}
        className="mb-2"
      />
      <div className="space-y-1">
        {pageUsers.map((u) => {
          const isBlocked = blocked.includes(u.uid);
          return (
            <div key={u.uid} className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-2">
              <Avatar src={u.photoURL} name={u.displayName} size={32} />
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{u.displayName}</span>
              <label className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
                {isBlocked ? t("settings.chatDenied") : t("settings.chatAllowed")}
                <input
                  type="checkbox"
                  checked={!isBlocked}
                  onChange={async () => {
                    if (firebaseUser) await setUserBlocked(firebaseUser.uid, u.uid, !isBlocked);
                  }}
                  className="h-5 w-5 accent-fam-pink"
                />
              </label>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-3 text-center text-xs font-bold text-muted-foreground">—</p>
        )}
      </div>
      {pageCount > 1 && (
        <div className="mt-2 flex items-center justify-between">
          <button
            onClick={() => setPage(curPage - 1)}
            disabled={curPage === 0}
            aria-label="Zurück"
            className="rounded-full p-1.5 text-muted-foreground transition enabled:hover:bg-muted disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-[10px] font-extrabold text-muted-foreground">
            {curPage + 1} / {pageCount}
          </span>
          <button
            onClick={() => setPage(curPage + 1)}
            disabled={curPage >= pageCount - 1}
            aria-label="Weiter"
            className="rounded-full p-1.5 text-muted-foreground transition enabled:hover:bg-muted disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
      {blocked.length > 0 && (
        <Button
          variant="soft"
          size="sm"
          className="mt-3"
          onClick={async () => {
            if (fb && firebaseUser) {
              await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), { blockedUsers: [] });
              toast("✅", "success");
            }
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> {t("settings.chatPrivacyReset")}
        </Button>
      )}
    </Card>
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
