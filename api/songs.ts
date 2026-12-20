// Vercel Serverless Function untuk Deezer Public Search API.
// Proxy same-origin untuk menghindari kendala CORS di browser.

const MAX_QUERY_LENGTH = 80;
const UPSTREAM_TIMEOUT_MS = 5000;

interface ApiRequest {
  url?: string;
}

interface ApiResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

interface DeezerTrackItem {
  title?: string;
  title_short?: string;
  artist?: { name?: string };
  album?: { cover_medium?: string; cover_big?: string };
  preview?: string;
}

interface DeezerSearchPayload {
  data?: DeezerTrackItem[];
}

export interface SongResultDto {
  title: string;
  artist: string;
  artworkUrl: string;
  previewUrl: string;
}

function sendJson(
  res: ApiResponse,
  statusCode: number,
  body: { results: SongResultDto[]; error?: string },
  cacheable = statusCode === 200
): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader(
    'Cache-Control',
    cacheable ? 's-maxage=300, stale-while-revalidate=600' : 'no-store'
  );
  res.end(JSON.stringify(body));
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const incomingUrl = new URL(req.url ?? '/api/songs', 'https://skyear2026.yylabs.my.id');
    const q = (incomingUrl.searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH);

    if (q.length < 2) {
      sendJson(res, 200, { results: [] });
      return;
    }

    const rawLimit = Number(incomingUrl.searchParams.get('limit') ?? '6');
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(10, Math.floor(rawLimit)))
      : 6;

    const endpoint = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${limit}`;
    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      sendJson(res, 502, { results: [], error: 'upstream_error' }, false);
      return;
    }

    const data = (await response.json()) as DeezerSearchPayload;
    const rows = Array.isArray(data.data) ? data.data : [];

    const results: SongResultDto[] = rows
      .map((item) => ({
        title: (item.title_short || item.title || '').trim(),
        artist: (item.artist?.name || '').trim(),
        artworkUrl: (item.album?.cover_medium || item.album?.cover_big || '').trim(),
        previewUrl: (item.preview || '').trim(),
      }))
      .filter((item) => Boolean(item.title && item.artist));

    sendJson(res, 200, { results });
  } catch {
    sendJson(res, 502, { results: [], error: 'upstream_error' }, false);
  } finally {
    clearTimeout(timeoutId);
  }
}
