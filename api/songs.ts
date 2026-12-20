// Vercel Serverless Function untuk Deezer Public Search API.
// Menghindari error CORS dan redirect protokol custom `musics://` dari Apple iTunes.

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

function sendJson(res: ApiResponse, results: SongResultDto[]): void {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.end(JSON.stringify({ results }));
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  try {
    const incomingUrl = new URL(req.url ?? '/api/songs', 'https://skyear2026.yylabs.my.id');
    const q = (incomingUrl.searchParams.get('q') ?? '').trim();

    if (q.length < 2) {
      sendJson(res, []);
      return;
    }

    const rawLimit = Number(incomingUrl.searchParams.get('limit') ?? '6');
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(10, Math.floor(rawLimit)))
      : 6;

    const endpoint = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${limit}`;
    const response = await fetch(endpoint, {
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      sendJson(res, []);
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

    sendJson(res, results);
  } catch {
    sendJson(res, []);
  }
}
