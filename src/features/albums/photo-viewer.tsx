"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  collection, onSnapshot, orderBy, query, updateDoc, doc, arrayUnion, arrayRemove, getDocs,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { addPhotoComment, setAlbumCover, setPhotoVisibility } from "./album-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils/format";
import {
  ChevronLeft, ChevronRight, Eye, EyeOff, Heart, Image as ImageIcon, MessageCircle,
  Send, Trash2, X, FolderInput, Sparkles,
} from "lucide-react";
import type { Album, Photo, PhotoComment } from "@/lib/types";

const REACTIONS = ["❤️", "😂", "😍", "😮", "👏", "🥹"];

export function PhotoViewer({
  photo,
  photos,
  onNavigate,
  onClose,
  onDelete,
  onMove,
  onFavorite,
}: {
  photo: Photo | null;
  photos: Photo[];
  onNavigate: (p: Photo) => void;
  onClose: () => void;
  onDelete: (p: Photo) => Promise<void>;
  onMove: (p: Photo, albumId: string) => Promise<void>;
  onFavorite: (p: Photo) => Promise<void>;
}) {
  const { firebaseUser, profile } = useAuth();
  const { family } = useFamily();
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const [comments, setComments] = useState<PhotoComment[]>([]);
  const [text, setText] = useState("");
  const [albums, setAlbums] = useState<Album[]>([]);
  const [moveOpen, setMoveOpen] = useState(false);
  const fb = getFirebase();

  const current = photo ? photos.find((p) => p.id === photo.id) ?? photo : null;
  const idx = current ? photos.findIndex((p) => p.id === current.id) : -1;

  useEffect(() => {
    if (!fb || !family || !current) return;
    const q = query(
      collection(fb.db, paths.photoComments(family.id, current.id)),
      orderBy("createdAt", "asc")
    );
    return onSnapshot(q, (s) =>
      setComments(s.docs.map((d) => ({ id: d.id, ...d.data() }) as PhotoComment))
    );
  }, [fb, family, current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!fb || !family || !moveOpen) return;
    getDocs(collection(fb.db, paths.albums(family.id))).then((s) =>
      setAlbums(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Album))
    );
  }, [fb, family, moveOpen]);

  const react = async (emoji: string) => {
    if (!fb || !family || !current || !firebaseUser) return;
    const users = current.reactions?.[emoji] ?? [];
    const field = `reactions.${emoji}`;
    await updateDoc(doc(fb.db, paths.photo(family.id, current.id)), {
      [field]: users.includes(firebaseUser.uid) ? arrayRemove(firebaseUser.uid) : arrayUnion(firebaseUser.uid),
    });
  };

  const comment = async () => {
    if (!family || !current || !firebaseUser || !text.trim()) return;
    await addPhotoComment(family.id, current.id, firebaseUser.uid, profile?.displayName ?? "", text.trim());
    setText("");
  };

  const genCaption = async () => {
    if (!current) return;
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "caption", context: current.description || current.uploaderName }),
      });
      if (!res.ok) throw new Error("AI");
      const data = await res.json();
      setText(data.text);
    } catch {
      toast(t("ai.setup"), "error");
    }
  };

  const nav = (dir: 1 | -1) => {
    if (idx < 0) return;
    const next = photos[(idx + dir + photos.length) % photos.length];
    if (next) onNavigate(next);
  };

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-md md:flex-row"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* image side */}
          <div className="relative flex min-h-[50dvh] flex-1 items-center justify-center p-4">
            <button onClick={onClose} className="absolute left-4 top-4 z-10 rounded-full bg-white/15 p-2.5 text-white">
              <X className="h-5 w-5" />
            </button>
            {photos.length > 1 && (
              <>
                <button onClick={() => nav(-1)} className="absolute left-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white">
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button onClick={() => nav(1)} className="absolute right-4 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/15 p-2.5 text-white">
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
            <motion.img
              key={current.id}
              src={current.url}
              alt={current.description || "photo"}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="max-h-[85dvh] max-w-full rounded-3xl object-contain shadow-2xl"
            />
          </div>

          {/* info side */}
          <div className="flex w-full flex-col gap-3 overflow-y-auto bg-card p-5 scrollbar-cute md:w-96 md:rounded-l-4xl">
            <div>
              <p className="text-sm font-extrabold">
                {current.uploaderName}
                {current.visibility === "hidden" && (
                  <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[10px] font-extrabold text-muted-foreground">
                    <EyeOff className="mr-0.5 inline h-3 w-3" />{t("photos.hidden")}
                  </span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                {current.createdAt ? formatDateTime(current.createdAt.toDate(), locale === "id" ? "id-ID" : "en-US") : ""}
                {current.location ? ` · 📍 ${current.location}` : ""}
              </p>
              {current.description && <p className="mt-2 text-sm">{current.description}</p>}
            </div>

            {/* reactions */}
            <div className="flex flex-wrap gap-1.5">
              {REACTIONS.map((e) => {
                const n = current.reactions?.[e]?.length ?? 0;
                const mine = firebaseUser && current.reactions?.[e]?.includes(firebaseUser.uid);
                return (
                  <button
                    key={e}
                    onClick={react.bind(null, e)}
                    className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm transition ${
                      mine ? "bg-fam-softpink shadow-puffy-sm dark:bg-fam-pink/25" : "bg-muted"
                    }`}
                  >
                    {e} {n > 0 && <span className="text-xs font-bold">{n}</span>}
                  </button>
                );
              })}
            </div>

            {/* actions */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={firebaseUser && current.favoriteBy.includes(firebaseUser.uid) ? "puffy" : "soft"}
                size="sm"
                onClick={() => onFavorite(current)}
              >
                <Heart className="h-3.5 w-3.5" /> {t("photos.favorite")}
              </Button>
              <Button variant="soft" size="sm" onClick={() => setMoveOpen((o) => !o)}>
                <FolderInput className="h-3.5 w-3.5" /> {t("photos.move")}
              </Button>
              <Button
                variant="soft"
                size="sm"
                onClick={async () => {
                  if (family) {
                    await setAlbumCover(family.id, current.albumId, current.thumbUrl ?? current.url);
                    toast("🖼️", "success");
                  }
                }}
              >
                <ImageIcon className="h-3.5 w-3.5" /> Cover
              </Button>
              {current.uploaderId === firebaseUser?.uid && (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={async () => {
                    if (!family) return;
                    const next = current.visibility === "hidden" ? "public" : "hidden";
                    await setPhotoVisibility(family.id, current.id, next);
                    toast(next === "hidden" ? "🙈" : "👀", "success");
                  }}
                >
                  {current.visibility === "hidden" ? (
                    <><Eye className="h-3.5 w-3.5" /> {t("photos.makePublic")}</>
                  ) : (
                    <><EyeOff className="h-3.5 w-3.5" /> {t("photos.hide")}</>
                  )}
                </Button>
              )}
              {(current.uploaderId === firebaseUser?.uid) && (
                <Button variant="danger" size="sm" onClick={() => onDelete(current)}>
                  <Trash2 className="h-3.5 w-3.5" /> {t("common.delete")}
                </Button>
              )}
            </div>

            {moveOpen && (
              <div className="space-y-1 rounded-2xl bg-muted p-2">
                {albums
                  .filter((a) => a.id !== current.albumId)
                  .map((a) => (
                    <button
                      key={a.id}
                      onClick={async () => {
                        await onMove(current, a.id);
                        setMoveOpen(false);
                        toast("📁 → " + a.title, "success");
                      }}
                      className="block w-full rounded-xl px-3 py-2 text-left text-sm font-bold hover:bg-card"
                    >
                      {a.title}
                    </button>
                  ))}
              </div>
            )}

            {/* comments */}
            <div className="mt-1 flex-1">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-extrabold">
                <MessageCircle className="h-4 w-4" /> {t("photos.comment")} ({comments.length})
              </p>
              <div className="space-y-2">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-muted px-3 py-2 text-sm">
                    <span className="font-extrabold">{c.authorName}</span>{" "}
                    <span>{c.text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={genCaption} title={t("ai.caption")} className="rounded-full bg-fam-lavender/60 p-2.5 dark:bg-fam-muted">
                <Sparkles className="h-4 w-4 text-fam-purple" />
              </button>
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && comment()}
                placeholder={t("photos.comment") + "…"}
              />
              <Button size="icon" onClick={comment} disabled={!text.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
