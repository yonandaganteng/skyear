import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ModerationErrorCode,
  ModerationErrorMeta,
  NewWishInput,
  Wish,
  WishDto,
  WishInsertDto,
} from '../types';
import { FIELD_LIMITS, MAX_VISIBLE_STARS } from '../types';
import {
  getWishRateLimitStatus,
  recordWishSubmissionTimestamp,
  validateWishSubmission,
} from './moderation';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class WishServiceError extends Error {
  public readonly code: ModerationErrorCode | 'NETWORK';
  public readonly meta?: ModerationErrorMeta;

  constructor(code: ModerationErrorCode | 'NETWORK', meta?: ModerationErrorMeta) {
    super(code);
    this.name = 'WishServiceError';
    this.code = code;
    this.meta = meta;
  }
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

const LOCAL_WISHES_KEY = 'skyear2026_demo_wishes_v3';
const LOCAL_LIKED_IDS_KEY = 'skyear2026_liked_ids_v1';
const LOCAL_REPORTED_IDS_KEY = 'skyear2026_reported_ids_v1';
const MY_WISHES_KEY = 'skyear_my_wishes';

const DEMO_MESSAGES: string[] = [
  'Semoga di 2027 hati terasa lebih lapang dan tidur lebih nyenyak.',
  'Ibu dan Bapak selalu sehat panjang umur sampai bisa liburan bareng.',
  'Berani pindah jalur karir ke bidang yang benar-benar aku cintai.',
  'Ketemu seseorang yang pulang terasa seperti rumah.',
  'Bisa menyelesaikan half-marathon pertama dan lebih sayang sama tubuh sendiri.',
  'Tabungan cukup buat bawa keluarga lihat laut timur Indonesia.',
  'Berhenti membandingkan perjalanan sendiri dengan timeline orang lain.',
  'Proyek kecil yang aku mulai dari kamar bisa bermanfaat buat ribuan orang.',
  'Semoga rezeki mengalir lancar dan semua tanggung jawab lunas dengan tenang.',
  'Lihat bintang di langit sunyi tanpa layar HP sebelum akhir 2027.',
  'Kurangi overthinking, perbanyak ngobrol jujur sama diri sendiri.',
  'Semoga yang bertahan di 2026 mendapat kabar baik besar di awal 2027.',
  'Lulus tepat waktu dengan hasil terbaik dan banggain orang tua.',
  'Menulis satu buku kecil yang sudah lama tertunda di catatan.',
  'Punya waktu lebih banyak buat ngopi sore bareng sahabat lama.',
  'Belajar bilang tidak pada hal yang menguras energi.',
  'Kesehatan mental makin stabil dan hari-hari terasa lebih ringan.',
  'Bisa kerja dari tempat yang udaranya sejuk dan tenang.',
  'Lebih sabar menghadapi proses yang butuh waktu panjang.',
  'Membuka usaha kecil pertama bareng adik di pertengahan 2027.',
  'Bisa umroh atau jalan-jalan spiritual bersama keluarga.',
  'Melepaskan penyesalan 2026 dan menyambut lembaran baru dengan senyum.',
  'Konsisten olahraga minimal tiga kali seminggu sepanjang tahun.',
  'Semoga semua teman yang sedang berjuang segera ketemu jalan terangnya.',
  'Belajar masak lima menu baru buat makan malam bareng di rumah.',
  'Naik jabatan atau dapat tempat kerja yang lebih menghargai waktu hidup.',
  'Diberi keberanian buat minta maaf dan memulai ulang dengan tulus.',
  'Punya ruang kerja rapi dengan jendela yang menghadap langit.',
  'Lebih sering menulis jurnal syukur setiap malam sebelum tidur.',
  'Semoga tahun 2027 jadi tahun penuh tawa yang nggak dibuat-buat.',
];

// --- DTO <-> Domain Mappers (strict boundary) ---

export function mapWishDtoToDomain(dto: WishDto): Wish {
  return {
    id: dto.id,
    message: dto.message,
    position: {
      x: dto.x_pos,
      y: dto.y_pos,
    },
    likeCount: dto.like_count,
    reportCount: dto.report_count,
    isHidden: dto.is_hidden,
    createdAt: dto.created_at,
  };
}

function mapLegacyOrDtoToDto(raw: unknown): WishDto | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.message !== 'string') return null;

  const pos = obj.position as Record<string, unknown> | undefined;
  const xPos =
    typeof obj.x_pos === 'number'
      ? obj.x_pos
      : typeof pos?.x === 'number'
        ? pos.x
        : 0.5;
  const yPos =
    typeof obj.y_pos === 'number'
      ? obj.y_pos
      : typeof pos?.y === 'number'
        ? pos.y
        : 0.25;

  const likeCount =
    typeof obj.like_count === 'number'
      ? obj.like_count
      : typeof obj.likeCount === 'number'
        ? obj.likeCount
        : 1;
  const reportCount =
    typeof obj.report_count === 'number'
      ? obj.report_count
      : typeof obj.reportCount === 'number'
        ? obj.reportCount
        : 0;
  const isHidden =
    typeof obj.is_hidden === 'boolean'
      ? obj.is_hidden
      : typeof obj.isHidden === 'boolean'
        ? obj.isHidden
        : false;
  const createdAt =
    typeof obj.created_at === 'string'
      ? obj.created_at
      : typeof obj.createdAt === 'string'
        ? obj.createdAt
        : new Date().toISOString();

  return {
    id: obj.id,
    message: obj.message.slice(0, FIELD_LIMITS.wish),
    x_pos: xPos,
    y_pos: yPos,
    like_count: Math.max(0, likeCount),
    report_count: Math.max(0, reportCount),
    is_hidden: isHidden,
    created_at: createdAt,
  };
}

// --- Deterministic Seeded Demo Data (Mulberry32 + Rejection Sampling) ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isInsideHeroCenterExclusion(x: number, y: number): boolean {
  return x > 0.25 && x < 0.75 && y > 0.34 && y < 0.76;
}

function createSeededDemoDtos(count = 96): WishDto[] {
  const now = Date.now();
  const rand = mulberry32(20261231);
  const placed: { x: number; y: number }[] = [];
  const list: WishDto[] = [];

  for (let i = 0; i < count; i += 1) {
    let chosenX = 0.1;
    let chosenY = 0.15;
    let accepted = false;
    let minSpacing = 0.068;

    for (let attempt = 0; attempt < 90; attempt += 1) {
      if (attempt === 45) minSpacing = 0.048;
      if (attempt === 70) minSpacing = 0.032;

      const x = 0.05 + rand() * 0.9;
      const y = 0.08 + rand() * 0.8;

      if (attempt < 75 && isInsideHeroCenterExclusion(x, y)) continue;

      let tooClose = false;
      for (const p of placed) {
        const dx = (x - p.x) * 1.15;
        const dy = y - p.y;
        if (Math.hypot(dx, dy) < minSpacing) {
          tooClose = true;
          break;
        }
      }

      if (!tooClose) {
        chosenX = x;
        chosenY = y;
        accepted = true;
        break;
      }
    }

    if (!accepted) {
      const edgeSide = rand();
      chosenX = edgeSide < 0.5 ? 0.06 + rand() * 0.22 : 0.72 + rand() * 0.22;
      chosenY = 0.09 + rand() * 0.76;
    }

    placed.push({ x: chosenX, y: chosenY });
    const minutesAgo = i === 0 ? 12 : Math.floor(20 + i * 68 + rand() * 45);

    list.push({
      id: `demo-${i + 1}`,
      message: DEMO_MESSAGES[i % DEMO_MESSAGES.length],
      x_pos: Number(chosenX.toFixed(4)),
      y_pos: Number(chosenY.toFixed(4)),
      like_count: 3 + Math.floor(rand() * 138),
      report_count: 0,
      is_hidden: false,
      created_at: new Date(now - minutesAgo * 60 * 1000).toISOString(),
    });
  }
  return list;
}

// --- Safe localStorage Adapters ---

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalWishDtos(): WishDto[] {
  const stored = readJsonStorage<unknown>(LOCAL_WISHES_KEY, null);
  if (Array.isArray(stored) && stored.length > 0) {
    const valid = stored
      .map(mapLegacyOrDtoToDto)
      .filter((item): item is WishDto => item !== null);
    if (valid.length > 0) return valid;
  }
  const seeded = createSeededDemoDtos(96);
  writeJsonStorage(LOCAL_WISHES_KEY, seeded);
  return seeded;
}

function saveLocalWishDtos(dtos: WishDto[]): void {
  writeJsonStorage(LOCAL_WISHES_KEY, dtos);
}

function readIdLookupMap(key: string): Record<string, true> {
  const raw = readJsonStorage<unknown>(key, []);
  const map: Record<string, true> = {};
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === 'string' && entry) map[entry] = true;
    }
  } else if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      if (v) map[k] = true;
    }
  }
  return map;
}

function writeIdLookupFlag(key: string, id: string): void {
  const map = readIdLookupMap(key);
  map[id] = true;
  writeJsonStorage(key, Object.keys(map));
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getLikedWishIds(): Record<string, true> {
  return readIdLookupMap(LOCAL_LIKED_IDS_KEY);
}

export function getReportedWishIds(): Record<string, true> {
  return readIdLookupMap(LOCAL_REPORTED_IDS_KEY);
}

export interface WishBatchResult {
  wishes: Wish[];
  totalCount: number;
}

export function getMyWishIds(): string[] {
  const raw = readJsonStorage<unknown>(MY_WISHES_KEY, []);
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item && !seen.has(item)) {
      seen.add(item);
      valid.push(item);
    }
  }
  return valid;
}

function recordMyWishId(id: string): void {
  const existing = getMyWishIds().filter((item) => item !== id);
  writeJsonStorage(MY_WISHES_KEY, [id, ...existing]);
}

function prioritizePinnedWishes(
  pool: Wish[],
  pinnedIds: string[],
  shuffle: boolean
): Wish[] {
  const byId = new Map<string, Wish>();
  for (const w of pool) byId.set(w.id, w);

  const pinnedSet = new Set(pinnedIds);
  const pinned: Wish[] = [];
  for (const id of pinnedIds) {
    const found = byId.get(id);
    if (found && !found.isHidden) pinned.push(found);
  }

  const others = pool.filter((w) => !pinnedSet.has(w.id));
  const orderedOthers = shuffle
    ? shuffleArray(others)
    : [...others].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return [...pinned, ...orderedOthers].slice(0, MAX_VISIBLE_STARS);
}

export async function fetchWishes(
  shuffle = false,
  pinnedIds: string[] = getMyWishIds()
): Promise<WishBatchResult> {
  if (supabase) {
    const { data, count, error } = await supabase
      .from('wishes')
      .select('*', { count: 'exact' })
      .eq('is_hidden', false)
      .order('created_at', { ascending: false })
      .limit(320);

    if (error) {
      console.error('[Skyear 2026] Gagal memuat harapan:', error.message);
      throw new WishServiceError('NETWORK');
    }

    const pool = ((data as WishDto[]) ?? []).map(mapWishDtoToDomain);
    const poolIds = new Set(pool.map((w) => w.id));
    const missingPinned = pinnedIds.filter(
      (id) => !poolIds.has(id) && UUID_REGEX.test(id)
    );

    // Pastikan bintang milik user tetap ikut terambil meski sudah melewati batas 320 terbaru
    if (missingPinned.length > 0) {
      const { data: extraData, error: extraError } = await supabase
        .from('wishes')
        .select('*')
        .in('id', missingPinned)
        .eq('is_hidden', false);
      if (extraError) {
        console.error('[Skyear 2026] Gagal memuat bintang milik user:', extraError.message);
      } else if (Array.isArray(extraData)) {
        for (const dto of extraData as WishDto[]) {
          pool.push(mapWishDtoToDomain(dto));
        }
      }
    }

    return {
      wishes: prioritizePinnedWishes(pool, pinnedIds, shuffle),
      totalCount: count ?? pool.length,
    };
  }

  const pool = loadLocalWishDtos()
    .filter((dto) => !dto.is_hidden)
    .map(mapWishDtoToDomain);

  return {
    wishes: prioritizePinnedWishes(pool, pinnedIds, shuffle),
    totalCount: pool.length,
  };
}

export async function createWish(input: NewWishInput): Promise<Wish> {
  const rate = getWishRateLimitStatus();
  if (!rate.allowed) {
    throw new WishServiceError('RATE_LIMITED', { retryMinutes: rate.retryAfterMinutes });
  }

  const validation = validateWishSubmission(input.message);
  if (!validation.isValid) {
    throw new WishServiceError(validation.errorCode ?? 'EMPTY', validation.errorMeta);
  }

  const insertPayload: WishInsertDto = {
    message: validation.sanitizedText,
    x_pos: Number((0.08 + Math.random() * 0.84).toFixed(4)),
    y_pos: Number((0.12 + Math.random() * 0.7).toFixed(4)),
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('wishes')
      .insert(insertPayload)
      .select()
      .single();

    if (error) {
      console.error('[Skyear 2026] Gagal menyimpan harapan:', error.message);
      throw new WishServiceError('NETWORK');
    }

    recordWishSubmissionTimestamp();
    const created = mapWishDtoToDomain(data as WishDto);
    recordMyWishId(created.id);
    return created;
  }

  const newDto: WishDto = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message: insertPayload.message,
    x_pos: insertPayload.x_pos,
    y_pos: insertPayload.y_pos,
    like_count: 1,
    report_count: 0,
    is_hidden: false,
    created_at: new Date().toISOString(),
  };

  saveLocalWishDtos([newDto, ...loadLocalWishDtos()]);
  recordWishSubmissionTimestamp();
  writeIdLookupFlag(LOCAL_LIKED_IDS_KEY, newDto.id);
  recordMyWishId(newDto.id);
  return mapWishDtoToDomain(newDto);
}

export async function incrementWishLike(wishId: string): Promise<number | null> {
  if (getLikedWishIds()[wishId]) return null;

  if (supabase) {
    const { data, error } = await supabase.rpc('increment_wish_like', {
      target_wish_id: wishId,
    });

    if (error) {
      console.error('[Skyear 2026] Gagal memanggil increment_wish_like:', error.message);
      throw new WishServiceError('NETWORK');
    }

    writeIdLookupFlag(LOCAL_LIKED_IDS_KEY, wishId);
    return typeof data === 'number' ? data : null;
  }

  const dtos = loadLocalWishDtos();
  let updatedCount: number | null = null;
  const next = dtos.map((dto) => {
    if (dto.id !== wishId) return dto;
    updatedCount = dto.like_count + 1;
    return { ...dto, like_count: updatedCount };
  });
  saveLocalWishDtos(next);
  writeIdLookupFlag(LOCAL_LIKED_IDS_KEY, wishId);
  return updatedCount;
}

export async function reportWish(
  wishId: string,
  reason = 'tidak-pantas'
): Promise<{ hidden: boolean }> {
  if (supabase) {
    const { data, error } = await supabase.rpc('report_wish', {
      target_wish_id: wishId,
      report_reason: reason,
    });

    if (error) {
      console.error('[Skyear 2026] Gagal memanggil report_wish:', error.message);
      throw new WishServiceError('NETWORK');
    }

    writeIdLookupFlag(LOCAL_REPORTED_IDS_KEY, wishId);
    return { hidden: Boolean(data) };
  }

  const dtos = loadLocalWishDtos();
  let hidden = false;
  const next = dtos.map((dto) => {
    if (dto.id !== wishId) return dto;
    const nextReports = dto.report_count + 1;
    hidden = nextReports >= 3;
    return { ...dto, report_count: nextReports, is_hidden: hidden };
  });
  saveLocalWishDtos(next);
  writeIdLookupFlag(LOCAL_REPORTED_IDS_KEY, wishId);
  return { hidden };
}
