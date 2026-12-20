import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Flag, X } from 'lucide-react';
import type { Wish } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatRelativeTime } from '../lib/i18n';

interface WishDetailCardProps {
  wish: Wish | null;
  isMyWish?: boolean;
  hasLiked: boolean;
  hasReported: boolean;
  onClose: () => void;
  onLike: (wish: Wish) => Promise<void>;
  onReport: (wish: Wish, reason: string) => Promise<void>;
}

const REPORT_REASON_IDS = [
  { id: 'kata-kasar', key: 'profanity' as const },
  { id: 'spam-url', key: 'spam' as const },
  { id: 'kontak-pribadi', key: 'privacy' as const },
  { id: 'lainnya', key: 'other' as const },
];

export const WishDetailCard: React.FC<WishDetailCardProps> = ({
  wish,
  isMyWish = false,
  hasLiked,
  hasReported,
  onClose,
  onLike,
  onReport,
}) => {
  const { lang, t } = useLanguage();
  const openedAtRef = useRef<number>(0);
  const [showReportBox, setShowReportBox] = useState(false);
  const [reason, setReason] = useState(REPORT_REASON_IDS[0].id);
  const [isBusy, setIsBusy] = useState(false);
  const [feedbackKey, setFeedbackKey] = useState<
    null | 'reactSuccess' | 'reactError' | 'reportSuccess' | 'reportError'
  >(null);

  useEffect(() => {
    if (wish) {
      openedAtRef.current = performance.now();
    }
    setShowReportBox(false);
    setReason(REPORT_REASON_IDS[0].id);
    setFeedbackKey(null);
  }, [wish?.id]);

  useEffect(() => {
    if (!wish) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [wish, onClose]);

  if (!wish) return null;

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Guard 250ms untuk mencegah ghost/synthetic click dari tap bintang langsung menutup pop-up
    if (e.target !== e.currentTarget) return;
    if (performance.now() - openedAtRef.current < 250) return;
    onClose();
  };

  const handleLikeClick = async () => {
    if (hasLiked || isBusy) return;
    setIsBusy(true);
    try {
      await onLike(wish);
      setFeedbackKey('reactSuccess');
    } catch {
      setFeedbackKey('reactError');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmitReport = async () => {
    if (hasReported || isBusy) return;
    setIsBusy(true);
    try {
      await onReport(wish, reason);
      setShowReportBox(false);
      setFeedbackKey('reportSuccess');
    } catch {
      setFeedbackKey('reportError');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#060B1A]/36 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-[2px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={t.wishDetail.dialogAria}
      onClick={handleBackdropClick}
    >
      <div className="slip-in max-h-[80dvh] w-full max-w-[calc(100vw-2rem)] overflow-y-auto rounded-3xl border border-[#F8FAFC]/20 bg-[#0F172A]/82 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.6)] backdrop-blur-2xl sm:max-w-sm sm:p-6">
        {/* Top Bar: ← Kembali / Back + × */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-[#CBD5E1] transition hover:border-white/25 hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.nav.back}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.wishDetail.closeAria}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#94A3B8] transition hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Relative Time & My Star Badge */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 text-xs text-[#94A3B8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F5B700]" />
            <span>{formatRelativeTime(wish.createdAt, lang)}</span>
          </span>
          {isMyWish && (
            <span className="rounded-full border border-[#F5B700]/40 bg-[#F5B700]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#FEF08A]">
              {t.wishDetail.myStarBadge}
            </span>
          )}
        </div>

        {/* Wish Text */}
        <p className="mt-3 text-[1.15rem] font-medium leading-relaxed text-[#F8FAFC] sm:text-[1.2rem]">
          “{wish.message}”
        </p>

        {/* Thumb-friendly Actions */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#F8FAFC]/12 pt-4">
          <button
            type="button"
            disabled={hasLiked || isBusy}
            onClick={() => void handleLikeClick()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-xs font-bold transition ${
              hasLiked
                ? 'border border-[#F5B700]/45 bg-[#EAB308]/16 text-[#FEF3C7]'
                : 'bg-[#F5B700] text-[#0B132B] hover:bg-[#EAB308] active:scale-[0.97]'
            }`}
          >
            <span>{hasLiked ? t.wishDetail.reactedCta : t.wishDetail.reactCta}</span>
            <span className="font-mono tabular-nums rounded-full bg-black/15 px-2 py-0.5 text-[11px]">
              {new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID').format(wish.likeCount)}
            </span>
          </button>

          <button
            type="button"
            disabled={hasReported || isBusy}
            onClick={() => setShowReportBox((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-medium transition ${
              hasReported ? 'text-[#94A3B8]/60' : 'text-[#94A3B8] hover:text-rose-300'
            }`}
          >
            {hasReported ? <Check className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
            <span>{hasReported ? t.wishDetail.reported : t.wishDetail.report}</span>
          </button>
        </div>

        {showReportBox && !hasReported && (
          <div className="mt-4 space-y-2.5 border-t border-[#F8FAFC]/10 pt-4">
            <p className="text-xs text-[#CBD5E1]">{t.wishDetail.reportPrompt}</p>
            <div className="grid grid-cols-2 gap-2">
              {REPORT_REASON_IDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReason(item.id)}
                  className={`min-h-[40px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    reason === item.id
                      ? 'border-rose-300/65 bg-rose-400/20 text-[#F8FAFC]'
                      : 'border-[#F8FAFC]/12 text-[#CBD5E1] hover:border-[#F8FAFC]/25'
                  }`}
                >
                  {t.wishDetail.reportReasons[item.key]}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowReportBox(false)}
                className="min-h-[40px] px-3 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                {t.wishDetail.reportCancel}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleSubmitReport()}
                className="min-h-[40px] rounded-full bg-rose-400 px-4 text-xs font-bold text-[#0B132B] hover:bg-rose-300 disabled:opacity-60"
              >
                {t.wishDetail.reportSend}
              </button>
            </div>
          </div>
        )}

        {feedbackKey && (
          <p className="mt-3 text-xs font-medium text-[#F5B700]">
            {t.wishDetail[feedbackKey]}
          </p>
        )}
      </div>
    </div>
  );
};
