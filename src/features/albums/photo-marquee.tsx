"use client";

import Link from "next/link";
import type { Photo } from "@/lib/types";
import { Heart } from "lucide-react";

const ROW_CONFIG = [
  { speed: "26s", dir: "normal" },
  { speed: "34s", dir: "reverse" },
  { speed: "30s", dir: "normal" },
] as const;

/** Bi-directional infinite scrolling rows of family photos (Infinite-Scroll-bars style). */
export function PhotoMarquee({ photos }: { photos: Photo[] }) {
  if (photos.length === 0) return null;

  // Repeat photos until each of 3 rows has enough items for a seamless loop.
  const pool: Photo[] = [];
  while (pool.length < Math.max(photos.length, 9)) pool.push(...photos);
  const rows: Photo[][] = [[], [], []];
  pool.forEach((p, i) => rows[i % 3].push(p));

  return (
    <div className="fm-marquee" aria-hidden={false}>
      {rows.map((row, r) => (
        <div
          key={r}
          className="fm-marquee-row"
          style={{ "--speed": ROW_CONFIG[r].speed, "--dir": ROW_CONFIG[r].dir } as React.CSSProperties}
        >
          <div className="fm-marquee-inner">
            {[...row, ...row].map((p, i) => (
              <Link
                key={`${p.id}-${i}`}
                href={`/albums/${p.albumId}?photo=${p.id}`}
                tabIndex={-1}
                className="group relative mr-3 block h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border shadow-puffy-sm transition hover:scale-[1.04] md:h-28 md:w-28"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.thumbUrl ?? p.url}
                  alt={p.description || "photo"}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                {p.favoriteBy.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-white/85 p-1 shadow">
                    <Heart className="h-3 w-3 fill-fam-pink text-fam-pink" />
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      ))}
      <div className="fm-fade" />
    </div>
  );
}
