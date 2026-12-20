import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { NewWishInput, RateLimitStatus } from '../types';
import { FIELD_LIMITS, MAX_WISHES_PER_HOUR } from '../types';
import { getWishRateLimitStatus, validateWishSubmission } from '../lib/moderation';

interface WishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: NewWishInput) => Promise<void>;
}

export const WishModal: React.FC<WishModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rateStatus, setRateStatus] = useState<RateLimitStatus>(() => getWishRateLimitStatus());

  useEffect(() => {
    if (!isOpen) return;
    setMessage('');
    setTouched(false);
    setSubmitError(null);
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

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError(null);

    const freshRate = getWishRateLimitStatus();
    setRateStatus(freshRate);
    if (!freshRate.allowed) {
      setSubmitError(
        `Kuota tercapai (${MAX_WISHES_PER_HOUR} per jam). Coba lagi sekitar ${freshRate.retryAfterMinutes} menit lagi.`
      );
      return;
    }

    const check = validateWishSubmission(message);
    if (!check.isValid) {
      setSubmitError(check.reason ?? 'Periksa kembali harapanmu.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ message });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Gagal menerbangkan harapan. Coba lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-[#060B1A]/75 p-3 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wish-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="slip-in w-full max-w-md rounded-3xl border border-[#F8FAFC]/15 bg-[#0F172A]/95 p-6 shadow-[0_28px_90px_rgba(0,0,0,0.68)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="wish-modal-title"
              className="font-display text-2xl font-extrabold leading-tight text-[#F8FAFC]"
            >
              Tulis satu harapan buat 2027
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Anonim, tanpa login. Tersisa{' '}
              <strong className="font-mono text-[#F8FAFC]">
                {rateStatus.remaining}/{MAX_WISHES_PER_HOUR}
              </strong>{' '}
              kiriman jam ini.
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Tutup modal harapan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F8FAFC]/12 text-[#94A3B8] transition hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleFormSubmit(e)} className="mt-5 space-y-4">
          {!rateStatus.allowed && (
            <p className="rounded-xl border border-[#F5B700]/35 bg-[#EAB308]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#FEF3C7]">
              Kamu sudah mengirim {MAX_WISHES_PER_HOUR} harapan dalam satu jam terakhir. Coba lagi
              sekitar <strong>{rateStatus.retryAfterMinutes} menit</strong> lagi.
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
                if (submitError) setSubmitError(null);
              }}
              onBlur={() => setTouched(true)}
              placeholder="Tulis doa atau harapan terbaikmu untuk 2027..."
              className="w-full resize-none rounded-2xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 p-4 text-sm leading-relaxed text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700] disabled:opacity-50"
            />
            <div className="mt-2 flex items-start justify-between gap-3 text-xs">
              <span className="text-[#94A3B8]">
                {isInvalid ? (
                  <span className="font-medium text-rose-300">{liveCheck.reason}</span>
                ) : submitError ? (
                  <span className="font-medium text-rose-300">{submitError}</span>
                ) : (
                  'Tanpa URL, nomor HP/WA, @username, atau kata kasar.'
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

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="h-11 px-4 text-xs font-medium text-[#CBD5E1] transition hover:text-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!rateStatus.allowed || isSubmitting || isInvalid || !message.trim()}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#F5B700] px-6 text-sm font-bold text-[#0B132B] transition hover:bg-[#EAB308] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menerbangkan...</span>
                </>
              ) : (
                <span>Terbangkan harapan</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
