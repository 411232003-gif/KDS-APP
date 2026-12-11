"use client";

import { useI18n } from "@/lib/i18n";
import { Download } from "lucide-react";
import { useEffect, useState } from "react";

interface BIPEvent extends Event {
  prompt: () => Promise<void>;
}

export function InstallButton() {
  const { t } = useI18n();
  const [evt, setEvt] = useState<BIPEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  if (!evt) return null;
  return (
    <button
      onClick={() => evt.prompt()}
      className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
    >
      <Download className="h-3.5 w-3.5" />
      {t("pwa.install")}
    </button>
  );
}
