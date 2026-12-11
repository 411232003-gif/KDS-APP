"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="relative flex min-h-dvh items-center justify-center p-4">
      <div className="app-bg" />
      <div className="blob left-[8%] top-[12%] h-40 w-40 animate-float-slow bg-fam-softpink dark:bg-fam-purple/20" />
      <div className="blob bottom-[10%] right-[8%] h-52 w-52 animate-float bg-fam-lavender/70 dark:bg-fam-pink/15" />
      <div className="blob right-[20%] top-[55%] h-24 w-24 animate-float-slow bg-fam-peach/60 dark:bg-fam-peach/10" />
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex flex-col items-center gap-2">
          <span className="flex h-16 w-16 animate-float items-center justify-center rounded-4xl bg-gradient-to-br from-fam-pink to-fam-purple text-3xl shadow-puffy">
            💗
          </span>
          <span className="text-2xl font-black">Famora</span>
          <span className="text-center text-xs font-bold text-muted-foreground">{t("app.tagline")}</span>
        </Link>
        <div className="card-3d p-6">{children}</div>
      </div>
    </div>
  );
}
