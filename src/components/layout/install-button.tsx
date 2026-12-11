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
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const iosStandalone = (navigator as { standalone?: boolean }).standalone === true;
    if (mq.matches || iosStandalone) {
      setInstalled(true);
      return;
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as BIPEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || !evt) return null;
  return (
    <button
      onClick={() => evt.prompt()}
      aria-label={t("pwa.install")}
      title={t("pwa.install")}
      className="flex h-10 w-10 items-center justify-center rounded-2xl bg-muted text-muted-foreground shadow-puffy-sm transition hover:text-foreground"
    >
      <Download className="h-4 w-4" />
    </button>
  );
}
