"use client";

import { useI18n } from "@/lib/i18n";
import { AlertTriangle } from "lucide-react";

export function SetupBanner({ missing, title }: { missing: string[]; title?: string }) {
  const { t } = useI18n();
  return (
    <div className="card-3d border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
        <div className="text-sm">
          <p className="font-extrabold text-amber-700 dark:text-amber-300">
            {title ?? t("setup.title")}
          </p>
          <p className="mt-1 text-amber-700/80 dark:text-amber-200/80">{t("setup.missing")}</p>
          <ul className="mt-1 list-inside list-disc font-mono text-xs text-amber-700/90 dark:text-amber-200/90">
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-amber-700/70 dark:text-amber-200/70">{t("setup.hint")}</p>
        </div>
      </div>
    </div>
  );
}
