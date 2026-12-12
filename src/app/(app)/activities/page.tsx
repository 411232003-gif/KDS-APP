"use client";

import { useEffect, useRef, useState } from "react";
import { useFamily } from "@/features/family/family-context";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";
import { Copy, ExternalLink, Gamepad2, Plus, Shuffle, Sparkles, X } from "lucide-react";
import QRCode from "react-qr-code";

type Game = "spin" | "tod" | "quiz" | "guess" | "wyr";

const TRUTHS = [
  "Apa kenangan masa kecil yang paling kamu rindukan?",
  "Siapa anggota keluarga yang paling sering kamu chat?",
  "Apa makanan buatan keluarga yang paling kamu suka?",
  "Hal paling memalukan yang pernah terjadi di keluarga?",
  "Kalau bisa liburan bareng keluarga, mau ke mana?",
  "Apa kebiasaan anehmu yang tidak diketahui keluarga?",
];
const DARES = [
  "Tirukan gaya bicara salah satu anggota keluarga!",
  "Kirim stiker paling lucu ke grup keluarga sekarang!",
  "Nyanyikan lagu favoritmu selama 30 detik!",
  "Puji tiga anggota keluarga dengan jujur!",
  "Ceritakan mimpi paling aneh yang pernah kamu alami!",
  "Upload foto jadul kamu ke album keluarga!",
];
const QUIZ = [
  { q: "Siapa yang paling sering bangun paling pagi?", opts: null },
  { q: "Makanan apa yang paling sering ada saat kumpul keluarga?", opts: null },
  { q: "Film keluarga favorit kita?", opts: null },
  { q: "Siapa yang paling hobi foto-foto?", opts: null },
  { q: "Lagu yang paling sering dinyanyikan bareng?", opts: null },
];
const WYR = [
  ["Liburan ke pantai", "Liburan ke gunung"],
  ["Makanan manis selamanya", "Makanan pedas selamanya"],
  ["Nonton film bareng", "Main game bareng"],
  ["Masak di rumah", "Pesan makanan"],
  ["Kumpul pagi-pagi", "Kumpul malam-malam"],
  ["Foto candid", "Foto pose rapi"],
];

const EXTERNAL_GAME_URL = "https://smart-ar-zeta.vercel.app/";

export default function ActivitiesPage() {
  const { members } = useFamily();
  const { t } = useI18n();

  const [game, setGame] = useState<Game | null>(null);
  const [extOpen, setExtOpen] = useState(false);

  const GAMES: { id: Game; icon: string; name: string }[] = [
    { id: "spin", icon: "/cats/cat-bow.png", name: t("games.spin") },
    { id: "tod", icon: "/cats/cat-orange.png", name: t("games.tod") },
    { id: "quiz", icon: "/cats/cat-heart.png", name: t("games.quiz") },
    { id: "guess", icon: "/cats/cat-eye.png", name: t("games.guessWho") },
    { id: "wyr", icon: "/cats/cat-paw.png", name: t("games.wyr") },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black">{t("activities.title")}</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {GAMES.map((g) => (
          <button key={g.id} onClick={() => setGame(g.id)} className="card-3d group p-6 text-center transition hover:-translate-y-1">
            <img
              src={g.icon}
              alt=""
              className="mx-auto h-16 w-16 rounded-full object-cover shadow-puffy-sm transition group-hover:scale-110"
            />
            <p className="mt-2 text-sm font-extrabold">{g.name}</p>
          </button>
        ))}
        {/* Game eksternal (deployment terpisah) */}
        <button onClick={() => setExtOpen(true)} className="card-3d group p-6 text-center transition hover:-translate-y-1">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-fam-pink to-fam-purple text-white shadow-puffy-sm transition group-hover:scale-110">
            <Gamepad2 className="h-8 w-8" />
          </span>
          <p className="mt-2 text-sm font-extrabold">Games Kasatgas</p>
        </button>
      </div>

      <SpinWheel open={game === "spin"} onClose={() => setGame(null)} players={members.map((m) => m.displayName)} />
      <TruthOrDare open={game === "tod"} onClose={() => setGame(null)} />
      <QuizGame open={game === "quiz"} onClose={() => setGame(null)} />
      <GuessWho open={game === "guess"} onClose={() => setGame(null)} players={members.map((m) => m.displayName)} />
      <WouldYouRather open={game === "wyr"} onClose={() => setGame(null)} />
      <AiCard />

      <Modal open={extOpen} onClose={() => setExtOpen(false)} title="Games Kasatgas">
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-2xl bg-white p-3 shadow-puffy-sm">
            <QRCode value={EXTERNAL_GAME_URL} size={180} />
          </div>
          <p className="w-full truncate rounded-xl bg-muted px-3 py-2 text-center text-xs font-bold" title={EXTERNAL_GAME_URL}>
            {EXTERNAL_GAME_URL}
          </p>
          <Button className="w-full" onClick={() => window.open(EXTERNAL_GAME_URL, "_blank", "noopener,noreferrer")}>
            <ExternalLink className="h-4 w-4" /> Main sekarang
          </Button>
          <Button variant="soft" className="w-full" onClick={() => navigator.clipboard?.writeText(EXTERNAL_GAME_URL)}>
            <Copy className="h-4 w-4" /> {t("chat.copyLink")}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            Scan QR untuk membuka di HP lain, atau langsung klik Main sekarang.
          </p>
        </div>
      </Modal>
    </div>
  );
}

function AiCard() {
  const { t } = useI18n();
  const { toast } = useToast();
  
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const ask = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "activity", context: "keluarga kecil, akhir pekan" }),
      });
      if (!res.ok) throw new Error();
      setOut((await res.json()).text);
    } catch {
      toast(t("ai.setup"), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card className="bg-gradient-to-br from-fam-softpink/80 to-fam-lavender/60 dark:from-fam-muted dark:to-fam-muted">
      <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-fam-purple" /> {t("ai.assistant")}</CardTitle>
      <p className="mt-1 text-xs text-muted-foreground">Ide aktivitas keluarga dari AI (opsional)</p>
      <Button variant="soft" size="sm" className="mt-3" onClick={ask} loading={busy}>
        <img src="/cats/cat-eye.png" alt="" className="inline h-4 w-4 object-contain" /> {t("ai.caption")}
      </Button>
      {out && <p className="mt-3 whitespace-pre-line rounded-2xl bg-card/70 p-3 text-sm">{out}</p>}
    </Card>
  );
}

/* ── Spin the Wheel ── */
function SpinWheel({ open, onClose, players }: { open: boolean; onClose: () => void; players: string[] }) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  // Pemain bisa diedit — anggota keluarga jadi bawaan, nama lain bisa ditambah.
  const [names, setNames] = useState<string[]>(players);
  const [newName, setNewName] = useState("");
  const colors = ["#F6A9C7", "#DCCBFF", "#FFC6A8", "#B69AE8", "#FFE0EC", "#FFB3D1"];

  useEffect(() => {
    if (open) {
      setNames(players);
      setNewName("");
      setWinner(null);
      setAngle(0);
      setSpinning(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const addName = () => {
    const n = newName.trim();
    if (n && !names.includes(n)) setNames((ns) => [...ns, n]);
    setNewName("");
  };

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const S = 320, c = S / 2;
    ctx.clearRect(0, 0, S, S);
    if (names.length === 0) {
      ctx.fillStyle = "rgba(73,58,74,0.4)";
      ctx.font = "700 15px Nunito, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Tambahkan nama pemain dulu", c, c);
      return;
    }
    const seg = (Math.PI * 2) / names.length;
    names.forEach((p, i) => {
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.arc(c, c, c - 6, angle + i * seg, angle + (i + 1) * seg);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(angle + i * seg + seg / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fff";
      ctx.font = "700 15px Nunito, sans-serif";
      ctx.fillText(p.slice(0, 12), c - 20, 5);
      ctx.restore();
    });
    // pointer
    ctx.beginPath();
    ctx.moveTo(c - 12, 8);
    ctx.lineTo(c + 12, 8);
    ctx.lineTo(c, 34);
    ctx.fillStyle = "#493A4A";
    ctx.fill();
  }, [angle, names]); // eslint-disable-line react-hooks/exhaustive-deps

  const spin = () => {
    if (spinning || names.length < 2) return;
    setSpinning(true);
    setWinner(null);
    const target = angle + Math.PI * 8 + Math.random() * Math.PI * 2;
    const start = angle;
    const dur = 3200;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const a = start + (target - start) * ease;
      setAngle(a);
      if (p < 1) requestAnimationFrame(tick);
      else {
        setSpinning(false);
        const seg = (Math.PI * 2) / names.length;
        const normalized = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const pointer = (Math.PI * 1.5); // top
        const idx = Math.floor((((pointer - normalized) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / seg);
        setWinner(names[idx]);
      }
    };
    requestAnimationFrame(tick);
  };

  return (
    <Modal open={open} onClose={onClose} title={t("games.spin")}>
      <div className="flex flex-col items-center gap-4">
        <canvas ref={canvasRef} width={320} height={320} className="max-w-full" />
        {winner && <p className="flex animate-pop items-center justify-center gap-2 text-2xl font-black"><img src="/cats/cat-bow.png" alt="" className="h-8 w-8 object-contain" /> {winner}!</p>}
        <Button onClick={spin} loading={spinning} disabled={names.length < 2}>
          {names.length < 2 ? "Butuh ≥2 pemain" : t("games.spin.action")}
        </Button>
        <div className="w-full">
          <div className="mb-2 flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addName()}
              placeholder="Tambah nama pemain…"
              className="input-soft flex-1"
            />
            <Button variant="soft" size="sm" onClick={addName} disabled={!newName.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {names.map((n) => (
              <span key={n} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold">
                {n}
                <button onClick={() => setNames((ns) => ns.filter((x) => x !== n))} aria-label={`Hapus ${n}`} className="text-muted-foreground hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ── Truth or Dare ── */
function TruthOrDare({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [card, setCard] = useState<{ kind: string; text: string } | null>(null);
  useEffect(() => {
    if (open) setCard(null);
  }, [open]);
  const pick = (kind: string) => {
    const arr = kind === "truth" ? TRUTHS : DARES;
    setCard({ kind, text: arr[Math.floor(Math.random() * arr.length)] });
  };
  return (
    <Modal open={open} onClose={onClose} title={t("games.tod")}>
      <div className="flex flex-col items-center gap-4">
        {card ? (
          <div className={cn("w-full animate-pop rounded-4xl p-6 text-center shadow-puffy", card.kind === "truth" ? "bg-fam-lavender/70 dark:bg-fam-muted" : "bg-fam-softpink dark:bg-fam-muted")}>
            <p className="text-xs font-extrabold uppercase tracking-widest text-fam-purple">{card.kind === "truth" ? t("games.truth") : t("games.dare")}</p>
            <p className="mt-3 text-lg font-extrabold">{card.text}</p>
          </div>
        ) : (
          <p className="text-5xl"><img src="/cats/cat-bow.png" alt="" className="mx-auto h-10 w-10 object-contain" /></p>
        )}
        <div className="flex gap-2">
          <Button variant="soft" onClick={() => pick("truth")}><img src="/cats/cat-gray.png" alt="" className="inline h-4 w-4 object-contain" /> {t("games.truth")}</Button>
          <Button onClick={() => pick("dare")}><img src="/cats/cat-orange.png" alt="" className="inline h-4 w-4 object-contain" /> {t("games.dare")}</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ── Family Quiz ── */
function QuizGame({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const { toast } = useToast();
  
  const [questions, setQuestions] = useState<string[]>(QUIZ.map((q) => q.q));
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [name, setName] = useState("");
  useEffect(() => {
    if (open) {
      setQuestions(QUIZ.map((q) => q.q));
      setIdx(0);
      setScores({});
      setName("");
    }
  }, [open]);
  const genAI = async () => {
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "quiz", context: "keluarga Indonesia" }),
      });
      if (!res.ok) throw new Error();
      const text = (await res.json()).text as string;
      const qs = text.split("\n").map((l) => l.split("|")[0]?.trim()).filter(Boolean).slice(0, 6);
      if (qs.length) {
        setQuestions(qs);
        setIdx(0);
      }
    } catch {
      toast(t("ai.setup"), "error");
    }
  };
  return (
    <Modal open={open} onClose={onClose} title={t("games.quiz")}>
      <div className="space-y-4">
        <div className="animate-pop rounded-4xl bg-fam-softpink p-6 text-center dark:bg-fam-muted">
          <p className="text-xs font-extrabold text-fam-purple">#{idx + 1} / {questions.length}</p>
          <p className="mt-2 text-lg font-extrabold">{questions[idx]}</p>
        </div>
        <div className="flex gap-2">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Siapa yang benar?" className="input-soft flex-1" />
          <Button
            variant="soft"
            disabled={!name.trim()}
            onClick={() => {
              setScores((s) => ({ ...s, [name]: (s[name] ?? 0) + 1 }));
              setName("");
              setIdx((i) => Math.min(i + 1, questions.length - 1));
            }}
          >
            +1
          </Button>
        </div>
        {Object.keys(scores).length > 0 && (
          <div className="rounded-2xl bg-muted p-3 text-sm">
            {Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([n, s]) => (
              <p key={n} className="flex items-center gap-1.5 font-bold"><img src="/cats/cat-heart.png" alt="" className="inline h-4 w-4 object-contain" /> {n}: {s}</p>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" onClick={() => setIdx((i) => (i + 1) % questions.length)}>{t("games.next")}</Button>
          <Button variant="soft" className="flex-1" onClick={genAI}><img src="/cats/cat-eye.png" alt="" className="inline h-4 w-4 object-contain" />  AI</Button>
        </div>
      </div>
    </Modal>
  );
}

/* ── Guess Who ── */
function GuessWho({ open, onClose, players }: { open: boolean; onClose: () => void; players: string[] }) {
  const { t } = useI18n();
  const [names, setNames] = useState<string[]>(players);
  const [newName, setNewName] = useState("");
  const [target, setTarget] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const pick = () => {
    setTarget(names.length ? names[Math.floor(Math.random() * names.length)] : null);
    setRevealed(false);
  };
  const addName = () => {
    const n = newName.trim();
    if (n && !names.includes(n)) setNames((ns) => [...ns, n]);
    setNewName("");
  };
  useEffect(() => {
    if (open) {
      setNames(players);
      setNewName("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => {
    if (open) pick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, names.length]);
  return (
    <Modal open={open} onClose={onClose} title={t("games.guessWho")}>
      <div className="flex flex-col items-center gap-4">
        <p className="text-center text-sm text-muted-foreground">
          Semua menutup mata — satu pemain melihat nama, lalu mendeskripsikan tanpa menyebut nama!
        </p>
        <button
          onClick={() => names.length && setRevealed(true)}
          className="flex h-40 w-full items-center justify-center rounded-4xl bg-gradient-to-br from-fam-purple to-fam-pink text-white shadow-puffy"
        >
          {names.length === 0 ? (
            <span className="text-lg font-bold">Tambahkan nama pemain dulu</span>
          ) : revealed ? (
            <span className="animate-pop text-3xl font-black">{target ?? "…"}</span>
          ) : (
            <span className="flex flex-col items-center gap-2 text-lg font-bold"><img src="/cats/cat-eye.png" alt="" className="h-10 w-10 object-contain" /> Ketuk untuk melihat</span>
          )}
        </button>
        <Button variant="soft" onClick={pick} disabled={names.length === 0}><Shuffle className="h-4 w-4" /> Acak ulang</Button>
        <div className="w-full">
          <div className="mb-2 flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addName()}
              placeholder="Tambah nama pemain…"
              className="input-soft flex-1"
            />
            <Button variant="soft" size="sm" onClick={addName} disabled={!newName.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {names.map((n) => (
              <span key={n} className="flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-bold">
                {n}
                <button onClick={() => setNames((ns) => ns.filter((x) => x !== n))} aria-label={`Hapus ${n}`} className="text-muted-foreground hover:text-red-400">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ── Would You Rather ── */
function WouldYouRather({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  const [votes, setVotes] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    if (open) {
      setIdx(0);
      setVotes([0, 0]);
    }
  }, [open]);
  const pair = WYR[idx % WYR.length];
  return (
    <Modal open={open} onClose={onClose} title={t("games.wyr")}>
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <button
            key={i}
            onClick={() => setVotes((v) => (i === 0 ? [v[0] + 1, v[1]] : [v[0], v[1] + 1]))}
            className={cn(
              "w-full rounded-4xl p-6 text-center font-extrabold shadow-puffy-sm transition hover:scale-[1.02]",
              i === 0 ? "bg-fam-softpink dark:bg-fam-muted" : "bg-fam-lavender/70 dark:bg-fam-muted"
            )}
          >
            {pair[i]}
            {(votes[0] + votes[1]) > 0 && (
              <span className="mt-2 block text-xs font-black text-fam-purple">
                {Math.round((votes[i as 0 | 1] / (votes[0] + votes[1])) * 100)}% ({votes[i as 0 | 1]})
              </span>
            )}
          </button>
        ))}
        <Button variant="soft" className="w-full" onClick={() => { setIdx((i) => i + 1); setVotes([0, 0]); }}>
          {t("games.next")} →
        </Button>
      </div>
    </Modal>
  );
}
