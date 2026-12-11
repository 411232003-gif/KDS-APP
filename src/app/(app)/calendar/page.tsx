"use client";

import { useState } from "react";
import { addDoc, collection, deleteDoc, doc, serverTimestamp, Timestamp, updateDoc } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useEvents } from "@/lib/hooks/data";
import { notifyFamily } from "@/features/notifications/notify";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils/format";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import type { FamilyEvent } from "@/lib/types";

export default function CalendarPage() {
  const fb = getFirebase();
  const { firebaseUser, profile } = useAuth();
  const { family } = useFamily();
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const { events, loading } = useEvents(family?.id ?? null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FamilyEvent | null>(null);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("18:00");
  const [loc, setLoc] = useState("");

  const loc_ = locale === "id" ? "id-ID" : "en-US";

  const openNew = () => {
    setEditing(null);
    setTitle(""); setDesc(""); setDate(""); setTime("18:00"); setLoc("");
    setOpen(true);
  };
  const openEdit = (e: FamilyEvent) => {
    setEditing(e);
    setTitle(e.title); setDesc(e.description); setLoc(e.location ?? "");
    const d = e.date?.toDate();
    setDate(d ? d.toISOString().slice(0, 10) : "");
    setTime(d ? d.toTimeString().slice(0, 5) : "18:00");
    setOpen(true);
  };

  const save = async () => {
    if (!fb || !family || !firebaseUser || !title.trim() || !date) return;
    const dt = new Date(`${date}T${time || "18:00"}`);
    const data = {
      familyId: family.id,
      title: title.trim(),
      description: desc.trim(),
      date: Timestamp.fromDate(dt),
      location: loc.trim() || null,
      rsvp: editing ? editing.rsvp : {},
    };
    if (editing) {
      await updateDoc(doc(fb.db, paths.event(editing.id)), data);
    } else {
      await addDoc(collection(fb.db, paths.events), {
        ...data, createdBy: firebaseUser.uid, createdAt: serverTimestamp(),
      });
      notifyFamily(family.memberIds, firebaseUser.uid, {
        type: "event",
        title: "📅 " + title.trim(),
        body: `${profile?.displayName} · ${formatDateTime(dt, loc_)}`,
        link: "/calendar",
      });
    }
    setOpen(false);
  };

  const rsvp = async (e: FamilyEvent, status: "going" | "maybe" | "declined") => {
    if (!fb || !firebaseUser) return;
    await updateDoc(doc(fb.db, paths.event(e.id)), { [`rsvp.${firebaseUser.uid}`]: status });
  };

  const remove = async (e: FamilyEvent) => {
    if (!fb) return;
    await deleteDoc(doc(fb.db, paths.event(e.id)));
    toast("🗑️", "info");
  };

  const daysLeft = (e: FamilyEvent) =>
    e.date ? Math.max(0, Math.ceil((e.date.toMillis() - Date.now()) / 86_400_000)) : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("calendar.title")}</h1>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> {t("calendar.newEvent")}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : events.length === 0 ? (
        <Card><EmptyState emoji="🗓️" title={t("calendar.empty")} action={<Button onClick={openNew}>{t("calendar.newEvent")}</Button>} /></Card>
      ) : (
        <div className="space-y-3">
          {events.map((e) => {
            const going = Object.values(e.rsvp ?? {}).filter((s) => s === "going").length;
            const my = firebaseUser ? e.rsvp?.[firebaseUser.uid] : undefined;
            return (
              <Card key={e.id} className="relative overflow-hidden">
                <div className="flex items-start gap-4">
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-3xl bg-gradient-to-br from-fam-pink to-fam-purple text-white shadow-puffy-sm">
                    <span className="text-2xl font-black leading-none">{e.date?.toDate().getDate()}</span>
                    <span className="text-[10px] font-bold uppercase">
                      {e.date?.toDate().toLocaleDateString(loc_, { month: "short" })}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-extrabold">{e.title}</p>
                      <span className="shrink-0 rounded-full bg-fam-softpink px-2.5 py-1 text-[10px] font-extrabold text-fam-ink dark:bg-fam-muted dark:text-fam-pink">
                        {t("calendar.countdown", { days: daysLeft(e) })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{e.date && formatDateTime(e.date.toDate(), loc_)}</p>
                    {e.location && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{e.location}</p>}
                    {e.description && <p className="mt-1 text-sm">{e.description}</p>}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {(["going", "maybe", "declined"] as const).map((s) => (
                        <button
                          key={s}
                          onClick={() => rsvp(e, s)}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                            my === s ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted"
                          }`}
                        >
                          {t(`calendar.rsvp.${s}` as never)}
                        </button>
                      ))}
                      <span className="ml-auto flex items-center gap-1 text-xs font-bold text-muted-foreground">
                        👥 {going}
                        {e.createdBy === firebaseUser?.uid && (
                          <>
                            <button onClick={() => openEdit(e)} className="ml-1 rounded-full p-1.5 hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>
                            <button onClick={() => remove(e)} className="rounded-full p-1.5 text-red-400 hover:bg-muted"><Trash2 className="h-3.5 w-3.5" /></button>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? t("common.edit") : t("calendar.newEvent")}>
        <div className="space-y-4">
          <Field label={t("calendar.eventTitle")}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Piknik keluarga 🧺" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("calendar.eventDate")}>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="⏰">
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          <Field label={`${t("calendar.eventLocation")} (${t("common.optional")})`}>
            <Input value={loc} onChange={(e) => setLoc(e.target.value)} />
          </Field>
          <Field label={`${t("photos.description")} (${t("common.optional")})`}>
            <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
          <Button size="lg" className="w-full" disabled={!title.trim() || !date} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
