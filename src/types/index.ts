// Canonical DTOs, domain models, normalized state shapes, and shared limits.
// Strict boundary rule: src/types/ must NEVER import from src/lib/ or src/components/.

export type Lang = 'id' | 'en';

export type CardTheme = 'midnight' | 'mustard' | 'starlight';

export type AppView = 'landing' | 'wizard' | 'recap';

export const FIELD_LIMITS = {
  name: 22,
  bestMoment: 100,
  songText: 50,
  biggestLesson: 100,
  proudMoment: 80,
  wordOf2026: 15,
  letterTo: 25,
  letterBody: 120,
  wish: 140,
} as const;

export const MAX_VISIBLE_STARS = 80;
export const MAX_WISHES_PER_HOUR = 2;
export const PUBLIC_SITE_URL = 'skyear2026.yylabs.my.id';
export const NEW_YEAR_2027_MS = new Date('2027-01-01T00:00:00+07:00').getTime();

export type ModerationErrorCode =
  | 'EMPTY'
  | 'TOO_SHORT'
  | 'TOO_LONG'
  | 'MULTI_WORD'
  | 'HAS_LINK'
  | 'HAS_CONTACT'
  | 'HAS_HANDLE'
  | 'SPAM'
  | 'PROFANITY'
  | 'RATE_LIMITED';

export interface ModerationErrorMeta {
  min?: number;
  max?: number;
  retryMinutes?: number;
}

// --- 1. External DTOs (persistence / Supabase wire format) ---

export interface WishDto {
  id: string;
  message: string;
  x_pos: number;
  y_pos: number;
  like_count: number;
  report_count: number;
  is_hidden: boolean;
  created_at: string;
}

export interface WishInsertDto {
  message: string;
  x_pos: number;
  y_pos: number;
}

// --- 2. Core Domain Models (strict camelCase) ---

export interface StarPosition {
  x: number; // Normalized 0.08 - 0.92
  y: number; // Normalized 0.12 - 0.82
}

export interface Wish {
  id: string;
  message: string;
  position: StarPosition;
  likeCount: number;
  reportCount: number;
  isHidden: boolean;
  createdAt: string; // ISO-8601 timestamp
}

export interface WishStoreState {
  byId: Record<string, Wish>;
  visibleIds: string[];
  myWishIds: string[];
  totalCount: number;
  selectedId: string | null;
  launchingId: string | null;
  likedIds: Record<string, true>;
  reportedIds: Record<string, true>;
}

export interface SelectedSong {
  title: string;
  artist: string;
  artworkUrl?: string;
  previewUrl?: string;
}

export type SongSelection =
  | { kind: 'catalog'; song: SelectedSong }
  | { kind: 'manual'; label: string }
  | { kind: 'empty' };

export interface ShortLetter {
  to: string;   // '' jika dikosongkan; UI memetakan ke 'kamu' / 'you' lewat helper tunggal
  body: string; // selalu terisi (non-empty) saat objek ada
}

export interface WrappedData {
  name: string;               // '' jika dilewati
  bestMoment: string;
  song: SongSelection;
  biggestLesson: string;
  proudMoment: string;
  wordOf2026: string;
  letter: ShortLetter | null; // null jika dilewati/kosong
  theme: CardTheme;
}

export interface NewWishInput {
  message: string;
}

export interface ModerationResult {
  isValid: boolean;
  errorCode?: ModerationErrorCode;
  errorMeta?: ModerationErrorMeta;
  reason?: string;
  sanitizedText: string;
}

export interface RateLimitStatus {
  allowed: boolean;
  remaining: number;
  retryAfterMinutes: number;
}

export interface ThemeOption {
  id: CardTheme;
  label: string;
  subtitle: Record<Lang, string>;
  swatch: string;
}

export interface SongDisplayModel {
  title: string;
  artist: string;
  artworkUrl?: string;
  previewUrl?: string;
}

// --- 3. Pure View-Model Helpers (single source of truth) ---

export function resolveSongDisplay(selection: SongSelection, lang: Lang = 'id'): SongDisplayModel {
  const manualArtist = lang === 'en' ? '2026 Pick' : 'Pilihan 2026';
  if (selection.kind === 'catalog') {
    return {
      title: selection.song.title,
      artist: selection.song.artist,
      artworkUrl: selection.song.artworkUrl,
      previewUrl: selection.song.previewUrl,
    };
  }
  if (selection.kind === 'manual') {
    return {
      title: selection.label,
      artist: manualArtist,
    };
  }
  return {
    title: '—',
    artist: manualArtist,
  };
}

export function formatSongInputText(selection: SongSelection): string {
  if (selection.kind === 'catalog') {
    return `${selection.song.artist} - ${selection.song.title}`.slice(0, FIELD_LIMITS.songText);
  }
  if (selection.kind === 'manual') {
    return selection.label.slice(0, FIELD_LIMITS.songText);
  }
  return '';
}

export function formatLetterGreeting(letter: ShortLetter, lang: Lang = 'id'): string {
  const cleaned = letter.to.trim().replace(/[,.:;]+$/, '');
  if (lang === 'en') {
    if (!cleaned) return 'Dear you,';
    if (/^(dear|to)\b/i.test(cleaned)) return `${cleaned},`;
    return `Dear ${cleaned},`;
  }
  if (!cleaned) return 'Untuk kamu,';
  if (/^untuk\b/i.test(cleaned)) return `${cleaned},`;
  return `Untuk ${cleaned},`;
}

// --- 4. Shared Theme Metadata ---

export const CARD_THEMES: ThemeOption[] = [
  {
    id: 'midnight',
    label: 'Midnight Navy',
    subtitle: {
      id: 'Biru malam dalam & aksen emas',
      en: 'Deep night navy & gold accents',
    },
    swatch: 'linear-gradient(145deg, #0B132B 0%, #0F172A 55%, #1E293B 100%)',
  },
  {
    id: 'mustard',
    label: 'Mustard Glow',
    subtitle: {
      id: 'Sorot hangat emas mustard',
      en: 'Warm mustard gold horizon',
    },
    swatch: 'linear-gradient(145deg, #0B132B 0%, #3F3008 45%, #EAB308 100%)',
  },
  {
    id: 'starlight',
    label: 'Starlight Minimalist',
    subtitle: {
      id: 'Kanvas putih bersih & tinta navy',
      en: 'Clean starlight white & navy ink',
    },
    swatch: 'linear-gradient(145deg, #F8FAFC 0%, #E2E8F0 65%, #FEF3C7 100%)',
  },
];
