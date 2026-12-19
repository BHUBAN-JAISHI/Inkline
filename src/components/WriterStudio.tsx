import { ChangeEvent, FormEvent, useState } from 'react';
import {
  BarChart3,
  BookPlus,
  Download,
  Eye,
  FileText,
  FolderOpen,
  ImagePlus,
  PlusCircle,
  Receipt,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  Chapter,
  EditorTab,
  Genre,
  ModerationStatus,
  PageFingerprint,
  ReadingViewMode,
  Work,
  WorkFormat,
} from '../types';
import { GENRES } from '../data/genres';
import {
  formatNumber,
  getAverageRating,
  getViewModeLabel,
  VIEW_MODE_OPTIONS,
} from '../utils/storage';
import { isCloudinaryConfigured, uploadMediaWithFingerprint } from '../lib/cloudinary';
import { CreatorTermsModal } from './CreatorTermsModal';

const MODERATION_STATUS_LABELS: Record<ModerationStatus, string> = {
  pending_review: 'Pending Review',
  approved: 'Approved • Live',
  changes_requested: 'Changes Requested',
  rejected: 'Rejected',
};

function findLocalDuplicateWarning(
  works: Work[],
  fingerprints: PageFingerprint[],
  excludeWorkId?: string
): string | undefined {
  if (fingerprints.length === 0) return undefined;
  const shaSet = new Set(fingerprints.map((f) => f.sha256));
  const dhashSet = new Set(
    fingerprints.map((f) => f.dhash).filter((v): v is string => Boolean(v))
  );

  for (const w of works) {
    if (excludeWorkId && w.id === excludeWorkId) continue;
    const workFps = [
      ...(w.pageFingerprints ?? []),
      ...w.chapters.flatMap((c) => c.pageFingerprints ?? []),
    ];
    for (const fp of workFps) {
      if (shaSet.has(fp.sha256)) {
        return `Exact file match detected with "${w.title}"`;
      }
      if (fp.dhash && dhashSet.has(fp.dhash)) {
        return `Visual similarity detected with "${w.title}"`;
      }
    }
  }
  return undefined;
}

interface WriterStudioProps {
  activeSection: EditorTab;
  onChangeSection: (section: EditorTab) => void;
  creatorUid?: string;
  writerName: string;
  writerCountry: string;
  works: Work[];
  onUpdateProfile: (name: string, country: string) => void;
  onPublishWork: (work: Work) => void;
  onAddChapter: (workId: string, chapter: Chapter) => void;
  onDeleteWork: (workId: string) => void;
  onDeleteChapter: (workId: string, chapterId: string) => void;
  onOpenWork: (work: Work, chapter?: Chapter) => void;
}

export function WriterStudio({
  activeSection,
  onChangeSection,
  creatorUid,
  writerName,
  writerCountry,
  works,
  onUpdateProfile,
  onPublishWork,
  onAddChapter,
  onDeleteWork,
  onDeleteChapter,
  onOpenWork,
}: WriterStudioProps) {
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState<WorkFormat>('manga');
  const [genre, setGenre] = useState<Genre>('Action');
  const [recommendedViewMode, setRecommendedViewMode] = useState<ReadingViewMode>('rtl');
  const [synopsis, setSynopsis] = useState('');
  const [chapterTitle, setChapterTitle] = useState('Chapter 1: Pilot');
  const [chapterText, setChapterText] = useState('');
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverFingerprint, setCoverFingerprint] = useState<PageFingerprint | null>(null);
  const [mangaPages, setMangaPages] = useState<string[]>([]);
  const [mangaPageFingerprints, setMangaPageFingerprints] = useState<PageFingerprint[]>([]);
  const [ownershipProof, setOwnershipProof] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [agreedToPublishTerms, setAgreedToPublishTerms] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  // Add chapter modal/inline state
  const [targetWorkId, setTargetWorkId] = useState<string>('');
  const [nextChapterTitle, setNextChapterTitle] = useState('');
  const [nextChapterText, setNextChapterText] = useState('');
  const [nextMangaPages, setNextMangaPages] = useState<string[]>([]);
  const [nextMangaPageFingerprints, setNextMangaPageFingerprints] = useState<PageFingerprint[]>([]);
  const [agreedToChapterTerms, setAgreedToChapterTerms] = useState(false);
  const [confirmDeleteWorkId, setConfirmDeleteWorkId] = useState<string | null>(null);
  const [termsModalTarget, setTermsModalTarget] = useState<
    'publish' | 'publish-confirm' | 'chapter' | 'chapter-confirm' | null
  >(null);

  const myWorks = works.filter((w) => w.isUserCreated);

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingMedia(true);
    try {
      const result = await uploadMediaWithFingerprint(file, 'covers', creatorUid ?? 'creator');
      setCoverPreview(result.url);
      setCoverFingerprint(result.fingerprint);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMangaPagesUpload = async (e: ChangeEvent<HTMLInputElement>, isNextChapter = false) => {
    const files = e.target.files;
    if (!files?.length) return;
    setUploadError(null);
    setUploadingMedia(true);
    try {
      const results = await Promise.all(
        Array.from(files).map((file) =>
          uploadMediaWithFingerprint(file, 'chapters', creatorUid ?? 'creator')
        )
      );
      const urls = results.map((r) => r.url);
      const fingerprints = results.map((r) => r.fingerprint);
      if (isNextChapter) {
        setNextMangaPages(urls);
        setNextMangaPageFingerprints(fingerprints);
      } else {
        setMangaPages(urls);
        setMangaPageFingerprints(fingerprints);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Page upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const commitPublishWork = () => {
    if (!title.trim() || !synopsis.trim()) return;
    if (format === 'manga' && mangaPages.length === 0) {
      setUploadError('Please upload at least 1 manga page image before publishing.');
      return;
    }
    if (format !== 'manga' && !chapterText.trim()) {
      setUploadError('Please write your chapter or story content before publishing.');
      return;
    }

    const allFingerprints = [
      ...(coverFingerprint ? [coverFingerprint] : []),
      ...mangaPageFingerprints,
    ];
    const duplicateWarning = findLocalDuplicateWarning(works, allFingerprints);

    const firstChapter: Chapter = {
      id: `ch-${Date.now()}`,
      number: 1,
      title: chapterTitle.trim() || 'Chapter 1',
      createdAt: new Date().toISOString(),
      moderationStatus: 'pending_review',
      pageFingerprints: mangaPageFingerprints,
      ...(format === 'manga'
        ? { pages: mangaPages }
        : { content: chapterText.trim() }),
    };

    const newWork: Work = {
      id: `work-${Date.now()}`,
      title: title.trim(),
      author: writerName.trim() || 'Anonymous Creator',
      authorCountry: writerCountry.trim() || 'Global',
      format,
      genre,
      synopsis: synopsis.trim(),
      coverUrl: coverPreview ?? '',
      views: 0,
      downloads: 0,
      ratingSum: 0,
      ratingCount: 0,
      createdAt: new Date().toISOString(),
      recommendedViewMode,
      moderationStatus: 'pending_review',
      ownershipProof: ownershipProof.trim() || undefined,
      duplicateWarning,
      pageFingerprints: coverFingerprint ? [coverFingerprint] : [],
      chapters: [firstChapter],
      isUserCreated: true,
    };

    onPublishWork(newWork);
    setTitle('');
    setSynopsis('');
    setChapterTitle('Chapter 1: Pilot');
    setChapterText('');
    setCoverPreview(null);
    setCoverFingerprint(null);
    setMangaPages([]);
    setMangaPageFingerprints([]);
    setOwnershipProof('');
    setUploadError(null);
    setAgreedToPublishTerms(false);
    setPublishNotice(
      `Submitted "${newWork.title}" for team review! Our 2–5 member verification team will check copyright, ownership, and NSFW rules before publishing it to Explore.`
    );
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!title.trim() || !synopsis.trim()) return;
    if (format === 'manga' && mangaPages.length === 0) {
      setUploadError('Please upload at least 1 manga page image before publishing.');
      return;
    }
    if (format !== 'manga' && !chapterText.trim()) {
      setUploadError('Please write your chapter or story content before publishing.');
      return;
    }
    if (!agreedToPublishTerms) {
      setTermsModalTarget('publish-confirm');
      return;
    }
    commitPublishWork();
  };

  const commitAppendChapter = () => {
    const target = works.find((w) => w.id === targetWorkId);
    if (!target || !nextChapterTitle.trim()) return;
    if (target.format === 'manga' && nextMangaPages.length === 0) {
      setUploadError('Please upload at least 1 manga page image for this chapter.');
      return;
    }
    if (target.format !== 'manga' && !nextChapterText.trim()) {
      setUploadError('Please write chapter content before publishing.');
      return;
    }

    const nextNum = target.chapters.length + 1;
    const chapter: Chapter = {
      id: `ch-${Date.now()}`,
      number: nextNum,
      title: nextChapterTitle.trim(),
      createdAt: new Date().toISOString(),
      moderationStatus: 'pending_review',
      pageFingerprints: nextMangaPageFingerprints,
      ...(target.format === 'manga'
        ? { pages: nextMangaPages }
        : { content: nextChapterText.trim() }),
    };

    onAddChapter(target.id, chapter);
    setTargetWorkId('');
    setNextChapterTitle('');
    setNextChapterText('');
    setNextMangaPages([]);
    setNextMangaPageFingerprints([]);
    setUploadError(null);
    setAgreedToChapterTerms(false);
  };

  const handleAppendChapter = (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const target = works.find((w) => w.id === targetWorkId);
    if (!target || !nextChapterTitle.trim()) return;
    if (target.format === 'manga' && nextMangaPages.length === 0) {
      setUploadError('Please upload at least 1 manga page image for this chapter.');
      return;
    }
    if (target.format !== 'manga' && !nextChapterText.trim()) {
      setUploadError('Please write chapter content before publishing.');
      return;
    }
    if (!agreedToChapterTerms) {
      setTermsModalTarget('chapter-confirm');
      return;
    }
    commitAppendChapter();
  };

  const totalMyViews = myWorks.reduce((acc, w) => acc + w.views, 0);
  const totalMyDownloads = myWorks.reduce((acc, w) => acc + w.downloads, 0);
  const totalMyAdUnlocks = totalMyViews + totalMyDownloads;
  const ratedWorks = myWorks.filter((w) => w.ratingCount > 0);
  const avgMyRating =
    ratedWorks.length > 0
      ? ratedWorks.reduce((acc, w) => acc + getAverageRating(w), 0) / ratedWorks.length
      : 0;

  const statCards = [
    { label: 'Total Views', value: formatNumber(totalMyViews), icon: Eye },
    { label: 'Downloads', value: formatNumber(totalMyDownloads), icon: Download },
    { label: 'Ad Unlocks', value: formatNumber(totalMyAdUnlocks), icon: Sparkles },
    {
      label: 'Published / Avg Rating',
      value: `${myWorks.length} • ${avgMyRating.toFixed(1)}★`,
      icon: Trophy,
    },
  ];

  const renderStatGrid = () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
      {statCards.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            style={{ padding: 14, borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)' }}
          >
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Icon size={13} /> {stat.label}
            </div>
            <div className="font-display" style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
              {stat.value}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Section 1: Publish */}
      {activeSection === 'publish' && (
        <form className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={handlePublish}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookPlus size={20} color="var(--text)" />
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
              Publish New Manga, Novel, or Idea
            </h3>
          </div>

          {publishNotice && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text)',
                fontSize: '0.86rem',
                fontWeight: 600,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <span>{publishNotice}</span>
              <button
                type="button"
                className="btn"
                style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                onClick={() => onChangeSection('creations')}
              >
                View in Our Creations →
              </button>
            </div>
          )}

          {uploadError && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-elevated)',
                border: '1px solid var(--text)',
                color: 'var(--text)',
                fontSize: '0.84rem',
              }}
            >
              {uploadError}
            </div>
          )}

          {uploadingMedia && (
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {isCloudinaryConfigured
                ? 'Uploading media to Cloudinary...'
                : 'Processing image files...'}
            </div>
          )}

          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                Writer Name *
              </label>
              <input
                className="input"
                required
                value={writerName}
                onChange={(e) => onUpdateProfile(e.target.value, writerCountry)}
                placeholder="e.g., Kenji Sato"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                Country
              </label>
              <input
                className="input"
                value={writerCountry}
                onChange={(e) => onUpdateProfile(writerName, e.target.value)}
                placeholder="e.g., India, Japan"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                Format
              </label>
              <select
                className="select"
                value={format}
                onChange={(e) => setFormat(e.target.value as WorkFormat)}
              >
                <option value="manga">Manga (Images / Panels)</option>
                <option value="novel">Novel (Prose Chapters)</option>
                <option value="idea">Story Idea / Pitch</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                Genre
              </label>
              <select
                className="select"
                value={genre}
                onChange={(e) => setGenre(e.target.value as Genre)}
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
              Best View Mode for This Creation *
            </label>
            <div className="view-mode-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {VIEW_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`btn ${recommendedViewMode === opt.value ? 'btn-primary' : ''}`}
                  style={{ padding: '8px 10px', fontSize: '0.82rem' }}
                  onClick={() => setRecommendedViewMode(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 5 }}>
              Readers open in your recommended view by default and can switch anytime.
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
              Title *
            </label>
            <input
              className="input"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Neon Ronin of Old Delhi"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
              Synopsis / Hook *
            </label>
            <textarea
              className="textarea"
              rows={3}
              required
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Describe your world, conflict, or pitch..."
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
              Cover Image (optional — clean title card shown if skipped)
            </label>
            <label className="btn" style={{ width: '100%', justifyContent: 'flex-start' }}>
              <ImagePlus size={16} />
              {coverPreview ? 'Cover uploaded ✓ (click to replace)' : 'Upload Cover Image'}
              <input type="file" accept="image/*" hidden onChange={handleCoverUpload} />
            </label>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
              First Chapter / Pitch Title
            </label>
            <input
              className="input"
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="Chapter 1: Awakening"
            />
          </div>

          {format === 'manga' ? (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                Upload Manga Pages *
              </label>
              <label className="btn" style={{ width: '100%', justifyContent: 'flex-start' }}>
                <ImagePlus size={16} />
                {mangaPages.length > 0
                  ? `${mangaPages.length} page(s) uploaded ✓`
                  : 'Select Manga Page Images'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => handleMangaPagesUpload(e, false)}
                />
              </label>
            </div>
          ) : (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
                {format === 'idea' ? 'Story Pitch / Outline *' : 'Chapter 1 Content *'}
              </label>
              <textarea
                className="textarea"
                rows={5}
                required
                value={chapterText}
                onChange={(e) => setChapterText(e.target.value)}
                placeholder={
                  format === 'idea'
                    ? 'Share your worldbuilding, character arcs, or artist collab request...'
                    : 'Write your opening chapter here...'
                }
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 5 }}>
              Creator Proof / Social or WIP Link (optional — speeds up verification)
            </label>
            <input
              className="input"
              value={ownershipProof}
              onChange={(e) => setOwnershipProof(e.target.value)}
              placeholder="e.g., https://instagram.com/yourhandle or portfolio / WIP link"
            />
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-elevated)',
              border: '1px solid var(--border-strong)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              fontSize: '0.84rem',
            }}
          >
            <input
              id="publish-terms-check"
              type="checkbox"
              checked={agreedToPublishTerms}
              onChange={(e) => setAgreedToPublishTerms(e.target.checked)}
              style={{
                marginTop: 2,
                width: 20,
                height: 20,
                flexShrink: 0,
                accentColor: '#0A0A0A',
                cursor: 'pointer',
              }}
            />
            <label htmlFor="publish-terms-check" style={{ cursor: 'pointer', lineHeight: 1.45 }}>
              I confirm this is my own original non-NSFW work, accept 100% legal responsibility for
              any copyright claims (team approval is screening only), and agree to the{' '}
              <button
                type="button"
                onClick={(ev) => {
                  ev.preventDefault();
                  setTermsModalTarget('publish');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  textDecoration: 'underline',
                  fontWeight: 700,
                }}
              >
                Inkline Creator Publishing Terms &amp; Conditions
              </button>{' '}
              <span style={{ color: 'var(--text-muted)' }}>(must be ticked before every upload)</span>.
            </label>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ marginTop: 4 }}
            disabled={uploadingMedia}
          >
            <Sparkles size={16} /> {uploadingMedia ? 'Optimizing & Uploading...' : 'Submit for Team Review'}
          </button>
        </form>
      )}

      {/* Section 2: Stats */}
      {activeSection === 'stats' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BarChart3 size={20} color="var(--text)" />
                <h3 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
                  Views &amp; Payout Stats
                </h3>
              </div>
              <span className="badge badge-idea">
                <Receipt size={13} /> Private Month-End Invoice
              </span>
            </div>

            {renderStatGrid()}

            <p style={{ margin: '14px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Top 3 Popular and Top 3 Rated creators receive 100% of monthly ad earnings privately via
              official invoice. Exact payout figures are issued on your private invoice rather than
              estimated on-screen.
            </p>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>
              Performance by Creation
            </h3>

            {myWorks.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                  No published creations yet. Publish a work to start tracking reader views and ad
                  unlocks.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onChangeSection('publish')}
                >
                  <BookPlus size={15} /> Go to Publish
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myWorks.map((work) => (
                  <div
                    key={work.id}
                    style={{
                      padding: 14,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                        <span className={`badge badge-${work.format}`}>{work.format.toUpperCase()}</span>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{work.genre}</span>
                      </div>
                      <div className="font-display" style={{ fontWeight: 700 }}>{work.title}</div>
                    </div>

                    <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center', fontSize: '0.86rem' }}>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Views: </span>
                        <strong>{formatNumber(work.views)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Downloads: </span>
                        <strong>{formatNumber(work.downloads)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Ad Unlocks: </span>
                        <strong>{formatNumber(work.views + work.downloads)}</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Rating: </span>
                        <strong>{getAverageRating(work).toFixed(1)}★</strong>
                      </div>
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Payout: </span>
                        <strong>Private Invoice</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 3: Our Creations */}
      {activeSection === 'creations' && (
        <div className="card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FolderOpen size={20} color="var(--text)" />
              <h3 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
                Our Creations ({myWorks.length})
              </h3>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onChangeSection('publish')}
            >
              <BookPlus size={15} /> New Creation
            </button>
          </div>

          {myWorks.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                You haven’t published a creation yet. Everything you publish is stored here so you
                can preview, add chapters, or delete anytime.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onChangeSection('publish')}
              >
                <BookPlus size={15} /> Publish First Creation
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {myWorks.map((work) => (
                  <div
                    key={work.id}
                    style={{
                      padding: 14,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-elevated)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                      <div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                          <span className={`badge badge-${work.format}`}>{work.format.toUpperCase()}</span>
                          <span className="badge badge-idea">
                            {MODERATION_STATUS_LABELS[work.moderationStatus ?? 'approved']}
                          </span>
                          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{work.genre}</span>
                        </div>
                        <div className="font-display" style={{ fontWeight: 700 }}>{work.title}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {work.chapters.length} chapter(s) • {work.views} views •{' '}
                          <Star size={12} fill="var(--gold)" color="var(--gold)" />{' '}
                          {getAverageRating(work).toFixed(1)}
                          {work.recommendedViewMode &&
                            ` • View: ${getViewModeLabel(work.recommendedViewMode)}`}
                        </div>
                        {work.rejectionReason && (
                          <div style={{ fontSize: '0.8rem', color: 'var(--text)', marginTop: 4 }}>
                            <strong>Reviewer Note:</strong> {work.rejectionReason}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button type="button" className="btn" onClick={() => onOpenWork(work)}>
                          Preview
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => {
                            setTargetWorkId(work.id);
                            setNextChapterTitle(`Chapter ${work.chapters.length + 1}: `);
                            setAgreedToChapterTerms(false);
                          }}
                        >
                          <PlusCircle size={14} /> Add Ch.
                        </button>
                        <button
                          type="button"
                          className="btn"
                          title="Delete uploaded work"
                          onClick={() =>
                            setConfirmDeleteWorkId((prev) => (prev === work.id ? null : work.id))
                          }
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>

                    {confirmDeleteWorkId === work.id && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: '10px 12px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'var(--surface)',
                          border: '1px solid var(--border-strong)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                          flexWrap: 'wrap',
                          fontSize: '0.84rem',
                        }}
                      >
                        <span>
                          Delete <strong>{work.title}</strong> permanently?
                        </span>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => {
                              onDeleteWork(work.id);
                              setConfirmDeleteWorkId(null);
                              if (targetWorkId === work.id) setTargetWorkId('');
                            }}
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            className="btn"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => setConfirmDeleteWorkId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {work.chapters.length > 1 && (
                      <div
                        style={{
                          marginTop: 10,
                          paddingTop: 10,
                          borderTop: '1px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                          Chapters
                        </div>
                        {work.chapters.map((ch) => (
                          <div
                            key={ch.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                              fontSize: '0.82rem',
                            }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {ch.title}
                            </span>
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ padding: '3px 8px', fontSize: '0.76rem' }}
                              onClick={() => onDeleteChapter(work.id, ch.id)}
                              title={`Delete ${ch.title}`}
                            >
                              <Trash2 size={12} /> Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {targetWorkId === work.id && (
                      <form
                        onSubmit={handleAppendChapter}
                        style={{
                          marginTop: 12,
                          paddingTop: 12,
                          borderTop: '1px solid var(--border)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <input
                          className="input"
                          required
                          value={nextChapterTitle}
                          onChange={(e) => setNextChapterTitle(e.target.value)}
                          placeholder="New chapter title"
                        />
                        {work.format === 'manga' ? (
                          <label className="btn">
                            <ImagePlus size={15} />
                            {nextMangaPages.length > 0
                              ? `${nextMangaPages.length} page(s) chosen`
                              : 'Upload Manga Pages'}
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              hidden
                              onChange={(e) => handleMangaPagesUpload(e, true)}
                            />
                          </label>
                        ) : (
                          <textarea
                            className="textarea"
                            rows={3}
                            value={nextChapterText}
                            onChange={(e) => setNextChapterText(e.target.value)}
                            placeholder="Write chapter text..."
                          />
                        )}
                        <div
                          style={{
                            padding: '9px 11px',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--surface)',
                            border: '1px solid var(--border-strong)',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            fontSize: '0.8rem',
                          }}
                        >
                          <input
                            id={`chapter-terms-${work.id}`}
                            type="checkbox"
                            checked={agreedToChapterTerms}
                            onChange={(e) => setAgreedToChapterTerms(e.target.checked)}
                            style={{
                              marginTop: 2,
                              width: 18,
                              height: 18,
                              flexShrink: 0,
                              accentColor: '#0A0A0A',
                              cursor: 'pointer',
                            }}
                          />
                          <label htmlFor={`chapter-terms-${work.id}`} style={{ cursor: 'pointer', lineHeight: 1.4 }}>
                            I agree to the{' '}
                            <button
                              type="button"
                              onClick={(ev) => {
                                ev.preventDefault();
                                setTermsModalTarget('chapter');
                              }}
                              style={{
                                background: 'none',
                                border: 'none',
                                padding: 0,
                                textDecoration: 'underline',
                                fontWeight: 700,
                              }}
                            >
                              Creator Publishing Terms &amp; Conditions
                            </button>{' '}
                            for this upload.
                          </label>
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="submit" className="btn btn-emerald">
                            Publish Chapter
                          </button>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => {
                              setTargetWorkId('');
                              setAgreedToChapterTerms(false);
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}
              </div>
          )}
        </div>
      )}

      <div
        className="card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          fontSize: '0.84rem',
        }}
      >
        <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <FileText size={15} /> Every upload requires agreeing to the Inkline Creator Publishing Terms &amp; Conditions.
        </span>
        <button
          type="button"
          className="btn"
          style={{ padding: '6px 12px', fontSize: '0.82rem' }}
          onClick={() => setTermsModalTarget('publish')}
        >
          Read Terms &amp; Conditions
        </button>
      </div>

      {termsModalTarget && (
        <CreatorTermsModal
          confirmLabel={
            termsModalTarget === 'publish-confirm'
              ? 'Agree & Publish Creation'
              : termsModalTarget === 'chapter-confirm'
              ? 'Agree & Publish Chapter'
              : 'I Agree to Terms & Conditions'
          }
          onAccept={() => {
            if (termsModalTarget === 'publish-confirm') {
              commitPublishWork();
            } else if (termsModalTarget === 'chapter-confirm') {
              commitAppendChapter();
            } else if (termsModalTarget === 'publish') {
              setAgreedToPublishTerms(true);
            } else {
              setAgreedToChapterTerms(true);
            }
          }}
          onClose={() => setTermsModalTarget(null)}
        />
      )}
    </div>
  );
}
