"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/client";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { ensureUserProfile } from "@/features/auth/auth-context";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { missingFirebaseVars } from "@/lib/env";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegisterPage() {
  const { t } = useI18n();
  const router = useRouter();
  const auth = getAuthClient();
  const [err, setErr] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  if (!auth) return <SetupBanner missing={missingFirebaseVars()} />;

  const onSubmit = async (d: RegisterInput) => {
    setErr(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, d.email, d.password);
      await updateProfile(cred.user, { displayName: d.displayName });
      await ensureUserProfile(cred.user.uid, {
        email: d.email,
        displayName: d.displayName,
        username: "",
      });
      router.replace("/onboarding");
    } catch (e: unknown) {
      const code = (e as { code?: string }).code;
      setErr(code === "auth/email-already-in-use" ? "Email sudah terdaftar." : "Gagal mendaftar. Coba lagi.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <h1 className="text-xl font-black">{t("auth.createAccount")}</h1>
      <Field label={t("auth.displayName")} error={errors.displayName?.message}>
        <Input autoComplete="name" {...register("displayName")} />
      </Field>
      <Field label={t("auth.email")} error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field label={t("auth.password")} error={errors.password?.message}>
        <Input type="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label={t("auth.confirmPassword")} error={errors.confirmPassword?.message}>
        <Input type="password" autoComplete="new-password" {...register("confirmPassword")} />
      </Field>
      {err && <p className="text-sm font-bold text-red-500">{err}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        {t("auth.register")}
      </Button>
      <p className="text-center text-sm font-bold">
        <Link href="/login" className="text-fam-purple hover:underline">
          {t("auth.haveAccount")} {t("auth.login")}
        </Link>
      </p>
    </form>
  );
}
