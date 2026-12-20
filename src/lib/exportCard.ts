import type { CardTheme, WrappedData } from '../types';
import { formatLetterGreeting, resolveSongDisplay } from '../types';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

// IG Story Safe Zone: minimal padding atas 220px, bawah 250px
export const SAFE_TOP = 228;
export const SAFE_BOTTOM = 276;

interface ThemePalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  glowTop: string;
  glowBottom: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  accent: string;
  accentSoft: string;
  noteBg: string;
  noteBorder: string;
  rule: string;
  star: string;
  vinylBg: string;
  isLight: boolean;
}

const THEME_PALETTES: Record<CardTheme, ThemePalette> = {
  midnight: {
    bgTop: '#070D1F',
    bgMid: '#0B132B',
    bgBottom: '#0F172A',
    glowTop: 'rgba(234, 179, 8, 0.16)',
    glowBottom: 'rgba(245, 183, 0, 0.12)',
    ink: '#F8FAFC',
    inkSecondary: '#CBD5E1',
    inkMuted: '#94A3B8',
    accent: '#F5B700',
    accentSoft: 'rgba(245, 183, 0, 0.28)',
    noteBg: 'rgba(255, 255, 255, 0.05)',
    noteBorder: 'rgba(248, 250, 252, 0.22)',
    rule: 'rgba(248, 250, 252, 0.15)',
    star: '#F8FAFC',
    vinylBg: '#131E3A',
    isLight: false,
  },
  mustard: {
    bgTop: '#0B132B',
    bgMid: '#241B07',
    bgBottom: '#4E3906',
    glowTop: 'rgba(245, 183, 0, 0.34)',
    glowBottom: 'rgba(234, 179, 8, 0.42)',
    ink: '#F8FAFC',
    inkSecondary: '#FEF3C7',
    inkMuted: '#E9D59E',
    accent: '#F5B700',
    accentSoft: 'rgba(245, 183, 0, 0.4)',
    noteBg: 'rgba(255, 255, 255, 0.06)',
    noteBorder: 'rgba(254, 243, 199, 0.28)',
    rule: 'rgba(254, 243, 199, 0.22)',
    star: '#FEF08A',
    vinylBg: '#1F1808',
    isLight: false,
  },
  starlight: {
    bgTop: '#F8FAFC',
    bgMid: '#F4F6F9',
    bgBottom: '#FAF5E6',
    glowTop: 'rgba(234, 179, 8, 0.14)',
    glowBottom: 'rgba(11, 19, 43, 0.04)',
    ink: '#0B132B',
    inkSecondary: '#334155',
    inkMuted: '#64748B',
    accent: '#B45309',
    accentSoft: 'rgba(180, 83, 9, 0.24)',
    noteBg: 'rgba(11, 19, 43, 0.038)',
    noteBorder: 'rgba(11, 19, 43, 0.18)',
    rule: 'rgba(11, 19, 43, 0.15)',
    star: '#EAB308',
    vinylBg: '#0B132B',
    isLight: true,
  },
};

export function getShortWebUrl(): string {
  if (typeof window === 'undefined') return 'skyear2026.app';
  const host = window.location.host;
  if (!host || host.includes('localhost') || host.includes('127.0.0.1')) {
    return 'skyear2026.app';
  }
  return host;
}

/**
 * Wajib dipanggil sebelum menggambar ke Canvas agar font Syne, Caveat,
 * Instrument Serif, dan Plus Jakarta Sans tidak fallback ke Arial di iOS Safari.
 */
export async function ensureCardFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const fontSpecs = [
    '700 34px "Syne"',
    '800 120px "Syne"',
    '600 50px "Caveat"',
    'italic 400 40px "Instrument Serif"',
    '400 34px "Plus Jakarta Sans"',
    '500 36px "Plus Jakarta Sans"',
    '600 24px "Plus Jakarta Sans"',
    '700 30px "Plus Jakarta Sans"',
    '600 24px "JetBrains Mono"',
  ];

  await Promise.allSettled(fontSpecs.map((spec) => document.fonts.load(spec)));
  await document.fonts.ready;
}

export async function loadArtworkImage(
  url?: string,
  timeoutMs = 3000
): Promise<HTMLImageElement | null> {
  if (!url || typeof window === 'undefined') return null;

  try {
    return await new Promise<HTMLImageElement | null>((resolve) => {
      let settled = false;
      const finish = (result: HTMLImageElement | null) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(result);
      };

      const timer = window.setTimeout(() => finish(null), timeoutMs);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      img.src = url;
    });
  } catch {
    return null;
  }
}

function createSeededRandom(seedText: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedText.length; i += 1) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text
    .replace(/\r/g, '')
    .split('\n')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return [];

  const lines: string[] = [];
  let truncated = false;

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx += 1) {
    const words = paragraphs[pIdx].split(' ');
    let current = '';

    for (let wIdx = 0; wIdx < words.length; wIdx += 1) {
      const word = words[wIdx];
      const candidate = current ? `${current} ${word}` : word;

      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          if (lines.length === maxLines) {
            truncated = true;
            break;
          }
          current = word;
        } else {
          // Satu kata super panjang tetap dipotong rapi
          lines.push(word);
          if (lines.length === maxLines) {
            truncated = true;
            break;
          }
          current = '';
        }
      }
    }

    if (truncated) break;
    if (current) {
      lines.push(current);
      if (lines.length === maxLines && pIdx < paragraphs.length - 1) {
        truncated = true;
        break;
      }
    }
  }

  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 2 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }

  return lines.slice(0, maxLines);
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  color: string,
  alpha = 1
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  const inner = outerRadius * 0.22;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outerRadius : inner;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnvelopeGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawRoundedRectPath(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 3);
  ctx.lineTo(x + w / 2, y + h * 0.58);
  ctx.lineTo(x + w - 2, y + 3);
  ctx.stroke();
  ctx.restore();
}

function drawGoldVinylFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  palette: ThemePalette
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, size, size, 16);
  ctx.fillStyle = palette.vinylBg;
  ctx.fill();
  ctx.strokeStyle = palette.accentSoft;
  ctx.lineWidth = 2;
  ctx.stroke();

  const cx = x + size / 2;
  const cy = y + size / 2;

  [0.37, 0.3, 0.23].forEach((ratio, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * ratio, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 0 ? palette.accent : 'rgba(245, 183, 0, 0.38)';
    ctx.lineWidth = idx === 0 ? 2 : 1.3;
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#F5B700';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.04, 0, Math.PI * 2);
  ctx.fillStyle = palette.vinylBg;
  ctx.fill();
  ctx.restore();
}

function drawArtworkOrFallback(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  palette: ThemePalette,
  artworkImage?: HTMLImageElement | null
): void {
  if (!artworkImage || artworkImage.naturalWidth <= 0) {
    drawGoldVinylFallback(ctx, x, y, size, palette);
    return;
  }

  try {
    ctx.save();
    drawRoundedRectPath(ctx, x, y, size, size, 16);
    ctx.clip();

    const iw = artworkImage.naturalWidth;
    const ih = artworkImage.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.drawImage(artworkImage, sx, sy, side, side, x, y, size, size);
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, x, y, size, size, 16);
    ctx.strokeStyle = palette.accentSoft;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } catch {
    drawGoldVinylFallback(ctx, x, y, size, palette);
  }
}

function drawStarAtlasBackdrop(
  ctx: CanvasRenderingContext2D,
  palette: ThemePalette,
  theme: CardTheme,
  rand: () => number
): void {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_HEIGHT);
  bg.addColorStop(0, palette.bgTop);
  bg.addColorStop(0.54, palette.bgMid);
  bg.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (theme === 'midnight') {
    const zenith = ctx.createRadialGradient(540, 420, 40, 540, 420, 720);
    zenith.addColorStop(0, palette.glowTop);
    zenith.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = zenith;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  } else if (theme === 'mustard') {
    const eclipse = ctx.createRadialGradient(540, 1780, 100, 540, 1780, 980);
    eclipse.addColorStop(0, palette.glowBottom);
    eclipse.addColorStop(0.55, 'rgba(234, 179, 8, 0.14)');
    eclipse.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eclipse;
    ctx.fillRect(0, 780, CARD_WIDTH, 1140);
  } else {
    const warmWash = ctx.createRadialGradient(840, 260, 40, 840, 260, 620);
    warmWash.addColorStop(0, palette.glowTop);
    warmWash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = warmWash;
    ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  }

  const count = palette.isLight ? 38 : 135;
  for (let i = 0; i < count; i += 1) {
    const sx = rand() * CARD_WIDTH;
    const sy = rand() * CARD_HEIGHT;
    const rad = palette.isLight ? 1.0 + rand() * 1.8 : 0.7 + rand() * 2.0;
    const alpha = palette.isLight ? 0.14 + rand() * 0.25 : 0.15 + rand() * 0.52;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.76 ? palette.accent : palette.star;
    ctx.globalAlpha = alpha;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fine observatory latitude arc behind hero word
  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(CARD_WIDTH / 2, 465, 360, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  const pts: [number, number][] = [
    [130, 128],
    [255, 92],
    [390, 148],
    [540, 108],
    [710, 152],
    [840, 96],
    [952, 134],
  ];
  ctx.strokeStyle = palette.accentSoft;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  pts.forEach(([x, y], i) => {
    drawFourPointStar(ctx, x, y, i === 3 ? 11 : 6.5, palette.accent, 0.72);
  });
  ctx.restore();

  // Astronomical corner registration ticks
  const inset = 64;
  const tick = 26;
  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  const corners: [number, number, number, number][] = [
    [inset, inset, 1, 1],
    [CARD_WIDTH - inset, inset, -1, 1],
    [inset, CARD_HEIGHT - inset, 1, -1],
    [CARD_WIDTH - inset, CARD_HEIGHT - inset, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx + dx * tick, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * tick);
    ctx.stroke();
  });
  ctx.restore();
}

function drawRule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  x2: number,
  y: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawMiniPlayerFullWidth(
  ctx: CanvasRenderingContext2D,
  palette: ThemePalette,
  x: number,
  y: number,
  width: number,
  coverSize: number,
  data: WrappedData,
  artworkImage?: HTMLImageElement | null
): void {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.accent;
  ctx.fillText('Lagu tahun ini', x, y);

  const coverY = y + 36;
  drawArtworkOrFallback(ctx, x, coverY, coverSize, palette, artworkImage);

  const infoX = x + coverSize + 28;
  const infoW = width - coverSize - 28;
  const songDisplay = resolveSongDisplay(data.song);

  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.ink;
  const titleLines = wrapText(ctx, songDisplay.title, infoW, 1);
  if (titleLines[0]) {
    ctx.fillText(titleLines[0], infoX, coverY + 6);
  }

  ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkMuted;
  const artistLines = wrapText(ctx, songDisplay.artist, infoW, 1);
  if (artistLines[0]) {
    ctx.fillText(artistLines[0], infoX, coverY + 46);
  }

  // Minimal playback progress bar
  const barY = coverY + coverSize - 10;
  drawRoundedRectPath(ctx, infoX, barY, infoW, 4, 2);
  ctx.fillStyle = palette.rule;
  ctx.fill();
  drawRoundedRectPath(ctx, infoX, barY, infoW * 0.44, 4, 2);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(infoX + infoW * 0.44, barY + 2, 7, 0, Math.PI * 2);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.restore();
}

export function renderCardToCanvas(
  canvas: HTMLCanvasElement,
  data: WrappedData,
  theme: CardTheme = data.theme,
  artworkImage?: HTMLImageElement | null
): void {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = THEME_PALETTES[theme];
  const rand = createSeededRandom(`${data.name}-${data.wordOf2026}-${data.bestMoment}-${theme}`);
  const shortUrl = getShortWebUrl();
  const marginX = 92;
  const contentW = CARD_WIDTH - marginX * 2; // 896px
  const letter = data.letter;
  const hasLetter = letter !== null;
  const cleanName = data.name.trim();

  drawStarAtlasBackdrop(ctx, palette, theme, rand);

  // ===== IG STORY SAFE ZONE START (y >= 220 -> mulai di 228px) =====

  // Header + Nama Pemilik Rekap
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '800 34px "Syne", sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText('SKYEAR', CARD_WIDTH / 2, SAFE_TOP);

  const subHeader = cleanName ? `2026 wrapped • oleh ${cleanName}` : '2026 wrapped';
  ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkMuted;
  ctx.fillText(subHeader, CARD_WIDTH / 2, SAFE_TOP + 46);
  ctx.restore();

  drawRule(ctx, marginX, CARD_WIDTH - marginX, 314, palette.rule);

  // ===== FOCAL POINT: Satu Kata untuk 2026 (besar & menonjol warna aksen) =====
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = '600 48px "Caveat", cursive';
  ctx.fillStyle = palette.inkSecondary;
  ctx.fillText('satu kata untuk 2026', CARD_WIDTH / 2, 336);

  const heroWord = (data.wordOf2026 || 'BERTUMBUH').trim().toUpperCase();
  let heroFontSize = 114;
  ctx.font = `800 ${heroFontSize}px "Syne", sans-serif`;
  while (ctx.measureText(heroWord).width > contentW - 24 && heroFontSize > 58) {
    heroFontSize -= 6;
    ctx.font = `800 ${heroFontSize}px "Syne", sans-serif`;
  }
  ctx.fillStyle = palette.accent;
  ctx.fillText(heroWord, CARD_WIDTH / 2, 392);
  ctx.restore();

  // Divider star line
  const heroDividerY = hasLetter ? 526 : 540;
  drawRule(ctx, marginX, CARD_WIDTH / 2 - 32, heroDividerY, palette.rule);
  drawFourPointStar(ctx, CARD_WIDTH / 2, heroDividerY, 11, palette.accent, 0.95);
  drawRule(ctx, CARD_WIDTH / 2 + 32, CARD_WIDTH - marginX, heroDividerY, palette.rule);

  if (letter) {
    // ===== LAYOUT A: DENGAN SURAT PENDEK (spasi rapat seimbang, safe zone terjaga) =====

    // 1. Momen Terbaik (full-width)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Momen terbaik', marginX, 558);

    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    const bestLines = wrapText(ctx, data.bestMoment || '—', contentW, 3);
    bestLines.forEach((line, idx) => {
      ctx.fillText(line, marginX, 594 + idx * 43);
    });
    ctx.restore();

    drawRule(ctx, marginX, CARD_WIDTH - marginX, 742, palette.rule);

    // 2. Mini-player Lagu (full-width)
    drawMiniPlayerFullWidth(ctx, palette, marginX, 768, contentW, 92, data, artworkImage);

    drawRule(ctx, marginX, CARD_WIDTH - marginX, 922, palette.rule);

    // 3. Grid 2 Kolom Sejajar: Pelajaran Terbesar | Hal yang Bikin Bangga
    const splitX = CARD_WIDTH / 2;
    const leftW = splitX - 28 - marginX; // 420px
    const rightX = splitX + 28;
    const rightW = CARD_WIDTH - marginX - rightX; // 420px

    ctx.save();
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(splitX, 948);
    ctx.lineTo(splitX, 1152);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Left: Pelajaran terbesar
    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Pelajaran terbesar', marginX, 950);
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    wrapText(ctx, data.biggestLesson || '—', leftW, 4).forEach((line, idx) => {
      ctx.fillText(line, marginX, 988 + idx * 38);
    });

    // Right: Hal yang bikin bangga
    ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Yang bikin bangga', rightX, 950);
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    wrapText(ctx, data.proudMoment || '—', rightW, 4).forEach((line, idx) => {
      ctx.fillText(line, rightX, 988 + idx * 38);
    });
    ctx.restore();

    // 4. Blok Surat Pendek (stationery note card)
    const noteY = 1190;
    const noteH = 264;
    ctx.save();
    drawRoundedRectPath(ctx, marginX, noteY, contentW, noteH, 22);
    ctx.fillStyle = palette.noteBg;
    ctx.fill();

    // Border putus-putus tipis
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = palette.noteBorder;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);

    // Garis vertikal aksen mustard di sisi kiri
    drawRoundedRectPath(ctx, marginX, noteY + 18, 6, noteH - 36, 3);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    // Ikon amplop kecil di kanan atas
    drawEnvelopeGlyph(ctx, marginX + contentW - 58, noteY + 30, 26, 18, palette.accent);

    // Header surat: Instrument Serif Italic
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'italic 400 40px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = palette.accent;
    const greeting = formatLetterGreeting(letter);
    const greetLine = wrapText(ctx, greeting, contentW - 126, 1)[0] ?? 'Untuk kamu,';
    ctx.fillText(greetLine, marginX + 40, noteY + 26);

    // Isi surat (auto-wrap rapi, maksimal 4 baris)
    ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    const letterLines = wrapText(ctx, letter.body, contentW - 84, 4);
    letterLines.forEach((line, idx) => {
      ctx.fillText(line, marginX + 40, noteY + 86 + idx * 40);
    });
    ctx.restore();
  } else {
    // ===== LAYOUT B: TANPA SURAT (distribusi vertikal lega & proporsional) =====

    // 1. Momen Terbaik (full-width)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Momen terbaik', marginX, 588);

    ctx.font = '500 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    wrapText(ctx, data.bestMoment || '—', contentW, 3).forEach((line, idx) => {
      ctx.fillText(line, marginX, 636 + idx * 52);
    });
    ctx.restore();

    drawRule(ctx, marginX, CARD_WIDTH - marginX, 822, palette.rule);

    // 2. Mini-player Lagu (full-width)
    drawMiniPlayerFullWidth(ctx, palette, marginX, 862, contentW, 108, data, artworkImage);

    drawRule(ctx, marginX, CARD_WIDTH - marginX, 1048, palette.rule);

    // 3. Grid 2 Kolom Sejajar lebih lega
    const splitX = CARD_WIDTH / 2;
    const leftW = splitX - 30 - marginX;
    const rightX = splitX + 30;
    const rightW = CARD_WIDTH - marginX - rightX;

    ctx.save();
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(splitX, 1094);
    ctx.lineTo(splitX, 1388);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Pelajaran terbesar', marginX, 1096);
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    wrapText(ctx, data.biggestLesson || '—', leftW, 5).forEach((line, idx) => {
      ctx.fillText(line, marginX, 1144 + idx * 45);
    });

    ctx.font = '600 23px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText('Yang bikin bangga', rightX, 1096);
    ctx.font = '500 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = palette.ink;
    wrapText(ctx, data.proudMoment || '—', rightW, 5).forEach((line, idx) => {
      ctx.fillText(line, rightX, 1144 + idx * 45);
    });
    ctx.restore();
  }

  // ===== FOOTER STAMP (berakhir ~1624px -> padding bawah ~296px >= 250px) =====
  const footerRuleY = CARD_HEIGHT - SAFE_BOTTOM - 160; // 1484
  drawRule(ctx, marginX, CARD_WIDTH - marginX, footerRuleY, palette.rule);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '700 33px "Syne", sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText('Tulis harapanmu di Skyear 2026', marginX, footerRuleY + 40);

  ctx.font = '600 23px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accent;
  ctx.fillText(shortUrl, marginX, footerRuleY + 94);

  drawFourPointStar(ctx, CARD_WIDTH - marginX - 24, footerRuleY + 78, 22, palette.accent, 0.9);
  drawFourPointStar(ctx, CARD_WIDTH - marginX - 64, footerRuleY + 54, 9, palette.star, 0.6);
  ctx.restore();
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Gagal membuat file PNG dari kanvas.'));
            return;
          }
          resolve(blob);
        },
        'image/png',
        1.0
      );
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Canvas tainted oleh CORS.'));
    }
  });
}

export async function exportWrappedCardPng(
  data: WrappedData,
  theme: CardTheme = data.theme
): Promise<Blob> {
  await ensureCardFontsLoaded();

  const artworkUrl = resolveSongDisplay(data.song).artworkUrl;
  const artworkImage = await loadArtworkImage(artworkUrl, 3000);
  const canvas = document.createElement('canvas');
  renderCardToCanvas(canvas, data, theme, artworkImage);

  try {
    return await canvasToPngBlob(canvas);
  } catch {
    renderCardToCanvas(canvas, data, theme, null);
    return canvasToPngBlob(canvas);
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}
