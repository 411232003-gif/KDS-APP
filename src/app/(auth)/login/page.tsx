"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getAuthClient } from "@/lib/firebase/client";
import { loginSchema, type LoginInput } from "@/lib/validations";
import { SetupBanner } from "@/components/ui/setup-banner";
import { RecaptchaBox, verifyCaptcha } from "@/features/auth/recaptcha";
import { useI18n } from "@/lib/i18n";
import { env, missingFirebaseVars } from "@/lib/env";
import { useToast } from "@/components/ui/toast";
import { Lock, Mail } from "lucide-react";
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
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const captchaOn = !!env.recaptcha.v2SiteKey;
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  if (!auth) return <SetupBanner missing={missingFirebaseVars()} />;

  const onSubmit = async (d: LoginInput) => {
    setErr(null);
    try {
      if (captchaOn) {
        if (!captchaToken) {
          setErr(t("auth.captchaRequired"));
          return;
        }
        const ok = await verifyCaptcha(captchaToken, "v2");
        if (!ok) {
          setErr(t("auth.captchaFailed"));
          return;
        }
      }
      await signInWithEmailAndPassword(auth, d.email, d.password);
      toast(t("auth.welcome") + " 💗", "success");
      router.replace(params.get("next") ?? "/home");
    } catch {
      setErr("Email atau kata sandi salah.");
    }
  };

  return (
    <div className="bubble-glass">
      <form onSubmit={handleSubmit(onSubmit)} className="bubble-form">
        <h1 className="bubble-title">{t("auth.login")}</h1>

        <div className="bubble-field">
          <Mail />
          <input type="email" autoComplete="email" placeholder={t("auth.email")} {...register("email")} />
        </div>
        <div className="bubble-field">
          <Lock />
          <input
            type="password"
            autoComplete="current-password"
            placeholder={t("auth.password")}
            {...register("password")}
          />
        </div>

        {(errors.email || errors.password) && (
          <p className="bubble-error -mt-2">{errors.email?.message ?? errors.password?.message}</p>
        )}

        <div className="-mt-1 mb-3 text-right">
          <Link href="/forgot-password" className="bubble-link">
            {t("auth.forgot")}
          </Link>
        </div>

        <RecaptchaBox onChange={setCaptchaToken} />
        {err && <p className="bubble-error">{err}</p>}

        <button
          type="submit"
          className="bubble-btn"
          disabled={isSubmitting || (captchaOn && !captchaToken)}
        >
          {isSubmitting ? "…" : t("auth.login")}
        </button>

        <p className="mt-4 text-center">
          <Link href="/register" className="bubble-link">
            {t("auth.noAccount")} {t("auth.register")}
          </Link>
        </p>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
