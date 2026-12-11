"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils/cn";
import { MOBILE_NAV, NAV_ITEMS } from "./nav-items";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const items = NAV_ITEMS.filter((i) => MOBILE_NAV.includes(i.href));
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-border pb-safe md:hidden">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[10px] font-bold transition-colors",
              active ? "text-fam-purple dark:text-fam-pink" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "flex h-9 w-14 items-center justify-center rounded-full transition-all",
                active && "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm"
              )}
            >
              <Icon className="h-5 w-5" />
            </span>
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}
