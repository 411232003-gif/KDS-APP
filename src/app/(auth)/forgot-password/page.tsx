"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sendPasswordResetEmail } from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/client";
import { forgotSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { missingFirebaseVars } from "@/lib/env";
import Link from "next/link";
import { useState } from "react";
import { z } from "zod";

export default function ForgotPage() {
  const { t } = useI18n();
  const auth = getAuthClient();
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof forgotSchema>>({ resolver: zodResolver(forgotSchema) });

  if (!auth) return <SetupBanner missing={missingFirebaseVars()} />;

  const onSubmit = async (d: { email: string }) => {
    await sendPasswordResetEmail(auth, d.email).catch(() => {});
    setSent(true);
  };

  return (
    <div className="card-3d w-full max-w-md space-y-4 p-6">
      <h1 className="text-xl font-black">{t("auth.forgot")}</h1>
      {sent ? (
        <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300">
          {t("auth.resetSent")}
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label={t("auth.email")} error={errors.email?.message}>
            <Input type="email" autoComplete="email" {...register("email")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t("auth.sendReset")}
          </Button>
        </form>
      )}
      <p className="text-center text-sm font-bold">
        <Link href="/login" className="text-fam-purple hover:underline">
          ← {t("auth.login")}
        </Link>
      </p>
    </div>
  );
}
