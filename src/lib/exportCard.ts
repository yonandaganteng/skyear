import type { CardTheme, Lang, WrappedData } from '../types';
import { PUBLIC_SITE_URL, formatLetterGreeting, resolveSongDisplay } from '../types';
import { TRANSLATIONS } from './i18n';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1920;

// IG Story Safe Zone & horizontal margin
export const SAFE_TOP = 180;
export const SAFE_BOTTOM = 210;
export const MARGIN_X = 76;
export const CONTENT_W = CARD_WIDTH - MARGIN_X * 2; // 928px

interface ThemePalette {
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  glowTop: string;
  glowBottom: string;
  ink: string;
  inkSecondary: string;
  inkLetter: string;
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
    inkLetter: '#F1F5F9',
    inkMuted: '#94A3B8',
    accent: '#F5B700',
    accentSoft: 'rgba(245, 183, 0, 0.30)',
    noteBg: 'rgba(255, 255, 255, 0.055)',
    noteBorder: 'rgba(248, 250, 252, 0.24)',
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
    inkLetter: '#F1F5F9',
    inkMuted: '#E9D59E',
    accent: '#F5B700',
    accentSoft: 'rgba(245, 183, 0, 0.42)',
    noteBg: 'rgba(255, 255, 255, 0.065)',
    noteBorder: 'rgba(254, 243, 199, 0.30)',
    rule: 'rgba(254, 243, 199, 0.22)',
    star: '#FEF08A',
    vinylBg: '#1F1808',
    isLight: false,
  },
  starlight: {
    bgTop: '#F8FAFC',
    bgMid: '#F4F6F9',
    bgBottom: '#FAF5E6',
    glowTop: 'rgba(234, 179, 8, 0.15)',
    glowBottom: 'rgba(11, 19, 43, 0.04)',
    ink: '#0B132B',
    inkSecondary: '#475569',
    inkLetter: '#1E293B',
    inkMuted: '#64748B',
    accent: '#B45309',
    accentSoft: 'rgba(180, 83, 9, 0.25)',
    noteBg: 'rgba(11, 19, 43, 0.04)',
    noteBorder: 'rgba(11, 19, 43, 0.20)',
    rule: 'rgba(11, 19, 43, 0.15)',
    star: '#EAB308',
    vinylBg: '#0B132B',
    isLight: true,
  },
};

/**
 * Wajib dipanggil sebelum menggambar ke Canvas agar semua Google Fonts
 * (termasuk ExtraBold 800 & Italic) tidak fallback ke Arial di iOS Safari.
 */
export async function ensureCardFontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const fontSpecs = [
    '800 66px "Syne"',
    '600 58px "Caveat"',
    'italic 400 48px "Instrument Serif"',
    '500 36px "Plus Jakarta Sans"',
    '500 40px "Plus Jakarta Sans"',
    '500 42px "Plus Jakarta Sans"',
    '600 32px "Plus Jakarta Sans"',
    '600 36px "Plus Jakarta Sans"',
    '600 52px "Plus Jakarta Sans"',
    '700 48px "Plus Jakarta Sans"',
    '800 148px "Plus Jakarta Sans"',
    '700 40px "JetBrains Mono"',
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

function splitTokenByWidth(
  ctx: CanvasRenderingContext2D,
  token: string,
  maxWidth: number
): string[] {
  if (!token || ctx.measureText(token).width <= maxWidth) return [token];
  const chunks: string[] = [];
  let current = '';

  for (const ch of Array.from(token)) {
    const candidate = current + ch;
    if (current && ctx.measureText(candidate).width > maxWidth) {
      chunks.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }
  if (current) chunks.push(current);
  return chunks;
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
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
        if (lines.length === maxLines) {
          truncated = true;
          break;
        }
      }

      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        const parts = splitTokenByWidth(ctx, word, maxWidth);
        for (let k = 0; k < parts.length; k += 1) {
          const isLastPart = k === parts.length - 1;
          if (!isLastPart) {
            lines.push(parts[k]);
            if (lines.length === maxLines) {
              truncated = true;
              break;
            }
          } else {
            current = parts[k];
          }
        }
        if (truncated) break;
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
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawRoundedRectPath(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 3);
  ctx.lineTo(x + w / 2, y + h * 0.6);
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
  drawRoundedRectPath(ctx, x, y, size, size, 18);
  ctx.fillStyle = palette.vinylBg;
  ctx.fill();
  ctx.strokeStyle = palette.accentSoft;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const cx = x + size / 2;
  const cy = y + size / 2;

  [0.37, 0.3, 0.23].forEach((ratio, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * ratio, 0, Math.PI * 2);
    ctx.strokeStyle = idx === 0 ? '#F5B700' : 'rgba(245, 183, 0, 0.38)';
    ctx.lineWidth = idx === 0 ? 2.4 : 1.5;
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#F5B700';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.045, 0, Math.PI * 2);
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
    drawRoundedRectPath(ctx, x, y, size, size, 18);
    ctx.clip();

    const iw = artworkImage.naturalWidth;
    const ih = artworkImage.naturalHeight;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.drawImage(artworkImage, sx, sy, side, side, x, y, size, size);
    ctx.restore();

    ctx.save();
    drawRoundedRectPath(ctx, x, y, size, size, 18);
    ctx.strokeStyle = palette.accentSoft;
    ctx.lineWidth = 2.5;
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
  bg.addColorStop(0.55, palette.bgMid);
  bg.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  if (theme === 'midnight') {
    const zenith = ctx.createRadialGradient(540, 400, 40, 540, 400, 740);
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

  const count = palette.isLight ? 40 : 138;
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

  // Quiet constellation thread in upper background margin
  ctx.save();
  const pts: [number, number][] = [
    [118, 114],
    [250, 78],
    [392, 126],
    [540, 90],
    [710, 128],
    [844, 82],
    [962, 118],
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
  const inset = 50;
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

export function renderCardToCanvas(
  canvas: HTMLCanvasElement,
  data: WrappedData,
  theme: CardTheme = data.theme,
  artworkImage?: HTMLImageElement | null,
  lang: Lang = 'id'
): void {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const copy = TRANSLATIONS[lang].card;
  const palette = THEME_PALETTES[theme];
  const rand = createSeededRandom(`${data.name}-${data.wordOf2026}-${data.bestMoment}-${theme}`);
  const cleanName = data.name.trim();
  const rawSubHeader = cleanName ? copy.wrappedBy(cleanName) : copy.wrappedPlain;

  drawStarAtlasBackdrop(ctx, palette, theme, rand);

  // ============================================================
  // PASS 1: MEASURE SEMUA BLOK (Dynamic Flowing Layout, nol hardcode Y)
  // ============================================================

  // Header
  const headerWordmarkH = 72;
  const headerSubH = 44;
  const headerH = headerWordmarkH + 12 + headerSubH;
  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  const subHeader = wrapText(ctx, rawSubHeader, CONTENT_W, 1)[0] ?? copy.wrappedPlain;

  // Focal Point ("satu kata untuk 2026" + auto-fit 108px–148px ExtraBold)
  const scriptLabelH = 64;
  const heroWord = (data.wordOf2026 || copy.heroFallback).trim().toUpperCase();
  let heroFontSize = 148;
  ctx.font = `800 ${heroFontSize}px "Plus Jakarta Sans", sans-serif`;
  while (ctx.measureText(heroWord).width > CONTENT_W - 12 && heroFontSize > 108) {
    heroFontSize -= 4;
    ctx.font = `800 ${heroFontSize}px "Plus Jakarta Sans", sans-serif`;
  }
  // Pengaman ekstra jika kata 15 karakter semua huruf lebar (mis. WWW...)
  while (ctx.measureText(heroWord).width > CONTENT_W - 12 && heroFontSize > 68) {
    heroFontSize -= 4;
    ctx.font = `800 ${heroFontSize}px "Plus Jakarta Sans", sans-serif`;
  }
  const heroWordH = Math.round(heroFontSize * 1.04);
  const focalH = scriptLabelH + 10 + heroWordH;

  // Section label metrics
  const labelFontSize = 32;
  const labelLineH = 38;

  // Momen Terbaik (52px SemiBold, line-height 1.28 -> 67px)
  const bestFontSize = 52;
  const bestLineH = Math.round(bestFontSize * 1.28); // 67px
  ctx.font = `600 ${bestFontSize}px "Plus Jakarta Sans", sans-serif`;
  const bestLines = wrapText(ctx, data.bestMoment || '—', CONTENT_W, 4);
  const bestBlockH = labelLineH + 16 + Math.max(1, bestLines.length) * bestLineH;

  // Blok Lagu Tahun Ini (cover 144x144, title 48px Bold, artist 36px, bar 8px)
  const songDisplay = resolveSongDisplay(data.song, lang);
  const coverSize = 144;
  const songGapX = 32;
  const songInfoW = CONTENT_W - coverSize - songGapX;
  const songTitleFont = 48;
  const songTitleLineH = 56;
  ctx.font = `700 ${songTitleFont}px "Plus Jakarta Sans", sans-serif`;
  const songTitleLines = wrapText(ctx, songDisplay.title, songInfoW, 2);
  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  const songArtistLines = wrapText(ctx, songDisplay.artist, songInfoW, 1);
  const songTextStackH = songTitleLines.length * songTitleLineH + 8 + 42 + 22 + 8;
  const songBodyH = Math.max(coverSize, songTextStackH);
  const songBlockH = labelLineH + 18 + songBodyH;

  // Grid 2 Kolom (Pelajaran terbesar | Yang bikin bangga — 42px, line-height 1.32 -> 55px)
  const colGap = 52;
  const colW = (CONTENT_W - colGap) / 2; // 438px
  const gridFontSize = 42;
  const gridLineH = Math.round(gridFontSize * 1.32); // 55px
  ctx.font = `500 ${gridFontSize}px "Plus Jakarta Sans", sans-serif`;
  const lessonLines = wrapText(ctx, data.biggestLesson || '—', colW, 5);
  const proudLines = wrapText(ctx, data.proudMoment || '—', colW, 5);
  const maxGridLines = Math.max(1, lessonLines.length, proudLines.length);
  const gridBlockH = labelLineH + 16 + maxGridLines * gridLineH;

  // Kotak Surat Pendek (dinamis: paddingAtas + tinggiHeader + tinggiTeksIsi + paddingBawah)
  const letter = data.letter;
  const notePadTop = 36;
  const notePadBottom = 38;
  const notePadLeft = 44;
  const notePadRight = 40;
  const letterFontSize = 40;
  const letterLineH = Math.round(letterFontSize * 1.38); // 55px
  let letterHeaderLine = '';
  let letterLines: string[] = [];
  let letterBlockH = 0;

  if (letter) {
    ctx.font = 'italic 400 48px "Instrument Serif", Georgia, serif';
    const fallbackGreet = lang === 'en' ? 'Dear you,' : 'Untuk kamu,';
    letterHeaderLine =
      wrapText(ctx, formatLetterGreeting(letter, lang), CONTENT_W - notePadLeft - notePadRight - 52, 1)[0] ??
      fallbackGreet;
    ctx.font = `500 ${letterFontSize}px "Plus Jakarta Sans", sans-serif`;
    letterLines = wrapText(ctx, letter.body, CONTENT_W - notePadLeft - notePadRight, 5);
    const letterTextH = Math.max(1, letterLines.length) * letterLineH;
    letterBlockH = notePadTop + 54 + 16 + letterTextH + notePadBottom;
  }

  // Footer ("Tulis harapanmu di Skyear 2026" 36px SemiBold + URL 40px Bold)
  const footerH = 44 + 12 + 48;

  // Hitung total tinggi & jarak antar-section, otomatis mengecil (lalu scale-down) jika penuh
  const safeHeight = CARD_HEIGHT - SAFE_TOP - SAFE_BOTTOM; // 1530px
  const gapCount = letter ? 6 : 5;
  const computeTotalHeight = (gap: number) =>
    headerH +
    focalH +
    bestBlockH +
    songBlockH +
    gridBlockH +
    letterBlockH +
    footerH +
    gapCount * gap;

  let sectionGap = 58;
  let totalContentH = computeTotalHeight(sectionGap);
  if (totalContentH > safeHeight) {
    sectionGap = 48;
    totalContentH = computeTotalHeight(sectionGap);
  }
  if (totalContentH > safeHeight) {
    sectionGap = 38;
    totalContentH = computeTotalHeight(sectionGap);
  }
  if (totalContentH > safeHeight) {
    sectionGap = 28;
    totalContentH = computeTotalHeight(sectionGap);
  }

  // Pusatkan seluruh blok secara vertikal & jaga agar tidak pernah keluar safe zone [180..1710]
  const fitScale = totalContentH > safeHeight ? safeHeight / totalContentH : 1;
  const startY =
    totalContentH <= safeHeight
      ? SAFE_TOP + Math.round((safeHeight - totalContentH) / 2)
      : SAFE_TOP;

  // ============================================================
  // PASS 2: DRAW DENGAN cursorY DINAMIS (+ auto scale-down bila penuh maksimal)
  // ============================================================
  ctx.save();
  if (fitScale < 1) {
    ctx.translate(CARD_WIDTH / 2, startY);
    ctx.scale(fitScale, fitScale);
    ctx.translate(-CARD_WIDTH / 2, -startY);
  }

  let cursorY = startY;
  const halfGap = Math.round(sectionGap / 2);

  // 1) Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '800 66px "Syne", sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText('SKYEAR', CARD_WIDTH / 2, cursorY);
  cursorY += headerWordmarkH + 12;

  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkSecondary;
  ctx.fillText(subHeader, CARD_WIDTH / 2, cursorY);
  cursorY += headerSubH + halfGap;
  ctx.restore();

  drawRule(ctx, MARGIN_X, CARD_WIDTH - MARGIN_X, cursorY, palette.rule);
  cursorY += halfGap;

  // 2) Focal Point ("satu kata untuk 2026")
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '600 58px "Caveat", cursive';
  ctx.fillStyle = palette.inkSecondary;
  ctx.fillText(copy.focalLabel, CARD_WIDTH / 2, cursorY);
  cursorY += scriptLabelH + 10;

  ctx.font = `800 ${heroFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(heroWord, CARD_WIDTH / 2, cursorY);
  cursorY += heroWordH + halfGap;
  ctx.restore();

  drawRule(ctx, MARGIN_X, CARD_WIDTH / 2 - 38, cursorY, palette.rule);
  drawFourPointStar(ctx, CARD_WIDTH / 2, cursorY, 14, palette.accent, 0.95);
  drawRule(ctx, CARD_WIDTH / 2 + 38, CARD_WIDTH - MARGIN_X, cursorY, palette.rule);
  cursorY += halfGap;

  // 3) Momen Terbaik
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `600 ${labelFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(copy.bestMomentLabel, MARGIN_X, cursorY);
  cursorY += labelLineH + 16;

  ctx.font = `600 ${bestFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.ink;
  bestLines.forEach((line, idx) => {
    ctx.fillText(line, MARGIN_X, cursorY + idx * bestLineH);
  });
  cursorY += Math.max(1, bestLines.length) * bestLineH + halfGap;
  ctx.restore();

  drawRule(ctx, MARGIN_X, CARD_WIDTH - MARGIN_X, cursorY, palette.rule);
  cursorY += halfGap;

  // 4) Blok Lagu Tahun Ini (cover 144x144, title 48px, artist 36px, bar 8px)
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `600 ${labelFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(copy.songLabel, MARGIN_X, cursorY);
  cursorY += labelLineH + 18;

  const coverY = cursorY + Math.round((songBodyH - coverSize) / 2);
  drawArtworkOrFallback(ctx, MARGIN_X, coverY, coverSize, palette, artworkImage);

  const infoX = MARGIN_X + coverSize + songGapX;
  let songCursorY = cursorY + Math.round((songBodyH - songTextStackH) / 2);

  ctx.font = `700 ${songTitleFont}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.ink;
  songTitleLines.forEach((line, idx) => {
    ctx.fillText(line, infoX, songCursorY + idx * songTitleLineH);
  });
  songCursorY += songTitleLines.length * songTitleLineH + 8;

  ctx.font = '500 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.inkSecondary;
  if (songArtistLines[0]) {
    ctx.fillText(songArtistLines[0], infoX, songCursorY);
  }
  songCursorY += 42 + 22;

  // Progress bar 8px
  drawRoundedRectPath(ctx, infoX, songCursorY, songInfoW, 8, 4);
  ctx.fillStyle = palette.rule;
  ctx.fill();
  drawRoundedRectPath(ctx, infoX, songCursorY, songInfoW * 0.44, 8, 4);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(infoX + songInfoW * 0.44, songCursorY + 4, 11, 0, Math.PI * 2);
  ctx.fillStyle = palette.accent;
  ctx.fill();

  cursorY += songBodyH + halfGap;
  ctx.restore();

  drawRule(ctx, MARGIN_X, CARD_WIDTH - MARGIN_X, cursorY, palette.rule);
  cursorY += halfGap;

  // 5) Grid 2 Kolom (Pelajaran terbesar | Yang bikin bangga)
  const splitX = CARD_WIDTH / 2;
  const rightColX = splitX + colGap / 2;

  ctx.save();
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(splitX, cursorY + 2);
  ctx.lineTo(splitX, cursorY + gridBlockH);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Left: Pelajaran terbesar
  ctx.font = `600 ${labelFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(copy.lessonLabel, MARGIN_X, cursorY);

  // Right: Yang bikin bangga
  ctx.fillText(copy.proudLabel, rightColX, cursorY);

  const gridBodyY = cursorY + labelLineH + 16;
  ctx.font = `500 ${gridFontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = palette.ink;
  lessonLines.forEach((line, idx) => {
    ctx.fillText(line, MARGIN_X, gridBodyY + idx * gridLineH);
  });
  proudLines.forEach((line, idx) => {
    ctx.fillText(line, rightColX, gridBodyY + idx * gridLineH);
  });
  ctx.restore();

  cursorY += gridBlockH;

  // 6) Kotak Surat Pendek (tinggi dinamis, hanya jika ada)
  if (letter) {
    cursorY += sectionGap;
    const noteY = cursorY;

    ctx.save();
    drawRoundedRectPath(ctx, MARGIN_X, noteY, CONTENT_W, letterBlockH, 24);
    ctx.fillStyle = palette.noteBg;
    ctx.fill();

    // Border putus-putus halus
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = palette.noteBorder;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);

    // Garis vertikal aksen mustard di kiri
    drawRoundedRectPath(ctx, MARGIN_X, noteY + 18, 6, letterBlockH - 36, 3);
    ctx.fillStyle = palette.accent;
    ctx.fill();

    // Ikon amplop kecil
    drawEnvelopeGlyph(ctx, MARGIN_X + CONTENT_W - 64, noteY + notePadTop + 10, 32, 22, palette.accent);

    // Header surat: Instrument Serif Italic 48px
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = 'italic 400 48px "Instrument Serif", Georgia, serif';
    ctx.fillStyle = palette.accent;
    ctx.fillText(letterHeaderLine, MARGIN_X + notePadLeft, noteY + notePadTop);

    // Isi surat: Plus Jakarta Sans 40px (#F1F5F9 on dark)
    ctx.font = `500 ${letterFontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = palette.inkLetter;
    letterLines.forEach((line, idx) => {
      ctx.fillText(line, MARGIN_X + notePadLeft, noteY + notePadTop + 54 + 16 + idx * letterLineH);
    });
    ctx.restore();

    cursorY += letterBlockH + halfGap;
  } else {
    cursorY += halfGap;
  }

  // 7) Footer ("Tulis harapanmu di Skyear 2026" 36px SemiBold + PUBLIC_SITE_URL 40px Bold)
  drawRule(ctx, MARGIN_X, CARD_WIDTH - MARGIN_X, cursorY, palette.rule);
  cursorY += halfGap;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = '600 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText(copy.footerCta, MARGIN_X, cursorY);

  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accent;
  ctx.fillText(PUBLIC_SITE_URL, MARGIN_X, cursorY + 56);

  // Decorative paired stars on right
  drawFourPointStar(ctx, CARD_WIDTH - MARGIN_X - 24, cursorY + 50, 26, palette.accent, 0.92);
  drawFourPointStar(ctx, CARD_WIDTH - MARGIN_X - 72, cursorY + 22, 11, palette.star, 0.62);
  ctx.restore();

  // Tutup transform fitScale (jika aktif)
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
  theme: CardTheme = data.theme,
  lang: Lang = 'id',
  preloadedArtwork?: HTMLImageElement | null
): Promise<Blob> {
  await ensureCardFontsLoaded();

  const artworkUrl = resolveSongDisplay(data.song, lang).artworkUrl;
  const artworkImage =
    preloadedArtwork ?? (await loadArtworkImage(artworkUrl, 3000));
  const canvas = document.createElement('canvas');
  renderCardToCanvas(canvas, data, theme, artworkImage, lang);

  try {
    return await canvasToPngBlob(canvas);
  } catch {
    renderCardToCanvas(canvas, data, theme, null, lang);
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
