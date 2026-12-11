"use client";

import { useI18n } from "@/lib/i18n";
import type { UploadProgress } from "./album-service";
import { Check, Loader2 } from "lucide-react";

/** Glass upload card with floating folder, status spinner and gradient progress bar. */
export function UploadCard({ uploads }: { uploads: UploadProgress[] }) {
  const { t } = useI18n();
  const total = uploads.length;
  const done = uploads.filter((u) => u.progress >= 100 || u.error).length;
  const pct = Math.round(uploads.reduce((a, u) => a + u.progress, 0) / Math.max(total, 1));
  const errors = uploads.filter((u) => u.error);
  const finished = done === total;
  const current = uploads.find((u) => !u.error && u.progress < 100)?.file;

  return (
    <div className="card-3d relative overflow-hidden p-5">
      {/* soft pink glow corners */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(at 0% 100%, rgba(182,154,232,.22), transparent 60%)," +
            "radial-gradient(at 100% 0%, rgba(246,169,199,.25), transparent 55%)," +
            "radial-gradient(at 45% 100%, rgba(255,198,168,.14), transparent 60%)",
        }}
      />

      <div className="relative flex items-center gap-5">
        {/* Floating folder */}
        <div className="fm-float relative h-20 w-24 shrink-0">
          <svg viewBox="0 0 50 40" className="absolute left-0 top-0 h-auto w-full text-fam-purple/40" style={{ filter: "drop-shadow(0 10px 25px rgba(182,154,232,.35))" }}>
            <path
              d="M0 4C0 1.79086 1.79086 0 4 0H16.524C17.721 0 18.8415.54051 19.574 1.4673L22.426 5.0654C23.1585 5.99219 24.279 6.5327 25.476 6.5327H46C48.2091 6.5327 50 8.32356 50 10.5327V36C50 38.2091 48.2091 40 46 40H4C1.79086 40 0 38.2091 0 36V4Z"
              fill="currentColor"
              stroke="var(--purple)"
              strokeWidth=".75"
            />
          </svg>
          <svg viewBox="0 0 50 34" className="absolute bottom-0 left-0 z-10 h-auto w-full text-fam-pink/50" style={{ filter: "drop-shadow(0 12px 20px rgba(246,169,199,.35))" }}>
            <path
              d="M0 4C0 1.79086 1.79086 0 4 0H46C48.2091 0 50 1.79086 50 4V30C50 32.2091 48.2091 34 46 34H4C1.79086 34 0 32.2091 0 30V4Z"
              fill="currentColor"
              stroke="var(--pink)"
              strokeWidth=".75"
            />
          </svg>
          <span className="glass absolute -left-3 top-[46%] z-20 flex h-9 w-16 items-center justify-center rounded-xl border border-fam-pink/80 text-[11px] font-extrabold tracking-widest text-fam-ink shadow-puffy-sm dark:text-white">
            FILES
          </span>
        </div>

        {/* Title + status */}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold">
            {current ?? uploads[0]?.file ?? "photos"}
          </h2>
          <p className="mt-0.5 text-sm font-bold text-muted-foreground">
            {t("upload.fileCount", { done, total })}
          </p>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-bold text-muted-foreground">
            {finished ? (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-fam-pink to-fam-purple text-white shadow-puffy-sm">
                <Check className="h-3.5 w-3.5" />
              </span>
            ) : (
              <Loader2 className="h-5 w-5 animate-spin text-fam-purple" />
            )}
            <span>{finished ? t("upload.complete") : t("upload.uploading")}</span>
          </div>
        </div>

        {/* Percent */}
        <span className="bg-gradient-to-b from-foreground to-fam-purple bg-clip-text text-2xl font-black text-transparent">
          {pct}%
        </span>
      </div>

      {/* Progress track */}
      <div className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-gradient-to-r from-fam-purple to-fam-pink transition-all duration-300"
          style={{ width: `${pct}%`, boxShadow: "inset 0 -2px 12px rgba(255,255,255,.45)" }}
        />
      </div>

      {errors.length > 0 && (
        <ul className="relative mt-2 space-y-0.5 text-xs font-bold text-red-500">
          {errors.map((e, i) => (
            <li key={i} className="truncate">
              {e.file}: {e.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
