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
    <header className="glass sticky top-0 z-30 flex items-center gap-3 border-b border-border px-4 py-3 pt-safe md:px-8">
      <Link href="/home" className="flex items-center gap-2 md:hidden">
        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-fam-pink to-fam-purple text-lg shadow-puffy-sm">
          💗
        </span>
        <span className="text-lg font-black">Famora</span>
      </Link>
      <div className="hidden md:block">
        <FamilySwitcher />
      </div>
      <div className="ml-auto flex items-center gap-2">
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
