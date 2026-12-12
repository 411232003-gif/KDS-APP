"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/auth-context";
import { createFamily, joinFamilyWithCode, InviteError } from "@/features/family/family-service";
import { getFirebase } from "@/lib/firebase/client";
import { doc, updateDoc } from "firebase/firestore";
import { paths } from "@/lib/services/paths";
import { usernameSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/lib/i18n";
import { uploadAvatar } from "@/features/profile/upload-avatar";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";

type Step = 0 | 1 | 2;

export default function OnboardingPage() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  // Format lama "MM-DD" ditampilkan dengan tahun 2000 agar bisa diedit ulang.
  const [birthday, setBirthday] = useState(() => {
    const b = profile?.birthday ?? "";
    return b.length === 5 ? `2000-${b}` : b;
  });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile?.photoURL ?? null);
  const [mode, setMode] = useState<"create" | "join">("create");
  const [familyName, setFamilyName] = useState("");
  const [familyEmoji, setFamilyEmoji] = useState("🏠");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const saveProfileStep = async () => {
    const fb = getFirebase();
    if (!fb || !firebaseUser) return;
    const uname = usernameSchema.safeParse(username.toLowerCase());
    if (!uname.success) {
      setErr(uname.error.issues[0].message);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      let photoURL = profile?.photoURL ?? null;
      if (avatarFile) photoURL = await uploadAvatar(firebaseUser.uid, avatarFile);
      await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), {
        displayName: displayName.trim(),
        username: username.toLowerCase().trim(),
        birthday: birthday || null,
        photoURL,
      });
      setStep(2);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    const fb = getFirebase();
    if (!fb || !firebaseUser) return;
    setBusy(true);
    setErr(null);
    try {
      if (mode === "create") {
        await createFamily(
          familyName.trim(),
          familyEmoji,
          firebaseUser.uid,
          displayName.trim(),
          avatarPreview
        );
      } else {
        await joinFamilyWithCode(code, firebaseUser.uid, displayName.trim(), avatarPreview);
      }
      await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), { onboardingComplete: true });
      await refreshProfile();
      router.replace("/home");
    } catch (e) {
      if (e instanceof InviteError) setErr(t("invite.invalid"));
      else setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const EMOJIS = ["🏠", "🌸", "🧸", "💗", "🌷", "🍡", "🌈", "⭐"];

  return (
    <div className="relative flex min-h-dvh items-center justify-center p-4">
      <div className="app-bg" />
      <div className="card-3d w-full max-w-md p-6">
        <div className="mb-4 flex gap-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-fam-pink" : "bg-muted"}`}
            />
          ))}
        </div>
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} className="space-y-4">
              <h1 className="text-xl font-black">{t("onboarding.title")}</h1>
              <Field label={t("auth.displayName")}>
                <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </Field>
              <Field label="Username">
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="mis. anas.f"
                />
              </Field>
              <Field label={`${t("home.birthdays")} (${t("common.optional")})`}>
                <Input
                  type="date"
                  min="1900-01-01"
                  max={new Date().toISOString().slice(0, 10)}
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                />
              </Field>
              {err && <p className="text-sm font-bold text-red-500">{err}</p>}
              <Button
                size="lg"
                className="w-full"
                disabled={!displayName.trim() || !username.trim()}
                onClick={() => {
                  setErr(null);
                  setStep(1);
                }}
              >
                {t("onboarding.next")}
              </Button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} className="space-y-4">
              <h1 className="text-xl font-black">{t("onboarding.step.avatar")}</h1>
              <div className="flex flex-col items-center gap-3">
                <Avatar src={avatarPreview} name={displayName || "?"} size={96} />
                <label className="btn-soft cursor-pointer px-5 py-2 text-sm">
                  {t("editor.upload")}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setAvatarFile(f);
                        setAvatarPreview(URL.createObjectURL(f));
                      }
                    }}
                  />
                </label>
              </div>
              {err && <p className="text-sm font-bold text-red-500">{err}</p>}
              <div className="flex gap-2">
                <Button variant="soft" size="lg" className="flex-1" onClick={() => setStep(0)}>
                  {t("onboarding.back")}
                </Button>
                <Button size="lg" className="flex-1" loading={busy} onClick={saveProfileStep}>
                  {t("onboarding.next")}
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -30, opacity: 0 }} className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={() => setMode("create")}
                  className={`flex-1 rounded-2xl border-2 px-3 py-3 text-sm font-extrabold transition ${
                    mode === "create" ? "border-fam-pink bg-fam-softpink dark:bg-fam-pink/20" : "border-border"
                  }`}
                >
                  {t("onboarding.createFamily")}
                </button>
                <button
                  onClick={() => setMode("join")}
                  className={`flex-1 rounded-2xl border-2 px-3 py-3 text-sm font-extrabold transition ${
                    mode === "join" ? "border-fam-pink bg-fam-softpink dark:bg-fam-pink/20" : "border-border"
                  }`}
                >
                  {t("onboarding.joinFamily")}
                </button>
              </div>
              {mode === "create" ? (
                <>
                  <Field label={t("onboarding.familyName")}>
                    <Input value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder="Keluarga Cemara" />
                  </Field>
                  <div className="flex gap-2">
                    {EMOJIS.map((e) => (
                      <button
                        key={e}
                        onClick={() => setFamilyEmoji(e)}
                        className={`flex h-10 w-10 items-center justify-center rounded-2xl text-xl transition ${
                          familyEmoji === e ? "bg-fam-softpink shadow-puffy-sm dark:bg-fam-pink/20" : "bg-muted"
                        }`}
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <Field label={t("onboarding.inviteCode")}>
                  <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="FAM-XXXX-XXXX" />
                </Field>
              )}
              {err && <p className="text-sm font-bold text-red-500">{err}</p>}
              <div className="flex gap-2">
                <Button variant="soft" size="lg" className="flex-1" onClick={() => setStep(1)} disabled={busy}>
                  {t("onboarding.back")}
                </Button>
                <Button
                  size="lg"
                  className="flex-1"
                  loading={busy}
                  disabled={mode === "create" ? !familyName.trim() : !code.trim()}
                  onClick={finish}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : t("onboarding.finish")}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
