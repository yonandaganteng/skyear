import type { ModerationResult, RateLimitStatus } from '../types';
import { FIELD_LIMITS, MAX_WISHES_PER_HOUR } from '../types';

const RATE_LIMIT_KEY = 'skyear2026_wish_timestamps_v1';
const HOUR_MS = 60 * 60 * 1000;

/**
 * Daftar kata kasar (Bahasa Indonesia & Inggris).
 * Dicek setelah normalisasi leetspeak, sensor simbol, dan pemisah spasi/simbol.
 */
const PROFANITY_LIST: string[] = [
  // Bahasa Indonesia
  'anjing',
  'anjir',
  'anjay',
  'anying',
  'babi',
  'bangsat',
  'bgst',
  'bajingan',
  'brengsek',
  'kampret',
  'kontol',
  'kntl',
  'memek',
  'mmk',
  'ngentot',
  'ngntt',
  'entot',
  'jancok',
  'jancuk',
  'jnck',
  'pantek',
  'pntk',
  'puki',
  'pukimak',
  'pepek',
  'lonte',
  'pelacur',
  'jablay',
  'tolol',
  'goblok',
  'gblk',
  'idiot',
  'begok',
  'bego',
  'setan',
  'keparat',
  'tai',
  'taek',
  'cok',
  'asu',
  'sialan',
  'bangke',
  'bokep',
  'colmek',
  'coli',
  'sepong',
  'tetek',
  'toket',
  'bencong',
  'pecun',
  'sundal',
  'kimak',
  'bacot',
  'bct',
  'ngewe',
  'ewe',
  // Bahasa Inggris
  'fuck',
  'fucker',
  'fucking',
  'fck',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'dick',
  'pussy',
  'cunt',
  'whore',
  'slut',
  'nigger',
  'faggot',
  'retard',
  'porn',
  'kys',
];

// Kata pendek dicek sebagai kata utuh agar tidak false-positive
// (mis. "tai" ≠ "pantai", "asu" ≠ "kasur"/"masuk")
const STRICT_WORD_BOUNDARY_TERMS = new Set(['tai', 'asu', 'cok', 'bct', 'ewe', 'kys', 'fck', 'mmk']);

// Deteksi sensor simbol (mis. "f*ck", "sh*t", "a*j*ng", "b*ngs*t")
const CENSORED_PROFANITY_PATTERNS: RegExp[] = [
  /\bf[*_.\-x#@u]+c+k+\b/i,
  /\bs+h+[*_.\-x#@!i1]+t+\b/i,
  /\bb+[*_.\-x#@!i1]+t+c+h+\b/i,
  /\ba+[n*_.\-x#@]+j+[*_.\-x#@!i1]+n+g+\b/i,
  /\bb+[a4*_.\-x#@]+n+g+s+[a4*_.\-x#@]+t+\b/i,
  /\bk+[o0*_.\-x#@]+n+t+[o0*_.\-x#@]+l+\b/i,
  /\bm+[e3*_.\-x#@]+m+[e3*_.\-x#@]+k+\b/i,
  /\bj+[a4*_.\-x#@]+n+c+[o0u*_.\-x#@]+k+\b/i,
  /\bn+g+[e3*_.\-x#@]+n+t+[o0*_.\-x#@]+t+\b/i,
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '!': 'i',
  '|': 'i',
  '2': 'z',
  '3': 'e',
  '4': 'a',
  '@': 'a',
  '5': 's',
  '$': 's',
  '6': 'g',
  '7': 't',
  '+': 't',
  '8': 'b',
  '9': 'g',
};

// Deteksi URL / tautan / domain
const URL_REGEX =
  /(https?:\/\/\S+|www\.\S+|\b[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.(?:com|net|org|id|co\.id|my\.id|web\.id|xyz|io|me|gg|ly|link|app|site|shop|store|online|info|tv|cc|tk|ml|ga|cf|gq|top|vip|bet|click|live)\b(?:\/\S*)?|\b(?:bit\.ly|tinyurl\.com|s\.id|t\.me|wa\.me|youtu\.be|linktr\.ee|shorturl\.at)\b)/i;

// Deteksi nomor HP / WA / promosi spam kontak
const WA_KEYWORD_REGEX =
  /\b(?:wa|whatsapp|w\.a|whatapp|japri|chat\s*me|hubungi\s*(?:saya|aku|kami|no|nomor)|open\s*bo|slot\s*gacor|judi\s*online|maxwin|zeus\s*gacor|pinjol|dm\s*(?:me|ig|aja|saya|aku))\b/i;

const PHONE_REGEX =
  /(?:(?:\+|00)?62[\s.\-()]*|0)8(?:[\s.\-()]*\d){7,12}\b|(?:\+|00)[1-9](?:[\s.\-()]*\d){7,14}\b|\b0[2-9](?:[\s.\-()]*\d){7,12}\b|\b8\d{2}[\s.\-]\d{3,4}[\s.\-]\d{3,4}\b|\b\d{3,4}[.\-]\d{3,4}[.\-]\d{3,4}\b|\b\d{9,15}\b/;

// Deteksi username / mention media sosial (@username, ig: ..., tiktok: ...)
const HANDLE_REGEX =
  /(?:^|[\s(,;:])@[a-zA-Z0-9._]{2,30}\b|\b(?:ig|instagram|tiktok|tt|tele|telegram|line|discord|twitter|x|fb)\s*[:=\-]\s*@?[a-zA-Z0-9._]{2,30}\b/i;

const EXCESSIVE_REPEAT_REGEX = /(.)\1{6,}/;

export function normalizeForModeration(input: string): string {
  const lowered = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

  let mapped = '';
  for (const ch of lowered) {
    mapped += LEET_MAP[ch] ?? ch;
  }
  return mapped;
}

function collapseObfuscatedText(normalized: string): string {
  return normalized
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b([a-z])\s+(?=[a-z]\b)/g, '$1')
    .replace(/([a-z])\1{2,}/g, '$1$1')
    .trim();
}

function collapseToSingleLetters(normalized: string): string {
  return normalized.replace(/[^a-z]/g, '').replace(/([a-z])\1+/g, '$1');
}

export function containsProfanity(text: string): boolean {
  const rawLower = text.toLowerCase();
  if (CENSORED_PROFANITY_PATTERNS.some((pattern) => pattern.test(rawLower))) {
    return true;
  }

  const normalized = normalizeForModeration(text);
  const collapsed = collapseObfuscatedText(normalized);
  const singleLetterStream = collapseToSingleLetters(normalized);

  const tokens = new Set(collapsed.split(/\s+/).filter(Boolean));
  const rawTokens = new Set(
    normalized
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
  );

  for (const term of PROFANITY_LIST) {
    const collapsedTerm = term.replace(/([a-z])\1+/g, '$1');

    if (STRICT_WORD_BOUNDARY_TERMS.has(term)) {
      if (tokens.has(term) || rawTokens.has(term)) return true;
      for (const token of tokens) {
        if (token.replace(/([a-z])\1+/g, '$1') === collapsedTerm) return true;
      }
      continue;
    }

    const wordPattern = new RegExp(`\\b${term}\\b`, 'i');
    if (wordPattern.test(collapsed) || wordPattern.test(normalized)) return true;

    for (const token of tokens) {
      const reduced = token.replace(/([a-z])\1+/g, '$1');
      if (reduced === collapsedTerm || (collapsedTerm.length >= 5 && reduced.includes(collapsedTerm))) {
        return true;
      }
    }

    if (collapsedTerm.length >= 5 && singleLetterStream.includes(collapsedTerm)) {
      const spacedPattern = new RegExp(term.split('').join('[\\s.*_\\-/\\\\]{0,2}'), 'i');
      if (spacedPattern.test(normalized)) return true;
    }
  }

  return false;
}

export function cleanWhitespace(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export interface ModerateOptions {
  minLength?: number;
  maxLength?: number;
  allowEmpty?: boolean;
  singleWord?: boolean;
  fieldLabel?: string;
}

export function moderateText(rawText: string, options: ModerateOptions = {}): ModerationResult {
  const {
    minLength = 4,
    maxLength = 140,
    allowEmpty = false,
    singleWord = false,
    fieldLabel = 'Teks',
  } = options;

  const sanitizedText = cleanWhitespace(rawText);

  if (!sanitizedText) {
    if (allowEmpty) return { isValid: true, sanitizedText: '' };
    return {
      isValid: false,
      errorCode: 'EMPTY',
      reason: `${fieldLabel} tidak boleh kosong.`,
      sanitizedText,
    };
  }

  if (singleWord && /\s/.test(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'MULTI_WORD',
      reason: `${fieldLabel} cukup 1 kata saja ya (tanpa spasi).`,
      sanitizedText,
    };
  }

  if (sanitizedText.length < minLength) {
    return {
      isValid: false,
      errorCode: 'TOO_SHORT',
      errorMeta: { min: minLength },
      reason: `${fieldLabel} minimal ${minLength} karakter.`,
      sanitizedText,
    };
  }

  if (sanitizedText.length > maxLength) {
    return {
      isValid: false,
      errorCode: 'TOO_LONG',
      errorMeta: { max: maxLength },
      reason: `${fieldLabel} maksimal ${maxLength} karakter.`,
      sanitizedText,
    };
  }

  if (URL_REGEX.test(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'HAS_LINK',
      reason: 'URL atau tautan tidak diperbolehkan di Skyear 2026.',
      sanitizedText,
    };
  }

  if (PHONE_REGEX.test(sanitizedText) || WA_KEYWORD_REGEX.test(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'HAS_CONTACT',
      reason: 'Nomor HP/WA atau ajakan kontak tidak diperbolehkan.',
      sanitizedText,
    };
  }

  if (HANDLE_REGEX.test(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'HAS_HANDLE',
      reason: 'Username media sosial (@handle) tidak diperbolehkan.',
      sanitizedText,
    };
  }

  if (EXCESSIVE_REPEAT_REGEX.test(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'SPAM',
      reason: 'Hindari pengulangan karakter yang berlebihan.',
      sanitizedText,
    };
  }

  if (containsProfanity(sanitizedText)) {
    return {
      isValid: false,
      errorCode: 'PROFANITY',
      reason: 'Mohon gunakan bahasa yang baik dan positif untuk langit bersama.',
      sanitizedText,
    };
  }

  return { isValid: true, sanitizedText };
}

export function validateWishSubmission(message: string): ModerationResult {
  return moderateText(message, {
    minLength: 6,
    maxLength: FIELD_LIMITS.wish,
    fieldLabel: 'Harapan',
  });
}

// --- Rate limiter localStorage: maksimal 2 harapan per jam per perangkat ---

function readWishTimestamps(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cutoff = Date.now() - HOUR_MS;
    return parsed
      .map((v) => Number(v))
      .filter((ts) => Number.isFinite(ts) && ts > cutoff)
      .sort((a, b) => a - b);
  } catch {
    return [];
  }
}

export function getWishRateLimitStatus(): RateLimitStatus {
  const recent = readWishTimestamps();
  const remaining = Math.max(0, MAX_WISHES_PER_HOUR - recent.length);
  if (remaining > 0) {
    return { allowed: true, remaining, retryAfterMinutes: 0 };
  }
  const oldest = recent[0] ?? Date.now();
  const retryAfterMs = Math.max(0, oldest + HOUR_MS - Date.now());
  return {
    allowed: false,
    remaining: 0,
    retryAfterMinutes: Math.max(1, Math.ceil(retryAfterMs / 60000)),
  };
}

export function recordWishSubmissionTimestamp(): void {
  if (typeof window === 'undefined') return;
  const recent = readWishTimestamps();
  recent.push(Date.now());
  try {
    window.localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
  } catch {
    // Abaikan error quota storage
  }
}
