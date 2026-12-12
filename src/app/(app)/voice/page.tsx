"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  addDoc, collection, onSnapshot, query, serverTimestamp, where,
} from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { env, isLivekitConfigured } from "@/lib/env";
import QRCode from "react-qr-code";
import { voiceRoomSchema, type VoiceRoomInput } from "@/lib/validations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { SetupBanner } from "@/components/ui/setup-banner";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { AudioLines, Copy, Plus, QrCode, Video } from "lucide-react";
import type { VoiceRoom } from "@/lib/types";

function VoiceInner() {
  const fb = getFirebase();
  const { firebaseUser } = useAuth();
  const { family } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [rooms, setRooms] = useState<VoiceRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<VoiceRoom | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } =
    useForm<VoiceRoomInput>({ resolver: zodResolver(voiceRoomSchema), defaultValues: { participantLimit: 10, video: false } });

  useEffect(() => {
    if (!fb || !family) return;
    const q = query(
      collection(fb.db, paths.voiceRooms),
      where("familyId", "==", family.id)
    );
    return onSnapshot(q, (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as VoiceRoom);
      list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      setRooms(list);
      setLoading(false);
    });
  }, [fb, family]);

  useEffect(() => {
    if (params.get("new") === "1") setOpen(true);
  }, [params]);

  const roomLink = (r: VoiceRoom) => `${env.appUrl}/voice/${r.id}`;

  const copyLink = (r: VoiceRoom) => {
    navigator.clipboard?.writeText(roomLink(r)).then(() => toast(t("family.copied"), "success"));
  };

  const create = async (d: VoiceRoomInput) => {
    if (!fb || !family || !firebaseUser) return;
    try {
      const ref = await addDoc(collection(fb.db, paths.voiceRooms), {
        familyId: family.id,
        name: d.name,
        description: d.description ?? "",
        hostId: firebaseUser.uid,
        video: d.video,
        participantLimit: d.participantLimit,
        active: true,
        createdAt: serverTimestamp(),
      });
      setOpen(false);
      router.push(`/voice/${ref.id}`);
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("voice.title")}</h1>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> {t("voice.new")}
        </Button>
      </div>

      {!isLivekitConfigured() && (
        <SetupBanner
          title={t("voice.setup")}
          missing={["NEXT_PUBLIC_LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"]}
        />
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : rooms.length === 0 ? (
        <Card>
          <EmptyState emoji={<img src="/cats/cat-bow.png" alt="" className="h-12 w-12 object-contain" />} title={t("voice.empty")} action={<Button onClick={() => setOpen(true)}>{t("voice.new")}</Button>} />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rooms.map((r) => (
            <Card key={r.id} className="relative overflow-hidden">
              <div className="blob -right-6 -top-6 h-24 w-24 bg-fam-softpink dark:bg-fam-muted" />
              <div className="flex items-start justify-between">
                <div>
                  <p className="flex items-center gap-2 text-lg font-extrabold">
                    {r.video ? <Video className="h-4 w-4 text-fam-purple" /> : <AudioLines className="h-4 w-4 text-fam-purple" />}
                    {r.name}
                  </p>
                  {r.description && <p className="mt-0.5 text-xs text-muted-foreground">{r.description}</p>}
                </div>
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${r.active ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15" : "bg-muted text-muted-foreground"}`}>
                  {r.active && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />}
                  {r.active ? "LIVE" : "OFF"}
                </span>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-bold text-muted-foreground">≤ {r.participantLimit} {t("voice.participants").toLowerCase()}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setShare(r)}
                    aria-label={t("voice.share")}
                    title={t("voice.share")}
                    className="rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-fam-purple"
                  >
                    <QrCode className="h-4 w-4" />
                  </button>
                  <Button size="sm" onClick={() => router.push(`/voice/${r.id}`)} disabled={!isLivekitConfigured()}>
                    {t("voice.join")}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Raum teilen: QR + Link für Familienmitglieder */}
      <Modal open={share !== null} onClose={() => setShare(null)} title={t("voice.share")}>
        {share && (
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-2xl bg-white p-3 shadow-puffy-sm">
              <QRCode value={roomLink(share)} size={180} />
            </div>
            <p className="w-full truncate rounded-xl bg-muted px-3 py-2 text-center text-xs font-bold" title={roomLink(share)}>
              {roomLink(share)}
            </p>
            <Button variant="soft" className="w-full" onClick={() => copyLink(share)}>
              <Copy className="h-4 w-4" /> {t("chat.copyLink")}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">{t("voice.shareHint")}</p>
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={t("voice.new")}>
        <form onSubmit={handleSubmit(create)} className="space-y-4">
          <Field label={t("voice.roomName")} error={errors.name?.message}>
            <Input {...register("name")} placeholder="Ngobrol santai ☕" />
          </Field>
          <Field label={t("voice.roomDesc")} error={errors.description?.message}>
            <Textarea {...register("description")} />
          </Field>
          <div className="flex items-center gap-4">
            <Field label={t("voice.participants")}>
              <Input type="number" min={2} max={50} {...register("participantLimit", { valueAsNumber: true })} />
            </Field>
            <label className="mt-5 flex items-center gap-2 text-sm font-bold">
              <input type="checkbox" {...register("video")} className="h-4 w-4 accent-fam-pink" />
              {t("voice.video")}
            </label>
          </div>
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
            {t("common.create")}
          </Button>
        </form>
      </Modal>
    </div>
  );
}

export default function VoicePage() {
  return (
    <Suspense>
      <VoiceInner />
    </Suspense>
  );
}
