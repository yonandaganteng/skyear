import type { Lang, ModerationErrorCode, ModerationErrorMeta } from '../types';

export const LANG_STORAGE_KEY = 'skyear_lang';
export const DEFAULT_LANG: Lang = 'id';

export interface Dictionary {
  meta: {
    pageTitle: string;
    canvasAria: string;
  };
  nav: {
    back: string;
    sound: string;
    soundActive: string;
    soundAriaOn: string;
    soundAriaOff: string;
    langToggleAria: string;
  };
  landing: {
    socialProofPrefix: string;
    socialProofSuffix: string;
    headlineStart: string;
    headlineMid: string;
    headlineEnd: string;
    headlineTail: string;
    subtitle: string;
    countdownReached: string;
    celebrationTitle: string;
    celebrationSubtitle: string;
    countdownDays: string;
    countdownHrs: string;
    countdownMin: string;
    countdownSec: string;
    ctaWrapped: string;
    ctaWish: string;
    shuffleStars: string;
    myStar: string;
    myStarAria: string;
  };
  wizard: {
    stepLabel: (current: number, total: number) => string;
    closeAria: string;
    cancel: string;
    back: string;
    skip: string;
    next: string;
    finish: string;
    stitchingTitle: string;
    stitchingSubtitle: string;
    quickPickLabel: string;
    searchingSongs: string;
    searchBusy: string;
    songNotFound: string;
    changeSong: string;
    clearSearchAria: string;
    playPreviewAria: (title?: string) => string;
    pausePreviewAria: (title?: string) => string;
    letterToLabel: string;
    letterToPlaceholder: string;
    letterBodyLabel: string;
    letterBodyPlaceholder: string;
    steps: {
      name: { question: string; hint: string; placeholder: string; label: string };
      bestMoment: { question: string; hint: string; placeholder: string; label: string };
      song: { question: string; hint: string; placeholder: string; label: string };
      biggestLesson: { question: string; hint: string; placeholder: string; label: string };
      proudMoment: { question: string; hint: string; placeholder: string; label: string };
      wordOf2026: { question: string; hint: string; placeholder: string; label: string };
      letter: { question: string; hint: string };
    };
  };
  recap: {
    backToSky: string;
    editAnswers: string;
    previewAria: string;
    exportHint: string;
    ownerLine: (name: string) => string;
    title: string;
    subtitleWithLetter: string;
    subtitleNoLetter: string;
    changeThemeLabel: string;
    shareStory: string;
    downloadPng: string;
    preparingPng: string;
    pngSaved: string;
    pngError: string;
    share: string;
    shareTitle: string;
    shareText: string;
    continuePrompt: string;
    continueToSky: string;
  };
  card: {
    wrappedPlain: string;
    wrappedBy: (name: string) => string;
    focalLabel: string;
    heroFallback: string;
    bestMomentLabel: string;
    songLabel: string;
    lessonLabel: string;
    proudLabel: string;
    manualArtist: string;
    footerCta: string;
  };
  wishModal: {
    title: string;
    subtitleQuota: (remaining: number, max: number) => string;
    rateLimitedBanner: (max: number, minutes: number) => string;
    placeholder: string;
    helperRule: string;
    closeAria: string;
    cancel: string;
    submit: string;
    submitting: string;
    genericError: string;
  };
  wishDetail: {
    dialogAria: string;
    closeAria: string;
    myStarBadge: string;
    reactCta: string;
    reactedCta: string;
    reactSuccess: string;
    reactError: string;
    report: string;
    reported: string;
    reportPrompt: string;
    reportReasons: {
      profanity: string;
      spam: string;
      privacy: string;
      other: string;
    };
    reportCancel: string;
    reportSend: string;
    reportSuccess: string;
    reportError: string;
  };
  toasts: {
    loadError: string;
    shuffleSuccess: (count: number) => string;
    shuffleError: string;
    wishCreated: string;
    wishHidden: string;
  };
  moderation: Record<
    ModerationErrorCode,
    (field: string, meta?: ModerationErrorMeta) => string
  >;
}

export const TRANSLATIONS: Record<Lang, Dictionary> = {
  id: {
    meta: {
      pageTitle: 'Skyear 2026 — Rekap 2026 & Wish Wall',
      canvasAria: 'Kanvas bintang interaktif Skyear 2026',
    },
    nav: {
      back: 'Kembali',
      sound: 'Suara',
      soundActive: 'Suara aktif',
      soundAriaOn: 'Matikan suara ambien',
      soundAriaOff: 'Nyalakan suara ambien',
      langToggleAria: 'Ganti bahasa',
    },
    landing: {
      socialProofPrefix: 'harapan sedang bersinar — ketuk bintang mana saja',
      socialProofSuffix: '',
      headlineStart: 'Rekap ',
      headlineMid: '-mu, lalu',
      headlineEnd: 'terbangkan harapan ke langit ',
      headlineTail: '.',
      subtitle: 'Satu kartu rasi bintang untuk setahun penuh, dan satu doa yang ikut menyala bersama.',
      countdownReached: 'Selamat datang di langit 2027',
      celebrationTitle: '✦ Selamat Tahun Baru 2027 ✦',
      celebrationSubtitle: 'Semoga setiap doa yang menyala di langit ini segera menemukan jalannya.',
      countdownDays: 'Hari',
      countdownHrs: 'Jam',
      countdownMin: 'Menit',
      countdownSec: 'Detik',
      ctaWrapped: 'Mulai Rekap 2026',
      ctaWish: 'Titip Harapan 2027',
      shuffleStars: 'Lihat bintang lainnya',
      myStar: 'Bintangku',
      myStarAria: 'Buka bintang harapanku',
    },
    wizard: {
      stepLabel: (current, total) => `Pertanyaan ${current} dari ${total}`,
      closeAria: 'Tutup rekap 2026',
      cancel: 'Batal',
      back: 'Kembali',
      skip: 'Lewati',
      next: 'Lanjut',
      finish: 'Lihat Kartuku ✨',
      stitchingTitle: 'Menjahit bintang-bintangmu...',
      stitchingSubtitle: 'sebentar, kartumu hampir siap',
      quickPickLabel: 'Atau pilih cepat:',
      searchingSongs: 'Mencari lagu...',
      searchBusy: 'Pencarian sedang sibuk. Tetap bisa ketik manual.',
      songNotFound: 'Lagu belum ketemu. Tetap bisa klik Lanjut pakai teks manual.',
      changeSong: 'Ganti',
      clearSearchAria: 'Hapus pencarian',
      playPreviewAria: (title) => (title ? `Putar cuplikan ${title}` : 'Putar cuplikan lagu'),
      pausePreviewAria: (title) => (title ? `Jeda ${title}` : 'Jeda cuplikan lagu'),
      letterToLabel: 'Untuk',
      letterToPlaceholder: 'Contoh: Untuk diriku di 2026 / Untuk kamu...',
      letterBodyLabel: 'Pesan singkat',
      letterBodyPlaceholder: 'Terima kasih sudah bertahan sejauh ini...',
      steps: {
        name: {
          question: 'Siapa namamu?',
          hint: 'Akan tampil di bagian atas kartu rekapmu.',
          placeholder: 'Nama panggilan atau inisial...',
          label: 'Nama',
        },
        bestMoment: {
          question: 'Apa momen terbaikmu di 2026?',
          hint: 'Cerita singkat yang paling ingin kamu ingat lama.',
          placeholder: 'Contoh: Liburan bareng keluarga di akhir tahun dan lulus proyek besar.',
          label: 'Momen terbaik',
        },
        song: {
          question: 'Lagu tahun ini?',
          hint: 'Cari dari katalog musik untuk dapat cover album, atau ketik manual.',
          placeholder: 'Cari judul lagu atau nama artis...',
          label: 'Lagu tahun ini',
        },
        biggestLesson: {
          question: 'Pelajaran terbesar di 2026?',
          hint: 'Hal yang bikin langkahmu lebih tenang menuju 2027.',
          placeholder: 'Contoh: Pelan-pelan tetap maju, tidak semua harus terburu-buru.',
          label: 'Pelajaran terbesar',
        },
        proudMoment: {
          question: 'Satu hal yang bikin bangga?',
          hint: 'Kecil atau besar, keduanya layak dirayakan.',
          placeholder: 'Contoh: Tetap bertahan dan menyelesaikan hal yang dulu terasa berat.',
          label: 'Hal yang bikin bangga',
        },
        wordOf2026: {
          question: 'Satu kata untuk 2026?',
          hint: 'Tepat 1 kata tanpa spasi untuk jadi tajuk utama kartumu.',
          placeholder: 'Bertumbuh',
          label: 'Satu kata',
        },
        letter: {
          question: 'Tulis surat pendek buat seseorang?',
          hint: 'Boleh buat orang tersayang, teman, atau dirimu sendiri.',
        },
      },
    },
    recap: {
      backToSky: 'Kembali ke langit',
      editAnswers: 'Ubah jawaban',
      previewAria: 'Pratinjau kartu Rekap 2026 rasio 9:16',
      exportHint: 'Ukuran ekspor 1080 × 1920 piksel (aman untuk IG Story)',
      ownerLine: (name) => `2026 wrapped • oleh ${name}`,
      title: 'Kartumu siap disimpan',
      subtitleWithLetter:
        'Pilih salah satu dari tiga edisi tema. Teks, surat pendek, dan cover album digambar langsung di resolusi penuh 1080×1920px.',
      subtitleNoLetter:
        'Pilih salah satu dari tiga edisi tema. Teks dan cover album digambar langsung di resolusi penuh 1080×1920px.',
      changeThemeLabel: 'Ganti tema',
      shareStory: 'Bagikan ke Story',
      downloadPng: 'Simpan PNG',
      preparingPng: 'Membuat PNG...',
      pngSaved: 'PNG tersimpan',
      pngError: 'Gagal menyimpan PNG. Coba tekan tombol simpan sekali lagi.',
      share: 'Bagikan ke Story',
      shareTitle: 'Skyear 2026 Wrapped',
      shareText: 'skyear2026.yylabs.my.id',
      continuePrompt: 'Setelah menyimpan kartumu, mau titip satu doa di langit bersama?',
      continueToSky: 'Lanjut ke Langit 2027',
    },
    card: {
      wrappedPlain: '2026 wrapped',
      wrappedBy: (name) => `2026 wrapped • oleh ${name}`,
      focalLabel: 'satu kata untuk 2026',
      heroFallback: 'BERTUMBUH',
      bestMomentLabel: 'Momen terbaik',
      songLabel: 'Lagu tahun ini',
      lessonLabel: 'Pelajaran terbesar',
      proudLabel: 'Yang bikin bangga',
      manualArtist: 'Pilihan 2026',
      footerCta: 'Tulis harapanmu di Skyear 2026',
    },
    wishModal: {
      title: 'Tulis satu harapan buat 2027',
      subtitleQuota: (remaining, max) => `Anonim, tanpa login. Tersisa ${remaining}/${max} kiriman jam ini.`,
      rateLimitedBanner: (max, minutes) =>
        `Kamu sudah mengirim ${max} harapan dalam satu jam terakhir. Coba lagi sekitar ${minutes} menit lagi.`,
      placeholder: 'Tulis doa atau harapan terbaikmu untuk 2027...',
      helperRule: 'Tanpa URL, nomor HP/WA, @username, atau kata kasar.',
      closeAria: 'Tutup modal harapan',
      cancel: 'Batal',
      submit: 'Terbangkan harapan ✨',
      submitting: 'Menerbangkan...',
      genericError: 'Gagal menerbangkan harapan. Coba lagi.',
    },
    wishDetail: {
      dialogAria: 'Detail bintang harapan',
      closeAria: 'Tutup kartu harapan',
      myStarBadge: 'Bintangku',
      reactCta: 'Aamiin ✨',
      reactedCta: 'Sudah Aamiin ✨',
      reactSuccess: 'Aamiin terkirim.',
      reactError: 'Gagal mengirim Aamiin.',
      report: 'Laporkan',
      reported: 'Dilaporkan',
      reportPrompt: 'Pilih alasan laporan:',
      reportReasons: {
        profanity: 'Kata kasar',
        spam: 'Spam / tautan',
        privacy: 'Info pribadi',
        other: 'Lainnya',
      },
      reportCancel: 'Batal',
      reportSend: 'Kirim laporan',
      reportSuccess: 'Laporan diterima. Terima kasih sudah menjaga langit ini.',
      reportError: 'Gagal mengirim laporan.',
    },
    toasts: {
      loadError: 'Gagal memuat bintang harapan.',
      shuffleSuccess: (count) => `Menampilkan ${count} bintang acak dari langit.`,
      shuffleError: 'Gagal mengacak bintang saat ini.',
      wishCreated: 'Harapanmu sekarang ikut bersinar di langit ini.',
      wishHidden: 'Bintang disembunyikan untuk peninjauan.',
    },
    moderation: {
      EMPTY: (field) => `${field} tidak boleh kosong.`,
      TOO_SHORT: (field, meta) => `${field} minimal ${meta?.min ?? 2} karakter.`,
      TOO_LONG: (field, meta) => `${field} maksimal ${meta?.max ?? 140} karakter.`,
      MULTI_WORD: (field) => `${field} cukup 1 kata saja ya (tanpa spasi).`,
      HAS_LINK: () => 'URL atau tautan tidak diperbolehkan di Skyear 2026.',
      HAS_CONTACT: () => 'Nomor HP/WA atau ajakan kontak tidak diperbolehkan.',
      HAS_HANDLE: () => 'Username media sosial (@handle) tidak diperbolehkan.',
      SPAM: () => 'Hindari pengulangan karakter yang berlebihan.',
      PROFANITY: () => 'Mohon gunakan bahasa yang baik dan positif untuk langit bersama.',
      RATE_LIMITED: (_field, meta) =>
        `Batas kirim tercapai. Coba lagi sekitar ${meta?.retryMinutes ?? 1} menit lagi.`,
    },
  },
  en: {
    meta: {
      pageTitle: 'Skyear 2026 — 2026 Wrapped & Wish Wall',
      canvasAria: 'Interactive Skyear 2026 starfield canvas',
    },
    nav: {
      back: 'Back',
      sound: 'Sound',
      soundActive: 'Sound on',
      soundAriaOn: 'Mute ambient sound',
      soundAriaOff: 'Enable ambient sound',
      langToggleAria: 'Switch language',
    },
    landing: {
      socialProofPrefix: 'wishes shining above — tap any star',
      socialProofSuffix: '',
      headlineStart: 'Wrap up your ',
      headlineMid: ', then',
      headlineEnd: 'send a wish to the ',
      headlineTail: ' sky.',
      subtitle: 'One starlit keepsake card for your year, and one wish shining alongside others.',
      countdownReached: 'Welcome to the 2027 sky',
      celebrationTitle: '✦ Happy New Year 2027 ✦',
      celebrationSubtitle: 'May every wish glowing beneath this sky find its way to you.',
      countdownDays: 'days',
      countdownHrs: 'hrs',
      countdownMin: 'min',
      countdownSec: 'sec',
      ctaWrapped: 'Start 2026 Wrapped',
      ctaWish: 'Leave a 2027 Wish',
      shuffleStars: 'Explore more stars',
      myStar: 'My Star',
      myStarAria: 'Open my wish star',
    },
    wizard: {
      stepLabel: (current, total) => `Question ${current} of ${total}`,
      closeAria: 'Close 2026 Wrapped',
      cancel: 'Cancel',
      back: 'Back',
      skip: 'Skip',
      next: 'Next',
      finish: 'See My Card ✨',
      stitchingTitle: 'Stitching your stars together...',
      stitchingSubtitle: 'almost there, your card is taking shape',
      quickPickLabel: 'Or pick a vibe:',
      searchingSongs: 'Searching songs...',
      searchBusy: 'Search is busy right now. You can still type it manually.',
      songNotFound: 'No match found. Hit Next to keep what you typed.',
      changeSong: 'Change',
      clearSearchAria: 'Clear search',
      playPreviewAria: (title) => (title ? `Play preview of ${title}` : 'Play song preview'),
      pausePreviewAria: (title) => (title ? `Pause ${title}` : 'Pause song preview'),
      letterToLabel: 'To',
      letterToPlaceholder: 'e.g. My 2026 self / Dear you...',
      letterBodyLabel: 'Short note',
      letterBodyPlaceholder: 'Thank you for making it this far...',
      steps: {
        name: {
          question: "What's your name?",
          hint: 'Shown at the top of your recap card.',
          placeholder: 'Nickname or initials...',
          label: 'Name',
        },
        bestMoment: {
          question: 'Best moment of 2026?',
          hint: 'A short memory you want to hold onto.',
          placeholder: 'e.g. A quiet trip home and finishing the project I feared.',
          label: 'Best moment',
        },
        song: {
          question: 'Song of the year?',
          hint: 'Search for album artwork, or just type it manually.',
          placeholder: 'Search song title or artist...',
          label: 'Song of the year',
        },
        biggestLesson: {
          question: 'Biggest lesson learned?',
          hint: 'Something you are carrying softly into 2027.',
          placeholder: 'e.g. Slow progress still counts — not everything needs to rush.',
          label: 'Biggest lesson',
        },
        proudMoment: {
          question: "One thing you're proud of?",
          hint: 'Big or small, it deserves a spot in your sky.',
          placeholder: 'e.g. Showing up and finishing what felt impossible.',
          label: 'Proudest moment',
        },
        wordOf2026: {
          question: 'One word for 2026?',
          hint: 'A single word (no spaces) for your card centerpiece.',
          placeholder: 'Growing',
          label: 'One word',
        },
        letter: {
          question: 'Write a short note to someone?',
          hint: 'For someone you love, a friend, or your own 2026 self.',
        },
      },
    },
    recap: {
      backToSky: 'Back to the sky',
      editAnswers: 'Edit answers',
      previewAria: '9:16 2026 Wrapped card preview',
      exportHint: 'Exports at 1080 × 1920 px (IG Story safe)',
      ownerLine: (name) => `2026 wrapped • by ${name}`,
      title: 'Your card is ready',
      subtitleWithLetter:
        'Pick one of three themes. Every word, your short note, and album cover render crisply at 1080×1920px.',
      subtitleNoLetter:
        'Pick one of three themes. Every word and album cover render crisply at 1080×1920px.',
      changeThemeLabel: 'Change theme',
      shareStory: 'Share Card',
      downloadPng: 'Save PNG',
      preparingPng: 'Rendering PNG...',
      pngSaved: 'PNG saved',
      pngError: 'Could not save PNG. Please tap download again.',
      share: 'Share Card',
      shareTitle: 'Skyear 2026 Wrapped',
      shareText: 'skyear2026.yylabs.my.id',
      continuePrompt: 'Saved your card? Leave a wish shining in the shared sky.',
      continueToSky: 'Continue to 2027 Sky',
    },
    card: {
      wrappedPlain: '2026 wrapped',
      wrappedBy: (name) => `2026 wrapped • by ${name}`,
      focalLabel: 'one word for 2026',
      heroFallback: 'GROWING',
      bestMomentLabel: 'Best moment',
      songLabel: 'Song of the year',
      lessonLabel: 'Biggest lesson',
      proudLabel: 'Proudest moment',
      manualArtist: '2026 Pick',
      footerCta: 'Leave your wish on Skyear 2026',
    },
    wishModal: {
      title: 'Write one wish for 2027',
      subtitleQuota: (remaining, max) => `Anonymous, no login. ${remaining}/${max} wishes left this hour.`,
      rateLimitedBanner: (max, minutes) =>
        `You already released ${max} wishes in the past hour. Try again in about ${minutes} min.`,
      placeholder: 'Write your warmest hope or wish for 2027...',
      helperRule: 'No links, phone/WhatsApp numbers, @handles, or profanity.',
      closeAria: 'Close wish modal',
      cancel: 'Cancel',
      submit: 'Release to the Sky ✨',
      submitting: 'Releasing...',
      genericError: 'Could not release your wish. Please try again.',
    },
    wishDetail: {
      dialogAria: 'Wish star detail',
      closeAria: 'Close wish card',
      myStarBadge: 'My Star',
      reactCta: 'Manifesting ✨',
      reactedCta: 'Manifested ✨',
      reactSuccess: 'Sent into the sky.',
      reactError: 'Could not send reaction right now.',
      report: 'Report',
      reported: 'Reported',
      reportPrompt: 'Why are you reporting this star?',
      reportReasons: {
        profanity: 'Inappropriate',
        spam: 'Spam / link',
        privacy: 'Private info',
        other: 'Other',
      },
      reportCancel: 'Cancel',
      reportSend: 'Submit report',
      reportSuccess: 'Report received. Thank you for keeping this sky kind.',
      reportError: 'Could not submit report right now.',
    },
    toasts: {
      loadError: 'Could not load wish stars right now.',
      shuffleSuccess: (count) => `Showing ${count} random stars from the sky.`,
      shuffleError: 'Could not shuffle stars right now.',
      wishCreated: 'Your wish is now shining in this sky.',
      wishHidden: 'This star was hidden for review.',
    },
    moderation: {
      EMPTY: (field) => `${field} cannot be empty.`,
      TOO_SHORT: (field, meta) => `${field} needs at least ${meta?.min ?? 2} characters.`,
      TOO_LONG: (field, meta) => `${field} must be ${meta?.max ?? 140} characters or fewer.`,
      MULTI_WORD: (field) => `${field} must be a single word (no spaces).`,
      HAS_LINK: () => 'Links and URLs are not allowed on Skyear 2026.',
      HAS_CONTACT: () => 'Phone/WhatsApp numbers or contact promo are not allowed.',
      HAS_HANDLE: () => 'Social media handles (@username) are not allowed.',
      SPAM: () => 'Please avoid excessive repeated characters.',
      PROFANITY: () => 'Please keep the shared sky kind and respectful.',
      RATE_LIMITED: (_field, meta) =>
        `Rate limit reached. Please try again in about ${meta?.retryMinutes ?? 1} min.`,
    },
  },
};

export function formatRelativeTime(dateString: string, lang: Lang): string {
  const diffMs = Math.max(0, Date.now() - new Date(dateString).getTime());
  const minutes = Math.floor(diffMs / 60000);

  if (lang === 'en') {
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date(dateString));
  }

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
  }).format(new Date(dateString));
}

export function translateModerationError(
  code: ModerationErrorCode,
  fieldLabel: string,
  lang: Lang,
  meta?: ModerationErrorMeta
): string {
  return TRANSLATIONS[lang].moderation[code](fieldLabel, meta);
}

export function readStoredLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG;
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' || saved === 'id' ? saved : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

export function writeStoredLang(lang: Lang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota errors
  }
}
