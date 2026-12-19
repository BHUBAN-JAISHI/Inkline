import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  BookPlus,
  Check,
  ChevronDown,
  Download,
  Feather,
  Filter,
  Flame,
  FolderOpen,
  LogIn,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Star,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  AdGateRequest,
  AppTab,
  Chapter,
  EditorTab,
  Genre,
  InklineState,
  SortOption,
  StaffRole,
  UserRole,
  Work,
  WorkFormat,
} from './types';
import { GENRES } from './data/genres';
import {
  chapterKey,
  DEFAULT_AD_VALUE_INR,
  formatNumber,
  getAverageRating,
  getInitialState,
  getWeightedRating,
  resetState,
  saveState,
} from './utils/storage';
import { RoleGateway } from './components/RoleGateway';
import { AdGateModal } from './components/AdGateModal';
import { ReaderModal } from './components/ReaderModal';
import { WriterStudio } from './components/WriterStudio';
import { LeaderboardView } from './components/LeaderboardView';
import { DownloadsView } from './components/DownloadsView';
import { AuthModal } from './components/AuthModal';
import { SettingsModal } from './components/SettingsModal';
import { ReviewQueueView } from './components/ReviewQueueView';
import { AuthUserSummary, isFirebaseConfigured, subscribeToAuth } from './lib/firebase';
import {
  addChapterToSupabase,
  addCommentToSupabase,
  deleteChapterFromSupabase,
  deleteWorkFromSupabase,
  fetchCatalogFromSupabase,
  fetchStaffRoleFromSupabase,
  isSupabaseConfigured,
  publishWorkToSupabase,
  recordUnlockToSupabase,
  reviewWorkInSupabase,
  subscribeToCatalogRealtime,
  syncProfileToSupabase,
  upsertRatingToSupabase,
} from './lib/supabase';

const FORMAT_FILTER_LABELS: Record<WorkFormat | 'all', string> = {
  all: 'All Formats',
  manga: 'Mangas',
  novel: 'Novels',
  idea: 'Story Ideas',
};

export function App() {
  const [state, setState] = useState<InklineState>(() => getInitialState());
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    state.role === 'writer' ? 'studio' : 'explore'
  );
  const [editorTab, setEditorTab] = useState<EditorTab>('publish');

  // Explore filters
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<WorkFormat | 'all'>('all');
  const [genreFilter, setGenreFilter] = useState<Genre | 'all'>('all');
  const [openFilterMenu, setOpenFilterMenu] = useState<'format' | 'genre' | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('popularity');
  const filterControlsRef = useRef<HTMLDivElement>(null);

  // Active modals
  const [readerTarget, setReaderTarget] = useState<{ workId: string; chapterId?: string } | null>(
    null
  );
  const [adGateRequest, setAdGateRequest] = useState<AdGateRequest | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup'>('signin');
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Firebase Auth & optional Demo Auth fallback
  const [firebaseUser, setFirebaseUser] = useState<AuthUserSummary | null>(null);
  const [demoUser, setDemoUser] = useState<AuthUserSummary | null>(null);
  const [staffRole, setStaffRole] = useState<StaffRole>('user');
  const [demoReviewerMode, setDemoReviewerMode] = useState(false);
  const currentUser = firebaseUser ?? demoUser;
  const activeUsername = currentUser
    ? state.usernamesByUid[currentUser.uid] ?? null
    : state.profileUsername;
  const isReviewer = isSupabaseConfigured
    ? staffRole === 'moderator' || staffRole === 'admin'
    : demoReviewerMode;

  useEffect(() => {
    if (!openFilterMenu) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (filterControlsRef.current && !filterControlsRef.current.contains(event.target as Node)) {
        setOpenFilterMenu(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenFilterMenu(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openFilterMenu]);

  useEffect(() => {
    return subscribeToAuth((user) => {
      setFirebaseUser(user);
      if (user) {
        setState((prev) => ({
          ...prev,
          writerName:
            user.displayName && prev.writerName === 'Nova Ink'
              ? user.displayName
              : prev.writerName,
          profileUsername: prev.usernamesByUid[user.uid] ?? null,
        }));
      }
    });
  }, []);

  useEffect(() => {
    if (currentUser && !state.usernamesByUid[currentUser.uid]) {
      setShowAuthModal(true);
    }
  }, [currentUser, state.usernamesByUid]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;
    const syncRemoteCatalog = () => {
      fetchCatalogFromSupabase(currentUser?.uid).then((remote) => {
        if (cancelled || !remote) return;
        setState((prev) => ({
          ...prev,
          works: remote.works,
          commentsByWork: remote.commentsByWork,
          adsWatchedCount: remote.adsWatchedCount,
        }));
      });
    };

    syncRemoteCatalog();
    if (currentUser?.uid) {
      fetchStaffRoleFromSupabase(currentUser.uid).then((role) => {
        if (!cancelled) setStaffRole(role);
      });
    } else {
      setStaffRole('user');
    }

    const unsubscribeRealtime = subscribeToCatalogRealtime(syncRemoteCatalog);
    return () => {
      cancelled = true;
      unsubscribeRealtime();
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    if (state.theme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }, [state.theme]);

  const approvedWorks = useMemo(
    () => state.works.filter((w) => (w.moderationStatus ?? 'approved') === 'approved'),
    [state.works]
  );

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = approvedWorks.filter((w) => {
      if (formatFilter !== 'all' && w.format !== formatFilter) return false;
      if (genreFilter !== 'all' && w.genre !== genreFilter) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.author.toLowerCase().includes(q) ||
        w.synopsis.toLowerCase().includes(q) ||
        w.genre.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'popularity') return b.views - a.views;
      if (sortBy === 'rating') return getWeightedRating(b) - getWeightedRating(a);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [approvedWorks, searchQuery, formatFilter, genreFilter, sortBy]);

  const activeReaderWork = useMemo(
    () => (readerTarget ? state.works.find((w) => w.id === readerTarget.workId) ?? null : null),
    [readerTarget, state.works]
  );

  const myWorksCount = useMemo(
    () => state.works.filter((w) => w.isUserCreated).length,
    [state.works]
  );

  const pendingReviewCount = useMemo(
    () => state.works.filter((w) => (w.moderationStatus ?? 'approved') === 'pending_review').length,
    [state.works]
  );

  const handleClaimWorkForReview = async (workId: string) => {
    const reviewerUid = currentUser?.uid ?? 'local-reviewer';
    if (isSupabaseConfigured) {
      await reviewWorkInSupabase({ workId, action: 'claim' });
    }
    setState((prev) => ({
      ...prev,
      works: prev.works.map((w) => (w.id === workId ? { ...w, claimedBy: reviewerUid } : w)),
    }));
  };

  const handleReleaseWorkReview = async (workId: string) => {
    if (isSupabaseConfigured) {
      await reviewWorkInSupabase({ workId, action: 'release' });
    }
    setState((prev) => ({
      ...prev,
      works: prev.works.map((w) => (w.id === workId ? { ...w, claimedBy: null } : w)),
    }));
  };

  const handleModerateWork = async (params: {
    workId: string;
    decision: 'approved' | 'rejected' | 'changes_requested';
    reason?: string;
    copyrightChecked: boolean;
    ownershipChecked: boolean;
    nsfwChecked: boolean;
  }) => {
    const reviewerUid = currentUser?.uid ?? 'local-reviewer';
    if (isSupabaseConfigured) {
      await reviewWorkInSupabase({
        workId: params.workId,
        action: params.decision,
        reason: params.reason,
        copyrightChecked: params.copyrightChecked,
        ownershipChecked: params.ownershipChecked,
        nsfwChecked: params.nsfwChecked,
      });
    }
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      works: prev.works.map((w) => {
        if (w.id !== params.workId) return w;
        return {
          ...w,
          moderationStatus: params.decision,
          claimedBy: null,
          reviewedBy: reviewerUid,
          reviewedAt: now,
          rejectionReason: params.decision === 'approved' ? null : params.reason ?? null,
          chapters: w.chapters.map((ch) =>
            (ch.moderationStatus ?? 'pending_review') === 'pending_review'
              ? {
                  ...ch,
                  moderationStatus: params.decision,
                  rejectionReason: params.decision === 'approved' ? null : params.reason ?? null,
                }
              : ch
          ),
        };
      }),
    }));
  };

  const handleSelectRole = (role: UserRole) => {
    setState((prev) => ({ ...prev, role }));
    setActiveTab(role === 'writer' ? 'studio' : 'explore');
    if (role === 'writer') {
      setEditorTab('publish');
    }
  };

  const applyUnlock = (workId: string, chapterId: string, action: 'view' | 'download', viaAd: boolean) => {
    const key = chapterKey(workId, chapterId);
    setState((prev) => {
      const alreadyCounted =
        action === 'view' ? prev.unlocks.viewedChapters[key] : prev.unlocks.downloadedChapters[key];
      const targetWork = prev.works.find((w) => w.id === workId);
      const targetChapter = targetWork?.chapters.find((c) => c.id === chapterId);

      const nextHistory =
        action === 'download' && !alreadyCounted && targetWork && targetChapter
          ? [
              {
                id: `dl-${Date.now()}`,
                title: `Offline Download: ${targetWork.title}`,
                detail: targetChapter.title,
                amountLabel: '1 Ad',
                status: 'Ad-Unlocked' as const,
                createdAt: new Date().toISOString(),
              },
              ...prev.purchaseHistory,
            ]
          : prev.purchaseHistory;

      return {
        ...prev,
        adsWatchedCount: viaAd ? prev.adsWatchedCount + 1 : prev.adsWatchedCount,
        purchaseHistory: nextHistory,
        unlocks: {
          viewedChapters:
            action === 'view'
              ? { ...prev.unlocks.viewedChapters, [key]: true }
              : prev.unlocks.viewedChapters,
          downloadedChapters:
            action === 'download'
              ? { ...prev.unlocks.downloadedChapters, [key]: true }
              : prev.unlocks.downloadedChapters,
        },
        works: prev.works.map((w) => {
          if (w.id !== workId || alreadyCounted) return w;
          return {
            ...w,
            views: action === 'view' ? w.views + 1 : w.views,
            downloads: action === 'download' ? w.downloads + 1 : w.downloads,
          };
        }),
      };
    });

    if (isSupabaseConfigured && currentUser) {
      recordUnlockToSupabase({
        userUid: currentUser.uid,
        workId,
        chapterId,
        action,
        viaAd,
        revenueInr: DEFAULT_AD_VALUE_INR,
      }).catch(() => undefined);
    }
  };

  const handleRequestChapterAccess = (
    work: Work,
    chapter: Chapter,
    action: 'view' | 'download'
  ) => {
    const key = chapterKey(work.id, chapter.id);
    const isAlreadyUnlocked =
      action === 'view'
        ? Boolean(state.unlocks.viewedChapters[key])
        : Boolean(state.unlocks.downloadedChapters[key]);

    if (isAlreadyUnlocked) {
      if (action === 'download') {
        applyUnlock(work.id, chapter.id, 'download', false);
      } else {
        applyUnlock(work.id, chapter.id, 'view', false);
        setReaderTarget({ workId: work.id, chapterId: chapter.id });
      }
      return;
    }

    setAdGateRequest({
      workId: work.id,
      chapterId: chapter.id,
      action,
      workTitle: work.title,
      chapterTitle: chapter.title,
    });
  };

  const handleOpenWork = (work: Work, specificChapter?: Chapter) => {
    const targetChapter = specificChapter ?? work.chapters[0];
    setReaderTarget({ workId: work.id, chapterId: targetChapter?.id });
  };

  const handleCompleteAd = () => {
    if (!adGateRequest) return;
    const { workId, chapterId, action } = adGateRequest;
    applyUnlock(workId, chapterId, action, true);
    setAdGateRequest(null);

    if (action === 'view') {
      setReaderTarget({ workId, chapterId });
    }
  };

  const handleRateWork = (workId: string, stars: number) => {
    setState((prev) => {
      const previousRating = prev.userRatings[workId];
      return {
        ...prev,
        userRatings: { ...prev.userRatings, [workId]: stars },
        works: prev.works.map((w) => {
          if (w.id !== workId) return w;
          if (previousRating) {
            return {
              ...w,
              ratingSum: w.ratingSum - previousRating + stars,
            };
          }
          return {
            ...w,
            ratingSum: w.ratingSum + stars,
            ratingCount: w.ratingCount + 1,
          };
        }),
      };
    });
    if (isSupabaseConfigured && currentUser) {
      upsertRatingToSupabase(workId, currentUser.uid, stars).catch(() => undefined);
    }
  };

  const handleAddComment = (workId: string, text: string) => {
    const authorLabel = activeUsername
      ? `@${activeUsername}`
      : currentUser?.displayName || state.writerName || 'Reader';
    const newComment = {
      id: `cm-${Date.now()}`,
      authorLabel,
      text,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      commentsByWork: {
        ...prev.commentsByWork,
        [workId]: [newComment, ...(prev.commentsByWork[workId] ?? [])],
      },
    }));

    if (isSupabaseConfigured && currentUser) {
      addCommentToSupabase({
        id: newComment.id,
        workId,
        userUid: currentUser.uid,
        authorLabel,
        text,
        createdAt: newComment.createdAt,
      }).catch(() => undefined);
    }
  };

  const handleDeleteWork = (workId: string) => {
    setState((prev) => {
      const prefix = `${workId}:`;
      const viewedChapters = Object.fromEntries(
        Object.entries(prev.unlocks.viewedChapters).filter(([k]) => !k.startsWith(prefix))
      );
      const downloadedChapters = Object.fromEntries(
        Object.entries(prev.unlocks.downloadedChapters).filter(([k]) => !k.startsWith(prefix))
      );
      const { [workId]: _, ...remainingRatings } = prev.userRatings;

      return {
        ...prev,
        works: prev.works.filter((w) => w.id !== workId),
        userRatings: remainingRatings,
        unlocks: { viewedChapters, downloadedChapters },
      };
    });
    if (readerTarget?.workId === workId) {
      setReaderTarget(null);
    }
    if (isSupabaseConfigured && currentUser) {
      deleteWorkFromSupabase(workId).catch(() => undefined);
    }
  };

  const handleDeleteChapter = (workId: string, chapterId: string) => {
    setState((prev) => {
      const key = chapterKey(workId, chapterId);
      const { [key]: _v, ...viewedChapters } = prev.unlocks.viewedChapters;
      const { [key]: _d, ...downloadedChapters } = prev.unlocks.downloadedChapters;

      return {
        ...prev,
        unlocks: { viewedChapters, downloadedChapters },
        works: prev.works.map((w) => {
          if (w.id !== workId || w.chapters.length <= 1) return w;
          return {
            ...w,
            chapters: w.chapters.filter((c) => c.id !== chapterId),
          };
        }),
      };
    });
    if (readerTarget?.workId === workId && readerTarget.chapterId === chapterId) {
      setReaderTarget(null);
    }
    if (isSupabaseConfigured && currentUser) {
      deleteChapterFromSupabase(chapterId).catch(() => undefined);
    }
  };

  const handleLockUsername = async (uid: string, username: string) => {
    if (state.usernamesByUid[uid]) return;
    if (isSupabaseConfigured && !currentUser?.isDemo) {
      await syncProfileToSupabase({
        uid,
        username,
        displayName: currentUser?.displayName ?? state.writerName,
        writerName: state.writerName,
        country: state.writerCountry,
        role: state.role ?? 'reader',
        isPlusSubscriber: false,
        plusExpiresAt: null,
      });
    }
    setState((prev) => {
      if (prev.usernamesByUid[uid]) return prev;
      return {
        ...prev,
        profileUsername: username,
        usernamesByUid: { ...prev.usernamesByUid, [uid]: username },
      };
    });
  };

  const handleDemoSignIn = (user: AuthUserSummary) => {
    if (import.meta.env.PROD || isFirebaseConfigured) return;
    setDemoUser(user);
    setState((prev) => ({
      ...prev,
      writerName: prev.writerName === 'Nova Ink' ? user.displayName : prev.writerName,
      profileUsername: prev.usernamesByUid[user.uid] ?? null,
    }));
  };

  const openAuth = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthModalMode(mode);
    setShowAuthModal(true);
  };

  if (!state.role) {
    return (
      <>
        <RoleGateway
          currentUser={currentUser}
          onOpenAuth={() => openAuth('signin')}
          onSelectRole={handleSelectRole}
        />
        {showAuthModal && (
          <AuthModal
            currentUser={currentUser}
            lockedUsername={activeUsername}
            usernamesByUid={state.usernamesByUid}
            initialMode={authModalMode}
            onLockUsername={handleLockUsername}
            onDemoSignIn={handleDemoSignIn}
            onDemoSignOut={() => setDemoUser(null)}
            onClose={() => setShowAuthModal(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      {/* Top Navigation */}
      <header className="top-nav">
        <div className="container top-nav-inner">
          <button
            type="button"
            className="brand"
            onClick={() => {
              if (state.role === 'writer') {
                setActiveTab('studio');
                setEditorTab('publish');
              } else {
                setActiveTab('explore');
              }
            }}
            title="Inkline Home"
          >
            <div className="brand-mark">
              <Feather size={18} />
            </div>
            <div>
              <span className="brand-title">Inkline</span>
              <span className="brand-sub">Global Manga, Novels &amp; Ideas</span>
            </div>
          </button>

          <nav className="nav-tabs" aria-label="Main sections">
            {state.role === 'reader' ? (
              <>
                <button
                  type="button"
                  className={`nav-tab ${activeTab === 'explore' ? 'active' : ''}`}
                  onClick={() => setActiveTab('explore')}
                >
                  <BookOpen size={15} /> Explore
                </button>
                <button
                  type="button"
                  className={`nav-tab ${activeTab === 'downloads' ? 'active' : ''}`}
                  onClick={() => setActiveTab('downloads')}
                >
                  <Download size={15} /> Downloads
                </button>
                <button
                  type="button"
                  className={`nav-tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
                  onClick={() => setActiveTab('leaderboard')}
                >
                  <Trophy size={15} /> Prizes
                </button>
              </>
            ) : (
              (
                [
                  { id: 'publish', label: 'Publish', icon: BookPlus },
                  { id: 'stats', label: 'Stats', icon: BarChart3 },
                  { id: 'creations', label: `Our Creations (${myWorksCount})`, icon: FolderOpen },
                  ...(isReviewer
                    ? [{ id: 'review' as const, label: `Review (${pendingReviewCount})`, icon: ShieldCheck }]
                    : []),
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`nav-tab ${editorTab === tab.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveTab('studio');
                      setEditorTab(tab.id);
                    }}
                  >
                    <Icon size={15} /> {tab.label}
                  </button>
                );
              })
            )}
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn"
              onClick={() => openAuth('signin')}
              title={currentUser ? `Signed in via ${currentUser.providerLabel}` : 'Sign in'}
            >
              {currentUser ? (
                <>
                  <User size={15} />
                  <span>{activeUsername ? `@${activeUsername}` : currentUser.displayName}</span>
                </>
              ) : (
                <>
                  <LogIn size={15} />
                  <span>Sign In</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn"
              onClick={() => setShowSettingsModal(true)}
              title="Open Settings"
              aria-label="Open Settings"
            >
              <Settings size={15} />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        {state.role === 'reader' && activeTab === 'explore' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Search + Sort + Format Bar */}
            <div className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 260px' }}>
                  <Search
                    size={16}
                    color="var(--text-muted)"
                    style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    className="input"
                    style={{ paddingLeft: 36 }}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search manga, novels, ideas..."
                  />
                </div>

                <select
                  className="select explore-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort series"
                >
                  <option value="popularity">Sort: Most Popular</option>
                  <option value="rating">Sort: Top Rated</option>
                  <option value="newest">Sort: Newest</option>
                </select>

                <div className="chip-row explore-filter-row" ref={filterControlsRef}>
                  {[
                    {
                      key: 'format' as const,
                      label:
                        formatFilter === 'all'
                          ? 'Filter Format'
                          : `Format: ${FORMAT_FILTER_LABELS[formatFilter]}`,
                      isActive: formatFilter !== 'all',
                      ariaLabel: 'Format options',
                      options: (['all', 'manga', 'novel', 'idea'] as const).map((fmt) => ({
                        value: fmt,
                        label: FORMAT_FILTER_LABELS[fmt],
                        selected: formatFilter === fmt,
                        onSelect: () => {
                          setFormatFilter(fmt);
                          setOpenFilterMenu(null);
                        },
                      })),
                    },
                    {
                      key: 'genre' as const,
                      label: genreFilter === 'all' ? 'Filter Genre' : `Genre: ${genreFilter}`,
                      isActive: genreFilter !== 'all',
                      ariaLabel: 'Genre options',
                      options: (['all', ...GENRES] as const).map((genre) => ({
                        value: genre,
                        label: genre === 'all' ? 'All Genres' : genre,
                        selected: genreFilter === genre,
                        onSelect: () => {
                          setGenreFilter(genre);
                          setOpenFilterMenu(null);
                        },
                      })),
                    },
                  ].map((menu) => {
                    const isOpen = openFilterMenu === menu.key;
                    return (
                      <div key={menu.key} className={`filter-dropdown filter-dropdown-${menu.key}`}>
                        <button
                          type="button"
                          className={`chip ${menu.isActive || isOpen ? 'active' : ''}`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          aria-haspopup="listbox"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenFilterMenu((prev) => (prev === menu.key ? null : menu.key))
                          }
                        >
                          <Filter size={13} />
                          <span>{menu.label}</span>
                          <ChevronDown
                            size={13}
                            style={{
                              transform: isOpen ? 'rotate(180deg)' : 'none',
                              transition: 'transform 0.15s ease',
                            }}
                          />
                        </button>

                        {isOpen && (
                          <div className="filter-popover" role="listbox" aria-label={menu.ariaLabel}>
                            {menu.options.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                role="option"
                                aria-selected={opt.selected}
                                className={`filter-option ${opt.selected ? 'active' : ''}`}
                                onClick={opt.onSelect}
                              >
                                <span>{opt.label}</span>
                                {opt.selected && <Check size={14} />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {(formatFilter !== 'all' || genreFilter !== 'all') && (
                    <button
                      type="button"
                      className="chip"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      onClick={() => {
                        setFormatFilter('all');
                        setGenreFilter('all');
                        setOpenFilterMenu(null);
                      }}
                      title="Clear active filters"
                    >
                      <X size={13} />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Catalog Grid */}
            {filteredWorks.length === 0 ? (
              <div className="card" style={{ padding: 44, textAlign: 'center', color: 'var(--text-muted)' }}>
                {approvedWorks.length === 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                    <BookOpen size={30} color="var(--text)" />
                    <div className="font-display" style={{ fontSize: '1.15rem', color: 'var(--text)', fontWeight: 700 }}>
                      No Creations Published Yet
                    </div>
                    <p style={{ margin: 0, maxWidth: 440, fontSize: '0.9rem' }}>
                      New manga, novels, and story ideas from creators will appear here soon.
                    </p>
                  </div>
                ) : (
                  'No series match those filters. Try clearing your search or genre filter.'
                )}
              </div>
            ) : (
              <div className="works-grid">
                {filteredWorks.map((work) => {
                  const avg = getAverageRating(work);
                  const ch1 = work.chapters[0];
                  const ch1Unlocked = ch1
                    ? Boolean(state.unlocks.viewedChapters[chapterKey(work.id, ch1.id)])
                    : true;

                  return (
                    <article key={work.id} className="work-card">
                      <div className="work-cover" onClick={() => handleOpenWork(work)}>
                        {work.coverUrl ? (
                          <img src={work.coverUrl} alt={work.title} />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              background: 'linear-gradient(145deg, #262626, #0A0A0A)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 24,
                              textAlign: 'center',
                              color: '#FFFFFF',
                            }}
                          >
                            <span className="font-display" style={{ fontSize: '1.2rem', fontWeight: 700 }}>
                              {work.title}
                            </span>
                          </div>
                        )}
                        <div className="work-cover-overlay">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className={`badge badge-${work.format}`}>
                              {work.format.toUpperCase()}
                            </span>
                            <span
                              className="badge"
                              style={{ background: 'rgba(10,10,10,0.82)', color: '#FFFFFF' }}
                            >
                              {work.genre}
                            </span>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: '#FFFFFF' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Flame size={13} color="#FFFFFF" /> {formatNumber(work.views)}
                            </span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <Star size={13} fill="#FFFFFF" color="#FFFFFF" /> {avg.toFixed(1)} ({work.ratingCount})
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="work-body">
                        <h3 className="work-title">{work.title}</h3>
                        <div className="work-meta">
                          <span>
                            {work.author} • {work.authorCountry}
                          </span>
                          <span>{work.chapters.length} ch.</span>
                        </div>
                        <p
                          style={{
                            margin: 0,
                            fontSize: '0.84rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.5,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {work.synopsis}
                        </p>

                        <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ flex: 1 }}
                            onClick={() => handleOpenWork(work)}
                          >
                            <BookOpen size={15} />
                            {ch1Unlocked ? 'Read & Comments' : 'Preview / Comments'}
                          </button>
                          {ch1 && (
                            <button
                              type="button"
                              className="btn"
                              title="Download Chapter 1"
                              onClick={() => handleRequestChapterAccess(work, ch1, 'download')}
                            >
                              <Download size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {state.role === 'reader' && activeTab === 'downloads' && (
          <DownloadsView
            works={approvedWorks}
            unlocks={state.unlocks}
            onOpenWork={(work, chapter) => handleOpenWork(work, chapter)}
          />
        )}

        {state.role === 'reader' && activeTab === 'leaderboard' && (
          <LeaderboardView
            works={approvedWorks}
            adsWatchedCount={state.adsWatchedCount}
            onOpenWork={(work) => handleOpenWork(work)}
          />
        )}

        {state.role === 'writer' && editorTab === 'review' && isReviewer && (
          <ReviewQueueView
            reviewerUid={currentUser?.uid ?? 'local-reviewer'}
            works={state.works}
            onOpenWork={(work) => handleOpenWork(work)}
            onClaimWork={handleClaimWorkForReview}
            onReleaseWork={handleReleaseWorkReview}
            onModerateWork={handleModerateWork}
          />
        )}

        {state.role === 'writer' && editorTab !== 'review' && (
          <WriterStudio
            activeSection={editorTab}
            onChangeSection={setEditorTab}
            creatorUid={currentUser?.uid}
            writerName={state.writerName}
            writerCountry={state.writerCountry}
            works={state.works}
            onUpdateProfile={(writerName, writerCountry) =>
              setState((prev) => ({ ...prev, writerName, writerCountry }))
            }
            onPublishWork={(newWork) => {
              setState((prev) => ({ ...prev, works: [newWork, ...prev.works] }));
              if (isSupabaseConfigured && currentUser) {
                publishWorkToSupabase(newWork, currentUser.uid).catch(() => undefined);
              }
            }}
            onAddChapter={(workId, chapter) => {
              setState((prev) => ({
                ...prev,
                works: prev.works.map((w) =>
                  w.id === workId ? { ...w, chapters: [...w.chapters, chapter] } : w
                ),
              }));
              if (isSupabaseConfigured && currentUser) {
                addChapterToSupabase(workId, chapter, currentUser.uid).catch(() => undefined);
              }
            }}
            onDeleteWork={handleDeleteWork}
            onDeleteChapter={handleDeleteChapter}
            onOpenWork={(work, chapter) => handleOpenWork(work, chapter)}
          />
        )}
      </main>

      {/* Footer with Demo Reset */}
      <footer
        style={{
          borderTop: '1px solid var(--border)',
          padding: '16px 20px',
          color: 'var(--text-muted)',
          fontSize: '0.82rem',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}
        >
          <span>
            Inkline • Global Manga, Novels &amp; Story Ideas • Private Monthly Creator Payouts
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: '4px 10px', fontSize: '0.8rem' }}
            onClick={() => {
              const fresh = resetState();
              setState(fresh);
              setActiveTab('explore');
            }}
          >
            <RotateCcw size={13} /> Reset Demo Data
          </button>
        </div>
      </footer>

      {/* Modals */}
      {activeReaderWork && (
        <ReaderModal
          work={activeReaderWork}
          initialChapterId={readerTarget?.chapterId}
          isPreviewMode={state.role === 'writer'}
          unlocks={state.unlocks}
          userRating={state.userRatings[activeReaderWork.id]}
          comments={state.commentsByWork[activeReaderWork.id] ?? []}
          canPostComment={activeReaderWork.chapters.some((ch) =>
            Boolean(state.unlocks.viewedChapters[chapterKey(activeReaderWork.id, ch.id)])
          )}
          commentAuthorLabel={
            activeUsername
              ? `@${activeUsername}`
              : currentUser?.displayName || state.writerName || 'Reader'
          }
          onAddComment={handleAddComment}
          onRequestChapterAccess={handleRequestChapterAccess}
          onRateWork={handleRateWork}
          onClose={() => setReaderTarget(null)}
        />
      )}

      {adGateRequest && (
        <AdGateModal
          request={adGateRequest}
          onComplete={handleCompleteAd}
          onClose={() => setAdGateRequest(null)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          currentUser={currentUser}
          lockedUsername={activeUsername}
          usernamesByUid={state.usernamesByUid}
          initialMode={authModalMode}
          onLockUsername={handleLockUsername}
          onDemoSignIn={handleDemoSignIn}
          onDemoSignOut={() => setDemoUser(null)}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          role={state.role}
          theme={state.theme}
          profileUsername={activeUsername}
          writerName={state.writerName}
          writerCountry={state.writerCountry}
          purchaseHistory={state.purchaseHistory}
          currentUser={currentUser}
          staffRole={staffRole}
          isSupabaseConfigured={isSupabaseConfigured}
          demoReviewerMode={demoReviewerMode}
          onToggleDemoReviewerMode={(enabled) => {
            setDemoReviewerMode(enabled);
            if (!enabled && editorTab === 'review') {
              setEditorTab('publish');
            }
          }}
          onSelectRole={handleSelectRole}
          onChangeTheme={(theme) => setState((prev) => ({ ...prev, theme }))}
          onUpdateProfile={(writerName, writerCountry) =>
            setState((prev) => ({ ...prev, writerName, writerCountry }))
          }
          onOpenAuth={(mode) => openAuth(mode ?? 'signin')}
          onResetDemo={() => {
            const fresh = resetState();
            setState(fresh);
            setActiveTab('explore');
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}

export default App;
