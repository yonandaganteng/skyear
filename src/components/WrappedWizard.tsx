import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Disc3,
  Loader2,
  Mail,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { CardTheme, SelectedSong, WrappedData } from '../types';
import { FIELD_LIMITS, formatSongInputText } from '../types';
import { moderateText } from '../lib/moderation';
import {
  RECOMMENDED_SONGS,
  formatSongLabel,
  searchSongs,
} from '../lib/songSearch';

interface WrappedWizardProps {
  initialData?: WrappedData | null;
  onCancel: () => void;
  onComplete: (data: WrappedData) => void;
}

interface WizardDraft {
  name: string;
  bestMoment: string;
  songText: string;
  songMeta: SelectedSong | null;
  biggestLesson: string;
  proudMoment: string;
  wordOf2026: string;
  letterTo: string;
  letterBody: string;
  theme: CardTheme;
}

type StepKind = 'name' | 'text' | 'song' | 'letter';

interface StepSpec {
  id: string;
  kind: StepKind;
  field?: keyof Pick<
    WizardDraft,
    'name' | 'bestMoment' | 'songText' | 'biggestLesson' | 'proudMoment' | 'wordOf2026'
  >;
  question: string;
  hint: string;
  placeholder?: string;
  maxLength?: number;
  minLength?: number;
  multiline?: boolean;
  singleWord?: boolean;
  optional?: boolean;
  label?: string;
}

const STEPS: StepSpec[] = [
  {
    id: 'name',
    kind: 'name',
    field: 'name',
    question: 'Siapa namamu?',
    hint: 'Akan tampil di bagian atas kartu rekapmu.',
    placeholder: 'Nama panggilan atau inisial...',
    maxLength: FIELD_LIMITS.name,
    minLength: 1,
    multiline: false,
    optional: true,
    label: 'Nama',
  },
  {
    id: 'bestMoment',
    kind: 'text',
    field: 'bestMoment',
    question: 'Apa momen terbaikmu di 2026?',
    hint: 'Cerita singkat yang paling ingin kamu ingat lama.',
    placeholder: 'Contoh: Liburan bareng keluarga di akhir tahun dan lulus proyek besar.',
    maxLength: FIELD_LIMITS.bestMoment,
    minLength: 4,
    multiline: true,
    label: 'Momen terbaik',
  },
  {
    id: 'song',
    kind: 'song',
    field: 'songText',
    question: 'Lagu tahun ini?',
    hint: 'Cari dari katalog musik untuk dapat cover album, atau ketik manual.',
    placeholder: 'Cari judul lagu atau nama artis...',
    maxLength: FIELD_LIMITS.songText,
    minLength: 2,
    multiline: false,
    label: 'Lagu tahun ini',
  },
  {
    id: 'biggestLesson',
    kind: 'text',
    field: 'biggestLesson',
    question: 'Pelajaran terbesar di 2026?',
    hint: 'Hal yang bikin langkahmu lebih tenang menuju 2027.',
    placeholder: 'Contoh: Pelan-pelan tetap maju, tidak semua harus terburu-buru.',
    maxLength: FIELD_LIMITS.biggestLesson,
    minLength: 4,
    multiline: true,
    label: 'Pelajaran terbesar',
  },
  {
    id: 'proudMoment',
    kind: 'text',
    field: 'proudMoment',
    question: 'Satu hal yang bikin bangga?',
    hint: 'Kecil atau besar, keduanya layak dirayakan.',
    placeholder: 'Contoh: Tetap bertahan dan menyelesaikan hal yang dulu terasa berat.',
    maxLength: FIELD_LIMITS.proudMoment,
    minLength: 4,
    multiline: true,
    label: 'Hal yang bikin bangga',
  },
  {
    id: 'wordOf2026',
    kind: 'text',
    field: 'wordOf2026',
    question: 'Satu kata untuk 2026?',
    hint: 'Tepat 1 kata tanpa spasi untuk jadi tajuk utama kartumu.',
    placeholder: 'Bertumbuh',
    maxLength: FIELD_LIMITS.wordOf2026,
    minLength: 2,
    multiline: false,
    singleWord: true,
    label: 'Satu kata',
  },
  {
    id: 'letter',
    kind: 'letter',
    question: 'Tulis surat pendek buat seseorang?',
    hint: 'Boleh buat orang tersayang, teman, atau dirimu sendiri.',
    optional: true,
  },
];

const EMPTY_DRAFT: WizardDraft = {
  name: '',
  bestMoment: '',
  songText: '',
  songMeta: null,
  biggestLesson: '',
  proudMoment: '',
  wordOf2026: '',
  letterTo: '',
  letterBody: '',
  theme: 'midnight',
};

function toWizardDraft(data: WrappedData): WizardDraft {
  return {
    name: data.name,
    bestMoment: data.bestMoment,
    songText: formatSongInputText(data.song),
    songMeta: data.song.kind === 'catalog' ? data.song.song : null,
    biggestLesson: data.biggestLesson,
    proudMoment: data.proudMoment,
    wordOf2026: data.wordOf2026,
    letterTo: data.letter?.to ?? '',
    letterBody: data.letter?.body ?? '',
    theme: data.theme,
  };
}

function toWrappedData(draft: WizardDraft): WrappedData {
  const cleanSongText = draft.songText.trim();
  const cleanLetterBody = draft.letterBody.trim();
  const cleanLetterTo = draft.letterTo.trim();

  return {
    name: draft.name.trim(),
    bestMoment: draft.bestMoment.trim(),
    song: draft.songMeta
      ? { kind: 'catalog', song: draft.songMeta }
      : cleanSongText
        ? { kind: 'manual', label: cleanSongText }
        : { kind: 'empty' },
    biggestLesson: draft.biggestLesson.trim(),
    proudMoment: draft.proudMoment.trim(),
    wordOf2026: draft.wordOf2026.trim(),
    letter: cleanLetterBody
      ? { to: cleanLetterTo, body: cleanLetterBody }
      : null,
    theme: draft.theme,
  };
}

const LETTER_TO_MAX = FIELD_LIMITS.letterTo;
const LETTER_BODY_MAX = FIELD_LIMITS.letterBody;

export const WrappedWizard: React.FC<WrappedWizardProps> = ({
  initialData,
  onCancel,
  onComplete,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [form, setForm] = useState<WizardDraft>(() =>
    initialData ? toWizardDraft(initialData) : EMPTY_DRAFT
  );
  const [error, setError] = useState<string | null>(null);
  const [isStitching, setIsStitching] = useState(false);

  // Song search state
  const [searchResults, setSearchResults] = useState<SelectedSong[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Single audio preview controller
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const enrichAbortRef = useRef<AbortController | null>(null);
  const finalPayloadRef = useRef<WrappedData | null>(null);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);

  const current = STEPS[stepIndex];
  const currentFieldValue = current.field ? form[current.field] : '';

  const stopPreview = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute('src');
      audio.load();
    }
    setPlayingUrl(null);
  }, []);

  const togglePreview = useCallback(
    (url?: string) => {
      if (!url) return;
      if (playingUrl === url) {
        stopPreview();
        return;
      }

      stopPreview();
      if (!audioRef.current) {
        const audio = new Audio();
        audio.preload = 'none';
        audio.volume = 0.7;
        audio.addEventListener('ended', () => setPlayingUrl(null));
        audio.addEventListener('error', () => setPlayingUrl(null));
        audioRef.current = audio;
      }

      const audio = audioRef.current;
      audio.src = url;
      setPlayingUrl(url);
      void audio.play().catch(() => setPlayingUrl(null));
    },
    [playingUrl, stopPreview]
  );

  // Stop audio otomatis saat berpindah step atau unmount
  useEffect(() => {
    stopPreview();
  }, [stepIndex, stopPreview]);

  useEffect(() => {
    return () => {
      stopPreview();
      enrichAbortRef.current?.abort();
    };
  }, [stopPreview]);

  // Debounced iTunes Search API (350ms + AbortController)
  useEffect(() => {
    if (current.kind !== 'song' || form.songMeta) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(null);
      setIsDropdownOpen(false);
      return;
    }

    const query = form.songText.trim();
    if (query.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(null);
      setIsDropdownOpen(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchError(null);
    setIsDropdownOpen(true);

    const debounceId = window.setTimeout(async () => {
      try {
        const results = await searchSongs(query, controller.signal);
        if (controller.signal.aborted) return;
        setSearchResults(results);
        setIsSearching(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        setSearchResults([]);
        setIsSearching(false);
        setSearchError(
          err instanceof Error ? 'Pencarian sedang sibuk. Tetap bisa ketik manual.' : null
        );
      }
    }, 350);

    return () => {
      window.clearTimeout(debounceId);
      controller.abort();
    };
  }, [current.kind, form.songText, form.songMeta]);

  // Transisi 1,5 detik sebelum membuka kartu Rekap 2026
  useEffect(() => {
    if (!isStitching) return;
    stopPreview();
    const timer = window.setTimeout(() => {
      onComplete(finalPayloadRef.current ?? toWrappedData(form));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isStitching, form, onComplete, stopPreview]);

  const beginStitching = (draft: WizardDraft) => {
    stopPreview();
    finalPayloadRef.current = toWrappedData(draft);
    setIsStitching(true);
  };

  const handleSelectSong = (song: SelectedSong) => {
    stopPreview();
    enrichAbortRef.current?.abort();
    setError(null);
    setSearchResults([]);
    setIsDropdownOpen(false);
    setForm((prev) => ({
      ...prev,
      songText: formatSongLabel(song).slice(0, 50),
      songMeta: song,
    }));
  };

  const handleQuickPick = (song: SelectedSong) => {
    handleSelectSong(song);

    const controller = new AbortController();
    enrichAbortRef.current = controller;
    void searchSongs(`${song.artist} ${song.title}`, controller.signal)
      .then((results) => {
        if (controller.signal.aborted || results.length === 0) return;
        const bestMatch =
          results.find(
            (r) =>
              r.title.toLowerCase().includes(song.title.toLowerCase()) &&
              r.artist.toLowerCase().includes(song.artist.toLowerCase())
          ) ?? results[0];

        setForm((prev) => {
          if (
            !prev.songMeta ||
            prev.songMeta.title !== song.title ||
            prev.songMeta.artist !== song.artist
          ) {
            return prev;
          }
          return { ...prev, songMeta: bestMatch };
        });
      })
      .catch(() => {
        // Fallback diam-diam
      });
  };

  const handleClearSelectedSong = () => {
    stopPreview();
    enrichAbortRef.current?.abort();
    setForm((prev) => ({
      ...prev,
      songText: '',
      songMeta: null,
    }));
    setSearchResults([]);
    setIsDropdownOpen(false);
  };

  const handleSkip = () => {
    setError(null);
    stopPreview();

    if (current.kind === 'name') {
      setForm((prev) => ({ ...prev, name: '' }));
      setStepIndex((i) => i + 1);
      return;
    }

    if (current.kind === 'letter') {
      const next = { ...form, letterTo: '', letterBody: '' };
      setForm(next);
      beginStitching(next);
    }
  };

  const handleNext = () => {
    setError(null);

    if (current.kind === 'name') {
      const check = moderateText(form.name, {
        minLength: 1,
        maxLength: 22,
        allowEmpty: true,
        fieldLabel: 'Nama',
      });
      if (!check.isValid) {
        setError(check.reason ?? 'Periksa kembali namamu.');
        return;
      }
      setStepIndex((i) => i + 1);
      return;
    }

    if (current.kind === 'song' && form.songMeta) {
      stopPreview();
      setStepIndex((i) => i + 1);
      return;
    }

    if (current.kind === 'letter') {
      if (form.letterTo.trim()) {
        const toCheck = moderateText(form.letterTo, {
          minLength: 1,
          maxLength: LETTER_TO_MAX,
          allowEmpty: true,
          fieldLabel: 'Penerima surat',
        });
        if (!toCheck.isValid) {
          setError(toCheck.reason ?? 'Periksa nama penerima surat.');
          return;
        }
      }
      if (form.letterBody.trim()) {
        const bodyCheck = moderateText(form.letterBody, {
          minLength: 3,
          maxLength: LETTER_BODY_MAX,
          allowEmpty: true,
          fieldLabel: 'Isi surat',
        });
        if (!bodyCheck.isValid) {
          setError(bodyCheck.reason ?? 'Periksa isi surat singkatmu.');
          return;
        }
      }
      beginStitching(form);
      return;
    }

    if (current.field) {
      const check = moderateText(currentFieldValue, {
        minLength: current.minLength ?? 2,
        maxLength: current.maxLength ?? 100,
        singleWord: current.singleWord,
        fieldLabel: current.label ?? 'Jawaban',
      });
      if (!check.isValid) {
        setError(check.reason ?? 'Periksa kembali jawabanmu.');
        return;
      }
    }

    stopPreview();
    if (stepIndex < STEPS.length - 1) {
      setStepIndex((i) => i + 1);
      return;
    }

    beginStitching(form);
  };

  const handleBack = () => {
    setError(null);
    stopPreview();
    if (stepIndex > 0) setStepIndex((i) => i - 1);
    else onCancel();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleNext();
  };

  if (isStitching) {
    return (
      <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#060B19]/94 px-6 text-center backdrop-blur-xl">
        <svg viewBox="0 0 240 120" className="mb-7 h-28 w-60 overflow-visible" aria-hidden="true">
          <path
            className="constellation-line"
            d="M20 82 L70 38 L120 74 L172 26 L220 62"
            fill="none"
            stroke="#F5B700"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {[
            [20, 82, '0s'],
            [70, 38, '0.22s'],
            [120, 74, '0.44s'],
            [172, 26, '0.66s'],
            [220, 62, '0.88s'],
          ].map(([cx, cy, delay], idx) => (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r="10"
                fill="rgba(245, 183, 0, 0.22)"
                className="constellation-node"
                style={{ animationDelay: String(delay) }}
              />
              <circle
                cx={cx}
                cy={cy}
                r="3.5"
                fill="#F8FAFC"
                className="constellation-node"
                style={{ animationDelay: String(delay) }}
              />
            </g>
          ))}
        </svg>
        <h2 className="font-sans text-2xl font-bold tracking-[-0.025em] text-[#F8FAFC] sm:text-3xl">
          Menjahit bintang-bintangmu...
        </h2>
        <p className="font-script mt-2 text-2xl text-[#F5B700]">sebentar, kartumu hampir siap</p>
      </div>
    );
  }

  return (
    <div className="relative z-20 flex min-h-dvh flex-col justify-between bg-[#060B19]/75 px-5 py-6 backdrop-blur-sm sm:mx-auto sm:max-w-lg sm:bg-transparent sm:py-10 sm:backdrop-blur-none">
      {/* Top Bar + Hairline Star-Line Progress Bar (7 Langkah) */}
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#94A3B8]">
            Pertanyaan <strong className="font-mono text-[#F8FAFC]">{stepIndex + 1}</strong> dari{' '}
            {STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => {
              stopPreview();
              onCancel();
            }}
            aria-label="Tutup rekap 2026"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#F8FAFC]/15 bg-[#0F172A]/65 text-[#CBD5E1] transition hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-5 flex items-center justify-between" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#F8FAFC]/15" />
          <div
            className="absolute top-1/2 left-0 h-[1.5px] -translate-y-1/2 bg-[#F5B700] shadow-[0_0_8px_rgba(245,183,0,0.65)] transition-all duration-400 ease-out"
            style={{ width: `${(stepIndex / (STEPS.length - 1)) * 100}%` }}
          />
          {STEPS.map((step, idx) => {
            const passed = idx <= stepIndex;
            const isCurrent = idx === stepIndex;
            return (
              <span
                key={step.id}
                className={`relative z-10 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? 'h-3 w-3 bg-[#F5B700] shadow-[0_0_12px_rgba(245,183,0,0.9)] ring-4 ring-[#F5B700]/20'
                    : passed
                      ? 'h-2 w-2 bg-[#EAB308]'
                      : 'h-1.5 w-1.5 bg-[#F8FAFC]/28'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* 1 Screen = 1 Question */}
      <form
        key={current.id}
        onSubmit={handleSubmit}
        className="step-slide my-auto flex flex-col py-8"
      >
        <h2 className="font-sans text-[1.9rem] font-bold leading-[1.14] tracking-[-0.028em] text-[#F8FAFC] sm:text-[2.25rem]">
          {current.question}
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{current.hint}</p>

        {/* STEP 3: Song Search Picker */}
        {current.kind === 'song' && (
          <div className="mt-7 space-y-4">
            {form.songMeta ? (
              <div className="flex items-center gap-3.5 rounded-2xl border border-[#F5B700]/45 bg-[#0F172A]/85 p-3.5 backdrop-blur-xl">
                {form.songMeta.artworkUrl ? (
                  <img
                    src={form.songMeta.artworkUrl}
                    alt={`Cover ${form.songMeta.title}`}
                    className="h-14 w-14 shrink-0 rounded-xl border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#F5B700]/30 bg-[#0B132B] text-[#F5B700]">
                    <Disc3 className="h-6 w-6" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#F8FAFC]">
                    {form.songMeta.title}
                  </p>
                  <p className="truncate text-xs text-slate-400">{form.songMeta.artist}</p>
                </div>

                {form.songMeta.previewUrl && (
                  <button
                    type="button"
                    onClick={() => togglePreview(form.songMeta?.previewUrl)}
                    aria-label={
                      playingUrl === form.songMeta.previewUrl
                        ? 'Jeda cuplikan lagu'
                        : 'Putar cuplikan lagu'
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F5B700]/40 bg-[#F5B700]/15 text-[#F5B700] transition hover:bg-[#F5B700]/25"
                  >
                    {playingUrl === form.songMeta.previewUrl ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-[1px] fill-current" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleClearSelectedSong}
                  className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:bg-white/10"
                >
                  Ganti
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-4 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    autoFocus
                    maxLength={current.maxLength}
                    value={form.songText}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        songText: e.target.value,
                        songMeta: null,
                      }));
                      if (error) setError(null);
                    }}
                    placeholder={current.placeholder}
                    className="w-full rounded-2xl border border-[#F8FAFC]/15 bg-[#0F172A]/85 py-3.5 pr-16 pl-11 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/60 outline-none backdrop-blur-md transition focus:border-[#F5B700]"
                  />
                  <div className="absolute right-3.5 flex items-center gap-2">
                    {isSearching && <Loader2 className="h-4 w-4 animate-spin text-[#F5B700]" />}
                    {form.songText && (
                      <button
                        type="button"
                        onClick={handleClearSelectedSong}
                        aria-label="Hapus pencarian"
                        className="rounded-full p-1 text-slate-400 transition hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isDropdownOpen && (
                  <div className="mt-2.5 max-h-[268px] overflow-y-auto rounded-2xl border border-white/15 bg-[#0F172A]/88 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl">
                    {isSearching && searchResults.length === 0 ? (
                      <div className="flex items-center justify-center gap-2 py-5 text-xs text-slate-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F5B700]" />
                        <span>Mencari lagu di iTunes...</span>
                      </div>
                    ) : searchResults.length > 0 ? (
                      <ul className="space-y-1">
                        {searchResults.map((song, idx) => {
                          const isPlayingThis =
                            Boolean(song.previewUrl) && playingUrl === song.previewUrl;
                          return (
                            <li
                              key={`${song.artist}-${song.title}-${idx}`}
                              className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-white/[0.08]"
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectSong(song)}
                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                              >
                                {song.artworkUrl ? (
                                  <img
                                    src={song.artworkUrl}
                                    alt=""
                                    className="h-11 w-11 shrink-0 rounded-lg border border-white/10 object-cover"
                                  />
                                ) : (
                                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0B132B] text-[#F5B700]">
                                    <Disc3 className="h-5 w-5" />
                                  </span>
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-semibold text-[#F8FAFC]">
                                    {song.title}
                                  </span>
                                  <span className="block truncate text-xs text-slate-400">
                                    {song.artist}
                                  </span>
                                </span>
                              </button>

                              {song.previewUrl && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    togglePreview(song.previewUrl);
                                  }}
                                  aria-label={
                                    isPlayingThis
                                      ? `Jeda ${song.title}`
                                      : `Putar cuplikan ${song.title}`
                                  }
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                                    isPlayingThis
                                      ? 'border-[#F5B700] bg-[#F5B700] text-[#0B132B]'
                                      : 'border-white/15 bg-white/5 text-slate-200 hover:border-[#F5B700]/60 hover:text-[#F5B700]'
                                  }`}
                                >
                                  {isPlayingThis ? (
                                    <Pause className="h-3.5 w-3.5 fill-current" />
                                  ) : (
                                    <Play className="h-3.5 w-3.5 translate-x-[1px] fill-current" />
                                  )}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="px-3 py-4 text-center text-xs text-slate-400">
                        {searchError ??
                          'Lagu belum ketemu. Tetap bisa klik Lanjut pakai teks manual.'}
                      </p>
                    )}
                  </div>
                )}

                {!form.songText.trim() && (
                  <div className="mt-4 space-y-2">
                    <p className="text-xs font-medium text-slate-400">Atau pilih cepat:</p>
                    <div className="flex flex-wrap gap-2">
                      {RECOMMENDED_SONGS.map((song) => (
                        <button
                          key={`${song.artist}-${song.title}`}
                          type="button"
                          onClick={() => handleQuickPick(song)}
                          className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 backdrop-blur-md transition hover:border-[#F5B700]/50 hover:bg-[#F5B700]/10 hover:text-[#FEF08A]"
                        >
                          {song.artist} — {song.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-start justify-between gap-4 px-0.5 text-xs">
              <span className="min-h-[1.25rem] font-medium text-rose-300">{error ?? ''}</span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  form.songText.length >= (current.maxLength ?? 50)
                    ? 'text-[#F5B700]'
                    : 'text-[#94A3B8]'
                }`}
              >
                {form.songText.length}/{current.maxLength}
              </span>
            </div>
          </div>
        )}

        {/* STEP 7: Optional Short Letter */}
        {current.kind === 'letter' && (
          <div className="mt-7 space-y-4">
            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#F5B700]" />
                  Untuk
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[#94A3B8]">
                  {form.letterTo.length}/{LETTER_TO_MAX}
                </span>
              </span>
              <input
                type="text"
                autoFocus
                maxLength={LETTER_TO_MAX}
                value={form.letterTo}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, letterTo: e.target.value }));
                  if (error) setError(null);
                }}
                placeholder="Contoh: Untuk diriku di 2026 / Untuk kamu..."
                className="w-full rounded-2xl border border-[#F8FAFC]/15 bg-[#0F172A]/85 px-4 py-3.5 text-sm text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-slate-300">
                <span>Pesan singkat</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    form.letterBody.length >= LETTER_BODY_MAX ? 'text-[#F5B700]' : 'text-[#94A3B8]'
                  }`}
                >
                  {form.letterBody.length}/{LETTER_BODY_MAX}
                </span>
              </span>
              <textarea
                rows={4}
                maxLength={LETTER_BODY_MAX}
                value={form.letterBody}
                onChange={(e) => {
                  setForm((prev) => ({ ...prev, letterBody: e.target.value }));
                  if (error) setError(null);
                }}
                placeholder="Terima kasih sudah bertahan sejauh ini..."
                className="w-full resize-none rounded-2xl border border-[#F8FAFC]/15 bg-[#0F172A]/85 p-4 text-sm leading-relaxed text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700]"
              />
            </label>

            {error && <p className="text-xs font-medium text-rose-300">{error}</p>}
          </div>
        )}

        {/* STEP 1 (Name) & STEPS 2,4,5,6 (Standard Inputs) */}
        {(current.kind === 'name' || current.kind === 'text') && current.field && (
          <div className="mt-8">
            {current.multiline ? (
              <textarea
                rows={4}
                autoFocus
                maxLength={current.maxLength}
                value={currentFieldValue}
                onChange={(e) => {
                  const key = current.field!;
                  setForm({ ...form, [key]: e.target.value });
                  if (error) setError(null);
                }}
                placeholder={current.placeholder}
                className="w-full resize-none rounded-2xl border border-[#F8FAFC]/15 bg-[#0F172A]/85 p-4 text-base leading-relaxed text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700]"
              />
            ) : (
              <input
                type="text"
                autoFocus
                maxLength={current.maxLength}
                value={currentFieldValue}
                onChange={(e) => {
                  const key = current.field!;
                  const raw = current.singleWord
                    ? e.target.value.replace(/\s+/g, '')
                    : e.target.value;
                  setForm({ ...form, [key]: raw });
                  if (error) setError(null);
                }}
                placeholder={current.placeholder}
                className={`w-full rounded-2xl border border-[#F8FAFC]/15 bg-[#0F172A]/85 px-4 py-4 text-[#F8FAFC] placeholder-[#94A3B8]/55 outline-none transition focus:border-[#F5B700] ${
                  current.singleWord
                    ? 'font-sans text-center text-2xl font-bold tracking-wide uppercase'
                    : 'text-base'
                }`}
              />
            )}

            <div className="mt-2.5 flex items-start justify-between gap-4 px-0.5 text-xs">
              <span className="min-h-[1.25rem] font-medium text-rose-300">{error ?? ''}</span>
              <span
                className={`font-mono tabular-nums shrink-0 ${
                  currentFieldValue.length >= (current.maxLength ?? 100)
                    ? 'text-[#F5B700]'
                    : 'text-[#94A3B8]'
                }`}
              >
                {currentFieldValue.length}/{current.maxLength}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-7 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex h-12 items-center gap-1.5 rounded-full border border-[#F8FAFC]/15 bg-[#0F172A]/60 px-4 text-sm font-medium text-[#CBD5E1] transition hover:border-[#F8FAFC]/30 hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{stepIndex === 0 ? 'Batal' : 'Kembali'}</span>
          </button>

          {current.optional && (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
            >
              Lewati
            </button>
          )}

          <button
            type="submit"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#F5B700] px-5 text-sm font-bold text-[#0B132B] transition hover:bg-[#EAB308] active:scale-[0.98]"
          >
            <span>{stepIndex === STEPS.length - 1 ? 'Lihat Kartuku ✨' : 'Lanjut'}</span>
            {stepIndex < STEPS.length - 1 && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </form>

      <div className="h-2" />
    </div>
  );
};
