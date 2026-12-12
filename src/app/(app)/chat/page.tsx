"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, documentId, getDocs, limit, query, where } from "firebase/firestore";
import { getFirebase } from "@/lib/firebase/client";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useConversations } from "@/lib/hooks/data";
import { usePresence } from "@/lib/hooks/use-presence";
import { startDirectConversation, createGroupConversation, ChatBlockedError } from "@/features/messaging/chat-service";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState, Skeleton } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { timeAgo } from "@/lib/utils/format";
import { MessageCirclePlus, Search, Users } from "lucide-react";

export default function ChatPage() {
  const { firebaseUser, profile } = useAuth();
  const { family, members } = useFamily();
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const router = useRouter();
  const { conversations, loading } = useConversations(firebaseUser?.uid ?? null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"direct" | "group">("direct");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [otherUsers, setOtherUsers] = useState<{ uid: string; displayName: string; photoURL: string | null }[]>([]);
  const [groupOpen, setGroupOpen] = useState(false);
  const [gName, setGName] = useState("");
  const [gDesc, setGDesc] = useState("");
  const [gMembers, setGMembers] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const otherUids = conversations.filter((c) => c.type === "direct").map((c) => c.memberIds.find((u) => u !== firebaseUser?.uid) ?? "");
  const presence = usePresence(otherUids);

  // Nama/foto lawan chat yang bukan anggota keluarga aktif.
  const [userMap, setUserMap] = useState<Record<string, { displayName: string; photoURL: string | null }>>({});
  useEffect(() => {
    const fb = getFirebase();
    if (!fb) return;
    const missing = [...new Set(otherUids.filter((u) => u && !members.some((m) => m.uid === u) && !userMap[u]))];
    if (!missing.length) return;
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += 10) chunks.push(missing.slice(i, i + 10));
    Promise.all(
      chunks.map((c) => getDocs(query(collection(fb.db, "users"), where(documentId(), "in", c))))
    ).then((snaps) => {
      const add: typeof userMap = {};
      snaps.forEach((s) =>
        s.forEach((d) => {
          const v = d.data() as { displayName?: string; photoURL?: string | null };
          add[d.id] = { displayName: v.displayName ?? "?", photoURL: v.photoURL ?? null };
        })
      );
      setUserMap((m) => ({ ...m, ...add }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations, members]);

  const convTitle = (c: (typeof conversations)[number]) => {
    if (c.type === "group") return c.name ?? "Grup";
    const otherUid = c.memberIds.find((u) => u !== firebaseUser?.uid);
    const other = members.find((m) => m.uid === otherUid);
    return other?.displayName ?? (otherUid ? userMap[otherUid]?.displayName : undefined) ?? "…";
  };

  const convPhoto = (c: (typeof conversations)[number]) => {
    if (c.type === "group") return c.photoURL;
    const otherUid = c.memberIds.find((u) => u !== firebaseUser?.uid);
    return members.find((m) => m.uid === otherUid)?.photoURL ?? (otherUid ? userMap[otherUid]?.photoURL : null);
  };

  const filtered = useMemo(
    () => conversations
      .filter((c) => c.type === tab)
      .filter((c) => convTitle(c).toLowerCase().includes(search.toLowerCase())),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversations, search, members, tab]
  );

  // Alle App-Benutzer laden, sobald der "Neuer Chat"-Dialog offen ist
  // (private Chats sind auch ausserhalb der Familie moeglich).
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || (!newChatOpen && !groupOpen)) return;
    getDocs(query(collection(fb.db, "users"), limit(80))).then((s) =>
      setOtherUsers(
        s.docs
          .map((d) => {
            const v = d.data() as { displayName?: string; photoURL?: string | null };
            return { uid: d.id, displayName: v.displayName ?? "?", photoURL: v.photoURL ?? null };
          })
          .filter((u) => u.uid !== firebaseUser?.uid && !members.some((m) => m.uid === u.uid))
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newChatOpen, groupOpen]);

  const unread = (c: (typeof conversations)[number]) => {
    if (!firebaseUser || !c.lastMessageAt) return false;
    const mine = c.lastRead?.[firebaseUser.uid];
    return !mine || c.lastMessageAt.toMillis() > mine.toMillis();
  };

  const startDm = async (otherUid: string) => {
    if (!family || !firebaseUser || !profile) return;
    try {
      const cid = await startDirectConversation(family.id, { uid: firebaseUser.uid, name: profile.displayName }, otherUid);
      setNewChatOpen(false);
      router.push(`/chat/${cid}`);
    } catch (e) {
      if (e instanceof ChatBlockedError) {
        toast(e.reason === "youBlocked" ? t("chat.youBlocked") : t("chat.blockedYou"), "error");
      } else {
        toast((e as Error).message, "error");
      }
    }
  };

  const createGroup = async () => {
    if (!family || !firebaseUser || !gName.trim() || gMembers.length === 0 || creating) return;
    setCreating(true);
    try {
      const gid = await createGroupConversation(family.id, firebaseUser.uid, gName.trim(), gDesc.trim(), gMembers);
      setGroupOpen(false);
      setGName("");
      setGDesc("");
      setGMembers([]);
      setCreating(false);
      router.push(`/groups/${gid}`);
    } catch (e) {
      toast((e as Error).message, "error");
      setCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("chat.title")}</h1>
        <div className="flex gap-2">
          {tab === "direct" && (
            <Button variant="soft" onClick={() => setNewChatOpen(true)}>
              <MessageCirclePlus className="h-4 w-4" /> {t("chat.newChat")}
            </Button>
          )}
          <Button onClick={() => setGroupOpen(true)}>
            <Users className="h-4 w-4" /> {t("chat.newGroup")}
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("chat.search")} className="!pl-11" />
      </div>

      {/* Tabs: pribadi / grup */}
      <div className="flex gap-1.5">
        {(["direct", "group"] as const).map((key) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-full px-3 py-1.5 text-xs font-extrabold transition ${
              tab === key ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted text-muted-foreground"
            }`}
          >
            {{ direct: t("chat.tabPrivate"), group: t("chat.tabGroups") }[key]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            emoji={<img src="/cats/cat-heart.png" alt="" className="h-12 w-12 object-contain" />}
            title={t("chat.empty")}
            action={
              tab === "group" ? (
                <Button onClick={() => setGroupOpen(true)}>{t("chat.newGroup")}</Button>
              ) : (
                <Button onClick={() => setNewChatOpen(true)}>{t("chat.newChat")}</Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-1.5">
          {filtered.map((c) => {
            const other = c.type === "direct" ? c.memberIds.find((u) => u !== firebaseUser?.uid) : undefined;
            const isGroup = c.type === "group";
            return (
              <Link
                key={c.id}
                href={isGroup ? `/groups/${c.id}` : `/chat/${c.id}`}
                className="card-3d flex items-center gap-3 p-3 transition hover:-translate-y-0.5"
              >
                <Avatar
                  src={isGroup ? c.photoURL : convPhoto(c)}
                  name={convTitle(c)}
                  size={48}
                  online={!isGroup && other ? presence[other] ?? "offline" : null}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-extrabold">{convTitle(c)}</p>
                    <span className="shrink-0 text-[10px] font-bold text-muted-foreground">
                      {c.lastMessageAt ? timeAgo(c.lastMessageAt.toDate(), locale === "id" ? "id-ID" : "en-US") : ""}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm text-muted-foreground">
                      {c.lastMessage ? `${c.lastMessage.senderName}: ${c.lastMessage.text}` : "…"}
                    </p>
                    {unread(c) && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-fam-pink" />}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <Modal open={newChatOpen} onClose={() => setNewChatOpen(false)} title={t("chat.selectMember")}>
        <div className="max-h-[60dvh] space-y-1 overflow-y-auto scrollbar-cute">
          <p className="px-2 pb-1 text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
            {family?.name ?? "…"}
          </p>
          {members
            .filter((m) => m.uid !== firebaseUser?.uid)
            .map((m) => (
              <button
                key={m.uid}
                onClick={() => startDm(m.uid)}
                className="flex w-full items-center gap-3 rounded-2xl p-2.5 transition hover:bg-muted"
              >
                <Avatar src={m.photoURL} name={m.displayName} size={40} online={presence[m.uid] ?? "offline"} />
                <span className="text-sm font-bold">{m.displayName}</span>
              </button>
            ))}
          {otherUsers.length > 0 && (
            <>
              <p className="px-2 pb-1 pt-3 text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
                {t("chat.otherUsers")}
              </p>
              {otherUsers.map((u) => (
                <button
                  key={u.uid}
                  onClick={() => startDm(u.uid)}
                  className="flex w-full items-center gap-3 rounded-2xl p-2.5 transition hover:bg-muted"
                >
                  <Avatar src={u.photoURL} name={u.displayName} size={40} online={presence[u.uid] ?? "offline"} />
                  <span className="text-sm font-bold">{u.displayName}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </Modal>

      <Modal open={groupOpen} onClose={() => setGroupOpen(false)} title={t("chat.newGroup")}>
        <div className="space-y-4">
          <Field label={t("chat.groupName")}>
            <Input value={gName} onChange={(e) => setGName(e.target.value)} />
          </Field>
          <Field label={t("chat.groupDesc")}>
            <Textarea value={gDesc} onChange={(e) => setGDesc(e.target.value)} />
          </Field>
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase text-muted-foreground">{t("chat.members")}</p>
            <div className="scrollbar-cute max-h-44 space-y-2 overflow-y-auto">
              <div className="flex flex-wrap gap-1.5">
                {members
                  .filter((m) => m.uid !== firebaseUser?.uid)
                  .map((m) => (
                    <button
                      key={m.uid}
                      onClick={() => setGMembers((g) => (g.includes(m.uid) ? g.filter((x) => x !== m.uid) : [...g, m.uid]))}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                        gMembers.includes(m.uid) ? "bg-fam-pink text-white shadow-puffy-sm" : "bg-muted"
                      }`}
                    >
                      {m.displayName}
                    </button>
                  ))}
              </div>
              {otherUsers.length > 0 && (
                <>
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-muted-foreground">
                    {t("chat.otherUsers")}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {otherUsers.map((u) => (
                      <button
                        key={u.uid}
                        onClick={() => setGMembers((g) => (g.includes(u.uid) ? g.filter((x) => x !== u.uid) : [...g, u.uid]))}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          gMembers.includes(u.uid) ? "bg-fam-pink text-white shadow-puffy-sm" : "bg-muted"
                        }`}
                      >
                        {u.displayName}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          <Button size="lg" className="w-full" disabled={!gName.trim() || gMembers.length === 0 || creating} loading={creating} onClick={createGroup}>
            {t("common.create")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
