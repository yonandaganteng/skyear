import type { SelectedSong } from '../types';
import { FIELD_LIMITS } from '../types';

interface ITunesTrackResult {
  trackName?: string;
  artistName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
}

interface ITunesSearchResponse {
  resultCount?: number;
  results?: ITunesTrackResult[];
}

export const RECOMMENDED_SONGS: SelectedSong[] = [
  { title: 'Evaluasi', artist: 'Hindia' },
  { title: 'Satu Bulan', artist: 'Bernadya' },
  { title: 'Bertaut', artist: 'Nadin Amizah' },
  { title: 'Hati-Hati di Jalan', artist: 'Tulus' },
  { title: 'Malibu Nights', artist: 'LANY' },
];

export function upgradeArtworkUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/100x100bb/i, '300x300bb');
}

export function formatSongLabel(song: Pick<SelectedSong, 'title' | 'artist'>): string {
  return `${song.artist} - ${song.title}`.slice(0, FIELD_LIMITS.songText);
}

function mapTrackDtoToSong(dto: ITunesTrackResult): SelectedSong | null {
  if (!dto.trackName || !dto.artistName) return null;
  return {
    title: dto.trackName.trim(),
    artist: dto.artistName.trim(),
    artworkUrl: upgradeArtworkUrl(dto.artworkUrl100),
    previewUrl: dto.previewUrl || undefined,
  };
}

/**
 * Mencari lagu lewat iTunes Search API (tanpa API key / backend).
 * Mengembalikan domain model `SelectedSong[]` (DTO iTunes tidak bocor ke UI).
 */
export async function searchSongs(
  query: string,
  signal?: AbortSignal
): Promise<SelectedSong[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(
    trimmed
  )}&media=music&entity=song&country=ID&limit=6`;

  const response = await fetch(endpoint, { signal });
  if (!response.ok) {
    throw new Error(`iTunes Search error (${response.status})`);
  }

  const payload = (await response.json()) as ITunesSearchResponse;
  if (!Array.isArray(payload.results)) return [];

  const mapped: SelectedSong[] = [];
  for (const item of payload.results) {
    const song = mapTrackDtoToSong(item);
    if (song) mapped.push(song);
  }
  return mapped;
}
