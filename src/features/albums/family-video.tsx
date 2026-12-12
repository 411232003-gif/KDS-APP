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
        {/* Bingkai 3D-anatomi statis: dua garis offset + crosshair + bracket */}
        <div className="pointer-events-none absolute -inset-3 rounded-[2.2rem] border-2 border-fam-purple/70" />
        <div className="pointer-events-none absolute -inset-6 rounded-[2.6rem] border-[1.5px] border-fam-pink/50" />
        {/* Garis crosshair anatomi (sejajar ring luar) */}
        <div className="pointer-events-none absolute -left-6 right-[-1.5rem] top-1/2 h-px bg-gradient-to-r from-transparent via-fam-purple/60 to-transparent" />
        <div className="pointer-events-none absolute -top-6 bottom-[-1.5rem] left-1/2 w-px bg-gradient-to-b from-transparent via-fam-purple/60 to-transparent" />
        {/* Node sendi di ujung crosshair */}
        <span className="absolute -left-5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-fam-pink" />
        <span className="absolute -right-5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-fam-pink" />
        <span className="absolute -top-5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-fam-purple" />
        <span className="absolute -bottom-5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-fam-purple" />
        {/* Bracket sudut tebal */}
        <span className="pointer-events-none absolute -left-4 -top-4 h-8 w-8 rounded-tl-xl border-l-4 border-t-4 border-fam-purple" />
        <span className="pointer-events-none absolute -right-4 -top-4 h-8 w-8 rounded-tr-xl border-r-4 border-t-4 border-fam-purple" />
        <span className="pointer-events-none absolute -bottom-4 -left-4 h-8 w-8 rounded-bl-xl border-b-4 border-l-4 border-fam-purple" />
        <span className="pointer-events-none absolute -bottom-4 -right-4 h-8 w-8 rounded-br-xl border-b-4 border-r-4 border-fam-purple" />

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
