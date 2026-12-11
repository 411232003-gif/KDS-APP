/**
 * Frame templates rendered directly on canvas.
 * Each frame draws a decorative border/overlay inside a w×h canvas.
 */

export interface FrameDef {
  id: string;
  name: string;
  category: string;
  /** inner inset ratio — the photo is drawn inside this region */
  inset: number;
  /** optional custom photo rect [x, y, w, h] — overrides inset for asymmetric layouts */
  inner?: (w: number, h: number) => [number, number, number, number];
  /** canvas background behind the photo (null = transparent) */
  bg: string | null;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

const CREAM = "#F6EFDF";

function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
  ctx.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
  ctx.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0);
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
  ctx.fill();
  ctx.restore();
}

function sprocketCol(ctx: CanvasRenderingContext2D, x: number, w: number, h: number) {
  const sw = w * 0.028;
  const sh = w * 0.05;
  const step = sh * 1.9;
  ctx.save();
  ctx.fillStyle = "#EDE8DC";
  for (let y = h * 0.09; y + sh < h * 0.91; y += step) {
    ctx.beginPath();
    ctx.roundRect(x - sw / 2, y, sw, sh, sw * 0.28);
    ctx.fill();
  }
  ctx.restore();
}

function binderClip(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  // black binder clip with wire handles
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#1b1b1f";
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.15);
  ctx.lineTo(s, s * 0.15);
  ctx.lineTo(s * 0.72, s);
  ctx.lineTo(-s * 0.72, s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#d8d8de";
  ctx.lineWidth = s * 0.09;
  ctx.beginPath();
  ctx.arc(-s * 0.42, -s * 0.35, s * 0.34, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(s * 0.42, -s * 0.35, s * 0.34, Math.PI * 1.1, Math.PI * 2.1);
  ctx.stroke();
  ctx.restore();
}

export const FRAMES: FrameDef[] = [
  {
    id: "none", name: "Tanpa bingkai", category: "Minimal", inset: 0, bg: null,
    draw: () => {},
  },
  {
    // Referensi: polaroid ditindih pin merah
    id: "polaroid-pin", name: "Polaroid Pin", category: "Klasik", inset: 0,
    bg: "#FFFFFF",
    inner: (w, h) => [w * 0.09, h * 0.11, w * 0.82, w * 0.82],
    draw: (ctx, w, h) => {
      const [x, y, iw, ih] = [w * 0.09, h * 0.11, w * 0.82, w * 0.82];
      // subtle shadow + hairline around the photo plate
      ctx.save();
      ctx.strokeStyle = "rgba(73,58,74,0.18)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 1, y - 1, iw + 2, ih + 2);
      ctx.restore();
      // handwriting caption on the bottom band
      ctx.save();
      ctx.fillStyle = "#5a4756";
      ctx.font = `italic 700 ${Math.round(w * 0.036)}px Nunito, Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("kenangan kecil ♡ dursel", w / 2, h - h * 0.035);
      ctx.restore();
      // red pushpin at top center
      const px = w / 2, py = h * 0.055, r = w * 0.034;
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.ellipse(px + r * 0.35, py + r * 0.9, r * 0.9, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
      g.addColorStop(0, "#ff7d7d");
      g.addColorStop(0.55, "#e8342f");
      g.addColorStop(1, "#a01515");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.arc(px - r * 0.32, py - r * 0.38, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  },
  {
    // Referensi: strip film 35mm digantung dengan binder clip
    id: "film-strip", name: "Strip Film", category: "Photobooth", inset: 0,
    bg: "#26262b",
    inner: (w, h) => [w * 0.17, h * 0.10, w * 0.66, w * 0.78],
    draw: (ctx, w, h) => {
      // film perforations on both side bands
      sprocketCol(ctx, w * 0.075, w, h);
      sprocketCol(ctx, w * 0.925, w, h);
      // thin frame line around the photo plate
      ctx.save();
      ctx.strokeStyle = "rgba(237,232,220,0.55)";
      ctx.lineWidth = w * 0.006;
      ctx.strokeRect(w * 0.17 - w * 0.02, h * 0.10 - w * 0.02, w * 0.66 + w * 0.04, w * 0.78 + w * 0.04);
      ctx.restore();
      // rope across the very top + two binder clips holding the strip
      ctx.save();
      ctx.strokeStyle = "#8a6a45";
      ctx.lineWidth = w * 0.012;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.035);
      ctx.quadraticCurveTo(w / 2, h * 0.02, w, h * 0.035);
      ctx.stroke();
      ctx.restore();
      binderClip(ctx, w * 0.27, h * 0.045, w * 0.035);
      binderClip(ctx, w * 0.73, h * 0.045, w * 0.035);
      // tiny caption like film edge print
      ctx.save();
      ctx.fillStyle = "rgba(237,232,220,0.6)";
      ctx.font = `600 ${Math.round(w * 0.02)}px Nunito, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("DURSEL · 35MM", w / 2, h * 0.055);
      ctx.restore();
    },
  },
  {
    // Referensi: photobooth strip ala koran — judul besar + tiket di bawah
    id: "photobooth", name: "Photobooth Koran", category: "Photobooth", inset: 0,
    bg: CREAM,
    inner: (w, h) => [w * 0.09, h * 0.245, w * 0.82, h * 0.42],
    draw: (ctx, w, h) => {
      const inkC = "#171512";
      const px = (v: number) => Math.round(v);
      // ── header ──
      ctx.save();
      ctx.fillStyle = inkC;
      ctx.textAlign = "center";
      ctx.font = `600 ${px(w * 0.02)}px Georgia, serif`;
      const track = (txt: string, cx: number, cy: number, ls: number) => {
        // manual letter-spacing
        const chars = txt.split("");
        const widths = chars.map((c) => ctx.measureText(c).width + ls);
        let cx0 = cx - widths.reduce((a, b) => a + b, 0) / 2;
        chars.forEach((c, i) => { ctx.fillText(c, cx0 + widths[i] / 2, cy); cx0 += widths[i]; });
      };
      track("CAPTURED IN DURI SELATAN", w / 2, h * 0.028, w * 0.006);
      // big serif masthead
      ctx.font = `900 ${px(w * 0.115)}px Georgia, "Times New Roman", serif`;
      ctx.fillText("DURSEL", w / 2, h * 0.125);
      ctx.font = `600 ${px(w * 0.02)}px Georgia, serif`;
      track("LOCAL STORY    ✦    HAL-HAL KECIL    ✦    SINCE 2025", w / 2, h * 0.163, w * 0.004);
      // rules
      ctx.fillRect(w * 0.06, h * 0.185, w * 0.88, w * 0.008);
      ctx.fillRect(w * 0.06, h * 0.196, w * 0.88, w * 0.0025);
      ctx.restore();
      // thin black border around the photo plate (like ref)
      ctx.save();
      ctx.strokeStyle = inkC;
      ctx.lineWidth = w * 0.008;
      ctx.strokeRect(w * 0.09 - w * 0.012, h * 0.245 - w * 0.012, w * 0.82 + w * 0.024, h * 0.42 + w * 0.024);
      ctx.restore();
      // serial number strip under photo
      ctx.save();
      ctx.fillStyle = inkC;
      ctx.fillRect(w * 0.09, h * 0.665 + w * 0.012, w * 0.82, h * 0.032);
      ctx.fillStyle = CREAM;
      ctx.font = `600 ${px(w * 0.021)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("2 0 2 5 0 9 1 9 9 8", w / 2, h * 0.688 + w * 0.012);
      ctx.restore();
      // italic caption left + big year right
      ctx.save();
      ctx.fillStyle = inkC;
      ctx.textAlign = "left";
      ctx.font = `italic 600 ${px(w * 0.022)}px Georgia, serif`;
      ctx.fillText("In a corner of Duri Selatan,", w * 0.09, h * 0.755);
      ctx.fillText("this moment is neatly", w * 0.09, h * 0.785);
      ctx.fillText("captured in a single frame.", w * 0.09, h * 0.815);
      ctx.font = `900 ${px(w * 0.095)}px Georgia, serif`;
      ctx.textAlign = "right";
      ctx.fillText("2025", w * 0.91, h * 0.81);
      sparkle(ctx, w * 0.5, h * 0.83, w * 0.02, inkC);
      ctx.restore();
      // ticket stub
      ctx.save();
      ctx.fillStyle = inkC;
      ctx.fillRect(w * 0.06, h * 0.885, w * 0.88, h * 0.05);
      ctx.fillStyle = CREAM;
      ctx.font = `italic 700 ${px(w * 0.028)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillText("TIKET DURSEL", w / 2, h * 0.919);
      ctx.fillStyle = inkC;
      ctx.font = `600 ${px(w * 0.017)}px Georgia, serif`;
      ctx.fillText("DP STUDIO   ✪   0 123 456 78   ✪   PHOTO BOOTH", w / 2, h * 0.962);
      ctx.fillRect(w * 0.06, h * 0.868, w * 0.88, w * 0.003);
      ctx.fillRect(w * 0.06, h * 0.985, w * 0.88, w * 0.003);
      ctx.restore();
    },
  },
  {
    // Referensi: kartu ID / lanyard biru tua
    id: "id-card", name: "Kartu Anggota", category: "Photobooth", inset: 0,
    bg: "#0d1f4a",
    inner: (w, h) => [w * 0.17, h * 0.21, w * 0.66, w * 0.62],
    draw: (ctx, w, h) => {
      // diagonal sheen bands in margins
      ctx.save();
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = "#5b8cff";
      ctx.beginPath();
      ctx.moveTo(w * 0.6, 0); ctx.lineTo(w * 0.75, 0); ctx.lineTo(w * 0.2, h); ctx.lineTo(w * 0.05, h);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.92, 0); ctx.lineTo(w, 0); ctx.lineTo(w * 0.45, h); ctx.lineTo(w * 0.37, h);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      // lanyard straps converging above the photo
      ctx.save();
      ctx.fillStyle = "rgba(240,244,255,0.92)";
      ctx.translate(w / 2, 0);
      ctx.rotate(-0.32);
      ctx.fillRect(-w * 0.018, -h * 0.02, w * 0.036, h * 0.22);
      ctx.rotate(0.64);
      ctx.fillRect(-w * 0.018, -h * 0.02, w * 0.036, h * 0.22);
      ctx.restore();
      // slot hole above the photo
      ctx.save();
      ctx.fillStyle = "#0a1530";
      ctx.strokeStyle = "rgba(240,244,255,0.9)";
      ctx.lineWidth = w * 0.008;
      ctx.beginPath();
      ctx.roundRect(w / 2 - w * 0.05, h * 0.155, w * 0.1, h * 0.022, w * 0.01);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      // brand top-left + sparkle top-right
      ctx.save();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "left";
      ctx.font = `900 ${Math.round(w * 0.03)}px Nunito, sans-serif`;
      ctx.fillText("DURSEL", w * 0.07, h * 0.055);
      ctx.font = `600 ${Math.round(w * 0.016)}px Nunito, sans-serif`;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillText("KELUARGA DURI SELATAN", w * 0.07, h * 0.082);
      sparkle(ctx, w * 0.9, h * 0.06, w * 0.028, "#fff");
      ctx.restore();
      // white inner border of the photo plate
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = w * 0.012;
      ctx.beginPath();
      ctx.roundRect(w * 0.17 - w * 0.018, h * 0.21 - w * 0.018, w * 0.66 + w * 0.036, w * 0.62 + w * 0.036, w * 0.02);
      ctx.stroke();
      ctx.restore();
      // bold statement text
      ctx.save();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = `900 ${Math.round(w * 0.036)}px Nunito, sans-serif`;
      ctx.fillText("AKU SIAP MEMBUKA", w / 2, h * 0.885);
      ctx.fillText("KENANGAN TERBAIKKU.", w / 2, h * 0.925);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = w * 0.004;
      ctx.beginPath();
      ctx.roundRect(w * 0.24, h * 0.945, w * 0.52, h * 0.035, w * 0.017);
      ctx.stroke();
      ctx.font = `600 ${Math.round(w * 0.017)}px Nunito, sans-serif`;
      ctx.fillText("hal-hal kecil bersama dursel", w / 2, h * 0.97);
      ctx.restore();
    },
  },
  {
    // Referensi: poster dengan lengkung besar + tipografi serif
    id: "poster-curve", name: "Poster Lengkung", category: "Poster", inset: 0,
    bg: "#F4F0E8",
    inner: (w, h) => [w * 0.34, h * 0.05, w * 0.61, w * 0.61],
    draw: (ctx, w, h) => {
      const inkC = "#1c1a17";
      // photo plate hairline
      ctx.save();
      ctx.strokeStyle = "rgba(28,26,23,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.34, h * 0.05, w * 0.61, w * 0.61);
      ctx.restore();
      // giant sweeping arc covering the bottom-left (like Launchpad poster)
      ctx.save();
      ctx.beginPath();
      ctx.arc(w * -0.18, h * 1.02, w * 0.98, Math.PI, Math.PI * 2);
      ctx.lineTo(w * 0.8, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = "#F4F0E8";
      ctx.fill();
      ctx.strokeStyle = inkC;
      ctx.lineWidth = w * 0.0035;
      ctx.stroke();
      ctx.restore();
      // serif text column (left of photo, above the arc)
      ctx.save();
      ctx.fillStyle = inkC;
      ctx.textAlign = "left";
      ctx.font = `600 ${Math.round(w * 0.019)}px Georgia, serif`;
      const ls = (txt: string, cx: number, cy: number, sp: number) => {
        const chars = txt.split("");
        let x = cx;
        chars.forEach((c) => { ctx.fillText(c, x, cy); x += ctx.measureText(c).width + sp; });
      };
      ls("SEBUAH MOMEN", w * 0.06, h * 0.11, w * 0.004);
      ls("KECIL DARI", w * 0.06, h * 0.145, w * 0.004);
      ls("DUNIA KITA:", w * 0.06, h * 0.18, w * 0.004);
      ctx.font = `italic 700 ${Math.round(w * 0.055)}px Georgia, serif`;
      ctx.fillText("Kenangan", w * 0.07, h * 0.8);
      ctx.fillText("Kecil", w * 0.07, h * 0.87);
      ctx.font = `900 ${Math.round(w * 0.024)}px Nunito, sans-serif`;
      ctx.fillText("DURSEL", w * 0.07, h * 0.94);
      ctx.font = `600 ${Math.round(w * 0.014)}px Nunito, sans-serif`;
      ctx.fillText("A MOMENT COLLECTION", w * 0.07, h * 0.965);
      sparkle(ctx, w * 0.3, h * 0.9, w * 0.018, inkC);
      ctx.restore();
    },
  },
  {
    // Bonus: tiket emas — tetap cocok untuk mode cowok (hitam+emas)
    id: "ticket-gold", name: "Tiket Emas", category: "Poster", inset: 0,
    bg: "#12101c",
    inner: (w, h) => [w * 0.08, h * 0.13, w * 0.84, w * 0.62],
    draw: (ctx, w, h) => {
      const GOLD = "#f0c75e";
      // dashed perforation between photo and stub
      ctx.save();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = w * 0.006;
      ctx.setLineDash([w * 0.02, w * 0.014]);
      ctx.beginPath();
      ctx.moveTo(w * 0.05, h * 0.80);
      ctx.lineTo(w * 0.95, h * 0.80);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // ticket notches
      ctx.save();
      ctx.fillStyle = "#12101c";
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = w * 0.005;
      [[w * 0.08], [w * 0.92]].forEach(([nx]) => {
        ctx.beginPath();
        ctx.arc(nx, h * 0.80, w * 0.028, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      // gold double border around photo
      ctx.save();
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = w * 0.008;
      ctx.strokeRect(w * 0.08 - w * 0.012, h * 0.13 - w * 0.012, w * 0.84 + w * 0.024, w * 0.62 + w * 0.024);
      ctx.lineWidth = w * 0.003;
      ctx.strokeRect(w * 0.08 - w * 0.03, h * 0.13 - w * 0.03, w * 0.84 + w * 0.06, w * 0.62 + w * 0.06);
      ctx.restore();
      // stub text
      ctx.save();
      ctx.fillStyle = GOLD;
      ctx.textAlign = "center";
      ctx.font = `600 ${Math.round(w * 0.02)}px Georgia, serif`;
      const trk = (txt: string, cy: number, sp: number) => {
        const chars = txt.split("");
        const ws = chars.map((c) => ctx.measureText(c).width + sp);
        let x = w / 2 - ws.reduce((a, b) => a + b, 0) / 2;
        chars.forEach((c, i) => { ctx.fillText(c, x + ws[i] / 2, cy); x += ws[i]; });
      };
      trk("TIKET MASUK", h * 0.85, w * 0.01);
      ctx.font = `900 ${Math.round(w * 0.062)}px Georgia, serif`;
      ctx.fillText("DURSEL", w / 2, h * 0.915);
      ctx.font = `600 ${Math.round(w * 0.017)}px Georgia, serif`;
      trk("ADMIT ONE · PHOTO BOOTH · 2025", h * 0.955, w * 0.004);
      sparkle(ctx, w * 0.1, h * 0.9, w * 0.02, GOLD);
      sparkle(ctx, w * 0.9, h * 0.9, w * 0.02, GOLD);
      ctx.restore();
    },
  },
];

export function frameById(id: string): FrameDef {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}
