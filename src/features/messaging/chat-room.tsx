"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  collection, doc, getDocs, limit, onSnapshot, orderBy, query, startAfter,
  type DocumentData, type QueryDocumentSnapshot,
} from "firebase/firestore";
import { onValue, ref as rtdbRef } from "firebase/database";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { usePresence } from "@/lib/hooks/use-presence";
import {
  deleteMessage, editMessage, markConversationRead, reactToMessage,
  sendImageMessage, sendMessage, sendVoiceMessage, setTyping, togglePin,
} from "./chat-service";
import { Avatar } from "@/components/ui/avatar";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";
import { formatTime } from "@/lib/utils/format";
import {
  ArrowLeft, Check, CheckCheck, ImagePlus, Mic, MoreVertical,
  Pin, Reply, Send, Smile, Square, Trash2, X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDoc } from "@/lib/hooks/data";
import type { Conversation, Message, UserProfile } from "@/lib/types";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { STICKER_PACK } from "./stickers";
import { GroupSettings } from "./group-settings";
import { uploadCustomSticker, useCustomStickers } from "./sticker-service";

const EMOJIS = ["😀", "😂", "🥰", "😍", "😮", "😢", "😡", "👍", "👏", "❤️", "🔥", "🎉", "💗", "✨", "🙏", "🤗"];
const PAGE = 40;

export function ChatRoom({ conversationId }: { conversationId: string }) {
  const fb = getFirebase();
  const { firebaseUser, profile } = useAuth();
  const { members } = useFamily();
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const [conv, setConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [picker, setPicker] = useState<"none" | "emoji" | "sticker">("none");
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [reactFor, setReactFor] = useState<string | null>(null);
  const [typers, setTypers] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const customStickers = useCustomStickers(conv?.familyId ?? null);
  const stickerFileRef = useRef<HTMLInputElement>(null);
  const oldest = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const recStart = useRef(0);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickBottom = useRef(true);

  const otherUid = conv?.type === "direct" ? conv.memberIds.find((u) => u !== firebaseUser?.uid) : undefined;
  const otherMember = members.find((m) => m.uid === otherUid);
  const presence = usePresence(otherUid ? [otherUid] : []);
  const { data: otherUser } = useDoc<UserProfile>(otherUid ? paths.user(otherUid) : null);
  const otherName = otherMember?.displayName ?? otherUser?.displayName;
  const otherPhoto = otherMember?.photoURL ?? otherUser?.photoURL;
  const title = conv?.type === "group" ? conv.name : otherName ?? "…";

  // Status blokir dua arah untuk chat pribadi.
  const iBlocked = !!(otherUid && profile?.blockedUsers?.includes(otherUid));
  const theyBlocked = !!(firebaseUser && otherUser?.blockedUsers?.includes(firebaseUser.uid));
  const chatBlocked = conv?.type === "direct" && (iBlocked || theyBlocked);

  const presenceKey = (s?: string): TranslationKey =>
    s === "online" ? "presence.online" : s === "away" ? "presence.away" : s === "recent" ? "presence.recent" : "presence.offline";

  // conversation doc
  useEffect(() => {
    if (!fb) return;
    return onSnapshot(doc(fb.db, paths.conversation(conversationId)), (s) => {
      if (s.exists()) setConv({ id: s.id, ...s.data() } as Conversation);
    });
  }, [fb, conversationId]);

  // messages (latest page)
  useEffect(() => {
    if (!fb) return;
    const q = query(
      collection(fb.db, paths.messages(conversationId)),
      orderBy("createdAt", "desc"),
      limit(PAGE)
    );
    return onSnapshot(q, (s) => {
      oldest.current = s.docs[s.docs.length - 1] ?? null;
      setHasMore(s.docs.length === PAGE);
      setMessages(s.docs.map((d) => ({ id: d.id, ...d.data() }) as Message).reverse());
    });
  }, [fb, conversationId]);

  // typing via RTDB
  useEffect(() => {
    if (!fb?.rtdb) return;
    return onValue(rtdbRef(fb.rtdb, paths.typing(conversationId)), (s) => {
      const v = s.val() as Record<string, { name: string }> | null;
      setTypers(
        Object.entries(v ?? {})
          .filter(([uid]) => uid !== firebaseUser?.uid)
          .map(([, x]) => x.name)
      );
    });
  }, [fb, conversationId, firebaseUser]);

  // mark read + autoscroll
  useEffect(() => {
    if (!firebaseUser) return;
    const unread = messages.filter((m) => !m.readBy?.includes(firebaseUser.uid)).map((m) => m.id);
    if (unread.length) markConversationRead(conversationId, firebaseUser.uid, unread);
    if (stickBottom.current) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, conversationId, firebaseUser]);

  const loadMore = useCallback(async () => {
    if (!fb || !oldest.current) return;
    const q = query(
      collection(fb.db, paths.messages(conversationId)),
      orderBy("createdAt", "desc"),
      startAfter(oldest.current),
      limit(PAGE)
    );
    const s = await getDocs(q);
    oldest.current = s.docs[s.docs.length - 1] ?? oldest.current;
    setHasMore(s.docs.length === PAGE);
    const older = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Message).reverse();
    setMessages((m) => [...older, ...m]);
  }, [fb, conversationId]);

  const send = async () => {
    if (!firebaseUser || !profile || !text.trim()) return;
    const mentions = members.filter((m) => text.includes(`@${m.displayName.split(" ")[0]}`)).map((m) => m.uid);
    try {
      if (editing) {
        await editMessage(conversationId, editing.id, text.trim());
        setEditing(null);
      } else {
        await sendMessage(conversationId, { uid: firebaseUser.uid, name: profile.displayName, photo: profile.photoURL }, {
          text: text.trim(),
          replyTo: replyTo ? { id: replyTo.id, senderName: replyTo.senderName, text: replyTo.text } : null,
          mentions,
        });
        setReplyTo(null);
      }
      setText("");
      setTyping(conversationId, firebaseUser.uid, profile.displayName, false);
      stickBottom.current = true;
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  const onType = (v: string) => {
    setText(v);
    if (!firebaseUser || !profile) return;
    setTyping(conversationId, firebaseUser.uid, profile.displayName, true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(
      () => setTyping(conversationId, firebaseUser.uid, profile.displayName, false),
      2500
    );
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunks.current, { type: "audio/webm" });
        const dur = (Date.now() - recStart.current) / 1000;
        if (conv && firebaseUser && profile && dur > 0.5) {
          try {
            await sendVoiceMessage(conversationId, conv.familyId, { uid: firebaseUser.uid, name: profile.displayName, photo: profile.photoURL }, blob, dur);
          } catch (e) {
            toast((e as Error).message, "error");
          }
        }
      };
      recorder.current = rec;
      recStart.current = Date.now();
      rec.start();
      setRecording(true);
    } catch {
      toast("Mikrofon tidak diizinkan", "error");
    }
  };

  const stopRecording = () => {
    recorder.current?.stop();
    setRecording(false);
  };

  const pinned = messages.filter((m) => m.pinned);

  const dayLabel = (m: Message, prev?: Message) => {
    if (!m.createdAt) return null;
    if (prev?.createdAt && prev.createdAt.toDate().toDateString() === m.createdAt.toDate().toDateString()) return null;
    return m.createdAt.toDate().toLocaleDateString(locale === "id" ? "id-ID" : "en-US", { day: "numeric", month: "long" });
  };

  return (
    <div className="flex h-dvh flex-col">
      {/* header */}
      <header className="glass flex items-center gap-3 border-b border-border px-3 py-2.5 pt-safe">
        <button onClick={() => router.push("/chat")} className="rounded-full p-2 hover:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar
          src={conv?.type === "direct" ? otherPhoto : conv?.photoURL}
          name={title ?? "…"}
          size={40}
          online={conv?.type === "direct" ? presence[otherUid ?? ""] ?? "offline" : null}
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">{title ?? "…"}</p>
          <p className="text-xs font-bold text-muted-foreground">
            {typers.length > 0
              ? `${typers.join(", ")} ${t("chat.typing")}`
              : conv?.type === "direct"
                ? t(presenceKey(presence[otherUid ?? ""]))
                : `${conv?.memberIds.length ?? 0} ${t("family.members").toLowerCase()}`}
          </p>
        </div>
        {conv?.type === "group" && (
          <button onClick={() => setSettingsOpen(true)} className="rounded-full p-2 hover:bg-muted">
            <MoreVertical className="h-5 w-5" />
          </button>
        )}
      </header>

      {/* pinned */}
      {pinned.length > 0 && (
        <div className="border-b border-border bg-fam-softpink/60 px-4 py-1.5 text-xs font-bold dark:bg-fam-muted">
          <Pin className="inline h-3.5 w-3.5" /> {t("chat.pinned")}: {pinned[pinned.length - 1].text.slice(0, 80)}
        </div>
      )}

      {/* messages */}
      <div
        className="flex-1 space-y-1 overflow-y-auto px-3 py-3 scrollbar-cute"
        onScroll={(e) => {
          const el = e.currentTarget;
          stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
      >
        {hasMore && (
          <button onClick={loadMore} className="mx-auto mb-2 block rounded-full bg-muted px-4 py-1.5 text-xs font-bold text-muted-foreground">
            ↑ {t("common.loading")}
          </button>
        )}
        {messages.map((m, i) => {
          const mine = m.senderId === firebaseUser?.uid;
          const day = dayLabel(m, messages[i - 1]);
          const otherRead = conv?.type === "direct" && otherUid ? (m.readBy ?? []).includes(otherUid) : (m.readBy ?? []).length > 1;
          return (
            <div key={m.id}>
              {day && (
                <div className="my-3 text-center">
                  <span className="rounded-full bg-muted px-3 py-1 text-[11px] font-bold text-muted-foreground">{day}</span>
                </div>
              )}
              <div className={cn("group flex items-end gap-2", mine && "flex-row-reverse")}>
                {!mine && <Avatar src={m.senderPhoto} name={m.senderName} size={28} />}
                <div className={cn("relative max-w-[78%]", mine && "items-end")}>
                  {m.replyTo && (
                    <div className="mb-1 rounded-2xl border-l-4 border-fam-purple bg-muted px-3 py-1.5 text-xs">
                      <p className="font-extrabold text-fam-purple">{m.replyTo.senderName}</p>
                      <p className="truncate text-muted-foreground">{m.replyTo.text}</p>
                    </div>
                  )}
                  <div
                    className={cn(
                      "relative rounded-3xl px-3.5 py-2 text-sm shadow-puffy-sm",
                      mine
                        ? "rounded-br-md bg-gradient-to-br from-fam-pink to-fam-purple text-white"
                        : "rounded-bl-md bg-card"
                    )}
                  >
                    {!mine && conv?.type === "group" && (
                      <p className="mb-0.5 text-[11px] font-extrabold text-fam-purple">{m.senderName}</p>
                    )}
                    {m.type === "image" && m.mediaURL && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.mediaURL} alt="img" className="mb-1 max-w-full rounded-2xl" loading="lazy" />
                    )}
                    {m.type === "voice" && m.mediaURL && (
                      <audio controls src={m.mediaURL} className="h-9 max-w-[220px]" />
                    )}
                    {m.type === "sticker" &&
                      (m.mediaURL ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={m.mediaURL} alt="sticker" className="h-24 w-24 object-contain" />
                      ) : (
                        <span className="text-4xl">{m.stickerId}</span>
                      ))}
                    {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                    <p className={cn("mt-0.5 flex items-center justify-end gap-1 text-[10px]", mine ? "text-white/80" : "text-muted-foreground")}>
                      {m.pinned && <Pin className="h-2.5 w-2.5" />}
                      {m.editedAt && <span>({t("chat.edited")})</span>}
                      {m.createdAt && formatTime(m.createdAt.toDate(), locale === "id" ? "id-ID" : "en-US")}
                      {mine && (otherRead ? <CheckCheck className="h-3 w-3 text-emerald-200" /> : <Check className="h-3 w-3" />)}
                    </p>
                  </div>

                  {/* reactions */}
                  {Object.keys(m.reactions ?? {}).length > 0 && (
                    <div className={cn("mt-1 flex flex-wrap gap-1", mine && "justify-end")}>
                      {Object.entries(m.reactions).map(([e, uids]) =>
                        uids.length ? (
                          <button
                            key={e}
                            onClick={() => reactToMessage(conversationId, m.id, e, firebaseUser!.uid, uids.includes(firebaseUser!.uid))}
                            className={cn(
                              "rounded-full px-2 py-0.5 text-xs shadow-sm",
                              uids.includes(firebaseUser?.uid ?? "") ? "bg-fam-softpink dark:bg-fam-pink/25" : "bg-card"
                            )}
                          >
                            {e} {uids.length}
                          </button>
                        ) : null
                      )}
                    </div>
                  )}

                  {/* hover actions */}
                  <div className={cn("absolute top-0 hidden -translate-y-full gap-1 pb-1 group-hover:flex", mine ? "right-0" : "left-0")}>
                    <button onClick={() => setReactFor(reactFor === m.id ? null : m.id)} className="rounded-full bg-card p-1.5 shadow-puffy-sm">
                      <Smile className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => { setReplyTo(m); setMenuFor(null); }} className="rounded-full bg-card p-1.5 shadow-puffy-sm">
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => setMenuFor(menuFor === m.id ? null : m.id)} className="rounded-full bg-card p-1.5 shadow-puffy-sm">
                      <MoreVertical className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {reactFor === m.id && (
                    <div className={cn("absolute top-0 z-20 flex -translate-y-full gap-0.5 rounded-full bg-card p-1.5 shadow-puffy", mine ? "right-0" : "left-0")}>
                      {["❤️", "😂", "😮", "😢", "👏", "🔥"].map((e) => (
                        <button
                          key={e}
                          onClick={() => {
                            reactToMessage(conversationId, m.id, e, firebaseUser!.uid, (m.reactions?.[e] ?? []).includes(firebaseUser!.uid));
                            setReactFor(null);
                          }}
                          className="rounded-full p-1 text-lg transition hover:scale-125"
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  )}

                  {menuFor === m.id && (
                    <div className={cn("absolute top-0 z-20 w-40 -translate-y-full rounded-2xl bg-card p-1.5 shadow-puffy", mine ? "right-0" : "left-0")}>
                      <button className="menu-item" onClick={() => { setReplyTo(m); setMenuFor(null); }}>
                        <Reply className="h-4 w-4" /> {t("chat.reply")}
                      </button>
                      <button className="menu-item" onClick={() => { togglePin(conversationId, m.id, m.pinned); setMenuFor(null); }}>
                        <Pin className="h-4 w-4" /> {m.pinned ? t("chat.unpin") : t("chat.pin")}
                      </button>
                      {mine && m.type === "text" && (
                        <button className="menu-item" onClick={() => { setEditing(m); setText(m.text); setMenuFor(null); }}>
                          <PencilIcon /> {t("chat.edit")}
                        </button>
                      )}
                      {mine && (
                        <button className="menu-item text-red-500" onClick={() => { deleteMessage(conversationId, m.id); setMenuFor(null); }}>
                          <Trash2 className="h-4 w-4" /> {t("chat.delete")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* reply/edit bar */}
      {(replyTo || editing) && (
        <div className="flex items-center gap-2 border-t border-border bg-muted px-4 py-2">
          {replyTo ? <Reply className="h-4 w-4 text-fam-purple" /> : <Pin className="h-4 w-4 text-fam-purple" />}
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-extrabold text-fam-purple">{editing ? t("chat.edit") : replyTo?.senderName}</p>
            <p className="truncate text-muted-foreground">{editing ? editing.text : replyTo?.text}</p>
          </div>
          <button onClick={() => { setReplyTo(null); setEditing(null); setText(""); }}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* pickers */}
      {picker !== "none" && (
        <div className="border-t border-border bg-card p-3">
          {picker === "emoji" ? (
            <div className="grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => (
                <button key={e} onClick={() => setText((x) => x + e)} className="rounded-xl p-1.5 text-2xl hover:bg-muted">
                  {e}
                </button>
              ))}
            </div>
          ) : (
            <div>
              <div className="mb-2 flex flex-wrap gap-1">
                {customStickers.map((s) => (
                  <button
                    key={s.id}
                    onClick={async () => {
                      if (firebaseUser && profile) {
                        await sendMessage(conversationId, { uid: firebaseUser.uid, name: profile.displayName, photo: profile.photoURL }, { type: "sticker", mediaURL: s.url });
                        setPicker("none");
                      }
                    }}
                    className="rounded-xl p-0.5 transition hover:scale-110 hover:bg-muted"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.url} alt="sticker" className="h-12 w-12 object-contain" />
                  </button>
                ))}
                <button
                  onClick={() => stickerFileRef.current?.click()}
                  title="Upload stiker"
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-xl transition hover:scale-110"
                >
                  ＋
                </button>
                <input
                  ref={stickerFileRef}
                  type="file"
                  accept="image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f && conv) {
                      try {
                        await uploadCustomSticker(conv.familyId, firebaseUser!.uid, f);
                        toast("💗", "success");
                      } catch (err) {
                        toast((err as Error).message, "error");
                      }
                    }
                    e.target.value = "";
                  }}
                />
              </div>
              <div className="grid grid-cols-8 gap-1">
                {STICKER_PACK.map((s) => (
                  <button
                    key={s}
                    onClick={async () => {
                      if (firebaseUser && profile) {
                        await sendMessage(conversationId, { uid: firebaseUser.uid, name: profile.displayName, photo: profile.photoURL }, { type: "sticker", stickerId: s });
                        setPicker("none");
                      }
                    }}
                    className="rounded-xl p-1 text-3xl transition hover:scale-110 hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* input bar */}
      {chatBlocked ? (
        <div className="glass border-t border-border px-4 py-4 pb-safe text-center text-sm font-bold text-muted-foreground">
          {iBlocked ? t("chat.youBlocked") : t("chat.blockedYou")}
        </div>
      ) : (
      <div className="glass flex items-end gap-2 border-t border-border px-3 py-2.5 pb-safe">
        <button onClick={() => setPicker(picker === "emoji" ? "none" : "emoji")} className="rounded-full p-2.5 hover:bg-muted">
          <Smile className="h-5 w-5 text-muted-foreground" />
        </button>
        <button onClick={() => setPicker(picker === "sticker" ? "none" : "sticker")} className="rounded-full p-2 hover:bg-muted">
          <img src="/cats/cat-paw.png" alt="stiker" className="h-6 w-6 rounded-full object-cover" />
        </button>
        <button onClick={() => fileRef.current?.click()} className="rounded-full p-2.5 hover:bg-muted">
          <ImagePlus className="h-5 w-5 text-muted-foreground" />
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f && conv && firebaseUser && profile) {
              try {
                await sendImageMessage(conversationId, conv.familyId, { uid: firebaseUser.uid, name: profile.displayName, photo: profile.photoURL }, f, replyTo ? { id: replyTo.id, senderName: replyTo.senderName, text: replyTo.text } : null);
                setReplyTo(null);
              } catch (err) {
                toast((err as Error).message, "error");
              }
            }
            e.target.value = "";
          }}
        />
        <textarea
          value={text}
          onChange={(e) => onType(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          placeholder={t("chat.placeholder")}
          className="input-soft max-h-28 flex-1 resize-none"
        />
        {text.trim() ? (
          <button onClick={send} className="btn-puffy h-11 w-11 shrink-0 rounded-full p-0">
            <Send className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={recording ? stopRecording : startRecording}
            className={cn("h-11 w-11 shrink-0 rounded-full p-0", recording ? "btn-puffy animate-pulse" : "btn-soft")}
          >
            {recording ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
          </button>
        )}
      </div>
      )}

      {conv && (
        <GroupSettings
          conv={conv}
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

function PencilIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    </svg>
  );
}
