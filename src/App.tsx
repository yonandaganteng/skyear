import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { LandingHero } from './components/LandingHero';
import { WrappedWizard } from './components/WrappedWizard';
import { RecapCardView } from './components/RecapCardView';
import { WishModal } from './components/WishModal';
import { WishDetailCard } from './components/WishDetailCard';
import { ambientAudio } from './lib/ambientAudio';
import {
  createWish,
  fetchWishes,
  getLikedWishIds,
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
import { MAX_VISIBLE_STARS } from './types';

function createInitialWishState(): WishStoreState {
  return {
    byId: {},
    visibleIds: [],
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
  const [view, setView] = useState<AppView>('landing');
  const [wishState, setWishState] = useState<WishStoreState>(createInitialWishState);
  const [isShuffling, setIsShuffling] = useState(false);
  const [isWishModalOpen, setIsWishModalOpen] = useState(false);

  const [wrappedData, setWrappedData] = useState<WrappedData | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false); // default muted
  const [toast, setToast] = useState<string | null>(null);

  // Derived view models from single normalized source of truth
  const visibleWishes = useMemo(
    () =>
      wishState.visibleIds
        .map((id) => wishState.byId[id])
        .filter((w): w is Wish => Boolean(w && !w.isHidden)),
    [wishState.visibleIds, wishState.byId]
  );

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
      } catch (err) {
        if (!active) return;
        setToast(err instanceof Error ? err.message : 'Gagal memuat bintang harapan.');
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
      const res = await fetchWishes(true);
      const normalized = normalizeBatch(res.wishes);
      setWishState((prev) => ({
        ...prev,
        byId: normalized.byId,
        visibleIds: normalized.visibleIds,
        totalCount: res.totalCount,
        selectedId: null,
      }));
      setToast(`Menampilkan ${normalized.visibleIds.length} bintang acak dari langit.`);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Gagal mengacak bintang saat ini.');
    } finally {
      setIsShuffling(false);
    }
  }, []);

  const handleWrappedComplete = useCallback((data: WrappedData) => {
    setWrappedData(data);
    setView('recap');
  }, []);

  const handleThemeChange = useCallback((theme: CardTheme) => {
    setWrappedData((prev) => (prev ? { ...prev, theme } : prev));
  }, []);

  const handleWishSubmit = useCallback(async (input: NewWishInput) => {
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
        totalCount: prev.totalCount + 1,
        launchingId: created.id,
        likedIds: {
          ...prev.likedIds,
          [created.id]: true,
        },
      };
    });
    setIsWishModalOpen(false);
    setView('landing');
    ambientAudio.playLaunchChime();
    setToast('Harapanmu melesat menjadi bintang baru ✨');
  }, []);

  const handleLaunchComplete = useCallback((wish: Wish) => {
    setWishState((prev) =>
      prev.launchingId === wish.id ? { ...prev, launchingId: null } : prev
    );
  }, []);

  const handleLikeWish = useCallback(async (wish: Wish) => {
    ambientAudio.playAamiinChime();
    const updatedCount = await incrementWishLike(wish.id);

    // Single source of truth: update ONLY byId[wish.id]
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

  const handleReportWish = useCallback(async (wish: Wish, reason: string) => {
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
      setToast('Bintang disembunyikan untuk peninjauan.');
    }
  }, []);

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-[#060B19]">
      {/* Kanvas bintang interaktif */}
      <StarfieldCanvas
        wishes={visibleWishes}
        selectedWishId={wishState.selectedId}
        launchingWish={launchingWish}
        interactive={view === 'landing' && !isWishModalOpen}
        onSelectWish={(wish) =>
          setWishState((prev) => ({ ...prev, selectedId: wish.id }))
        }
        onLaunchComplete={handleLaunchComplete}
      />

      {/* Screen Views */}
      {view === 'landing' && (
        <LandingHero
          totalWishCount={wishState.totalCount}
          visibleStarCount={visibleWishes.length}
          isShuffling={isShuffling}
          isAudioPlaying={isAudioPlaying}
          isDemoMode={!isSupabaseConfigured}
          onToggleAudio={() => void handleToggleAudio()}
          onStartWrapped={() => {
            setWishState((prev) => ({ ...prev, selectedId: null }));
            setView('wizard');
          }}
          onOpenWishModal={() => {
            setWishState((prev) => ({ ...prev, selectedId: null }));
            setIsWishModalOpen(true);
          }}
          onShuffleStars={() => void handleShuffleStars()}
        />
      )}

      {view === 'wizard' && (
        <WrappedWizard
          initialData={wrappedData}
          onCancel={() => setView('landing')}
          onComplete={handleWrappedComplete}
        />
      )}

      {view === 'recap' && wrappedData && (
        <RecapCardView
          data={wrappedData}
          onThemeChange={handleThemeChange}
          onEdit={() => setView('wizard')}
          onBackToSky={() => setView('landing')}
          onOpenWishModal={() => {
            setWishState((prev) => ({ ...prev, selectedId: null }));
            setIsWishModalOpen(true);
          }}
        />
      )}

      {/* Wish Modal & Detail Glassmorphism Card */}
      <WishModal
        isOpen={isWishModalOpen}
        onClose={() => setIsWishModalOpen(false)}
        onSubmit={handleWishSubmit}
      />

      <WishDetailCard
        wish={selectedWish}
        hasLiked={selectedWish ? Boolean(wishState.likedIds[selectedWish.id]) : false}
        hasReported={selectedWish ? Boolean(wishState.reportedIds[selectedWish.id]) : false}
        onClose={() => setWishState((prev) => ({ ...prev, selectedId: null }))}
        onLike={handleLikeWish}
        onReport={handleReportWish}
      />

      {/* Floating Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="slip-in fixed top-4 left-1/2 z-50 flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-full border border-[#F5B700]/35 bg-[#0F172A]/95 px-4 py-2 text-xs font-medium text-[#F8FAFC] shadow-2xl backdrop-blur-xl"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F5B700]" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </div>
  );
};

export default App;
