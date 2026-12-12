"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, Mic, Send, X } from "lucide-react";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { useI18n } from "@/lib/i18n";

// Path yang boleh dibuka lewat perintah [[PERGI:/path]] — whitelist supaya
// asisten tidak bisa mengarahkan ke path sembarangan.
const NAV_OK = new Set([
  "/home",
  "/albums",
  "/editor",
  "/chat",
  "/voice",
  "/calendar",
  "/activities",
  "/notifications",
  "/profile",
  "/settings",
  "/kelurahan",
]);

const NAV_KEY: Record<string, string> = {
  "/home": "nav.home",
  "/albums": "nav.albums",
  "/chat": "nav.chat",
  "/voice": "nav.voice",
  "/calendar": "nav.calendar",
  "/activities": "nav.activities",
  "/notifications": "nav.notifications",
  "/profile": "nav.profile",
  "/settings": "nav.settings",
  "/kelurahan": "nav.kelurahan",
};

const NAV_LABEL_FALLBACK: Record<string, string> = { "/editor": "Editor" };

// Antarmuka minimal Web Speech API — tidak ada di lib.dom standar.
interface RecogLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

type Action = { type: "nav"; href: string; label: string };
type Msg = { role: "user" | "model"; text: string; error?: boolean; actions?: Action[] };

// Ambil perintah [[PERGI:/path]] dari jawaban model — token dibuang dari
// teks tampil dan jadi tombol navigasi.
function parseActions(text: string, t: (k: string) => string): { clean: string; actions: Action[] } {
  const actions: Action[] = [];
  const clean = text
    .replace(/\[\[([^\]]+)\]\]/g, (_, inner: string) => {
      const p = inner.trim().split(":");
      if (p[0] === "PERGI" && NAV_OK.has(p[1]) && actions.length < 2) {
        const key = NAV_KEY[p[1]];
        const label = key ? t(key) : (NAV_LABEL_FALLBACK[p[1]] ?? p[1]);
        actions.push({ type: "nav", href: p[1], label });
      }
      return "";
    })
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { clean, actions };
}

export function AssistantChat() {
  const { profile } = useAuth();
  const { family, members, myRole } = useFamily();
  const { t, locale } = useI18n();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<RecogLike | null>(null);
  const ctxRef = useRef<string | null>(null);

  const chips = [t("assistant.chip1"), t("assistant.chip2"), t("assistant.chip3"), t("assistant.chip4")];
  const tStr = (k: string) => t(k as Parameters<typeof t>[0]);
  const canVoice =
    typeof window !== "undefined" &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ??
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs, busy]);

  function buildContext() {
    if (ctxRef.current) return ctxRef.current;
    let ctx = `Nama pengguna: ${profile?.displayName ?? "?"}. Bahasa UI: ${locale}.`;
    if (family) {
      ctx += ` Keluarga aktif: "${family.name}" (${members.length} anggota, peran saya: ${myRole ?? "member"}).`;
    } else {
      ctx += " Pengguna belum masuk keluarga.";
    }
    ctxRef.current = ctx;
    return ctx;
  }

  async function send(text?: string) {
    const msg = (text ?? input).trim();
    if (!msg || busy) return;
    const history = msgs.slice(-12).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: "user", text: msg }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...history, { role: "user", text: msg }],
          context: buildContext(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
      const raw = data.reply || data.error || t("assistant.busy");
      const parsed = data.reply ? parseActions(raw, tStr) : { clean: raw, actions: [] };
      setMsgs((m) => [...m, { role: "model", text: parsed.clean, error: !data.reply, actions: parsed.actions }]);
      const nav = parsed.actions.find((a) => a.type === "nav");
      if (nav) router.push(nav.href);
    } catch {
      setMsgs((m) => [...m, { role: "model", text: t("assistant.offline"), error: true }]);
    } finally {
      setBusy(false);
    }
  }

  // Input suara (Web Speech API) — otomatis kirim setelah selesai bicara.
  function toggleVoice() {
    if (!canVoice || busy) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    try {
      const w = window as unknown as Record<string, new () => RecogLike>;
      const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
      const rec = new R();
      rec.lang = locale === "en" ? "en-US" : "id-ID";
      rec.interimResults = false;
      rec.onresult = (e) => {
        const text = Array.from(e.results)
          .map((r) => r[0].transcript)
          .join(" ")
          .trim();
        if (text) send(text);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      // mic tidak wajib didukung
    }
  }

  function salin(text: string, i: number) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(i);
      setTimeout(() => setCopied((c) => (c === i ? null : c)), 1500);
    });
  }

  return (
    <>
      {/* Tombol mengambang — paw kucing Dursel */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t("assistant.open")}
        className="btn-puffy fixed right-4 z-[80] h-12 w-12 rounded-full text-xl md:right-6"
        style={{ bottom: "calc(88px + env(safe-area-inset-bottom))" }}
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <img src="/cats/cat-paw.png" alt="" className="h-7 w-7 rounded-full object-cover" />
        )}
      </button>

      {open && (
        <div
          className="card-3d fixed right-4 z-[80] flex h-[28rem] max-h-[70dvh] w-[21rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden md:right-6"
          style={{ bottom: "calc(148px + env(safe-area-inset-bottom))" }}
        >
          {/* Header */}
          <div className="flex items-center gap-2.5 bg-gradient-to-r from-fam-pink to-fam-purple px-4 py-3 text-white">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-white/25">
              <img src="/cats/cat-gray.png" alt="" className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight">Dursel</p>
              <p className="text-[11px] text-white/80">{t("assistant.subtitle")}</p>
            </div>
          </div>

          {/* Pesan */}
          <div ref={listRef} className="scrollbar-cute flex-1 space-y-2.5 overflow-y-auto bg-muted/40 px-3 py-3">
            <div className="card-3d max-w-[85%] rounded-2xl rounded-bl-md px-3 py-2 text-sm">
              {t("assistant.greeting")}
            </div>
            {msgs.map((m, i) =>
              m.role === "user" ? (
                <div
                  key={i}
                  className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-r from-fam-pink to-fam-purple px-3 py-2 text-sm text-white shadow-sm"
                >
                  {m.text}
                </div>
              ) : (
                <div
                  key={i}
                  className={`card-3d max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-md px-3 py-2 text-sm ${
                    m.error ? "!bg-red-50 !text-red-600 dark:!bg-red-950/40" : ""
                  }`}
                >
                  {m.text}
                  {m.actions?.map((a, j) => (
                    <button
                      key={j}
                      onClick={() => router.push(a.href)}
                      className="mt-1.5 flex w-full items-center gap-1.5 rounded-xl border border-fam-pink/40 bg-fam-softpink/60 px-2.5 py-1.5 text-left text-xs font-bold text-fam-ink transition hover:bg-fam-softpink dark:text-foreground"
                    >
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                      {t("assistant.goto")} {a.label}
                    </button>
                  ))}
                  {!m.error && (
                    <button
                      onClick={() => salin(m.text, i)}
                      className="mt-1.5 flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-fam-purple"
                    >
                      {copied === i ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied === i ? t("assistant.copied") : t("assistant.copy")}
                    </button>
                  )}
                </div>
              )
            )}
            {busy && (
              <div className="card-3d flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md px-3 py-2.5">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-fam-pink [animation-delay:0ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-fam-purple [animation-delay:150ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-fam-pink [animation-delay:300ms]" />
              </div>
            )}
            {!msgs.length && !busy && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {chips.map((c) => (
                  <button
                    key={c}
                    onClick={() => send(c)}
                    className="rounded-full border border-fam-pink/40 bg-fam-softpink/60 px-3 py-1.5 text-xs font-semibold text-fam-ink transition hover:bg-fam-softpink dark:text-foreground"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-center gap-2 border-t border-border bg-card px-3 py-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("ai.placeholder")}
              className="input-soft min-w-0 flex-1 rounded-full py-2"
            />
            {canVoice && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={t("assistant.voice")}
                title={listening ? t("assistant.listening") : t("assistant.voice")}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                  listening
                    ? "animate-pulse bg-red-500 text-white"
                    : "border border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Kirim"
              className="btn-puffy h-9 w-9 shrink-0 rounded-full"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
