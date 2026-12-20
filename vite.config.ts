import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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

function createDeezerSongsMiddleware(): Connect.NextHandleFunction {
  return async (req, res) => {
    const sendResults = (results: unknown[]) => {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
      res.end(JSON.stringify({ results }));
    };

    try {
      const reqUrl = (req as { url?: string }).url ?? '/';
      const parsed = new URL(reqUrl, 'http://localhost');
      const q = (parsed.searchParams.get('q') ?? '').trim();

      if (q.length < 2) {
        sendResults([]);
        return;
      }

      const rawLimit = Number(parsed.searchParams.get('limit') ?? '6');
      const limit = Number.isFinite(rawLimit)
        ? Math.max(1, Math.min(10, Math.floor(rawLimit)))
        : 6;

      const endpoint = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${limit}`;
      const response = await fetch(endpoint, {
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        sendResults([]);
        return;
      }

      const data = (await response.json()) as DeezerSearchPayload;
      const rows = Array.isArray(data.data) ? data.data : [];

      const results = rows
        .map((item) => ({
          title: (item.title_short || item.title || '').trim(),
          artist: (item.artist?.name || '').trim(),
          artworkUrl: (item.album?.cover_medium || item.album?.cover_big || '').trim(),
          previewUrl: (item.preview || '').trim(),
        }))
        .filter((item) => Boolean(item.title && item.artist));

      sendResults(results);
    } catch {
      sendResults([]);
    }
  };
}

function deezerSongsApiPlugin(): Plugin {
  const middleware = createDeezerSongsMiddleware();
  return {
    name: 'skyear-deezer-songs-api',
    configureServer(server) {
      server.middlewares.use('/api/songs', middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/songs', middleware);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), deezerSongsApiPlugin()],
});
