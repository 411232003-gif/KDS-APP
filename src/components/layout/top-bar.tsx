"use client";

import { useAuth } from "@/features/auth/auth-context";
import { FamilySwitcher } from "@/features/family/family-switcher";
import { Avatar } from "@/components/ui/avatar";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { MOODS } from "@/lib/types";
import { InstallButton } from "./install-button";

export function TopBar() {
  const { profile } = useAuth();
  const { t } = useI18n();
  const mood = MOODS.find((m) => m.id === profile?.mood);
  return (
    <header className="glass sticky top-0 z-30 flex min-w-0 items-center gap-2 border-b border-border px-3 py-3 pt-safe sm:gap-3 md:px-8">
      <Link href="/home" className="flex min-w-0 items-center gap-2 md:hidden">
        <img src="/icons/icon-192.png" alt="Dursel Official" className="h-9 w-9 shrink-0 rounded-2xl shadow-puffy-sm" />
        <span className="hidden truncate text-sm font-black min-[520px]:inline sm:text-lg">Dursel Official</span>
      </Link>
      <div className="hidden md:block">
        <FamilySwitcher />
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="md:hidden">
          <FamilySwitcher />
        </div>
        <InstallButton />
        <Link href="/profile" aria-label={t("nav.profile")}>
          <Avatar
            src={profile?.photoURL}
            name={profile?.displayName ?? "?"}
            size={38}
            mood={profile?.moodVisible && mood ? mood.emoji : null}
          />
        </Link>
      </div>
    </header>
  );
}
