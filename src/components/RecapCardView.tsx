import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Disc3,
  Download,
  Loader2,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import type { CardTheme, WrappedData } from '../types';
import { CARD_THEMES, resolveSongDisplay } from '../types';
import { LanguageToggle, useLanguage } from '../context/LanguageContext';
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
  onBack: () => void;
  onBackToSky: () => void;
  onOpenWishModal: () => void;
}

export const RecapCardView: React.FC<RecapCardViewProps> = ({
  data,
  onThemeChange,
  onBack,
  onBackToSky,
  onOpenWishModal,
}) => {
  const { lang, t } = useLanguage();
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>(data.theme);
  const [artworkImage, setArtworkImage] = useState<HTMLImageElement | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'done' | 'error'>('idle');
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [supportsFileShare, setSupportsFileShare] = useState(false);

  const songDisplay = resolveSongDisplay(data.song, lang);

  useEffect(() => {
    setSelectedTheme(data.theme);
  }, [data.theme]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      setSupportsFileShare(false);
      return;
    }
    try {
      const probe = new File([''], 'skyear-2026-wrapped.png', { type: 'image/png' });
      setSupportsFileShare(Boolean(navigator.canShare?.({ files: [probe] })));
    } catch {
      setSupportsFileShare(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadArtworkImage(songDisplay.artworkUrl, 3000).then((img) => {
      if (!cancelled) setArtworkImage(img);
    });
    return () => {
      cancelled = true;
    };
  }, [songDisplay.artworkUrl]);

  // Re-render live 9:16 preview saat tema, data, cover, ATAU bahasa berubah (tanpa reset input)
  useEffect(() => {
    let cancelled = false;
    const draw = async () => {
      await ensureCardFontsLoaded();
      if (cancelled || !previewCanvasRef.current) return;
      renderCardToCanvas(previewCanvasRef.current, data, selectedTheme, artworkImage, lang);
    };
    void draw();
    return () => {
      cancelled = true;
    };
  }, [data, selectedTheme, artworkImage, lang]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
        audioRef.current = null;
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

  const SHARE_FILENAME = 'skyear-2026-wrapped.png';

  const handleDownload = async () => {
    setIsExporting(true);
    setExportState('idle');
    try {
      const blob = await exportWrappedCardPng(data, selectedTheme, lang, artworkImage);
      downloadBlob(blob, SHARE_FILENAME);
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
    setExportState('idle');
    try {
      const blob = await exportWrappedCardPng(data, selectedTheme, lang, artworkImage);
      const file = new File([blob], SHARE_FILENAME, { type: 'image/png' });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: t.recap.shareTitle,
          text: t.recap.shareText,
        });
      } else {
        // Fallback otomatis download PNG jika browser tidak mendukung share file
        downloadBlob(blob, SHARE_FILENAME);
        setExportState('done');
        window.setTimeout(() => setExportState('idle'), 3000);
      }
    } catch (err) {
      // Tangani pembatalan sheet share (AbortError) dengan tenang tanpa pesan error
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      console.error(err);
      setExportState('error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative z-20 flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#060B19]/75 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:px-8 sm:py-8">
      <div className="mx-auto w-full max-w-4xl">
        {/* Nav: ← Kembali (ke step terakhir wizard) + ID|EN + Kembali ke langit */}
        <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3.5 text-xs font-medium text-[#CBD5E1] transition hover:border-white/25 hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.nav.back}</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <button
              type="button"
              onClick={onBackToSky}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-[#CBD5E1] transition hover:border-white/25 hover:text-[#F8FAFC]"
            >
              <span className="whitespace-nowrap">{t.recap.backToSky}</span>
            </button>
          </div>
        </div>

        {/* Main Stage — mobile fits card + theme picker + CTAs comfortably */}
        <div className="grid items-center gap-5 lg:grid-cols-[minmax(0,360px)_1fr] lg:gap-12">
          {/* 9:16 Poster Preview: max-h-[56dvh] w-auto aspect-[9/16] on mobile */}
          <div className="flex flex-col items-center">
            <div className="relative mx-auto aspect-[9/16] h-[52dvh] max-h-[56dvh] w-auto overflow-hidden rounded-2xl bg-[#0B132B] shadow-[0_24px_70px_rgba(0,0,0,0.62)] ring-1 ring-[#F8FAFC]/15 sm:h-auto sm:max-h-none sm:w-full sm:max-w-[350px]">
              <canvas
                ref={previewCanvasRef}
                aria-label={t.recap.previewAria}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="mt-2 text-center text-[10px] text-[#94A3B8] sm:mt-3 sm:text-[11px]">
              {t.recap.exportHint}
            </p>
          </div>

          {/* Right Controls */}
          <div className="space-y-4 sm:space-y-6">
            <div>
              {data.name.trim() && (
                <p className="mb-1 text-xs font-medium text-[#F5B700]">
                  {t.recap.ownerLine(data.name.trim())}
                </p>
              )}
              <h2 className="font-sans text-3xl font-bold leading-tight tracking-[-0.03em] text-[#F8FAFC] sm:text-4xl">
                {t.recap.title}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
                {data.letter !== null ? t.recap.subtitleWithLetter : t.recap.subtitleNoLetter}
              </p>
            </div>

            {/* Mini Player Preview */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/12 bg-white/[0.04] p-3.5 backdrop-blur-md">
              {songDisplay.artworkUrl && artworkImage ? (
                <img
                  src={songDisplay.artworkUrl}
                  alt={t.card.coverAlt(songDisplay.title)}
                  className="h-12 w-12 shrink-0 rounded-xl border border-white/10 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#F5B700]/30 bg-[#0B132B] text-[#F5B700]">
                  <Disc3 className="h-5 w-5" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                  {songDisplay.title}
                </p>
                <p className="truncate text-xs text-slate-400">{songDisplay.artist}</p>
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
                  aria-label={
                    isPlayingPreview
                      ? t.wizard.pausePreviewAria(songDisplay.title)
                      : t.wizard.playPreviewAria(songDisplay.title)
                  }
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
              <p className="text-xs font-medium text-[#94A3B8]">{t.recap.changeThemeLabel}</p>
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
                      <span className="mt-0.5 hidden text-[10px] leading-snug text-[#94A3B8] sm:block">
                        {option.subtitle[lang]}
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

            {/* Actions: Share to Story (Primary) + Save PNG (Fallback/Desktop) */}
            <div className="flex flex-col gap-3 sm:flex-row">
              {supportsFileShare ? (
                <>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleShare()}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F5B700] px-6 text-sm font-bold text-[#0B132B] shadow-[0_0_28px_rgba(245,183,0,0.3)] transition hover:bg-[#EAB308] active:scale-[0.98] disabled:opacity-60"
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{t.recap.preparingPng}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4" />
                        <span>{t.recap.shareStory}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleDownload()}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#F8FAFC]/22 bg-[#0F172A]/65 px-5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#F5B700]/65 disabled:opacity-60"
                  >
                    {exportState === 'done' ? (
                      <>
                        <Check className="h-4 w-4 text-[#F5B700]" />
                        <span>{t.recap.pngSaved}</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>{t.recap.downloadPng}</span>
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleDownload()}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F5B700] px-6 text-sm font-bold text-[#0B132B] shadow-[0_0_28px_rgba(245,183,0,0.3)] transition hover:bg-[#EAB308] active:scale-[0.98] disabled:opacity-60"
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{t.recap.preparingPng}</span>
                      </>
                    ) : exportState === 'done' ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>{t.recap.pngSaved}</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>{t.recap.downloadPng}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => void handleShare()}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#F8FAFC]/22 bg-[#0F172A]/65 px-5 text-sm font-semibold text-[#F8FAFC] transition hover:border-[#F5B700]/65 disabled:opacity-60"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>{t.recap.shareStory}</span>
                  </button>
                </>
              )}
            </div>

            {exportState === 'error' && (
              <p className="text-xs font-medium text-rose-300">{t.recap.pngError}</p>
            )}

            <div className="border-t border-[#F8FAFC]/12 pt-5">
              <p className="text-xs text-[#94A3B8]">{t.recap.continuePrompt}</p>
              <button
                type="button"
                onClick={onOpenWishModal}
                className="mt-2 text-sm font-semibold text-[#F5B700] underline decoration-[#F5B700]/40 underline-offset-4 transition hover:text-[#FEF08A] hover:decoration-[#FEF08A]"
              >
                {t.recap.continueToSky}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
