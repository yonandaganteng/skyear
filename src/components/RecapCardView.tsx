import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Disc3,
  Download,
  Loader2,
  Pause,
  Pencil,
  Play,
  Share2,
} from 'lucide-react';
import type { CardTheme, WrappedData } from '../types';
import { CARD_THEMES, PUBLIC_SITE_URL, resolveSongDisplay } from '../types';
import {
  downloadBlob,
  ensureCardFontsLoaded,
  exportWrappedCardPng,
  loadArtworkImage,
  renderCardToCanvas,
} from '../lib/exportCard';

interface RecapCardViewProps {
  data: WrappedData;
  onThemeChange: (theme: CardTheme) => void;
  onEdit: () => void;
  onBackToSky: () => void;
  onOpenWishModal: () => void;
}

export const RecapCardView: React.FC<RecapCardViewProps> = ({
  data,
  onThemeChange,
  onEdit,
  onBackToSky,
  onOpenWishModal,
}) => {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>(data.theme);
  const [artworkImage, setArtworkImage] = useState<HTMLImageElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'done' | 'error'>('idle');
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    setSelectedTheme(data.theme);
  }, [data.theme]);

  useEffect(() => {
    setCanShare(
      typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function'
    );
  }, []);

  const songDisplay = resolveSongDisplay(data.song);

  // Load album cover safely (3s timeout, crossOrigin anonymous)
  useEffect(() => {
    let cancelled = false;
    void loadArtworkImage(songDisplay.artworkUrl, 3000).then((img) => {
      if (!cancelled) setArtworkImage(img);
    });
    return () => {
      cancelled = true;
    };
  }, [songDisplay.artworkUrl]);

  // Draw live 9:16 preview matching exported PNG 1:1
  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      await ensureCardFontsLoaded();
      if (cancelled || !previewCanvasRef.current) return;
      renderCardToCanvas(previewCanvasRef.current, data, selectedTheme, artworkImage);
    };
    void draw();
    return () => {
      cancelled = true;
    };
  }, [data, selectedTheme, artworkImage]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
    };
  }, []);

  const toggleSongPreview = () => {
    const url = songDisplay.previewUrl;
    if (!url) return;

    if (isPlayingPreview && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlayingPreview(false);
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'none';
      audio.volume = 0.7;
      audio.addEventListener('ended', () => setIsPlayingPreview(false));
      audio.addEventListener('error', () => setIsPlayingPreview(false));
      audioRef.current = audio;
    }

    audioRef.current.src = url;
    setIsPlayingPreview(true);
    void audioRef.current.play().catch(() => setIsPlayingPreview(false));
  };

  const handleSelectTheme = (theme: CardTheme) => {
    setSelectedTheme(theme);
    setExportState('idle');
    onThemeChange(theme);
  };

  const getFilename = () => {
    const slug = (data.wordOf2026 || 'rekap')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `skyear-2026-rekap-${slug || '2026'}-${selectedTheme}.png`;
  };

  const handleDownload = async () => {
    setIsExporting(true);
    setExportState('idle');
    try {
      const blob = await exportWrappedCardPng(data, selectedTheme);
      downloadBlob(blob, getFilename());
      setExportState('done');
      window.setTimeout(() => setExportState('idle'), 3000);
    } catch (err) {
      console.error(err);
      setExportState('error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    setIsExporting(true);
    try {
      const blob = await exportWrappedCardPng(data, selectedTheme);
      const file = new File([blob], getFilename(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Skyear 2026 — Rekap 2026',
          text: `Satu kata untuk 2026: ${data.wordOf2026}. Tulis harapanmu di ${PUBLIC_SITE_URL}`,
          files: [file],
        });
      } else {
        downloadBlob(blob, getFilename());
      }
    } catch {
      // Pengguna menutup share sheet
    } finally {
      setIsExporting(false);
    }
  };

  const songTitle = songDisplay.title;
  const songArtist = songDisplay.artist;

  return (
    <div className="relative z-20 flex min-h-dvh flex-col bg-[#060B19]/75 px-5 py-5 backdrop-blur-sm sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-4xl">
        {/* Quiet Nav */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToSky}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] transition hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke langit</span>
          </button>

          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] transition hover:text-[#F8FAFC]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Ubah jawaban</span>
          </button>
        </div>

        {/* Main Stage */}
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-12">
          {/* 9:16 Poster Preview */}
          <div className="mx-auto w-full max-w-[300px] sm:max-w-[350px]">
            <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-[#0B132B] shadow-[0_28px_80px_rgba(0,0,0,0.62)] ring-1 ring-[#F8FAFC]/15">
              <canvas
                ref={previewCanvasRef}
                aria-label="Pratinjau kartu Rekap 2026 rasio 9:16"
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
              Ukuran ekspor 1080 × 1920 piksel (aman untuk IG Story)
            </p>
          </div>

          {/* Right Controls */}
          <div className="space-y-6">
            <div>
              {data.name.trim() && (
                <p className="mb-1 text-xs font-medium text-[#F5B700]">
                  2026 wrapped • oleh {data.name.trim()}
                </p>
              )}
              <h2 className="font-sans text-3xl font-bold leading-tight tracking-[-0.03em] text-[#F8FAFC] sm:text-4xl">
                Kartumu siap disimpan
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
                Pilih salah satu dari tiga edisi tema. Teks
                {data.letter !== null ? ', surat pendek,' : ''} dan cover album digambar langsung
                di resolusi penuh 1080×1920px.
              </p>
            </div>

            {/* Elegant Mini Player Preview */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 backdrop-blur-md">
              {songDisplay.artworkUrl && artworkImage ? (
                <img
                  src={songDisplay.artworkUrl}
                  alt={`Cover ${songTitle}`}
                  className="h-12 w-12 shrink-0 rounded-xl border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#F5B700]/30 bg-[#0B132B] text-[#F5B700]">
                  <Disc3 className="h-5 w-5" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F8FAFC]">{songTitle}</p>
                <p className="truncate text-xs text-slate-400">{songArtist}</p>
                <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full rounded-full bg-[#F5B700] transition-all duration-300 ${
                      isPlayingPreview ? 'w-3/4' : 'w-2/5'
                    }`}
                  />
                </div>
              </div>

              {songDisplay.previewUrl && (
                <button
                  type="button"
                  onClick={toggleSongPreview}
                  aria-label={isPlayingPreview ? 'Jeda cuplikan lagu' : 'Putar cuplikan lagu'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F5B700]/40 bg-[#F5B700]/15 text-[#F5B700] transition hover:bg-[#F5B700]/25"
                >
                  {isPlayingPreview ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                  )}
                </button>
              )}
            </div>

            {/* 3 Theme Swatches */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#94A3B8]">Tema kartu</p>
              <div className="grid grid-cols-3 gap-2.5">
                {CARD_THEMES.map((option) => {
                  const active = option.id === selectedTheme;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectTheme(option.id)}
                      className={`relative flex flex-col rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-[#F5B700] bg-[#0F172A]/85'
                          : 'border-[#F8FAFC]/12 bg-[#0F172A]/45 hover:border-[#F8FAFC]/30'
                      }`}
                    >
                      <span
                        className="mb-2 h-11 w-full rounded-lg border border-[#F8FAFC]/12"
                        style={{ background: option.swatch }}
                      />
                      <span className="text-[11px] font-semibold leading-tight text-[#F8FAFC] sm:text-xs">
                        {option.label}
                      </span>
                      {active && (
                        <span className="absolute top-3.5 right-3.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F5B700] text-[#0B132B]">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void handleDownload()}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F5B700] px-6 text-sm font-bold text-[#0B132B] transition hover:bg-[#EAB308] active:scale-[0.98] disabled:opacity-60"
              >
                {isExporting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Membuat PNG...</span>
                  </>
                ) : exportState === 'done' ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>PNG tersimpan</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Simpan PNG 9:16</span>
                  </>
                )}
              </button>

              {canShare && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => void handleShare()}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#F8FAFC]/22 bg-[#0F172A]/65 px-5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#F5B700]/65 disabled:opacity-60"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Bagikan</span>
                </button>
              )}
            </div>

            {exportState === 'error' && (
              <p className="text-xs font-medium text-rose-300">
                Gagal menyimpan PNG. Coba tekan tombol simpan sekali lagi.
              </p>
            )}

            {/* Next Step */}
            <div className="border-t border-[#F8FAFC]/12 pt-5">
              <p className="text-xs text-[#94A3B8]">
                Setelah menyimpan kartumu, mau titip satu doa di langit bersama?
              </p>
              <button
                type="button"
                onClick={onOpenWishModal}
                className="mt-2 text-sm font-semibold text-[#F5B700] underline decoration-[#F5B700]/40 underline-offset-4 transition hover:text-[#FEF08A] hover:decoration-[#FEF08A]"
              >
                Tulis satu harapan buat 2027
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
