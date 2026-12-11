"use client";

import Link from "next/link";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useConversations, useEvents, useRecentPhotos } from "@/lib/hooks/data";
import { usePresence } from "@/lib/hooks/use-presence";
import { Card, CardTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { daysUntilBirthday, formatDate, timeAgo } from "@/lib/utils/format";
import { MOODS } from "@/lib/types";
import { AudioLines, CalendarDays, Images, MessageCircleHeart, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { getFirebase } from "@/lib/firebase/client";
import { collection, getDocs, query, where, documentId } from "firebase/firestore";

export default function HomePage() {
  const { profile, firebaseUser } = useAuth();
  const { family, members } = useFamily();
  const { t, locale } = useI18n();
  const loc = locale === "id" ? "id-ID" : "en-US";
  const { photos, loading: photosLoading } = useRecentPhotos(family?.id ?? null);
  const { conversations } = useConversations(family?.id ?? null, firebaseUser?.uid ?? null);
  const { events } = useEvents(family?.id ?? null);
  const presence = usePresence(members.map((m) => m.uid));
  const [birthdays, setBirthdays] = useState<{ name: string; days: number }[]>([]);

  useEffect(() => {
    const fb = getFirebase();
    if (!fb || members.length === 0) return;
    const ids = members.map((m) => m.uid);
    const chunks: string[][] = [];
    for (let i = 0; i < ids.length; i += 10) chunks.push(ids.slice(i, i + 10));
    Promise.all(
      chunks.map((c) =>
        getDocs(query(collection(fb.db, "users"), where(documentId(), "in", c)))
      )
    ).then((snaps) => {
      const out: { name: string; days: number }[] = [];
      snaps.forEach((s) =>
        s.forEach((d) => {
          const b = d.data().birthday as string | null;
          if (b) {
            const [m, day] = b.split("-").map(Number);
            out.push({ name: d.data().displayName, days: daysUntilBirthday(m, day) });
          }
        })
      );
      out.sort((a, b) => a.days - b.days);
      setBirthdays(out.slice(0, 4));
    });
  }, [members]);

  const hour = new Date().getHours();
  const greet = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 19 ? "Selamat sore" : "Selamat malam";

  return (
    <div className="space-y-6">
      {/* Welcome hero */}
      <section className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-fam-pink via-fam-lavender to-fam-peach p-6 text-white shadow-puffy md:p-8">
        <div className="blob -right-8 -top-8 h-36 w-36 bg-white/25" />
        <div className="blob -bottom-10 left-1/3 h-28 w-28 bg-white/20" />
        <p className="text-sm font-bold opacity-90">{greet},</p>
        <h1 className="mt-1 text-3xl font-black drop-shadow-sm">
          {t("home.welcome", { name: profile?.displayName ?? "…" })}
        </h1>
        <p className="mt-1 text-sm font-semibold opacity-90">{t("home.subtitle")}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/albums" className="flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-xs font-extrabold text-fam-ink shadow-puffy-sm transition hover:bg-white">
            <Upload className="h-3.5 w-3.5" /> {t("home.quickUpload")}
          </Link>
          <Link href="/albums?new=1" className="flex items-center gap-1.5 rounded-full bg-white/25 px-4 py-2 text-xs font-extrabold backdrop-blur transition hover:bg-white/35">
            <Images className="h-3.5 w-3.5" /> {t("home.newAlbum")}
          </Link>
          <Link href="/voice?new=1" className="flex items-center gap-1.5 rounded-full bg-white/25 px-4 py-2 text-xs font-extrabold backdrop-blur transition hover:bg-white/35">
            <AudioLines className="h-3.5 w-3.5" /> {t("home.startVoice")}
          </Link>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Online members */}
          <Card>
            <CardTitle className="mb-3 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              {t("home.online")}
            </CardTitle>
            <div className="flex flex-wrap gap-3">
              {members.map((m) => {
                const mood = MOODS.find((x) => x.id === (m as { mood?: string }).mood);
                return (
                  <Link key={m.uid} href={`/profile/${m.uid}`} className="flex flex-col items-center gap-1">
                    <Avatar
                      src={m.photoURL}
                      name={m.displayName}
                      size={52}
                      online={presence[m.uid] ?? false}
                      mood={mood?.emoji ?? null}
                    />
                    <span className="max-w-[64px] truncate text-[11px] font-bold text-muted-foreground">
                      {m.uid === firebaseUser?.uid ? t("common.you") : m.displayName.split(" ")[0]}
                    </span>
                  </Link>
                );
              })}
              {members.length === 0 && <Skeleton className="h-16 w-full" />}
            </div>
          </Card>

          {/* Recent photos */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <CardTitle>{t("home.recentPhotos")}</CardTitle>
              <Link href="/albums" className="text-xs font-extrabold text-fam-purple hover:underline">
                {t("common.all")} →
              </Link>
            </div>
            {photosLoading ? (
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-square" />)}
              </div>
            ) : photos.length === 0 ? (
              <EmptyState emoji="📸" title={t("home.empty.photos")} />
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photos.slice(0, 9).map((p) => (
                  <Link
                    key={p.id}
                    href={`/albums/${p.albumId}?photo=${p.id}`}
                    className="group relative aspect-square overflow-hidden rounded-2xl"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={p.thumbUrl ?? p.url}
                      alt={p.description || "photo"}
                      loading="lazy"
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Latest messages */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <CardTitle>{t("home.latestMessages")}</CardTitle>
              <Link href="/chat" className="text-xs font-extrabold text-fam-purple hover:underline">
                {t("common.all")} →
              </Link>
            </div>
            {conversations.length === 0 ? (
              <EmptyState emoji="💌" title={t("home.empty.messages")} />
            ) : (
              <div className="space-y-2">
                {conversations.slice(0, 4).map((c) => (
                  <Link
                    key={c.id}
                    href={c.type === "group" ? `/groups/${c.id}` : `/chat/${c.id}`}
                    className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-muted"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-fam-softpink text-lg dark:bg-fam-muted">
                      {c.type === "group" ? "👨‍👩‍👧" : "💬"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold">{c.name ?? "Chat"}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.lastMessage ? `${c.lastMessage.senderName}: ${c.lastMessage.text}` : "…"}
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground">
                      {c.lastMessageAt ? timeAgo(c.lastMessageAt.toDate(), loc) : ""}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          <Card>
            <CardTitle className="mb-3 flex items-center gap-2">
              🎂 {t("home.birthdays")}
            </CardTitle>
            {birthdays.length === 0 ? (
              <p className="text-sm text-muted-foreground">—</p>
            ) : (
              <div className="space-y-2">
                {birthdays.map((b) => (
                  <div key={b.name} className="flex items-center justify-between rounded-2xl bg-muted px-3 py-2">
                    <span className="text-sm font-bold">{b.name}</span>
                    <span className="text-xs font-extrabold text-fam-purple">
                      {b.days === 0 ? "🎉 Hari ini!" : t("calendar.countdown", { days: b.days })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" /> {t("home.events")}
              </CardTitle>
              <Link href="/calendar" className="text-xs font-extrabold text-fam-purple">+</Link>
            </div>
            {events.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("calendar.empty")}</p>
            ) : (
              <div className="space-y-2">
                {events.slice(0, 4).map((e) => (
                  <Link
                    key={e.id}
                    href="/calendar"
                    className="block rounded-2xl bg-gradient-to-r from-fam-softpink to-fam-lavender/60 p-3 dark:from-fam-muted dark:to-fam-muted"
                  >
                    <p className="text-sm font-extrabold">{e.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.date ? formatDate(e.date.toDate(), loc) : ""}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden bg-gradient-to-br from-fam-softpink to-fam-lavender p-5 dark:from-fam-muted dark:to-fam-muted">
            <p className="text-sm font-extrabold">💡 {t("activities.title")}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("app.tagline")}</p>
            <Link href="/activities" className="btn-puffy mt-3 px-5 py-2 text-xs">
              <MessageCircleHeart className="h-3.5 w-3.5" /> {t("nav.games")}
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
