"use client";

import Link from "next/link";
import { Settings } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { InstallButton } from "./install-button";
import { NotificationBell } from "./notification-bell";

export function TopBar() {
  const { t } = useI18n();
  return (
    <header className="glass sticky top-0 z-30 flex min-w-0 items-center gap-2 border-b border-border px-3 py-3 pt-safe sm:gap-3 md:px-8">
      <Link href="/home" className="flex min-w-0 items-center gap-2.5 md:hidden">
        <img src="/icons/icon-192.png" alt="Dursel Official" className="h-10 w-10 shrink-0 rounded-2xl shadow-puffy-sm" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-black">Dursel Official</span>
          <span className="block truncate text-[10px] font-bold text-muted-foreground">{t("app.tagline")}</span>
        </span>
      </Link>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <NotificationBell />
        <Link
          href="/settings"
          aria-label={t("nav.settings")}
          title={t("nav.settings")}
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-muted shadow-puffy-sm transition hover:brightness-105"
        >
          <Settings className="h-5 w-5" />
        </Link>
        <InstallButton />
      </div>
    </header>
  );
}
