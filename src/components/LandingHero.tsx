import React, { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { NEW_YEAR_2027_MS } from '../types';
import { LanguageToggle, useLanguage } from '../context/LanguageContext';

interface LandingHeroProps {
  totalWishCount: number;
  visibleStarCount: number;
  hasMyWish: boolean;
  isCelebration2027: boolean;
  isShuffling: boolean;
  isAudioPlaying: boolean;
  isDemoMode: boolean;
  onToggleAudio: () => void;
  onStartWrapped: () => void;
  onOpenWishModal: () => void;
  onOpenMyWish: () => void;
  onShuffleStars: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  reached: boolean;
}

function computeCountdown(): CountdownParts {
  const diff = NEW_YEAR_2027_MS - Date.now();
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

export const SkyearLogo: React.FC = () => (
  <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap select-none">
    <svg
      width="22"
      height="22"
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
    <span className="font-sans text-[16px] font-semibold tracking-[-0.03em] text-[#F8FAFC] sm:text-[17px]">
      Skyear
      <span className="font-serif ml-1 text-[18px] font-normal italic text-[#F5B700] sm:text-[19px]">
        2026
      </span>
    </span>
  </span>
);

export const LandingHero: React.FC<LandingHeroProps> = ({
  totalWishCount,
  visibleStarCount,
  hasMyWish,
  isCelebration2027,
  isShuffling,
  isAudioPlaying,
  isDemoMode,
  onToggleAudio,
  onStartWrapped,
  onOpenWishModal,
  onOpenMyWish,
  onShuffleStars,
}) => {
  const { lang, t } = useLanguage();
  const [countdown, setCountdown] = useState<CountdownParts>(computeCountdown);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const showDevBadge = import.meta.env.DEV && isDemoMode;
  const formattedTotal = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID').format(
    totalWishCount
  );

  return (
    <div className="pointer-events-none relative z-10 flex min-h-[100dvh] flex-col justify-between overflow-x-hidden">
      {/* Compact 1-row Navbar with safe-area top padding & >=40px tap targets */}
      <header className="flex items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 sm:px-9 sm:py-5">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2">
          <SkyearLogo />
          {showDevBadge && (
            <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-slate-400 sm:inline">
              dev
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          <LanguageToggle />

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={isAudioPlaying}
            aria-label={isAudioPlaying ? t.nav.soundAriaOn : t.nav.soundAriaOff}
            className="inline-flex h-10 min-w-[40px] shrink-0 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3 text-xs font-medium text-[#F8FAFC]/90 backdrop-blur-md transition hover:border-[#F5B700]/45 hover:bg-white/10"
          >
            {isAudioPlaying ? (
              <>
                <span className="flex h-3 items-end gap-[2px]" aria-hidden="true">
                  <span className="audio-bar h-2 w-[2px] rounded-full bg-[#F5B700]" />
                  <span className="audio-bar h-3 w-[2px] rounded-full bg-[#FEF08A] [animation-delay:0.2s]" />
                  <span className="audio-bar h-1.5 w-[2px] rounded-full bg-[#F5B700] [animation-delay:0.35s]" />
                </span>
                <Volume2 className="h-3.5 w-3.5 text-[#F5B700]" />
                <span className="hidden sm:inline">{t.nav.soundActive}</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-slate-300" />
                <span className="hidden sm:inline">{t.nav.sound}</span>
              </>
            )}
          </button>
        </div>
      </header>

      <div className="min-h-[1rem] flex-[1.15] sm:min-h-[4.5rem]" aria-hidden="true" />

      {/* Centered Cinematic Hero — tuned to fit cleanly on 375x667 & 390x844 */}
      <main className="sky-arrive mx-auto flex w-full max-w-2xl flex-col items-center px-5 py-2 text-center sm:px-6">
        {/* 1) Social Proof Pill */}
        <div className="pointer-events-auto mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-medium text-slate-200/90 backdrop-blur-md sm:mb-6 sm:px-4 sm:text-xs">
          <span
            className="soft-dot-pulse h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B700]"
            aria-hidden="true"
          />
          <span className="shrink-0 text-[#FEF08A]" aria-hidden="true">
            ✦
          </span>
          <span className="truncate">
            <strong className="font-semibold tabular-nums text-[#F8FAFC]">
              {formattedTotal}
            </strong>{' '}
            {t.landing.socialProofPrefix}
            {t.landing.socialProofSuffix}
          </span>
        </div>

        {/* 2) Poetic 2-line Headline + concise subtitle */}
        <h1 className="font-sans text-balance text-[1.95rem] font-semibold leading-[1.12] tracking-[-0.03em] text-[#F8FAFC] drop-shadow-[0_8px_32px_rgba(6,11,25,0.65)] sm:text-[3.35rem]">
          {t.landing.headlineStart}
          <span className="font-serif text-[1.12em] font-normal italic tracking-normal text-[#F5B700]">
            2026
          </span>
          {t.landing.headlineMid}
          <br />
          {t.landing.headlineEnd}
          <span className="font-serif text-[1.12em] font-normal italic tracking-normal text-[#F5B700]">
            2027
          </span>
          {t.landing.headlineTail}
        </h1>

        <p className="mt-3 max-w-md text-[13px] leading-relaxed text-slate-300/80 sm:mt-4 sm:max-w-lg sm:text-[15px]">
          {t.landing.subtitle}
        </p>

        {/* 3) Compact Editorial Countdown or 2027 Celebration Banner */}
        <div
          className={`pointer-events-auto mt-5 w-full max-w-[330px] rounded-2xl border px-3 py-2.5 backdrop-blur-md sm:mt-8 sm:w-auto sm:max-w-none sm:px-9 sm:py-5 ${
            isCelebration2027 || countdown.reached
              ? 'border-[#F5B700]/35 bg-[#F5B700]/[0.08] shadow-[0_0_40px_rgba(245,183,0,0.16)]'
              : 'border-white/10 bg-white/[0.03]'
          }`}
        >
          {isCelebration2027 || countdown.reached ? (
            <div className="space-y-1 text-center">
              <p className="font-serif text-[1.55rem] italic leading-tight text-[#FEF08A] sm:text-[2.15rem]">
                {t.landing.celebrationTitle}
              </p>
              <p className="mx-auto max-w-sm text-[11px] leading-relaxed text-slate-200/85 sm:text-[13px]">
                {t.landing.celebrationSubtitle}
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-3 sm:gap-7" aria-live="off">
              {[
                { label: t.landing.countdownDays, value: padTwo(countdown.days) },
                { label: t.landing.countdownHrs, value: padTwo(countdown.hours) },
                { label: t.landing.countdownMin, value: padTwo(countdown.minutes) },
                { label: t.landing.countdownSec, value: padTwo(countdown.seconds) },
              ].map((unit, idx) => (
                <React.Fragment key={unit.label}>
                  <div className="flex min-w-[42px] flex-col items-center sm:min-w-[58px]">
                    <span className="font-mono tabular-nums text-[1.45rem] font-semibold leading-none tracking-tight text-[#F8FAFC] sm:text-[2.35rem]">
                      {unit.value}
                    </span>
                    <span className="mt-1.5 text-[9px] font-medium tracking-[0.12em] text-slate-400 uppercase sm:mt-2 sm:text-[10px]">
                      {unit.label}
                    </span>
                  </div>
                  {idx < 3 && (
                    <span className="h-7 w-px bg-white/12 sm:h-11" aria-hidden="true" />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* 4) Action Buttons (full-width stacked on mobile, horizontal on desktop) */}
        <div className="pointer-events-auto mt-5 flex w-full max-w-[330px] flex-col gap-2.5 sm:mt-8 sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-3.5">
          <button
            type="button"
            onClick={onStartWrapped}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#F5B700] px-8 text-sm font-semibold text-[#0B132B] shadow-[0_0_32px_rgba(245,183,0,0.35)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#EAB308] active:translate-y-0 sm:w-auto"
          >
            {t.landing.ctaWrapped}
          </button>

          <button
            type="button"
            onClick={onOpenWishModal}
            className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/15 bg-white/5 px-8 text-sm font-medium text-[#F8FAFC] backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/10 active:translate-y-0 sm:w-auto"
          >
            {t.landing.ctaWish}
          </button>
        </div>
      </main>

      <div className="min-h-[0.75rem] flex-[0.65] sm:min-h-[2rem]" aria-hidden="true" />

      {/* Bottom Control Bar with safe-area bottom padding */}
      <footer className="flex flex-wrap items-center justify-center gap-2 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-9 sm:pb-7">
        {hasMyWish && (
          <button
            type="button"
            onClick={onOpenMyWish}
            aria-label={t.landing.myStarAria}
            className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#F5B700]/45 bg-[#F5B700]/14 px-3.5 py-1.5 text-[11px] font-semibold text-[#FEF08A] backdrop-blur-md transition hover:border-[#FEF08A]/70 hover:bg-[#F5B700]/22"
          >
            <Sparkles className="h-3 w-3 text-[#F5B700]" />
            <span>{t.landing.myStar}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onShuffleStars}
          disabled={isShuffling}
          className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[11px] font-medium text-slate-300/80 backdrop-blur-md transition hover:border-[#F5B700]/35 hover:text-[#FEF08A] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 text-[#F5B700]/80 ${isShuffling ? 'animate-spin' : ''}`} />
          <span>
            {t.landing.shuffleStars} ({visibleStarCount}/{formattedTotal})
          </span>
        </button>
      </footer>
    </div>
  );
};
