"use client";

import {
  addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, increment,
  serverTimestamp, updateDoc, writeBatch,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { getSupabase, MEDIA_BUCKET, publicMediaUrl } from "@/lib/supabase/client";
import { paths } from "@/lib/services/paths";
import { processImage, validateImageFile, photoStoragePath, LIMITS } from "@/lib/utils/image";
import { randomId } from "@/lib/utils/id";
import type { Photo } from "@/lib/types";

export async function createAlbum(familyId: string, uid: string, title: string, description: string) {
  const fb = getFirebase();
  if (!fb) throw new Error("Firebase not configured");
  const ref = await addDoc(collection(fb.db, paths.albums(familyId)), {
    familyId,
    title,
    description,
    coverURL: null,
    createdBy: uid,
    photoCount: 0,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function renameAlbum(familyId: string, albumId: string, title: string, description: string) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.album(familyId, albumId)), { title, description });
}

export async function deleteAlbum(familyId: string, albumId: string, photos: Photo[]) {
  const fb = getFirebase();
  const sb = getSupabase();
  if (!fb) return;
  const batch = writeBatch(fb.db);
  for (const p of photos) batch.delete(doc(fb.db, paths.photo(familyId, p.id)));
  batch.delete(doc(fb.db, paths.album(familyId, albumId)));
  await batch.commit();
  if (sb) {
    const pathsToDelete = photos.flatMap((p) => [p.storagePath, p.thumbPath].filter(Boolean) as string[]);
    if (pathsToDelete.length) await sb.storage.from(MEDIA_BUCKET).remove(pathsToDelete).catch(() => {});
  }
}

export interface UploadProgress {
  file: string;
  progress: number; // 0-100
  error?: string;
}

/** Full upload pipeline: validate → compress → WebP → thumb → Supabase → Firestore. */
export async function uploadPhoto(
  familyId: string,
  albumId: string,
  uid: string,
  uploaderName: string,
  file: File,
  meta: { description?: string; location?: string; takenAt?: Date } = {},
  onProgress?: (pct: number) => void
): Promise<string> {
  const fb = getFirebase();
  const sb = getSupabase();
  if (!fb) throw new Error("Firebase not configured");
  if (!sb) throw new Error("Supabase not configured");
  const invalid = validateImageFile(file, LIMITS.photo);
  if (invalid) throw new Error(invalid);

  onProgress?.(10);
  const imageId = randomId();
  const basePath = photoStoragePath(familyId, uid, imageId);
  const thumbPath = basePath.replace(/\.webp$/, ".thumb.webp");
  const { full, thumb, width, height } = await processImage(file);
  onProgress?.(45);

  const { error: e1 } = await sb.storage
    .from(MEDIA_BUCKET)
    .upload(basePath, full, { contentType: "image/webp" });
  if (e1) throw new Error(e1.message);
  onProgress?.(75);
  const { error: e2 } = await sb.storage
    .from(MEDIA_BUCKET)
    .upload(thumbPath, thumb, { contentType: "image/webp" });
  if (e2) {
    await sb.storage.from(MEDIA_BUCKET).remove([basePath]);
    throw new Error(e2.message);
  }
  onProgress?.(90);

  const ref = await addDoc(collection(fb.db, paths.photos(familyId)), {
    familyId,
    albumId,
    url: publicMediaUrl(basePath),
    thumbUrl: publicMediaUrl(thumbPath),
    storagePath: basePath,
    thumbPath,
    width,
    height,
    size: full.size,
    description: meta.description ?? "",
    location: meta.location ?? null,
    takenAt: meta.takenAt ?? null,
    favoriteBy: [],
    reactions: {},
    edited: false,
    editMeta: null,
    uploaderId: uid,
    uploaderName,
    visibility: "public",
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(fb.db, paths.album(familyId, albumId)), {
    photoCount: increment(1),
    coverURL: publicMediaUrl(thumbPath),
  });
  onProgress?.(100);
  return ref.id;
}

/** Save an already-processed blob (e.g. from the editor) as a photo. */
export async function saveEditedPhoto(
  familyId: string,
  albumId: string,
  uid: string,
  uploaderName: string,
  blob: Blob,
  meta: { description?: string; width: number; height: number; editMeta?: Record<string, unknown> }
) {
  const fb = getFirebase();
  const sb = getSupabase();
  if (!fb || !sb) throw new Error("Supabase not configured");
  const imageId = randomId();
  const basePath = photoStoragePath(familyId, uid, imageId);
  const { error } = await sb.storage.from(MEDIA_BUCKET).upload(basePath, blob, {
    contentType: "image/webp",
  });
  if (error) throw new Error(error.message);
  const ref = await addDoc(collection(fb.db, paths.photos(familyId)), {
    familyId,
    albumId,
    url: publicMediaUrl(basePath),
    thumbUrl: publicMediaUrl(basePath),
    storagePath: basePath,
    thumbPath: null,
    width: meta.width,
    height: meta.height,
    size: blob.size,
    description: meta.description ?? "",
    location: null,
    takenAt: null,
    favoriteBy: [],
    reactions: {},
    edited: true,
    editMeta: meta.editMeta ?? null,
    uploaderId: uid,
    uploaderName,
    visibility: "public",
    createdAt: serverTimestamp(),
  });
  await updateDoc(doc(fb.db, paths.album(familyId, albumId)), {
    photoCount: increment(1),
    coverURL: publicMediaUrl(basePath),
  });
  return ref.id;
}

export async function deletePhoto(familyId: string, photo: Photo) {
  const fb = getFirebase();
  const sb = getSupabase();
  if (!fb) return;
  await deleteDoc(doc(fb.db, paths.photo(familyId, photo.id)));
  await updateDoc(doc(fb.db, paths.album(familyId, photo.albumId)), { photoCount: increment(-1) });
  if (sb) {
    const p = [photo.storagePath, photo.thumbPath].filter(Boolean) as string[];
    if (p.length) await sb.storage.from(MEDIA_BUCKET).remove(p).catch(() => {});
  }
}

export async function movePhoto(familyId: string, photo: Photo, targetAlbumId: string) {
  const fb = getFirebase();
  if (!fb) return;
  const batch = writeBatch(fb.db);
  batch.update(doc(fb.db, paths.photo(familyId, photo.id)), { albumId: targetAlbumId });
  batch.update(doc(fb.db, paths.album(familyId, photo.albumId)), { photoCount: increment(-1) });
  batch.update(doc(fb.db, paths.album(familyId, targetAlbumId)), { photoCount: increment(1) });
  await batch.commit();
}

/** Atur foto jadi publik atau tersembunyi (hanya pemilik yang melihat). */
export async function setPhotoVisibility(familyId: string, photoId: string, visibility: "public" | "hidden") {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.photo(familyId, photoId)), { visibility });
}

export async function toggleFavorite(familyId: string, photo: Photo, uid: string) {
  const fb = getFirebase();
  if (!fb) return;
  const fav = photo.favoriteBy.includes(uid);
  await updateDoc(doc(fb.db, paths.photo(familyId, photo.id)), {
    favoriteBy: fav ? arrayRemove(uid) : arrayUnion(uid),
  });
}

export async function setAlbumCover(familyId: string, albumId: string, coverURL: string) {
  const fb = getFirebase();
  if (!fb) return;
  await updateDoc(doc(fb.db, paths.album(familyId, albumId)), { coverURL });
}

export async function addPhotoComment(familyId: string, photoId: string, uid: string, name: string, text: string) {
  const fb = getFirebase();
  if (!fb) return;
  await addDoc(collection(fb.db, paths.photoComments(familyId, photoId)), {
    photoId,
    authorId: uid,
    authorName: name,
    text,
    createdAt: serverTimestamp(),
  });
}
