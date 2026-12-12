"use client";

import { useState } from "react";
import { Heart, Play } from "lucide-react";

/**
 * Video kenang-kenangan permanen di halaman album.
 * Sebelum diputar tampil thumbnail "My Family" di dalam bingkai
 * gaya 3D-anatomi (ring orbit + bracket sudut); klik → video
 * diputar dengan suara.
 */
export function FamilyVideo() {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="relative mx-auto max-w-md">
        {/* Ring orbit konsentris */}
        <div className="pointer-events-none absolute -inset-3 animate-[spin_14s_linear_infinite] rounded-[2.2rem] border-2 border-dashed border-fam-purple/40" />
        <div className="pointer-events-none absolute -inset-6 animate-[spin_24s_linear_infinite_reverse] rounded-[2.6rem] border border-fam-pink/30" />
        {/* Node orbit */}
        <span className="absolute -top-3 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-fam-pink shadow-[0_0_12px_rgba(232,121,199,0.85)]" />
        {/* Bracket sudut */}
        <span className="pointer-events-none absolute -left-4 -top-4 h-7 w-7 rounded-tl-xl border-l-[3px] border-t-[3px] border-fam-purple" />
        <span className="pointer-events-none absolute -right-4 -top-4 h-7 w-7 rounded-tr-xl border-r-[3px] border-t-[3px] border-fam-purple" />
        <span className="pointer-events-none absolute -bottom-4 -left-4 h-7 w-7 rounded-bl-xl border-b-[3px] border-l-[3px] border-fam-purple" />
        <span className="pointer-events-none absolute -bottom-4 -right-4 h-7 w-7 rounded-br-xl border-b-[3px] border-r-[3px] border-fam-purple" />

        <div className="card-3d overflow-hidden p-0 shadow-glow">
          {playing ? (
            <video
              src="/videos/family.mp4"
              poster="/videos/family-poster.jpg"
              controls
              autoPlay
              playsInline
              className="aspect-video w-full bg-black object-contain"
            />
          ) : (
            <button
              onClick={() => setPlaying(true)}
              aria-label="Putar video My Family"
              className="group relative block w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/videos/family-poster.jpg"
                alt="My Family"
                className="aspect-video w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/25" />
              <p className="absolute left-1/2 top-5 -translate-x-1/2 text-lg font-black tracking-wide text-white drop-shadow-lg">
                My Family
              </p>
              <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-fam-purple shadow-puffy transition-transform group-hover:scale-110 group-active:scale-95">
                <Play className="ml-1 h-7 w-7" fill="currentColor" />
              </span>
              <p className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/45 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-white backdrop-blur">
                Ketuk untuk memutar
              </p>
            </button>
          )}
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-muted-foreground">
        <Heart className="h-3.5 w-3.5 text-fam-pink" fill="currentColor" />
        Hal-hal kecil
        <Heart className="h-3.5 w-3.5 text-fam-pink" fill="currentColor" />
      </p>
    </div>
  );
}
