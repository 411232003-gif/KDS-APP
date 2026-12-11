"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import { NAV_ITEMS } from "./nav-items";

export function Sidebar() {
  const pathname = usePathname();
  const { t } = useI18n();
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-border bg-card/60 p-4 backdrop-blur-lg md:flex">
      <Link href="/home" className="mb-6 flex items-center gap-3 px-2 pt-2">
        <span className="flex h-11 w-11 items-center justify-center rounded-3xl bg-gradient-to-br from-fam-pink to-fam-purple text-2xl shadow-puffy-sm">
          💗
        </span>
        <div>
          <p className="text-xl font-black leading-none">Famora</p>
          <p className="mt-0.5 text-[10px] font-bold text-muted-foreground">{t("app.tagline")}</p>
        </div>
      </Link>
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all",
              active
                ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-5 w-5" />
            {t(item.key)}
          </Link>
        );
      })}
    </aside>
  );
}
