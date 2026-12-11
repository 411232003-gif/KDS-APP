"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/client";
import { loginSchema, type LoginInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { missingFirebaseVars } from "@/lib/env";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const auth = getAuthClient();
  const [err, setErr] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (!auth) return <SetupBanner missing={missingFirebaseVars()} />;

  const onSubmit = async (d: LoginInput) => {
    setErr(null);
    try {
      await signInWithEmailAndPassword(auth, d.email, d.password);
      toast(t("auth.welcome") + " 💗", "success");
      router.replace(params.get("next") ?? "/home");
    } catch {
      setErr("Email atau kata sandi salah.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <h1 className="text-xl font-black">{t("auth.login")}</h1>
      <Field label={t("auth.email")} error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...register("email")} />
      </Field>
      <Field label={t("auth.password")} error={errors.password?.message}>
        <Input type="password" autoComplete="current-password" {...register("password")} />
      </Field>
      {err && <p className="text-sm font-bold text-red-500">{err}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
        {t("auth.login")}
      </Button>
      <div className="flex items-center justify-between text-sm font-bold">
        <Link href="/forgot-password" className="text-fam-purple hover:underline">
          {t("auth.forgot")}
        </Link>
        <Link href="/register" className="text-muted-foreground hover:underline">
          {t("auth.noAccount")} {t("auth.register")}
        </Link>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
