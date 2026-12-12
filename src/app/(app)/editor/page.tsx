"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FRAMES, frameById } from "@/features/editor/frames";
import { useAuth } from "@/features/auth/auth-context";
import { useFamily } from "@/features/family/family-context";
import { saveEditedPhoto } from "@/features/albums/album-service";
import { getFirebase } from "@/lib/firebase/client";
import { paths } from "@/lib/services/paths";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils/cn";
import { Download, ImagePlus, RotateCw, Save, Type } from "lucide-react";
import { randomId } from "@/lib/utils/id";
import type { Album } from "@/lib/types";

const W = 1080;

interface TextLayer { id: string; text: string; x: number; y: number; size: number; color: string }
interface StickerLayer { id: string; emoji: string; x: number; y: number; size: number }
type Sel = { kind: "image" | "text" | "sticker"; id?: string } | null;

const FILTERS: { id: string; name: string; css: string }[] = [
  { id: "none", name: "Normal", css: "" },
  { id: "warm", name: "Hangat", css: "sepia(0.3) saturate(1.25)" },
  { id: "blush", name: "Blush", css: "saturate(1.4) hue-rotate(-8deg) brightness(1.05)" },
  { id: "dreamy", name: "Dreamy", css: "brightness(1.12) saturate(1.15) contrast(0.92)" },
  { id: "bw", name: "B&W", css: "grayscale(1)" },
  { id: "vintage", name: "Vintage", css: "sepia(0.55) contrast(0.9) brightness(0.95)" },
  { id: "cool", name: "Dingin", css: "hue-rotate(15deg) saturate(1.1)" },
];

const STICKER_EMOJIS = ["💖", "⭐", "🌸", "🎀", "🧸", "☁️", "🌈", "🍓", "🦋", "🎂", "🥰", "✨", "🌷", "🍡", "💌", "🪩"];

function EditorInner() {
  const params = useSearchParams();
  const { firebaseUser, profile } = useAuth();
  const { family } = useFamily();
  const { t } = useI18n();
  const { toast } = useToast();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 });
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [filterId, setFilterId] = useState("none");
  const [frameId, setFrameId] = useState("photobooth");
  const [bg, setBg] = useState("#FFF8F2");
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [stickers, setStickers] = useState<StickerLayer[]>([]);
  const [sel, setSel] = useState<Sel>({ kind: "image" });
  const [tab, setTab] = useState<"frame" | "adjust" | "filters" | "text" | "stickers" | "bg">("frame");
  const [newText, setNewText] = useState("");
  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumId, setAlbumId] = useState(params.get("album") ?? "");
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ kind: string; id?: string; sx: number; sy: number; ox: number; oy: number } | null>(null);

  // load albums for save target
  useEffect(() => {
    const fb = getFirebase();
    if (!fb || !family) return;
    getDocs(query(collection(fb.db, paths.albums(family.id)), orderBy("createdAt", "desc"))).then((s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Album);
      setAlbums(list);
      if (!albumId && list.length) setAlbumId(list[0].id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family]);

  const loadImage = async (f: File) => {
    let blob: Blob = f;
    const isHeic = /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
    if (isHeic) {
      try {
        // Foto iPhone berformat HEIC tidak bisa didecode <img> — konversi dulu.
        const heic2any = (await import("heic2any")).default;
        const out = await heic2any({ blob: f, toType: "image/jpeg", quality: 0.92 });
        blob = Array.isArray(out) ? out[0] : out;
      } catch {
        toast("Foto HEIC tidak bisa dikonversi — coba foto lain", "error");
        return;
      }
    } else if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type)) {
      toast("Format harus JPG, PNG, WebP, GIF, atau HEIC.", "error");
      return;
    }
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      setImg(image);
      setPos({ x: 0.5, y: 0.5 });
      setScale(1);
      setRotation(0);
    };
    image.onerror = () => toast("Foto tidak bisa dibuka — coba file lain", "error");
    image.src = url;
  };

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, forExport = false) => {
      const frame = frameById(frameId);
      ctx.save();
      ctx.clearRect(0, 0, W, W);
      // backdrop
      ctx.fillStyle = frame.bg ?? bg;
      ctx.fillRect(0, 0, W, W);
      const inset = frame.inset * W;
      const [px, py, iw, ih] = frame.inner ? frame.inner(W, W) : [inset, inset, W - inset * 2, W - inset * 2];
      if (img) {
        // clip to inner region
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, iw, ih);
        ctx.clip();
        const fx = frameById(filterIdSafe(filterId)) ? FILTERS.find((f) => f.id === filterId)?.css ?? "" : "";
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) ${fx}`;
        const cx = px + pos.x * iw;
        const cy = py + pos.y * ih;
        ctx.translate(cx, cy);
        ctx.rotate((rotation * Math.PI) / 180);
        const base = Math.max(iw / img.width, ih / img.height) * scale;
        ctx.drawImage(img, (-img.width * base) / 2, (-img.height * base) / 2, img.width * base, img.height * base);
        ctx.restore();
      } else if (!forExport) {
        ctx.save();
        ctx.fillStyle = "rgba(73,58,74,0.08)";
        ctx.fillRect(px, py, iw, ih);
        ctx.fillStyle = "rgba(73,58,74,0.45)";
        ctx.font = `700 ${W * 0.035}px Nunito, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillText(t("editor.upload"), W / 2, W / 2);
        ctx.restore();
      }
      // stickers + text (above photo, below frame)
      for (const s of stickers) {
        ctx.font = `${s.size}px serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s.emoji, s.x * W, s.y * W);
      }
      for (const tx of texts) {
        ctx.font = `800 ${tx.size}px Nunito, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = tx.size / 8;
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.strokeText(tx.text, tx.x * W, tx.y * W);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x * W, tx.y * W);
      }
      frame.draw(ctx, W, W);
      // selection outline in preview
      if (!forExport && sel && sel.kind !== "image") {
        const layer = sel.kind === "text" ? texts.find((x) => x.id === sel.id) : stickers.find((x) => x.id === sel.id);
        if (layer) {
          ctx.save();
          ctx.strokeStyle = "#B69AE8";
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 3;
          const r = sel.kind === "text" ? (layer as TextLayer).size : (layer as StickerLayer).size;
          ctx.strokeRect(layer.x * W - r, layer.y * W - r * 0.7, r * 2, r * 1.4);
          ctx.restore();
        }
      }
      ctx.restore();
    },
    [img, pos, scale, rotation, brightness, contrast, saturate, filterId, frameId, bg, texts, stickers, sel, t]
  );

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) draw(ctx);
  }, [draw]);

  const toLocal = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
  };

  const hitTest = (x: number, y: number): NonNullable<Sel> => {
    for (let i = stickers.length - 1; i >= 0; i--) {
      const s = stickers[i];
      if (Math.abs(x - s.x) * W < s.size * 0.7 && Math.abs(y - s.y) * W < s.size * 0.7)
        return { kind: "sticker", id: s.id };
    }
    for (let i = texts.length - 1; i >= 0; i--) {
      const tx = texts[i];
      if (Math.abs(x - tx.x) * W < Math.max(tx.size * 2, tx.text.length * tx.size * 0.35) && Math.abs(y - tx.y) * W < tx.size)
        return { kind: "text", id: tx.id };
    }
    return { kind: "image" };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const { x, y } = toLocal(e);
    const hit = hitTest(x, y);
    setSel(hit);
    const ox = hit.kind === "image" ? pos.x : hit.kind === "text" ? texts.find((l) => l.id === hit.id)!.x : stickers.find((l) => l.id === hit.id)!.x;
    const oy = hit.kind === "image" ? pos.y : hit.kind === "text" ? texts.find((l) => l.id === hit.id)!.y : stickers.find((l) => l.id === hit.id)!.y;
    drag.current = { kind: hit.kind, id: hit.id, sx: x, sy: y, ox, oy };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const { x, y } = toLocal(e);
    const nx = d.ox + (x - d.sx);
    const ny = d.oy + (y - d.sy);
    if (d.kind === "image") setPos({ x: nx, y: ny });
    else if (d.kind === "text") setTexts((ts) => ts.map((l) => (l.id === d.id ? { ...l, x: nx, y: ny } : l)));
    else setStickers((ss) => ss.map((l) => (l.id === d.id ? { ...l, x: nx, y: ny } : l)));
  };

  const exportBlob = (type: "image/webp" | "image/png", quality = 0.92): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const c = document.createElement("canvas");
      c.width = c.height = W;
      draw(c.getContext("2d")!, true);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("export failed"))), type, quality);
    });

  const download = async () => {
    const blob = await exportBlob("image/png");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dursel-edit.png";
    a.click();
  };

  const save = async () => {
    if (!family || !firebaseUser || !img) return;
    if (!albumId) {
      toast(t("editor.chooseAlbum"), "error");
      return;
    }
    setSaving(true);
    try {
      const blob = await exportBlob("image/webp", 0.88);
      await saveEditedPhoto(family.id, albumId, firebaseUser.uid, profile?.displayName ?? "", blob, {
        width: W,
        height: W,
        editMeta: { frameId, filterId, brightness, contrast, saturate, rotation },
      });
      toast(t("editor.saved"), "success");
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id: "frame" as const, label: t("editor.frame"), icon: "/cats/cat-orange.png" },
    { id: "adjust" as const, label: t("editor.adjust"), icon: "/cats/cat-gray.png" },
    { id: "filters" as const, label: t("editor.filters"), icon: "/cats/cat-eye.png" },
    { id: "text" as const, label: t("editor.text"), icon: "T" },
    { id: "stickers" as const, label: t("editor.stickers"), icon: "/cats/cat-paw.png" },
    { id: "bg" as const, label: t("editor.background"), icon: "/cats/cat-bow.png" },
  ];

  const cats = [...new Set(FRAMES.map((f) => f.category))];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black">{t("editor.title")}</h1>
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        {/* canvas */}
        <div className="flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={W}
            height={W}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onClick={() => !img && fileRef.current?.click()}
            className="w-full max-w-[560px] cursor-grab touch-none rounded-4xl border border-border shadow-puffy active:cursor-grabbing"
          />
          <div className="flex w-full max-w-[560px] gap-2">
            <Button variant="soft" className="flex-1" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="h-4 w-4" /> {t("editor.upload")}
            </Button>
            <Button variant="soft" className="flex-1" onClick={download} disabled={!img}>
              <Download className="h-4 w-4" /> {t("editor.download")}
            </Button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && loadImage(e.target.files[0])} />
        </div>

        {/* controls */}
        <Card className="flex h-fit flex-col gap-3 p-4">
          <div className="grid grid-cols-3 gap-1.5">
            {TABS.map((tb) => (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id)}
                className={cn(
                  "rounded-2xl px-2 py-2 text-[11px] font-extrabold transition",
                  tab === tb.id ? "bg-gradient-to-r from-fam-pink to-fam-purple text-white shadow-puffy-sm" : "bg-muted text-muted-foreground"
                )}
              >
                {tb.icon.startsWith("/") ? <img src={tb.icon} alt="" className="mr-1 inline h-4 w-4 object-contain" /> : <span className="mr-1">{tb.icon}</span>}{tb.label}
              </button>
            ))}
          </div>

          <div className="max-h-[380px] overflow-y-auto scrollbar-cute">
            {tab === "frame" && (
              <div className="space-y-3">
                {cats.map((c) => (
                  <div key={c}>
                    <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-muted-foreground">{c}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {FRAMES.filter((f) => f.category === c).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setFrameId(f.id)}
                          className={cn(
                            "rounded-full px-3 py-1.5 text-xs font-bold transition",
                            frameId === f.id ? "bg-fam-pink text-white shadow-puffy-sm" : "bg-muted"
                          )}
                        >
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "adjust" && (
              <div className="space-y-4">
                {[
                  [t("editor.zoom"), scale, setScale, 0.5, 4, 0.05],
                  [t("editor.brightness"), brightness, setBrightness, 40, 180, 1],
                  [t("editor.contrast"), contrast, setContrast, 40, 180, 1],
                  [t("editor.saturate"), saturate, setSaturate, 0, 220, 1],
                ].map(([label, val, set, min, max, step]) => (
                  <label key={label as string} className="block text-xs font-extrabold text-muted-foreground">
                    {label as string}
                    <input
                      type="range"
                      min={min as number}
                      max={max as number}
                      step={step as number}
                      value={val as number}
                      onChange={(e) => (set as (n: number) => void)(Number(e.target.value))}
                      className="mt-1 w-full accent-fam-pink"
                    />
                  </label>
                ))}
                <Button variant="soft" size="sm" onClick={() => setRotation((r) => (r + 90) % 360)}>
                  <RotateCw className="h-4 w-4" /> {t("editor.rotate")} 90°
                </Button>
              </div>
            )}

            {tab === "filters" && (
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterId(f.id)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-bold transition",
                      filterId === f.id ? "bg-fam-purple text-white shadow-puffy-sm" : "bg-muted"
                    )}
                  >
                    {f.name}
                  </button>
                ))}
              </div>
            )}

            {tab === "text" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={newText}
                    onChange={(e) => setNewText(e.target.value)}
                    placeholder={t("editor.addText")}
                    className="input-soft flex-1"
                  />
                  <Button
                    size="icon"
                    onClick={() => {
                      if (!newText.trim()) return;
                      const layer = { id: randomId(8), text: newText.trim(), x: 0.5, y: 0.85, size: 52, color: "#493A4A" };
                      setTexts((ts) => [...ts, layer]);
                      setSel({ kind: "text", id: layer.id });
                      setNewText("");
                    }}
                  >
                    <Type className="h-4 w-4" />
                  </Button>
                </div>
                {texts.map((tx) => (
                  <div key={tx.id} className={cn("flex items-center gap-2 rounded-2xl p-2", sel?.id === tx.id && "bg-muted")}>
                    <button className="flex-1 truncate text-left text-sm font-bold" onClick={() => setSel({ kind: "text", id: tx.id })}>
                      {tx.text}
                    </button>
                    <input
                      type="color"
                      value={tx.color}
                      onChange={(e) => setTexts((ts) => ts.map((l) => (l.id === tx.id ? { ...l, color: e.target.value } : l)))}
                      className="h-8 w-8 cursor-pointer rounded-full"
                    />
                    <input
                      type="range" min={24} max={140} value={tx.size}
                      onChange={(e) => setTexts((ts) => ts.map((l) => (l.id === tx.id ? { ...l, size: Number(e.target.value) } : l)))}
                      className="w-20 accent-fam-pink"
                    />
                    <button className="text-red-400" onClick={() => setTexts((ts) => ts.filter((l) => l.id !== tx.id))}>✕</button>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground">Drag teks pada kanvas untuk memindahkan.</p>
              </div>
            )}

            {tab === "stickers" && (
              <div className="space-y-3">
                <div className="grid grid-cols-8 gap-1.5">
                  {STICKER_EMOJIS.map((e) => (
                    <button
                      key={e}
                      onClick={() => {
                        const layer = { id: randomId(8), emoji: e, x: 0.5, y: 0.5, size: 80 };
                        setStickers((s) => [...s, layer]);
                        setSel({ kind: "sticker", id: layer.id });
                      }}
                      className="flex h-10 items-center justify-center rounded-xl bg-muted text-xl transition hover:scale-110"
                    >
                      {e}
                    </button>
                  ))}
                </div>
                {stickers.length > 0 && (
                  <div className="space-y-1">
                    {stickers.map((s) => (
                      <div key={s.id} className={cn("flex items-center gap-2 rounded-2xl p-1.5", sel?.id === s.id && "bg-muted")}>
                        <button className="text-xl" onClick={() => setSel({ kind: "sticker", id: s.id })}>{s.emoji}</button>
                        <input
                          type="range" min={30} max={220} value={s.size}
                          onChange={(e) => setStickers((ss) => ss.map((l) => (l.id === s.id ? { ...l, size: Number(e.target.value) } : l)))}
                          className="flex-1 accent-fam-pink"
                        />
                        <button className="text-red-400" onClick={() => setStickers((ss) => ss.filter((l) => l.id !== s.id))}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === "bg" && (
              <div className="flex flex-wrap gap-2">
                {["#FFF8F2", "#FFE0EC", "#DCCBFF", "#FFC6A8", "#E8F4FF", "#EAF8EE", "#241D29", "#493A4A"].map((c) => (
                  <button
                    key={c}
                    onClick={() => setBg(c)}
                    className={cn("h-10 w-10 rounded-2xl border-2 transition", bg === c ? "border-fam-purple scale-110" : "border-border")}
                    style={{ background: c }}
                  />
                ))}
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-10 w-10 cursor-pointer rounded-2xl" />
              </div>
            )}
          </div>

          <div className="border-t border-border pt-3">
            <select value={albumId} onChange={(e) => setAlbumId(e.target.value)} className="input-soft mb-2 text-sm">
              <option value="">{t("editor.chooseAlbum")}</option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
            <Button size="lg" className="w-full" onClick={save} loading={saving} disabled={!img}>
              <Save className="h-4 w-4" /> {t("editor.save")}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function filterIdSafe(id: string) {
  return FILTERS.some((f) => f.id === id) ? id : "none";
}

export default function EditorPage() {
  return (
    <Suspense>
      <EditorInner />
    </Suspense>
  );
}
