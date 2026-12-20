import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Loader2, X } from 'lucide-react';
import type { ModerationErrorCode, ModerationErrorMeta, NewWishInput, RateLimitStatus } from '../types';
import { FIELD_LIMITS, MAX_WISHES_PER_HOUR } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { translateModerationError } from '../lib/i18n';
import { getWishRateLimitStatus, validateWishSubmission } from '../lib/moderation';
import { WishServiceError } from '../lib/supabase';

interface WishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: NewWishInput) => Promise<void>;
}

export const WishModal: React.FC<WishModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const { lang, t } = useLanguage();
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitErrorState, setSubmitErrorState] = useState<{
    code: ModerationErrorCode | 'NETWORK';
    meta?: ModerationErrorMeta;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateStatus, setRateStatus] = useState<RateLimitStatus>(() => getWishRateLimitStatus());

  useEffect(() => {
    if (!isOpen) return;
    setMessage('');
    setTouched(false);
    setSubmitErrorState(null);
    setRateStatus(getWishRateLimitStatus());
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  const liveCheck = useMemo(() => {
    if (!message.trim() && !touched) return null;
    return validateWishSubmission(message);
  }, [message, touched]);

  if (!isOpen) return null;

  const isInvalid = liveCheck !== null && !liveCheck.isValid;
  const fieldName = lang === 'en' ? 'Wish' : 'Harapan';

  const liveErrorMessage =
    isInvalid && liveCheck?.errorCode
      ? translateModerationError(liveCheck.errorCode, fieldName, lang, liveCheck.errorMeta)
      : null;

  const submitErrorMessage = submitErrorState
    ? submitErrorState.code === 'NETWORK'
      ? t.wishModal.genericError
      : translateModerationError(submitErrorState.code, fieldName, lang, submitErrorState.meta)
    : null;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitErrorState(null);

    const freshRate = getWishRateLimitStatus();
    setRateStatus(freshRate);
    if (!freshRate.allowed) {
      setSubmitErrorState({
        code: 'RATE_LIMITED',
        meta: { retryMinutes: freshRate.retryAfterMinutes },
      });
      return;
    }

    const check = validateWishSubmission(message);
    if (!check.isValid) {
      setSubmitErrorState({
        code: check.errorCode ?? 'EMPTY',
        meta: check.errorMeta,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ message });
    } catch (err) {
      if (err instanceof WishServiceError) {
        setSubmitErrorState({ code: err.code, meta: err.meta });
      } else {
        setSubmitErrorState({ code: 'NETWORK' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#060B1A]/75 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="slip-in max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-3xl border border-[#F8FAFC]/15 bg-[#0F172A]/95 p-5 shadow-[0_28px_90px_rgba(0,0,0,0.68)] sm:max-w-md sm:p-6">
        {/* Header with ← Kembali / Back + × */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-[#CBD5E1] transition hover:border-white/25 hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.nav.back}</span>
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label={t.wishModal.closeAria}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#F8FAFC]/12 text-[#94A3B8] transition hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <h2
            id="wish-modal-title"
            className="font-sans text-[1.45rem] font-bold leading-tight tracking-[-0.025em] text-[#F8FAFC]"
          >
            {t.wishModal.title}
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            {t.wishModal.subtitleQuota(rateStatus.remaining, MAX_WISHES_PER_HOUR)}
          </p>
        </div>

        <form onSubmit={(e) => void handleFormSubmit(e)} className="mt-4 space-y-4">
          {!rateStatus.allowed && (
            <p className="rounded-xl border border-[#F5B700]/35 bg-[#EAB308]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#FEF3C7]">
              {t.wishModal.rateLimitedBanner(MAX_WISHES_PER_HOUR, rateStatus.retryAfterMinutes)}
            </p>
          )}

          <div>
            <textarea
              rows={4}
              autoFocus
              maxLength={FIELD_LIMITS.wish}
              disabled={!rateStatus.allowed || isSubmitting}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (submitErrorState) setSubmitErrorState(null);
              }}
              onBlur={() => setTouched(true)}
              placeholder={t.wishModal.placeholder}
              className="w-full resize-none rounded-2xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 p-4 text-base leading-relaxed text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700] disabled:opacity-50 sm:text-sm"
            />
            <div className="mt-2 flex items-start justify-between gap-3 text-xs">
              <span className="text-[#94A3B8]">
                {liveErrorMessage ? (
                  <span className="font-medium text-rose-300">{liveErrorMessage}</span>
                ) : submitErrorMessage ? (
                  <span className="font-medium text-rose-300">{submitErrorMessage}</span>
                ) : (
                  t.wishModal.helperRule
                )}
              </span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  message.length >= FIELD_LIMITS.wish ? 'text-[#F5B700]' : 'text-[#94A3B8]'
                }`}
              >
                {message.length}/{FIELD_LIMITS.wish}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] px-4 text-xs font-medium text-[#CBD5E1] transition hover:text-[#F8FAFC]"
            >
              {t.wishModal.cancel}
            </button>
            <button
              type="submit"
              disabled={!rateStatus.allowed || isSubmitting || isInvalid || !message.trim()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#F5B700] px-6 text-sm font-bold text-[#0B132B] transition hover:bg-[#EAB308] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{t.wishModal.submitting}</span>
                </>
              ) : (
                <span>{t.wishModal.submit}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
