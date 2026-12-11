/**
 * Original frame templates rendered directly on canvas.
 * Each frame draws a decorative border/overlay inside a w×h canvas.
 */

export interface FrameDef {
  id: string;
  name: string;
  category: string;
  /** inner inset ratio — the photo is drawn inside this region */
  inset: number;
  /** canvas background behind the photo (null = transparent) */
  bg: string | null;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

const PINK = "#F6A9C7";
const SOFT = "#FFE0EC";
const LAV = "#DCCBFF";
const PURP = "#B69AE8";
const PEACH = "#FFC6A8";
const CREAM = "#FFF8F2";
const INK = "#493A4A";

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 24, s / 24);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-12, -4, -6, -14, 0, -7);
  ctx.bezierCurveTo(6, -14, 12, -4, 0, 8);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, r * 0.55, r * 0.32, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.restore();
}

function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -w / 6, w, w / 3);
  ctx.restore();
}

function borderRect(ctx: CanvasRenderingContext2D, inset: number, w: number, h: number, lw: number, color: string, radius = 0) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  if (radius) {
    ctx.beginPath();
    ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, radius);
    ctx.stroke();
  } else {
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  ctx.restore();
}

function scatter(ctx: CanvasRenderingContext2D, w: number, h: number, inset: number, fn: (x: number, y: number, i: number) => void, count = 14) {
  // deterministic positions along the border band
  const band = inset * 0.9;
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const side = i % 4;
    const jitter = ((i * 7919) % 100) / 100;
    let x = 0, y = 0;
    if (side === 0) { x = t * w; y = band / 2 + jitter * band * 0.4; }
    if (side === 1) { x = w - band / 2 - jitter * band * 0.4; y = t * h; }
    if (side === 2) { x = w - t * w; y = h - band / 2 - jitter * band * 0.4; }
    if (side === 3) { x = band / 2 + jitter * band * 0.4; y = h - t * h; }
    pts.push([x, y]);
  }
  pts.forEach(([x, y], i) => fn(x, y, i));
}

export const FRAMES: FrameDef[] = [
  {
    id: "none", name: "Tanpa bingkai", category: "Minimalist", inset: 0, bg: null,
    draw: () => {},
  },
  {
    id: "polaroid", name: "Polaroid Klasik", category: "Classic Polaroid", inset: 0.08, bg: "#FFFFFF",
    draw: (ctx, w, h) => {
      ctx.save();
      ctx.fillStyle = INK;
      ctx.globalAlpha = 0.5;
      ctx.font = `600 ${Math.round(h * 0.035)}px Nunito, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("♡ famora ♡", w / 2, h - h * 0.028);
      ctx.restore();
    },
  },
  {
    id: "polaroid-pink", name: "Polaroid Pink", category: "Classic Polaroid", inset: 0.08, bg: SOFT,
    draw: (ctx, w, h) => {
      heart(ctx, w / 2, h - h * 0.04, h * 0.035, PINK);
    },
  },
  {
    id: "pink-love", name: "Pink Love", category: "Pink Love", inset: 0.07, bg: null,
    draw: (ctx, w, h) => {
      borderRect(ctx, w * 0.02, w, h, w * 0.012, PINK, w * 0.05);
      borderRect(ctx, w * 0.05, w, h, w * 0.005, LAV, w * 0.04);
      scatter(ctx, w, h, w * 0.07, (x, y, i) => heart(ctx, x, y, w * 0.05, i % 2 ? PINK : PURP));
    },
  },
  {
    id: "heart-frame", name: "Love Puffy", category: "Pink Love", inset: 0.09, bg: null,
    draw: (ctx, w, h) => {
      scatter(ctx, w, h, w * 0.09, (x, y) => heart(ctx, x, y, w * 0.06, PINK), 16);
    },
  },
  {
    id: "floral", name: "Bunga Pastel", category: "Floral", inset: 0.08, bg: null,
    draw: (ctx, w, h) => {
      scatter(ctx, w, h, w * 0.08, (x, y, i) => flower(ctx, x, y, w * 0.035, i % 3 === 0 ? PINK : i % 3 === 1 ? LAV : PEACH), 18);
      borderRect(ctx, w * 0.03, w, h, w * 0.008, "#B7E4C7", w * 0.06);
    },
  },
  {
    id: "floral-corner", name: "Sudut Bunga", category: "Floral", inset: 0.06, bg: null,
    draw: (ctx, w, h) => {
      const c = w * 0.05;
      [[c, c], [w - c, c], [c, h - c], [w - c, h - c]].forEach(([x, y], i) =>
        flower(ctx, x, y, w * 0.055, [PINK, LAV, PEACH, PURP][i])
      );
    },
  },
  {
    id: "kawaii-stars", name: "Bintang Kawaii", category: "Kawaii", inset: 0.08, bg: null,
    draw: (ctx, w, h) => {
      scatter(ctx, w, h, w * 0.08, (x, y, i) => star(ctx, x, y, w * 0.035, i % 2 ? "#FFD166" : LAV), 18);
    },
  },
  {
    id: "kawaii-clouds", name: "Awan Gemas", category: "Kawaii", inset: 0.09, bg: null,
    draw: (ctx, w, h) => {
      const cloud = (x: number, y: number, s: number, col: string) => {
        ctx.save();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x - s * 0.5, y, s * 0.5, 0, Math.PI * 2);
        ctx.arc(x, y - s * 0.25, s * 0.6, 0, Math.PI * 2);
        ctx.arc(x + s * 0.5, y, s * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      scatter(ctx, w, h, w * 0.09, (x, y, i) => cloud(x, y, w * 0.035, i % 2 ? SOFT : "#E8F4FF"), 12);
    },
  },
  {
    id: "vintage-film", name: "Film Vintage", category: "Vintage", inset: 0.07, bg: "#3B3042",
    draw: (ctx, w, h) => {
      ctx.save();
      ctx.fillStyle = "#3B3042";
      const s = w * 0.045;
      for (let x = w * 0.06; x < w * 0.95; x += s * 1.8) {
        ctx.beginPath();
        ctx.roundRect(x, h * 0.02, s, s * 0.7, s * 0.15);
        ctx.roundRect(x, h - h * 0.02 - s * 0.7, s, s * 0.7, s * 0.15);
        ctx.fillStyle = CREAM;
        ctx.fill();
      }
      ctx.restore();
    },
  },
  {
    id: "birthday", name: "Ulang Tahun", category: "Birthday", inset: 0.08, bg: null,
    draw: (ctx, w, h) => {
      scatter(ctx, w, h, w * 0.08, (x, y, i) => {
        const cols = [PINK, PURP, PEACH, "#FFD166", "#8ED9B6"];
        if (i % 2) star(ctx, x, y, w * 0.03, cols[i % 5]);
        else heart(ctx, x, y, w * 0.045, cols[i % 5]);
      }, 20);
      // balloons in corners
      const balloon = (x: number, y: number, col: string) => {
        ctx.save();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(x, y, w * 0.045, w * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + w * 0.055);
        ctx.quadraticCurveTo(x + w * 0.02, y + w * 0.1, x, y + w * 0.14);
        ctx.stroke();
        ctx.restore();
      };
      balloon(w * 0.07, w * 0.07, PINK);
      balloon(w * 0.93, w * 0.07, LAV);
    },
  },
  {
    id: "best-friends", name: "Sahabat", category: "Best Friends", inset: 0.07, bg: null,
    draw: (ctx, w, h) => {
      borderRect(ctx, w * 0.025, w, h, w * 0.014, PURP, w * 0.06);
      scatter(ctx, w, h, w * 0.07, (x, y, i) => {
        if (i % 2) star(ctx, x, y, w * 0.028, "#FFD166");
        else heart(ctx, x, y, w * 0.04, PURP);
      }, 16);
    },
  },
  {
    id: "minimal-line", name: "Garis Minimal", category: "Minimalist", inset: 0.05, bg: null,
    draw: (ctx, w, h) => {
      borderRect(ctx, w * 0.03, w, h, w * 0.006, INK, 0);
      borderRect(ctx, w * 0.045, w, h, w * 0.002, INK, 0);
    },
  },
  {
    id: "minimal-dots", name: "Polka Lembut", category: "Minimalist", inset: 0.06, bg: null,
    draw: (ctx, w, h) => {
      scatter(ctx, w, h, w * 0.06, (x, y, i) => {
        ctx.save();
        ctx.fillStyle = [PINK, LAV, PEACH][i % 3];
        ctx.beginPath();
        ctx.arc(x, y, w * 0.014, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }, 24);
    },
  },
  {
    id: "scrapbook", name: "Scrapbook", category: "Scrapbook", inset: 0.08, bg: "#FDF0E6",
    draw: (ctx, w, h) => {
      tape(ctx, w * 0.12, w * 0.05, w * 0.16, -0.5, PINK);
      tape(ctx, w * 0.88, w * 0.05, w * 0.16, 0.5, LAV);
      tape(ctx, w * 0.12, h - w * 0.05, w * 0.16, 0.5, PEACH);
      tape(ctx, w * 0.88, h - w * 0.05, w * 0.16, -0.5, PINK);
      ctx.save();
      ctx.strokeStyle = "#D9B8A6";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(w * 0.06, w * 0.06, w * 0.88, h * 0.88);
      ctx.restore();
    },
  },
  {
    id: "y2k-neon", name: "Neon Y2K", category: "Y2K", inset: 0.07, bg: "#241D29",
    draw: (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#FF8FD8");
      g.addColorStop(0.5, "#B69AE8");
      g.addColorStop(1, "#7DE3FF");
      borderRect(ctx, w * 0.025, w, h, w * 0.014, "#FF8FD8", w * 0.07);
      ctx.save();
      ctx.strokeStyle = g;
      ctx.lineWidth = w * 0.008;
      ctx.beginPath();
      ctx.roundRect(w * 0.045, w * 0.045, w * 0.91, h * 0.91, w * 0.05);
      ctx.stroke();
      ctx.restore();
      scatter(ctx, w, h, w * 0.07, (x, y) => star(ctx, x, y, w * 0.028, "#FF8FD8"), 12);
    },
  },
  {
    id: "rainbow", name: "Pelangi", category: "Kawaii", inset: 0.07, bg: null,
    draw: (ctx, w, h) => {
      const cols = ["#FF8FA3", "#FFC6A8", "#FFE28A", "#8ED9B6", "#7DE3FF", "#B69AE8"];
      cols.forEach((c, i) => {
        borderRect(ctx, w * (0.02 + i * 0.009), w, h, w * 0.008, c, w * 0.08);
      });
    },
  },
  {
    id: "lace", name: "Renda", category: "Vintage", inset: 0.08, bg: null,
    draw: (ctx, w, h) => {
      ctx.save();
      ctx.strokeStyle = PINK;
      ctx.lineWidth = w * 0.006;
      const inset = w * 0.045;
      const r = w * 0.02;
      // scalloped border
      for (let x = inset; x < w - inset; x += r * 1.6) {
        ctx.beginPath();
        ctx.arc(x, inset, r, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, h - inset, r, Math.PI, 0);
        ctx.stroke();
      }
      for (let y = inset; y < h - inset; y += r * 1.6) {
        ctx.beginPath();
        ctx.arc(inset, y, r, Math.PI / 2, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w - inset, y, r, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.restore();
    },
  },
];

export function frameById(id: string): FrameDef {
  return FRAMES.find((f) => f.id === id) ?? FRAMES[0];
}
