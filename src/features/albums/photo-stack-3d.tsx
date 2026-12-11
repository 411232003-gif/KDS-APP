"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";

function cardStyle(delta: number): React.CSSProperties {
  if (delta < 0) {
    // already browsed → flicked down & fading out
    return {
      transform: "translate(-50%,-46%) translateY(110%) rotateX(-18deg)",
      opacity: 0,
      zIndex: 0,
      pointerEvents: "none",
    };
  }
  return {
    transform: `translate(-50%,-46%) translateZ(${-delta * 150}px) translateY(${delta * 4}%) rotateX(${delta === 0 ? 0 : 2}deg)`,
    opacity: delta > 4 ? 0 : 1 - delta * 0.16,
    filter: `brightness(${1 - delta * 0.1}) blur(${delta * 0.7}px)`,
    zIndex: 100 - delta,
    pointerEvents: delta === 0 ? "auto" : "none",
  };
}

/** Scroll/swipe driven 3D card carousel for browsing an album's photos. */
export function PhotoStack3D({
  photos,
  onOpen,
}: {
  photos: Photo[];
  onOpen: (p: Photo) => void;
}) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const wheelAcc = useRef(0);
  const touchY = useRef<number | null>(null);
  const n = photos.length;
  const idx = Math.min(index, n - 1);

  const go = useCallback(
    (d: number) => setIndex((i) => Math.min(Math.max(i + d, 0), n - 1)),
    [n]
  );

  // wheel → advance cards while it can; page scroll keeps working at the ends
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const d = e.deltaY > 0 ? 1 : -1;
      const canAdvance = (d > 0 && idx < n - 1) || (d < 0 && idx > 0);
      if (!canAdvance) return;
      e.preventDefault();
      wheelAcc.current += e.deltaY;
      if (Math.abs(wheelAcc.current) > 40) {
        go(d);
        wheelAcc.current = 0;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [idx, n, go]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchY.current = e.touches[0].clientY;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchY.current == null) return;
    const dy = touchY.current - e.touches[0].clientY;
    if (Math.abs(dy) > 44) {
      go(dy > 0 ? 1 : -1);
      touchY.current = e.touches[0].clientY;
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };

  if (n === 0) return null;

  return (
    <div>
      <div
        ref={rootRef}
        className="fm-stack"
        tabIndex={0}
        role="region"
        aria-label="photo carousel"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onKeyDown={onKeyDown}
      >
        {photos.map((p, i) => {
          const delta = i - idx;
          if (delta < -1 || delta > 6) return null;
          return (
            <button
              key={p.id}
              className="fm-card3d"
              style={cardStyle(delta)}
              onClick={() => delta === 0 && onOpen(p)}
              tabIndex={-1}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.thumbUrl ?? p.url}
                alt={p.description || "photo"}
                className="h-full w-full object-cover"
                draggable={false}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(ellipse at 50% 0%, rgba(0,0,0,0) 55%, rgba(48,38,53,.55) 130%)",
                }}
              />
              {p.favoriteBy.length > 0 && (
                <span className="absolute right-3 top-3 rounded-full bg-white/85 p-1.5 shadow">
                  <Heart className="h-4 w-4 fill-fam-pink text-fam-pink" />
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 p-4 text-left">
                <p className="truncate text-sm font-extrabold text-white drop-shadow">
                  {p.description || p.uploaderName}
                </p>
                <p className="text-[11px] font-bold text-white/75">{p.uploaderName}</p>
              </div>
            </button>
          );
        })}

        {/* prev / next controls */}
        {idx > 0 && (
          <button
            onClick={() => go(-1)}
            className="glass absolute left-3 top-1/2 z-[110] -translate-y-1/2 rounded-full p-2.5 shadow-puffy-sm transition hover:scale-105"
            aria-label="previous"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {idx < n - 1 && (
          <button
            onClick={() => go(1)}
            className="glass absolute right-3 top-1/2 z-[110] -translate-y-1/2 rounded-full p-2.5 shadow-puffy-sm transition hover:scale-105"
            aria-label="next"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between px-1 text-xs font-bold text-muted-foreground">
        <span>{t("photos.scrollHint")}</span>
        <span>
          {idx + 1} / {n}
        </span>
      </div>
    </div>
  );
}
