import type { SelectedSong } from '../types';
import { FIELD_LIMITS } from '../types';

interface DeezerTrackDto {
  title?: string;
  title_short?: string;
  artist?: { name?: string };
  album?: { cover_medium?: string; cover_big?: string };
  preview?: string;
}

interface DeezerJsonpResponse {
  data?: DeezerTrackDto[];
}

interface SongsApiResponse {
  results?: SelectedSong[];
}

export const RECOMMENDED_SONGS: SelectedSong[] = [
  { title: 'Evaluasi', artist: 'Hindia' },
  { title: 'Satu Bulan', artist: 'Bernadya' },
  { title: 'Bertaut', artist: 'Nadin Amizah' },
  { title: 'Hati-Hati di Jalan', artist: 'Tulus' },
  { title: 'Malibu Nights', artist: 'LANY' },
];

export function formatSongLabel(song: Pick<SelectedSong, 'title' | 'artist'>): string {
  return `${song.artist} - ${song.title}`.slice(0, FIELD_LIMITS.songText);
}

function normalizeSelectedSong(item: Partial<SelectedSong>): SelectedSong | null {
  const title = (item.title ?? '').trim();
  const artist = (item.artist ?? '').trim();
  if (!title || !artist) return null;
  return {
    title,
    artist,
    artworkUrl: item.artworkUrl?.trim() || undefined,
    previewUrl: item.previewUrl?.trim() || undefined,
  };
}

function mapDeezerTracks(payload: DeezerJsonpResponse): SelectedSong[] {
  if (!Array.isArray(payload.data)) return [];
  const mapped: SelectedSong[] = [];
  for (const item of payload.data) {
    const song = normalizeSelectedSong({
      title: item.title_short || item.title || '',
      artist: item.artist?.name || '',
      artworkUrl: item.album?.cover_medium || item.album?.cover_big || '',
      previewUrl: item.preview || '',
    });
    if (song) mapped.push(song);
  }
  return mapped;
}

/**
 * Fallback Deezer JSONP (output=jsonp) bila endpoint `/api/songs` tidak tersedia
 * seperti pada preview statis tanpa serverless function.
 */
function fetchViaDeezerJsonp(query: string, signal?: AbortSignal): Promise<SelectedSong[]> {
  return new Promise<SelectedSong[]>((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('JSONP unavailable outside browser'));
      return;
    }

    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const cbName = `__skyearDeezerCb_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const script = document.createElement('script');
    const win = window as unknown as Record<string, unknown>;
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', handleAbort);
      script.remove();
      delete win[cbName];
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Deezer JSONP timeout'));
    }, 4000);

    win[cbName] = (payload: DeezerJsonpResponse) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(mapDeezerTracks(payload));
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Deezer JSONP script error'));
    };

    signal?.addEventListener('abort', handleAbort, { once: true });

    script.src = `https://api.deezer.com/search?q=${encodeURIComponent(
      query
    )}&limit=6&output=jsonp&callback=${cbName}`;
    script.async = true;
    document.head.appendChild(script);
  });
}

/**
 * Mencari lagu lewat endpoint same-origin `/api/songs` (Vite middleware / Vercel Serverless
 * yang memanggil Deezer Public Search API di sisi server).
 * Otomatis fallback ke Deezer JSONP jika `/api/songs` gagal.
 */
export async function searchSongs(
  query: string,
  signal?: AbortSignal
): Promise<SelectedSong[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // 1) Utama: same-origin `/api/songs`
  try {
    const response = await fetch(`/api/songs?q=${encodeURIComponent(trimmed)}&limit=6`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const text = await response.text();
      if (text.trimStart().startsWith('{')) {
        const data = JSON.parse(text) as SongsApiResponse;
        if (Array.isArray(data.results)) {
          return data.results
            .map(normalizeSelectedSong)
            .filter((song): song is SelectedSong => song !== null);
        }
      }
    }
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
      throw err;
    }
    // Lanjut ke fallback Deezer JSONP
  }

  // 2) Fallback: Deezer JSONP
  return fetchViaDeezerJsonp(trimmed, signal);
}
