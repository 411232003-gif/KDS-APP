"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Home, Plus, UserRound } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { NAV_ITEMS } from "./nav-items";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items = NAV_ITEMS.filter((item) => item.href !== "/home" && item.href !== "/profile");
  return (
    <div ref={menuRef} className="mobile-dock md:hidden">
      {open && (
        <div id="feature-menu" className="mobile-feature-panel" role="menu" aria-label={t("nav.menu")}>
          <p className="col-span-3 px-2 pb-1 text-sm font-black">{t("nav.menu")}</p>
          {items.map(({ href, key, icon: Icon }, index) => (
            <Link
              key={href}
              href={href}
              role="menuitem"
              onClick={() => setOpen(false)}
              style={{ animationDelay: `${index * 35}ms` }}
              className={`mobile-feature-item ${pathname.startsWith(href) ? "is-current" : ""}`}
            >
              <span className="mobile-feature-icon"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 break-words text-center text-[10px] font-extrabold leading-tight">{t(key)}</span>
            </Link>
          ))}
        </div>
      )}
      <nav className="mobile-dock-bar" aria-label="Navigasi utama">
        <Link href="/home" className={`mobile-dock-link ${pathname === "/home" ? "is-current" : ""}`}>
          <Home className="h-5 w-5" /><span>{t("nav.home")}</span>
        </Link>
        <button
          type="button"
          className="mobile-dock-plus"
          aria-label={t("nav.menu")}
          aria-expanded={open}
          aria-controls="feature-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <Plus className={`h-8 w-8 transition-transform duration-300 ${open ? "rotate-45" : ""}`} />
        </button>
        <Link href="/profile" className={`mobile-dock-link ${pathname.startsWith("/profile") ? "is-current" : ""}`}>
          <UserRound className="h-5 w-5" /><span>{t("nav.profile")}</span>
        </Link>
      </nav>
    </div>
  );
}
