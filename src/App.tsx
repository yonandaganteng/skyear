import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Analytics } from '@vercel/analytics/react';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { LandingHero } from './components/LandingHero';
import { WrappedWizard } from './components/WrappedWizard';
import { RecapCardView } from './components/RecapCardView';
import { WishModal } from './components/WishModal';
import { WishDetailCard } from './components/WishDetailCard';
import { useLanguage } from './context/LanguageContext';
import { ambientAudio } from './lib/ambientAudio';
import {
  createWish,
  fetchWishes,
  getLikedWishIds,
  getMyWishIds,
  getReportedWishIds,
  incrementWishLike,
  isSupabaseConfigured,
  reportWish,
} from './lib/supabase';
import type {
  AppView,
  CardTheme,
  NewWishInput,
  Wish,
  WishStoreState,
  WrappedData,
} from './types';
import { MAX_VISIBLE_STARS, NEW_YEAR_2027_MS } from './types';

const WIZARD_LAST_STEP = 6;

interface HistorySnapshot {
  skyear: true;
  depth: number;
  view: AppView;
  wizardStep: number;
  wishModal: boolean;
  selectedId: string | null;
}

function checkIsCelebration2027(): boolean {
  if (typeof window !== 'undefined') {
    const preview = new URLSearchParams(window.location.search).get('preview');
    if (preview === '2027') return true;
  }
  return Date.now() >= NEW_YEAR_2027_MS;
}

function createInitialWishState(): WishStoreState {
  return {
    byId: {},
    visibleIds: [],
    myWishIds: getMyWishIds(),
    totalCount: 0,
    selectedId: null,
    launchingId: null,
    likedIds: getLikedWishIds(),
    reportedIds: getReportedWishIds(),
  };
}

function normalizeBatch(wishes: Wish[]): {
  byId: Record<string, Wish>;
  visibleIds: string[];
} {
  const byId: Record<string, Wish> = {};
  const visibleIds: string[] = [];
  for (const wish of wishes) {
    if (byId[wish.id]) continue;
    byId[wish.id] = wish;
    visibleIds.push(wish.id);
  }
  return { byId, visibleIds };
}

export const App: React.FC = () => {
  const { t } = useLanguage();
  const [view, setView] = useState<AppView>('landing');
  const [wizardStep, setWizardStep] = useState(0);
  const [wishState, setWishState] = useState<WishStoreState>(createInitialWishState);
  const [isShuffling, setIsShuffling] = useState(false);
  const [isWishModalOpen, setIsWishModalOpen] = useState(false);

  const [wrappedData, setWrappedData] = useState<WrappedData | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false); // default muted
  const [isCelebration2027, setIsCelebration2027] = useState<boolean>(checkIsCelebration2027);
  const [toast, setToast] = useState<string | null>(null);

  // History API snapshot sync untuk Android hardware Back & iOS Safari swipe-back
  const historyDepthRef = useRef(0);
  const tRef = useRef(t);
  tRef.current = t;

  const pushSnapshot = useCallback(
    (snapshot: Omit<HistorySnapshot, 'skyear' | 'depth'>) => {
      if (typeof window === 'undefined') return;
      const nextDepth = historyDepthRef.current + 1;
      historyDepthRef.current = nextDepth;
      window.history.pushState(
        { skyear: true, depth: nextDepth, ...snapshot } satisfies HistorySnapshot,
        ''
      );
    },
    []
  );

  const navigateBackOneStep = useCallback((fallback: () => void) => {
    if (
      typeof window !== 'undefined' &&
      window.history.state?.skyear === true &&
      historyDepthRef.current > 0
    ) {
      window.history.back();
      return;
    }
    fallback();
  }, []);

  const unwindToLanding = useCallback(() => {
    setIsWishModalOpen(false);
    setWishState((prev) => ({ ...prev, selectedId: null }));
    setView('landing');
    setWizardStep(0);

    if (typeof window === 'undefined') return;
    const depth = historyDepthRef.current;
    if (window.history.state?.skyear === true && depth > 0) {
      historyDepthRef.current = 0;
      window.history.go(-depth);
      return;
    }

    const base: HistorySnapshot = {
      skyear: true,
      depth: 0,
      view: 'landing',
      wizardStep: 0,
      wishModal: false,
      selectedId: null,
    };
    window.history.replaceState(base, '');
    historyDepthRef.current = 0;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const base: HistorySnapshot = {
      skyear: true,
      depth: 0,
      view: 'landing',
      wizardStep: 0,
      wishModal: false,
      selectedId: null,
    };
    window.history.replaceState(base, '');
    historyDepthRef.current = 0;

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as Partial<HistorySnapshot> | null;
      if (state && state.skyear === true) {
        historyDepthRef.current =
          typeof state.depth === 'number' ? Math.max(0, state.depth) : 0;
        setView(state.view ?? 'landing');
        setWizardStep(typeof state.wizardStep === 'number' ? state.wizardStep : 0);
        setIsWishModalOpen(Boolean(state.wishModal));
        setWishState((prev) => ({
          ...prev,
          selectedId: typeof state.selectedId === 'string' ? state.selectedId : null,
        }));
        return;
      }
      historyDepthRef.current = 0;
      setIsWishModalOpen(false);
      setWishState((prev) => ({ ...prev, selectedId: null }));
      setView('landing');
      setWizardStep(0);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Deteksi otomatis begitu melewati 2027-01-01T00:00:00+07:00
  useEffect(() => {
    if (isCelebration2027) return;
    const timer = window.setInterval(() => {
      if (checkIsCelebration2027()) {
        setIsCelebration2027(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCelebration2027]);

  // Derived view models from single normalized source of truth
  const visibleWishes = useMemo(
    () =>
      wishState.visibleIds
        .map((id) => wishState.byId[id])
        .filter((w): w is Wish => Boolean(w && !w.isHidden)),
    [wishState.visibleIds, wishState.byId]
  );

  const latestMyWish = useMemo(() => {
    for (const id of wishState.myWishIds) {
      const candidate = wishState.byId[id];
      if (candidate && !candidate.isHidden) return candidate;
    }
    return null;
  }, [wishState.myWishIds, wishState.byId]);

  const selectedWish = wishState.selectedId
    ? wishState.byId[wishState.selectedId] ?? null
    : null;

  const launchingWish = wishState.launchingId
    ? wishState.byId[wishState.launchingId] ?? null
    : null;

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Initial fetch (maksimal 80 bintang per sesi)
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetchWishes(false);
        if (!active) return;
        const normalized = normalizeBatch(res.wishes);
        setWishState((prev) => ({
          ...prev,
          byId: normalized.byId,
          visibleIds: normalized.visibleIds,
          totalCount: res.totalCount,
        }));
      } catch {
        if (!active) return;
        setToast(tRef.current.toasts.loadError);
      }
    };
    void load();
    return () => {
      active = false;
      ambientAudio.dispose();
    };
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const playing = await ambientAudio.toggle();
    setIsAudioPlaying(playing);
  }, []);

  const handleShuffleStars = useCallback(async () => {
    setIsShuffling(true);
    try {
      const res = await fetchWishes(true, wishState.myWishIds);
      const normalized = normalizeBatch(res.wishes);
      setWishState((prev) => ({
        ...prev,
        byId: { ...prev.byId, ...normalized.byId },
        visibleIds: normalized.visibleIds,
        totalCount: res.totalCount,
        selectedId: null,
      }));
      setToast(t.toasts.shuffleSuccess(normalized.visibleIds.length));
    } catch {
      setToast(t.toasts.shuffleError);
    } finally {
      setIsShuffling(false);
    }
  }, [t.toasts, wishState.myWishIds]);

  const handleOpenWizard = useCallback(() => {
    setWishState((prev) => ({ ...prev, selectedId: null }));
    setWizardStep(0);
    setView('wizard');
    pushSnapshot({ view: 'wizard', wizardStep: 0, wishModal: false, selectedId: null });
  }, [pushSnapshot]);

  const handleWizardStepChange = useCallback(
    (nextStep: number) => {
      setWizardStep(nextStep);
      pushSnapshot({
        view: 'wizard',
        wizardStep: nextStep,
        wishModal: false,
        selectedId: null,
      });
    },
    [pushSnapshot]
  );

  const handleWrappedComplete = useCallback(
    (data: WrappedData) => {
      setWrappedData(data);
      setView('recap');
      pushSnapshot({
        view: 'recap',
        wizardStep: WIZARD_LAST_STEP,
        wishModal: false,
        selectedId: null,
      });
    },
    [pushSnapshot]
  );

  const handleThemeChange = useCallback((theme: CardTheme) => {
    setWrappedData((prev) => (prev ? { ...prev, theme } : prev));
  }, []);

  const handleOpenWishModal = useCallback(() => {
    setWishState((prev) => ({ ...prev, selectedId: null }));
    setIsWishModalOpen(true);
    pushSnapshot({
      view,
      wizardStep,
      wishModal: true,
      selectedId: null,
    });
  }, [pushSnapshot, view, wizardStep]);

  const handleSelectWishById = useCallback(
    (wishId: string) => {
      // Hanya set selectedId — jangan pernah menghapus/memutasi array wishes saat tap
      setWishState((prev) => ({ ...prev, selectedId: wishId }));
      pushSnapshot({
        view,
        wizardStep,
        wishModal: false,
        selectedId: wishId,
      });
    },
    [pushSnapshot, view, wizardStep]
  );

  const handleWishSubmit = useCallback(
    async (input: NewWishInput) => {
      const created = await createWish(input);
      setWishState((prev) => {
        const nextVisible = [
          created.id,
          ...prev.visibleIds.filter((id) => id !== created.id),
        ].slice(0, MAX_VISIBLE_STARS);

        return {
          ...prev,
          byId: {
            ...prev.byId,
            [created.id]: created,
          },
          visibleIds: nextVisible,
          myWishIds: [created.id, ...prev.myWishIds.filter((id) => id !== created.id)],
          totalCount: prev.totalCount + 1,
          launchingId: created.id,
          likedIds: {
            ...prev.likedIds,
            [created.id]: true,
          },
        };
      });
      unwindToLanding();
      ambientAudio.playLaunchChime();
      setToast(t.toasts.wishCreated);
    },
    [t.toasts.wishCreated, unwindToLanding]
  );

  const handleLaunchComplete = useCallback((wish: Wish) => {
    setWishState((prev) =>
      prev.launchingId === wish.id ? { ...prev, launchingId: null } : prev
    );
  }, []);

  const handleLikeWish = useCallback(async (wish: Wish) => {
    ambientAudio.playAamiinChime();
    const updatedCount = await incrementWishLike(wish.id);

    setWishState((prev) => {
      const existing = prev.byId[wish.id];
      if (!existing) return prev;
      const nextCount = updatedCount ?? existing.likeCount + 1;
      return {
        ...prev,
        byId: {
          ...prev.byId,
          [wish.id]: {
            ...existing,
            likeCount: nextCount,
          },
        },
        likedIds: {
          ...prev.likedIds,
          [wish.id]: true,
        },
      };
    });
  }, []);

  const handleReportWish = useCallback(
    async (wish: Wish, reason: string) => {
      const { hidden } = await reportWish(wish.id, reason);
      setWishState((prev) => {
        const nextReported: Record<string, true> = {
          ...prev.reportedIds,
          [wish.id]: true,
        };
        if (!hidden) {
          return { ...prev, reportedIds: nextReported };
        }

        const existing = prev.byId[wish.id];
        const nextById = existing
          ? { ...prev.byId, [wish.id]: { ...existing, isHidden: true } }
          : prev.byId;

        return {
          ...prev,
          byId: nextById,
          visibleIds: prev.visibleIds.filter((id) => id !== wish.id),
          totalCount: Math.max(0, prev.totalCount - 1),
          selectedId: prev.selectedId === wish.id ? null : prev.selectedId,
          reportedIds: nextReported,
        };
      });

      if (hidden) {
        setToast(t.toasts.wishHidden);
      }
    },
    [t.toasts.wishHidden]
  );

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#060B19]">
      {/* Kanvas bintang interaktif */}
      <StarfieldCanvas
        wishes={visibleWishes}
        myWishIds={wishState.myWishIds}
        selectedWishId={wishState.selectedId}
        launchingWish={launchingWish}
        isCelebration2027={isCelebration2027}
        interactive={view === 'landing' && !isWishModalOpen && !selectedWish}
        onSelectWish={(wish) => handleSelectWishById(wish.id)}
        onLaunchComplete={handleLaunchComplete}
      />

      {/* Screen Views */}
      {view === 'landing' && (
        <LandingHero
          totalWishCount={wishState.totalCount}
          visibleStarCount={visibleWishes.length}
          hasMyWish={Boolean(latestMyWish)}
          isCelebration2027={isCelebration2027}
          isShuffling={isShuffling}
          isAudioPlaying={isAudioPlaying}
          isDemoMode={!isSupabaseConfigured}
          onToggleAudio={() => void handleToggleAudio()}
          onStartWrapped={handleOpenWizard}
          onOpenWishModal={handleOpenWishModal}
          onOpenMyWish={() => {
            if (latestMyWish) handleSelectWishById(latestMyWish.id);
          }}
          onShuffleStars={() => void handleShuffleStars()}
        />
      )}

      {view === 'wizard' && (
        <WrappedWizard
          initialData={wrappedData}
          stepIndex={wizardStep}
          onStepChange={handleWizardStepChange}
          onBack={() =>
            navigateBackOneStep(() => {
              if (wizardStep > 0) setWizardStep((s) => s - 1);
              else setView('landing');
            })
          }
          onCancel={unwindToLanding}
          onComplete={handleWrappedComplete}
        />
      )}

      {view === 'recap' && wrappedData && (
        <RecapCardView
          data={wrappedData}
          onThemeChange={handleThemeChange}
          onBack={() =>
            navigateBackOneStep(() => {
              setWizardStep(WIZARD_LAST_STEP);
              setView('wizard');
            })
          }
          onBackToSky={unwindToLanding}
          onOpenWishModal={handleOpenWishModal}
        />
      )}

      {/* Wish Modal & Detail Glassmorphism Card */}
      <WishModal
        isOpen={isWishModalOpen}
        onClose={() => navigateBackOneStep(() => setIsWishModalOpen(false))}
        onSubmit={handleWishSubmit}
      />

      <WishDetailCard
        wish={selectedWish}
        isMyWish={selectedWish ? wishState.myWishIds.includes(selectedWish.id) : false}
        hasLiked={selectedWish ? Boolean(wishState.likedIds[selectedWish.id]) : false}
        hasReported={selectedWish ? Boolean(wishState.reportedIds[selectedWish.id]) : false}
        onClose={() =>
          navigateBackOneStep(() =>
            setWishState((prev) => ({ ...prev, selectedId: null }))
          )
        }
        onLike={handleLikeWish}
        onReport={handleReportWish}
      />

      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="slip-in fixed top-[max(1rem,env(safe-area-inset-top))] left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-[#F5B700]/35 bg-[#0F172A]/95 px-4 py-2 text-xs font-medium text-[#F8FAFC] shadow-2xl backdrop-blur-xl"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F5B700]" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      <Analytics />
    </div>
  );
};

export default App;
