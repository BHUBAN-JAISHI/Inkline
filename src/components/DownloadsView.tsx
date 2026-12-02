import { BookOpen, CheckCircle2, Download } from 'lucide-react';
import { AdUnlockRecord, Chapter, Work } from '../types';
import { chapterKey } from '../utils/storage';

interface DownloadsViewProps {
  works: Work[];
  unlocks: AdUnlockRecord;
  onOpenWork: (work: Work, chapter?: Chapter) => void;
}

export function DownloadsView({ works, unlocks, onOpenWork }: DownloadsViewProps) {
  const downloadedItems: Array<{ work: Work; chapter: Chapter }> = [];

  for (const work of works) {
    for (const chapter of work.chapters) {
      if (unlocks.downloadedChapters[chapterKey(work.id, chapter.id)]) {
        downloadedItems.push({ work, chapter });
      }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Download size={20} color="var(--emerald)" />
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.45rem' }}>
            Offline Downloads ({downloadedItems.length})
          </h2>
        </div>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Chapters saved offline after watching 1 ad (or instantly with ₹29/month Inkline Plus) can
          be opened anytime without extra ads.
        </p>
      </div>

      {downloadedItems.length === 0 ? (
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
          <Download size={32} style={{ marginBottom: 10, opacity: 0.6 }} />
          <div className="font-display" style={{ fontSize: '1.1rem', color: 'var(--text)', marginBottom: 6 }}>
            No downloaded chapters yet
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem' }}>
            Open any manga, novel, or idea from Explore and click <strong>Download (1 Ad)</strong>.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {downloadedItems.map(({ work, chapter }) => (
            <div key={chapterKey(work.id, chapter.id)} className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                {work.coverUrl ? (
                  <img
                    src={work.coverUrl}
                    alt={work.title}
                    style={{ width: 54, height: 72, borderRadius: 8, objectFit: 'cover' }}
                  />
                ) : (
                  <div
                    className="font-display"
                    style={{
                      width: 54,
                      height: 72,
                      borderRadius: 8,
                      background: 'var(--btn-black)',
                      color: 'var(--btn-black-text)',
                      display: 'grid',
                      placeItems: 'center',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      flexShrink: 0,
                    }}
                  >
                    {work.format.toUpperCase()}
                  </div>
                )}
                <div style={{ minWidth: 0 }}>
                  <span className={`badge badge-${work.format}`} style={{ marginBottom: 4 }}>
                    {work.format.toUpperCase()}
                  </span>
                  <div
                    className="font-display"
                    style={{
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {work.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{chapter.title}</div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--emerald)' }}>
                  <CheckCircle2 size={14} /> Ready Offline
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenWork(work, chapter)}
                >
                  <BookOpen size={15} /> Read
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
