"use client";

import { useRef, useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useDoc, useRecentPhotos } from "@/lib/hooks/data";
import { usePresence } from "@/lib/hooks/use-presence";
import { uploadAvatar } from "./upload-avatar";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils/format";
import { MOODS, type Mood, type UserProfile } from "@/lib/types";
import { CalendarHeart, Camera, Heart, Pencil } from "lucide-react";
import Link from "next/link";

export function ProfileView({ uid }: { uid: string }) {
  const fb = getFirebase();
  const { firebaseUser, profile: myProfile } = useAuth();
  const { family } = useFamily();
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const isMe = uid === firebaseUser?.uid;
  const { data: user, loading } = useDoc<UserProfile>(paths.user(uid));
  const { photos } = useRecentPhotos(family?.id ?? null, 60);
  const presence = usePresence([uid]);
  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [birthday, setBirthday] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const display = isMe && myProfile ? { ...myProfile, ...(user ?? {}) } : user;
  const favorites = photos.filter((p) => p.favoriteBy.includes(uid));
  const myPhotos = photos.filter((p) => p.uploaderId === uid);
  const mood = MOODS.find((m) => m.id === display?.mood);

  const openEdit = () => {
    setName(display?.displayName ?? "");
    setUsername(display?.username ?? "");
    setBio(display?.bio ?? "");
    setBirthday(display?.birthday ?? "");
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!fb || !firebaseUser) return;
    await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), {
      displayName: name.trim(),
      username: username.trim().toLowerCase(),
      bio: bio.trim(),
      birthday: birthday || null,
    });
    setEditOpen(false);
    toast("✅", "success");
  };

  const setMood = async (m: Mood | null) => {
    if (!fb || !firebaseUser || !isMe) return;
    await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), { mood: m });
  };

  const onAvatarFile = async (f: File) => {
    if (!fb || !firebaseUser) return;
    try {
      const url = await uploadAvatar(firebaseUser.uid, f);
      await updateDoc(doc(fb.db, paths.user(firebaseUser.uid)), { photoURL: url });
      toast("📸", "success");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  if (loading || !display) {
    return <div className="p-10 text-center text-sm font-bold text-muted-foreground">{t("common.loading")}</div>;
  }

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden p-0">
        <div className="h-28 bg-gradient-to-r from-fam-pink via-fam-lavender to-fam-peach" />
        <div className="relative px-5 pb-5">
          <div className="-mt-10 flex items-end justify-between">
            <Avatar
              src={display.photoURL}
              name={display.displayName}
              size={88}
              online={presence[uid] ?? "offline"}
              mood={display.moodVisible || isMe ? mood?.emoji : null}
            />
            {isMe && (
              <div className="flex gap-2">
                <Button variant="soft" size="sm" onClick={() => fileRef.current?.click()} aria-label="Ganti foto">
                  <Camera className="h-4 w-4" />
                </Button>
                <Button variant="soft" size="sm" onClick={openEdit}>
                  <Pencil className="h-3.5 w-3.5" /> {t("profile.edit")}
                </Button>
              </div>
            )}
          </div>
          <h1 className="mt-3 text-2xl font-black">{display.displayName}</h1>
          <p className="text-sm font-bold text-fam-purple">@{display.username || uid.slice(0, 8)}</p>
          {display.bio && <p className="mt-2 text-sm">{display.bio}</p>}
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarHeart className="h-3.5 w-3.5" />
            {t("profile.joined")} {display.createdAt ? formatDate(display.createdAt.toDate(), locale === "id" ? "id-ID" : "en-US") : "…"}
          </p>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onAvatarFile(e.target.files[0])} />
        </div>
      </Card>

      {isMe && (
        <Card>
          <CardTitle className="mb-3">{t("profile.mood")}</CardTitle>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMood(display.mood === m.id ? null : m.id)}
                className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold transition ${
                  display.mood === m.id ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted"
                }`}
              >
                <span>{m.emoji}</span>
                <span>{locale === "id" ? m.labelId : m.labelEn}</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          [t("profile.photos"), myPhotos.length, "/cats/cat-eye.png"],
          [t("profile.favorites"), favorites.length, "/cats/cat-heart.png"],
          ["Mood", mood?.emoji ?? "—", "/cats/cat-bow.png"],
        ].map(([label, val, icon]) => (
          <Card key={label as string} className="p-4 text-center">
            <img src={icon as string} alt="" className="mx-auto h-9 w-9 object-contain" />
            <p className="mt-1 text-xl font-black">{val as number}</p>
            <p className="text-[11px] font-bold text-muted-foreground">{label as string}</p>
          </Card>
        ))}
      </div>

      <Card>
        <CardTitle className="mb-3 flex items-center gap-2">
          <Heart className="h-4 w-4 text-fam-pink" /> {t("profile.favorites")}
        </CardTitle>
        {favorites.length === 0 ? (
          <EmptyState emoji={<img src="/cats/cat-gray.png" alt="" className="h-12 w-12 object-contain" />} title="—" />
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {favorites.slice(0, 9).map((p) => (
              <Link key={p.id} href={`/albums/${p.albumId}?photo=${p.id}`} className="aspect-square overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumbUrl ?? p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title={t("profile.edit")}>
        <div className="space-y-4">
          <Field label={t("auth.displayName")}>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Username">
            <Input value={username} onChange={(e) => setUsername(e.target.value)} />
          </Field>
          <Field label={t("profile.bio")}>
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} />
          </Field>
          <Field label={`${t("home.birthdays")} (${t("common.optional")})`}>
            <Input type="date" value={birthday ? `2000-${birthday}` : ""} onChange={(e) => setBirthday(e.target.value?.slice(5) ?? "")} />
          </Field>
          <Button size="lg" className="w-full" onClick={saveEdit}>{t("common.save")}</Button>
        </div>
      </Modal>
    </div>
  );
}
