import React, { useEffect, useState } from 'react';
import { Check, Flag, X } from 'lucide-react';
import type { Wish } from '../types';

interface WishDetailCardProps {
  wish: Wish | null;
  hasLiked: boolean;
  hasReported: boolean;
  onClose: () => void;
  onLike: (wish: Wish) => Promise<void>;
  onReport: (wish: Wish, reason: string) => Promise<void>;
}

const REPORT_REASONS = [
  { id: 'kata-kasar', label: 'Kata kasar' },
  { id: 'spam-url', label: 'Spam / tautan' },
  { id: 'kontak-pribadi', label: 'Info pribadi' },
  { id: 'lainnya', label: 'Lainnya' },
];

export function formatRelativeTimeID(isoDate: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'baru saja';
  if (minutes < 60) return `${minutes} menit yang lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam yang lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari yang lalu`;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));
}

export const WishDetailCard: React.FC<WishDetailCardProps> = ({
  wish,
  hasLiked,
  hasReported,
  onClose,
  onLike,
  onReport,
}) => {
  const [showReportBox, setShowReportBox] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0].id);
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setShowReportBox(false);
    setReason(REPORT_REASONS[0].id);
    setFeedback(null);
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

  const handleLikeClick = async () => {
    if (hasLiked || isBusy) return;
    setIsBusy(true);
    try {
      await onLike(wish);
      setFeedback('Aamiin terkirim.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengirim Aamiin.');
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
      setFeedback('Laporan diterima.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Gagal mengirim laporan.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060B1A]/48 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Detail bintang harapan"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="slip-in w-full max-w-sm rounded-3xl border border-[#F8FAFC]/18 bg-[#0F172A]/78 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.58)] backdrop-blur-2xl">
        {/* Quiet metadata bar */}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs text-[#94A3B8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F5B700]" />
            <span>{formatRelativeTimeID(wish.createdAt)}</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kartu harapan"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#94A3B8] transition hover:bg-[#F8FAFC]/10 hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Wish Text */}
        <p className="mt-5 text-[1.18rem] font-medium leading-relaxed text-[#F8FAFC]">
          “{wish.message}”
        </p>

        {/* Actions */}
        <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#F8FAFC]/12 pt-4">
          <button
            type="button"
            disabled={hasLiked || isBusy}
            onClick={() => void handleLikeClick()}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-bold transition ${
              hasLiked
                ? 'border border-[#F5B700]/45 bg-[#EAB308]/16 text-[#FEF3C7]'
                : 'bg-[#F5B700] text-[#0B132B] hover:bg-[#EAB308] active:scale-[0.97]'
            }`}
          >
            <span>{hasLiked ? 'Sudah Aamiin ✨' : 'Aamiin ✨'}</span>
            <span className="font-mono tabular-nums rounded-full bg-black/15 px-2 py-0.5 text-[11px]">
              {new Intl.NumberFormat('id-ID').format(wish.likeCount)}
            </span>
          </button>

          <button
            type="button"
            disabled={hasReported || isBusy}
            onClick={() => setShowReportBox((prev) => !prev)}
            className={`inline-flex h-10 items-center gap-1.5 px-2 text-xs font-medium transition ${
              hasReported
                ? 'text-[#94A3B8]/60'
                : 'text-[#94A3B8] hover:text-rose-300'
            }`}
          >
            {hasReported ? <Check className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
            <span>{hasReported ? 'Dilaporkan' : 'Laporkan'}</span>
          </button>
        </div>

        {showReportBox && !hasReported && (
          <div className="mt-4 space-y-2.5 border-t border-[#F8FAFC]/10 pt-4">
            <p className="text-xs text-[#CBD5E1]">Pilih alasan laporan:</p>
            <div className="grid grid-cols-2 gap-2">
              {REPORT_REASONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReason(item.id)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                    reason === item.id
                      ? 'border-rose-300/65 bg-rose-400/20 text-[#F8FAFC]'
                      : 'border-[#F8FAFC]/12 text-[#CBD5E1] hover:border-[#F8FAFC]/25'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowReportBox(false)}
                className="px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleSubmitReport()}
                className="rounded-full bg-rose-400 px-4 py-1.5 text-xs font-bold text-[#0B132B] hover:bg-rose-300 disabled:opacity-60"
              >
                Kirim laporan
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <p className="mt-3 text-xs font-medium text-[#F5B700]">{feedback}</p>
        )}
      </div>
    </div>
  );
};
