"use client";

import { useFamily } from "./family-context";
import { useI18n } from "@/lib/i18n";
import { ChevronDown, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function FamilySwitcher({ iconOnly = false }: { iconOnly?: boolean }) {
  const { families, family, setActiveFamilyId } = useFamily();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  if (!family) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={family.name}
        className={
          iconOnly
            ? "flex h-10 w-10 items-center justify-center rounded-2xl bg-muted text-lg shadow-puffy-sm transition hover:brightness-105"
            : "flex max-w-[150px] items-center gap-1 rounded-full bg-muted px-2 py-2 text-xs font-extrabold shadow-puffy-sm transition hover:brightness-105 sm:max-w-none sm:gap-2 sm:px-4 sm:text-sm"
        }
      >
        <span>{family.emoji || "🏠"}</span>
        {!iconOnly && (
          <>
            <span className="min-w-0 max-w-[80px] truncate sm:max-w-[120px]">{family.name}</span>
            <ChevronDown className="h-4 w-4" />
          </>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            className="card-3d absolute right-0 top-12 z-40 w-60 max-w-[calc(100vw-2rem)] p-2"
          >
            <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {t("family.switch")}
            </p>
            {families.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setActiveFamilyId(f.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm font-bold transition hover:bg-muted ${
                  f.id === family.id ? "bg-muted" : ""
                }`}
              >
                <span className="text-lg">{f.emoji || "🏠"}</span>
                <span className="truncate">{f.name}</span>
                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="h-3 w-3" />
                  {f.memberIds.length}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
