import { ChangeEvent, FormEvent, useState } from 'react';
import {
  BookPlus,
  Feather,
  FileText,
  ImagePlus,
  PlusCircle,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { Chapter, Genre, ReadingViewMode, Work, WorkFormat } from '../types';
import { GENRES } from '../data/seedWorks';
import { createCoverDataUrl, createMangaPanelPage } from '../utils/artwork';
import { formatNumber, getAverageRating, getViewModeLabel, VIEW_MODE_OPTIONS } from '../utils/storage';
import { isCloudinaryConfigured, uploadMediaToCloudinary } from '../lib/cloudinary';
import { CreatorTermsModal } from './CreatorTermsModal';

interface WriterStudioProps {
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
  const [mangaPages, setMangaPages] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [agreedToPublishTerms, setAgreedToPublishTerms] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  // Add chapter modal/inline state
  const [targetWorkId, setTargetWorkId] = useState<string>('');
  const [nextChapterTitle, setNextChapterTitle] = useState('');
  const [nextChapterText, setNextChapterText] = useState('');
  const [nextMangaPages, setNextMangaPages] = useState<string[]>([]);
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
      const url = await uploadMediaToCloudinary(file, 'covers', creatorUid ?? 'creator');
      setCoverPreview(url);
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
      const urls = await Promise.all(
        Array.from(files).map((file) =>
          uploadMediaToCloudinary(file, 'chapters', creatorUid ?? 'creator')
        )
      );
      if (isNextChapter) {
        setNextMangaPages(urls);
      } else {
        setMangaPages(urls);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Page upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const commitPublishWork = () => {
    if (!title.trim() || !synopsis.trim()) return;

    const accentMap: Record<WorkFormat, string> = {
      manga: '#E5E5E5',
      novel: '#D4D4D4',
      idea: '#FFFFFF',
    };

    const generatedCover =
      coverPreview ??
      createCoverDataUrl({
        title: title.trim(),
        subtitle: `${genre} ${format}`,
        accent: accentMap[format],
        bgStart: '#262626',
        bgEnd: '#0A0A0A',
        motif: format === 'manga' ? 'katana' : format === 'novel' ? 'orbit' : 'quill',
      });

    const firstChapter: Chapter = {
      id: `ch-${Date.now()}`,
      number: 1,
      title: chapterTitle.trim() || 'Chapter 1',
      createdAt: new Date().toISOString(),
      ...(format === 'manga'
        ? {
            pages:
              mangaPages.length > 0
                ? mangaPages
                : [
                    createMangaPanelPage({
                      chapterTitle: chapterTitle.trim() || 'Chapter 1',
                      pageNumber: 1,
                      sceneHeading: `${genre.toUpperCase()} • ${title.trim().toUpperCase()}`,
                      dialogueTop: 'Every legend starts with a single ink stroke.',
                      dialogueBottom: synopsis.trim().slice(0, 72),
                      sfx: 'INK!',
                      accent: '#E5E5E5',
                    }),
                  ],
          }
        : {
            content:
              chapterText.trim() ||
              `${synopsis.trim()}\n\n[Published on Inkline Writer Studio — ready for readers worldwide.]`,
          }),
    };

    const newWork: Work = {
      id: `work-${Date.now()}`,
      title: title.trim(),
      author: writerName.trim() || 'Anonymous Creator',
      authorCountry: writerCountry.trim() || 'Global',
      format,
      genre,
      synopsis: synopsis.trim(),
      coverUrl: generatedCover,
      views: 1,
      downloads: 0,
      ratingSum: 5,
      ratingCount: 1,
      createdAt: new Date().toISOString(),
      recommendedViewMode,
      chapters: [firstChapter],
      isUserCreated: true,
    };

    onPublishWork(newWork);
    setTitle('');
    setSynopsis('');
    setChapterTitle('Chapter 1: Pilot');
    setChapterText('');
    setCoverPreview(null);
    setMangaPages([]);
    setAgreedToPublishTerms(false);
    setPublishNotice(`Published "${newWork.title}"! Readers can now discover, rate, and download it.`);
  };

  const handlePublish = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !synopsis.trim()) return;
    if (!agreedToPublishTerms) {
      setTermsModalTarget('publish-confirm');
      return;
    }
    commitPublishWork();
  };

  const commitAppendChapter = () => {
    const target = works.find((w) => w.id === targetWorkId);
    if (!target || !nextChapterTitle.trim()) return;

    const nextNum = target.chapters.length + 1;
    const chapter: Chapter = {
      id: `ch-${Date.now()}`,
      number: nextNum,
      title: nextChapterTitle.trim(),
      createdAt: new Date().toISOString(),
      ...(target.format === 'manga'
        ? {
            pages:
              nextMangaPages.length > 0
                ? nextMangaPages
                : [
                    createMangaPanelPage({
                      chapterTitle: nextChapterTitle.trim(),
                      pageNumber: 1,
                      sceneHeading: `${target.title.toUpperCase()} • CH.${nextNum}`,
                      dialogueTop: 'The story deepens...',
                      dialogueBottom: nextChapterTitle.trim(),
                      sfx: 'SLASH!',
                      accent: '#E5E5E5',
                    }),
                  ],
          }
        : {
            content: nextChapterText.trim() || `${nextChapterTitle.trim()} — New chapter published.`,
          }),
    };

    onAddChapter(target.id, chapter);
    setTargetWorkId('');
    setNextChapterTitle('');
    setNextChapterText('');
    setNextMangaPages([]);
    setAgreedToChapterTerms(false);
  };

  const handleAppendChapter = (e: FormEvent) => {
    e.preventDefault();
    const target = works.find((w) => w.id === targetWorkId);
    if (!target || !nextChapterTitle.trim()) return;
    if (!agreedToChapterTerms) {
      setTermsModalTarget('chapter-confirm');
      return;
    }
    commitAppendChapter();
  };

  const totalMyViews = myWorks.reduce((acc, w) => acc + w.views, 0);
  const totalMyDownloads = myWorks.reduce((acc, w) => acc + w.downloads, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Writer Header + Profile */}
      <div
        className="card"
        style={{
          padding: 22,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 18,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span className="badge badge-idea" style={{ marginBottom: 8 }}>
            <Feather size={13} /> WRITER STUDIO
          </span>
          <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: '1.6rem' }}>
            Publish Worldwide &amp; Earn Monthly Ad Prizes
          </h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Upload a Manga, Novel, or Story Idea. Top 3 Popular &amp; Top 3 Rated works split 100%
            of Inkline’s monthly ad revenue.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              Pen Name
            </label>
            <input
              className="input"
              style={{ width: 165 }}
              value={writerName}
              onChange={(e) => onUpdateProfile(e.target.value, writerCountry)}
              placeholder="Your pen name"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              Country
            </label>
            <input
              className="input"
              style={{ width: 135 }}
              value={writerCountry}
              onChange={(e) => onUpdateProfile(writerName, e.target.value)}
              placeholder="Country"
            />
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 22,
          alignItems: 'start',
        }}
      >
        {/* Publish Form */}
        <form className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={handlePublish}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookPlus size={20} color="var(--text)" />
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.2rem' }}>
              Upload New Manga, Novel, or Idea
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
              }}
            >
              {publishNotice}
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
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
              Cover Image (optional — auto-generated if skipped)
            </label>
            <label className="btn" style={{ width: '100%', justifyContent: 'flex-start' }}>
              <ImagePlus size={16} />
              {coverPreview ? 'Cover selected ✓ (click to replace)' : 'Choose Cover Image'}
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
                Upload Manga Pages (optional — sample panel generated if empty)
              </label>
              <label className="btn" style={{ width: '100%', justifyContent: 'flex-start' }}>
                <ImagePlus size={16} />
                {mangaPages.length > 0
                  ? `${mangaPages.length} page(s) ready ✓`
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
                {format === 'idea' ? 'Story Pitch / Outline' : 'Chapter 1 Content'}
              </label>
              <textarea
                className="textarea"
                rows={5}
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
              I confirm this is original work and agree to the{' '}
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
            <Sparkles size={16} /> {uploadingMedia ? 'Uploading...' : 'Publish to Inkline'}
          </button>
        </form>

        {/* My Published Works & Analytics */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Trophy size={18} color="var(--gold)" />
              <h3 className="font-display" style={{ margin: 0, fontSize: '1.15rem' }}>
                Your Creator Stats
              </h3>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Published</div>
                <div className="font-display" style={{ fontSize: '1.4rem', fontWeight: 700 }}>
                  {myWorks.length}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Total Views</div>
                <div className="font-display" style={{ fontSize: '1.4rem', fontWeight: 700 }}>
                  {formatNumber(totalMyViews)}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 'var(--radius-sm)', background: 'var(--surface-elevated)' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Downloads</div>
                <div className="font-display" style={{ fontSize: '1.4rem', fontWeight: 700 }}>
                  {formatNumber(totalMyDownloads)}
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 20 }}>
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
              Your Series ({myWorks.length})
            </h3>

            {myWorks.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>
                You haven’t published a series yet. Use the form on the left to launch your first
                Manga, Novel, or Story Idea!
              </p>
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
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                          <span className={`badge badge-${work.format}`}>{work.format.toUpperCase()}</span>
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
        </div>
      </div>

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
