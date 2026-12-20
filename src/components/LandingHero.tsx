import React, { useEffect, useState } from 'react';
import { RefreshCw, Volume2, VolumeX } from 'lucide-react';

interface LandingHeroProps {
  totalWishCount: number;
  visibleStarCount: number;
  isShuffling: boolean;
  isAudioPlaying: boolean;
  isDemoMode: boolean;
  onToggleAudio: () => void;
  onStartWrapped: () => void;
  onOpenWishModal: () => void;
  onShuffleStars: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

// Target tengah malam WIB (+07:00) 1 Januari 2027
const TARGET_2027_WIB = new Date('2027-01-01T00:00:00+07:00').getTime();

function computeCountdown(): CountdownParts {
  const diff = TARGET_2027_WIB - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, reached: true };
  }
  const totalSec = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: totalSec % 60,
    reached: false,
  };
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('id-ID').format(n);
}

/**
 * Duotone SkyearLogo — ikon bintang duotone (#F5B700 & #FEF08A) + wordmark bersih.
 */
export const SkyearLogo: React.FC = () => (
  <span className="inline-flex items-center gap-2.5 select-none">
    <svg
      width="24"
      height="24"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="14" cy="14" r="12" fill="#F5B700" fillOpacity="0.14" />
      <path
        d="M14 3.5L16.3 11.7L24.5 14L16.3 16.3L14 24.5L11.7 16.3L3.5 14L11.7 11.7L14 3.5Z"
        fill="#F5B700"
      />
      <circle cx="21" cy="7" r="1.8" fill="#FEF08A" />
    </svg>
    <span className="font-sans text-[17px] font-semibold tracking-[-0.03em] text-[#F8FAFC]">
      Skyear
      <span className="font-serif ml-1 text-[19px] font-normal italic text-[#F5B700]">
        2026
      </span>
    </span>
  </span>
);

export const LandingHero: React.FC<LandingHeroProps> = ({
  totalWishCount,
  visibleStarCount,
  isShuffling,
  isAudioPlaying,
  isDemoMode,
  onToggleAudio,
  onStartWrapped,
  onOpenWishModal,
  onShuffleStars,
}) => {
  const [countdown, setCountdown] = useState<CountdownParts>(computeCountdown);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const showDevBadge = import.meta.env.DEV && isDemoMode;

  return (
    <div className="pointer-events-none relative z-10 flex min-h-dvh flex-col justify-between">
      {/* Clean Navbar */}
      <header className="flex items-center justify-between px-6 py-5 sm:px-9">
        <div className="pointer-events-auto flex items-center gap-3">
          <SkyearLogo />
          {showDevBadge && (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-slate-400">
              dev
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleAudio}
          aria-pressed={isAudioPlaying}
          aria-label={isAudioPlaying ? 'Matikan suara ambien' : 'Nyalakan suara ambien'}
          className="pointer-events-auto inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 text-xs font-medium text-[#F8FAFC]/90 backdrop-blur-md transition hover:border-[#F5B700]/45 hover:bg-white/10"
        >
          {isAudioPlaying ? (
            <>
              <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                <span className="audio-bar h-2 w-[2px] rounded-full bg-[#F5B700]" />
                <span className="audio-bar h-3 w-[2px] rounded-full bg-[#FEF08A] [animation-delay:0.2s]" />
                <span className="audio-bar h-1.5 w-[2px] rounded-full bg-[#F5B700] [animation-delay:0.35s]" />
              </span>
              <Volume2 className="h-3.5 w-3.5 text-[#F5B700]" />
              <span className="hidden sm:inline">Suara aktif</span>
            </>
          ) : (
            <>
              <VolumeX className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">Suara</span>
            </>
          )}
        </button>
      </header>

      {/* Top optical spacer — places hero gracefully in center-lower region */}
      <div className="flex-[1.25] min-h-[3.5rem] sm:min-h-[5rem]" aria-hidden="true" />

      {/* Centered Cinematic Hero */}
      <main className="sky-arrive mx-auto flex w-full max-w-2xl flex-col items-center px-6 text-center">
        {/* 1) Social proof pill with soft pulsing dot */}
        <div className="pointer-events-auto mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-[11px] font-medium text-slate-200/90 backdrop-blur-md sm:text-xs">
          <span className="soft-dot-pulse h-1.5 w-1.5 rounded-full bg-[#F5B700]" aria-hidden="true" />
          <span className="text-[#FEF08A]" aria-hidden="true">
            ✦
          </span>
          <span>
            <strong className="font-semibold tabular-nums text-[#F8FAFC]">
              {formatNumber(totalWishCount)}
            </strong>{' '}
            harapan sedang bersinar — ketuk bintang mana saja
          </span>
        </div>

        {/* 2) Poetic 2-line headline + concise 1-line subtitle */}
        <h1 className="font-sans text-balance text-[2.15rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F8FAFC] drop-shadow-[0_8px_32px_rgba(6,11,25,0.65)] sm:text-[3.35rem]">
          Rekap{' '}
          <span className="font-serif text-[1.12em] font-normal italic tracking-normal text-[#F5B700]">
            2026
          </span>
          -mu, lalu
          <br />
          terbangkan harapan ke langit{' '}
          <span className="font-serif text-[1.12em] font-normal italic tracking-normal text-[#F5B700]">
            2027
          </span>
          .
        </h1>

        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300/80 sm:text-[15px]">
          Satu kartu rasi bintang untuk setahun penuh, dan satu doa yang ikut menyala bersama.
        </p>

        {/* 3) Editorial Countdown 2027 inside thin glassmorphism container */}
        <div className="pointer-events-auto mt-8 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4 backdrop-blur-md sm:px-9 sm:py-5">
          {countdown.reached ? (
            <p className="font-serif text-2xl italic text-[#F5B700]">
              Selamat datang di langit 2027
            </p>
          ) : (
            <div className="flex items-center justify-center gap-4 sm:gap-7" aria-live="off">
              {[
                { label: 'Hari', value: padTwo(countdown.days) },
                { label: 'Jam', value: padTwo(countdown.hours) },
                { label: 'Menit', value: padTwo(countdown.minutes) },
                { label: 'Detik', value: padTwo(countdown.seconds) },
              ].map((unit, idx) => (
                <React.Fragment key={unit.label}>
                  <div className="flex min-w-[44px] flex-col items-center sm:min-w-[58px]">
                    <span className="font-mono tabular-nums text-[1.7rem] font-semibold leading-none tracking-tight text-[#F8FAFC] sm:text-[2.35rem]">
                      {unit.value}
                    </span>
                    <span className="mt-2 text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase">
                      {unit.label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <span
                      className="h-9 w-px bg-white/12 sm:h-11"
                      aria-hidden="true"
                    />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* 4) Action buttons row (horizontal on desktop, stacked on mobile) */}
        <div className="pointer-events-auto mt-8 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-3.5">
          <button
            type="button"
            onClick={onStartWrapped}
            className="inline-flex h-12 items-center justify-center rounded-full bg-[#F5B700] px-8 text-sm font-semibold text-[#0B132B] shadow-[0_0_32px_rgba(245,183,0,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#EAB308] active:translate-y-0"
          >
            Mulai Rekap 2026
          </button>

          <button
            type="button"
            onClick={onOpenWishModal}
            className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 bg-white/5 px-8 text-sm font-medium text-[#F8FAFC] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 active:translate-y-0"
          >
            Titip Harapan 2027
          </button>
        </div>
      </main>

      {/* Bottom optical spacer */}
      <div className="flex-[0.65] min-h-[2rem]" aria-hidden="true" />

      {/* Subtle footer action: Lihat bintang lainnya (80/96) */}
      <footer className="flex items-center justify-center px-6 pb-6 sm:justify-end sm:px-9 sm:pb-7">
        <button
          type="button"
          onClick={onShuffleStars}
          disabled={isShuffling}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-medium text-slate-300/80 backdrop-blur-md transition hover:border-[#F5B700]/35 hover:text-[#FEF08A] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 text-[#F5B700]/80 ${isShuffling ? 'animate-spin' : ''}`} />
          <span>
            Lihat bintang lainnya ({visibleStarCount}/{formatNumber(totalWishCount)})
          </span>
        </button>
      </footer>
    </div>
  );
};
