"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { getSupabase } from "@/lib/supabase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { createAlbum } from "@/features/albums/album-service";
import { FamilyVideo } from "@/features/albums/family-video";
import { albumSchema, type AlbumInput } from "@/lib/validations";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { Plus, Images } from "lucide-react";
import type { Album } from "@/lib/types";

const ALBUM_PRESETS = ["Kenangan Keluarga", "Masa Kecil", "Liburan", "Ulang Tahun", "Momen Acak", "Sahabat Terbaik"];

function AlbumsInner() {
  const { firebaseUser } = useAuth();
  const { family } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();
  const params = useSearchParams();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const fb = getFirebase();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AlbumInput>({ resolver: zodResolver(albumSchema) });

  useEffect(() => {
    if (!fb || !family) return;
    const q = query(collection(fb.db, paths.albums(family.id)), orderBy("createdAt", "desc"));
    return onSnapshot(q, (s) => {
      setAlbums(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Album));
      setLoading(false);
    });
  }, [fb, family]);

  useEffect(() => {
    if (params.get("new") === "1") setModalOpen(true);
  }, [params]);

  const submit = async (d: AlbumInput) => {
    if (!family || !firebaseUser) return;
    try {
      await createAlbum(family.id, firebaseUser.uid, d.title, d.description ?? "");
      setModalOpen(false);
      reset();
      toast("📁 " + d.title, "success");
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("albums.title")}</h1>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" /> {t("albums.new")}
        </Button>
      </div>

      <FamilyVideo />

      {!getSupabase() && (
        <SetupBanner missing={["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]} />
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-[4/5]" />)}
        </div>
      ) : albums.length === 0 ? (
        <Card>
          <EmptyState
            emoji={<img src="/cats/cat-orange.png" alt="" className="h-12 w-12 object-contain" />}
            title={t("albums.empty")}
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" /> {t("albums.new")}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {albums.map((a, i) => (
            <Link key={a.id} href={`/albums/${a.id}`} className="group">
              <div
                className="card-3d overflow-hidden p-0 transition-transform group-hover:-translate-y-1"
                style={{ transform: `rotate(${i % 2 === 0 ? -0.6 : 0.6}deg)` }}
              >
                <div className="relative aspect-[4/3] bg-gradient-to-br from-fam-softpink to-fam-lavender dark:from-fam-muted dark:to-fam-muted">
                  {a.coverURL ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.coverURL} alt={a.title} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-full items-center justify-center"><img src="/cats/cat-orange.png" alt="" className="h-14 w-14 object-contain opacity-70" /></div>
                  )}
                  <span className="absolute bottom-2 right-2 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-extrabold text-fam-ink shadow dark:bg-muted dark:text-card-foreground">
                    {t("albums.photoCount", { count: a.photoCount })}
                  </span>
                </div>
                <div className="p-3.5">
                  <p className="truncate text-sm font-extrabold">{a.title}</p>
                  {a.description && <p className="truncate text-xs text-muted-foreground">{a.description}</p>}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={t("albums.new")}>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {ALBUM_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setValue("title", p)}
                className="rounded-full bg-muted px-3 py-1.5 text-xs font-bold hover:bg-fam-softpink dark:hover:bg-fam-pink/20"
              >
                {p}
              </button>
            ))}
          </div>
          <Field label={t("albums.title")} error={errors.title?.message}>
            <Input {...register("title")} placeholder="Kenangan Keluarga" />
          </Field>
          <Field label={`${t("photos.description")} (${t("common.optional")})`} error={errors.description?.message}>
            <Textarea {...register("description")} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            <Images className="h-4 w-4" /> {t("common.create")}
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export default function AlbumsPage() {
  return (
    <Suspense>
      <AlbumsInner />
    </Suspense>
  );
}
