import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Lock,
  MessageSquare,
  Send,
  Star,
  Type,
  X,
} from 'lucide-react';
import { AdUnlockRecord, Chapter, ReadingViewMode, Work, WorkComment } from '../types';
import {
  chapterKey,
  formatNumber,
  getAverageRating,
  VIEW_MODE_OPTIONS,
} from '../utils/storage';

interface ReaderModalProps {
  work: Work;
  initialChapterId?: string;
  isPlusSubscriber: boolean;
  unlocks: AdUnlockRecord;
  userRating?: number;
  comments: WorkComment[];
  canPostComment: boolean;
  commentAuthorLabel: string;
  onAddComment: (workId: string, text: string) => void;
  onRequestChapterAccess: (work: Work, chapter: Chapter, action: 'view' | 'download') => void;
  onRateWork: (workId: string, stars: number) => void;
  onClose: () => void;
}

export function ReaderModal({
  work,
  initialChapterId,
  isPlusSubscriber,
  unlocks,
  userRating,
  comments,
  canPostComment,
  commentAuthorLabel,
  onAddComment,
  onRequestChapterAccess,
  onRateWork,
  onClose,
}: ReaderModalProps) {
  const defaultMode: ReadingViewMode =
    work.recommendedViewMode ?? (work.format === 'manga' ? 'ttb' : 'ltr');

  const [activeChapterId, setActiveChapterId] = useState<string>(
    initialChapterId ?? work.chapters[0]?.id ?? ''
  );
  const [fontSize, setFontSize] = useState<number>(18);
  const [viewMode, setViewMode] = useState<ReadingViewMode>(defaultMode);
  const [showViewPicker, setShowViewPicker] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const [commentText, setCommentText] = useState('');

  const activeIdx = Math.max(
    0,
    work.chapters.findIndex((c) => c.id === activeChapterId)
  );
  const activeChapter = work.chapters[activeIdx];
  const key = activeChapter ? chapterKey(work.id, activeChapter.id) : '';
  const isViewUnlocked = isPlusSubscriber || Boolean(unlocks.viewedChapters[key]);
  const isDownloaded = Boolean(unlocks.downloadedChapters[key]);
  const avgRating = getAverageRating(work);

  useEffect(() => {
    setPageIdx(0);
  }, [activeChapterId, viewMode]);

  // Split novel/idea content into paragraph chunks for paginated Left-to-Right / Right-to-Left modes
  const proseChunks = useMemo(() => {
    if (!activeChapter?.content) return [];
    const paras = activeChapter.content
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (paras.length <= 2) return [activeChapter.content];
    const chunks: string[] = [];
    for (let i = 0; i < paras.length; i += 2) {
      chunks.push(paras.slice(i, i + 2).join('\n\n'));
    }
    return chunks;
  }, [activeChapter?.content]);

  const handleSelectChapter = (chapter: Chapter) => {
    setActiveChapterId(chapter.id);
    const k = chapterKey(work.id, chapter.id);
    if (!isPlusSubscriber && !unlocks.viewedChapters[k]) {
      onRequestChapterAccess(work, chapter, 'view');
    }
  };

  const currentViewMeta =
    VIEW_MODE_OPTIONS.find((m) => m.value === viewMode) ?? VIEW_MODE_OPTIONS[3];

  const renderMangaContent = (pages: string[]) => {
    if (viewMode === 'ttb') {
      return (
        <div className="manga-page-stack">
          {pages.map((src, idx) => (
            <div key={idx} className="manga-page-frame">
              <img src={src} alt={`${activeChapter.title} page ${idx + 1}`} />
            </div>
          ))}
        </div>
      );
    }

    if (viewMode === 'landscape') {
      return (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: pages.length > 1 ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr',
            gap: 14,
            alignItems: 'start',
          }}
        >
          {pages.map((src, idx) => (
            <div key={idx} className="manga-page-frame">
              <img src={src} alt={`${activeChapter.title} page ${idx + 1}`} />
            </div>
          ))}
        </div>
      );
    }

    // Paginated Horizontal Modes: 'ltr' (Left to Right) or 'rtl' (Right to Left)
    const safeIdx = Math.min(pageIdx, Math.max(0, pages.length - 1));
    const isRtl = viewMode === 'rtl';
    const canPrev = safeIdx > 0;
    const canNext = safeIdx < pages.length - 1;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
        <div className="manga-page-frame" style={{ maxWidth: 680, width: '100%' }}>
          <img src={pages[safeIdx]} alt={`${activeChapter.title} page ${safeIdx + 1}`} />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            width: '100%',
            maxWidth: 680,
          }}
        >
          {isRtl ? (
            <>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canNext}
                onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
              >
                <ChevronLeft size={16} /> Next Page (RTL)
              </button>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Page {safeIdx + 1} of {pages.length} • Right to Left
              </span>
              <button
                type="button"
                className="btn"
                disabled={!canPrev}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              >
                Prev Page <ChevronRight size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                disabled={!canPrev}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              >
                <ChevronLeft size={16} /> Prev Page
              </button>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                Page {safeIdx + 1} of {pages.length} • Left to Right
              </span>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!canNext}
                onClick={() => setPageIdx((p) => Math.min(pages.length - 1, p + 1))}
              >
                Next Page <ChevronRight size={16} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderProseContent = (content: string) => {
    if (viewMode === 'landscape') {
      return (
        <div
          className="novel-prose"
          style={{
            maxWidth: '100%',
            columnCount: 2,
            columnGap: 32,
            fontSize: `${fontSize}px`,
            padding: '24px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--surface-elevated)',
            border: '1px solid var(--border)',
          }}
        >
          {content}
        </div>
      );
    }

    if (viewMode === 'ltr' || viewMode === 'rtl') {
      const safeIdx = Math.min(pageIdx, Math.max(0, proseChunks.length - 1));
      const isRtl = viewMode === 'rtl';
      const canPrev = safeIdx > 0;
      const canNext = safeIdx < proseChunks.length - 1;

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 740, margin: '0 auto' }}>
          <div
            className="novel-prose"
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              width: '100%',
              fontSize: `${fontSize}px`,
              padding: '24px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border)',
              minHeight: 220,
            }}
          >
            {proseChunks[safeIdx]}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            {isRtl ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canNext}
                  onClick={() => setPageIdx((p) => Math.min(proseChunks.length - 1, p + 1))}
                >
                  <ChevronLeft size={16} /> Next Page (RTL)
                </button>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Page {safeIdx + 1} of {proseChunks.length}
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={!canPrev}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                >
                  Prev Page <ChevronRight size={16} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn"
                  disabled={!canPrev}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft size={16} /> Prev Page
                </button>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  Page {safeIdx + 1} of {proseChunks.length}
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!canNext}
                  onClick={() => setPageIdx((p) => Math.min(proseChunks.length - 1, p + 1))}
                >
                  Next Page <ChevronRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        className="novel-prose"
        style={{
          fontSize: `${fontSize}px`,
          padding: '22px',
          borderRadius: 'var(--radius-md)',
          background: 'var(--surface-elevated)',
          border: '1px solid var(--border)',
        }}
      >
        {content}
      </div>
    );
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div
        className="modal-panel modal-panel-wide"
        style={{ maxWidth: viewMode === 'landscape' ? 1100 : 880 }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            borderBottom: '1px solid var(--border)',
            paddingBottom: 14,
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <span className={`badge badge-${work.format}`}>{work.format.toUpperCase()}</span>
              <span className="chip" style={{ padding: '3px 10px', fontSize: '0.74rem' }}>
                {work.genre}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                by {work.author} ({work.authorCountry})
              </span>
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
              {work.title}
            </h2>
          </div>

          <button type="button" className="btn btn-ghost icon-btn" onClick={onClose} aria-label="Close reader">
            <X size={20} />
          </button>
        </div>

        {/* Series Stats + Interactive 5-Star Rating */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            padding: '12px 14px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--surface-elevated)',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 16, fontSize: '0.86rem', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
            <span>
              <strong style={{ color: 'var(--text)' }}>{formatNumber(work.views)}</strong> views
            </span>
            <span>
              <strong style={{ color: 'var(--text)' }}>{formatNumber(work.downloads)}</strong> downloads
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Star size={14} fill="var(--gold)" color="var(--gold)" />
              <strong style={{ color: 'var(--text)' }}>{avgRating.toFixed(2)}</strong> ({work.ratingCount})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {userRating ? 'Your rating:' : 'Rate series:'}
            </span>
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = (userRating ?? 0) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => onRateWork(work.id, star)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 2,
                    display: 'inline-flex',
                  }}
                  title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                >
                  <Star
                    size={18}
                    fill={filled ? 'var(--gold)' : 'transparent'}
                    color={filled ? 'var(--gold)' : 'var(--text-muted)'}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapter Bar + View Mode & Download Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: showViewPicker ? 10 : 18,
          }}
        >
          <div className="chip-row">
            {work.chapters.map((ch) => {
              const chKey = chapterKey(work.id, ch.id);
              const unlocked = isPlusSubscriber || Boolean(unlocks.viewedChapters[chKey]);
              const isActive = activeChapter?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`chip ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectChapter(ch)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  {!unlocked && <Lock size={12} />}
                  Ch. {ch.number}
                </button>
              );
            })}
          </div>

          {activeChapter && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {work.format !== 'manga' && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => setFontSize((s) => (s >= 24 ? 16 : s + 2))}
                  title="Cycle reading font size"
                >
                  <Type size={15} /> {fontSize}px
                </button>
              )}

              {/* View Mode Button right near Download */}
              <button
                type="button"
                className={`btn ${showViewPicker ? 'btn-primary' : ''}`}
                onClick={() => setShowViewPicker((v) => !v)}
                title="Change reading view mode"
              >
                <Eye size={15} /> View: {currentViewMeta.shortLabel}
              </button>

              {isDownloaded ? (
                <span className="badge badge-plus" style={{ padding: '8px 12px', fontSize: '0.82rem' }}>
                  <CheckCircle2 size={15} /> Saved Offline
                </span>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onRequestChapterAccess(work, activeChapter, 'download')}
                >
                  <Download size={15} />
                  {isPlusSubscriber ? 'Download (Plus)' : 'Download (1 Ad)'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Expandable 4-Mode View Switcher */}
        {showViewPicker && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
              marginBottom: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700 }}>
              Choose Reading View Mode
            </div>
            <div className="chip-row">
              {VIEW_MODE_OPTIONS.map((opt) => {
                const isSelected = viewMode === opt.value;
                const isCreatorPick = work.recommendedViewMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`chip ${isSelected ? 'active' : ''}`}
                    onClick={() => {
                      setViewMode(opt.value);
                      setShowViewPicker(false);
                    }}
                  >
                    {opt.label}
                    {isCreatorPick ? ' ★ Creator Pick' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Reading Surface */}
        {!activeChapter ? (
          <p style={{ color: 'var(--text-muted)' }}>No chapters published yet.</p>
        ) : !isViewUnlocked ? (
          <div
            style={{
              textAlign: 'center',
              padding: '48px 20px',
              borderRadius: 'var(--radius-md)',
              border: '1px dashed var(--border-strong)',
              background: 'var(--surface-elevated)',
            }}
          >
            <Lock size={32} color="var(--accent)" style={{ marginBottom: 10 }} />
            <h3 className="font-display" style={{ margin: '0 0 8px' }}>
              {activeChapter.title} is Locked
            </h3>
            <p style={{ color: 'var(--text-muted)', maxWidth: 440, margin: '0 auto 18px', fontSize: '0.92rem' }}>
              Play 1 quick ad to unlock this chapter view. Once unlocked, you can read freely with
              zero repeat ads until the next chapter.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onRequestChapterAccess(work, activeChapter, 'view')}
            >
              Watch 1 Ad &amp; Read Now
            </button>
          </div>
        ) : (
          <div>
            <h3 className="font-display" style={{ margin: '0 0 14px', textAlign: 'center' }}>
              {activeChapter.title}
            </h3>

            {activeChapter.pages && activeChapter.pages.length > 0
              ? renderMangaContent(activeChapter.pages)
              : renderProseContent(activeChapter.content ?? '')}

            {/* Next / Prev Chapter Footer */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 22,
                paddingTop: 16,
                borderTop: '1px solid var(--border)',
              }}
            >
              <button
                type="button"
                className="btn"
                disabled={activeIdx === 0}
                onClick={() => handleSelectChapter(work.chapters[activeIdx - 1])}
              >
                <ChevronLeft size={16} /> Previous Chapter
              </button>

              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Chapter {activeIdx + 1} of {work.chapters.length}
              </span>

              <button
                type="button"
                className="btn btn-primary"
                disabled={activeIdx >= work.chapters.length - 1}
                onClick={() => handleSelectChapter(work.chapters[activeIdx + 1])}
              >
                Next Chapter <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Comments Section: readable BEFORE viewing, posting unlocked AFTER viewing */}
        <div
          style={{
            marginTop: 24,
            paddingTop: 18,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare size={17} />
              <h3 className="font-display" style={{ margin: 0, fontSize: '1.1rem' }}>
                Reader Comments ({comments.length})
              </h3>
            </div>
            <span className="badge badge-idea" style={{ fontSize: '0.72rem' }}>
              {canPostComment ? 'Unlocked to Comment' : 'Preview Before Viewing'}
            </span>
          </div>

          {canPostComment ? (
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const trimmed = commentText.trim();
                if (!trimmed) return;
                onAddComment(work.id, trimmed);
                setCommentText('');
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <textarea
                className="textarea"
                rows={2}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`Post a comment as ${commentAuthorLabel}...`}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!commentText.trim()}
                >
                  <Send size={14} /> Post Comment
                </button>
              </div>
            </form>
          ) : (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border)',
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Lock size={14} style={{ flexShrink: 0 }} />
              <span>
                You can check all comments before viewing. Watch 1 ad to view a chapter first to
                post your own comment.
              </span>
            </div>
          )}

          {comments.length === 0 ? (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              No comments yet. Be the first reader to comment after viewing!
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {comments.map((cm) => (
                <div
                  key={cm.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--surface-elevated)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 4,
                      fontSize: '0.78rem',
                    }}
                  >
                    <strong>{cm.authorLabel}</strong>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {new Date(cm.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.88rem', lineHeight: 1.5 }}>{cm.text}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
