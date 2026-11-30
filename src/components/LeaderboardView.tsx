import { Award, Flame, Star, Trophy } from 'lucide-react';
import { Work } from '../types';
import { formatInr, formatNumber, getAverageRating, getWeightedRating } from '../utils/storage';

interface LeaderboardViewProps {
  works: Work[];
  adPoolInr: number;
  adsWatchedCount: number;
  onOpenWork: (work: Work) => void;
}

const RANK_SHARES = [0.5, 0.3, 0.2]; // Top 3 split 50% / 30% / 20% of each half-pool

export function LeaderboardView({
  works,
  adPoolInr,
  adsWatchedCount,
  onOpenWork,
}: LeaderboardViewProps) {
  const halfPool = adPoolInr * 0.5;

  const topPopular = [...works].sort((a, b) => b.views - a.views).slice(0, 3);
  const topRated = [...works]
    .sort((a, b) => getWeightedRating(b) - getWeightedRating(a))
    .slice(0, 3);

  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(0, lastDay - now.getDate());

  const renderPodium = (
    title: string,
    subtitle: string,
    icon: 'popular' | 'rated',
    entries: Work[]
  ) => (
    <div className="card" style={{ padding: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {icon === 'popular' ? (
              <Flame size={20} color="var(--accent)" />
            ) : (
              <Star size={20} fill="var(--gold)" color="var(--gold)" />
            )}
            <h3 className="font-display" style={{ margin: 0, fontSize: '1.25rem' }}>
              {title}
            </h3>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        </div>
        <span className="badge" style={{ background: 'var(--gold-soft)', color: 'var(--gold)' }}>
          Pool: {formatInr(halfPool)}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {entries.map((work, index) => {
          const prize = halfPool * RANK_SHARES[index];
          const avg = getAverageRating(work);
          return (
            <button
              key={work.id}
              type="button"
              onClick={() => onOpenWork(work)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: 12,
                borderRadius: 'var(--radius-sm)',
                border: index === 0 ? '1px solid var(--gold)' : '1px solid var(--border)',
                background: index === 0 ? 'var(--gold-soft)' : 'var(--surface-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <div
                  className="font-display"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    flexShrink: 0,
                    background: index === 0 ? 'var(--btn-black)' : 'var(--surface)',
                    color: index === 0 ? 'var(--btn-black-text)' : 'var(--text)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  #{index + 1}
                </div>
                <div style={{ minWidth: 0 }}>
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
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {work.author} •{' '}
                    {icon === 'popular'
                      ? `${formatNumber(work.views)} views`
                      : `${avg.toFixed(2)}★ (${work.ratingCount} votes)`}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div className="font-display" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                  {formatInr(prize)}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {Math.round(RANK_SHARES[index] * 100)}% share
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Live Pool Banner */}
        <div
          className="card"
          style={{
            padding: 24,
            background: 'var(--surface)',
            borderColor: 'var(--border-strong)',
          }}
        >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 18,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <span className="badge" style={{ background: 'var(--gold-soft)', color: 'var(--gold)', marginBottom: 8 }}>
              <Trophy size={13} /> 100% AD EARNINGS CREATOR POOL
            </span>
            <h2 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
              {formatInr(adPoolInr)} This Month
            </h2>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem', maxWidth: 620 }}>
              Every time a reader watches an ad for a chapter view or download, 100% of that ad
              revenue enters this pool—split 50/50 between the Top 3 Most Popular and Top 3 Top
              Rated works at month-end.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--surface)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Ads Watched</div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                {adsWatchedCount.toLocaleString()}
              </div>
            </div>
            <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-sm)', background: 'var(--surface)' }}>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Month-End Payout</div>
              <div className="font-display" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--gold)' }}>
                {daysLeft === 0 ? 'Today!' : `${daysLeft}d left`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
          gap: 20,
        }}
      >
        {renderPodium(
          'Top 3 Most Popular',
          '50% of total ad pool • Ranked by verified chapter views',
          'popular',
          topPopular
        )}
        {renderPodium(
          'Top 3 Top Rated',
          '50% of total ad pool • Bayesian rating weighted by vote count',
          'rated',
          topRated
        )}
      </div>

      <div
        className="card"
        style={{
          padding: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: 'var(--text-muted)',
          fontSize: '0.86rem',
        }}
      >
        <Award size={18} color="var(--emerald)" style={{ flexShrink: 0 }} />
        <span>
          <strong>Try it live:</strong> Unlock any chapter view or download in Explore and watch
          the Month-End Creator Pool above increase immediately.
        </span>
      </div>
    </div>
  );
}
