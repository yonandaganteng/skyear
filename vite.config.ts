import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import songsHandler from './api/songs.ts';

function deezerSongsApiPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res) => {
    void songsHandler(req as { url?: string }, res);
  };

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
