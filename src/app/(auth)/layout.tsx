"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="bubble-stage">
      {/* Bola 3D melayang — referensi login bubble, versi pink */}
      <span className="bubble-ball bubble-ball-1" />
      <span className="bubble-ball bubble-ball-2" />
      <span className="bubble-ball bubble-ball-3" />
      <span className="bubble-ball bubble-ball-4" />
      <span className="bubble-ball bubble-ball-5" />
      <span className="bubble-ball bubble-ball-6" />
      <span className="bubble-ball bubble-ball-7" />

      <Link href="/" className="relative z-10 flex flex-col items-center gap-2">
        <img
          src="/icons/icon-192.png"
          alt="Dursel Official"
          className="h-16 w-16 animate-float rounded-[1.5rem] shadow-puffy md:h-20 md:w-20 md:rounded-[1.75rem]"
        />
        <span className="text-2xl font-black text-white drop-shadow-md">Dursel Official</span>
        <span className="text-center text-xs font-bold text-white/70">{t("app.tagline")}</span>
      </Link>

      <div className="relative z-10 flex w-full justify-center">{children}</div>
    </div>
  );
}
