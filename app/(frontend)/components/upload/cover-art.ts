export interface CoverPreset {
  id: string;
  name: string;
  bg: string;
  colors: readonly [string, string];
  accent: string;
}

/** Ambiances proposées pour la pochette dessinée automatiquement. */
export const COVER_PRESETS: readonly CoverPreset[] = [
  { id: "sunset", name: "Sunset Afrobeats", bg: "#100618", colors: ["#7928CA", "#FF0080"], accent: "#FFAA00" },
  { id: "amapiano", name: "Amapiano Gold", bg: "#080705", colors: ["#7A5A12", "#D4AF37"], accent: "#F3E5AB" },
  { id: "lagos", name: "Lagos Neon Nights", bg: "#060814", colors: ["#5B21B6", "#FF007A"], accent: "#00F0FF" },
  { id: "abidjan", name: "Abidjan Lagoon", bg: "#031412", colors: ["#0C5A50", "#10B981"], accent: "#38BDF8" },
  { id: "midnight", name: "Midnight Pulse", bg: "#090A14", colors: ["#2E1065", "#7C3AED"], accent: "#C084FC" },
];

export interface CoverContent {
  title: string;
  artist: string;
  genre: string;
}

const SIZE = 1000;
const MARGIN = 72;
const TEETH = 13;
const TOOTH_GAP = 16;
const MAX_TEETH_HEIGHT = 360;
const MAX_TITLE_LINES = 3;
const TITLE_SIZES = [176, 144, 116, 92, 74];

function fontFamily(): string {
  const read = (el: Element) => getComputedStyle(el).getPropertyValue("--font-bricolage").trim();
  return read(document.documentElement) || read(document.body) || "sans-serif";
}

function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  return text.split(/\s+/).reduce<string[]>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) return [...lines.slice(0, -1), `${last} ${word}`];
    return [...lines, word];
  }, []);
}

/** Les dents du peigne, comme dans le logo : leur hauteur dessine une onde. */
function drawTeeth(ctx: CanvasRenderingContext2D, preset: CoverPreset, maxHeight: number): void {
  const width = (SIZE - MARGIN * 2 - TOOTH_GAP * (TEETH - 1)) / TEETH;
  const gradient = ctx.createLinearGradient(MARGIN, 0, SIZE - MARGIN, 0);
  gradient.addColorStop(0, preset.colors[0]);
  gradient.addColorStop(1, preset.colors[1]);
  ctx.fillStyle = gradient;
  for (let i = 0; i < TEETH; i++) {
    const height = maxHeight * (0.42 + Math.abs(Math.sin(i * 0.72 + 0.6)) * 0.58);
    ctx.beginPath();
    ctx.roundRect(MARGIN + i * (width + TOOTH_GAP), SIZE - height, width, height + width, width / 2);
    ctx.fill();
  }
}

/** Dessine une pochette carrée façon affiche de soirée : grand titre, nom du DJ, peigne en bas. */
export async function drawCover(canvas: HTMLCanvasElement, preset: CoverPreset, content: CoverContent): Promise<void> {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const family = fontFamily();
  // Sans la police chargée, le navigateur dessinerait avec une police de secours
  await document.fonts.load(`800 100px ${family}`).catch(() => []);

  canvas.width = SIZE;
  canvas.height = SIZE;
  ctx.fillStyle = preset.bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  ctx.textBaseline = "top";
  ctx.fontStretch = "condensed";
  const maxWidth = SIZE - MARGIN * 2;
  const layouts = TITLE_SIZES.map((size) => {
    ctx.font = `800 ${size}px ${family}`;
    const lines = wrapWords(ctx, content.title, maxWidth);
    return { size, lines, fits: lines.length <= MAX_TITLE_LINES && lines.every((l) => ctx.measureText(l).width <= maxWidth) };
  });
  const { size, lines } = layouts.find((l) => l.fits) ?? layouts[layouts.length - 1];
  ctx.font = `800 ${size}px ${family}`;
  ctx.fillStyle = "#FFFFFF";
  lines.slice(0, MAX_TITLE_LINES).forEach((line, i) => ctx.fillText(line, MARGIN, MARGIN + i * size * 0.92, maxWidth));

  const below = MARGIN + Math.min(lines.length, MAX_TITLE_LINES) * size * 0.92 + 28;
  ctx.font = `700 50px ${family}`;
  ctx.fillStyle = preset.accent;
  ctx.fillText(content.artist, MARGIN, below, maxWidth);
  ctx.font = `500 36px ${family}`;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(content.genre, MARGIN, below + 62, maxWidth);

  // Les dents occupent la place laissée libre sous le texte
  drawTeeth(ctx, preset, Math.min(MAX_TEETH_HEIGHT, SIZE - (below + 62 + 36 + 48)));
}

export async function canvasToPng(canvas: HTMLCanvasElement, name: string): Promise<File> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Canvas export failed");
  return new File([blob], `${name}.png`, { type: "image/png" });
}
