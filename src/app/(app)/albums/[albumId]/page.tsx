"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { doc, onSnapshot } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useAlbumPhotos } from "@/lib/hooks/data";
import {
  deleteAlbum, deletePhoto, movePhoto, renameAlbum, toggleFavorite,
  uploadPhoto, type UploadProgress,
} from "@/features/albums/album-service";
import { PhotoViewer } from "@/features/albums/photo-viewer";
import { UploadCard } from "@/features/albums/upload-card";
import { PhotoStack3D } from "@/features/albums/photo-stack-3d";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { validateImageFile } from "@/lib/utils/image";
import { ArrowLeft, EyeOff, Heart, ImagePlus, Layers, LayoutGrid, MoreVertical, Pencil, Trash2, Wand2 } from "lucide-react";
import Link from "next/link";
import type { Album, Photo } from "@/lib/types";

export default function AlbumDetailPage() {
  const { albumId } = useParams<{ albumId: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const { firebaseUser, profile } = useAuth();
  const { family, myRole } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const fb = getFirebase();
  const [album, setAlbum] = useState<Album | null>(null);
  const { photos, loading } = useAlbumPhotos(family?.id ?? null, albumId);
  const [viewer, setViewer] = useState<Photo | null>(null);
  const [renameOpen, setRenameOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [view3d, setView3d] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!fb || !family || !albumId) return;
    return onSnapshot(doc(fb.db, paths.album(family.id, albumId)), (s) => {
      if (s.exists()) {
        const a = { id: s.id, ...s.data() } as Album;
        setAlbum(a);
        setTitle(a.title);
        setDesc(a.description);
      }
    });
  }, [fb, family, albumId]);

  // open viewer from ?photo= deep link
  useEffect(() => {
    const pid = search.get("photo");
    if (pid && photos.length) {
      const p = photos.find((x) => x.id === pid);
      if (p) setViewer(p);
    }
  }, [search, photos]);

  const onFiles = async (files: FileList | null) => {
    if (!files || !family || !firebaseUser || !album) return;
    const list = [...files];
    setUploads(list.map((f) => ({ file: f.name, progress: 0 })));
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const err = validateImageFile(f);
      if (err) {
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, error: err } : x)));
        continue;
      }
      try {
        await uploadPhoto(family.id, album.id, firebaseUser.uid, profile?.displayName ?? "", f, {}, (pct) =>
          setUploads((u) => u.map((x, j) => (j === i ? { ...x, progress: pct } : x)))
        );
      } catch (e) {
        setUploads((u) => u.map((x, j) => (j === i ? { ...x, error: (e as Error).message } : x)));
      }
    }
    setTimeout(() => setUploads([]), 1800);
  };

  const canManage = myRole === "owner" || myRole === "admin" || album?.createdBy === firebaseUser?.uid;
  // Foto "hidden" hanya terlihat oleh pengunggahnya.
  const visiblePhotos = photos.filter(
    (p) => p.visibility !== "hidden" || p.uploaderId === firebaseUser?.uid
  );

  const doDelete = async () => {
    if (!family || !album) return;
    if (!(await confirm({ title: t("common.delete"), message: t("albums.confirmDelete"), danger: true }))) return;
    await deleteAlbum(family.id, album.id, photos);
    toast("🗑️", "info");
    router.replace("/albums");
  };

  return (
    <div className="space-y-5">
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
        <Link href="/albums" className="shrink-0 rounded-full bg-muted p-2.5 transition hover:brightness-95">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-[1_1_calc(100%-4rem)] sm:flex-1">
          <h1 className="truncate text-2xl font-black">{album?.title ?? "…"}</h1>
          {album?.description && <p className="truncate text-sm text-muted-foreground">{album.description}</p>}
        </div>
        <Button variant="soft" onClick={() => fileRef.current?.click()}>
          <ImagePlus className="h-4 w-4" /> {t("albums.upload")}
        </Button>
        <Link href={`/editor?album=${albumId}`} className="btn-soft px-4 py-2.5 text-sm">
          <Wand2 className="h-4 w-4" /> Editor
        </Link>
        {canManage && (
          <div className="relative">
            <button onClick={() => setMenuOpen((o) => !o)} className="rounded-full bg-muted p-2.5">
              <MoreVertical className="h-5 w-5" />
            </button>
            {menuOpen && (
              <div className="card-3d absolute right-0 top-12 z-30 w-44 p-2" onMouseLeave={() => setMenuOpen(false)}>
                <button
                  onClick={() => {
                    setRenameOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-muted"
                >
                  <Pencil className="h-4 w-4" /> {t("albums.rename")}
                </button>
                <button
                  onClick={doDelete}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" /> {t("albums.delete")}
                </button>
              </div>
            )}
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {uploads.length > 0 && <UploadCard uploads={uploads} />}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-square" />)}
        </div>
      ) : visiblePhotos.length === 0 ? (
        <Card>
          <EmptyState
            emoji={<img src="/cats/cat-gray.png" alt="" className="h-12 w-12 object-contain" />}
            title={t("photos.empty")}
            action={
              <Button onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-4 w-4" /> {t("albums.upload")}
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="flex justify-end gap-1">
            <button
              onClick={() => setView3d(true)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                view3d ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted text-muted-foreground"
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> {t("albums.view3d")}
            </button>
            <button
              onClick={() => setView3d(false)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
                !view3d ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted text-muted-foreground"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> {t("albums.viewGrid")}
            </button>
          </div>
          {view3d ? (
            <PhotoStack3D photos={visiblePhotos} onOpen={setViewer} />
          ) : (
        <div className="columns-2 gap-3 md:columns-3 lg:columns-4 [&>*]:mb-3">
          {visiblePhotos.map((p) => (
            <button
              key={p.id}
              onClick={() => setViewer(p)}
              className="group relative block w-full overflow-hidden rounded-3xl border border-border shadow-puffy-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.thumbUrl ?? p.url}
                alt={p.description || "photo"}
                loading="lazy"
                className="w-full object-cover transition group-hover:scale-[1.03]"
              />
              {p.favoriteBy.length > 0 && (
                <span className="absolute right-2 top-2 rounded-full bg-white/85 p-1.5 shadow">
                  <Heart className="h-3.5 w-3.5 fill-fam-pink text-fam-pink" />
                </span>
              )}
              {p.visibility === "hidden" && (
                <span className="absolute left-2 top-2 rounded-full bg-black/60 p-1.5 shadow">
                  <EyeOff className="h-3.5 w-3.5 text-white" />
                </span>
              )}
            </button>
          ))}
        </div>
          )}
        </>
      )}

      <PhotoViewer
        photo={viewer}
        photos={visiblePhotos}
        onNavigate={setViewer}
        onClose={() => setViewer(null)}
        onDelete={async (p) => {
          await deletePhoto(family!.id, p);
          setViewer(null);
        }}
        onMove={async (p, target) => movePhoto(family!.id, p, target)}
        onFavorite={(p) => toggleFavorite(family!.id, p, firebaseUser!.uid)}
      />

      <Modal open={renameOpen} onClose={() => setRenameOpen(false)} title={t("albums.rename")}>
        <div className="space-y-4">
          <Field label={t("albums.title")}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label={t("photos.description")}>
            <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <Button
            size="lg"
            className="w-full"
            onClick={async () => {
              if (family && album) await renameAlbum(family.id, album.id, title, desc);
              setRenameOpen(false);
            }}
          >
            {t("common.save")}
          </Button>
        </div>
      </Modal>

      {confirmDialog}
    </div>
  );
}
